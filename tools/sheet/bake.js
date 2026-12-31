/* 戰鬥總表用的資料：招式說明與花費，還有每一招配每種骰子、每件聖物的結果（1 級、一般敵人）。由 make_table.py 呼叫：node bake.js <職業編號> */
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '../..'); globalThis.window = globalThis;
(0, eval)(fs.readFileSync(path.join(ROOT, 'out/table/rules.js'), 'utf8'));
const G = globalThis.G, T = G.table, cls = process.argv[2], base = T.all(cls, {}), S = G.all('skill').filter(s => s.cls === cls), out = { skill: [], die: {}, rel: {} };
for (const s of S) { const rec = { cls, id: s.id, name: s.name, icon: s.icon, desc: [], cost: [] }; for (let lv = 1; lv <= 3; lv++) { const L = s.lv || [{}], p = Object.assign({}, L[0], ...L.slice(1, lv)), v = (k, z) => p[k] != null ? p[k] : s[k] != null ? s[k] : z, m = s.noMod ? 0 : Math.max(0, G.mod5e(G.get('class', cls).stats[s.stat || G.get('class', cls).main])); rec.desc.push(typeof s.desc === 'function' ? s.desc(p, { d: G.dtext(p.d || s.d, m), m: k => G.mod5e(G.get('class', cls).stats[k]) }) : s.desc || ''); rec.cost.push({ acts: v('acts', 1), res: v('res', 0), res2: v('res2', 0), react: s.react || 0, cd: v('cd', 0), uses: v('uses', 0), turn: v('perTurn', 0), hp: v('hpCost', 0) }); } out.skill.push(rec); }
for (const [k, L] of [['die', G.all('die')], ['rel', G.all('relic')]]) for (const d of L) { const b = T.all(cls, k === 'die' ? { die: d.id } : { relics: [d.id] }), r = {}; for (const s of S) r[s.id] = T.cell(s, base[s.id], b[s.id]); out[k][d.id] = r; }
out.changed = Object.keys(out.rel).filter(id => S.some(s => { const c = out.rel[id][s.id], b = base[s.id]; return Math.abs(c[0] - b.avg) >= .05 || c[1] || Math.abs(c[2] - Math.round(b.use * 100)) > 4; }));
process.stdout.write(JSON.stringify(out));
