"""同時開多個分頁自動試玩整個遊戲（真的點介面），最後列出找到的問題。
用法：python tools/autoplay.py [--n 4] [--sec 55] [--runs 1] [--opt "{reload:.02}"] [--size 1280x720,400x860] [--shot 資料夾] [--mods example] [--calm]
opt 常用：god（不會死）、keys（亂按鍵盤的機率）、kb（改用鍵盤操作來出手的機率）、reload（重新載入的機率）、nodes（先點亮幾片花窗）、party、asc、muts、daily、
         set（遊戲設定，例如 {set:{text:1.12,quality:"low"}} 是大字加低畫質）。--calm 模擬系統開了「減少動態」"""
import asyncio, base64, json, sys, time, urllib.request, pathlib
import cdp

async def job(i, a):
    import websockets
    req = urllib.request.Request(f'http://127.0.0.1:{cdp.PORT}/json/new?about:blank', method='PUT'); tab = json.loads(urllib.request.urlopen(req).read()); w, h = a['size'][i % len(a['size'])]
    try:
        async with websockets.connect(tab['webSocketDebuggerUrl'], max_size=None, origin=None, ping_interval=None) as ws:
            p = cdp.Page(ws); await p.send('Page.enable'); await p.send('Runtime.enable'); await p.send('Network.enable'); await p.send('Network.setCacheDisabled', cacheDisabled=True); await p.send('Emulation.setDeviceMetricsOverride', width=w, height=h, deviceScaleFactor=1, mobile=False); await p.calm(a['calm'])
            await p.send('Page.navigate', url=cdp.to_url('tools/ui.html?warp=50' + (f"&mods={a['mods']}" if a['mods'] else ''))); t = time.time()
            for _ in range(600):
                if p.loaded.is_set(): break
                await p.pump(.05)
            r = await p.js(f'T.auto(Object.assign({{seed:"{a["seed"]}{i}",runs:{a["runs"]}}},{a["opt"]}));1')
            if isinstance(r, str) and r.startswith('JS ERROR'): return {'err': r}
            out = None
            while time.time() - t < a['sec']:
                await p.pump(1.5); s = await p.js('window.T&&T.out?JSON.stringify({d:!!T.out.done,n:T.out.n}):"{}"')
                if json.loads(s).get('d'): break
            if a['shot']:
                d = await p.send('Page.captureScreenshot', format='png'); f = pathlib.Path(a['shot']) / f'auto{i}.png'; f.parent.mkdir(parents=True, exist_ok=True); f.write_bytes(base64.b64decode(d['data']))
            s = await p.js('T.stop=1;JSON.stringify(T.out)'); r = json.loads(s) if s else {'err': '沒有結果'}; r['size'] = f'{w}x{h}'; r['logs'] = [l[:300] for l in p.logs if 'EXCEPTION' in l or l.startswith('error')][:6]; return r
    finally:
        try: urllib.request.urlopen(f"http://127.0.0.1:{cdp.PORT}/json/close/{tab['id']}").read()
        except Exception: pass

async def main():
    sys.stdout.reconfigure(encoding='utf-8'); v = sys.argv[1:]; a = dict(n=int(cdp.opt(v, '--n', '4')), sec=float(cdp.opt(v, '--sec', '55')), runs=int(cdp.opt(v, '--runs', '1')), opt=cdp.opt(v, '--opt', '{}'), seed=cdp.opt(v, '--seed', 'a'), shot=cdp.opt(v, '--shot'), mods=cdp.opt(v, '--mods', ''), calm='--calm' in v, size=[tuple(map(int, s.split('x'))) for s in cdp.opt(v, '--size', '1280x720').split(',')]); cdp.start(); t = time.time()
    R = await asyncio.gather(*[job(i, a) for i in range(a['n'])], return_exceptions=True); allb = {}
    for i, r in enumerate(R):
        if isinstance(r, Exception) or 'err' in r: print(i, '失敗', repr(r)[:600]); continue
        print(f"[{i}] {r['size']} 完成 {len(r['runs'])} 趟・操作 {r['n']}・虛擬 {r.get('t')} 秒／實際 {r.get('real')} 秒　畫面 {r['scr']}")
        for q in r['runs']: print('    ', json.dumps(q, ensure_ascii=False))
        print('     時間（虛擬秒）', {k: round(v/1000) for k, v in sorted(r.get('time', {}).items(), key=lambda x: -x[1])})
        for b in r['bad']: allb.setdefault(b.split('　（')[0], []).append((i, b))
        for l in r['logs']: allb.setdefault('主控台 ' + l, []).append((i, l))
        if r.get('miss'): print('    缺少圖示', r['miss'])
    print(f'--- 問題 {len(allb)} 種 ---')
    for k, L in sorted(allb.items(), key=lambda x: -len(x[1])): print(f'×{len(L)} [{",".join(str(x[0]) for x in L[:4])}] {L[0][1]}')
    cn = {}
    for r in R:
        if isinstance(r, dict):
            for k, n in r.get('cnt', {}).items(): cn[k] = cn.get(k, 0) + n
    print('操作統計', cn); print(f'（{time.time()-t:.0f} 秒）')
asyncio.run(main())
