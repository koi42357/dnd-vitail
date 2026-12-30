"""從第一次打開遊戲開始，用真實的滑鼠／觸控事件一路走進迷宮，重新整理後再接續進度。電腦、手機直拿、手機橫拿三種都測。

用法（在專案根目錄）：
  python tests/flow.py                                              直接測 dev.html（也就是目前的 src/）
  python tests/flow.py --url https://koi42357.github.io/dnd-vitail/    測正式網站
  python tests/flow.py 390x844                                      只跑一種：1366x768、390x844、844x390、font（字型網站沒有回應）
  --jobs 1       一次只跑一種（預設 3）
  --slow 4       所有等待時間放寬 4 倍，給沒有顯示卡的環境用
  --out 資料夾   截圖放哪裡（預設 out/flow）
「字型載入」需要能連到 Google Fonts。有失敗時，結束代碼是 1。"""
import sys, asyncio, json, urllib.request, base64, pathlib, time
HERE = pathlib.Path(__file__).resolve().parent; ROOT = HERE.parent; sys.path.insert(0, str(ROOT / 'tools')); import cdp, websockets
A = sys.argv[1:]; URL = cdp.to_url(cdp.opt(A, '--url', 'dev.html')); JOBS = int(cdp.opt(A, '--jobs', '3')); SLOW = float(cdp.opt(A, '--slow', '1')); OUT = pathlib.Path(cdp.opt(A, '--out', str(ROOT / 'out/flow'))); OUT.mkdir(parents=True, exist_ok=True); R = []
ok = lambda n, c, x='': R.append(('OK ' if c else 'NG ') + n + ((' → ' + str(x)[:400]) if not c else ''))
F = r'''(q=>{const vis=e=>{const r=e.getBoundingClientRect();if(r.width<2||r.height<2)return 0;const s=getComputedStyle(e);return s.visibility!=='hidden'&&s.display!=='none'&&+s.opacity>.05};let L=/^[.#\[]/.test(q)?[...document.querySelectorAll(q)]:[...document.querySelectorAll('button,[role=button]')].filter(e=>((e.innerText||'')+(e.getAttribute('aria-label')||'')).replace(/\s+/g,' ').includes(q));L=L.filter(vis);const e=L[0];if(!e)return null;const r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})'''
class P(cdp.Page):
    def __init__(s, ws): super().__init__(ws); s.bad = []; s.bytes = {}; s.url = {}; s.held = []
    def on_event(s, m):
        super().on_event(m); k = m.get('method'); a = m.get('params', {})
        if k == 'Network.responseReceived':
            s.url[a['requestId']] = a['response']['url']
            if a['response']['status'] >= 400: s.bad.append(f"{a['response']['status']} {a['response']['url']}")
        if k == 'Fetch.requestPaused': s.held.append(a['requestId'])
        if k == 'Network.loadingFinished': s.bytes[a['requestId']] = a['encodedDataLength']
        if k == 'Network.loadingFailed' and not a.get('canceled'): s.bad.append('載入失敗 ' + a.get('errorText', ''))
        if k == 'Log.entryAdded' and a['entry']['level'] in ('error', 'warning') and 'GL Driver Message (OpenGL, Performance' not in a['entry']['text']: s.bad.append(a['entry']['level'] + ' ' + a['entry']['text'][:200])   # 沒有顯示卡時才有的效能提醒不算
async def run(tid, w, h, touch):
    n = f'{w}x{h}'; t0 = time.time()
    async with websockets.connect(f'ws://127.0.0.1:{cdp.PORT}/devtools/page/{tid}', max_size=None, ping_interval=None) as ws:
        p = P(ws)
        for d in ('Page', 'Runtime', 'Network', 'Log'): await p.send(d + '.enable')
        await p.send('Emulation.setDeviceMetricsOverride', width=w, height=h, deviceScaleFactor=2 if touch else 1, mobile=touch)
        if touch: await p.send('Emulation.setTouchEmulationEnabled', enabled=True, maxTouchPoints=5)
        async def tap(x, y):
            if touch: await p.post('Input.dispatchTouchEvent', type='touchStart', touchPoints=[{'x': x, 'y': y}]); await p.send('Input.dispatchTouchEvent', type='touchEnd', touchPoints=[])   # 緊接著放開：隔太久會變成長按
            else:
                await p.send('Input.dispatchMouseEvent', type='mouseMoved', x=x, y=y)
                for t in ('mousePressed', 'mouseReleased'): await p.send('Input.dispatchMouseEvent', type=t, x=x, y=y, button='left', clickCount=1)
        async def until(c, s=15):
            e = time.time() + s * SLOW
            while time.time() < e:
                try:
                    if await p.js(f'!!({c})', 5) is True: return True
                except Exception: pass
                await p.pump(.12)
            return False
        async def press(q, s=8):
            e = time.time() + s * SLOW
            while time.time() < e:
                r = await p.js(f'{F}({json.dumps(q)})', 5)
                if isinstance(r, list): await p.pump(.25); r = await p.js(f'{F}({json.dumps(q)})', 5) or r; await tap(*r); return True
                await p.pump(.15)
            return False
        async def shot(k): (OUT / f'{n}_{k}.png').write_bytes(base64.b64decode((await p.send('Page.captureScreenshot', format='png'))['data']))
        try:
            await p.send('Page.navigate', url=URL); ok(n + ' 打開網站', await until('window.G&&G.app&&G.app.ready')); await p.pump(1.2); await shot('1標題'); load = round(await p.js("performance.getEntriesByType('navigation')[0].domContentLoadedEventEnd"))
            ok(n + ' 不是 claude.ai 版面', await p.js("!document.documentElement.classList.contains('hosted')&&G.cloud.state==='off'")); ok(n + ' 字型載入', await p.js("document.fonts.check('900 40px \"Noto Serif TC\"','萬獸聖窗')"))
            ok(n + ' 點小字打開更新日誌', await press('.beta') and await until("document.querySelector('.nwm .nwi.on')")); await p.pump(.9); await shot('1日誌'); ok(n + ' 關掉日誌還在標題', await press('知道了') and await until("!document.querySelector('.nwm')&&G.app.name==='title'&&!G.app.going"))
            await tap(w / 2, h * .8); ok(n + ' 進聖堂', await until("G.app.name==='hub'&&!G.app.going")); await p.pump(3); await shot('2聖堂'); ok(n + ' 聲音啟動', await p.js('G.audio.on')); ok(n + ' 按下踏入異界', await press('踏入異界')); ok(n + ' 進選角', await until("G.app.name==='select'&&!G.app.going")); await p.pump(1.2); await shot('3選角'); ok(n + ' 按下出發', await press('.btn.go')); ok(n + ' 進選路線', await until("G.app.name==='route'&&!G.app.going")); await p.pump(1.5); await shot('4路線')
            ok(n + ' 選一條路', await press('.rt1')); ok(n + ' 進迷宮', await until("G.app.name==='delve'&&G.app.dv&&!G.app.dv.lock", 20)); await p.pump(2.5); await shot('5教學'); await press('略過教學', 5); await p.pump(.6); a = await p.js('G.app.dv.run.steps')
            for k in ('左轉', '往前', '前進', '右轉', '前進'): await press(k, .6); await p.pump(.9)
            await p.js("(async()=>{for(const m of G.ui.modals.slice())m.close(null)})()"); s0 = await p.js("{const r=G.app.dv.run;[r.seed,r.floor,r.steps,r.pos.x,r.pos.y,r.gold].join()}"); await shot('6迷宮')
            want = await p.js("/^(battle|fight)$/.test(((JSON.parse(localStorage.getItem('vitrail.run')).tasks||[])[0]||{}).t)?'battle':'delve'")   # 剛好走到敵人面前時，存檔裡排著一場戰鬥，要接回的是那場戰鬥
            await p.js('window.__old=1'); await p.send('Page.reload'); await p.pump(.5); ok(n + ' 重新整理', await until('!window.__old&&window.G&&G.app&&G.app.ready')); await p.pump(.6); await tap(w / 2, h * .8); ok(n + ' 回聖堂', await until("G.app.name==='hub'&&!G.app.going")); await p.pump(1.2); ok(n + ' 有「繼續冒險」', await press('繼續冒險')); ok(n + ' 接回迷宮（或剛遇上的戰鬥）', await until("G.app.name==='battle'&&!!G.app.bt" if want == 'battle' else "G.app.name==='delve'&&G.app.dv&&!G.app.dv.lock", 20), want); s1 = await p.js("{const r=G.app.dv.run;[r.seed,r.floor,r.steps,r.pos.x,r.pos.y,r.gold].join()}"); ok(n + ' 進度相同', s0 == s1, f'{s0} / {s1}'); await p.pump(1); await shot('7接續')
            e = await p.js('JSON.stringify(G.app.errs)'); x = [l for l in p.logs if 'EXCEPTION' in l or l.startswith('error')]; ok(n + ' 沒有任何錯誤', e == '[]' and not x and not p.bad, f'{e} {x[:3]} {p.bad[:4]}'); keys = await p.js('Object.keys(localStorage).join()'); font = sum(v for k, v in p.bytes.items() if 'gstatic' in p.url.get(k, '')); R.append(f'   {n} 存檔鍵 {keys}・字型下載 {font/1024:.0f} KB・載入到可執行 {load} ms・走了 {a}→{s1.split(",")[2]} 步・{time.time()-t0:.0f} 秒')
        except Exception as e: ok(n + ' 測試中斷', False, repr(e))
async def font(tid):
    """字型網站沒有回應時，遊戲照樣打得開；字型晚到時，標題的玻璃字會換成正確的字體"""
    n = '字型網站沒有回應'; CHK = "document.fonts.check('900 40px \"Noto Serif TC\"','萬獸聖窗')&&!!document.querySelector('link[href*=googleapis][rel=stylesheet]').sheet"
    async with websockets.connect(f'ws://127.0.0.1:{cdp.PORT}/devtools/page/{tid}', max_size=None, ping_interval=None) as ws:
        p = P(ws)
        for d in ('Page', 'Runtime', 'Network'): await p.send(d + '.enable')
        await p.send('Emulation.setDeviceMetricsOverride', width=1366, height=768, deviceScaleFactor=1, mobile=False); await p.send('Fetch.enable', patterns=[{'urlPattern': '*fonts.googleapis.com*'}])
        async def until(c, s):
            e = time.time() + s * SLOW
            while time.time() < e:
                try:
                    if await p.js(f'!!({c})', 3) is True: return True
                except Exception: pass
                await p.pump(.1)
            return False
        try:
            t0 = time.time(); await p.send('Page.navigate', url=URL); ok(n + '：照樣打得開', await until('window.G&&G.app&&G.app.ready', 12)); t = time.time() - t0; ok(n + '：真的有擋住字型', p.held)
            await p.js("window.__logo=document.querySelector('.logo');0")
            for r in p.held: await p.send('Fetch.continueRequest', requestId=r)
            await p.send('Fetch.disable'); ok(n + '：晚到的字型會補上', await until(CHK, 15)); ok(n + '：標題用新字型重畫', await until("document.querySelector('.logo')!==__logo", 5)); e = await p.js('JSON.stringify(G.app.errs)'); ok(n + '：沒有任何錯誤', e == '[]', e); R.append(f'   {n} {t:.1f} 秒打開')
        except Exception as e: ok(n + '：測試中斷', False, repr(e))
async def main():
    sys.stdout.reconfigure(encoding='utf-8'); cdp.start(); bw = json.loads(urllib.request.urlopen(f'http://127.0.0.1:{cdp.PORT}/json/version').read())['webSocketDebuggerUrl']
    async with websockets.connect(bw, max_size=None) as ws:
        B = cdp.Page(ws); T = []
        for k, f, x in [('1366x768', run, (1366, 768, False)), ('390x844', run, (390, 844, True)), ('844x390', run, (844, 390, True)), ('font', font, ())]:
            if not A or k in A: c = (await B.send('Target.createBrowserContext', disposeOnDetach=True))['browserContextId']; T.append((k, f, ((await B.send('Target.createTarget', url='about:blank', browserContextId=c))['targetId'], *x)))
        sem = asyncio.Semaphore(JOBS); lk = asyncio.Lock()
        async def one(k, f, x):
            async with sem:
                try: await asyncio.wait_for(f(*x), 80 * SLOW)
                except asyncio.TimeoutError: ok(f'{k} {80 * SLOW:.0f} 秒內走完', False)
                async with lk: await B.send('Target.closeTarget', targetId=x[0])   # 跑完就關掉，不然它會在背景繼續畫，拖慢後面的
        await asyncio.gather(*[one(*x) for x in T])
    print('\n'.join(sorted(R, key=lambda s: s[:2] != 'NG'))); print(f'--- {sum(r[:2]=="OK" for r in R)} OK、{sum(r[:2]=="NG" for r in R)} NG'); return any(r[:2] == 'NG' for r in R)
sys.exit(asyncio.run(main()))
