"""模擬手機切到別的 App 時繪圖資源被系統收回，檢查遊戲會不會存檔、提示並自動接回原處。每個情境用獨立的瀏覽器空間。

用法（在專案根目錄）：
  python tests/lost.py                    全部 10 個情境，直接測 dev.html（也就是目前的 src/）
  python tests/lost.py title delve        只跑指定的情境：title soon hub delve battle dice hidden modal nostore route
  --url 網址     改測別的地方，例如 index.html 或正式網站
  --jobs 1       一次只跑一個（預設 4）
  --slow 4       所有等待時間放寬 4 倍，給沒有顯示卡的環境用
  --out 資料夾   截圖放哪裡（預設 out/lost）
有失敗時，結束代碼是 1。"""
import sys, asyncio, json, urllib.request, base64, pathlib, time
HERE = pathlib.Path(__file__).resolve().parent; ROOT = HERE.parent; sys.path.insert(0, str(ROOT / 'tools')); import cdp, websockets
only = sys.argv[1:]; URL = cdp.to_url(cdp.opt(only, '--url', 'dev.html')); JOBS = int(cdp.opt(only, '--jobs', '4')); SLOW = float(cdp.opt(only, '--slow', '1')); OUT = pathlib.Path(cdp.opt(only, '--out', str(ROOT / 'out/lost'))); OUT.mkdir(parents=True, exist_ok=True)
MAIN = "G.gfx.gl.getExtension('WEBGL_lose_context').loseContext()"; DICE = "G.Dice.canvas().getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()"
LATER = "{const pn=performance.now.bind(performance);performance.now=()=>pn()+30000}"      # 當成已經玩了一陣子
RUN = "G.Meta.d.tips={battle:1,delve:1};G.Meta.save();const run=G.Meta.start({party:['fighter','rogue','wizard'],seed:'site1'});G.Dungeon.enterFloor(run,'crypt');G.app.save(run);await G.app.go('delve',{run},{cut:1});await U(()=>G.app.dv&&!G.app.dv.lock);"
U = f"const SLOW={SLOW};" + "const U=async(f,ms)=>{const t=Date.now();while(Date.now()-t<(ms||9000)*SLOW){if(f())return true;await new Promise(r=>setTimeout(r,50))}return false};"
FOES = "G.app.bt.C.foes.map(x=>x.id||x.def&&x.def.id).join()"
class P(cdp.Page):
    def __init__(s, ws): super().__init__(ws); s.bad = []
    def on_event(s, m):
        super().on_event(m); k = m.get('method')
        if k == 'Network.responseReceived' and m['params']['response']['status'] >= 400: s.bad.append(f"{m['params']['response']['status']} {m['params']['response']['url']}")
        if k == 'Network.loadingFailed' and not m['params'].get('canceled'): s.bad.append('載入失敗 ' + m['params'].get('errorText', ''))
        if k == 'Log.entryAdded' and m['params']['entry']['level'] == 'error': s.bad.append('紀錄 ' + m['params']['entry']['text'][:200])
async def ready(p, ms=20000):
    t = time.time()
    while time.time() - t < ms / 1000 * SLOW:
        try:
            if await p.js('!!(window.G&&G.app&&G.app.ready&&!window.__old)', 5) is True: return True
        except Exception: pass
        await p.pump(.1)
    return False
async def shot(p, n): (OUT / (n + '.png')).write_bytes(base64.b64decode((await p.send('Page.captureScreenshot', format='png'))['data']))
R = []; ok = lambda n, c, x='': R.append(('OK ' if c else 'NG ') + n + ((' → ' + str(x)[:300]) if x != '' and not c else ''))
SEE = "(()=>{const e=document.elementFromPoint(innerWidth/2,innerHeight/2);return !!(e&&e.closest('#boot'))})()"
SOON = "await new Promise(r=>setTimeout(r,250));"                                        # 提示只顯示 0.7 秒就重新載入，所以由頁面自己在 0.25 秒時檢查，電腦再忙也不會錯過

async def title(p):
    ok('標題：出現提示', await p.js(LATER + 'window.__old=1;' + MAIN + ';' + SOON + SEE)); ok('標題：自動重新載入', await ready(p)); ok('標題：回到標題', await p.js('G.app.name') == 'title')
async def soon(p):
    await p.js('window.__old=1;' + MAIN); await p.pump(2.2); ok('剛載入就遺失：不會一直重新載入', await p.js('window.__old') == 1); ok('剛載入就遺失：有提示與按鈕', '恢復畫面' in str(await p.js("document.querySelector('#boot').innerText"))); await shot(p, 'soon')
    x, y = await p.js("(()=>{const r=document.querySelector('#boot .btn').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()")
    for t in ('mousePressed', 'mouseReleased'): await p.send('Input.dispatchMouseEvent', type=t, x=x, y=y, button='left', clickCount=1)
    ok('剛載入就遺失：按按鈕會恢復', await ready(p))
async def hub(p):
    await p.js(U + LATER + "await G.app.go('hub',{},{cut:1});window.__old=1;" + MAIN); ok('聖堂：自動重新載入', await ready(p)); await p.pump(.5); ok('聖堂：直接回聖堂', await p.js('G.app.name') == 'hub'); ok('聖堂：聲音還沒啟動', await p.js('G.audio.on') is False)
    for t in ('mousePressed', 'mouseReleased'): await p.send('Input.dispatchMouseEvent', type=t, x=20, y=300, button='left', clickCount=1)
    await p.pump(.6); ok('聖堂：點一下聲音就啟動', await p.js('G.audio.on') is True); ok('聖堂：標記已清掉', await p.js("sessionStorage.getItem('vitrail.back')") is None)
async def delve(p):
    a, see = await p.js(U + LATER + RUN + "let n=0;for(const d of [0,1,3,0,1,2,3,0]){if(n>=3)break;const q=run.steps;G.app.dv.act(d);await U(()=>!G.app.dv.lock||G.ui.modals.length||document.querySelector('.evp'),2500);if(run.steps>q)n++;if(G.app.dv.lock)break}if(G.ui.modals.length)G.ui.modals[0].close(null);window.__old=1;const s=[run.seed,run.floor,run.steps,run.pos.x,run.pos.y,run.pos.d,run.light,run.gold].join();" + MAIN + ';' + SOON + '[s,' + SEE + ']')
    ok('迷宮：提示蓋在最上層', see); await shot(p, 'delve_lost'); ok('迷宮：自動重新載入', await ready(p)); ok('迷宮：自動接回', await p.js(U + "await U(()=>G.app.name==='delve'&&G.app.dv&&!G.app.dv.lock,15000)")); b = await p.js("{const r=G.app.dv.run;[r.seed,r.floor,r.steps,r.pos.x,r.pos.y,r.pos.d,r.light,r.gold].join()}"); ok('迷宮：位置與狀態相同', a == b, f'{a} / {b}'); await p.pump(.6); await shot(p, 'delve_back')
def battle(name, how):
    async def f(p):
        a = await p.js(U + LATER + RUN + "const b=G.Run.makeBattle(run,G.app.rng(run),{});run.tasks.unshift({t:'battle',b});G.app.save(run);await G.app.go('battle',{run,b},{cut:1});await U(()=>G.app.bt&&!G.app.bt.busy);window.__old=1;const s=" + FOES + "+'|'+run.party.map(h=>h.hp).join();" + how + ";s")
        ok(name + '：自動重新載入', await ready(p), a); ok(name + '：自動回到戰鬥', await p.js(U + "await U(()=>G.app.name==='battle'&&G.app.bt&&!G.app.bt.busy,20000)"), await p.js('G.app.name')); b = await p.js(FOES + "+'|'+G.app.bt.run.party.map(h=>h.hp).join()"); ok(name + '：同一場戰鬥', a == b, f'{a} / {b}'); await p.pump(.5); await shot(p, 'battle_' + ('dice' if how == DICE else 'main'))
    return f
async def hidden(p):
    await p.js(U + LATER + RUN + "let hid=true;Object.defineProperty(document,'hidden',{get:()=>hid,configurable:true});window.show=()=>{hid=false;document.dispatchEvent(new Event('visibilitychange',{bubbles:true}))};document.dispatchEvent(new Event('visibilitychange',{bubbles:true}));window.__old=1;" + MAIN); await p.pump(2.5); ok('背景分頁：先不重新載入', await p.js('window.__old') == 1); ok('背景分頁：進度已存', await p.js("!!localStorage.getItem('vitrail.run')")); await p.js('show()'); ok('背景分頁：回來才恢復', await ready(p)); ok('背景分頁：接回迷宮', await p.js(U + "await U(()=>G.app.name==='delve'&&!G.app.dv.lock,15000)"))
async def modal(p):
    ok('開著選單：提示仍在最上層', await p.js(U + LATER + RUN + "G.settings({run});await new Promise(r=>setTimeout(r,400));window.__old=1;" + MAIN + ';' + SOON + SEE) is True); ok('開著選單：恢復', await ready(p)); ok('開著選單：接回迷宮', await p.js(U + "await U(()=>G.app.name==='delve'&&!G.app.dv.lock,15000)"))
async def nostore(p):
    await p.js(U + LATER + RUN + "Object.defineProperty(window,'sessionStorage',{get(){throw new Error('blocked')}});window.__old=1;" + MAIN); ok('無法記錄狀態：仍會重新載入', await ready(p)); ok('無法記錄狀態：回標題', await p.js('G.app.name') == 'title'); ok('無法記錄狀態：冒險還在', await p.js('!!G.Meta.loadRun()'))
async def route(p):
    await p.js(U + LATER + "G.Meta.d.tips={battle:1,delve:1};G.Meta.save();const run=G.Meta.start({party:['fighter','rogue','wizard'],seed:'site2'});G.app.save(run);await G.app.go('route',{run},{cut:1});await new Promise(r=>setTimeout(r,500));window.__old=1;" + MAIN); ok('選路線：恢復', await ready(p)); ok('選路線：接回同一畫面', await p.js(U + "await U(()=>G.app.name==='route'&&document.querySelectorAll('.route button,.rcard,.rw').length>=0,9000)"), await p.js('G.app.name'))
ALL = {'title': (title, 1280, 720), 'soon': (soon, 390, 844), 'hub': (hub, 1280, 720), 'delve': (delve, 390, 844), 'battle': (battle('戰鬥（主畫面）', MAIN), 1280, 720), 'dice': (battle('戰鬥（骰子）', DICE), 390, 844), 'hidden': (hidden, 390, 844), 'modal': (modal, 844, 390), 'nostore': (nostore, 1280, 720), 'route': (route, 390, 844)}

async def main():
    sys.stdout.reconfigure(encoding='utf-8'); cdp.start(); t0 = time.time(); base = f'http://127.0.0.1:{cdp.PORT}'; bw = json.loads(urllib.request.urlopen(base + '/json/version').read())['webSocketDebuggerUrl']; T = {k: v for k, v in ALL.items() if not only or k in only}
    async with websockets.connect(bw, max_size=None) as ws:
        B = cdp.Page(ws); tg = {}
        for k, (f, w, h) in T.items(): c = (await B.send('Target.createBrowserContext', disposeOnDetach=True))['browserContextId']; tg[k] = (await B.send('Target.createTarget', url='about:blank', browserContextId=c))['targetId']
        sem = asyncio.Semaphore(JOBS); lk = asyncio.Lock()
        async def one(k):
            async with sem:
                try: await play(k)
                except Exception as e: ok(k + '：測試中斷', False, repr(e))
                async with lk: await B.send('Target.closeTarget', targetId=tg[k])   # 跑完就關掉，不然它會在背景繼續畫，拖慢後面的
        async def play(k):
            f, w, h = T[k]
            async with websockets.connect(f'ws://127.0.0.1:{cdp.PORT}/devtools/page/{tg[k]}', max_size=None, ping_interval=None) as ws2:
                p = P(ws2)
                for d in ('Page', 'Runtime', 'Network', 'Log'): await p.send(d + '.enable')
                await p.send('Emulation.setDeviceMetricsOverride', width=w, height=h, deviceScaleFactor=1, mobile=w < 800); await p.send('Page.navigate', url=URL)
                try:
                    if not await ready(p): ok(k + '：第一次載入', False); return
                    await asyncio.wait_for(f(p), 50 * SLOW)   # 每個情境最多 50 秒，卡住就記為失敗
                except (Exception, asyncio.TimeoutError) as e: ok(k + '：測試中斷', False, repr(e))
                e = await p.js('JSON.stringify(G.app.errs)', 8 * SLOW); x = [l for l in p.logs if 'EXCEPTION' in l or l.startswith('error')] + p.bad; ok(k + '：沒有錯誤訊息', e == '[]' and not x, f'{e} {x[:4]}')
        await asyncio.gather(*[one(k) for k in T])
    print('\n'.join(sorted(R, key=lambda s: s[:2] != 'NG'))); print(f'--- {sum(r[:2]=="OK" for r in R)} OK、{sum(r[:2]=="NG" for r in R)} NG（{time.time()-t0:.0f} 秒）'); return any(r[:2] == 'NG' for r in R)
sys.exit(asyncio.run(main()))
