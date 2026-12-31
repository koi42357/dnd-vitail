/* 法師 — 銀狼：高挑修長的星象學者，飄逸銀鬃、星圖長袍、月相光環與弦月長杖 */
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
  /* 四芒星與星座連線 */
  const star = (g, x, y, r, c, o) => { const p = []; for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 - Math.PI / 2, k = i & 1 ? r * .3 : i % 4 ? r * .72 : r; p.push([x + Math.cos(a) * k, y + Math.sin(a) * k, 1]); } return g.s(c || 'star', p, Object.assign({ lead: 0, glow: 1, vol: .1, jit: 0, t: .7 }, o)); };
  const constel = (g, pts, links) => { for (const [a, b] of links) g.ink(`${pts[a][0]},${pts[a][1]} ${pts[b][0]},${pts[b][1]}`, 1.7, { c: 'line', taper: 'none', a: .9, glow: .6 }); for (const [x, y, r] of pts) star(g, x, y, r); };
  /* 月相：k 的絕對值為盈滿比例、正負為受光方向 */
  const moon = (g, x, y, r, k, o) => { g.circle('night', x, y, r, { n: 16, lead: 2.8, t: .42 }); const N = 10, p = [], s = Math.sign(k || 1), m = 1 - 2 * Math.abs(k), q = r * .86; for (let i = 0; i <= N; i++) { const a = -Math.PI / 2 + Math.PI * i / N; p.push([x + Math.cos(a) * q * s, y + Math.sin(a) * q, 1]); } for (let i = N; i >= 0; i--) { const a = -Math.PI / 2 + Math.PI * i / N; p.push([x + Math.cos(a) * q * m * s, y + Math.sin(a) * q, 1]); } g.s('moon', p, Object.assign({ lead: 0, glow: .75, t: .6, vol: .3 }, o)); };
  /* 橢圓環的一段（行星環、星象儀） */
  const ringArc = (g, c, x, y, rx, ry, w, tilt, a0, a1, o) => { const N = 14, T = tilt * Math.PI / 180, q = (a, k) => { const X = Math.cos(a) * (rx + w * k), Y = Math.sin(a) * (ry + w * k * ry / rx); return [x + X * Math.cos(T) - Y * Math.sin(T), y + X * Math.sin(T) + Y * Math.cos(T), 1]; }, p = []; for (let i = 0; i <= N; i++) p.push(q((a0 + (a1 - a0) * i / N) * Math.PI / 180, .5)); for (let i = N; i >= 0; i--) p.push(q((a0 + (a1 - a0) * i / N) * Math.PI / 180, -.5)); return g.s(c, p, Object.assign({ lead: 2, vol: .3 }, o)); };
  const LOCK = ['hair', 'hair', 'hair2'], lock = (g, sp, W, t, o) => ribbon(g, LOCK, sp, W, Object.assign({ n: 5, slant: .5, t, vol: .5, lead: 3.4 }, o));

  G.figure('wizard', {
    w: 700, h: 790, gy: 762, top: 164, rig: 'biped', crop: [292, 156, 178, 178],
    pal: { fur: '#a9b8d6', fur2: '#7484ad', white: '#f4f7ff', silver: '#d6e0f2', hair: '#eef3ff', hair2: '#b4c4e8', robe: '#2f36a0', robe2: '#1f2370', violet: '#6a45bd', violet2: '#452b86', lining: '#b06ae6', trim: '#d3def3', gold: '#eec566', night: '#161a44', moon: '#fff3cf', star: '#ffeeb0', line: '#8fb8ff', planet: '#6fd6ff', planet2: '#3a86e6', page: '#fff6dc', wood: '#8a78b4', eye: '#ffcf4d', gem: '#86ecff', face: '#8596c2', face2: '#b4c2e0', ink: '#0a0910', nose: '#2f2b48', inner: '#6d5a92', paw: '#93a3c8' },
    idle: { body: { r: .7, sp: 1.3, sy: .007 }, head: { r: 1.2, sp: 1.3, ph: .7 }, armF: { r: 1.2, sp: 1.3, ph: .4 }, armB: { r: 2, sp: 1.3, ph: 1.1 }, halo: { r: 6, sp: .5 }, hair: { r: 3, sp: 1.2, ph: 1 }, lockF: { r: 2.4, sp: 1.3, ph: 1.6 }, cape: { r: 2.4, sp: 1, ph: .5 }, tail: { r: 5, sp: 1.2, ph: 1.4 }, sleeveF: { r: 3, sp: 1.4, ph: 2 }, book: { dy: 3.5, sp: 1.5, ph: .3, r: 1 }, glyph: { dy: 6, sp: 1.8, ph: 1.4, r: 3 }, orb: { dy: 3, sp: 1.7, r: 8 }, astro: { r: 6, sp: 1.7, ph: .8 }, tabard: { r: 1.2, sp: 1.2, ph: 2 } },
    acts: {
      /* 杖尖前刺放出星光 */
      attack: { hit: .44, dur: .82, keys: [[0, {}], [.3, { root: [-14, 0, -3], body: [-6], head: [4], armF: [24, -4, 0], staff: [-26], sleeveF: [-16], armB: [10], orb: [0, 0, 0, .8, .8], cape: [6], hair: [6], lockF: [4] }], [.44, { root: [40, 0, 4], body: [9], head: [-7], armF: [-76, 22, -4], staff: [138], sleeveF: [66], armB: [-34, -6, -4], book: [18], orb: [-40, 0, 0, 1.45, 1.45], cape: [-14], hair: [-12], lockF: [-12], tail: [12], astro: [-20], halo: [30], legF: [7], legB: [-5] }], [.62, { root: [42, 0, 4], body: [9], head: [-7], armF: [-78, 22, -4], staff: [138], sleeveF: [70], armB: [-32, -6, -4], book: [16], orb: [-30, 0, 0, 1.2, 1.2], cape: [-8], hair: [-6], lockF: [-6], tail: [6], halo: [36], legF: [7], legB: [-5] }], [1, {}]] },
      stab: { hit: .42, dur: .8, keys: [[0, {}], [.28, { root: [-20, 2, -4], body: [-7], head: [5], armF: [26, -6, 0], staff: [-30], sleeveF: [-16], armB: [12], cape: [8], hair: [7] }], [.42, { root: [64, 2, 6], body: [11], head: [-9], armF: [-74, 26, -2], staff: [140], sleeveF: [62], armB: [-36, -6, -4], book: [18], orb: [-40, 0, 0, 1.4, 1.4], cape: [-20], hair: [-16], lockF: [-14], tail: [16], halo: [24], legF: [10], legB: [-8] }], [.6, { root: [64, 2, 6], body: [11], head: [-9], armF: [-74, 24, -2], staff: [140], sleeveF: [66], armB: [-34, -6, -4], book: [16], cape: [-10], hair: [-8], lockF: [-6], tail: [8], halo: [30], legF: [10], legB: [-8] }], [1, {}]] },
      /* 舉杖引星，書頁迸光 */
      cast: { hit: .5, dur: 1.1, keys: [[0, {}], [.34, { root: [-4, 8, -2, 1, .98], body: [3], head: [8], armF: [-14, 4, 6], staff: [16], sleeveF: [10], armB: [14, -6, 6], book: [-8], orb: [60, 0, 0, .7, .7], halo: [-30, 0, 0, .9, .9], hair: [6], cape: [8] }], [.5, { root: [8, -12, 1, 1, 1.03], body: [-4], head: [-8], armF: [46, 0, -10], staff: [-36], sleeveF: [-30], armB: [-20, 4, -8], book: [12, 0, -14], glyph: [0, 0, -16, 1.35, 1.35], orb: [-60, 0, 0, 1.7, 1.7], halo: [60, 0, -4, 1.18, 1.18], hair: [-16], lockF: [-12], cape: [-14, 0, 0, 1.12, 1], tail: [14], astro: [-18] }], [.76, { root: [8, -10, 1, 1, 1.03], body: [-4], head: [-8], armF: [44, 0, -10], staff: [-34], sleeveF: [-36], armB: [-18, 4, -8], book: [10, 0, -14], glyph: [0, 0, -22, 1.25, 1.25], orb: [-90, 0, 0, 1.45, 1.45], halo: [90, 0, -4, 1.12, 1.12], hair: [-8], lockF: [-4], cape: [-6, 0, 0, 1.1, 1], tail: [4], astro: [10] }], [1, { halo: [0], orb: [-180] }]] },
      buff: { hit: .45, dur: 1.05, keys: [[0, {}], [.2, { root: [0, 8, 0, 1.01, .98], body: [3], head: [6], armF: [-8], staff: [8], armB: [10], book: [-6] }], [.45, { root: [0, -14, 0, 1, 1.03], body: [-3], head: [-8], armF: [38, 0, -8], staff: [-38], sleeveF: [-26], armB: [-24, 4, -10], book: [14, 0, -10], glyph: [0, 0, -18, 1.4, 1.4], orb: [-60, 0, 0, 1.6, 1.6], halo: [70, 0, -4, 1.2, 1.2], hair: [-12, 0, 0, 1.04, 1], cape: [-2, 0, 0, 1.16, 1], tail: [10] }], [.74, { root: [0, -11, 0, 1, 1.02], body: [-3], head: [-7], armF: [34, 0, -8], staff: [-34], sleeveF: [-30], armB: [-20, 4, -10], book: [10, 0, -10], glyph: [0, 0, -22, 1.3, 1.3], orb: [-90, 0, 0, 1.4, 1.4], halo: [100, 0, -4, 1.14, 1.14], hair: [-8], cape: [2, 0, 0, 1.12, 1], tail: [4] }], [1, { halo: [0], orb: [-180] }]] },
      /* 高舉後以杖尾擊地 */
      heavy: { hit: .56, dur: 1.15, keys: [[0, {}], [.4, { root: [-6, -16, -3, .99, 1.04], body: [-8], head: [-8], armF: [62, 4, -26], staff: [-52], sleeveF: [-44], armB: [-34, 4, -8], book: [18, 0, -10], orb: [90, 0, 0, 1.3, 1.3], halo: [-40, 0, 0, 1.1, 1.1], hair: [-10], cape: [6, 0, 0, 1.08, 1] }], [.56, { root: [20, 8, 4, 1.02, .97], body: [9], head: [-4], armF: [-10, 6, 12], staff: [2], sleeveF: [18], armB: [14, 4, 4], book: [-6], orb: [-60, 0, 0, 1.9, 1.9], halo: [80, 0, 0, 1.25, 1.25], glyph: [0, 0, -14, 1.4, 1.4], hair: [-20], lockF: [-14], cape: [-18, 0, 0, 1.14, 1], tail: [18], astro: [-26] }], [.76, { root: [18, 7, 4, 1.01, .98], body: [8], head: [-4], armF: [-9, 6, 11], staff: [1], sleeveF: [8], armB: [12, 4, 4], book: [-6], orb: [-90, 0, 0, 1.4, 1.4], halo: [110, 0, 0, 1.12, 1.12], hair: [-8], cape: [-8, 0, 0, 1.08, 1], tail: [6] }], [1, { halo: [0], orb: [-180] }]] },
      block: { hit: .3, dur: .6, keys: [[0, {}], [.3, { root: [-8, 4, -2, 1, .98], body: [-3], head: [4], armF: [-46, 10, -6], staff: [104], sleeveF: [40], armB: [-30, -14, 0], book: [14], orb: [0, 0, 0, 1.35, 1.35], halo: [24, 0, 0, 1.08, 1.08], hair: [5] }], [.7, { root: [-8, 4, -2, 1, .98], body: [-3], head: [4], armF: [-46, 10, -6], staff: [104], sleeveF: [40], armB: [-30, -14, 0], book: [14], orb: [0, 0, 0, 1.35, 1.35], halo: [30, 0, 0, 1.08, 1.08], hair: [2] }], [1, {}]] },
      win: { hit: .4, dur: 1.5, keys: [[0, {}], [.35, { root: [0, -3, 0, 1, 1.01], body: [-2], head: [-7], armF: [22, 0, -4], staff: [-24], sleeveF: [-16], armB: [-12], book: [8, 0, -8], glyph: [0, 0, -14, 1.2, 1.2], orb: [-90, 0, 0, 1.4, 1.4], halo: [50, 0, 0, 1.08, 1.08], hair: [-6] }], [.75, { root: [0, -3, 0, 1, 1.01], body: [-2], head: [-7], armF: [22, 0, -4], staff: [-24], sleeveF: [-16], armB: [-12], book: [8, 0, -8], glyph: [0, 0, -18, 1.2, 1.2], orb: [-160, 0, 0, 1.4, 1.4], halo: [90, 0, 0, 1.08, 1.08], hair: [2] }], [1, { halo: [0], orb: [-180] }]] }
    },
    parts: [
      { id: 'halo', pv: [366, 244], par: 'body', draw(g) {
        const cx = 366, cy = 244, seg = (r0, r1, n, c, o) => { for (let i = 0; i < n; i++) { const a0 = i / n * Math.PI * 2, a1 = (i + 1) / n * Math.PI * 2, q = (r, a) => [cx + Math.cos(a) * r, cy + Math.sin(a) * r, 1]; g.s(c, [q(r1, a0), q(r1, (a0 + a1) / 2), q(r1, a1), q(r0, a1), q(r0, (a0 + a1) / 2), q(r0, a0)], Object.assign({ lead: 2.2, vol: 0, t: .56 }, o)); } };
        seg(113, 122, 30, 'gold', { glow: .4 }); for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2 + .13, r = i & 1 ? 138 : 131; star(g, cx + Math.cos(a) * r, cy + Math.sin(a) * r, i & 1 ? 6 : 4, 'star', { lead: 1.2 }); }
        [[-180, .12], [-150, .3], [-120, .66], [-90, 1], [-60, -.66], [-30, -.3], [0, -.12], [30, -.05], [150, .05]].forEach(([d, k]) => { const a = d * Math.PI / 180; moon(g, cx + Math.cos(a) * 118, cy + Math.sin(a) * 118, d === -90 ? 22 : 17, k); });
      } },
      { id: 'cape', pv: [360, 346], par: 'body', draw(g) {
        const c = drape(g, ['robe2', 'robe', 'robe2'], '300,346! 250,440 190,560 112,676 44,744!', '426,350! 446,480 466,620 482,738!', 10, [1, .92, 1, .91, .99, .92, 1, .93, 1, .92, 1], { n: 6, folds: [.08, -.1, .1, -.08], vol: .45, t: .5 });
        g.on(c, g => { constel(g, [[92, 716, 9], [128, 690, 7], [150, 652, 11], [196, 668, 8], [226, 640, 7], [214, 706, 10], [168, 722, 6]], [[0, 1], [1, 2], [2, 3], [3, 4], [3, 5], [5, 6]]); constel(g, [[438, 560, 8], [456, 612, 7], [440, 660, 9], [470, 704, 7]], [[0, 1], [1, 2], [2, 3]]); });
      } },
      { id: 'tail', pv: [320, 540], par: 'body', draw(g) {
        ribbon(g, ['fur', 'silver'], '326,536 268,590 206,612 150,590 118,530 124,462', [10, 21, 31, 34, 25, 1], { vs: [-1, -.3, .4, 1], n: 7, fur: [[8, 12, .9], [7, 10, .9]], slant: .4, vol: .5, hexFn: (u, v, R) => u > .74 ? 'white' : R.pick(['fur', 'fur', 'silver']) });
      } },
      { id: 'hair', pv: [340, 226], par: 'body', draw(g) {
        lock(g, '362,220 330,184 276,172 214,214 178,288 126,340 74,420', [5, 17, 26, 27, 22, 14, 0], .46); lock(g, '356,222 330,200 288,208 248,276 230,356 180,430 132,500', [6, 18, 27, 28, 22, 15, 0], .52);
        lock(g, '352,226 300,262 282,346 274,432 236,520 196,612', [18, 32, 32, 26, 16, 0], .58);
      } },
      { id: 'armB', pv: [428, 362], par: 'body', tf: { dx: -8 }, draw(g) {
        drape(g, ['lining', 'lining', 'violet2'], '476,446! 474,500 488,566!', '554,428! 566,480 588,540!', 5, [1, .86, .98, .84, 1], { n: 3, t: .44, folds: [.05, -.1] });
        g.s('violet', '412,344! 448,346 484,390 510,440 496,470 452,454 420,412', { cut: 'a60:4+x50', t: .52 }); g.ink('440,368 474,404 490,440', 3.4, { a: .8 });
        loft(g, 'violet', ['486,416! 526,414 558,400!', '480,444 526,442 566,430', '476,476! 530,476 576,464!'], { n: 3, t: .56, folds: [.07, -.06] }); g.s('trim', '#552,396 565,394 584,466 570,470', { cut: 'h4', lead: 2.8 });
        g.s('paw', '562,418 584,406 616,408 636,418 622,434 594,442 570,440', { cut: 'v4', t: .52 });
      } },
      { id: 'book', pv: [580, 412], par: 'armB', tf: { dx: -8 }, draw(g) {
        g.s('violet2', '#502,380 576,412 654,372 660,392 578,438 496,402', { cut: 'v6', t: .56 }); g.s('gold', '#496,394 516,404 514,412 494,404', { lead: 2 }); g.s('gold', '#644,392 660,384 662,394 644,403', { lead: 2 });
        g.s('page', '506,374! 540,362 574,396! 577,424! 542,392 506,398!', { cut: 'h2', glow: .55, t: .62, lead: 3 }); g.s('page', '574,396! 606,360 648,354! 654,380! 612,386 577,424!', { cut: 'h2', glow: .55, t: .58, lead: 3 }); g.s('gold', '#571,398 578,396 581,434 574,435', { lead: 2, glow: .3 });
        for (const [a, b] of [['516,382 542,376', 0], ['520,390 546,386', 0], ['598,382 636,368', 0], ['602,388 642,374', 0]]) g.ink(a, 1.8, { taper: 'none', c: 'violet2', a: .8 });
      } },
      { id: 'glyph', pv: [580, 330], par: 'book', tf: { dx: -8 }, draw(g) {
        star(g, 580, 322, 18, 'planet', { lead: 2 }); star(g, 536, 338, 10, 'star', { lead: 1.6 }); star(g, 626, 326, 11, 'star', { lead: 1.6 }); star(g, 556, 292, 7, 'star', { lead: 1.4 }); star(g, 606, 284, 8, 'planet', { lead: 1.4 }); star(g, 648, 296, 6, 'star', { lead: 1.2 }); ringArc(g, 'planet', 580, 322, 28, 28, 3.6, 0, 10, 160, { lead: 1.4, glow: .9 }); ringArc(g, 'planet', 580, 322, 28, 28, 3.6, 0, 190, 340, { lead: 1.4, glow: .9 });
      } },
      { id: 'legB', pv: [394, 506], par: 'root', tf: { sx: .9, sy: 1, ox: 358, oy: 0 }, draw(g) {
        g.s('paw', '404,736! 462,734! 500,748 512,762! 402,762!', { cut: 'v3', t: .54 }); g.ink('478,744 484,760', 2.4); g.ink('494,748 500,761', 2.4);
        loft(g, ['violet2', 'violet'], ['354,500! 366,600 374,690 376,744!', '374,500 394,600 404,690 408,748', '390,500 418,596 432,684 438,744', '406,498! 438,590 458,676 470,734!'], { n: 5, t: .48, folds: [-.06, .08] }); g.s('trim', '#374,732 408,736 438,732 468,722 473,736 440,747 408,751 374,747', { cut: 'v5', t: .5, lead: 3 }); star(g, 432, 660, 7);
      } },
      { id: 'legF', pv: [330, 506], par: 'root', tf: { sx: .9, sy: 1, ox: 358, oy: 0 }, draw(g) {
        g.s('paw', '244,738! 304,740! 340,750 352,762! 242,762!', { cut: 'v3', t: .58 }); g.ink('318,747 324,761', 2.4); g.ink('334,750 340,761', 2.4);
        loft(g, ['violet', 'violet', 'violet2'], ['304,498! 280,590 250,680 226,738!', '322,500 304,596 282,686 266,746', '342,500 330,598 316,690 306,750', '360,500! 354,600 346,690 340,744!'], { n: 5, t: .56, folds: [.09, -.06] }); g.s('trim', '#230,724 267,733 307,737 341,732 341,747 307,753 265,749 224,740', { cut: 'v6', t: .58, lead: 3 }); star(g, 288, 660, 8); star(g, 268, 700, 5);
      } },
      { id: 'tabard', pv: [356, 506], par: 'body', tf: { sx: .9, sy: 1, ox: 358, oy: 0 }, draw(g) {
        g.s('trim', '316,500! 396,500! 412,640 358,738! 304,640', { cut: 'v2+h7', t: .54 }); const t = g.s('robe', '324,500! 388,500! 402,638 358,722! 314,638', { cut: 'v3+x60', t: .52, lead: 3.4 });
        g.on(t, g => { ringArc(g, 'gold', 358, 592, 30, 30, 2.4, 0, 0, 359, { lead: 0, glow: .5 }); constel(g, [[336, 534, 7], [374, 548, 8], [346, 574, 9], [376, 604, 12], [340, 622, 8], [362, 650, 9], [356, 690, 10]], [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6]]); });
      } },
      { id: 'astro', pv: [308, 514], par: 'body', tf: { sx: .9, sy: 1, ox: 358, oy: 0 }, draw(g) {
        g.ink('308,512 306,540', 3, { c: 'gold', taper: 'none', a: 1 }); ringArc(g, 'gold', 305, 562, 21, 21, 7, 0, 0, 359, { lead: 2.4, t: .58, cut: 'r7@305,562' }); ringArc(g, 'gold', 305, 562, 19, 8, 4, -32, 0, 359, { lead: 1.8, t: .66 }); g.circle('planet', 305, 562, 6, { lead: 1.8, glow: .9, n: 8 });
      } },
      { id: 'body', pv: [356, 506], par: 'root', tf: { sx: .9, sy: 1, ox: 358, oy: 0 }, draw(g) {
        /* 高領 */
        g.s('lining', '290,356! 262,296 262,226! 314,258 350,324!', { cut: 'x36', t: .46 }); g.s('trim', '#290,356 262,296 262,226 272,232 273,292 300,350', { cut: 'h4', lead: 2.8 }); g.s('lining', '386,324! 418,258 470,226! 474,292 444,356!', { cut: 'x36', t: .4 }); g.s('trim', '#444,356 474,292 470,226 460,233 462,290 434,349', { cut: 'h4', lead: 2.8 });
        /* 袍身、襟口、胸毛 */
        g.s('violet', '292,344! 330,328 394,328 434,350! 426,400 402,450 396,504! 316,504! 312,450 294,404', { cut: 'x54', t: .54 }); g.ink('306,420 322,452 322,490', 3.4, { a: .75 }); g.ink('416,414 398,450 392,490', 3.4, { a: .75 });
        g.s('robe', '344,420! 382,400! 384,496! 336,496!', { cut: 'h3', t: .46 });
        loft(g, 'white', ['330,322! 340,360 354,398 366,440!', '364,330 364,370 366,440!', '400,322! 394,362 382,400 366,440!'], { n: 3, t: .58, fur: [[4, 8, .8], [4, 8, .8]] }); g.ink('352,350 360,370 362,392', 2.6, { a: .55 }); g.ink('378,350 374,370 370,390', 2.6, { a: .55 });
        g.s('trim', '320,326! 332,322! 350,392 374,456 366,470! 340,420 326,370', { cut: 'h7', t: .58, lead: 3.4 }); g.s('trim', '410,326! 398,322! 392,376 366,456! 374,472! 400,410 412,366', { cut: 'h7', t: .5, lead: 3.4 });
        /* 遠側披肩 */
        g.s('robe', '396,336! 434,332 464,350 490,392! 462,408 428,408 400,390!', { cut: 'r5@400,340', t: .5 }); g.s('trim', '402,380! 430,398 462,398 487,383 494,394! 464,412 428,412 400,394!', { cut: 'v6', t: .52, lead: 3 }); star(g, 446, 370, 10);
        /* 腰帶與滿月扣 */
        g.s('trim', '#308,488 404,488 408,514 304,514', { cut: 'v7', t: .52 }); g.ink('306,501 406,501', 2, { c: 'violet2', taper: 'none' }); g.circle('gold', 356, 501, 23, { cut: 'r8@356,501', n: 14 }); moon(g, 356, 501, 16, .68);
      } },
      ...G.art.lamp(424, 520, .74, 1),
      { id: 'lockF', pv: [330, 270], par: 'head', draw(g) {
        lock(g, '330,250 306,296 316,346 298,402 312,462', [9, 15, 17, 12, 0], .6, { n: 4 }); lock(g, '338,268 326,310 336,352 326,396', [7, 11, 11, 0], .66, { n: 3, lead: 3 });
      } },
      { id: 'head', pv: [200, 340], par: 'body', tf: { s: .425, ox: 200, oy: 360, dx: 162, dy: -33 }, draw(g) {
        g.s('silver', '140,290 262,300 286,390! 120,390!', { cut: 'x24', t: .42 });
        /* 頭頂長髮 */
        lock(g, '244,92 178,50 104,64 44,130 10,220', [10, 30, 36, 30, 8], .62, { n: 4 });
        /* 耳 */
        g.s('fur', '96,160 66,70 86,-56! 150,14 192,104', { cut: 'x26', t: .54 }); g.s('inner', '116,138 92,66 98,-14! 142,40 170,108', { lead: 2.6, t: .52 }); g.s('white', '122,150! 106,82! 128,108! 122,48! 142,96! 150,60! 160,106! 172,96! 168,130! 142,150', { lead: 1.8, t: .58 });
        g.s('fur', '244,92 262,18 310,-44! 326,36 308,126', { cut: 'x24', t: .5 }); g.s('inner', '262,94 280,32 304,-8! 312,44 298,112', { lead: 2.6, t: .48 }); g.s('white', '264,106! 274,54! 284,88! 294,42! 298,96! 308,76! 300,120! 280,118', { lead: 1.8, t: .54 });
        /* 臉 */
        const f = g.s('face', '104,232 106,168 144,120 206,98 264,106 300,140 314,190 334,232 350,256 316,300 240,320 160,316 118,284', { cut: 'x30', t: .56 });
        g.s('white', '226,296 262,306 306,304 344,288 336,314 300,334 254,338 224,322', { cut: 'a98:2', t: .42, lead: 3 });
        g.s('white', '112,206! 64,250! 100,260! 48,318! 98,312! 74,380! 138,348! 156,404! 196,350 224,318 230,284 212,250 170,222', { cut: 'r6@206,236+x38', t: .6 });
        g.s('white', '300,204! 322,212 336,238 316,240!', { lead: 2.4, t: .5 });
        g.s('white', '214,222! 254,234 298,246 348,246 362,266 346,288 306,301 266,303 234,302! 218,278 208,250', { cut: 'a106:3+x52', t: .64, lead: 3, inner: 1.5 });
        g.s('face2', '208,112! 252,110! 272,164 298,198 356,228 342,250 288,234 246,210 226,168', { cut: 'h4', t: .62, lead: 2.8 });
        g.s('fur2', '222,116! 240,115! 262,176 288,206 318,222 280,214 250,196 232,160', { lead: 0, t: .46, a: .5 });
        g.s('nose', '328,226! 356,216 376,229 370,250 356,264! 338,252', { lead: 3, t: .62 }); g.s('#8e88b4', '342,227 357,223 364,229 346,234', { lead: 0, t: .7 });
        /* 沉靜的嘴 */
        g.ink('351,265 347,286 306,301 264,304 236,304 218,312', 5, { taper: 'start', a: 1 }); for (const [x, y] of [[296, 272], [312, 277], [282, 280]]) g.circle('ink', x, y, 2.8, { lead: 0, n: 5 });
        /* 眼：銳利、上緣平直 */
        g.s('ink', '168,187! 190,179 224,187 246,212! 214,211 188,204', { lead: 0 }); g.eye(208, 198, 31, 13.5, 'eye', { r: 15, px: .16, lead: 1.8 });
        g.s('ink', '278,196! 292,178 316,172! 316,188 302,202', { lead: 0 }); g.eye(299, 189, 17, 11, 'eye', { r: -10, px: .1, lead: 1.8 });
        g.s('white', '150,176! 178,152 214,152 244,176 250,196! 220,178 180,172', { cut: 'v2', lead: 2.8, t: .6 }); g.s('white', '280,182! 292,160 314,152! 320,166 300,176', { lead: 2.4, t: .54 });
        g.s('ink', '144,184! 184,166 228,176 262,220! 246,211 222,188 184,177', { lead: 0 }); g.s('ink', '273,194! 293,171 326,163! 324,172 300,182', { lead: 0 }); g.ink('250,214 268,226 290,232', 3, { a: .8 });
        /* 額飾與瀏海 */
        g.s('trim', '#112,152 160,120 226,106 292,126 302,138 290,140 226,120 166,133 118,164', { cut: 'v7', lead: 2.6, t: .6 }); g.gem('gem', 236, 118, 19, { lead: 2.8 });
        lock(g, '232,96 178,80 130,108 104,160 94,222', [5, 15, 17, 12, 0], .66, { n: 3, lead: 3 }); ribbon(g, LOCK, '236,94 272,86 300,110 316,160', [4, 13, 12, 0], { vs: [-1, 1], n: 3, t: .6, vol: .5, lead: 2.8, slant: .5 });
      } },
      { id: 'staff', pv: [170, 468], par: 'armF', tf: { dx: 7 }, draw(g) { g.at(170, 468, { r: -4 }, g => {
        ribbon(g, ['wood', 'violet2'], '0,294 0,0 0,-296', [6.5, 6.5, 6.5], { vs: [-1, 1], n: 18, t: .6 }); for (const y of [-240, -120, 120, 240]) g.s('gold', `#-9,${y} 9,${y} 9,${y + 10} -9,${y + 10}`, { lead: 2.4 });
        g.s('gold', '-22,-300! -12,-280 0,-272 12,-280 22,-300! 12,-262 10,-240! -10,-240! -12,-262', { cut: 'h3', lead: 3 });
        const N = 16, p = [], A = i => (-35 + 250 * i / N) * Math.PI / 180; for (let i = 0; i <= N; i++) p.push([Math.cos(A(i)) * 60, -344 + Math.sin(A(i)) * 60, 1]); for (let i = N; i >= 0; i--) p.push([Math.cos(A(i)) * 44, -356 + Math.sin(A(i)) * 46, 1]);
        g.s('moon', p, { cut: '0', glow: .45, t: .6 }); for (const [a, r] of [[60, 52], [90, 53], [120, 52]]) star(g, Math.cos(a * Math.PI / 180) * r, -347 + Math.sin(a * Math.PI / 180) * r, 6, 'violet2', { glow: 0, t: .5 });
        for (const [x, y, l] of [[-46, -300, 34], [46, -300, 26]]) { g.ink(`${x},${y} ${x},${y + l}`, 2, { c: 'gold', taper: 'none', a: 1 }); star(g, x, y + l + 6, 11, 'star', { lead: 2 }); }
      }); } },
      { id: 'orb', pv: [146, 112], par: 'staff', tf: { dx: 7 }, draw(g) { ringArc(g, 'gold', 146, 112, 32, 9, 6, -22, 180, 360, { t: .6, glow: .4 }); g.circle('planet', 146, 112, 21, { n: 16, cut: 'a68:4', glow: .8, t: .62 }); ringArc(g, 'gold', 146, 112, 32, 9, 6, -22, 0, 180, { t: .66, glow: .5 }); } },
      { id: 'sleeveF', pv: [220, 462], par: 'armF', tf: { dx: 7 }, draw(g) { drape(g, ['lining', 'lining', 'violet2'], '196,452! 186,520 162,592!', '250,466! 254,530 260,590!', 6, [1, .86, .97, .84, 1, .88], { n: 3, t: .5, folds: [.05, -.1] }); } },
      { id: 'armF', pv: [292, 360], par: 'body', tf: { dx: 7 }, draw(g) {
        g.s('violet', '268,358 294,338 326,356 320,404 280,456 238,482 208,464 224,410', { cut: 'a40:4+x50', t: .58 }); g.ink('310,384 284,430 252,462', 3.4, { a: .8 });
        loft(g, 'violet', ['242,428! 214,436 188,440!', '248,458 216,464 186,468', '246,492! 218,496 192,496!'], { n: 3, t: .62, folds: [.06, -.06] }); g.s('trim', '#184,434 197,432 201,500 188,503', { cut: 'h4', lead: 2.8 });
        fist(g, 170, 468, -4, -.94, .94, 'paw');
      } },
      { id: 'capelet', pv: [330, 344], par: 'body', tf: { sx: .9, sy: 1, ox: 358, oy: 0 }, draw(g) {
        g.s('robe', '342,334! 302,326 262,344 230,394! 266,412 304,420 340,400!', { cut: 'r6@342,340', t: .56 }); g.s('trim', '341,388! 304,408 268,400 236,384 227,396! 264,416 306,425 342,404!', { cut: 'v7', t: .6, lead: 3 }); star(g, 288, 372, 12); star(g, 318, 356, 6); for (const [x, y] of [[258, 418], [286, 426], [316, 424]]) star(g, x, y + 5, 8, 'gold', { lead: 1.8, glow: .3 });
      } },
    ]
  });
  /* 長袍不適合抬腿：踢擊改用杖擊 */
  { const a = G.art.figures.wizard.acts; a.kick = a.stab; }
})(globalThis.G);
