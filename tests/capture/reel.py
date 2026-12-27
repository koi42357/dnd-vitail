"""即時分鏡：機器人用真實速度玩，定時截圖拼成分鏡表，用來看演出與構圖（自動試玩抓不到這類問題）。
   python tests/capture/reel.py <種子> <秒數> <間隔秒> [--w --h] [--opt JSON] [--pre JS]   輸出在 out/reel/"""
import sys, json, asyncio, urllib.request, base64, time, os, io
import pathlib; HERE = pathlib.Path(__file__).resolve().parent; ROOT = HERE.parents[1]; OUT = ROOT / 'out'; sys.path.insert(0, str(ROOT / 'tools')); import cdp, websockets
from PIL import Image, ImageDraw
async def main():
    a = sys.argv[1:]; opt = lambda k, d: a[a.index(k) + 1] if k in a else d
    seed, sec, gap = a[0], float(a[1]), float(a[2]); w, h = int(opt('--w', 1280)), int(opt('--h', 720)); extra = opt('--opt', '{}'); pre = opt('--pre', ''); cols = int(opt('--cols', 4)); sw = int(opt('--sw', 480))
    cdp.start()
    t = json.loads(urllib.request.urlopen(urllib.request.Request(f'http://127.0.0.1:{cdp.PORT}/json/new?about:blank', method='PUT')).read())
    out = str(OUT / 'reel'); os.makedirs(out, exist_ok=True); frames = []
    async with websockets.connect(t['webSocketDebuggerUrl'], max_size=None) as ws:
        p = cdp.Page(ws); await p.send('Page.enable'); await p.send('Runtime.enable'); await p.send('Emulation.setDeviceMetricsOverride', width=w, height=h, deviceScaleFactor=1, mobile=w < 600)
        await p.send('Page.navigate', url=cdp.to_url('tools/ui.html')); t0 = time.time()
        while time.time() - t0 < 30:
            try:
                if await p.js('!!(window.T&&window.G&&G.app&&G.app.ready)'): break
            except Exception: pass
            await asyncio.sleep(.1)
        await p.js('await T.rdy; 0')
        if pre: print('pre', await p.js(pre))
        if '--file' in a: await p.js('window.RD=0; ' + open(opt('--file', ''), encoding='utf-8').read() + '; 0')
        else: await p.js("window.RD=0; T.auto(Object.assign({runs:1,seed:%s,skip:1,step:260,coach:0,tour:.35,reload:0},%s)).then(r=>{window.RD=1}).catch(e=>{window.RD='錯 '+e.stack}); setTimeout(()=>{G.app.scale=1;G.app.resize()},50); 0" % (json.dumps(seed), extra))
        t0 = time.time(); i = 0
        while time.time() - t0 < sec:
            r = await p.send('Page.captureScreenshot', format='jpeg', quality=82); im = Image.open(io.BytesIO(base64.b64decode(r['data']))).convert('RGB'); im.save(os.path.join(out, f'{seed}_{i:03d}.jpg'), quality=88)
            frames.append(im.resize((sw, round(sw * h / w)), Image.LANCZOS)); i += 1
            d = await p.js('window.RD')
            if d: print('結束', d); break
            await asyncio.sleep(max(0, t0 + i * gap - time.time()))
        print('問題', json.dumps(await p.js('JSON.stringify({bad:T.out&&T.out.bad,runs:T.out&&T.out.runs,scr:T.out&&T.out.scr,errs:errs,aerr:G.app.errs,rl:window.RL})'), ensure_ascii=False)[:3000])
        for l in p.logs[-6:]: print('LOG', l[:300])
    try: urllib.request.urlopen(f"http://127.0.0.1:{cdp.PORT}/json/close/{t['id']}").read()
    except Exception: pass
    fh = frames[0].height; per = cols * max(1, int(1500 / fh)); names = []
    for k in range(0, len(frames), per):
        L = frames[k:k + per]; rows = (len(L) + cols - 1) // cols; S = Image.new('RGB', (cols * sw, rows * fh))
        for j, im in enumerate(L):
            x, y = j % cols * sw, j // cols * fh; S.paste(im, (x, y)); ImageDraw.Draw(S).text((x + 3, y + 2), str(k + j), fill=(255, 255, 0))
        n = os.path.join(out, f'{seed}_sheet{k // per}.png'); S.save(n); names.append(n)
    print(len(frames), '張', *names)
asyncio.run(main())
