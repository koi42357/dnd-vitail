"""平行模擬的核心，給 psim.py 與 balance.py 共用。用法見 psim.py。"""
import asyncio, json, sys, urllib.request, time
import cdp

async def job(i, n, code, mods=''):
    import websockets
    req = urllib.request.Request(f'http://127.0.0.1:{cdp.PORT}/json/new?about:blank', method='PUT')
    tab = json.loads(urllib.request.urlopen(req).read())
    try:
        async with websockets.connect(tab['webSocketDebuggerUrl'], max_size=None, origin=None, ping_interval=None) as ws:   # 分頁全力計算時不會回應 ping，關掉以免誤判斷線
            p = cdp.Page(ws)
            await p.send('Inspector.enable'); await p.send('Page.enable'); await p.send('Runtime.enable'); await p.send('Network.enable'); await p.send('Network.setCacheDisabled', cacheDisabled=True)
            await p.send('Page.navigate', url=cdp.to_url('tools/sim.html' + ('?mods=' + mods if mods else '')))
            for _ in range(600):
                if p.loaded.is_set(): break
                await p.pump(.05)
            r = await p.js(f'var W={i},N={n};await window.ready;\n' + code)
            for l in p.logs: print('log', i, l)
            return r
    finally:
        try: urllib.request.urlopen(f"http://127.0.0.1:{cdp.PORT}/json/close/{tab['id']}").read()
        except Exception: pass

async def _main(a):
    n = int(cdp.opt(a, '--n', '5')); code = open(a[0], encoding='utf-8').read(); cdp.start(); t = time.time()
    R = await asyncio.gather(*[job(i, n, code, cdp.opt(a, '--mods', '')) for i in range(n)]); print(f'（{time.time()-t:.0f} 秒）'); return R

def run(a):
    out = []
    for r in asyncio.run(_main(a)):
        if isinstance(r, str) and r.startswith('JS ERROR'): print(r)
        else: out += json.loads(r) if isinstance(r, str) else r
    return out
