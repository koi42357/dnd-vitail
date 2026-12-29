"""開發用小工具：用無頭瀏覽器開頁面、執行 JS、截圖。

用法：
  python tools/cdp.py start                      啟動無頭瀏覽器並留在背景，之後的指令都會共用它
  python tools/cdp.py stop                       關閉它
  python tools/cdp.py shot <頁面> <輸出.png> [--w 1280] [--h 800] [--wait 400] [--js "程式碼"] [--scale 1]
  python tools/cdp.py eval <頁面> "<程式碼>" [--timeout 600]
  python tools/cdp.py keep-shot <輸出.png> [--js "..."]   對目前已開啟的頁面操作（不重新載入，要先執行 start）

頁面可以是相對於專案根目錄的路徑（例如 index.html 或 tools/gallery.html?fig=tiger）。
沒有先執行 start 時，每支程式會自己開瀏覽器，結束時（包含被強制中止）自動關掉，不會留在背景拖慢電腦。

環境變數：
  CDP_PORT      連接埠，預設 9333。同時跑好幾支程式時，每支要用不同的埠
  CDP_BROWSER   瀏覽器執行檔的完整路徑。不寫就自動尋找 Edge、Chrome、Chromium（含 Playwright 下載的）
  CDP_ARGS      要額外加給瀏覽器的參數
"""
import asyncio, atexit, base64, glob, json, os, shlex, shutil, signal, subprocess, sys, tempfile, time, urllib.request, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
PORT = int(os.environ.get('CDP_PORT', '9333'))
STATE = pathlib.Path(tempfile.gettempdir()) / f'vitrail_cdp_{PORT}.json'
WIN = os.name == 'nt'
CANDIDATES = [
    r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe',
    r'C:\Program Files\Microsoft\Edge\Application\msedge.exe',
    r'C:\Program Files\Google\Chrome\Application\chrome.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    'google-chrome-stable', 'google-chrome', 'chromium', 'chromium-browser', 'microsoft-edge-stable', 'microsoft-edge',
]


def browser():
    env = os.environ.get('CDP_BROWSER')
    for p in [env] if env else CANDIDATES:
        q = p if os.path.exists(p) else shutil.which(p)
        if q:
            return q
    if not env:
        for d in (os.environ.get('PLAYWRIGHT_BROWSERS_PATH'), '/opt/pw-browsers', os.path.expanduser('~/.cache/ms-playwright'), os.path.expanduser('~/Library/Caches/ms-playwright')):
            L = sorted(glob.glob(os.path.join(d, 'chromium-*', 'chrome-*', 'chrome'))) if d else []
            if L:
                return L[-1]
    raise SystemExit(f'CDP_BROWSER 指定的檔案不存在：{env}' if env else '找不到 Edge、Chrome 或 Chromium。請先安裝其中一個，或用環境變數 CDP_BROWSER 指定執行檔的完整路徑。')


def extra_args():
    L = []
    if sys.platform.startswith('linux'):
        L += ['--disable-dev-shm-usage']                                            # 容器的共用記憶體通常很小
        if os.geteuid() == 0:
            L += ['--no-sandbox']                                                   # 以 root 執行時瀏覽器規定要加
        if not os.path.exists('/dev/dri'):
            L += ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']         # 沒有顯示卡：WebGL2 改用處理器計算，看得到但慢很多
    return L + shlex.split(os.environ.get('CDP_ARGS', ''))


def tie(p):
    """Windows：把瀏覽器綁在這支程式上。不管程式怎麼結束，作業系統都會一起關掉它"""
    import ctypes
    from ctypes import wintypes as w
    N = ctypes.c_size_t

    class Limit(ctypes.Structure):
        _fields_ = [('t', ctypes.c_int64 * 2), ('flags', w.DWORD), ('ws', N * 2), ('active', w.DWORD), ('affinity', N), ('prio', w.DWORD), ('sched', w.DWORD), ('io', ctypes.c_uint64 * 6), ('mem', N * 4)]
    k = ctypes.WinDLL('kernel32', use_last_error=True)
    k.CreateJobObjectW.restype = w.HANDLE; k.CreateJobObjectW.argtypes = [w.LPVOID, w.LPCWSTR]
    k.SetInformationJobObject.argtypes = [w.HANDLE, ctypes.c_int, w.LPVOID, w.DWORD]; k.AssignProcessToJobObject.argtypes = [w.HANDLE, w.HANDLE]
    job, x = k.CreateJobObjectW(None, None), Limit(flags=0x2000)                    # JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE
    return k.SetInformationJobObject(job, 9, ctypes.byref(x), ctypes.sizeof(x)) and k.AssignProcessToJobObject(job, int(p._handle)) and job


def alive():
    try:
        urllib.request.urlopen(f'http://127.0.0.1:{PORT}/json/version', timeout=1).read()
        return True
    except Exception:
        return False


def busy(prof):
    """這個暫存設定檔是不是還有瀏覽器在用。看瀏覽器自己放的鎖定檔；看不懂時一律當作還在用"""
    if WIN:
        return os.path.exists(os.path.join(prof, 'lockfile'))                       # 瀏覽器一結束，Windows 就會刪掉這個檔
    try:
        os.kill(int(os.readlink(os.path.join(prof, 'SingletonLock')).rsplit('-', 1)[-1]), 0)
        return True
    except (FileNotFoundError, ProcessLookupError):
        return False
    except (OSError, ValueError):
        return True


def sweep():
    """清掉以前的測試被強制中止時留下的暫存設定檔。還在用的、兩分鐘內建立的都不動"""
    for d in glob.glob(os.path.join(tempfile.gettempdir(), 'vitrail_prof_*')):
        try:
            if time.time() - os.path.getmtime(d) > 120 and not busy(d):
                shutil.rmtree(d, ignore_errors=True)
        except OSError:
            pass


def start(keep=False):
    """需要時開一個瀏覽器。預設跟著這支程式一起結束；keep=True 會留在背景，要自己執行 cdp.py stop"""
    global JOB
    if alive():
        return
    exe = browser(); sweep()
    prof = tempfile.mkdtemp(prefix='vitrail_prof_')
    p = subprocess.Popen([
        exe, '--headless=new', f'--remote-debugging-port={PORT}', f'--user-data-dir={prof}',
        '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--mute-audio',
        '--disable-component-update', '--disable-background-networking', '--disable-sync',      # 不然 Edge 會在背景下載四百多 MB 用不到的元件
        '--allow-file-access-from-files', '--ignore-gpu-blocklist', '--enable-gpu', '--hide-scrollbars',
        '--disable-background-timer-throttling', '--disable-renderer-backgrounding',
        '--blink-settings=primaryHoverType=2,availableHoverTypes=2,primaryPointerType=4,availablePointerTypes=4',      # 固定當作有滑鼠的電腦：雲端主機沒接滑鼠，不寫會被當成觸控；手機由各測試另外模擬
        '--autoplay-policy=no-user-gesture-required', '--remote-allow-origins=*', *extra_args(), 'about:blank'],
        stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, start_new_session=not WIN,
        creationflags=getattr(subprocess, 'DETACHED_PROCESS', 0) | getattr(subprocess, 'CREATE_NEW_PROCESS_GROUP', 0))
    STATE.write_text(json.dumps({'pid': p.pid, 'prof': prof}))
    if not keep:
        atexit.register(stop)
        if WIN:
            JOB = tie(p)                                                            # 要留著這個變數，程式結束時才會觸發
        else:
            signal.signal(signal.SIGTERM, lambda *_: sys.exit(143))                 # 被 timeout 中止時也走一般的結束流程
    for _ in range(150):
        if alive():
            return
        time.sleep(.2)
    raise SystemExit('瀏覽器啟動失敗')


def stop():
    # 先請瀏覽器自己關閉：Edge 啟動後可能換過行程，光靠當初記下的 PID 不一定關得到
    try:
        import websockets
        url = json.loads(urllib.request.urlopen(f'http://127.0.0.1:{PORT}/json/version', timeout=2).read())['webSocketDebuggerUrl']

        async def bye():
            async with websockets.connect(url) as ws:
                await ws.send(json.dumps({'id': 1, 'method': 'Browser.close'})); await asyncio.sleep(.5)
        asyncio.run(bye())
    except Exception:
        pass
    if STATE.exists():
        st = json.loads(STATE.read_text()); pid = st['pid']
        if WIN:
            subprocess.run(['taskkill', '/PID', str(pid), '/T', '/F'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        else:
            try: os.killpg(pid, signal.SIGKILL)
            except OSError: pass
        time.sleep(.5); prof = st.get('prof') or ''
        if 'vitrail_prof_' in prof:
            for _ in range(20):                                                     # 瀏覽器關閉時還會再寫一下檔案，刪不乾淨就等一下再刪
                shutil.rmtree(prof, ignore_errors=True)
                if not os.path.exists(prof):
                    break
                time.sleep(.25)
        STATE.unlink()


def to_url(page):
    if '://' in page:
        return page
    path, _, q = page.partition('?')
    return (ROOT / path).resolve().as_uri() + (('?' + q) if q else '')


class Page:
    def __init__(self, ws):
        self.ws, self.n, self.logs = ws, 0, []
        self.loaded = asyncio.Event()

    async def send(self, method, timeout=120, **params):
        self.n += 1
        my = self.n
        await self.ws.send(json.dumps({'id': my, 'method': method, 'params': params}))
        end = time.time() + timeout
        while True:
            m = json.loads(await asyncio.wait_for(self.ws.recv(), max(.1, end - time.time())))
            if m.get('id') == my:
                if 'error' in m:
                    raise RuntimeError(m['error'])
                return m['result']
            self.on_event(m)

    async def post(self, method, **params):
        """送出後不等回應。按下和放開要緊接著送，不然畫面一格要畫很久時，點一下會變成長按"""
        self.n += 1
        await self.ws.send(json.dumps({'id': self.n, 'method': method, 'params': params}))

    async def calm(self, on):
        """模擬系統的「減少動態」設定"""
        await self.send('Emulation.setEmulatedMedia', features=[{'name': 'prefers-reduced-motion', 'value': 'reduce' if on else ''}])

    def on_event(self, m):
        k = m.get('method')
        if k in ('Inspector.targetCrashed', 'Inspector.detached'):   # 分頁沒了就不會再有回應，直接報錯，不要等到逾時
            raise RuntimeError('瀏覽器分頁已經關掉（多半是記憶體用太多被系統收走）')
        if k == 'Page.loadEventFired':
            self.loaded.set()
        elif k == 'Runtime.consoleAPICalled':
            a = m['params']
            self.logs.append(a['type'] + ': ' + ' '.join(str(x.get('value', x.get('description', ''))) for x in a['args']))
        elif k == 'Runtime.exceptionThrown':
            d = m['params']['exceptionDetails']
            e = d.get('exception', {})
            self.logs.append('EXCEPTION: ' + (e.get('description') or d.get('text', '')) + f" @{d.get('url','')}:{d.get('lineNumber',0)+1}")

    async def pump(self, sec):
        end = time.time() + sec
        while time.time() < end:
            try:
                self.on_event(json.loads(await asyncio.wait_for(self.ws.recv(), max(.01, end - time.time()))))
            except asyncio.TimeoutError:
                return

    async def js(self, code, timeout=600):
        r = await self.send('Runtime.evaluate', timeout=timeout, expression=code, awaitPromise=True, returnByValue=True, userGesture=True, replMode=True)
        if 'exceptionDetails' in r:
            d = r['exceptionDetails']
            return 'JS ERROR: ' + (d.get('exception', {}).get('description') or d.get('text', ''))
        return r['result'].get('value')


async def with_page(fn, page=None, w=1280, h=800, scale=1):
    import websockets
    tabs = json.loads(urllib.request.urlopen(f'http://127.0.0.1:{PORT}/json').read())
    tab = next((t for t in tabs if t['type'] == 'page'), None)
    if not tab:
        req = urllib.request.Request(f'http://127.0.0.1:{PORT}/json/new?about:blank', method='PUT')
        tab = json.loads(urllib.request.urlopen(req).read())
    async with websockets.connect(tab['webSocketDebuggerUrl'], max_size=None, origin=None, ping_interval=None) as ws:
        p = Page(ws)
        await p.send('Page.enable')
        await p.send('Runtime.enable')
        if page:
            await p.send('Emulation.setDeviceMetricsOverride', width=w, height=h, deviceScaleFactor=scale, mobile=False)
            await p.send('Network.enable')
            await p.send('Network.setCacheDisabled', cacheDisabled=True)
            p.loaded.clear()
            await p.send('Page.navigate', url=to_url(page))
            for _ in range(600):
                if p.loaded.is_set():
                    break
                await p.pump(.05)
        return await fn(p)


def opt(args, name, default=None):
    if name in args:
        i = args.index(name)
        v = args[i + 1]
        del args[i:i + 2]
        return v
    return default


def main():
    args = sys.argv[1:]
    if not args:
        print(__doc__)
        return
    cmd = args.pop(0)
    if cmd == 'start':
        start(keep=True); print('ok'); return
    if cmd == 'stop':
        stop(); print('stopped'); return
    start()
    w, h = int(opt(args, '--w', 1280)), int(opt(args, '--h', 800))
    wait, scale = int(opt(args, '--wait', 400)), float(opt(args, '--scale', 1))
    code, timeout = opt(args, '--js'), int(opt(args, '--timeout', 600))
    jsfile = opt(args, '--jsfile')
    if jsfile:
        code = pathlib.Path(jsfile).read_text(encoding='utf-8')

    async def shot(p, out):
        if code:
            r = await p.js(code, timeout)
            if r is not None:
                print(r if isinstance(r, str) else json.dumps(r, ensure_ascii=False))
        await p.pump(wait / 1000)
        r = await p.send('Page.captureScreenshot', format='png')
        pathlib.Path(out).parent.mkdir(parents=True, exist_ok=True)
        pathlib.Path(out).write_bytes(base64.b64decode(r['data']))
        for l in p.logs[-40:]:
            print(l)

    if cmd == 'shot':
        page, out = args[0], args[1]
        asyncio.run(with_page(lambda p: shot(p, out), page, w, h, scale))
    elif cmd == 'keep-shot':
        asyncio.run(with_page(lambda p: shot(p, args[0])))
    elif cmd == 'eval':
        page = args[0]
        src = code or args[1]

        async def ev(p):
            r = await p.js(src, timeout)
            await p.pump(.05)
            for l in p.logs[-60:]:
                print(l)
            print(r if isinstance(r, str) else json.dumps(r, ensure_ascii=False, indent=1))
        asyncio.run(with_page(ev, None if page == '-' else page, w, h, scale))


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    main()
