/* 牧師 — 白鹿：寬肩細腰的晨光祭司，鹿角為燭台、日輪懸於其間；武器低垂、聖燈高舉 */
(function (G) {
  'use strict';
  const { flatten, centroid, parse } = G.art.geo, { clamp, lerp } = G;

  /* ---------- 順著形體鋪玻璃 ----------
     rail：把路徑變成以弧長 u(0~1) 取點的導引線
     loft：在數條導引線之間鋪玻璃片（布料皺褶、毛流），fur 讓左右外緣長出毛簇
     ribbon：由中心線＋半寬產生導引線　drape：左右緣內插出皺褶，ends 控制每條下襬長度 */
  const rail = pts => { let L = 0; const a = pts.map((p, i) => { if (i) L += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]); return [p[0], p[1], L]; }); for (const p of a) p[2] /= L || 1; return a; };
  const at = (a, u) => { u = clamp(u, 0, 1); let i = 0; while (i < a.length - 2 && a[i + 1][2] < u) i++; const p = a[i], q = a[i + 1], t = clamp((u - p[2]) / ((q[2] - p[2]) || 1), 0, 1); return [lerp(p[0], q[0], t), lerp(p[1], q[1], t), u]; };
  const span = (a, u0, u1) => [at(a, u0), ...a.filter(p => p[2] > u0 + 1e-4 && p[2] < u1 - 1e-4), at(a, u1)];
  const furry = (a, b, f, R) => { const [n, len, lean = .7, env] = f, o = []; for (let i = 0; i < n; i++) { const u0 = i / n, u1 = (i + 1) / n, A = at(a, u0), B = at(a, u1), m = at(a, lerp(u0, u1, .62)), k = at(b, lerp(u0, u1, .62)); let nx = m[0] - k[0], ny = m[1] - k[1], l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l; const tx = B[0] - A[0], ty = B[1] - A[1], tl = Math.hypot(tx, ty) || 1, h = len * R.range(.75, 1.25) * (env ? env((u0 + u1) / 2) : 1), T = [m[0] + nx * h + tx / tl * h * lean, m[1] + ny * h + ty / tl * h * lean], C = [lerp(A[0], m[0], .55) + nx * h * .62, lerp(A[1], m[1], .55) + ny * h * .62], D = [lerp(T[0], B[0], .55) - nx * h * .1, lerp(T[1], B[1], .55) - ny * h * .1]; o.push([A[0], A[1], u0]); for (const t of [.35, .7]) { const s = 1 - t; o.push([s * s * A[0] + 2 * s * t * C[0] + t * t * T[0], s * s * A[1] + 2 * s * t * C[1] + t * t * T[1], lerp(u0, u1, t * .62)]); } o.push([T[0], T[1], lerp(u0, u1, .62)], [D[0], D[1], lerp(u0, u1, .82)]); } o.push(at(a, 1)); return o; };
  const loft = (g, color, rails, o) => {
    o = o || {}; const R = g.R, K = rails.length, A = rails.map(p => rail(flatten(g.pts(p), false, 5))), E = A.slice(), fur = o.fur || [];
    if (fur[0]) E[0] = furry(A[0], A[1], fur[0], R); if (fur[1]) E[K - 1] = furry(A[K - 1], A[K - 2], fur[1], R);
    const line = [...E[0]]; for (let j = 1; j < K - 1; j++) line.push(at(E[j], 1)); line.push(...E[K - 1].slice().reverse()); for (let j = K - 2; j > 0; j--) line.push(at(E[j], 0));
    const old = g.tf; g.tf = null; const op = g.s(color, line.map(p => [p[0], p[1], 1]), Object.assign({}, o, { cut: '0' })); g.tf = old;
    const cols = (Array.isArray(color) ? color : [color]).map(c => g.col(c)), [x0, y0, x1, y1] = op.bb, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, hw = Math.max(8, (x1 - x0) / 2), hh = Math.max(8, (y1 - y0) / 2), vol = o.vol == null ? .8 : o.vol, jit = o.jit == null ? .1 : o.jit, cells = [];
    for (let j = 0; j < K - 1; j++) {
      const f = j === 0 && fur[0] || j === K - 2 && fur[1], m = f ? f[0] : o.n || 6, off = !f && (j & 1) ? .5 : 0, cuts = [0]; for (let i = 1; i < m + (off ? 1 : 0); i++) cuts.push(clamp((i - off + (f ? 0 : R.range(-.22, .22))) / m, .02, .98)); cuts.push(1);
      for (let i = 0; i < cuts.length - 1; i++) {
        const sl = (o.slant || 0) / m, a0 = cuts[i], a1 = cuts[i + 1], k = u => u <= 0 || u >= 1 ? u : clamp(u - sl * (j < (K - 1) / 2 ? 1 : -1), .01, .99), left = !(fur[1] && j === K - 2), L = left ? [a0, a1] : [k(a0), k(a1)], Q = left ? [k(a0), k(a1)] : [a0, a1];
        const q = [...span(E[j], L[0], L[1]), ...span(E[j + 1], Q[0], Q[1]).reverse()].map(p => [p[0], p[1]]), c = centroid(q), u = (a0 + a1) / 2, v = (j + .5) / (K - 1), nx = (c[0] - cx) / hw, ny = (c[1] - cy) / hh, fd = o.folds ? o.folds[j % o.folds.length] : 0;
        const t = (o.t == null ? .5 : o.t) + (-nx * .22 - ny * .3) * vol + R.range(-jit, jit) + (R.chance(.08) ? .12 : 0) + (.46 - c[1] / g.fig.h) * .2 + fd + (o.sh ? o.sh(u, v) : 0);
        const hex = o.hexFn ? g.col(o.hexFn(u, v, R)) : cols[Math.min(cols.length - 1, Math.floor((o.grad === 'u' ? clamp(u + R.range(-.08, .08), 0, .999) : R.next()) * cols.length))];
        cells.push({ q, c, t: clamp(t, .06, .97), hex, hj: R.range(-.05, .05), nx: clamp(nx * .6 + fd * 3 + R.range(-.4, .4), -1, 1), ny: clamp(ny * .6 + R.range(-.4, .4), -1, 1) });
      }
    }
    op.cells = cells; return op;
  };
  const ribbon = (g, color, spine, W, o) => { o = o || {}; const a = rail(flatten(parse(spine), false, 5)), N = 26, vs = o.vs || [-1, 0, 1], w = u => { const k = u * (W.length - 1), i = Math.min(W.length - 2, Math.floor(k)); return lerp(W[i], W[i + 1], G.smooth(k - i)); }, S = []; for (let i = 0; i <= N; i++) { const u = i / N, p = at(a, u), q = at(a, u + .02), r = at(a, u - .02), dx = q[0] - r[0], dy = q[1] - r[1], l = Math.hypot(dx, dy) || 1; S.push([p[0], p[1], -dy / l, dx / l, w(u)]); } return loft(g, color, vs.map(v => S.map(p => [p[0] + p[2] * p[4] * v, p[1] + p[3] * p[4] * v, 1])), o); };
  const drape = (g, color, left, right, n, ends, o) => { const a = rail(flatten(parse(left), false, 5)), b = rail(flatten(parse(right), false, 5)), rs = []; for (let i = 0; i <= n; i++) { const v = i / n, e = ends ? ends[i % ends.length] : 1, r = []; for (let k = 0; k <= 16; k++) { const u = k / 16 * e, p = at(a, u), q = at(b, u); r.push([lerp(p[0], q[0], v), lerp(p[1], q[1], v), 1]); } rs.push(r); } return loft(g, color, rs, o); };

  const fist = (g, x, y, r, sx, sy, c) => g.at(x, y, { r, sx, sy }, g => {
    g.s(c, '-26,-14 -12,-25 14,-25 25,-10 24,16 10,25 -12,24 -27,12', { t: .4, lead: 3.6 });
    [[24, 0], [28, .03], [27, -.02], [21, -.08]].forEach(([w, t], i) => { const y0 = -24 + i * 12; g.s(c, [[-9, y0 + 1, 0], [w - 7, y0, 0], [w, y0 + 6, 0], [w - 6, y0 + 12, 0], [-9, y0 + 12, 0], [-13, y0 + 6, 0]], { lead: 2.4, t: .58 + t }); });
    g.s(c, '-24,-14 -8,-27 9,-27 16,-19 8,-12 -6,-12 -20,-2', { lead: 2.8, t: .66 });
  });
  /* 日輪：n 道長短相間的光芒＋同心圓 */
  const sun = (g, x, y, r, n, o) => {
    o = o || {}; const wd = o.wide || 1, K = o.k || 1;
    for (let k = 0; k < 2; k++) for (let i = 0; i < n; i++) { const a = (i + (k ? 0 : .5)) / n * Math.PI * 2 - Math.PI / 2, L = r * (k ? 1.78 : 1.42), w = Math.PI / n * (k ? .62 : .7) * wd, q = (R, t) => [x + Math.cos(a + t) * R, y + Math.sin(a + t) * R]; g.s(k ? 'sun' : 'gold', [[...q(r * .9, -w), 1], [...q(r * 1.24, -w * .5), 0], [...q(L, 0), 1], [...q(r * 1.24, w * .5), 0], [...q(r * .9, w), 1]], { lead: (o.lead || 2.4) * K, inner: 1.9 * K, glow: o.glow == null ? .6 : o.glow, t: k ? .62 : .54, vol: .1 }); }
    g.circle('gold', x, y, r, { n: 18, cut: `r${Math.max(8, n)}@${x},${y}`, lead: 3 * K, inner: 1.9 * K, glow: .3, t: .58 }); g.circle('sun', x, y, r * .72, { n: 16, cut: K < .6 ? '0' : `r7@${x},${y}`, lead: 2.6 * K, inner: 1.9 * K, glow: .85, t: .6 }); g.circle('sunc', x, y, r * .38, { n: 12, lead: 2 * K, glow: 1, t: .7 });
  };
  /* 角上的金杯燭火與小鈴 */
  const candle = (g, x, y, s) => g.at(x, y, { s }, g => { g.s('gold', '-9,0! 9,0! 5,8 0,10 -5,8', { lead: 2.4, t: .58 }); g.s('cream', '#-5,-15 5,-15 5,0 -5,0', { lead: 2.2, t: .62, glow: .3 }); g.s('flame', '0,-43! 8,-26 7,-18 0,-14 -7,-18 -8,-26', { lead: 2, glow: 1, t: .58 }); g.s('sunc', '0,-32! 4,-22 0,-16 -4,-22', { lead: 0, glow: 1, t: .75 }); });
  const bell = (g, x, y, l, s) => g.at(x, y, { s }, g => { g.ink(`0,0 0,${l}`, 2.2, { c: 'gold', taper: 'none', a: 1 }); g.circle('gold2', 0, l + 19, 3.6, { lead: 1.8, n: 6 }); g.s('gold', [[-10, l + 17, 1], [-7, l + 6, 0], [0, l, 0], [7, l + 6, 0], [10, l + 17, 1]], { lead: 2.4, cut: 'v2', glow: .2, t: .6 }); });
  const tine = (g, sp, W, o) => ribbon(g, ['antler', 'antler', 'antler2'], sp, W, Object.assign({ vs: [-1, 1], n: 3, vol: .6, t: .58, lead: 3.4, slant: .3 }, o));
  const lock2 = (g, sp, W) => ribbon(g, ['cream', 'fur'], sp, W, { vs: [-1, 1], n: 3, t: .62, vol: .5, lead: 2.8, slant: .4 });
  /* 日光披領：扇形金片＋外緣光芒 */
  const collar = (g, cx, cy, r0, r1, a0, a1, n) => { const q = (r, a) => [cx + Math.cos(a) * r, cy + Math.sin(a) * r * .86], A = i => (a0 + (a1 - a0) * i / n) * Math.PI / 180; for (let i = 0; i < n; i++) { const a = A(i), b = A(i + 1), m = (a + b) / 2; g.s('sun', [[...q(r1 - 4, a), 1], [...q(r1 + 17, m), 1], [...q(r1 - 4, b), 1]], { lead: 2.6, t: .54, glow: .2 }); } for (let i = 0; i < n; i++) { const a = A(i), b = A(i + 1), m = (a + b) / 2; g.s('gold', [[...q(r0, a), 1], [...q(r1, a), 1], [...q(r1 + 2, m), 0], [...q(r1, b), 1], [...q(r0, b), 1]], { lead: 3, t: .56 + (i & 1 ? .05 : 0) }); } for (let i = 0; i <= n; i++) { const p = q(r1 - 10, A(i) + (a1 - a0) / n * Math.PI / 360 * (i < n ? 1 : -1)); if (i < n) g.circle('blue', p[0], p[1], 5, { lead: 1.8, n: 8, glow: .5 }); } };

  G.figure('cleric', {
    w: 720, h: 900, gy: 872, top: 90, rig: 'biped', crop: [302, 266, 180, 180],
    pal: { fur: '#fff8ee', fur2: '#efdccb', fur3: '#cfae98', cream: '#fff3da', robe: '#f0dca8', robe2: '#d8b978', gold: '#edb53a', gold2: '#b0741f', blue: '#62c1f6', blue2: '#3492d6', cape: '#2873bb', cape2: '#1a4f8c', antler: '#efd096', antler2: '#c9964f', sun: '#ffd24a', sunc: '#fff7cf', flame: '#ffa632', glass: '#ffe58a', nose: '#4a2f3a', eye: '#4fc3ff', pink: '#eeb09c', hoof: '#6e4c3a', ink: '#0a0910' },
    idle: { body: { r: .8, sp: 1.4, sy: .008 }, head: { r: 1.2, sp: 1.4, ph: .7 }, armF: { r: 1.5, sp: 1.4, ph: .4 }, armB: { r: 1.8, sp: 1.4, ph: 1.1 }, lantern: { r: 5, sp: 1.7, ph: 2.2 }, sun: { dy: 5, sp: 1.3, r: 7 }, mace: { r: 1.4, sp: 1.4, ph: 1.8 }, cape: { r: 2.2, sp: 1, ph: .5 }, stole: { r: 1.8, sp: 1.3, ph: 1.8 }, vial: { r: 6, sp: 1.8, ph: .8 } },
    acts: {
      /* 由下而上掄過頭頂、向前砸落，一圈收回 */
      attack: { hit: .44, dur: .82, keys: [[0, {}], [.3, { root: [-16, 2, -4], body: [-8], head: [6], armF: [116, 6, -8], mace: [-30], armB: [10, -4, 2], lantern: [-6], cape: [8], stole: [6], sun: [0, 0, 0, .85, .85], legB: [-6] }], [.44, { root: [48, 4, 5], body: [12], head: [-6], armF: [240, 20, 4], mace: [0], armB: [58, -8, 4], lantern: [-104], cape: [-18], stole: [-14], vial: [-16], sun: [0, 0, 0, 1.3, 1.3], legF: [14], legB: [-12] }], [.62, { root: [50, 4, 5], body: [13], head: [-6], armF: [256, 18, 6], mace: [8], armB: [56, -8, 4], lantern: [-60], cape: [-10], stole: [-6], vial: [4], sun: [0, 0, 0, 1.1, 1.1], legF: [14], legB: [-12] }], [1, { armF: [360] }]] },
      heavy: { hit: .56, dur: 1.05, keys: [[0, {}], [.36, { root: [-20, 6, -6, .98, .97], body: [-13], head: [8], armF: [140, 6, -12], mace: [-34], armB: [-34, 0, -6], lantern: [44], cape: [10], stole: [8], sun: [-30, 0, 0, 1.25, 1.25] }], [.46, { root: [10, -42, -1, 1, 1.05], body: [-6], head: [4], armF: [166, 6, -14], mace: [-30], armB: [-24, 0, -6], lantern: [22], cape: [-4, 0, 0, 1.08, 1], sun: [-10, 0, 0, 1.4, 1.4] }], [.56, { root: [58, 8, 8, 1.04, .95], body: [18], head: [-10], armF: [246, 22, 8], mace: [10], armB: [62, -8, 4], lantern: [-120], cape: [-24], stole: [-20], vial: [-24], sun: [30, 0, 0, 1.7, 1.7], legF: [16], legB: [-16] }], [.76, { root: [58, 8, 7, 1.02, .97], body: [17], head: [-9], armF: [252, 20, 8], mace: [12], armB: [60, -8, 4], lantern: [-70], cape: [-12], stole: [-8], sun: [60, 0, 0, 1.25, 1.25], legF: [16], legB: [-16] }], [1, { armF: [360], sun: [120] }]] },
      stab: { hit: .4, dur: .78, keys: [[0, {}], [.28, { root: [-24, 4, -4], body: [-9], head: [5], armF: [30, -6, 0], mace: [12], armB: [10], lantern: [-4], cape: [8], stole: [6] }], [.4, { root: [62, 4, 7], body: [13], head: [-8], armF: [-116, 34, -2], mace: [-38], armB: [60, -8, 4], lantern: [-110], cape: [-20], stole: [-16], vial: [-18], sun: [0, 0, 0, 1.25, 1.25], legF: [17], legB: [-15] }], [.58, { root: [62, 4, 7], body: [13], head: [-8], armF: [-114, 32, -2], mace: [-38], armB: [58, -8, 4], lantern: [-62], cape: [-12], stole: [-8], vial: [2], legF: [17], legB: [-15] }], [1, {}]] },
      /* 高舉聖燈，日輪大放光明 */
      cast: { hit: .5, dur: 1.1, keys: [[0, {}], [.34, { root: [-4, 8, -2, 1, .98], body: [3], head: [9], armF: [-10, 2, 4], mace: [6], armB: [30, -4, 6], lantern: [-34, 0, 0, .9, .9], sun: [-30, 0, 6, .7, .7], cape: [8], stole: [4] }], [.5, { root: [8, -12, 1, 1, 1.03], body: [-4], head: [-9], armF: [22, 0, -4], mace: [-10], armB: [-34, 10, -16], lantern: [22, 0, 0, 1.25, 1.25], sun: [60, 0, -8, 1.6, 1.6], cape: [-12, 0, 0, 1.13, 1], stole: [-10], vial: [-16] }], [.76, { root: [8, -10, 1, 1, 1.03], body: [-4], head: [-9], armF: [20, 0, -4], mace: [-8], armB: [-32, 10, -16], lantern: [38, 0, 0, 1.15, 1.15], sun: [90, 0, -8, 1.4, 1.4], cape: [-4, 0, 0, 1.1, 1], stole: [-2], vial: [6] }], [1, { sun: [120] }]] },
      buff: { hit: .45, dur: 1.05, keys: [[0, {}], [.2, { root: [0, 8, 0, 1.01, .98], body: [3], head: [6], armF: [-6], armB: [16], lantern: [-16], sun: [-15, 0, 4, .85, .85] }], [.45, { root: [0, -14, 0, 1, 1.03], body: [-3], head: [-9], armF: [128, 4, -10], mace: [2], armB: [-40, 10, -16], lantern: [30, 0, 0, 1.2, 1.2], sun: [60, 0, -10, 1.7, 1.7], cape: [-2, 0, 0, 1.16, 1], stole: [-6], vial: [-12] }], [.74, { root: [0, -11, 0, 1, 1.02], body: [-3], head: [-8], armF: [122, 4, -10], mace: [2], armB: [-37, 10, -16], lantern: [42, 0, 0, 1.12, 1.12], sun: [90, 0, -10, 1.45, 1.45], cape: [2, 0, 0, 1.12, 1], stole: [2], vial: [6] }], [1, { sun: [120] }]] },
      block: { hit: .3, dur: .6, keys: [[0, {}], [.3, { root: [-8, 4, -2, 1, .98], body: [-3], head: [4], armF: [-62, 14, -2], mace: [-138], armB: [16, -10, 0], lantern: [-10], sun: [0, 0, 0, 1.25, 1.25], cape: [5] }], [.7, { root: [-8, 4, -2, 1, .98], body: [-3], head: [4], armF: [-62, 14, -2], mace: [-138], armB: [16, -10, 0], lantern: [-18], sun: [30, 0, 0, 1.25, 1.25], cape: [3] }], [1, { sun: [30] }]] },
      kick: { hit: .42, dur: .8, keys: [[0, {}], [.28, { root: [-14, -4, -6], body: [-8], head: [6], legB: [-34, 0, -8], armF: [26], mace: [14], armB: [8], lantern: [8], cape: [8], stole: [8] }], [.42, { root: [50, -18, -10], body: [-8], head: [8], legB: [-72, 8, -16], legF: [10], armF: [44], mace: [24], armB: [20, -6, 0], lantern: [-40], cape: [-18], stole: [-34], vial: [-20], sun: [0, 0, 0, 1.25, 1.25] }], [.58, { root: [50, -12, -9], body: [-7], head: [7], legB: [-68, 8, -14], legF: [10], armF: [40], mace: [20], armB: [18, -6, 0], lantern: [-4], cape: [-10], stole: [-28], vial: [4] }], [1, {}]] },
      win: { hit: .4, dur: 1.5, keys: [[0, {}], [.35, { root: [0, -3, 0, 1, 1.01], body: [-2], head: [-7], armF: [10], armB: [-26, 0, -6], lantern: [34, 0, 0, 1.08, 1.08], sun: [40, 0, -4, 1.25, 1.25], stole: [-4] }], [.75, { root: [0, -3, 0, 1, 1.01], body: [-2], head: [-7], armF: [10], armB: [-26, 0, -6], lantern: [18, 0, 0, 1.08, 1.08], sun: [90, 0, -4, 1.25, 1.25], stole: [3] }], [1, { sun: [120] }]] }
    },
    parts: [
      { id: 'cape', pv: [366, 486], par: 'body', draw(g) {
        drape(g, ['cape2', 'cape', 'cape'], '296,484! 250,590 196,708 132,800 80,860!', '436,484! 462,600 486,730 502,848!', 10, [1, .92, 1, .91, .99, .92, 1, .93, 1, .92, 1], { n: 8, folds: [.08, -.1, .1, -.08], vol: .45, t: .5, hexFn: (u, v, R) => u > .91 ? 'gold' : R.pick(['cape2', 'cape', 'cape']) });
      } },
      { id: 'armB', pv: [446, 504], par: 'body', draw(g) {
        g.s('fur', '418,520! 446,540 486,558 516,590 520,612 494,614 462,592 432,560', { cut: 'a50:4', t: .45, lead: 3.4, hexFn: (x, y, R) => R.chance(.4) ? 'fur2' : 'fur' }); g.ink('440,556 468,584 498,598', 3, { a: .7 });
        g.s('fur2', '504,524! 528,558 538,592 532,610 512,600 490,570! 492,546', { cut: 'a150:3', t: .46, lead: 3.4 }); g.s('fur', '412,512 420,486 450,473 482,482 504,510 510,538 506,572! 492,556! 480,570! 470,550! 454,558! 448,538! 430,542!', { cut: 'x34', t: .53, lead: 3.6, hexFn: (x, y, R) => y > 536 || R.chance(.2) ? 'fur2' : 'fur' }); g.ink('484,500 499,524 500,546', 3, { a: .7 });
        ribbon(g, 'gold', '458,588 490,566 514,534', [8, 8, 8], { vs: [-1, 1], n: 4, t: .52, lead: 3 });
        loft(g, 'gold', ['498,602! 526,560 548,522!', '518,616 546,576 566,534', '540,622! 566,588 588,546!'], { n: 4, t: .54, folds: [.08, -.04] }); g.gem('blue', 543, 574, 10);
        fist(g, 588, 508, -60, .98, .98, 'fur2');
      } },
      { id: 'lantern', pv: [594, 518], par: 'armB', draw(g) {
        g.ink('594,516 594,552', 3.6, { c: 'gold', taper: 'none', a: 1 }); g.circle('gold', 594, 531, 5, { lead: 2, n: 8 }); g.circle('gold', 594, 545, 5, { lead: 2, n: 8 });
        g.s('glass', '#568,592 620,592 630,628 616,664 572,664 558,628', { cut: 'v3', glow: .7, t: .56, lead: 4 }); g.s('flame', '594,600! 607,622 604,644 594,650 584,644 581,622', { glow: 1, lead: 2, t: .58 }); g.s('sunc', '594,618! 600,634 594,646 588,634', { glow: 1, lead: 0, t: .75 });
        for (const x of [-1, 1]) g.ink(`${594 + x * 26},592 ${594 + x * 36},628 ${594 + x * 22},664`, 5, { c: 'gold', taper: 'none', a: 1 });
        g.s('gold', '562,592! 570,572 594,552 618,572 626,592!', { cut: 'r5@594,556', t: .58 }); g.s('gold', '#554,588 634,588 628,599 560,599', { cut: 'v6', lead: 3 }); g.s('gold', '#564,660 624,660 612,676 576,676', { cut: 'v4', lead: 3.4 }); g.gem('blue', 594, 688, 12);
      } },
      { id: 'legB', pv: [398, 646], par: 'root', draw(g) {
        g.s('hoof', '428,848! 470,846! 482,856 500,872! 420,872!', { cut: 'v2', t: .52 }); g.ink('462,850 472,871', 2.8);
        g.s('fur', '424,800 466,800 476,852! 460,842! 450,854! 440,842! 424,852!', { cut: 'v3', t: .5 });
        g.s('fur', '392,650! 428,650! 462,712 466,760 424,766 404,720', { cut: 'x44', t: .46 }); loft(g, 'gold', ['418,750! 418,790 426,828!', '444,740 446,790 448,838!', '470,746! 476,786 468,826!'], { n: 3, t: .5, folds: [.07, -.05] }); g.circle('gold', 444, 750, 17, { cut: 'r6@444,750', n: 12, t: .54 }); g.gem('blue', 444, 750, 9);
        loft(g, ['robe', 'robe2'], ['362,640! 372,700 384,750!', '382,642 400,704 420,778', '402,642 430,704 458,798', '420,640! 454,700 492,806!'], { n: 6, t: .5, folds: [.06, -.06, .05], hexFn: (u, v, R) => u > .88 ? 'gold' : R.pick(['robe', 'robe', 'robe2']) });
      } },
      { id: 'legF', pv: [330, 646], par: 'root', draw(g) {
        g.s('hoof', '262,848! 306,846! 318,856 336,872! 254,872!', { cut: 'v2', t: .58 }); g.ink('298,850 308,871', 2.8);
        g.s('fur', '262,800 306,800 314,852! 298,842! 288,854! 276,842! 258,852!', { cut: 'v3', t: .58 });
        g.s('fur', '304,650! 350,650! 336,716 316,764 268,764 280,710', { cut: 'x44', t: .54 }); loft(g, 'gold', ['258,748! 252,788 264,828!', '284,740 282,790 286,838!', '312,748! 316,788 306,826!'], { n: 3, t: .58, folds: [.07, -.05] }); g.circle('gold', 286, 750, 18, { cut: 'r6@286,750', n: 12, t: .6 }); g.gem('blue', 286, 750, 10);
        loft(g, ['robe', 'robe2'], ['302,640! 276,700 234,806!', '322,642 302,706 270,798', '342,642 332,704 310,778', '366,640! 360,700 348,750!'], { n: 6, t: .57, folds: [.07, -.05, .05], hexFn: (u, v, R) => u > .88 ? 'gold' : R.pick(['robe', 'robe', 'robe2']) });
      } },
      { id: 'body', pv: [366, 646], par: 'root', draw(g) {
        g.s('robe', '286,486! 322,464 408,464 446,486! 442,536 414,592 408,640! 322,640! 316,592 290,538', { cut: 'x50', t: .55 });
        g.ink('306,552 330,566 352,560', 3.4, { a: .6 }); g.ink('384,560 406,564 428,548', 3.4, { a: .6 }); g.ink('328,590 334,612 332,630', 2.8, { a: .55 }); g.ink('402,590 398,612 400,630', 2.8, { a: .55 });
        g.s('gold', '#357,500 377,500 377,636 357,636', { cut: 'h7', t: .56, lead: 3 });
        loft(g, ['blue', 'blue', 'blue2'], ['296,474! 312,548 334,632!', '334,466! 344,540 360,632!'], { n: 6, t: .58 }); loft(g, ['blue', 'blue', 'blue2'], ['400,466! 392,540 374,632!', '438,474! 422,548 400,632!'], { n: 6, t: .5 });
        sun(g, 330, 570, 11, 8, { k: .5, glow: .4 }); sun(g, 404, 566, 10, 8, { k: .5, glow: .4 });
        collar(g, 366, 440, 40, 92, 14, 74, 5);
        g.s('gold', '#314,626 414,626 418,652 310,652', { cut: 'v8', t: .54 });
      } },
      { id: 'stole', pv: [366, 642], par: 'body', draw(g) {
        loft(g, ['blue', 'blue', 'blue2'], ['372,640! 386,704 400,780!', '400,640! 418,702 436,772!'], { n: 6, t: .5, hexFn: (u, v, R) => u > .9 ? 'gold' : R.pick(['blue', 'blue', 'blue2']) }); for (let i = 0; i < 4; i++) { const x = 402 + i * 9.5, y = 780 - i * 2.4; g.s('sun', `#${x},${y} ${x + 9},${y - 2.4} ${x + 7},${y + 17}`, { lead: 2, t: .56 }); }
        loft(g, ['blue', 'blue', 'blue2'], ['332,640! 318,706 298,784!', '362,640! 356,710 338,794!'], { n: 6, t: .58, hexFn: (u, v, R) => u > .9 ? 'gold' : R.pick(['blue', 'blue', 'blue2']) }); for (let i = 0; i < 4; i++) { const x = 298 + i * 10, y = 785 + i * 2.6; g.s('sun', `#${x},${y} ${x + 9.5},${y + 2.6} ${x + 3},${y + 20}`, { lead: 2, t: .6 }); }
        sun(g, 336, 722, 15, 8, { k: .58, glow: .45 }); sun(g, 408, 720, 13, 8, { k: .55, glow: .45 });
        sun(g, 366, 639, 18, 8, { k: .75, glow: .4 });
      } },
      { id: 'vial', pv: [312, 650], par: 'body', draw(g) {
        g.ink('312,648 308,676', 2.8, { c: 'gold', taper: 'none', a: 1 }); g.s('gold', '#301,672 315,672 314,682 302,682', { lead: 2.4 }); g.s('blue', '303,682! 313,682! 322,700 314,716 302,716 294,700', { lead: 3, glow: .85, cut: 'h2', t: .6 }); g.ink('301,694 299,702 302,709', 2.2, { c: '#ffffff', a: .8, glow: .6 });
      } },
      { id: 'sun', pv: [375, 166], par: 'head', draw(g) { sun(g, 375, 166, 33, 12); } },
      { id: 'head', pv: [186, 430], par: 'body', tf: { s: .445, ox: 200, oy: 360, dx: 176, dy: 58 }, draw(g) {
        /* 鹿角：遠側在後 */
        const BW = [24, 21, 18, 15, 12, 9, 1];
        bell(g, 424, -34, 22, 2.1); bell(g, 344, 18, 12, 1.8);
        tine(g, '270,82 304,24 306,-38', [13, 11, 1]); tine(g, '366,6 382,-60 366,-122', [13, 11, 8]); tine(g, '452,-64 446,-140 422,-204', [12, 10, 7]); tine(g, '464,-72 532,-106 582,-176', [13, 10, 1]); tine(g, '510,-180 566,-230 578,-308', [11, 9, 1]); tine(g, '516,-236 482,-288 432,-318', [11, 9, 1]);
        tine(g, '244,116 288,58 368,4 456,-66 512,-170 516,-272 476,-366', BW, { n: 12, vs: [-1, .1, 1], t: .52 }); candle(g, 366, -122, 2.1); candle(g, 422, -204, 2.1);
        bell(g, -8, -34, 24, 2.3); bell(g, 74, 20, 12, 2);
        tine(g, '152,84 120,28 116,-34', [14, 11, 1]); tine(g, '54,8 40,-60 56,-122', [14, 12, 8]); tine(g, '-50,-66 -40,-144 -14,-206', [13, 11, 7]); tine(g, '-62,-76 -132,-112 -184,-184', [14, 11, 1]); tine(g, '-116,-186 -172,-236 -186,-316', [12, 9, 1]); tine(g, '-128,-240 -92,-292 -42,-324', [12, 9, 1]);
        tine(g, '178,120 138,62 52,6 -52,-70 -116,-178 -128,-280 -92,-378', BW.map(v => v * 1.08), { n: 12, vs: [-1, .1, 1], t: .6 }); candle(g, 56, -122, 2.3); candle(g, -14, -206, 2.3);
        /* 頸鬃 */
        loft(g, ['fur', 'fur', 'fur2'], ['130,236! 90,330 62,420 86,516!', '170,300 146,420 146,566', '214,310 212,440 204,622!', '260,320 264,430 254,566', '298,300! 312,380 324,440 298,516!'], { n: 6, fur: [[6, 12, .9], [6, 11, .9]], t: .52, vol: .6, slant: 1.1, folds: G.art.clear ? [.02, -.01, -.02, 0] : [.03, -.04, -.04, .03], jit: G.art.clear ? .03 : .1 });
        /* 耳 */
        g.s('fur', '286,140! 318,102 362,84 404,84! 388,128 348,160 300,170!', { cut: 'x26', t: .5 }); g.s('pink', '304,138! 330,112 360,100 386,99! 370,124 338,148 308,156!', { lead: 2.4, t: .46 });
        g.s('fur', '134,150! 84,114 20,114 -36,152! 8,192 70,210 130,200!', { cut: 'x28', t: .57 }); g.s('pink', '116,160! 80,136 30,137 -8,153! 26,176 74,188 114,184!', { lead: 2.6, t: .5 }); g.s('fur', '124,196! 88,150! 98,178! 66,146! 78,182! 52,162! 66,192! 96,202', { lead: 1.8, t: .56 }); ribbon(g, 'gold', '2,122 -4,152 14,190', [7, 7, 7], { vs: [-1, 1], n: 2, lead: 2.4 });
        /* 臉 */
        g.s('fur', '120,196 132,148 166,116 208,102 256,108 290,138 306,168 311,200 332,230 362,258 382,284 375,312 354,332 344,350 312,361 272,351 232,336 188,325 148,298 126,250', { cut: 'x38', t: .58 });
        g.s('fur', '146,238! 196,234 240,254! 254,298! 240,334 190,322 152,296 132,260', { cut: 'a52:3', t: .66, lead: 2.4 });
        g.s('fur', '240,254! 290,266 340,290 368,298 356,324 318,337 280,331 254,308!', { cut: 'a100:2', t: .62, lead: 2.6 });
        g.s('fur2', '256,314! 282,333 318,339 353,329! 343,350 312,361 272,351 242,338!', { t: .5, lead: 2.6 });
        g.s('cream', '206,112! 242,109! 266,170 300,216 358,262 340,288 296,258 254,216 224,168', { cut: 'h4', t: .7, lead: 2.6 });
        g.s('nose', '342,268! 368,262 387,278 383,302 364,318! 346,304', { lead: 3, t: .6 }); g.s('#c7a3ae', '356,270 370,267 377,273 362,279', { lead: 0, t: .7 });
        g.ink('364,314 353,331 318,341 281,334 256,312 252,302', 5, { taper: 'end', a: 1 });
        /* 眼：慈悲而堅定 */
        g.eye(212, 204, 33, 20, 'eye', { r: 6, px: .1, lead: 2.2 }); g.eye(294, 189, 15, 14, 'eye', { r: -4, px: .04, lead: 2 });
        g.s('ink', '160,212! 180,184 214,173 246,187 264,222! 248,207 234,193 212,184 190,190', { lead: 0 }); g.s('ink', '268,200! 282,174 306,166! 315,184 303,177 286,184', { lead: 0 });
        g.ink('172,200 153,196', 3.4, { taper: 'end', a: 1 }); g.ink('186,220 212,229 242,220', 3, { a: .85 });
        g.s('gold', '152,184! 180,152 220,141 252,151! 220,155 184,167', { lead: 2.2, glow: .35, t: .58 }); g.s('gold', '275,160! 290,143 311,146! 293,153', { lead: 2, glow: .35, t: .54 });
        /* 金色鹿斑與額飾 */
        for (const [x, y, r] of [[170, 258, 4.5], [190, 266, 6], [210, 262, 4], [188, 286, 5], [208, 284, 4], [206, 304, 3.4]]) g.circle('sun', x, y, r, { lead: 1.2, glow: .8, n: 8, t: .62 });
        lock2(g, '220,94 182,82 148,104 130,148', [7, 14, 13, 0]); lock2(g, '232,92 258,90 280,112 290,148', [6, 12, 11, 0]);
        g.gem('gold', 230, 116, 34, { cut: 'r8@230,116', glow: .25, lead: 2.6 }); g.gem('blue', 230, 116, 18, { lead: 1.8, glow: 1 });
      } },
      { id: 'mace', pv: [182, 694], par: 'armF', draw(g) { g.at(182, 694, { r: 230 }, g => {
        ribbon(g, ['robe', 'cream'], '0,58 0,0 0,-112', [7, 7, 7], { vs: [-1, 1], n: 9, t: .56 }); for (const y of [-58, -40, 34, 48]) g.s('gold', `#-9,${y} 9,${y} 9,${y + 8} -9,${y + 8}`, { lead: 2.4 }); g.circle('gold', 0, 64, 11, { n: 10, lead: 3 }); g.gem('blue', 0, 64, 8, { lead: 1.8 });
        sun(g, 0, -148, 31, 8, { lead: 3, wide: 1.25, glow: .25 }); g.s('gold', '-14,-104! 14,-104! 9,-88 -9,-88', { lead: 3, t: .5 });
      }); } },
      { id: 'armF', pv: [286, 504], par: 'body', draw(g) {
        g.s('fur2', '228,540! 256,560 252,596 232,618 212,602 208,580 214,556', { cut: 'a28:3', t: .56, lead: 3.4 });
        g.s('fur', '314,512! 318,548 300,586 270,618 238,616 236,590! 250,560 278,532', { cut: 'a130:3+x40', t: .55, lead: 3.4, hexFn: (x, y, R) => R.chance(.35) ? 'fur2' : 'fur' }); g.ink('306,548 292,578 268,602', 3.2, { a: .75 });
        g.s('fur', '212,566! 194,582! 210,586! 196,604! 216,602! 206,618! 234,614! 236,590', { cut: 'v2', t: .6, lead: 2.6 });
        g.s('fur', '256,486 288,474 322,488 330,516! 312,516! 308,538! 290,532! 284,554! 268,545! 258,570! 246,556! 236,574! 226,546 232,510', { cut: 'x34', t: .62, lead: 3.6, hexFn: (x, y, R) => y > 532 || R.chance(.2) ? 'fur2' : 'fur' }); g.ink('248,506 239,530 241,548', 3, { a: .7 });
        for (const [x, y, r] of [[262, 520, 3], [274, 504, 3.6], [284, 518, 3], [260, 540, 2.6]]) g.circle('sun', x, y, r, { lead: 1.4, glow: .6, n: 7 });
        ribbon(g, 'gold', '216,566 250,586 292,588', [8, 8, 8], { vs: [-1, 1], n: 5, t: .58, lead: 3 }); g.gem('blue', 252, 585, 9);
        loft(g, 'gold', ['210,592! 190,630 170,664!', '236,606 214,642 192,678', '258,616! 238,654 212,690!'], { n: 4, t: .6, folds: [.08, -.05] });
        fist(g, 182, 694, 230, -1, 1, 'fur2');
      } },
      { id: 'collar', pv: [366, 480], par: 'body', draw(g) { collar(g, 366, 440, 40, 98, 104, 172, 6); } },
    ]
  });
})(globalThis.G);
