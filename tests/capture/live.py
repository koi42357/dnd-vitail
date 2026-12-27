"""用真實的滑鼠鍵盤事件、真實的速度操作遊戲，一步一步看。
   python tests/capture/live.py open <頁面> [--w --h]     開一個常駐分頁（例如 dev.html）
   python tests/capture/live.py do <動作>...               動作：click:文字或選擇器 | xy:x,y | hover:x,y | key:按鍵 | wait:毫秒 | shot:名稱 | js:程式碼 | until:運算式
   截圖放在 out/live/。瀏覽器會留在背景給下一個指令用，看完要執行 python tools/cdp.py stop 關掉"""
import sys, json, asyncio, urllib.request, base64, time, os
import pathlib; HERE = pathlib.Path(__file__).resolve().parent; ROOT = HERE.parents[1]; OUT = ROOT / 'out'; sys.path.insert(0, str(ROOT / 'tools')); import cdp, websockets
OUT.mkdir(exist_ok=True); ST = str(OUT / 'live.json')
F = r'''(q=>{const vis=e=>{const r=e.getBoundingClientRect();if(r.width<2||r.height<2)return 0;const s=getComputedStyle(e);return s.visibility!=='hidden'&&s.display!=='none'&&+s.opacity>.05};let L=[];if(/^[.#\[]/.test(q))L=[...document.querySelectorAll(q)];else{L=[...document.querySelectorAll('button,[role=button],.sw,.hm,.op,.ubody,.slot,.skb,.pcard,.hrow')].filter(e=>e.innerText&&e.innerText.replace(/\s+/g,' ').includes(q)||(e.getAttribute('aria-label')||'').includes(q))}L=L.filter(vis);const e=L[L.length-1];if(!e)return null;const r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2,(e.innerText||'').replace(/\s+/g,' ').slice(0,40),L.length]})'''
async def main():
    a = sys.argv[1:]; opt = lambda k, d: a[a.index(k) + 1] if k in a else d
    if a[0] == 'open':
        w, h = int(opt('--w', 1280)), int(opt('--h', 720)); cdp.start(keep=True)
        t = json.loads(urllib.request.urlopen(urllib.request.Request(f'http://127.0.0.1:{cdp.PORT}/json/new?about:blank', method='PUT')).read())
        json.dump({'ws': t['webSocketDebuggerUrl'], 'w': w, 'h': h}, open(ST, 'w'))
        async with websockets.connect(t['webSocketDebuggerUrl'], max_size=None) as ws:
            p = cdp.Page(ws); await p.send('Page.enable'); await p.send('Runtime.enable'); await p.send('Emulation.setDeviceMetricsOverride', width=w, height=h, deviceScaleFactor=1, mobile=w < 600); await p.send('Emulation.setFocusEmulationEnabled', enabled=True)
            wi = await p.send('Browser.getWindowForTarget'); await p.send('Emulation.clearDeviceMetricsOverride'); d = [0, 0]
            for _ in range(3):
                await p.send('Browser.setWindowBounds', windowId=wi['windowId'], bounds={'width': w + d[0], 'height': h + d[1]}); await asyncio.sleep(.25); r = await p.js('[innerWidth,innerHeight]'); d = [d[0] + w - r[0], d[1] + h - r[1]]
            print('視窗', await p.js('[innerWidth,innerHeight]'))
            await p.send('Page.navigate', url=cdp.to_url(a[1])); t0 = time.time()
            while time.time() - t0 < 40:
                try:
                    if await p.js('!!(window.G&&G.app&&G.app.ready)'): break
                except Exception: pass
                await asyncio.sleep(.1)
            print('就緒', round(time.time() - t0, 2), '秒', p.logs[-5:])
        return
    s = json.load(open(ST))
    async with websockets.connect(s['ws'], max_size=None) as ws:
        p = cdp.Page(ws); await p.send('Runtime.enable'); await p.send('Page.enable')
        async def click(x, y):
            for t in ('mouseMoved', 'mousePressed', 'mouseReleased'):
                await p.send('Input.dispatchMouseEvent', type=t, x=x, y=y, button='none' if t == 'mouseMoved' else 'left', clickCount=0 if t == 'mouseMoved' else 1); await asyncio.sleep(.03)
        for c in a[1:]:
            k, _, v = c.partition(':')
            if k == 'click':
                r = None; t0 = time.time()
                while not r and time.time() - t0 < 6: r = await p.js(f'{F}({json.dumps(v)})'); await asyncio.sleep(.05)
                if not r: print('找不到', v); continue
                print('點擊', r[2], r[3]); await click(r[0], r[1])
            elif k == 'xy': x, y = map(float, v.split(',')); await click(x, y)
            elif k == 'hover': x, y = map(float, v.split(',')); await p.send('Input.dispatchMouseEvent', type='mouseMoved', x=x, y=y)
            elif k == 'key':
                M = {'Enter': 13, 'Escape': 27, 'Tab': 9, ' ': 32, 'ArrowLeft': 37, 'ArrowUp': 38, 'ArrowRight': 39, 'ArrowDown': 40}; vk = M.get(v, ord(v.upper()) if len(v) == 1 else 0); tx = '\r' if v == 'Enter' else v if len(v) == 1 else ''
                await p.send('Input.dispatchKeyEvent', type='keyDown', key=v, code=('Key' + v.upper()) if v.isalpha() and len(v) == 1 else '', text=tx, windowsVirtualKeyCode=vk); await asyncio.sleep(.04); await p.send('Input.dispatchKeyEvent', type='keyUp', key=v, windowsVirtualKeyCode=vk)
            elif k == 'wait': await asyncio.sleep(int(v) / 1000)
            elif k == 'shot':
                d = os.path.join(os.path.dirname(ST), 'live'); os.makedirs(d, exist_ok=True); r = await p.send('Page.captureScreenshot', format='png'); open(os.path.join(d, v + '.png'), 'wb').write(base64.b64decode(r['data']))
            elif k == 'js': print('js', await p.js(v))
            elif k == 'until':
                t0 = time.time()
                while time.time() - t0 < 30:
                    if await p.js(f'!!({v})'): break
                    await asyncio.sleep(.08)
                else: print('等不到', v)
                print('等了', round(time.time() - t0, 1))
        for l in p.logs: print('LOG', l[:400])
asyncio.run(main())
