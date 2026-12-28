"""把遊戲的每一種畫面各截一張：聖堂、選角、花窗、圖鑑、路線、迷宮、事件、檢定、選卡、聖物、商店、營地、戰鬥、首領、戰利品、失敗、說明、隊伍、設定。改版後快速看版面有沒有跑掉。

用法（在專案根目錄）：
  python tests/capture/screens.py [--size 844x390] [--only c1,c2,d]   尺寸常用 1366x768、390x844、844x390；--only 填畫面代號開頭
圖在 out/screens/<尺寸>/_sheet.png。每一步會印出兩個清單，都是空的才代表沒有執行錯誤。"""
import json, pathlib, subprocess, sys
ROOT = pathlib.Path(__file__).resolve().parents[2]; sys.path.insert(0, str(ROOT / 'tools')); import cdp
X="JSON.stringify([errs,G.app.errs])"; CL="G.ui.modals.slice().forEach(m=>m.close(null));"
S=[("a1hub","tools/ui.html?go=hub","await T.rdy; G.Meta.d.tips={battle:1,delve:1}; for(const m of G.all('monster')) G.Meta.d.codex.monster[m.id]={n:4,k:3}; await T.wait(900); "+X),
("a2select",None,"await G.app.go('select',{},{cut:1}); await T.wait(900); "+X),
("a3rose",None,"await G.app.go('rose',{},{cut:1}); await T.wait(900); "+X),
("a4codex",None,"await G.app.go('codex',{},{cut:1}); await T.wait(500); "+X),
("a5foe",None,"[...document.querySelectorAll('.cfoe')].find(b=>/碎光/.test(b.innerText))?.click(); await T.wait(700); "+X),
("a6route",None,CL+"{ const r=T.run({party:'warlock,paladin,monk'}); r.floor=0; r.tasks=[]; await G.app.go('route',{run:r},{cut:1}); } await T.until(T.see('.rt1')); await T.wait(900); "+X),
("b1delve",None,"await T.delve({seed:'s7',party:'fighter,rogue,wizard',biome:'fungal'}); await T.wait(900); "+X),
("b2event",None,"await T.delve({at:'event',seed:'s4',party:'fighter,rogue,wizard'}); G.app.dv.act(0); await T.until(T.see('.evp')); await T.wait(900); "+X),
("b3check",None,"await T.delve({at:'event',seed:'s4',party:'fighter,rogue,wizard'}); G.scene.check(T.r,{s:'dex',dc:0,tag:'lock'},{t:'用細針試探鎖孔'}); await T.wait(900); "+X),
("b4card",None,CL+"{ const r=T.run({party:'warlock,paladin,monk'}); r.floor=1; r.biome='crypt'; G.Dungeon.enterFloor(r,'crypt'); r.pending=['level']; G.app.go('delve',{run:r},{cut:1}); } await T.wait(2600); "+X),
("b5relic",None,CL+"{ const r=T.run({party:'warlock,paladin,monk'}); r.floor=1; r.biome='crypt'; G.Dungeon.enterFloor(r,'crypt'); r.tasks=[{t:'relic',ids:G.all('relic').slice(3,6).map(x=>x.id)}]; G.app.go('delve',{run:r},{cut:1}); } await T.wait(2600); "+X),
("b6shop",None,CL+"await T.delve({at:'shop',seed:'s6',party:'fighter,bard,rogue',set:r=>{r.gold=140}}); G.app.dv.act(0); await T.until(T.see('.evp')); await T.wait(900); "+X),
("b7camp",None,"await T.delve({at:'camp',seed:'s5',party:'barbarian,cleric,wizard'}); G.app.dv.act(0); await T.until(T.see('.evp')); await T.wait(1200); "+X),
("c1battle",None,"await T.battle({party:'fighter,wizard,cleric',seed:'n1',lvl:5,biome:'crypt',floor:1}); await T.wait(700); "+X),
("c2boss",None,"await T.battle({party:'fighter,wizard,cleric',seed:'n2',lvl:9,biome:'cathedral',floor:3,boss:1}); await T.wait(900); "+X),
("c3loot",None,"if(G.app.name!=='battle') await T.battle({party:'monk,bard,paladin',seed:'n6',lvl:4,biome:'fungal',floor:1}); { const B=G.app.bt,C=B.C; for(const f of C.foes){f.hp=0;f.dead=true} C.win=true; C.phase='over'; B.finish(); } await T.wait(5200); "+X),
("c4lose","tools/ui.html?go=hub","await T.rdy; G.Meta.d.tips={battle:1,delve:1}; await T.battle({party:'monk,bard,paladin',seed:'n6',lvl:4,biome:'fungal',floor:1}); { const B=G.app.bt,C=B.C; for(const h of C.heroes){h.hp=0;h.down=1} C.win=false; C.phase='over'; B.killer=C.foes[0].uid; B.finish(); } await T.until(()=>G.app.name==='end'); await T.wait(4500); "+X),
("d1help",None,"await G.app.go('hub',{},{cut:1}); G.help('battle'); await T.wait(600); "+X),
("d2party",None,CL+"G.ui.partyModal(T.run({party:'warlock,paladin,monk',lvl:6}),0); await T.wait(600); "+X),
("d3set",None,CL+"G.settings&&G.settings(); await T.wait(600); "+X)]
a = sys.argv[1:]; size, only = cdp.opt(a, '--size', '844x390'), cdp.opt(a, '--only', ''); w, h = map(int, size.split('x')); out = ROOT / 'out/screens' / size; out.mkdir(parents=True, exist_ok=True)
L = [dict(name=n, page=p, js=j, wait=80, w=w, h=h, touch=min(w, h) <= 560) for n, p, j in S]        # 手機的尺寸就當作觸控，不寫快捷鍵
if only: L = [L[0]] + [x for x in L[1:] if any(x['name'].startswith(q) for q in only.split(','))]        # 第一步負責載入頁面，一定要留著
(out / 'steps.json').write_text(json.dumps(L, ensure_ascii=False), encoding='utf-8')
subprocess.run([sys.executable, str(ROOT / 'tools/multi.py'), str(out / 'steps.json'), str(out), '--sheet', '4' if w > h else '7', '--sw', '640' if w > h else '300'], check=True)
