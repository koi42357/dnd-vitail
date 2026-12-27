"""在真正的戰鬥介面放一招，以十分之一速度連拍：看招式、傷害數字與「傷害怎麼算」那一列有沒有同步。

用法（在專案根目錄）：
  python tests/capture/slow.py <輸出名> <隊伍> <第幾位英雄，從 0 起算> <技能id> [--w 1366 --h 768] [--n 8]
例如：
  python tests/capture/slow.py smash barbarian,cleric,wizard 0 b_smash
圖在 out/slow/<輸出名>/_sheet.png。"""
import json, pathlib, subprocess, sys
ROOT = pathlib.Path(__file__).resolve().parents[2]; sys.path.insert(0, str(ROOT / 'tools')); import cdp
a = sys.argv[1:]; w, h, n = int(cdp.opt(a, '--w', '1366')), int(cdp.opt(a, '--h', '768')), int(cdp.opt(a, '--n', '8'))
if len(a) < 4: raise SystemExit(__doc__)
name, party, hero, skill = a[:4]; out = ROOT / 'out/slow' / name; out.mkdir(parents=True, exist_ok=True)
JS = """await T.rdy; G.Meta.d.tips.battle = 1; await T.battle({ party: PARTY, biome: 'crypt', floor: 2, lvl: 3, seed: 'slow' }); await T.idle();
const bt = G.app.bt, C = bt.C, u = C.heroes[HERO], sd = G.get('skill', SKILL); let i = u.skills.findIndex(k => k.def.id === SKILL); if (i < 0) { u.skills[0] = Object.assign({}, u.skills[0], { def: sd, id: sd.id }); i = 0; } if (u.def.res) u.res = u.def.res.max || 9;
const f = C.foes.find(x => !x.dead), d = C.dice.find(x => !x.used && !C.locked(x)); d.face = 17; bt.speed = .1; bt.b3.speed = .1; const r = C.act(u, i, d.id, f.uid); bt.flow(); JSON.stringify(r)"""
st = [dict(page='tools/ui.html', js=JS.replace('PARTY', json.dumps(party)).replace('HERO', str(int(hero))).replace('SKILL', json.dumps(skill)), name='00', w=w, h=h, wait=100)] + [dict(js='G.app.bt.b3.speed=.1;1', name=f'{k:02d}', w=w, h=h, wait=520) for k in range(1, n)]
(out / 'steps.json').write_text(json.dumps(st, ensure_ascii=False), encoding='utf-8')
subprocess.run([sys.executable, str(ROOT / 'tools/multi.py'), str(out / 'steps.json'), str(out), '--sheet', '4' if w > h else '6', '--sw', '480' if w > h else '320'], check=True)
