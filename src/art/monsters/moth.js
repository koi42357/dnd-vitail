/* 食光蛾 — 翅膀就是花窗的巨蛾：吸走燈火，再用翅上的假眼瞪著失去光明的人 */
(function (G) {
  'use strict';
  const flat = (p, s) => G.art.geo.flatten(p, false, s || 6), rad = Math.PI / 180;
  /* 沿曲線的帶狀片，橫向切片；color 可給陣列依序輪替 */
  function ribbon(g, color, path, ws, o) {
    const q = flat(path), n = q.length, A = [], B = [], N = (o && o.n) || 4, cols = [].concat(color);
    for (let i = 0; i < n; i++) { const a = q[Math.max(0, i - 1)], b = q[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, t = i / (n - 1) * (ws.length - 1), j = Math.min(ws.length - 2, Math.floor(t)), w = G.lerp(ws[j], ws[j + 1], t - j) / 2, nx = -(b[1] - a[1]) / l * w, ny = (b[0] - a[0]) / l * w; A.push([q[i][0] + nx, q[i][1] + ny, 1]); B.push([q[i][0] - nx, q[i][1] - ny, 1]); }
    const op = g.s(cols[0], A.concat(B.slice().reverse()), Object.assign({ lead: 3 }, o, { cut: '0' })), keep = g.ops, cells = []; g.ops = [];
    for (let k = 0; k < N; k++) { const i0 = Math.round(k / N * (n - 1)), i1 = Math.round((k + 1) / N * (n - 1)); if (i1 > i0) cells.push(...g.s(cols[k % cols.length], A.slice(i0, i1 + 1).concat(B.slice(i0, i1 + 1).reverse()), Object.assign({}, o, { cut: '0', lead: 0 })).cells); }
    g.ops = keep; op.cells = cells; return op;
  }
  /* 自訂切片：outline 為外框，list = [{c:色, q:多邊形, t:明暗}] */
  function mosaic(g, outline, list, o) {
    const op = g.s(list[0].c, outline, Object.assign({}, o, { cut: '0' })), keep = g.ops, cells = []; g.ops = [];
    for (const k of list) cells.push(...g.s(k.c, k.q, Object.assign({}, o, { cut: '0', lead: 0, t: k.t })).cells); g.ops = keep; op.cells = cells; return op;
  }
  /* 花窗翅：root 為翅基，outer 為外緣路徑，n 個放射窗格 */
  function wing(g, root, outer, n, o) {
    const q = flat(outer), acc = [0]; for (let i = 1; i < q.length; i++) acc.push(acc[i - 1] + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1])); const T = acc[acc.length - 1];
    const O = u => { const d = G.clamp(u, 0, 1) * T; let i = 0; while (i < q.length - 2 && acc[i + 1] < d) i++; const t = (d - acc[i]) / (acc[i + 1] - acc[i] || 1); return [G.lerp(q[i][0], q[i + 1][0], t), G.lerp(q[i][1], q[i + 1][1], t)]; };
    const P = (u, v) => { const p = O(u), dx = p[0] - root[0], dy = p[1] - root[1], L = Math.hypot(dx, dy) || 1, m = G.lerp(o.b0, o.b1, u) * Math.sin(Math.PI * Math.min(1, v)), sc = v > .97 ? 1 + Math.abs(Math.sin(Math.PI * u * n)) * (o.scal || .035) : 1; return [root[0] + dx * v * sc - dy / L * m, root[1] + dy * v * sc + dx / L * m, 1]; };
    const band = (v0, v1, sub, col, t) => { const r = [], N = n * sub; for (let i = 0; i < N; i++) { const a = i / N, b = (i + 1) / N, A = [], B = []; for (let k = 0; k <= 5; k++) { A.push(P(G.lerp(a, b, k / 5), v1)); B.push(P(G.lerp(b, a, k / 5), v0)); } const c = col(i, sub); r.push({ c, q: A.concat(v0 > 0 ? B : [P(0, 0)]), t: t + g.R.range(-.07, .07) + (o.dt || 0) }); } return r; };
    const edge = []; for (let k = 0; k <= 14; k++) edge.push(P(0, k / 14)); for (let k = 0; k <= n * 8; k++) edge.push(P(k / (n * 8), 1)); for (let k = 14; k > 0; k--) edge.push(P(1, k / 14));
    mosaic(g, edge, [].concat(band(0, .3, 1, i => i % 2 ? 'pl' : 'pd', .46), band(.3, .345, 1, () => 'gold', .5), band(.345, .6, 1, i => i % 2 ? 'ind' : 'ind2', .52), band(.6, .645, 2, i => i % 2 ? 'gold' : 'gold2', .54), band(.645, .9, 1, i => i % 2 ? 'pd' : 'ind3', .4), band(.9, 1, 2, i => i % 2 ? 'gold2' : 'pd', .5)), { lead: 5, inner: 2.2, vol: 0, jit: .03 });
    /* 尖拱窗與圓孔 */
    for (let i = 0; i < n; i++) { const a = i / n, w = 1 / n, c = ['glA', 'glB', 'glA', 'glC'][i % 4]; g.s(c, [P(a + w * .16, .668), P(a + w * .15, .77).slice(0, 2).concat(0), P(a + w * .28, .845).slice(0, 2).concat(0), P(a + w * .5, .892), P(a + w * .72, .845).slice(0, 2).concat(0), P(a + w * .85, .77).slice(0, 2).concat(0), P(a + w * .84, .668)], { cut: 'x44', lead: 3, inner: 1.6, glow: .2, t: .54 + (o.dt || 0), vol: .4 }); if (i) { const p = P(a, .865); g.circle('gold', p[0], p[1], 5.5, { n: 7, lead: 2.2, glow: .2, t: .6 }); } }
    /* 前緣粗脈 */
    ribbon(g, 'gold', [0, .25, .5, .75, 1].map(v => { const p = P(.004, v); return [p[0], p[1], 0]; }), [15, 13, 10, 7, 4], { n: 9, lead: 3.4, t: .54 + (o.dt || 0) });
    return P;
  }
  /* 假眼 */
  function eyespot(g, x, y, r, rx, rot, c) {
    g.at(x, y, { r: rot || 0 }, g => { const e = (k, col, o) => g.circle(col, 0, 0, r * k, Object.assign({ n: 14, rx, lead: 2.6, vol: .3 }, o));
      e(1.16, 'dark', { lead: 3 }); e(1, 'gold', { cut: 'r14@0,0', t: .6, glow: .15 }); e(.76, 'pd', { cut: 'r8@0,0', t: .42 }); e(.62, c, { cut: 'r9@0,0', glow: .55, t: .5 }); e(.34, 'dark', { lead: 1.6 }); g.s('dark', [[-r * .05 * rx, -r * .56, 1], [r * .13 * rx, 0, 0], [-r * .05 * rx, r * .56, 1], [-r * .22 * rx, 0, 0]], { lead: 0 });
      g.s('pale', [[-r * .36 * rx, -r * .22, 0], [-r * .22 * rx, -r * .42, 0], [-r * .06 * rx, -r * .36, 0], [-r * .22 * rx, -r * .2, 0]], { lead: 0, glow: 1, t: .8 });
    });
  }
  /* 一片毛瓣：由 (x,y) 朝 deg 方向長出 */
  function lock(g, x, y, deg, L, w, c, t) { g.at(x, y, { r: deg }, g => { g.s(c, [[-w * .3, -w * .42, 0], [L * .45, -w * .5, 0], [L, w * .12, 1], [L * .42, w * .5, 0], [-w * .3, w * .42, 0]], { lead: 3, vol: .5, t, jit: .05 }); g.ink([[0, 0, 0], [L * .4, -w * .04, 0], [L * .72, w * .04, 0]], 2.2, { taper: 'end', a: .6 }); }); }
  /* 羽狀觸角 */
  function feather(g, path, w, N, t) {
    const q = flat(path, 4), n = q.length, at = k => { const i = G.clamp(k, 0, 1) * (n - 1), j = Math.min(n - 2, Math.floor(i)), f = i - j; return { p: [G.lerp(q[j][0], q[j + 1][0], f), G.lerp(q[j][1], q[j + 1][1], f)], d: (() => { const dx = q[j + 1][0] - q[j][0], dy = q[j + 1][1] - q[j][1], l = Math.hypot(dx, dy) || 1; return [dx / l, dy / l]; })() }; };
    const W = k => w * Math.pow(Math.sin(Math.PI * (.12 + k * .8)), .7), off = (k, s) => { const a = at(k); return [a.p[0] - a.d[1] * W(k) * s + a.d[0] * w * .55, a.p[1] + a.d[0] * W(k) * s + a.d[1] * w * .55, 1]; }, list = [], L = [], R = [];
    for (let i = 0; i < N; i++) { const a = i / N, b = (i + 1) / N, m = (a + b * 2) / 3, A = at(a).p.concat(1), B = at(b).p.concat(1), M = at(m).p.concat(1); list.push({ c: i % 2 ? 'gold' : 'gold2', q: [A, off(a, 1), off(m, .96), B], t: t + .06 }, { c: i % 2 ? 'gold2' : 'gold', q: [A, off(a, -1), off(m, -.96), B], t: t - .06 }); L.push(M === A ? A : [A[0] - at(a).d[1] * 2, A[1] + at(a).d[0] * 2, 1], off(a, 1), off(m, .96)); R.push([A[0] + at(a).d[1] * 2, A[1] - at(a).d[0] * 2, 1], off(a, -1), off(m, -.96)); }
    mosaic(g, L.concat([at(1).p.concat(1)]).concat(R.reverse()), list, { lead: 2.6, inner: 1.5, vol: 0, jit: .04, glow: .06 }); g.ink(path, 3.6, { taper: 'end' });
  }

  G.figure('moth', {
    w: 720, h: 660, gy: 640, top: 58, rig: 'float', crop: [334, 124, 176, 176],
    pal: { pd: '#3c2270', pl: '#6d3fb0', ind: '#3550c8', ind2: '#26399c', ind3: '#1d2a70', gold: '#e9a92c', gold2: '#ffc642', glA: '#ffb526', glB: '#5fc8ff', glC: '#d07cff', fur: '#f3e2bf', fur2: '#cfae86', furD: '#7a5638', body: '#4a2c80', bodyL: '#8a62c8', dark: '#0b0716', pale: '#fff8dc', eyeA: '#ff9a1f', orb: '#ffd24a', leg: '#3a2560' },
    idle: { root: { dy: 12, sp: 2.1 }, wingF: { r: 8, sp: 4.6, sx: .05 }, wingB: { r: -8, sp: 4.6, sx: .05 }, tail: { r: 6, sp: 2.1, ph: 1.2 }, head: { r: 2.4, sp: 2.1, ph: .5 }, core: { sx: .07, sy: .07, sp: 5, dy: 2 }, hair: { r: 4, sp: 2.6, ph: 1 }, body: { r: 1.4, sp: 2.1 } },
    acts: {
      attack: { hit: .44, dur: .8, keys: [[0, {}], [.3, { root: [-40, -34, -10, .98, 1.03], wingF: [28, 0, 0, .96, 1.04], wingB: [-28, 0, 0, .96, 1.04], head: [8], tail: [16], hair: [10] }], [.44, { root: [96, 22, 14, 1.06, .97], wingF: [-30, 0, 0, 1.06, .92], wingB: [30, 0, 0, 1.06, .92], head: [-6], tail: [-28], hair: [-18], core: [0, 10, 0, 1.2, 1.2] }], [.6, { root: [82, 8, 8], wingF: [12], wingB: [-12], tail: [-12] }], [1, {}]] },
      cast: { hit: .5, dur: 1.1, keys: [[0, {}], [.34, { root: [-6, -14, -3], wingF: [-22, 0, 0, .7, .98], wingB: [22, 0, 0, .7, .98], core: [0, 0, 0, .7, .7], head: [8], tail: [10] }], [.5, { root: [10, -30, 2, 1.04, 1.04], wingF: [14, 0, 0, 1.12, 1.08], wingB: [-14, 0, 0, 1.14, 1.08], core: [0, 0, 0, 1.7, 1.7], head: [-8], hair: [-8], tail: [-10] }], [.76, { root: [8, -26, 2, 1.03, 1.03], wingF: [10, 0, 0, 1.1, 1.06], wingB: [-10, 0, 0, 1.12, 1.06], core: [0, 0, 0, 1.4, 1.4], head: [-6] }], [1, {}]] },
      buff: { hit: .45, dur: 1, keys: [[0, {}], [.45, { root: [0, -36, 0, 1.05, 1.05], wingF: [22, 0, 0, 1.06, 1.06], wingB: [-22, 0, 0, 1.06, 1.06], core: [0, -10, -20, 1.5, 1.5], head: [-10], tail: [8] }], [.72, { root: [0, -28, 0, 1.03, 1.03], wingF: [-10], wingB: [10], core: [0, -6, -10, 1.2, 1.2] }], [1, {}]] }
    },
    parts: [
      { id: 'wingB', pv: [408, 300], par: 'body', draw(g) {
        ribbon(g, ['pd', 'ind', 'pd', 'pl', 'gold'], '536,470 552,524 588,560 582,604', [36, 20, 15, 18, 3], { n: 6, t: .46, lead: 4 });
        const H = wing(g, [402, 316], '560,322 594,360 596,416 574,468 538,498 500,496 466,470', 5, { b0: 6, b1: 12, dt: -.07 }); { const p = H(.5, .47); eyespot(g, p[0], p[1], 25, .8, 0, 'glB'); }
        const F = wing(g, [404, 288], '612,78 634,118 630,176 616,232 596,282 570,316 540,336', 6, { b0: -34, b1: -8, dt: -.06 }); { const p = F(.44, .47); eyespot(g, p[0], p[1], 35, .78, 8, 'glA'); }
      } },
      { id: 'wingF', pv: [350, 302], par: 'body', draw(g) {
        ribbon(g, ['pd', 'ind', 'pd', 'pl', 'gold'], '178,492 164,556 120,596 134,642', [46, 25, 18, 22, 3], { n: 6, t: .5, lead: 4 });
        const H = wing(g, [352, 318], '122,326 80,374 78,436 108,494 160,528 216,524 262,490', 6, { b0: -8, b1: -14 }); { const p = H(.52, .47); eyespot(g, p[0], p[1], 32, 1, 0, 'glB'); }
        const F = wing(g, [350, 288], '62,62 34,108 38,176 60,240 88,294 120,332 156,354', 7, { b0: 44, b1: 10 }); { const p = F(.44, .47); eyespot(g, p[0], p[1], 46, 1, -8, 'glA'); }
      } },
      { id: 'tail', pv: [378, 350], par: 'body', draw(g) {
        for (const [a, l, w, t] of [[150, 34, 15, .4], [80, 32, 15, .46], [122, 44, 19, .56], [100, 40, 17, .6]]) lock(g, 330, 494, a, l, w, 'fur2', t);
        ribbon(g, ['body', 'bodyL', 'body', 'fur2'], '380,336 376,394 360,448 328,500', [60, 74, 58, 26], { n: 9, t: .5, lead: 4.6, vol: .9 }); g.ink('392,352 392,404 374,456', 4, { taper: 'end' });
      } },
      { id: 'body', pv: [378, 310], par: 'root', draw(g) {
        /* 遠側足 */
        ribbon(g, 'fur2', '412,322 446,352 474,342', [12, 9, 6], { n: 3, lead: 3, t: .42 });
        g.s('body', '344,290 372,262 410,268 428,304 418,350 384,370 350,350 336,318', { cut: 'x34', t: .5 });
        /* 近側足：捧著光 */
        ribbon(g, 'fur2', '372,352 392,404 384,430', [17, 11, 5], { n: 3, lead: 3.2, t: .5 }); ribbon(g, 'fur', '392,336 432,372 472,350', [18, 12, 6], { n: 4, lead: 3.4, t: .54 }); g.circle('gold', 432, 370, 6, { n: 8, lead: 2.2, t: .58 }); g.circle('gold', 391, 402, 5.4, { n: 8, lead: 2.2, t: .56 });
        for (const [a, l, w] of [[62, 30, 17], [38, 28, 16], [88, 28, 16]]) lock(g, 390, 330, a, l, w, 'bodyL', .5);
      } },
      { id: 'core', pv: [492, 330], par: 'body', draw(g) {
        for (let i = 0; i < 8; i++) { const a = i * 45 * rad, r = i % 2 ? 40 : 52; g.s('orb', [[492 + Math.cos(a - .12) * 25, 330 + Math.sin(a - .12) * 25, 1], [492 + Math.cos(a) * r, 330 + Math.sin(a) * r, 1], [492 + Math.cos(a + .12) * 25, 330 + Math.sin(a + .12) * 25, 1]], { lead: 1.6, glow: .8, t: .54 }); }
        g.circle('orb', 492, 330, 25, { n: 14, cut: 'r7@492,330', glow: .75, lead: 3.4, t: .54, vol: .3 }); g.circle('pale', 490, 328, 11, { n: 10, glow: .9, lead: 1.4, t: .6 });
        for (const [x, y, r] of [[500, 290, 4.6], [496, 272, 3.8]]) g.circle('orb', x, y, r, { n: 7, lead: 1.4, glow: 1, t: .6 });
      } },
      { id: 'hair', pv: [418, 186], par: 'head', draw(g) {
        feather(g, '444,196 466,146 512,114 572,108', 22, 13, .5); feather(g, '410,192 386,136 402,82 450,42', 26, 15, .58);
      } },
      { id: 'head', pv: [398, 268], par: 'body', draw(g) {
        /* 領毛：三層毛瓣 */
        const ring = (cx, cy, rx, ry, a0, a1, n, len, w, c, t) => { for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / (n - 1); lock(g, cx + Math.cos(a * rad) * rx, cy + Math.sin(a * rad) * ry, a + (90 - a) * .16, len * g.R.range(.9, 1.12), w, c, t - Math.sin(a * rad) * .07 + g.R.range(-.04, .04)); } };
        ring(394, 284, 30, 24, 236, -34, 13, 42, 24, 'fur2', .46); ring(398, 272, 26, 20, 222, -26, 10, 40, 25, 'fur', .54); ring(406, 262, 22, 14, 200, -14, 7, 34, 25, 'fur', .68);
        /* 口器：啜飲光 */
        ribbon(g, 'gold', '462,246 486,252 500,268 494,290', [8, 7, 5, 3], { n: 4, lead: 2.6, t: .56 });
        /* 頭 */
        g.s('body', '374,232 372,200 390,176 422,166 454,176 470,202 468,234 448,254 414,262 386,252', { cut: 'r8@424,214', t: .54 });
        for (const [x, y, a, l] of [[398, 186, -128, 24], [446, 184, -52, 20], [410, 180, -108, 28], [434, 180, -72, 26], [422, 182, -90, 32]]) lock(g, x, y, a, l, 15, 'fur', .62);
        for (const [x, y, a, l, w] of [[420, 238, 128, 26, 15], [466, 234, 60, 18, 12], [430, 240, 104, 28, 16], [456, 240, 78, 24, 14], [443, 240, 90, 27, 16]]) lock(g, x, y, a, l, w, 'fur', .6);
        /* 複眼 */
        g.at(408, 216, { r: 12 }, g => { g.circle('dark', 0, 0, 30, { n: 14, rx: .88, lead: 2 }); g.circle('eyeA', 0, 0, 25, { n: 14, rx: .88, cut: 'd12', inner: 1.5, lead: 2.4, glow: .6, t: .5, vol: .7 }); g.s('dark', '-3,-13 5,0 -3,14 -10,0', { lead: 0, a: .88 }); g.s('pale', '-14,-12 -6,-18 1,-14 -8,-8', { lead: 0, glow: 1, t: .9 }); g.circle('pale', 9, 9, 2.6, { lead: 0, glow: .8, n: 6, t: .8 }); });
        g.at(454, 212, { r: -8 }, g => { g.circle('dark', 0, 0, 22, { n: 12, rx: .66, lead: 2 }); g.circle('eyeA', 0, 0, 18, { n: 12, rx: .62, cut: 'd11', inner: 1.4, lead: 2.2, glow: .6, t: .5 }); g.s('dark', '0,-9 4,0 0,10 -5,0', { lead: 0, a: .88 }); g.s('pale', '-6,-9 -1,-12 1,-8 -4,-5', { lead: 0, glow: 1, t: .9 }); });
        g.ink('376,198 398,182 430,202', 7, { taper: 'start' }); g.ink('472,198 458,188 440,202', 5.4, { taper: 'start' });
      } },
    ]
  });
})(globalThis.G);
