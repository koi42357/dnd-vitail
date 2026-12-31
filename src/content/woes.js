/* 麻煩：異界刻度 4 以上，每下一層之前從兩種裡挑一種帶進去，只管那一層。
   line 是選的時候唯一的一句話；art 是卡片上的插圖（見 ui/places.js 的 P.woeArt）。
   tag 是它磨掉什麼，同一種不會放在一起選；w 是有多重（1 輕、2 中、3 重，照刻度 4 的一般玩家每層都帶同一種、比沒帶少贏幾個百分點分的：飛蛾 18；營火 12、寶箱怪 12、陷阱 13、荊棘 10、菁英 10、商人 8；照順序 4、守衛 1），差到兩級的不會放在一起。
   gen(run, m, rng) 地圖做好以後改它，用自己的亂數，其他內容的順序不變。
   light 走進新的一格多耗幾倍燈火；back(run, c) 走回走過的格子時觸發，回傳扣掉的生命（c.b＝那一格的荊棘已經踩爛了）；order 聖印要照順序拿（號碼在 e.no） */
(function (G) {
  'use strict';
  const W = (id, d) => G.def('woe', id, d), D = G.Dungeon, R = G.Run;
  const mob = (run, rng, o, p) => { const g = R.pickGroup(run, rng, p); run.seen.groups.push(g.id); return Object.assign({ g: g.id, fig: G.get('monster', g.m[0]).art || g.m[0] }, o); };
  const free = (m, from, n) => D.walk(m).filter(q => q.c.r !== 0 && q.c.r !== -2 && from[q.k] >= n && !m.ents.some(e => e.x === q.x && e.y === q.y));

  W('moth', { name: '飛蛾', icon: 'lantern', c: '#ffb45a', tag: 'lamp', w: 3, light: 2,
    line: '飛蛾圍著你們的燈，每走進新的地方，燈火多耗一倍。' });
  W('briar', { name: '荊棘', icon: 'thorn', c: '#ff5a78', tag: 'hp', w: 2, back(run, c) { if (c.b) return 0; c.b = 1; let n = 0; for (const h of R.alive(run)) n += R.hurt(run, h, Math.max(1, G.heroMaxHp(run, h) * .04), 'woe'); return n; },
    line: '走過的地方會長出荊棘，往回走會刺傷全隊。' });
  W('traps', { name: '陷阱', icon: 'trap', c: '#ff9a6a', tag: 'hp', w: 2, gen(run, m, rng) { const from = D.dist(m, m.start.x, m.start.y), sn = run.seen.traps || (run.seen.traps = []); for (let i = 0; i < G.BAL.woe.traps; i++) { const L = free(m, from, 2), C = L.filter(q => q.c.r < 0), q = rng.pick(C.length ? C : L); if (!q) return; m.ents.push({ id: 'w' + i, k: 'trap', x: q.x, y: q.y, seen: 1, known: 1, kind: D.trapKind(run, rng) }); } },
    line: '走廊上多了六個看得見的陷阱，踩到比平常痛一倍。' });
  W('cold', { name: '冷掉的營火', icon: 'campfire', c: '#8fc4ff', tag: 'rest', w: 2, gen(run, m) { for (const e of m.ents) if (e.k === 'camp') { e.done = 1; e.cold = 1; e.known = 1; } },
    line: '營火已經熄了，這一層沒有地方休息。' });
  W('mimic', { name: '寶箱怪', icon: 'chest', c: '#b6f02c', tag: 'loot', w: 2, gen(run, m) { for (const e of m.ents) if (e.k === 'chest') { e.kind = 'mimic'; e.st = 'mimic'; } },
    line: '每個寶箱都是寶箱怪，打贏了也只有金幣。' });
  W('jail', { name: '被抓走的商人', icon: 'merchant', c: '#ffd35a', tag: 'shop', w: 2, gen(run, m, rng) { const s = m.ents.find(e => e.k === 'shop'); if (s) { s.known = 1; m.ents.unshift(mob(run, rng, { id: 'w0', k: 'mob', ai: 'guard', d: rng.int(0, 3), x: s.x, y: s.y, known: 1, xp: G.BAL.woe.jail })); } },
    line: '商人被怪物抓住了，打贏牠們才能買東西。' });
  W('keeper', { name: '守門的菁英', icon: 'elite', c: '#ff8a78', tag: 'boss', w: 2, gen(run, m, rng) { const q = D.door(m, rng); if (q) m.ents.unshift(mob(run, rng, { id: 'w0', k: 'mob', ai: 'guard', big: 1, keep: 1, x: q.x, y: q.y, d: q.d, known: 1, xp: G.BAL.woe.keeper }, { elite: 1 })); },
    line: '首領的門前站著一隻菁英，不打倒牠就進不去。' });
  W('guards', { name: '三個守衛', icon: 'battle', c: '#ff6a5a', tag: 'seal', w: 1, gen(run, m, rng) { for (const e of m.ents) if (e.k === 'seal' && e.guard !== 'fight') { delete e.ev; e.guard = 'fight'; Object.assign(e, mob(run, rng, {})); } },
    line: '三塊聖印都有怪物守著，打贏才拿得到。' });
  W('order', { name: '照順序的聖印', icon: 'seal', c: '#ffe08a', tag: 'route', w: 1, order: 1, gen(run, m) {
    /* 每次都挑「不用穿過其他聖印就到得了」的那幾塊裡最遠的一塊，所以一定走得通 */ const L = m.ents.filter(e => e.k === 'seal' || e.k === 'elite'); const g = m.ents.find(e => e.k === 'gate'); let p = m.start, n = 0; while (L.length) { const F = D.dist(m, p.x, p.y, (x, y) => !L.concat(g).some(e => e.x === x && e.y === y)), at = e => Math.max(...[0, 1, 2, 3].map(d => D.open(m, e.x, e.y, d) ? F[(e.y + D.DY[d]) * m.w + e.x + D.DX[d]] : -1)), e = L.filter(e => at(e) >= 0).sort((a, b) => at(b) - at(a))[0] || L[0]; e.no = ++n; e.known = 1; p = e; L.splice(L.indexOf(e), 1); } },
    line: '三塊聖印編了號碼，要照一、二、三的順序拿。' });
})(globalThis.G);
