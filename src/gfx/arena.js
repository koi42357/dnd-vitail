/* 戰鬥舞台：七間寬、兩間深的側廊，後牆是發光的花窗 */
(function (G) {
  'use strict';
  const OX = 12, OZ = 4.1; /* 舞台原點：單位座標 (x,z) 對應世界 (OX+x, OZ+z) */
  G.windowPanes = function (th, S) { const c = G.art.lancet(th.id, th.glass, th.win, S || .9); const k = 'win:' + th.id; if (!G._winTex) G._winTex = {}; return G._winTex[k] || (G._winTex[k] = G.gfx.tex(c)); };
  /* 在牆上放一扇窗，附帶地面投影與光束。p 為牆面中心底部，n 為朝室內的法線 */
  G.addWindow = function (st, th, p, n, o) {
    o = o || {}; const tex = G.windowPanes(th), w = o.w || 1.5, h = w / 220 * 520, y0 = o.y || .85, r = [n[2], 0, -n[0]], k = o.k == null ? 1 : o.k, e = .05, q = (sx, y, d, ex) => [p[0] + r[0] * sx * w * .5 * (ex || 1) + n[0] * d, y, p[2] + r[2] * sx * w * .5 * (ex || 1) + n[2] * d];
    st.panes.push({ tex, q: [q(1, y0 + h, e), q(-1, y0 + h, e), q(-1, y0, e), q(1, y0, e)], c: [2.5 * k, 2.5 * k, 2.5 * k], a: 1 });
    const sl = o.sl || .78, d0 = .25 + y0 * sl, d1 = .25 + (y0 + h) * sl; st.decals.push({ tex, q: [q(1.0, .02, d1, 1.5), q(-1.0, .02, d1, 1.5), q(-1, .02, d0, 1.12), q(1, .02, d0, 1.12)], c: [1, 1, 1], a: .62 * k, fl: 0 });
    const N = 16, m = o.shaft == null ? 1 : o.shaft; if (m > 0) for (let i = 1; i <= N; i++) { const t = i / N, dy = -t * (y0 + h) * .92, d = t * (y0 + h) * sl * .95, ex = 1 + t * .35; st.shafts.push({ tex, q: [q(1, y0 + h + dy, d, ex), q(-1, y0 + h + dy, d, ex), q(-1, Math.max(.02, y0 + dy), d, ex), q(1, Math.max(.02, y0 + dy), d, ex)].map(v => v), c: [1, 1, 1], a: .034 * k * m * (1 - t * .8) * (o.front != null && p[2] + n[2] * d > o.front ? .5 : 1), fl: 1 }); }
  };
  G.buildArena = function (st, th, seed, o) {
    o = o || {}; const R = new G.RNG('arena' + seed), H = 6, map = { w: 7, h: H, has: (x, y) => x >= 0 && y >= 0 && x < 7 && y < H, open: (x, y, d) => { const a = x + G.DX[d], b = y + G.DY[d]; return a >= 0 && a < 7 && b >= 0 && b < H || y > 0; } };
    st.panes = []; st.decals = []; st.shafts = []; st.flames = []; const lights = [], wl = th.light;
    const wins = o.boss ? [3] : R.pick([[1, 3, 5], [0, 2, 4, 6], [2, 4], [1, 2, 4, 5], [1, 3, 5]]); st.setTheme(th);
    for (const x of wins) { const big = o.boss ? 1.9 : 1.5; G.addWindow(st, th, [x * 4, 0, -2], [0, 0, 1], { w: big, y: o.boss ? .2 : .8, k: 1, front: OZ - 1.5 }); lights.push({ p: [x * 4, 2.6, -.6], c: wl.map(v => v * 2.6), r: 7.5 }); lights.push({ p: [x * 4, .5, 1.6], c: wl.map(v => v * 1.0), r: 4.5 }); }
    for (let i = 0; i < 8; i++) if (R.chance(.62)) { const x = i * 4 - 2, z = 2 + .42; st.flames.push({ p: [x + .02, 1.62, z], w: .34, h: .62, c: th.flame, s: R.next() }); lights.push({ p: [x, 1.9, z + .5], c: th.flame.map(v => v * 1.9), r: 5.2 }); st.sconce = st.sconce || []; }
    const w = G.buildWorld(map, { seed, lights, rough: th.rough || 0, noVault: (x, y) => y > 0, noPier: (gx, gy) => gy > 1, flatWall: (x, y, d) => d === 0 && y === 0 && wins.includes(x), wallAlt: (x, y, d) => !wins.includes(x) && d === 0, floorAlt: (x, y) => (x + y) % 2 === 0 && !(th.rough) ? 1 : 0, extra: b => { for (const f of st.flames) { b.box(f.p[0] - .13, 1.42, f.p[2] - .3, f.p[0] + .13, 1.52, f.p[2] + .13, 3, .8); } } });
    st.setWorld(w); st.origin = [OX, 0, OZ]; st.arena = true;
  };
  G.ARENA = { OX, OZ };
})(globalThis.G);
