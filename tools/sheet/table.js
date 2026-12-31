/* 戰鬥總表的計算：直接用遊戲自己的戰鬥規則，把每一招在每個點數打出來的結果算一遍。瀏覽器和 node 共用。
   場地固定：第二層、5 級、沒有天賦，三隻敵人站前排、防禦 14、沒有弱點抗性。傷害骰取平均，所以同樣的設定每次算出來都一樣。
   條件式的聖物和骰子（例如「第三回合起」）一律當作條件已經成立 */
(function (G) {
  'use strict';
  const T = G.table = {}, DEF = 14, COND = {
    choir: C => C.flags.used = 2, triangle: C => C.flags.used = 2, pentacle: C => C.flags.used = 4, banner: C => C.round = 3, p1_paw: (C, h) => h.hp = Math.round(h.max * .45), p2_crown: C => { C.heroes[2].down = true; C.heroes[2].hp = 0; }, p1_oath: C => C.heroes.forEach(x => x.usedTurn = 1), nightsalve: C => C.run.light = 50,
    king: C => C.run.dice = G.all('die').slice(1, 10).map(d => ({ type: d.id })),
    clover: C => C.dice.forEach(d => d.plus += 3), firefly: C => C.dice.forEach(d => d.plus += 5), tarot: C => C.dice.forEach(d => d.plus += 2)
  };
  /* o：{ die 骰子種類, relics 聖物編號, foe 'weak'|'resist'|'', lv 招式等級 } */
  T.scene = function (cls, o) {
    const all = o.relics || [], party = [cls].concat(['fighter', 'wizard', 'cleric'].filter(c => c !== cls).slice(0, 2)), run = G.newRun({ party, seed: 'table' });
    Object.assign(run, { floor: 2, biome: 'frost', lvl: 5, relics: [], curses: [], mods: [], items: [], light: 70, insp: 2, dice: Array.from({ length: 10 }, () => ({ type: o.die || 'plain' })) });
    for (const h of run.party) { h.talents = []; h.items = []; h.sub = null; h.trait = null; h.scars = 0; } 
    for (const id of all) G.Run.addRelic(run, id, 0);
    for (const h of run.party) h.hp = G.heroMaxHp(run, h);
    const C = new G.Combat(run, Array.from({ length: 3 }, () => ({ id: 'armor' })), { rng: new G.RNG('t'), tier: 2, pow: 1, dark: 1, silent: true });
    C.roll = C.avg; C.start();
    C.foes.forEach(f => { f.max = 90000; f.hp = 80000; f.block = 0; f.st = {}; f.row = 0; for (const k of ['ac', 'fort', 'ref', 'will']) f[k] = DEF; f.def = Object.assign({}, f.def, { weak: [], resist: [], immune: [], hooks: {} }); if (f.intent) { f.intent.face = 12; f.intent.plus = 0; } });
    C.src = C.src.filter(s => !(s.owner && s.owner.side === 'foe')); C.idx = null;
    C.heroes.forEach(h => { h.hp = Math.round(h.max / 2); h.block = 0; h.res = h.resMax; h.acts = 2; }); C.dice.forEach(d => { d.face = 10; d.plus = 0; });
    for (const id of all.concat(o.die || [])) if (COND[id]) COND[id](C, C.heroes[0]); return C;
  };
  const snap = C => ({ f: C.foes.map(f => ({ hp: f.hp, st: Object.assign({}, f.st), die: f.intent ? f.intent.face + f.intent.plus : 0 })), h: C.heroes.map(h => ({ hp: h.hp, b: h.block, st: Object.assign({}, h.st), res: h.res, acts: h.acts })), n: C.dice.filter(d => !d.used).length, gold: C.gold });
  /* 應對：擺好以後，被一名敵人打中一下 BLOW 點，看還了多少、少受多少 */
  const BLOW = 20; T.struck = (C, h, s, a) => { h.max = h.hp = a.h[0].hp = 900; h.res2 = h.resMax2; h.mem.rea = s.id; C.damage(C.foes[0], h, BLOW, 'slash', { move: {} }); C.fire('foeHit', { u: C.foes[0], t: h }); };
  /* roll：'lo' 每顆傷害骰都最小、'hi' 都最大、0 取平均往下、1 取平均往上 */
  T.once = function (B, s, lv, face, foe, roll, odd) {
    const C = B.clone(), h = C.heroes[0]; if (roll === 'real') { delete C.roll; C.rng = new G.RNG(odd); } else C.roll = D => { if (roll === 'lo' || roll === 'hi') return (D[2] || 0) + D[0] * (roll === 'hi' ? D[1] : 1); const v = C.avg(D); if (v % 1 && odd) odd.x = 1; return roll ? Math.ceil(v) : Math.floor(v); }; const d = C.dice.find(x => C.usable(x)); d.face = face;
    if (foe) C.foes.forEach(f => f.def = Object.assign({}, f.def, { [foe]: Object.keys(G.DTYPES) }));
    let si = h.skills.findIndex(x => x.id === s.id); if (si < 0) { h.skills.push({ id: s.id, uses: 0, cd: 0 }); si = h.skills.length - 1; } Object.assign(h.skills[si], { def: s, lv, cd: 0, uses: 0, turn: 0 });
    if (s.dead) { C.heroes[1].down = true; C.heroes[1].hp = 0; } const need = C.cost(h, h.skills[si]).res; if (h.res < need) { h.resMax = Math.max(h.resMax, need); h.res = need; }
    let kind = ''; const mk = C.strike; C.strike = function (a, t, o) { const r = mk.call(this, a, t, o); if (a.src === h && !kind) kind = r.kind; return r; };
    const tg = s.target === 'foe' ? C.foes[0].uid : s.target === 'ally' ? (s.dead ? C.heroes[1].uid : C.heroes[1].uid) : s.target === 'other' ? C.heroes[1].uid : null, a = snap(C); if (s.react) T.struck(C, h, s, a); else if (!C.act(h, si, d.id, tg)) return null; const b = snap(C), o = { k: kind, st: {}, hs: {}, die: s.target === 'die' ? G.clamp(d.face + d.plus, 1, 40) : 0 };
    if (s.react) o.less = BLOW - (a.h[0].hp - b.h[0].hp); const foes = a.f.map((x, i) => x.hp - b.f[i].hp); const A = s.target === 'foes'; o.dmg = A ? foes.reduce((x, y) => x + y, 0) / 3 : foes[0]; o.oth = A ? 0 : foes[1] + foes[2]; o.sum = foes.reduce((x, y) => x + y, 0); o.heal = a.h.reduce((t, x, i) => t + Math.max(0, b.h[i].hp - x.hp), 0); o.lose = s.react ? 0 : a.h.reduce((t, x, i) => t + Math.max(0, x.hp - b.h[i].hp), 0); o.block = a.h.reduce((t, x, i) => t + b.h[i].b - x.b, 0);
    o.res = b.h[0].res - a.h[0].res + (s.react ? 0 : need || 0); o.acts = b.h.reduce((t, x, i) => t + x.acts - a.h[i].acts, 0) + C.cost(h, { def: s, lv }).acts; o.dice = b.n - a.n + (s.die === 0 ? 0 : 1); o.gold = b.gold - a.gold; o.foeDie = Math.max(...a.f.map((x, i) => x.die - b.f[i].die));
    b.f.forEach((x, i) => { for (const k in x.st) { const n = x.st[k] - (a.f[i].st[k] || 0); if (n > 0) o.st[k] = Math.max(o.st[k] || 0, n); } }); b.h.forEach((x, i) => { for (const k in x.st) { const n = x.st[k] - (a.h[i].st[k] || 0); if (n > 0) o.hs[k] = Math.max(o.hs[k] || 0, n); } }); return o;
  };
  /* 這種骰子（加上聖物的影響）擲出每個點數的機會 */
  /* 跟素骰用同一串亂數，結果完全一樣就代表沒被影響，直接給每點 5% */
  const throwAll = (B, die, L) => { const n = Array(21).fill(0), C = B.clone(); C.rng = new G.RNG('odds'); for (let i = 0; i < 6000; i++) { let f = C.mkDie(die).face; if (f === 1) f = L.includes('blankflag') ? 20 : L.includes('glassbird') ? 15 : 1; n[f]++; } return n; }; let plain0;
  T.odds = function (B, o) { plain0 = plain0 || throwAll(T.scene('fighter', {}), 'plain', []).join(); const n = throwAll(B, o.die || 'plain', o.relics || []); return n.join() === plain0 ? n.map((x, i) => i ? .05 : 0) : n.map(x => x / 6000); };
  const num = x => Math.round(x * 10) / 10;
  /* 除了主要數字以外，還多了什麼。回傳 { 名稱: 數量 } */
  T.extra = function (x, s, main) {
    const r = {}, st = id => G.get('status', id).name, res = G.get('class', s.cls).res.name; if (!x) return r;
    if (s.target !== 'foes' && x.oth) r[(s.target === 'foe' ? '其他敵人' : '敵人') + ' −'] = x.oth + (s.target === 'foe' ? 0 : x.dmg); for (const k in x.st) r[st(k)] = x.st[k]; if (x.foeDie > 0) r['敵人骰 −'] = x.foeDie; if (main !== 'heal' && x.heal) r['補血'] = x.heal; if (main !== 'block' && x.block) r['護盾'] = x.block;
    for (const k in x.hs) r[st(k)] = (r[st(k)] || 0) + x.hs[k]; if (x.less > 0) r['少受'] = x.less; if (x.res > 0) r[res + ' +'] = x.res; if (x.acts > 0) r['行動 +'] = x.acts; if (x.dice > 0) r['骰子 +'] = x.dice; if (x.gold > 0) r['金幣 +'] = x.gold; if (x.lose > 0) r['失血'] = x.lose; return r;
  };
  T.main = (R, s) => { const x = R.slice(1).filter(Boolean); if (s.target === 'die') return 'die'; return ['dmg', 'heal', 'block'].find(k => x.some(y => y[k] > 0)) || ''; };
  /* 某一位英雄的全部招式：每一點的結果、平均和機會 */
  /* 傷害骰也真的擲，用來驗算 */
  T.real = (B, s, lv, face, foe, seed) => T.once(B, s, lv, face, foe, 'real', seed);
  T.use = function (B, s, lv, face, foe) { const odd = {}, a = T.once(B, s, lv, face, foe, 0, odd); if (a && s.target === 'die') { let t = 0; for (let i = 0; i < 24; i++) t += T.once(B, s, lv, face, foe, 'real', 'd' + i + face).die; a.die = Math.round(t / 24 * 2) / 2; } if (!a || !odd.x) return a; const b = T.once(B, s, lv, face, foe, 1); for (const k of ['dmg', 'oth', 'sum', 'heal', 'block', 'lose']) a[k] = (a[k] + b[k]) / 2; return a; };
  T.row = (B, s, o) => { const L = [null]; for (let f = 1; f <= 20; f++) L.push(T.use(B, s, o.lv || 1, f, o.foe)); return L; };
  const memo = new Map();
  T.all = function (cls, o) {
    const key = JSON.stringify([cls, o.die || 'plain', (o.relics || []).slice().sort(), o.foe || '', o.lv || 1]); if (memo.has(key)) return memo.get(key);
    const plain = o.die && o.die !== 'plain' || (o.relics || []).length || o.foe ? T.all(cls, { lv: o.lv }) : null, B = T.sc(cls, o), P = T.odds(B, o), out = {}, me = B.heroes[0];
    for (const s of G.all('skill').filter(x => x.cls === cls)) { const R = T.row(B, s, o), nod = s.die === 0 && s.target !== 'die', ok = R.map((x, i) => i && x ? P[i] : 0), W = ok.reduce((a, b) => a + b, 0), m = plain ? plain[s.id].m : T.main(R, s); out[s.id] = { R, P, m, nod, use: nod ? 1 : W, avg: m && W ? num(R.reduce((t, x, i) => t + (x ? x[m] * P[i] : 0), 0) / W) : 0, miss: s.half ? B.q(me, 'half', .5) : B.q(me, 'graze', .3), crit: B.q(me, 'critMul', 2) }; }
    if (memo.size > 4000) memo.clear(); memo.set(key, out); return out;
  };
  /* 跟原本比，多出來的效果裡最常見的一種，還有它在什麼時候出現 */
  T.diff = function (s, a, b) {
    const m = a.m, W = {}; let tot = 0; for (let f = 1; f <= 20; f++) { const y = b.R[f], x = a.R[f]; if (!y || !b.P[f]) continue; tot += b.P[f]; const e = T.extra(y, s, m), z = T.extra(x, s, m), D = {}; for (const k in e) { const d = num(e[k] - (z[k] || 0)); if (d >= .5) D[(z[k] ? k.replace(/ [+−]$/, '') + ' +' : k.replace(/ $/, ''))] = d; } const t = Object.keys(D).join(); if (!t) continue; const g = W[t] = W[t] || { D: {}, w: 0, f: [], k: new Set() }; for (const k in D) { const r = g.D[k] = g.D[k] || [D[k], D[k]]; r[0] = Math.min(r[0], D[k]); r[1] = Math.max(r[1], D[k]); } g.w += b.P[f]; g.f.push(f); g.k.add(y.k); }
    const L = Object.values(W).sort((p, q) => q.w - p.w)[0]; if (!L) return ''; const F = L.f, run = F.every((x, i) => !i || x === F[i - 1] + 1), text = Object.keys(L.D).map(k => { const r = L.D[k].map(Math.round); return k + (/[+−]$/.test(k) ? '' : r[1] === 1 ? '' : ' ') + (r[1] === 1 && !/[+−]$/.test(k) ? '' : r[0] === r[1] ? r[0] : r.join('–')); }).join('、');
    return (L.w > tot * .97 || b.nod ? '' : L.k.size === 1 && L.k.has('crit') ? '重擊 '  : F.length > 2 && F.every(x => x & 1) ? '單數 ' : F.length > 2 && F.every(x => !(x & 1)) ? '雙數 ' : !L.k.has('graze') && !L.k.has('half') && L.k.has('hit') && F.length > 7 ? '' : run && F.length > 1 ? `${F[0]}–${F[F.length - 1]} 點 ` : F.length === 1 ? `${F[0]} 點 ` : '') + text;
  };
  /* 同一種場地只搭一次 */
  const scenes = new Map(); T.sc = (cls, o) => { const k = JSON.stringify([cls, o.die || 'plain', (o.relics || []).slice().sort()]); if (!scenes.has(k)) { if (scenes.size > 200) scenes.clear(); scenes.set(k, T.scene(cls, o)); } return scenes.get(k); };
  T.cell = (s, a, b) => [b.avg, T.diff(s, a, b), Math.round(b.use * 100)];
})(globalThis.G);
