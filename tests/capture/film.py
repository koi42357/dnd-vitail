"""以真實速度連續截圖，把一段遊玩過程排成總覽圖。先用 live.py open 開好頁面，再執行這支。
   python tests/capture/film.py <名稱> <秒數> <間隔秒> [--start "<JS>"] [--until "<運算式>"] [--cols 4 --per 16 --sw 480]   輸出在 out/film/"""
import sys, json, asyncio, urllib.request, base64, time, os, io
import pathlib; HERE = pathlib.Path(__file__).resolve().parent; ROOT = HERE.parents[1]; OUT = ROOT / 'out'; sys.path.insert(0, str(ROOT / 'tools')); import cdp, websockets
from PIL import Image, ImageDraw
a = sys.argv[1:]; opt = lambda k, d: a[a.index(k) + 1] if k in a else d
async def main():
    name, sec, gap = a[0], float(a[1]), float(a[2]); s = json.load(open(OUT / 'live.json')); W, H = int(opt('--w', 1280)), int(opt('--h', 720)); sw = int(opt('--sw', 480)); cols = int(opt('--cols', 4)); per = int(opt('--per', 16)); fr = []
    async with websockets.connect(s['ws'], max_size=None) as ws:
        p = cdp.Page(ws); await p.send('Runtime.enable'); await p.send('Page.enable')
        if '--start' in a: print('start', str(await p.js(opt('--start', '')))[:300])
        if '--until' in a:
            t0 = time.time()
            while time.time() - t0 < 70 and not await p.js('!!(' + opt('--until', '') + ')'): await asyncio.sleep(.02)
            print('快轉', round(time.time() - t0, 1), await p.js('WARP.slow();T.o.step=520;T.r?T.r.floor+"層"+T.r.steps+"步":0'))
        t0 = time.time(); n = 0
        while time.time() - t0 < sec:
            t = time.time(); r = await p.send('Page.captureScreenshot', format='jpeg', quality=82); im = Image.open(io.BytesIO(base64.b64decode(r['data']))).convert('RGB'); lab = await p.js('window.T&&T.out?T.out.last+"|"+G.app.name+"|"+(T.r?T.r.floor+"層"+T.r.steps+"步":""):G.app.name'); fr.append((round(t - t0, 1), str(lab), im)); n += 1
            await asyncio.sleep(max(0, gap - (time.time() - t)))
        print('錯誤', await p.js('JSON.stringify([window.errs||[],G.app.errs||[],window.T&&T.out?T.out.bad:[]])'))
        for l in p.logs: print('LOG', l[:300])
    (OUT / 'film').mkdir(parents=True, exist_ok=True); from PIL import ImageFont
    ft = None
    for f in ('C:/Windows/Fonts/msjh.ttc', '/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc'):
        if ft is None and os.path.exists(f): ft = ImageFont.truetype(f, 13)
    h = round(sw * fr[0][2].height / fr[0][2].width)
    for k in range(0, len(fr), per):
        L = fr[k:k + per]; rows = -(-len(L) // cols); S = Image.new('RGB', (cols * sw, rows * (h + 18))); d = ImageDraw.Draw(S)
        for i, (t, lab, im) in enumerate(L): x, y = i % cols * sw, i // cols * (h + 18); S.paste(im.resize((sw, h), Image.LANCZOS), (x, y + 18)); d.text((x + 4, y + 1), f'{t}s {lab}'[:60], fill='#ffe08a', font=ft)
        S.save(OUT / 'film' / f'{name}_{k // per}.png'); print(f'{name}_{k // per}.png', S.size)
asyncio.run(main())
