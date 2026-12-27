"""一次開啟頁面、連續截多張圖，最後可拼成一張總覽。
用法：python tools/multi.py <步驟.json> <輸出資料夾> [--w 1280 --h 720] [--sheet 欄數 --sw 縮圖寬]
步驟.json：[{"page": "tools/x.html?..", "js": "程式碼", "wait": 300, "name": "檔名"}, …]；沒有 page 就沿用目前頁面。
每一步可以加 "w"、"h" 指定畫面大小，加 "touch": true 模擬觸控手機，加 "calm": true 模擬系統開了「減少動態」。"""
import asyncio, base64, io, json, sys, pathlib
import cdp

async def go(steps, out, w, h):
    import websockets, urllib.request
    req = urllib.request.Request(f'http://127.0.0.1:{cdp.PORT}/json/new?about:blank', method='PUT'); tab = json.loads(urllib.request.urlopen(req).read()); files = []
    try:
        async with websockets.connect(tab['webSocketDebuggerUrl'], max_size=None, origin=None, ping_interval=None) as ws:
            p = cdp.Page(ws); await p.send('Page.enable'); await p.send('Runtime.enable'); await p.send('Network.enable'); await p.send('Network.setCacheDisabled', cacheDisabled=True); size = None
            for s in steps:
                sz = (s.get('w', w), s.get('h', h), bool(s.get('touch')))
                if sz != size: await p.send('Emulation.setDeviceMetricsOverride', width=sz[0], height=sz[1], deviceScaleFactor=1, mobile=sz[2]); await p.send('Emulation.setTouchEmulationEnabled', enabled=sz[2], maxTouchPoints=5 if sz[2] else 1); size = sz
                if 'calm' in s: await p.calm(s['calm'])
                if s.get('page'):
                    p.loaded.clear(); await p.send('Page.navigate', url=cdp.to_url(s['page']))
                    for _ in range(600):
                        if p.loaded.is_set(): break
                        await p.pump(.05)
                if s.get('js'):
                    r = await p.js(s['js'])
                    if r is not None: print(s.get('name', ''), '→', str(r)[:200000])
                await p.pump(s.get('wait', 200) / 1000)
                if s.get('name'):
                    d = await p.send('Page.captureScreenshot', format='png'); f = out / (s['name'] + '.png'); f.write_bytes(base64.b64decode(d['data'])); files.append(f)
            for l in p.logs: print(l[:600])
    finally:
        try: urllib.request.urlopen(f"http://127.0.0.1:{cdp.PORT}/json/close/{tab['id']}").read()
        except Exception: pass
    return files

if __name__ == '__main__':
    a = sys.argv[1:]; steps = json.load(open(a[0], encoding='utf-8')); out = pathlib.Path(a[1]); out.mkdir(parents=True, exist_ok=True); cdp.start()
    files = asyncio.run(go(steps, out, int(cdp.opt(a, '--w', '1280')), int(cdp.opt(a, '--h', '720'))))
    n = int(cdp.opt(a, '--sheet', '0'))
    if n:
        from PIL import Image, ImageDraw
        sw = int(cdp.opt(a, '--sw', '640')); ims = [Image.open(f).convert('RGB') for f in files]; th = [i.resize((sw, round(i.height * sw / i.width))) for i in ims]; rows = [th[i:i + n] for i in range(0, len(th), n)]; H = sum(max(i.height for i in r) for r in rows); S = Image.new('RGB', (sw * n, H)); y = 0
        k = 0
        for r in rows:
            for x, i in enumerate(r): S.paste(i, (x * sw, y)); ImageDraw.Draw(S).text((x * sw + 6, y + 4), files[k].stem, fill=(255, 255, 0)); k += 1
            y += max(i.height for i in r)
        S.save(out / '_sheet.png'); print('總覽', out / '_sheet.png')
