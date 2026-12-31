"""一次跑完的回歸測試。每一項都在獨立的瀏覽器空間裡跑，最後只列出數量與失敗項目。

用法（在專案根目錄）：
  python tests/run.py                     全部
  python tests/run.py rules cloud         只跑名字開頭符合的
  python tests/run.py --list              列出有哪些項目
  --jobs 1       一次只跑一項，電腦比較不會卡（預設 3）
  --timeout 240  單一項目最久等幾秒（預設 90；沒有顯示卡的環境請放寬）
有失敗或逾時時，結束代碼是 1。"""
import asyncio, gzip, json, pathlib, sys, time, urllib.request
HERE = pathlib.Path(__file__).resolve().parent; ROOT = HERE.parent; sys.path.insert(0, str(ROOT / 'tools')); import cdp

SCREENS = [(844, 390, 1), (390, 844, 1), (750, 342, 1), (667, 375, 1), (360, 640, 1), (932, 430, 1), (1024, 768, 0), (1366, 768, 0)]   # 寬、高、是不是觸控手機
rd = lambda p: (HERE / p).read_text(encoding='utf-8')
CHECK = "await ready;for(let i=0;i<1200&&!window.result;i++)await new Promise(r=>setTimeout(r,50));!window.result?'NG 檢查頁沒有跑完':result.bad.length?result.bad.map(x=>'NG '+JSON.stringify(x)).join('\\n'):'OK 沒有問題'"


def jobs():
    one = lambda js, page='tools/ui.html': [dict(page=page, js=js)]
    J = {'content': one(CHECK, 'tools/check.html'), 'content-mod': one(CHECK, 'tools/check.html?mods=example')}   # 內容有沒有打錯字、缺插圖、卡關的選項
    for n in (1, 2, 3): J[f'rules{n}'] = one(rd(f'rules{n}.js'))                                                  # 技能、狀態、聖物的規則細節
    J['cloud'] = one('window.__src = ' + json.dumps((ROOT / 'src/ui/cloud.js').read_text(encoding='utf-8')) + ';\n' + rd('cloud.js'))   # 用假的雲端測試存檔同步
    J['coach'] = [dict(page='tools/ui.html?rs=a&draw=0', js=rd('coach.js').replace('await T.rdy;', 'await T.rdy;WARP.play();', 1))]                                                                              # 新手教學的流程與按鍵攔截
    J['gains'] = [dict(page='tools/ui.html?rs=a&draw=0', js=rd('gains.js').replace('await T.rdy;', 'await T.rdy;WARP.play();', 1))]                                                                              # 治療與護盾的預覽和實際結果一樣
    J['forecast'] = [dict(page='tools/ui.html?rs=a&draw=0', js=rd('forecast.js'))] + [dict(js=f'await FC.rules({k}, {k + 30})') for k in (0, 30, 60)] + [dict(js=f"await FC.dom('{p}', {f})") for p, f in (('fighter,wizard,cleric', "['ghoul','ghoul','skeleton']"), ('paladin,rogue,bard', "['golem','ghoul']"), ('monk,warlock,barbarian', "['myconid','raven']"))]   # 畫面上寫多少就打多少
    for f in ('coach-sizes', 'keys', 'keys-targets'): J[f] = json.loads(rd(f'ui/{f}.json'))                       # 手機上的教學；鍵盤、解骰、隊友技能
    for i, x in enumerate(('fighter,wizard,cleric', 'rogue,barbarian,monk', 'bard,paladin,warlock'), 1):         # 戰鬥版面：九個職業的全部技能 × 各種螢幕
        go = "await T.rdy;G.Meta.d.tips={battle:1};await T.battle({party:'%s',seed:'n1',lvl:5});'OK 進入戰鬥'" % x
        J[f'layout{i}'] = [dict(page='tools/ui.html', js=rd('layout.js') + go, w=844, h=390, touch=True)] + [dict(js=f"await LAY('{w}x{h}')", w=w, h=h, touch=t) for w, h, t in SCREENS]
    for k in ('boss', 'crowd', 'ledger'): J[k] = [dict(page='tools/ui.html?rs=a&draw=0', js=rd('fight.js') + "await T.rdy;WARP.play();G.Meta.d.tips={battle:1,delve:1};'OK 準備好了'", w=844, h=390, touch=True)] + [dict(js=f"await {k.upper()}('{w}x{h}')", w=w, h=h, touch=t) for w, h, t in SCREENS + [(740, 320, 1), (768, 1024, 1), (800, 900, 0)]]   # 戰場上半部的字有沒有互相蓋到：首領戰、敵人很多的時候、最長的算式；再加平板直拿與偏窄的視窗
    for i in (0, 1):                                                                                           # 兩個通關結局、戰敗、中途折返的結算 × 各種螢幕
        J[f'ending{i + 1}'] = [dict(page='tools/ui.html?go=hub', js=rd('ending.js') + 'await T.rdy;0', w=844, h=390, touch=True)] + [dict(js=f"await END('{w}x{h}', {i})", w=w, h=h, touch=t) for w, h, t in SCREENS]
    J['pick'] = [dict(page='tools/ui.html?go=hub', js=rd('pick.js') + 'await T.rdy;0', w=844, h=390, touch=True)] + [dict(js=f"await PICK('{w}x{h}')", w=w, h=h, touch=t) for w, h, t in SCREENS + [(740, 320, 1), (667, 331, 1)]]   # 選卡、選英雄；最後兩個是瀏覽器有網址列的橫拿高度
    for k in ('hub', 'title'): J[k] = [dict(page='tools/ui.html?rs=a&draw=0', js=rd('hub.js') + "await T.rdy;WARP.play();'OK 準備好了'", w=844, h=390, touch=True)] + [dict(js=f"await {k.upper()}('{w}x{h}')", w=w, h=h, touch=t) for w, h, t in SCREENS + [(740, 320, 1), (568, 320, 1), (320, 568, 1), (720, 405, 0), (768, 1024, 1), (1920, 1080, 0)]]   # 聖堂的上排、小字、對白和選單有沒有互相蓋到；標題的小字與更新日誌
    J['select'] = [dict(page='tools/ui.html?rs=a&draw=0', js=rd('select.js') + "await T.rdy;WARP.play();'OK 準備好了'", w=1280, h=720)] + [dict(js=f"await SELECT('{w}x{h}')", w=w, h=h, touch=t) for w, h, t in SCREENS + [(1280, 720, 0), (1280, 600, 0), (1920, 1080, 0), (1440, 900, 0), (1100, 900, 0), (900, 800, 0), (720, 520, 0), (2560, 1080, 0)]]   # 選角：角色不變形、規則、刻度、每日試煉都放得下
    for k, V in {'gloss1': [(1280, 720, 0, ['hit', 'turn', 'dice', 'delve'])], 'gloss2': [(1280, 720, 0, ['grow', 'type', 'st']), (844, 390, 1, ['hit']), (390, 844, 1, ['hit', 'delve'])]}.items():   # 新手圖鑑：每個詞的圖和字都放得下
        J[k] = [dict(page='tools/ui.html?rs=a&draw=0', js=rd('gloss.js') + "await T.rdy;WARP.play();'OK 準備好了'", w=1280, h=720)] + [dict(js=f"await GLOSS('{w}x{h}','{g}')", w=w, h=h, touch=t) for w, h, t, L in V for g in L]
    J['glosstip'] = [dict(page='tools/ui.html?rs=a&draw=1', js=rd('gloss.js') + "await T.rdy;WARP.play();await GLOSSTIP()", w=1280, h=720)]   # 說明裡的 1d8+4 停上去跳得出意思，骰子每一面都不一樣
    J['seats'] = [dict(page='tools/ui.html?rs=a&draw=0', js=rd('seats.js') + "await T.rdy;G.Meta.d.tips={battle:1,delve:1};WARP.play();await SEATS()", w=1280, h=720)] + [dict(js=f"await SEATFIT('{w}x{h}')", w=w, h=h) for w, h in [(1280, 720), (1366, 768), (1920, 1080), (1280, 600), (1100, 900), (2560, 1080)]]
    J['select-pane'] = [dict(page='tools/ui.html?rs=a&draw=1', js=rd('select.js') + "await T.rdy;WARP.play();'OK 準備好了'", w=1280, h=720)] + [dict(js=f"await PANE('{w}x{h}')", w=w, h=h, touch=t) for w, h, t in [(844, 390, 1), (390, 844, 1), (900, 800, 0), (1100, 900, 0), (1920, 1080, 0)]]   # 選角：九個角色都選中時，量真正畫出來的邊，不變形、不蓋到隔壁
    J['shop'] = [dict(page='tools/ui.html?rs=a&draw=0', js=rd('shop.js') + "await T.rdy;WARP.play();G.Meta.d.tips={battle:1,delve:1};'OK 準備好了'", w=844, h=390, touch=True)] + [dict(js=f"await SHOP('{w}x{h}')", w=w, h=h, touch=t) for w, h, t in SCREENS + [(740, 320, 1), (667, 331, 1)]]   # 商店的服務固定看得到
    more = SCREENS + [(740, 320, 1), (568, 320, 1), (768, 1024, 1), (800, 900, 0), (1920, 1080, 0)]; warp = "await T.rdy;WARP.play();G.Meta.d.tips={battle:1,delve:1};'OK 準備好了'"
    for i, call in enumerate(("EVENT('%s', 'wizard,bard,cleric', 1)", "EVENT('%s', 'barbarian,warlock,paladin', 0)", "RESULT('%s', 'fighter,rogue,monk')")):        # 事件、寶箱、陷阱、菁英：東西帶滿時的選項、身無分文時上鎖的選項、每個選項成功與失敗的結果
        for k in range(n := (2, 2, 4)[i]): J[f'event{i * 2 + k + 1}'] = [dict(page='tools/ui.html?rs=a&draw=0', js=rd('event.js') + warp, w=844, h=390, touch=True)] + [dict(js='await ' + call % f'{w}x{h}', w=w, h=h, touch=t) for w, h, t in more[k::n]]
    J['tribute'] = [dict(page='tools/ui.html?rs=a&draw=0', js=rd('tribute.js') + warp), dict(js='await VIGIL()')] + [dict(js=f"await TRIBUTE('{w}x{h}', {i % 2})", w=w, h=h, touch=t) for i, (w, h, t) in enumerate([(1280, 720, 0), (1280, 720, 0), (1920, 1080, 0), (844, 390, 1), (390, 844, 1)])]   # 墓王的骨手、替骨兵守夜
    go = "await T.rdy;G.Meta.d.tips={battle:1};await T.battle({party:'fighter,wizard,cleric',seed:'s3',lvl:3});await CALM(%d)"  # 系統開了「減少動態」時，數字與橫幅照樣看得到
    J['calm'] = [dict(page='tools/ui.html', js=rd('calm.js') + go % c, w=844, h=390, touch=True, calm=bool(c)) for c in (1, 0)]
    J['woes'] = [dict(page='tools/ui.html?rs=a&draw=0', js=rd('woes.js') + f"await WOES('{w}x{h}')", w=w, h=h, touch=t) for w, h, t in [(1280, 720, 0), (844, 390, 1), (390, 844, 1), (667, 375, 1)]]   # 異界刻度 4：每下一層之前挑一種麻煩
    J['held'] = [dict(page='tools/ui.html?rs=a&draw=0', js=rd('held.js'))]   # 擲骰、抽卡後重新整理，不能免費再來一次
    old = 'window.__old = ' + gzip.decompress((HERE / 'saves/1.1.0.json.gz').read_bytes()).decode() + ';\n' + rd('upgrade.js'); up = lambda *L: [dict(page='tools/ui.html?rs=a&draw=0', js=old)] + [dict(js=f'await UP.{x}') for x in L]
    J['upgrade'] = up('open()', 'code()', 'cloud()'); J['upgrade-play'] = up("play('墓王戰，舊的沒有衛兵')", "play('最後首領')")   # 舊玩家更新：1.1.0 的存檔打得開、進度沒少、接得下去
    J['sim'] = [dict(page=f'tools/ui.html?rs={rs}&draw={d}', js=rd('sim.js') + f"await SIM('{t}')") for t, rs, d in (('clock', 'a', 0), ('one', 'a', 0), ('two', 'a', 0), ('draw', 'a', 1), ('other', 'b', 0))]   # 模擬工具：種子、時鐘、跳關、不畫圖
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


# 換視窗大小：等瀏覽器的 resize 通知真的到了，再讓遊戲重排一次才開始量。
# 分頁多、電腦忙的時候通知會晚到，模擬時鐘又跑得比真實時間快很多，不等的話會量到「視窗是新的、鏡頭還是舊的」的畫面
HEAR = "window.__turn = new Promise(r => addEventListener('resize', r, { once: true })); 0"
TURN = "await Promise.race([window.__turn, window.WARP && WARP.sleep ? WARP.sleep(5000) : new Promise(r => setTimeout(r, 5000))]); if (window.G && G.app && G.app.resize && G.app.cur) G.app.resize(); 0"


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
                        sz = (s.get('w', 1280), s.get('h', 720), bool(s.get('touch')))
                        turn = size and sz[:2] != size[:2] and not s.get('page')
                        if turn: await p.js(HEAR, limit)
                        if sz != size: await p.send('Emulation.setDeviceMetricsOverride', width=sz[0], height=sz[1], deviceScaleFactor=1, mobile=sz[2]); await p.send('Emulation.setTouchEmulationEnabled', enabled=sz[2], maxTouchPoints=5 if sz[2] else 1); size = sz
                        if turn: await p.js(TURN, limit)
                        if 'calm' in s: await p.calm(s['calm'])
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
