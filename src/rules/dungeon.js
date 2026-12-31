/* 隨機地城：房間＋蜿蜒走廊＋迴圈＋死路＋密室，並依「節奏」擺放遭遇
   格子 cell = {r 房間編號(-1=走廊), e:[北,東,南,西] 0牆 1通 2密牆, v 走過, s 看過}；方向 0北 1東 2南 3西 */
(function (G) {
  'use strict';
  const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0], opp = d => (d + 2) % 4;
  const D = G.Dungeon = {
    DX, DY, at: (m, x, y) => x < 0 || y < 0 || x >= m.w || y >= m.h ? null : m.cells[y * m.w + x],
    open(m, x, y, d) { const c = D.at(m, x, y); return !!c && c.e[d] === 1; },
    ent(m, x, y) { const L = m.ents.filter(e => e.x === x && e.y === y && !e.gone); return L.length < 2 ? L[0] : L.find(D.blocks) || L[0]; }, /* 怪物會走到開過的箱子、沒發現的陷阱上面：擋路的那個優先 */
    /* 需要互動才能通過的實體（完成後可以走過去） */
    blocks: e => e && !e.done && !(e.k === 'trap' && !e.seen),
    link(m, x, y, d, v) { const a = D.at(m, x, y), b = D.at(m, x + DX[d], y + DY[d]); if (a && b) { a.e[d] = v; b.e[opp(d)] = v; } },
    /* 從某格出發的步數；pass(c,x,y) 可額外限制 */
    dist(m, x0, y0, pass) { const q = [[x0, y0]], R = new Array(m.w * m.h).fill(-1); R[y0 * m.w + x0] = 0; for (let i = 0; i < q.length; i++) { const [x, y] = q[i]; for (let d = 0; d < 4; d++) if (D.open(m, x, y, d)) { const nx = x + DX[d], ny = y + DY[d], k = ny * m.w + nx; if (R[k] < 0 && (!pass || pass(nx, ny))) { R[k] = R[y * m.w + x] + 1; q.push([nx, ny]); } } } return R; },
    /* 自動行走：只走看過的格子，避開未解決的實體（終點除外）；thru 為真時不避開，用來找出是誰擋在路上 */
    path(m, a, b, thru) { const q = [[a.x, a.y]], from = {}; from[a.y * m.w + a.x] = -1; for (let i = 0; i < q.length; i++) { const [x, y] = q[i]; if (x === b.x && y === b.y) { const P = []; let k = y * m.w + x; while (from[k] !== -1) { P.unshift({ x: k % m.w, y: Math.floor(k / m.w) }); k = from[k]; } return P; } if (!thru && (x !== a.x || y !== a.y) && D.blocks(D.ent(m, x, y))) continue; for (let d = 0; d < 4; d++) if (D.open(m, x, y, d)) { const nx = x + DX[d], ny = y + DY[d], k = ny * m.w + nx, c = D.at(m, nx, ny); if (k in from || !(c.s || c.v)) continue; from[k] = y * m.w + x; q.push([nx, ny]); } } return null; },
    layout(rng, w, h, nr) {
      const m = { w, h, cells: new Array(w * h).fill(null), rooms: [], ents: [] }; const put = (x, y, r) => { m.cells[y * w + x] = { r, e: [0, 0, 0, 0], v: 0, s: 0 }; };
      const free = (x, y, rw, rh, pad) => { for (let j = y - pad; j < y + rh + pad; j++) for (let i = x - pad; i < x + rw + pad; i++) if (i >= 0 && j >= 0 && i < w && j < h && m.cells[j * w + i]) return false; return x >= 0 && y >= 0 && x + rw <= w && y + rh <= h; };
      const add = (rw, rh, tag) => { for (let t = 0; t < 80; t++) { const x = rng.int(0, w - rw), y = rng.int(0, h - rh); if (!free(x, y, rw, rh, 1)) continue; const r = { id: m.rooms.length, x, y, w: rw, h: rh, tag: tag || null, cx: x + (rw - 1) / 2, cy: y + (rh - 1) / 2 }; m.rooms.push(r); for (let j = y; j < y + rh; j++) for (let i = x; i < x + rw; i++) put(i, j, r.id); for (let j = y; j < y + rh; j++) for (let i = x; i < x + rw; i++) { if (i < x + rw - 1) D.link(m, i, j, 1, 1); if (j < y + rh - 1) D.link(m, i, j, 2, 1); } return r; } return null; };
      add(3, 3, 'boss'); for (let i = 1; i < nr; i++) { const [a, b] = rng.pick([[2, 2], [2, 2], [2, 3], [3, 2], [3, 3], [1, 2], [2, 1]]); add(a, b); } if (m.rooms.length < 5) return null;
      /* 走廊：以隨機成本的最短路連接房間，偏好沿用既有走廊、避免貼著房間挖出大空地 */
      const cost = new Array(w * h).fill(0).map(() => rng.range(1, 3.2));
      const carve = (A, B) => {
        const st = [rng.int(A.x, A.x + A.w - 1), rng.int(A.y, A.y + A.h - 1)], en = [rng.int(B.x, B.x + B.w - 1), rng.int(B.y, B.y + B.h - 1)]; const dist = {}, from = {}, open = [[0, st[1] * w + st[0]]]; dist[open[0][1]] = 0; const goal = en[1] * w + en[0];
        while (open.length) { let bi = 0; for (let i = 1; i < open.length; i++) if (open[i][0] < open[bi][0]) bi = i; const [dd, k] = open.splice(bi, 1)[0]; if (k === goal) break; if (dd > dist[k]) continue; const x = k % w, y = Math.floor(k / w); for (let d = 0; d < 4; d++) { const nx = x + DX[d], ny = y + DY[d]; if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue; const nk = ny * w + nx, c = m.cells[nk], o = m.cells[k]; let g = c ? (c.r < 0 ? .7 : (c.r === A.id || c.r === B.id) ? .4 : 9) : cost[nk]; if (o && c && o.e[d] === 0) g += c.r === (o.r) ? 0 : 1.4; if (m.rooms[0] && c && c.r === 0 && B.id !== 0 && A.id !== 0) g += 50; const t = dd + g; if (dist[nk] == null || t < dist[nk]) { dist[nk] = t; from[nk] = k; open.push([t, nk]); } } }
        let k = goal; const P = [k]; while (from[k] != null) { k = from[k]; P.unshift(k); } for (let i = 0; i < P.length; i++) { const x = P[i] % w, y = Math.floor(P[i] / w); if (!m.cells[P[i]]) put(x, y, -1); if (i) { const px = P[i - 1] % w, py = Math.floor(P[i - 1] / w); const d = [0, 1, 2, 3].find(q => px + DX[q] === x && py + DY[q] === y); if (D.at(m, px, py).e[d] !== 1) D.link(m, px, py, d, 1); } }
      };
      const dd = (a, b) => Math.abs(a.cx - b.cx) + Math.abs(a.cy - b.cy); const inn = [m.rooms[1]], out = m.rooms.slice(2); while (out.length) { let b = null; for (const a of inn) for (const o of out) { const v = dd(a, o) * rng.range(.8, 1.3); if (!b || v < b.v) b = { a, o, v }; } carve(b.a, b.o); inn.push(b.o); out.splice(out.indexOf(b.o), 1); }
      const near = m.rooms.slice(1).sort((a, b) => dd(a, m.rooms[0]) - dd(b, m.rooms[0]))[0]; carve(near, m.rooms[0]);
      for (let i = 0; i < 2; i++) { const [a, b] = rng.sample(m.rooms.slice(1), 2); if (a && b) carve(a, b); }
      /* 死路支線 */
      let spur = 0, tr = 0; while (spur < 4 && tr++ < 200) { const L = []; m.cells.forEach((c, k) => { if (c && c.r !== 0) L.push(k); }); let k = rng.pick(L), x = k % w, y = Math.floor(k / w); const len = rng.int(1, 3); let ok = 0; for (let s = 0; s < len; s++) { const ds = rng.shuffle([0, 1, 2, 3]).filter(d => { const nx = x + DX[d], ny = y + DY[d]; if (nx < 0 || ny < 0 || nx >= w || ny >= h || m.cells[ny * w + nx]) return false; let n = 0; for (let q = 0; q < 4; q++) { const c = D.at(m, nx + DX[q], ny + DY[q]); if (c && !(nx + DX[q] === x && ny + DY[q] === y)) n++; } return n === 0; }); if (!ds.length) break; put(x + DX[ds[0]], y + DY[ds[0]], -1); D.link(m, x, y, ds[0], 1); x += DX[ds[0]]; y += DY[ds[0]]; ok++; } if (ok) spur++; }
      return m;
    },
    walk: m => { const L = []; m.cells.forEach((c, k) => { if (c) L.push({ c, x: k % m.w, y: Math.floor(k / m.w), k }); }); return L; },
    deg: (m, x, y) => [0, 1, 2, 3].filter(d => D.open(m, x, y, d)).length,
    /* 產生一層樓 */
    gen(run) { const rng = new G.RNG(run.seed + ':f' + run.floor + ':' + run.biome); for (let i = 0; i < 400; i++) { const m = D.make(run, rng); if (m) return m; } throw new Error('地城生成失敗'); },
    make(run, rng) {
      const size = [0, 10, 11, 11][run.floor] || 11, m = D.layout(rng, size, size, rng.int(6, 8)); if (!m) return null; const nn = D.walk(m).length; if (nn < 40 || nn > 56) return null;
      m.biome = run.biome; m.floor = run.floor; m.seed = rng.s; const B = m.rooms[0];
      /* 起點：離首領夠遠的格子之中，視野最深的那一格 */
      const bd = D.dist(m, B.x + 1, B.y + 1), cand = D.walk(m).filter(q => q.c.r !== 0).sort((a, b) => bd[b.k] - bd[a.k]); const s = cand.filter(q => bd[q.k] >= bd[cand[0].k] - 3).map(q => ({ q, n: D.vista(m, q.x, q.y)[1] })).sort((a, b) => b.n - a.n)[0].q; m.start = { x: s.x, y: s.y, d: 0 };
      const from = D.dist(m, s.x, s.y); m.n = D.walk(m).length;
      /* 首領門：首領房與外界相連的那一格 */
      const gate = D.walk(m).filter(q => q.c.r === 0 && [0, 1, 2, 3].some(d => D.open(m, q.x, q.y, d) && D.at(m, q.x + DX[d], q.y + DY[d]).r !== 0)); for (const q of gate.slice(1)) for (let d = 0; d < 4; d++) { const c = D.at(m, q.x + DX[d], q.y + DY[d]); if (c && c.r !== 0 && D.open(m, q.x, q.y, d)) D.link(m, q.x, q.y, d, 0); }
      if (!gate.length) return null; const g = gate[0], gd = [0, 1, 2, 3].find(d => D.open(m, g.x, g.y, d) && D.at(m, g.x + DX[d], g.y + DY[d]).r !== 0); const used = new Set([s.k]); const gx = g.x + DX[gd], gy = g.y + DY[gd], R2 = D.dist(m, s.x, s.y, (x, y) => !(x === gx && y === gy)); if ((gx === s.x && gy === s.y) || D.walk(m).some(q => q.c.r !== 0 && R2[q.k] < 0 && !(q.x === gx && q.y === gy))) return null; let id = 0; const add = (k, q, o) => { const e = Object.assign({ id: 'e' + (id++), k, x: q.x, y: q.y }, o); m.ents.push(e); used.add(q.k); return e; };
      for (const q of D.walk(m)) if (q.c.r === 0) used.add(q.k); add('gate', { x: g.x + DX[gd], y: g.y + DY[gd], k: (g.y + DY[gd]) * m.w + g.x + DX[gd] }, { dir: opp(gd) });
      /* 切掉首領房後仍要全部可達；門本身就站在通往首領房的走廊格上 */
      const cells = () => D.walk(m).filter(q => !used.has(q.k) && from[q.k] > 0), dead = () => cells().filter(q => D.deg(m, q.x, q.y) === 1), room = () => cells().filter(q => q.c.r > 0), corr = () => cells().filter(q => q.c.r < 0 && D.deg(m, q.x, q.y) >= 2); const maxd = Math.max(...from);
      const spread = (L, keep) => L.sort((a, b) => { const f = q => Math.min(...keep.map(e => Math.abs(e.x - q.x) + Math.abs(e.y - q.y)), 9) + rng.next() * 1.5; return f(b) - f(a); })[0]; const E = k => m.ents.filter(e => e.k === k); const pickAt = (L, fb) => L.length ? rng.pick(L) : rng.pick(fb.length ? fb : cells());
      /* 三塊聖印：菁英守一塊、機關或守衛守一塊、死路深處一塊，彼此拉開距離 */
      const far = L => L.filter(q => from[q.k] > maxd * .3); let q = spread(far(room()).length ? far(room()) : cells(), [{ x: s.x, y: s.y }]); add('elite', q, { seal: 1 }); q = spread(far(dead()).length ? far(dead()) : far(cells()), m.ents); add('seal', q, { guard: 'puzzle' }); q = spread(far(room()).length ? far(room()) : cells(), m.ents.concat({ x: s.x, y: s.y })); add('seal', q, { guard: 'fight' });
      /* 寶箱優先放死路；營地在中段；商人與聖燭分散 */
      const nCh = 2; for (let i = 0; i < nCh; i++) { q = pickAt(dead(), room()); add('chest', q, {}); } const mid = room().filter(a => from[a.k] > maxd * .35 && from[a.k] < maxd * .85); add('camp', pickAt(mid, cells()), {}); add('shop', pickAt(room().filter(a => from[a.k] > maxd * .2), cells().filter(a => from[a.k] > 2)), {}); for (let i = 0; i < (rng.chance(.6) ? 2 : 1); i++) add('candle', spread(cells(), E('candle').concat({ x: s.x, y: s.y })), {});
      for (let i = 0; i < 5; i++) add('event', spread(cells().filter(a => from[a.k] > 1), E('event').concat(E('seal'))), {});
      /* 怪物：走廊的咽喉點與房間，離起點至少 3 步。加上聖印守衛與事件，每層約 3 場普通戰 */
      for (let i = 0; i < (run.floor < 3 ? 1 : 2); i++) { const L = cells().filter(a => from[a.k] >= 3); q = spread(L.length ? L : cells(), E('mob').concat(E('elite'))); if (q) add('mob', q, { ai: rng.weighted([{ v: 'patrol', w: 4 }, { v: 'guard', w: 3 }, { v: 'sleep', w: 2 }, { v: 'hunt', w: 2 }]).v, d: rng.int(0, 3) }); }
      for (let i = 0; i < 3; i++) { const L = corr().filter(a => from[a.k] >= 2); q = pickAt(L, cells()); if (q) add('trap', q, { seen: 0 }); }
      /* 密室：在某面牆後多挖一格，藏一份獎勵 */
      const sc = []; for (const c of D.walk(m)) if (c.c.r !== 0) for (let d = 0; d < 4; d++) { const nx = c.x + DX[d], ny = c.y + DY[d]; if (nx < 0 || ny < 0 || nx >= m.w || ny >= m.h || D.at(m, nx, ny)) continue; let n = 0; for (let z = 0; z < 4; z++) if (D.at(m, nx + DX[z], ny + DY[z])) n++; if (n === 1) sc.push({ c, d, nx, ny }); }
      if (sc.length) { const z = rng.pick(sc); m.cells[z.ny * m.w + z.nx] = { r: -2, e: [0, 0, 0, 0], v: 0, s: 0 }; D.link(m, z.c.x, z.c.y, z.d, 2); m.secret = { x: z.nx, y: z.ny, fx: z.c.x, fy: z.c.y, d: z.d }; const e = { id: 'e' + (id++), k: 'secret', x: z.nx, y: z.ny }; m.ents.push(e); }
      m.start.d = D.vista(m, s.x, s.y)[0]; D.fill(run, m, rng); m.total = D.walk(m).filter(c => c.c.r !== 0 && c.c.r !== -2).length; return m;
    },
    /* 踏進一層的第一眼要看得到深處：面向最長、沒有東西擋著的通道 */
    vista(m, x0, y0) { let best = 0, bn = -1; for (let d = 0; d < 4; d++) { let x = x0, y = y0, n = 0; while (n < 6 && D.open(m, x, y, d)) { x += DX[d]; y += DY[d]; n++; const t = D.ent(m, x, y); if (t && t.k !== 'trap' && t.k !== 'candle') { n -= .5; break; } } if (n > bn) { bn = n; best = d; } } return [best, bn]; },
    /* 決定每個實體的實際內容（事件、寶箱種類、陷阱種類…），並避開最近玩過的 */
    fill(run, m, rng) {
      const rec = (run.recent && run.recent.events) || {}; const evs = G.all('event').filter(e => !e.special && (!e.biome || e.biome.includes(run.biome)) && (!e.floor || (run.floor >= e.floor[0] && run.floor <= (e.floor[1] || 9))) && (!e.lock || (run.packs || []).includes(e.lock)) && !(e.need && !e.need(run)));
      const old = [1, 1e-6, 1e-4, .5], w = e => (run.seen.events.includes(e.id) ? 0 : 1) * (e.w || 1) * (e.biome ? 2.2 : 1) * (e.again ? 1 : old[rec[e.id] || 0] || 1); /* 最近兩趟遇過的，只有在沒別的可選時才會再出現 */
      for (const e of m.ents) {
        if (e.k === 'event') { let L = evs.filter(x => w(x) > 0); if (!L.length) L = evs; if (!L.length) continue; const x = rng.weighted(L, w); e.ev = x.id; run.seen.events.push(x.id); }
        else if (e.k === 'chest') e.kind = rng.weighted([{ v: 'plain', w: 3 }, { v: 'locked', w: 3 }, { v: 'trapped', w: 2 }, { v: 'gold', w: 1.2 }, { v: 'cursed', w: 1.2 }, { v: 'mimic', w: m.ents.some(z => z.kind === 'mimic') ? 0 : 1 }]).v;
        else if (e.k === 'trap') { /* 這一趟出現最少次的先出：全部輪過一遍才會重複。舊存檔沒有這份紀錄，從零開始記 */ const sn = run.seen.traps || (run.seen.traps = []), L = G.all('trap').filter(t => !t.biome || t.biome.includes(run.biome)).map(t => t.id), n = id => sn.filter(x => x === id).length, lo = Math.min(...L.map(n)); e.kind = rng.pick(L.filter(id => n(id) === lo)) || 'spikes'; sn.push(e.kind); }
        else if (e.k === 'secret') e.kind = rng.weighted([{ v: 'relic', w: 3 }, { v: 'dice', w: 3 }, { v: 'spring', w: 2 }, { v: 'gold', w: 2 }]).v;
        else if (e.k === 'seal') { if (e.guard === 'puzzle') { const L = G.all('event').filter(x => x.special === 'seal'); e.ev = (rng.weighted(L, x => (run.seen.events.includes(x.id) ? 1e-9 : 1) * (old[rec[x.id] || 0] || 1)) || {}).id; } if (e.ev) run.seen.events.push(e.ev); }
        if (e.k === 'mob' || e.k === 'elite' || (e.k === 'seal' && e.guard === 'fight')) { const g = G.Run.pickGroup(run, rng, { elite: e.k === 'elite' }); run.seen.groups.push(g.id); e.g = g.id; const lead = g.m[0]; e.fig = G.get('monster', lead).art || lead; if (e.ai === 'patrol') D.patrol(m, e, rng); }
      }
      D.teach(run, m); D.hunter(run, m);
    },
    /* 異界刻度 4：每層多一隻菁英，一路追著玩家。位置一直標在地圖上（known），離玩家至少 HUNT 步才放。用自己的亂數，其他內容的順序不變。
       舊存檔走到一半的那一層也會補上一隻 */
    HUNT: 9,
    hunter(run, m, p) {
      if (!(run.asc >= 4) || m.hunted) return null; m.hunted = 1; p = p || m.start; const from = D.dist(m, p.x, p.y), rng = new G.RNG(run.seed + ':hunt' + run.floor), L = D.walk(m).filter(q => q.c.r !== 0 && q.c.r !== -2 && from[q.k] > 0 && !D.ent(m, q.x, q.y)), max = Math.max(...L.map(q => from[q.k])), F = L.filter(q => from[q.k] >= Math.min(max, Math.max(D.HUNT, max * .6))); if (!F.length) return null;
      const q = rng.pick(F), g = G.Run.pickGroup(run, rng, { elite: 1 }), e = { id: 'hunt', k: 'mob', ai: 'hunt', hunter: 1, known: 1, x: q.x, y: q.y, d: rng.int(0, 3), g: g.id, fig: G.get('monster', g.m[0]).art || g.m[0] }; run.seen.groups.push(g.id); m.ents.push(e); return e;
    },
    /* 首領的招式先讓小怪教一次（biome 的 teach）。三塊聖印才開得了首領的門，所以守聖印的菁英和守衛一定會打到；兩組都沒有牠時，把守衛換成有牠的編隊。
       用自己的亂數，其他內容的順序不變 */
    teach(run, m) {
      const id = G.get('biome', run.biome).teach, has = g => G.get('group', g).m.includes(id), L = m.ents.filter(e => e.k === 'elite' || (e.k === 'seal' && e.guard === 'fight')), e = L.find(e => e.k === 'seal'); if (!id || !e || L.some(e => has(e.g))) return;
      const S = run.seen.groups, k = S.lastIndexOf(e.g); if (k >= 0) S.splice(k, 1); const g = G.Run.pickGroup(run, new G.RNG(run.seed + ':teach' + run.floor), { with: id }); S.push(g.id); e.g = g.id; e.fig = G.get('monster', g.m[0]).art || g.m[0];
    },
    /* 巡邏路線：從所在格往外走最多 4 格的來回路徑 */
    patrol(m, e, rng) { const P = [{ x: e.x, y: e.y }]; let x = e.x, y = e.y, ld = -1; for (let i = 0; i < 4; i++) { const ds = [0, 1, 2, 3].filter(d => D.open(m, x, y, d) && d !== opp(ld === -1 ? 9 : ld)).filter(d => { const nx = x + DX[d], ny = y + DY[d]; const t = D.ent(m, nx, ny); return (!t || t.k === 'trap' || t.k === 'candle') && !P.some(p => p.x === nx && p.y === ny) && D.at(m, nx, ny).r !== 0 && !(m.start.x === nx && m.start.y === ny); }); if (!ds.length) break; const d = rng.pick(ds); x += DX[d]; y += DY[d]; ld = d; P.push({ x, y }); } if (P.length < 2) e.ai = 'guard'; else { e.path = P; e.pi = 0; e.pd = 1; } },
    enterFloor(run, biome) { run.floor++; run.biome = biome; run.path.push(biome); run.floorFights = 0; run.seals = 0; run.map = D.gen(run); run.pos = Object.assign({}, run.map.start); run.floorDone = false; if (run.floor === 3) run.stats.dice3 = run.dice.length; if (run.floor > 1) G.Run.light(run, run.asc >= 1 ? 10 : 20); G.Run.insp(run, 1); G.Run.fire(run, 'floor'); D.look(run); return run.map; },
    /* 看見：目前格與直線視野（受燈火影響） */
    look(run) { const m = run.map, p = run.pos, c = D.at(m, p.x, p.y), news = []; const see = (x, y) => { const q = D.at(m, x, y); if (q && !q.s) { q.s = 1; news.push([x, y]); } }; if (!c.v) { c.v = 1; run.stats.cells++; } see(p.x, p.y); const R = [4, 4, 3, 1][G.Run.dark(run)]; for (let d = 0; d < 4; d++) { let x = p.x, y = p.y; for (let i = 0; i < R; i++) { if (!D.open(m, x, y, d)) break; x += DX[d]; y += DY[d]; see(x, y); } } if (c.r > 0) for (const q of D.walk(m)) if (q.c.r === c.r) see(q.x, q.y); return news; },
    reveal(run, kinds) { const m = run.map; if (!m) return; for (const e of m.ents) if (kinds.includes(e.k) || (kinds.includes('seal') && e.k === 'elite')) { e.known = 1; if (e.k === 'trap') e.seen = 1; } }, /* 陷阱標出來就等於發現了；密室標出位置，走到牆邊就會找到入口 */
    hinted: m => m.ents.some(e => e.k === 'secret' && e.known),
    /* 感知：發現附近的陷阱與密牆 */
    sense(run, rng) { const m = run.map, p = run.pos, found = []; const best = Math.max(...G.Run.alive(run).map(h => G.mod5e(h.stats.wis)), 0); let v = G.Run.num(run, 'sense', 8 + best * 2 + (run.light > 60 ? 2 : 0) - Math.max(0, G.Run.dark(run) - 1)); for (let d = 0; d < 4; d++) { const x = p.x + DX[d], y = p.y + DY[d]; if (D.open(m, p.x, p.y, d)) { const e = D.ent(m, x, y); if (e && e.k === 'trap' && !e.seen && !e.done && !e.tried) { e.tried = 1; if (rng.die(20) <= v) { e.seen = 1; found.push({ k: 'trap', e, d }); } } } else if (D.at(m, p.x, p.y).e[d] === 2 && (!(m.secret.tried > 2) || D.hinted(m))) { m.secret.tried = (m.secret.tried || 0) + 1; if (D.hinted(m) || rng.die(20) <= v - 3) { D.link(m, p.x, p.y, d, 1); D.at(m, x, y).s = 1; m.secret.found = 1; found.push({ k: 'secret', d, x, y }); } } } return found; },
    /* 移動一步；回傳 {to, ent, moved} */
    tryMove(run, d) { const m = run.map, p = run.pos; if (!D.open(m, p.x, p.y, d)) return { wall: true }; const x = p.x + DX[d], y = p.y + DY[d], e = D.ent(m, x, y); if (D.blocks(e)) return { ent: e, d }; return { x, y, d, trap: e && e.k === 'trap' && !e.done ? e : null }; },
    moveTo(run, x, y, rng) { const m = run.map, c = D.at(m, x, y), fresh = !c.v; run.pos.x = x; run.pos.y = y; run.steps++; if (fresh) G.Run.light(run, -G.Run.STEP, 1); const news = D.look(run), found = D.sense(run, rng), hit = D.tick(run, rng); return { fresh, news, found, hit }; },
    /* 怪物行動：巡邏、獵捕；撞上玩家就回傳該怪物 */
    tick(run, rng) {
      const m = run.map, p = run.pos; let hit = null; for (const e of m.ents) {
        if (e.k !== 'mob' || e.done || hit) continue; if (e.hunter) { if (D.stalk(run, e)) hit = e; continue; } const dist = Math.abs(e.x - p.x) + Math.abs(e.y - p.y); if (e.ai === 'sleep' || e.ai === 'guard') { if (e.ai === 'guard' && rng.chance(.2)) e.d = rng.int(0, 3); continue; } if (run.steps % 2 && !(e.ai === 'hunt' && e.alert)) continue;
        const go = (x, y) => { const d = [0, 1, 2, 3].find(q => e.x + DX[q] === x && e.y + DY[q] === y); e.d = d; if (x === p.x && y === p.y) { hit = e; return true; } const t = D.ent(m, x, y); if (t && t !== e && !t.done && !(t.k === 'trap')) return false; e.x = x; e.y = y; return true; };
        if (e.ai === 'hunt') { const R = D.dist(m, p.x, p.y), k = R[e.y * m.w + e.x]; if (k >= 0 && k <= (run.light > 60 ? 4 : 3)) e.alert = 1; if (!e.alert) continue; if (k > 7) { e.alert = 0; continue; } const ds = [0, 1, 2, 3].filter(d => D.open(m, e.x, e.y, d) && R[(e.y + DY[d]) * m.w + e.x + DX[d]] === k - 1); if (ds.length) go(e.x + DX[ds[0]], e.y + DY[ds[0]]); continue; }
        if (e.path) { let ni = e.pi + e.pd; if (ni < 0 || ni >= e.path.length) { e.pd *= -1; ni = e.pi + e.pd; } const t = e.path[ni]; if (t && go(t.x, t.y)) { if (!hit) e.pi = ni; } else e.pd *= -1; }
      } return hit;
    },
    /* 追獵者：玩家走三步，牠走兩步。繞得過去就繞開還沒處理的東西；整條路被擋住時走到旁邊等。撞上玩家就回傳 true */
    stalk(run, e) {
      const m = run.map, p = run.pos; if (run.steps % 3 === 0) return false; const at = (R, x, y) => R[y * m.w + x], free = (x, y) => { const t = D.ent(m, x, y); return !t || t === e || t.done || t.k === 'trap'; };
      const go = R => { const k = at(R, e.x, e.y); if (k < 1) return null; for (let d = 0; d < 4; d++) { const x = e.x + DX[d], y = e.y + DY[d]; if (D.open(m, e.x, e.y, d) && at(R, x, y) === k - 1) return { d, x, y, k }; } return null; };
      const s = go(D.dist(m, p.x, p.y, free)) || go(D.dist(m, p.x, p.y)); if (!s) return false; e.d = s.d; if (s.x === p.x && s.y === p.y) return true; if (free(s.x, s.y)) { e.x = s.x; e.y = s.y; } return false;
    },
    /* 追獵者離玩家幾步；沒有就是 null */
    hunting(run) { const e = run.map && run.map.ents.find(e => e.hunter && !e.done && !e.gone); if (!e) return null; const k = D.dist(run.map, run.pos.x, run.pos.y)[e.y * run.map.w + e.x]; return k < 0 ? null : { e, k }; },
    /* 遭遇方式：'hero' 我方突襲、'foe' 遭到伏擊、null 正面交鋒。pd=玩家面向，by='player'|'mob' */
    contact(run, e, by, rng) { const p = run.pos; let a = null; if (by === 'player') { if (e.ai === 'sleep') a = 'hero'; else { const dd = [0, 1, 2, 3].find(d => p.x + DX[d] === e.x && p.y + DY[d] === e.y); if (e.d === dd && e.ai !== 'hunt') a = 'hero'; } } else { const back = opp(p.d); const from = [0, 1, 2, 3].find(d => p.x + DX[d] === e.x && p.y + DY[d] === e.y); if (from === back) a = 'foe'; } if (!a && by === 'mob') { const v = G.Run.num(run, 'ambush', G.BAL.lamp.ambush[G.Run.dark(run)]); if (rng.chance(v)) a = 'foe'; } if (a === 'foe' && G.Run.num(run, 'ambush', 1) <= 0) a = null; return a; },
    progress(run) { const m = run.map, g = m.ents.find(e => e.k === 'gate'); let v = 0, n = 0; for (const q of D.walk(m)) if (q.c.r !== 0 && q.c.r !== -2 && !(q.x === g.x && q.y === g.y)) { n++; if (q.c.v) v++; } const L = m.ents.filter(e => e.k !== 'gate' && e.k !== 'secret' && !(e.k === 'trap' && !e.seen)); return { cells: v / n, ents: L.filter(e => e.done).length / L.length, all: v === n && L.every(e => e.done) }; },
    ascii(m, p) { let s = ''; for (let y = 0; y < m.h; y++) { let a = '', b = ''; for (let x = 0; x < m.w; x++) { const c = D.at(m, x, y), e = c && D.ent(m, x, y); a += '+' + (!c ? '   ' : c.e[0] === 1 ? '   ' : c.e[0] === 2 ? '~~~' : '---'); const ch = !c ? '███' : p && p.x === x && p.y === y ? ' @ ' : e ? ' ' + ({ mob: 'm', elite: 'E', seal: 'S', chest: 'C', event: '?', trap: '^', camp: 'c', shop: '$', candle: 'i', gate: 'G', secret: 'x' }[e.k] || '*') + ' ' : c.r === 0 ? ' B ' : c.r > 0 ? ' . ' : '   '; b += (!c ? '|' : c.e[3] === 1 ? ' ' : c.e[3] === 2 ? '~' : '|') + ch; } s += a + '+\n' + b + '|\n'; } return s; }
  };
})(globalThis.G);
