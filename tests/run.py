"""一次跑完的回歸測試。每一項都在獨立的瀏覽器空間裡跑，最後只列出數量與失敗項目。

用法（在專案根目錄）：
  python tests/run.py                     全部
  python tests/run.py rules cloud         只跑名字開頭符合的
  python tests/run.py --list              列出有哪些項目
  --jobs 1       一次只跑一項，電腦比較不會卡（預設 3）
  --timeout 240  單一項目最久等幾秒（預設 90；沒有顯示卡的環境請放寬）
有失敗或逾時時，結束代碼是 1。"""
import asyncio, json, pathlib, sys, time, urllib.request
HERE = pathlib.Path(__file__).resolve().parent; ROOT = HERE.parent; sys.path.insert(0, str(ROOT / 'tools')); import cdp

rd = lambda p: (HERE / p).read_text(encoding='utf-8')
CHECK = "await ready;for(let i=0;i<1200&&!window.result;i++)await new Promise(r=>setTimeout(r,50));!window.result?'NG 檢查頁沒有跑完':result.bad.length?result.bad.map(x=>'NG '+JSON.stringify(x)).join('\\n'):'OK 沒有問題'"


def jobs():
    one = lambda js, page='tools/ui.html': [dict(page=page, js=js)]
    J = {'content': one(CHECK, 'tools/check.html'), 'content-mod': one(CHECK, 'tools/check.html?mods=example')}   # 內容有沒有打錯字、缺插圖、卡關的選項
    for n in (1, 2, 3): J[f'rules{n}'] = one(rd(f'rules{n}.js'))                                                  # 技能、狀態、聖物的規則細節
    J['cloud'] = one('window.__src = ' + json.dumps((ROOT / 'src/ui/cloud.js').read_text(encoding='utf-8')) + ';\n' + rd('cloud.js'))   # 用假的雲端測試存檔同步
    J['coach'] = one(rd('coach.js'))                                                                              # 新手教學的流程與按鍵攔截
    for f in ('coach-sizes', 'keys', 'keys-targets'): J[f] = json.loads(rd(f'ui/{f}.json'))                       # 手機上的教學；鍵盤、解骰、隊友技能
    return J


def judge(s):
    """把一步的回傳整理成（通過幾項, 失敗清單）"""
    s = str(s)
    if s.startswith('JS ERROR'): return 0, [s[:300]]
    L = [x.strip() for x in s.split('\n')]; good = sum(x.startswith('OK') for x in L)
    bad = [x[:260] for x in L if x.startswith(('NG', 'ERR')) or (x.startswith('errs ') and x != 'errs []')]
    if good or bad: return good, bad
    try: *_, a, b = json.loads(s)                                       # 只回傳 [畫面文字, 錯誤, 錯誤] 的步驟
    except Exception: return 0, []                                      # 純粹準備用的步驟
    return (0, [json.dumps(a + b, ensure_ascii=False)[:260]]) if a + b else (1, [])


async def one(sem, B, name, steps, limit):
    import websockets
    async with sem:
        t0 = time.time(); ctx = (await B('Target.createBrowserContext'))['browserContextId']; tid = (await B('Target.createTarget', url='about:blank', browserContextId=ctx))['targetId']; good, bad = 0, []
        try:
            async with websockets.connect(f'ws://127.0.0.1:{cdp.PORT}/devtools/page/{tid}', max_size=None, ping_interval=None) as ws:
                p = cdp.Page(ws); await p.send('Page.enable'); await p.send('Runtime.enable'); size = None

                async def run():
                    nonlocal good, size
                    for s in steps:
                        sz = (s.get('w', 1280), s.get('h', 720))
                        if sz != size: await p.send('Emulation.setDeviceMetricsOverride', width=sz[0], height=sz[1], deviceScaleFactor=1, mobile=False); size = sz
                        if s.get('page'):
                            p.loaded.clear(); await p.send('Page.navigate', url=cdp.to_url(s['page']))
                            while not p.loaded.is_set(): await p.pump(.05)
                        g, b = judge(await p.js(s['js'], limit)); good += g; bad.extend(b); await p.pump(s.get('wait', 0) / 1000)
                try: await asyncio.wait_for(run(), limit)
                except asyncio.TimeoutError: bad.append(f'逾時（超過 {limit:.0f} 秒）')
                bad += [l[:220] for l in p.logs if 'EXCEPTION' in l]
        finally: await B('Target.disposeBrowserContext', browserContextId=ctx)
        if not good and not bad: bad.append('沒有任何檢查結果')
        return name, good, bad, time.time() - t0


async def main():
    import websockets
    sys.stdout.reconfigure(encoding='utf-8'); a = sys.argv[1:]; n, limit = int(cdp.opt(a, '--jobs', '3')), float(cdp.opt(a, '--timeout', '90')); J = jobs()
    if '--list' in a: print('\n'.join(J)); return 0
    J = {k: v for k, v in J.items() if not a or any(k.startswith(x) for x in a)}
    if not J: print('沒有符合的項目'); return 1
    cdp.start(); sem = asyncio.Semaphore(n); t0 = time.time()

    async def B(m, **k):
        async with websockets.connect(json.loads(urllib.request.urlopen(f'http://127.0.0.1:{cdp.PORT}/json/version').read())['webSocketDebuggerUrl'], max_size=None) as ws: return await cdp.Page(ws).send(m, **k)
    ok = ng = 0
    for f in asyncio.as_completed([one(sem, B, k, v, limit) for k, v in J.items()]):
        name, g, b, t = await f; ok += g; ng += len(b); print(f"{'✔' if not b else '✘'} {name}：{g} 項通過" + (f'、{len(b)} 項失敗' if b else '') + f'（{t:.0f} 秒）', flush=True)
        for x in b: print('     ', x, flush=True)
    print(f'--- 通過 {ok}、失敗 {ng}（共 {time.time() - t0:.0f} 秒）'); return 1 if ng else 0


if __name__ == '__main__': sys.exit(asyncio.run(main()))
