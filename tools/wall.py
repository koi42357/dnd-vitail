"""全部畫面排成一面牆：走過 tools/wall.js 列的每個畫面，各拍一張，做成一頁可以搜尋、篩選、放大的網頁。遊戲改了重跑一次就更新。
用法：python tools/wall.py [--part 1/3] [--only 文字,文字] [--w 1280 --h 720]    只拍其中一份，可以同時跑好幾份（各用不同的 CDP_PORT）
      python tools/wall.py page                                          把拍好的組成 out/wall/index.html
結果放在 out/wall/，不進版控，也不放進遊戲。"""
import asyncio, base64, json, pathlib, sys, time, urllib.request
import cdp

OUT = cdp.ROOT / 'out/wall'


async def shoot(part, only, w, h):
    import websockets
    t = json.loads(urllib.request.urlopen(urllib.request.Request(f'http://127.0.0.1:{cdp.PORT}/json/new?about:blank', method='PUT')).read()); k, n = part
    async with websockets.connect(t['webSocketDebuggerUrl'], max_size=None, origin=None, ping_interval=None) as ws:
        p = cdp.Page(ws); await p.send('Page.enable'); await p.send('Runtime.enable'); await p.send('Emulation.setDeviceMetricsOverride', width=w, height=h, deviceScaleFactor=1, mobile=False); src = (cdp.ROOT / 'tools/wall.js').read_text(encoding='utf-8')

        async def load():
            p.loaded.clear(); await p.send('Page.navigate', url=cdp.to_url('tools/ui.html?rs=a'))
            while not p.loaded.is_set(): await p.pump(.05)
            return json.loads(await p.js(src + ";await T.rdy;JSON.stringify(WALL.map(x=>x.slice(0,2)))", 60))
        L = await load(); groups = list(dict.fromkeys(g for g, _ in L)); (OUT / 'img').mkdir(parents=True, exist_ok=True); (OUT / 'list.json').write_text(json.dumps(L, ensure_ascii=False), encoding='utf-8')
        size = len(L) / n; mine = [i for i in range(len(L)) if int(i / size) == k - 1 and (not only or any(o in '・'.join(L[i]) for o in only.split(',')))]; last = None
        for i in mine:
            t0 = time.time()                                            # 走到畫面之前不畫圖，只畫最後幾個影格，快很多
            if last not in (None, L[i][0]): await load()                 # 換一類就重新載入，前面留下的東西才不會跑進來
            last = L[i][0]; r = await p.js(f"WARP.run(9e8);try{{await WALL[{i}][2]()}}catch(e){{errs.push(String(e))}};WARP.pause();await WARP.run(500);document.querySelectorAll('.toast').forEach(e=>e.remove());JSON.stringify(errs.splice(0).concat(G.app.errs.splice(0)))", 90)
            await p.pump(.25); d = await p.send('Page.captureScreenshot', format='jpeg', quality=84); (OUT / f'img/{i:02d}.jpg').write_bytes(base64.b64decode(d['data'])); print(f"{'✔' if r == '[]' else '✘'} {i:02d} {L[i][0]}・{L[i][1]}（{time.time() - t0:.0f} 秒）{'' if r == '[]' else str(r)[:300]}", flush=True)


def page():
    L = json.loads((OUT / 'list.json').read_text(encoding='utf-8')); T = (cdp.ROOT / 'tools/wall.html').read_text(encoding='utf-8'); D = [dict(g=g, n=n, i=f'img/{i:02d}.jpg') for i, (g, n) in enumerate(L) if (OUT / f'img/{i:02d}.jpg').exists()]
    (OUT / 'index.html').write_text(T.replace('/*DATA*/[]', json.dumps(D, ensure_ascii=False)), encoding='utf-8'); print(f'{len(D)}／{len(L)} 個畫面 → {OUT / "index.html"}')


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8'); a = sys.argv[1:]
    if 'page' in a: page()
    else: cdp.start(); asyncio.run(shoot([int(x) for x in cdp.opt(a, '--part', '1/1').split('/')], cdp.opt(a, '--only', ''), int(cdp.opt(a, '--w', '1280')), int(cdp.opt(a, '--h', '720'))))
