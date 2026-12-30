/* 骰子點數和傷害的關係：每一招用 1 到 20 點各打很多次，記下當下打出多少。node 直接跑。
   敵人一隻，弱點抗性拿掉，四種防禦都設成同一個數字，三檔取自第二層小怪的防禦：好打、一般、難打。其他設定和 means.js 一樣（5 級、沒有天賦和聖物）。
   用法：node tools/sheet/faces.js <職業編號> [每點幾次]，輸出 JSON */
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '../..'); globalThis.window = globalThis;
const run1 = f => (0, eval)(fs.readFileSync(path.join(ROOT, 'src', f + '.js'), 'utf8')); run1('manifest'); const F = globalThis.VITRAIL_FILES; for (const g of ['core', 'rules', 'content']) for (const f of F[g]) if (!/barks|banter|news/.test(f)) try { run1(f); } catch (e) { if (g !== 'content') process.stderr.write(f + ' ' + e.message + '\n'); }
const G = globalThis.G, [, , CLS, NN] = process.argv, N = +NN || 60;
const POOL = G.all('monster').filter(m => m.tier === 2 && !m.boss && !m.nospawn).map(m => m.id);
const setup = (i, def) => {
  const run = G.newRun({ party: [CLS].concat(['fighter', 'wizard', 'cleric'].filter(c => c !== CLS).slice(0, 2)), seed: 'm' + i }); run.floor = 2; run.biome = 'frost'; run.lvl = 5; run.relics = []; run.curses = []; run.mods = []; run.items = []; run.light = 70; run.dice = Array.from({ length: 10 }, () => ({ type: 'plain' }));
  for (const h of run.party) { h.talents = []; h.items = []; h.sub = null; h.trait = null; h.scars = 0; h.hp = G.heroMaxHp(run, h); } const C = new G.Combat(run, [{ id: POOL[i % POOL.length] }], { rng: new G.RNG('c' + i), tier: 2, pow: 1, dark: 1 });
  C.start(); const f = C.foes[0]; f.max = 90000; f.hp = 80000; f.block = 0; f.st = {}; f.def = Object.assign({}, f.def, { weak: [], resist: [], immune: [], hooks: {} }); C.heroes.forEach(h => { h.hp = Math.round(h.max / 2); }); if (def) C.defense = (o => (t, vs) => t === f ? def : o.call(C, t, vs))(C.defense); return C;
};
const out = [];
for (const s of G.all('skill').filter(x => x.cls === CLS && x.target !== 'die' && x.target !== 'other' && x.die !== 0 && !x.dead)) {
  const rec = { cls: CLS, id: s.id, name: s.name, icon: s.icon, start: G.get('class', CLS).start.includes(s.id) ? 1 : 0, res: s.res || 0, inv: s.invert ? 1 : 0, d: [] };
  for (const def of [11, 14, 17]) { const L = []; for (let face = 1; face <= 20; face++) { let sum = 0, n = 0; const K = {}; for (let i = 0; i < N; i++) { const C = setup(i, def), h = C.heroes[0], d = C.dice.find(x => C.usable(x)); d.face = face; d.plus = 0; h.res = Math.max(h.resMax, s.res || 0); let si = h.skills.findIndex(x => x.id === s.id); if (si < 0) { h.skills.push({ id: s.id, def: s, lv: 1, cd: 0, uses: 0, turn: 0 }); si = h.skills.length - 1; } const T = C.targets(h, h.skills[si])[0], ev = C.ev; let t = 0, k = ''; C.ev = function (e, x) { if (e === 'dmg' && C.get(x.tg) && C.get(x.tg).side === 'foe' && !x.dot) t += x.n + x.bl; else if (e === 'atk' && x.src === h.uid && !k) k = x.res; return ev.call(this, e, x); }; C.rng.s = G.hash('x' + i) || 1;
        if (s.target === 'foe' && !T || !C.act(h, si, d.id, s.target === 'foe' ? T.uid : T && T.uid)) continue; sum += t; n++; K[k] = (K[k] || 0) + 1; } L.push(n ? [Math.round(sum / n * 10) / 10, Object.keys(K).sort((a, b) => K[b] - K[a])[0]] : null); } rec.d.push(L); }
  if (rec.d.some(L => L.some(x => x && x[0] > 0))) out.push(rec);
}
process.stdout.write(JSON.stringify(out));
