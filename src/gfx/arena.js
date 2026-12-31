/* 戰鬥舞台：七間寬、兩間深的側廊，後牆是發光的花窗，柱子之間放這個地方專屬的擺設（scenery.js） */
(function (G) {
  'use strict';
  const OX = 12, OZ = 4.1; /* 舞台原點：單位座標 (x,z) 對應世界 (OX+x, OZ+z) */
  G.windowPanes = function (th, S) { const c = G.art.lancet(th.id, th.glass, th.win, S || .9); const k = 'win:' + th.id; if (!G._winTex) G._winTex = {}; return G._winTex[k] || (G._winTex[k] = G.gfx.tex(c)); };
  /* 在牆上放一扇窗，附帶地面投影與光束。p 為牆面中心底部，n 為朝室內的法線 */
  G.addWindow = function (st, th, p, n, o) {
    o = o || {}; const tex = G.windowPanes(th), w = o.w || 1.5, h = w / 220 * 520 * (o.tall || 1), y0 = o.y || .85, r = [n[2], 0, -n[0]], kk = th.pane == null ? 1 : th.pane, k = (o.k == null ? 1 : o.k) * kk, e = .05, q = (sx, y, d, ex) => [p[0] + r[0] * sx * w * .5 * (ex || 1) + n[0] * d, y, p[2] + r[2] * sx * w * .5 * (ex || 1) + n[2] * d];
    st.panes.push({ tex, q: [q(1, y0 + h, e), q(-1, y0 + h, e), q(-1, y0, e), q(1, y0, e)], c: [2.5 * k, 2.5 * k, 2.5 * k], a: 1 });
    const sl = o.sl || .78, d0 = .25 + y0 * sl, d1 = .25 + (y0 + h) * sl; st.decals.push({ tex, q: [q(1.0, .02, d1, 1.5), q(-1.0, .02, d1, 1.5), q(-1, .02, d0, 1.12), q(1, .02, d0, 1.12)], c: [1, 1, 1], a: .62 * k, fl: 0 });
    const N = 16, m = o.shaft == null ? 1 : o.shaft; if (m > 0) for (let i = 1; i <= N; i++) { const t = i / N, dy = -t * (y0 + h) * .92, d = t * (y0 + h) * sl * .95, ex = 1 + t * .35; st.shafts.push({ tex, q: [q(1, y0 + h + dy, d, ex), q(-1, y0 + h + dy, d, ex), q(-1, Math.max(.02, y0 + dy), d, ex), q(1, Math.max(.02, y0 + dy), d, ex)].map(v => v), c: [1, 1, 1], a: .034 * k * m * (1 - t * .8) * (o.front != null && p[2] + n[2] * d > o.front ? .5 : 1), fl: 1 }); }
  };
  /* 戰場正中間那扇大窗：立在隊伍和敵人之間的空位，是整個畫面最亮的東西。
     位置由 battle3d 的 seat() 依照大家站的地方算出來，set() 隨時可以移動、縮放 */
  G.midWindow = function (st, th) {
    const own = [], k = th.mid == null ? 1 : th.mid;
    const m = { x: 12, y: .3, w: 1.6, tall: 1, set(x, y, w, tall) { Object.assign(m, { x, y, w, tall }); const t = { panes: [], decals: [], shafts: [] }; G.addWindow(t, Object.assign({}, th, { pane: k }), [x, 0, -2], [0, 0, 1], { w, y, tall, front: OZ - 1.5 }); const L = [...t.panes, ...t.decals, ...t.shafts]; if (own.length) L.forEach((e, i) => { own[i].q = e.q; }); else { own.push(...L); st.panes.push(...t.panes); st.decals.push(...t.decals); st.shafts.push(...t.shafts); } } };
    m.lift = v => { for (const e of own) if (st.panes.includes(e)) e.c = [2.5 * k * v, 2.5 * k * v, 2.5 * k * v]; }; /* 燈火快沒時四周全黑，這扇窗多留一點光，看得出輪廓 */
    m.set(m.x, m.y, m.w, 1); return m;
  };
  G.buildArena = function (st, th, seed, o) {
    o = o || {}; const R = new G.RNG('arena' + seed), H = 6, map = { w: 7, h: H, has: (x, y) => x >= 0 && y >= 0 && x < 7 && y < H, open: (x, y, d) => { const a = x + G.DX[d], b = y + G.DY[d]; return a >= 0 && a < 7 && b >= 0 && b < H || y > 0; } };
    st.mid = null; st.panes = []; st.decals = []; st.shafts = []; st.flames = []; const lights = [], wl = th.light.map(v => v * (th.cast == null ? 1 : th.cast)), pk = th.prop == null ? 1 : th.prop;
    /* 中間（第 3 間）一定有一扇大窗；兩側的窗只是陪襯，調得很暗 */ const round = o.boss && (G.SETS[th.id] || {}).round, wins = round ? [1, 5] : o.boss ? [1, 3, 5] : R.pick([[1, 3, 5], [3], [1, 3], [3, 5], [1, 3, 5], [0, 3, 6]]); st.setTheme(th);
    for (const x of wins) { const mid = x === 3, k = mid ? 1.25 : .4; if (mid) st.mid = G.midWindow(st, th); else G.addWindow(st, th, [x * 4, 0, -2], [0, 0, 1], { w: 1.5, y: .8, k: .38, shaft: .5, front: OZ - 1.5 }); lights.push({ p: [x * 4, 2.6, -.6], c: wl.map(v => v * 2.6 * k), r: 7.5 }); lights.push({ p: [x * 4, .5, 1.6], c: wl.map(v => v * k), r: 4.5 }); }
    /* 首領的房間：中間兩間打通，讓給背後那件大東西 */ const hall = x => o.boss && (x === 3 || x === 4), torch = [];
    /* 火把只掛在畫面邊緣的柱子上；靠近角色的柱子只留淡淡的光，沒有火焰擋在旁邊 */ for (let i = 0; i < 8; i++) { const x = i * 4 - 2, z = 2 + .42, far = i < 2 || i > 5; if (!far && i !== 2 && i !== 5) continue; if (far) { torch.push(i); st.flames.push({ p: [x + .02, 1.62, z], w: .3, h: .52, c: th.flame.map(v => v * .5), s: R.next() }); } lights.push({ p: [x, 1.9, z + .5], c: th.flame.map(v => v * (far ? 1.1 : .8)), r: 5.2 }); }
    st.sets = G.placeSets(th.id, seed, { boss: o.boss, wins, torch }); if (round) { /* 圓窗自己當主角：r 是半徑，x、y 是圓心 */ const e = st.sets.find(e => e.round), K = G.PX; st.mid = e ? { round: 1, x: 12.6, y: 3, w: 2, tall: 1, lift() { }, set(x, y, r) { Object.assign(this, { x, y, w: r }); e.off = x; e.scale = r / (456 * K); e.y = y - 496 * K * e.scale; } } : null; } for (const e of st.sets) if (e.c) { const y = e.hang ? e.y + .4 : Math.min(2.2, e.h * .5), k = (e.boss ? 1.5 : .9) * pk; lights.push({ p: [e.x, y, e.z + .7], c: e.c.map(v => v * k), r: e.boss ? 9 : 5 }); if (e.boss) for (const d of [-3.4, 3.4]) lights.push({ p: [e.x + d, 2.6, e.z], c: e.c.map(v => v * .9 * pk), r: 6.5 }); }
    const w = G.buildWorld(map, { seed, lights, rough: th.rough || 0, noVault: (x, y) => y > 0 || hall(x), noPier: (gx, gy) => gy > 1 || (o.boss && gx === 4), flatWall: (x, y, d) => d === 0 && y === 0 && wins.includes(x), wallAlt: (x, y, d) => !wins.includes(x) && d === 0, floorAlt: (x, y) => (x + y) % 2 === 0 && !(th.rough) ? 1 : 0, extra: b => { if (o.boss) b.grid([10, 0, -2], [8, 0, 0], [0, 5.4, 0], [0, 0, 1], 16, 10, 4, (u, v) => [u * 4, -v * 2.7], (u, v) => .5 + .5 * Math.min(1, v * 6), null); for (const f of st.flames) { b.box(f.p[0] - .13, 1.42, f.p[2] - .3, f.p[0] + .13, 1.52, f.p[2] + .13, 3, .8); } } });
    if (th.lines) { /* 地上的金線 */ const c = document.createElement('canvas'); c.width = 1792; c.height = 1024; const g = c.getContext('2d'); g.strokeStyle = th.lines; g.lineWidth = 5; for (let i = 0; i <= 14; i++) { g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, 1024); g.stroke(); } for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(0, i * 128); g.lineTo(1792, i * 128); g.stroke(); } const tex = G.gfx.tex(c); st.decals.push({ tex, q: [[-2, .025, -2], [26, .025, -2], [26, .025, 14], [-2, .025, 14]], c: [1, 1, 1], a: .8, fl: 1 }); }
    st.setWorld(w); st.origin = [OX, 0, OZ]; st.arena = true;
  };
  G.ARENA = { OX, OZ };
})(globalThis.G);
