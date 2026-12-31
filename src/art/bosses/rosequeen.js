/* 首領・血玫瑰女王 — 每一朵玫瑰，都是一位沒能回家的英雄。她從一朵巨大的玫瑰中升起，掌心捧著他們的心 */
(function (G) {
  'use strict';
  const geo = G.art.geo, lerp = G.lerp, TAU = Math.PI * 2, RAD = Math.PI / 180;

  /* ---------- 輔助畫法（只在本檔使用） ---------- */
  const walk = (path, n) => {
    const q = geo.flatten(path, false, 5), L = [0], out = [];
    for (let i = 1; i < q.length; i++) L.push(L[i - 1] + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]));
    for (let i = 0, j = 0; i <= n; i++) {
      const d = L[L.length - 1] * i / n; while (j < L.length - 2 && L[j + 1] < d) j++;
      const a = q[j], b = q[j + 1], k = (d - L[j]) / ((L[j + 1] - L[j]) || 1), a2 = q[Math.max(0, j - 1)], b2 = q[Math.min(q.length - 1, j + 2)], l = Math.hypot(b2[0] - a2[0], b2[1] - a2[1]) || 1;
      out.push({ x: lerp(a[0], b[0], k), y: lerp(a[1], b[1], k), tx: (b2[0] - a2[0]) / l, ty: (b2[1] - a2[1]) / l, k: i / n });
    }
    return out;
  };
  /* 自訂切片的玻璃：cells=[[點陣列, 色, 明暗], …] */
  const mesh = (g, outline, cells, o) => {
    o = o || {}; const f = p => g.tf ? g.tf([p[0], p[1], 0]) : p, R = g.R, H = g.fig.h, jit = o.jit == null ? .07 : o.jit, poly = outline.map(f);
    const cs = cells.map(([p, c, t]) => { const q = p.map(f), m = geo.centroid(q); return { q, c: m, hex: g.col(typeof c === 'function' ? c(m[0], m[1], R) : c), t: G.clamp((t == null ? .5 : t) + R.range(-jit, jit) + (R.chance(.06) ? .1 : 0) + (.46 - m[1] / H) * .2, .05, .98), hj: R.range(-.04, .04), nx: R.range(-.6, .6), ny: R.range(-.6, .6) }; });
    const op = { k: 's', poly, cells: cs, bb: geo.bbox(poly), lead: o.lead == null ? 4 : o.lead, inner: o.inner == null ? 1.8 : o.inner, glow: o.glow || 0, a: o.a == null ? 1 : o.a, scale: null, clip: g.clipTo };
    g.ops.push(op); return op;
  };
  /* 兩條曲線之間的規則格（馬甲、蕾絲領、飾帶） */
  const grid = (g, A, B, n, m, fn, o) => {
    const a = walk(A, n), b = walk(B, n), at = (i, v) => [lerp(a[i].x, b[i].x, v), lerp(a[i].y, b[i].y, v)], cells = [], top = [], bot = [], rt = [], lf = [];
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) cells.push([[at(i, j / m), at(i + 1, j / m), at(i + 1, (j + 1) / m), at(i, (j + 1) / m)], ...fn(i, j)]);
    for (let i = 0; i <= n; i++) { top.push(at(i, 0)); bot.push(at(i, 1)); } for (let j = 1; j < m; j++) { rt.push(at(n, j / m)); lf.push(at(0, j / m)); }
    return mesh(g, top.concat(rt, bot.reverse(), lf.reverse()), cells, o);
  };
  /* 沿路徑的管狀（衣袖） */
  const tube = (g, path, w, n, fn, o) => {
    const c = walk(path, n * 2), W = k => { const x = k * (w.length - 1), i = Math.min(w.length - 2, Math.floor(x)); return lerp(w[i], w[i + 1], G.smooth(x - i)); }, rows = [-1, -.25, .4, 1];
    const at = (i, r) => { const p = c[i], h = W(p.k); return [p.x - p.ty * r * h, p.y + p.tx * r * h]; }, cells = [], L = [], Q = [];
    for (let i = 0; i <= n * 2; i++) { L.push(at(i, -1)); Q.push(at(i, 1)); }
    for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { const a = i * 2, r0 = rows[j], r1 = rows[j + 1]; cells.push([[at(a, r0), at(a + 1, r0), at(a + 2, r0), at(a + 2, r1), at(a + 1, r1), at(a, r1)], ...fn(i, j)]); }
    return mesh(g, L.concat(Q.reverse()), cells, o);
  };
  const halo = (g, c, x, y, r, a, o) => { for (let i = 0; i < 10; i++) g.circle(c, x, y, r * (1 - i * .09), Object.assign({ n: 20, lead: 0, vol: 0, jit: 0, a: (a || .035) * (.4 + i * .16), glow: .2, t: .6 }, o)); };
  /* 棘刺：一亮一暗兩個切面 */
  const blade = (g, x0, y0, x1, y1, w, b, c, t, o) => {
    const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, A = [], B = [], M = [], n = 4;
    for (let i = 0; i <= n; i++) { const k = i / n, e = Math.sin(k * Math.PI) * b, h = w * Math.pow(1 - k, .8), px = x0 + dx * k + nx * e, py = y0 + dy * k + ny * e; A.push([px - nx * h, py - ny * h]); B.push([px + nx * h, py + ny * h]); M.push([px + nx * h * .15, py + ny * h * .15]); }
    return mesh(g, A.concat(B.slice(0, -1).reverse()), [[A.concat(M.slice(0, -1).reverse()), c, t + .14], [M.concat(B.slice(0, -1).reverse()), c, t - .12]], Object.assign({ lead: 3, inner: 1.4, jit: .03 }, o));
  };
  /* 葉：沿葉脈切片、邊緣有鋸齒 */
  const leaf = (g, x, y, r, L, t) => g.at(x, y, { r, s: L / 100 }, g => {
    const n = 4, k = 100 / Math.max(56, L), e = (i, s) => { const u = i / n; return [4 + u * 92, s * 30 * Math.sin(Math.PI * Math.pow(u, .72))]; }, m = i => [i / n * 100, 0];
    for (const s of [-1, 1]) { const cells = [], out = []; for (let i = 0; i < n; i++) { const a = e(i, s), b = e(i + 1, s), tip = [lerp(a[0], b[0], .82) + 3, lerp(a[1], b[1], .55) + s * 7]; cells.push([[m(Math.max(0, i - .55)), a, tip, b, m(i + .45)], i % 2 ? 'leaf' : 'leaf2', (t || .5) + (s < 0 ? .1 : -.1)]); out.push(a, tip); } mesh(g, out.concat([[100, 0], [0, 0]]), cells, { lead: 3.4 * k, inner: 1.6 }); }
  });
  /* 帶刺藤蔓：半寬 w0→w1 */
  const vine = (g, path, w0, w1, n, o) => {
    o = o || {}; const N = n * 2, c = walk(path, N), W = k => lerp(w0, w1, Math.pow(k, .8)), at = (i, r) => { const p = c[i], h = W(p.k); return [p.x - p.ty * r * h, p.y + p.tx * r * h]; }, R = g.R, st = o.step || 2;
    for (let i = o.from || 2; i < N - 1; i += st) { const p = c[i], s = (i / st) & 1 ? 1 : -1, h = W(p.k), nx = -p.ty * s, ny = p.tx * s, L = (o.thorn || 26) * (1 - p.k * .45) * R.range(.85, 1.15); blade(g, p.x + nx * h * .5, p.y + ny * h * .5, p.x + nx * (h + L) + p.tx * L * .55, p.y + ny * (h + L) + p.ty * L * .55, 7.5 - p.k * 3, s * -2, 'thorn', .52, { lead: 2.6 }); }
    const cells = [], A = [], B = []; for (let i = 0; i <= N; i++) { A.push(at(i, -1)); B.push(at(i, 1)); } for (let i = 0; i < n; i++) { const a = i * 2; cells.push([[at(a, -1), at(a + 1, -1), at(a + 2, -1), at(a + 2, .1), at(a + 1, .1), at(a, .1)], i % 3 === 2 ? 'leaf' : 'vine', .64], [[at(a, .1), at(a + 1, .1), at(a + 2, .1), at(a + 2, 1), at(a + 1, 1), at(a, 1)], 'vine', .38]); }
    mesh(g, A.concat(B.reverse()), cells, { lead: o.lead || 4, inner: 1.6 });
    for (const [k, s, L] of o.leaves || []) { const p = c[Math.round(k * N)], a = Math.atan2(p.ty, p.tx) + s * 1.1; leaf(g, p.x, p.y, a / RAD, L); }
  };
  /* 手指：沿弧線收細、圓指尖 */
  const finger = (g, x0, y0, x1, y1, w, b, t) => {
    const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, A = [], B = []; for (let i = 0; i <= 4; i++) { const k = i / 4, e = Math.sin(k * Math.PI * .8) * b, h = w * (1 - k * .42) * (i === 4 ? .5 : 1), px = x0 + dx * k + nx * e, py = y0 + dy * k + ny * e; A.push([px - nx * h, py - ny * h, 0]); B.push([px + nx * h, py + ny * h, 0]); }
    g.s('skin', A.concat(B.reverse()), { cut: '0', t, lead: 2.6, inner: 1.2 });
  };

  /* ---------- 玫瑰 ---------- */
  const RED = ['#4a0618', '#86102a', '#c41a36', '#e83a56', '#ff8094', '#ffc4c8'], NIGHT = ['#1e0b22', '#3c0c2a', '#6c1234', '#a81c3e', '#e2506a', '#ffa8b2'];
  const ramp = (P, k) => P[Math.round(G.clamp(k, 0, 1) * (P.length - 1))];
  /* 一片花瓣：M(r,θ) 把極座標映到畫面；深色花根、亮色瓣身、捲起的粉色瓣緣 */
  const petal = (g, M, a, h, r0, r1, o) => {
    const R = g.R, E = [], I = [], n = 6, lip = o.lip || .15, dr = r1 - r0, wob = R.range(-.05, .05), P = o.ramp || RED;
    for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1, e = 1 - Math.pow(Math.abs(u), 3.2) * .34 + (Math.abs(u) < .1 ? .035 : 0) + R.range(-.012, .012) + u * wob; E.push(M(r0 + dr * e, a + u * h)); I.push(M(r0 + dr * (e - lip * (1 - u * u * .75) - .02), a + u * h * .93)); }
    const B = [M(r0 + dr * .28, a + h * .62), M(r0, a), M(r0 + dr * .28, a - h * .62)], base = o.t, li = o.light ? o.light(a) : 0, nc = o.n || 3, cells = [], mid = [], bot = [];
    for (let i = 0; i <= nc; i++) { const u = i / nc * 2 - 1 + (i && i < nc ? R.range(-.12, .12) : 0); mid.push(M(r0 + dr * (.5 + R.range(-.06, .06)), a + u * h * .84)); bot.push(i === 0 ? B[2] : i === nc ? B[0] : M(r0 + dr * .1, a + u * h * .3)); }
    for (let i = 0; i < nc; i++) { const s0 = Math.round(i / nc * n), s1 = Math.round((i + 1) / nc * n), top = []; for (let j = s0; j <= s1; j++) top.push(I[j]); const d = (i + .5) / nc * 2 - 1; cells.push([[mid[i], ...top, mid[i + 1]], ramp(P, base + .18 + li - Math.abs(d) * .05), .5 + li * .8]); cells.push([[bot[i], mid[i], mid[i + 1], bot[i + 1]], ramp(P, base - .08 + li), .4 + li * .7]); }
    mesh(g, [B[1], B[2], ...I, B[0]], cells, { lead: o.lead, inner: 1.7, jit: .06, glow: o.glow || .06 });
    const lc = [], m = o.ln || 3; for (let i = 0; i < m; i++) { const s0 = Math.round(i / m * n), s1 = Math.round((i + 1) / m * n), p = []; for (let j = s0; j <= s1; j++) p.push(E[j]); for (let j = s1; j >= s0; j--) p.push(I[j]); lc.push([p, ramp(P, base + .44 + li * 1.7), .55 + li * .8]); }
    mesh(g, E.concat(I.slice().reverse()), lc, { lead: o.lead * .84, inner: 1.5, jit: .05, glow: o.glow || .06 });
  };
  const ring = (g, M, [n, r0, r1, a0, h], o) => { for (let i = 0; i < n; i++) petal(g, M, (a0 + i / n * 360) * RAD, h * RAD, r0, r1, o); };
  /* 花心：層層包捲 */
  const heartOf = (g, M, c, o) => { for (let i = 0; i < 4; i++) { const r = c * (1 - i * .24), a = 40 + i * 118, p = []; for (let j = 0; j <= 8; j++) p.push([...M(r, (a + j * 31) * RAD), 0]); p.push([...M(r * .5, (a + 250) * RAD), 0], [...M(r * .42, (a + 120) * RAD), 0], [...M(r * .5, a * RAD), 0]); g.s(ramp(RED, o.t + .3 - i * .1), p, { cut: 'x' + Math.max(18, c * .7), lead: Math.max(1.8, o.lead * .7), t: .52 - i * .04 + (i & 1 ? .12 : 0), glow: o.glow || .06 }); } };
  const smallRose = (g, x, y, R, t) => { const M = (r, a) => [x + Math.cos(a) * r, y + Math.sin(a) * r * .94], o = { t: t || .42, lead: 2, n: 1, ln: 1, lip: .22, light: a => Math.cos(a + 2.3) * .08 }; ring(g, M, [5, R * .3, R, 20, 40], o); ring(g, M, [4, R * .16, R * .68, 60, 48], o); heartOf(g, M, R * .36, { t: o.t, lead: 2.2 }); };

  const RC = [556, 738], MR = (r, a) => { const s = Math.sin(a); return [RC[0] + Math.cos(a) * r * 1.17, RC[1] + s * r * (s > 0 ? .765 : .74)]; };
  const LIT = k => a => Math.cos(a + 2.25) * k;
  const HEAD = [600, 212, { s: 1.16, r: 3 }];

  G.figure('rosequeen', {
    w: 1130, h: 1040, gy: 1010, top: 16, rig: 'float', crop: [462, 60, 276, 276],
    idle: { root: { dy: 3, sp: 1 }, body: { r: .5, sx: .006, sy: .008, sp: 1 }, roseA: { r: 1.1, sx: .008, sy: .01, sp: 1, ph: .7 }, roseB: { r: -1.8, sx: .012, sy: .014, sp: 1, ph: 1.4 }, roseC: { r: 2.6, sx: .02, sy: .022, sp: 1, ph: 2.1 }, torso: { r: .9, sp: 1, ph: .5 }, head: { r: 1.4, sp: 1, ph: 1.2 }, collar: { r: .7, sx: .01, sy: .012, sp: 1, ph: .9 }, armF: { r: 1.8, sp: 1, ph: .4 }, armB: { r: 1.6, sp: 1, ph: 1.3 }, vineF: { r: 4, sx: .02, sp: 1.1, ph: 1.6 }, vineB: { r: -4, sx: .02, sp: 1.1, ph: 2.1 }, core: { dy: 5, sx: .06, sy: .06, sp: 2.6 }, cape: { r: .8, sp: .8 }, drift: { r: 1.6, dy: 14, sp: .6 } },
    /* 結局：低下頭，手放下來，像一朵開完的花 */
    poses: { bow: { torso: [9, 6, 10], head: [27, 10, 22], collar: [-6, 0, 26, .96, .9], crown: [6, 4, 2], armF: [-34, 6, 14], vineF: [20], armB: [48, -6, 16], vineB: [-26], core: [0, 0, 20, .8, .8], mantle: [0, 0, 8], cape: [0, 0, 0, 1, .96] } },
    acts: {
      /* 近側手臂越過頭頂，把藤鞭甩向前方 */
      attack: { hit: .5, dur: 1.05, keys: [[0, {}], [.34, { root: [-20, 0, -2], torso: [-7], head: [6], armF: [-18, 0, -8], vineF: [-40], armB: [8], vineB: [12], roseA: [-5], roseB: [-7], roseC: [-10] }], [.5, { root: [84, 0, 4], torso: [10], head: [-8], armF: [-14, 40, 2, -1, 1], vineF: [-42, 0, 0, 1.9, 1.25], armB: [18, -16, 14], vineB: [-10], collar: [-5], roseA: [7], roseB: [10], roseC: [14] }], [.68, { root: [78, 0, 4], torso: [9], head: [-6], armF: [-6, 36, 6, -1, 1], vineF: [-30, 0, 0, 1.6, 1.15], armB: [14, -12, 10], vineB: [-6], roseA: [4], roseB: [6], roseC: [8] }], [1, {}]] },
      /* 雙鞭齊下，裙瓣如鋸輪轉動 */
      heavy: { hit: .56, dur: 1.4, keys: [[0, {}], [.4, { root: [-26, 0, -3, .98, 1.02], torso: [-9], head: [8], armF: [-26, 0, -14], vineF: [-54], armB: [-26, 0, -8], vineB: [-46], collar: [0, 0, 0, 1.1, 1.1], roseA: [-14, 0, 0, .97, .97], roseB: [-20, 0, 0, .95, .95], roseC: [-28, 0, 0, .9, .9] }], [.56, { root: [110, 0, 5, 1.03, .98], torso: [12], head: [-10], armF: [-18, 50, 0, -1.04, 1.04], vineF: [-46, 0, 0, 2.05, 1.35], armB: [14, 0, 6], vineB: [36, 0, 0, 1.5, 1.1], collar: [-6], roseA: [18, 0, 0, 1.05, 1.05], roseB: [26, 0, 0, 1.07, 1.07], roseC: [36, 0, 0, 1.12, 1.12] }], [.76, { root: [102, 0, 4], torso: [10], head: [-8], armF: [-8, 44, 6, -1.02, 1.02], vineF: [-32, 0, 0, 1.75, 1.25], armB: [12, 0, 6], vineB: [46, 0, 0, 1.35, 1.05], roseA: [12], roseB: [18], roseC: [24] }], [1, {}]] },
      /* 心臟升起，整朵玫瑰盛放 */
      cast: { hit: .54, dur: 1.35, keys: [[0, {}], [.38, { root: [0, 0, 0, .99, .98], torso: [5, 0, 6], head: [12], armB: [12, -8, 8], core: [0, 0, 12, .74, .74], collar: [0, 0, 0, .9, .92], armF: [-6], vineF: [12], vineB: [-10], roseA: [-9, 0, 0, .96, .96], roseB: [-13, 0, 0, .93, .93], roseC: [-18, 0, 0, .86, .86] }], [.54, { root: [8, 0, 1, 1.02, 1.03], torso: [-2, 0, -8], head: [-8], armB: [-12, 8, -14], core: [0, 6, -46, 1.75, 1.75], collar: [0, 0, 0, 1.15, 1.17], armF: [16, 0, -10], vineF: [-14, 0, 0, 1.12, 1.14], vineB: [14, 0, 0, 1.1, 1.12], roseA: [12, 0, 0, 1.06, 1.06], roseB: [17, 0, 0, 1.1, 1.1], roseC: [24, 0, 0, 1.24, 1.24], drift: [0, 0, -40, 1.14, 1.14] }], [.78, { root: [6, 0, 1, 1.01, 1.02], torso: [-2, 0, -6], head: [-7], armB: [-10, 6, -12], core: [0, 6, -42, 1.55, 1.55], collar: [0, 0, 0, 1.1, 1.12], armF: [13, 0, -8], vineF: [-9, 0, 0, 1.08, 1.1], vineB: [10, 0, 0, 1.06, 1.08], roseA: [9, 0, 0, 1.04, 1.04], roseB: [13, 0, 0, 1.07, 1.07], roseC: [18, 0, 0, 1.15, 1.15], drift: [0, 0, -28, 1.1, 1.1] }], [1, {}]] },
      buff: { hit: .46, dur: 1.2, keys: [[0, {}], [.2, { torso: [4, 0, 8], head: [8], collar: [0, 0, 0, .94, .92], roseA: [6], roseB: [9], roseC: [12, 0, 0, .92, .92] }], [.46, { root: [0, 0, 0, 1.02, 1.03], torso: [-4, 0, -8], head: [-12], collar: [0, 0, 0, 1.2, 1.24], armF: [22, 0, -12], vineF: [-24, 0, 0, 1.1, 1.16], armB: [-18, 0, -8], vineB: [22, 0, 0, 1.08, 1.14], core: [0, 0, -14, 1.25, 1.25], roseA: [-10, 0, 0, 1.05, 1.05], roseB: [-15, 0, 0, 1.08, 1.08], roseC: [-22, 0, 0, 1.18, 1.18], cape: [0, 0, 0, 1.03, 1.05] }], [.76, { root: [0, 0, 0, 1.01, 1.02], torso: [-3, 0, -6], head: [-9], collar: [0, 0, 0, 1.13, 1.16], armF: [17, 0, -9], vineF: [-18, 0, 0, 1.06, 1.1], armB: [-14, 0, -6], vineB: [16, 0, 0, 1.05, 1.1], core: [0, 0, -10, 1.16, 1.16], roseA: [-7], roseB: [-10], roseC: [-14, 0, 0, 1.1, 1.1] }], [1, {}]] },
      hurt: { hit: .1, dur: .6, keys: [[0, {}], [.18, { root: [-26, 0, -3], torso: [-9], head: [15], collar: [5, 0, 0, .95, .93], armF: [14], vineF: [22], armB: [20, -6, 10], vineB: [-18], core: [12, 0, 12, .84, .84], roseA: [-5], roseB: [-8], roseC: [-12, 0, 0, .9, .9], drift: [0, -24, 0, 1.12, 1.12] }], [.5, { root: [-14, 0, -1], torso: [-4], head: [6], armF: [6], armB: [8] }], [1, {}]] },
      /* 枯萎 */
      down: { hit: .5, dur: 1.7, keys: [[0, {}], [.4, { torso: [-8, 0, -6], head: [-14], collar: [0, 0, 0, 1.12, 1.12], armF: [20], armB: [-24], core: [0, 0, -60, 1.3, 1.3], roseC: [20, 0, 0, 1.2, 1.2] }], [1, { root: [0, 0, 0, 1.05, .74], torso: [30, 26, 70, .96, .92], head: [34, 6, 6], collar: [8, 0, 0, .72, .66], armF: [-34, 10, 20], vineF: [-46, 0, 0, 1, .7], armB: [44, -20, 30], vineB: [52, 0, 0, 1, .7], core: [40, 10, 170, .6, .6], roseA: [-14, 0, 0, .94, .9], roseB: [-22, 0, 0, .88, .82], roseC: [-30, 0, 0, .7, .66], drift: [0, 0, 60] }]] }
    },
    pal: { skin: '#f8e8ea', skin2: '#c9aed0', black: '#1c0b20', lace: '#34163c', gold: '#e0a84e', leaf: '#2f8452', leaf2: '#236a48', vine: '#2c6a4c', thorn: '#d09a86', hair: '#34123c', hair2: '#6c2050', lips: '#c0102e', heart: '#ff2a4c', glint: '#fff0ee', steel: '#7a90c4', steel2: '#4a5a8c' },
    parts: [
      { id: 'cape', pv: [556, 760], par: 'root', draw(g) {
        for (const [x, y, r, L, t] of [[260, 800, 164, 200, .5], [330, 910, 136, 170, .44], [860, 790, 18, 196, .42], [790, 906, 48, 170, .38], [190, 690, 196, 160, .56], [930, 676, -14, 160, .46]]) leaf(g, x, y, r, L, t);
        /* 沒能回家的英雄：插在荊棘裡的劍與頭盔 */
        g.at(92, 846, { r: 15 }, g => {
          g.s('steel', '#-15,-62 0,-66 0,176 -15,150', { cut: 'h5', lead: 3.8, t: .66 }); g.s('steel', '#0,-66 15,-62 15,150 0,176', { cut: 'h4', lead: 3.8, t: .42 }); g.s('gold', '-54,-78 -40,-66! 40,-66! 54,-78 46,-52 0,-46 -46,-52', { cut: 'v5', lead: 3.8, t: .56 }); g.s('hair2', '#-8,-66 8,-66 7,-124 -7,-124', { cut: 'h4', lead: 3.4, t: .5 }); g.circle('gold', 0, -136, 15, { cut: 'r6@0,-136', lead: 3.4, t: .6 }); g.gem('heart', 0, -60, 9, { lead: 2, glow: .5 });
        });
        g.at(1002, 926, { r: 12 }, g => {
          g.s('steel', '-52,-8 -40,-54 -4,-72 34,-56 50,-10 46,52! -46,54!', { cut: 'x34', lead: 4.6, t: .5 }); g.s('black', '#-40,-16 46,-18 42,2 6,4 6,40 -4,40 -4,4 -36,4', { lead: 3.4 }); g.s('steel', '#-6,-74 8,-74 8,-20 -4,-20', { cut: 'h3', lead: 3.4, t: .66 }); g.s('gold', '#-52,40 52,38 50,58 -52,60', { cut: 'v6', lead: 3.6, t: .5 }); for (const [x, y] of [[-26, 24], [-26, 14], [24, 24], [24, 14]]) g.circle('black', x, y, 3, { lead: 1, n: 6 }); smallRose(g, -30, -36, 26, .44);
        });
        vine(g, '330,914 236,992 130,968 84,906 122,860 168,884 150,934 104,938', 13, 5, 11, { thorn: 24, leaves: [[.4, 1, 54]] }); vine(g, '800,914 880,1000 980,994 1070,950 1078,880 1030,846 996,858', 13, 5, 11, { thorn: 24, leaves: [[.24, -1, 54], [.64, 1, 44]] });
      } },
      /* 心形的荊棘高領：拱窗、金邊與尖刺 */
      { id: 'collar', pv: [574, 372], par: 'torso', draw(g) {
        const n = 14, A = i => -92 + i * 184 / n, len = a => 200 + 132 * Math.exp(-Math.pow((Math.abs(a) - 46) / 25, 2)), q = (a, r) => [574 + Math.sin(a * RAD) * r * (a > 0 ? .87 : 1), 370 - Math.cos(a * RAD) * r];
        for (let i = 0; i < n; i++) {
          const a = A(i), b = A(i + 1), m = (a + b) / 2, L = len(m), La = len(a), Lb = len(b), p = (u, k) => q(lerp(a, b, u), lerp(La, Lb, u) * k), li = -m / 92 * .08, tip = [[0, .84], [.2, .93], [.5, .985], [.8, .93], [1, .84]], T = tip.map(([u, k]) => p(u, k)), I = tip.map(([u, k]) => p(u, k - .085));
          mesh(g, [p(0, .2), ...T, p(1, .2)], [
            [[p(0, .2), p(0, .44), p(.5, .4), p(1, .44), p(1, .2)], 'lace', .5 + li],
            [[p(0, .44), p(0, .62), p(.5, .57), p(1, .62), p(1, .44), p(.5, .4)], NIGHT[2], .46 + li + (i % 2 ? .08 : 0)],
            [[p(0, .62), I[0], I[1], I[2], p(.5, .57)], RED[2], .56 + li], [[p(.5, .57), I[2], I[3], I[4], p(1, .62)], RED[2], .42 + li],
            [[I[0], T[0], T[1], T[2], I[2], I[1]], 'gold', .62 + li], [[I[2], T[2], T[3], T[4], I[4], I[3]], 'gold', .5 + li]], { lead: 4, glow: .08 });
          const c = q(m, L * .72), d = (u, k) => { const z = q(m + u, L * k); return [z[0], z[1], 0]; }; g.s('heart', [[...q(m, L * .81), 1], d(1.9, .74), d(2.1, .69), d(0, .645), d(-2.1, .69), d(-1.9, .74)], { lead: 2.4, glow: .75, t: .6 }); g.circle('gold', ...q(m, L * .5), 4.5, { lead: 1.6, n: 6 });
        }
        for (let i = 0; i <= n; i++) { const a = A(i), L = len(a), p = q(a, 34), e = q(a, L * (i % 2 ? 1.0 : 1.1)); blade(g, p[0], p[1], e[0], e[1], 8, a > 0 ? 6 : -6, 'black', .58, { lead: 3.4 }); for (const [k, s] of [[.62, 1], [.8, -1]]) { const r = q(a, L * k); blade(g, r[0], r[1], r[0] + Math.cos(a * RAD) * s * 17 + Math.sin(a * RAD) * 14, r[1] + Math.sin(a * RAD) * s * 17 - Math.cos(a * RAD) * 14, 4.5, 0, 'thorn', .54, { lead: 2.2 }); } if (!(i % 2)) g.gem('heart', e[0], e[1], 10, { lead: 2.2, glow: .8 }); }
      } },
      /* 遠側手臂：掌心托著心臟 */
      { id: 'vineB', pv: [784, 470], par: 'armB', draw(g) { vine(g, '780,466 856,548 958,548 1036,466 1056,356 1010,288 956,310 962,360', 15, 5, 17, { thorn: 30, leaves: [[.3, 1, 60], [.62, -1, 54]] }); } },
      { id: 'armB', pv: [640, 386], par: 'torso', draw(g) {
        const M = (r, a) => [738 + Math.cos(a) * r, 462 + Math.sin(a) * r * .96]; for (const [a, r] of [[38, 88], [128, 90], [62, 112], [104, 116], [82, 126]]) petal(g, M, a * RAD, 18 * RAD, 10, r, { t: .32, lead: 3.6, n: 2, ln: 2, ramp: NIGHT });
        tube(g, '640,386 682,440 718,472 756,468 794,444', [30, 26, 22, 18, 14], 7, (i, j) => [i % 3 === 2 ? RED[1] : NIGHT[2], [.6, .46, .32][j]], { lead: 4.4 }); grid(g, '774,434 784,446 790,462', '788,424 800,438 806,456', 3, 1, i => ['gold', .54 + (i % 2 ? .08 : 0)], { lead: 3 });
        /* 手：掌心朝上 */
        finger(g, 816, 434, 824, 396, 7.5, 5, .7); g.s('skin', '798,436 816,424 846,424 860,432 850,448 820,456 804,452', { cut: 'x26', t: .56, lead: 3 }); finger(g, 844, 428, 884, 400, 7.5, 9, .66); finger(g, 846, 434, 894, 412, 7, 8, .6); finger(g, 842, 441, 890, 426, 6.5, 6, .54); finger(g, 834, 447, 876, 438, 6, 5, .48);
      } },
      { id: 'core', pv: [848, 326], par: 'armB', draw(g) {
        halo(g, 'heart', 848, 326, 104, .05);
        for (let i = 0; i < 12; i++) { const a = (i + .5) / 12 * TAU; blade(g, 848 + Math.cos(a) * 54, 324 + Math.sin(a) * 52, 848 + Math.cos(a) * (i % 2 ? 78 : 98), 324 + Math.sin(a) * (i % 2 ? 76 : 94), 4.5, 0, i % 2 ? 'gold' : 'glint', .5, { lead: 1.6, glow: .7, a: .9 }); }
        g.at(848, 326, { s: 1.26 }, g => { const L = [[0, -20], [-12, -34], [-28, -38], [-42, -28], [-46, -10], [-38, 10], [-22, 30], [0, 50]], Q = L.map(p => [-p[0], p[1]]), c1 = [-20, -8], c2 = [20, -8], c0 = [0, 8], Bt = L[7]; mesh(g, L.concat(Q.slice(1, -1).reverse()), [[[L[0], L[1], L[2], c1], 'heart', .76], [[L[2], L[3], L[4], c1], 'heart', .64], [[L[4], L[5], L[6], c1], 'heart', .46], [[L[6], Bt, c0, c1], 'heart', .4], [[L[0], c1, c0], 'glint', .44], [[Q[0], Q[1], Q[2], c2], 'heart', .6], [[Q[2], Q[3], Q[4], c2], 'heart', .44], [[Q[4], Q[5], Q[6], c2], 'heart', .32], [[Q[6], Bt, c0, c2], 'heart', .28], [[Q[0], c2, c0], 'heart', .58]], { lead: 4.2, inner: 2, glow: .9, jit: .03 }); g.s('glint', '-32,-26 -20,-30 -26,-16 -34,-14', { lead: 0, glow: 1, t: .9, a: .9 }); });
      } },
      /* 巨大的玫瑰禮服：由外而內三層，各自緩緩開合 */
      { id: 'body', pv: [556, 738], par: 'root', draw(g) { g.s(RED[0], Array.from({ length: 16 }, (_, i) => [...MR(216, i / 16 * TAU), 0]), { cut: 'x60', lead: 3, t: .5 }); ring(g, MR, [11, 200, 366, 8, 21], { t: .14, lead: 5, light: LIT(.13) }); ring(g, MR, [10, 150, 304, 26, 24], { t: .18, lead: 4.8, light: LIT(.13) }); } },
      { id: 'roseA', pv: RC, par: 'body', draw(g) { ring(g, MR, [8, 96, 236, 4, 29], { t: .24, lead: 4.6, light: LIT(.11) }); } },
      { id: 'roseB', pv: RC, par: 'roseA', draw(g) { ring(g, MR, [7, 56, 168, 30, 34], { t: .3, lead: 4.2, light: LIT(.1), glow: .12 }); } },
      { id: 'roseC', pv: RC, par: 'roseB', draw(g) { halo(g, 'heart', RC[0], RC[1], 112, .03); ring(g, MR, [5, 24, 106, 10, 44], { t: .38, lead: 3.8, n: 2, ln: 2, light: LIT(.08), glow: .3 }); heartOf(g, MR, 58, { t: .4, lead: 4.6, glow: .55 }); } },
      { id: 'torso', pv: [558, 540], par: 'body', draw(g) {
        grid(g, '512,484 558,496 606,484', '486,560 558,584 634,560', 6, 1, i => [NIGHT[2], .5 - i * .03], { lead: 4.6 });
        /* 馬甲：鯨骨直條、金縫線、黑蕾絲中片 */
        grid(g, '486,366 532,350 574,358 610,350 644,366', '510,490 558,502 608,490', 8, 3, (i, j) => [i > 2 && i < 6 ? (j % 2 ? 'lace' : 'black') : i % 2 ? RED[1] : RED[2], .56 - i * .03 - j * .04], { lead: 5, glow: .05 });
        g.ink('541,352 544,430 540,496', 4.4, { c: 'gold', taper: 'none' }); g.ink('612,352 596,430 582,498', 4.4, { c: 'gold', taper: 'none' }); for (let i = 0; i < 4; i++) { g.ink(`${545},${402 + i * 25} ${568 - i},${392 + i * 25} ${595 - i * 3},${402 + i * 25}`, 3, { c: 'gold', a: .95 }); g.gem('gold', 569 - i * 1.5, 402 + i * 25, 7.5, { lead: 1.8, glow: .35 }); }
        grid(g, '504,480 558,494 614,480', '502,500 558,515 616,500', 8, 1, i => ['gold', .6 - i * .03 + (i % 2 ? .08 : -.04)], { lead: 3.8 }); g.gem('heart', 558, 505, 15, { lead: 2.8, glow: .7 });
        /* 高領蕾絲與胸前的玫瑰 */
        grid(g, '546,292 576,302 606,290', '532,354 574,370 614,352', 5, 3, (i, j) => [(i + j) % 2 ? 'lace' : 'hair2', .52 - i * .03], { lead: 3.6 }); g.ink('545,293 576,304 607,291', 5, { c: 'gold', taper: 'none' }); smallRose(g, 574, 374, 31, .44);
      } },
      /* 腰際的花瓣：把她嵌進花裡 */
      { id: 'peplum', pv: [558, 500], par: 'torso', draw(g) { const M = (r, a) => [558 + Math.cos(a) * r * 1.12, 498 + Math.sin(a) * r]; for (const [a, r] of [[8, 104], [172, 108], [34, 112], [148, 118], [62, 114], [120, 120], [91, 126]]) petal(g, M, a * RAD, 19 * RAD, 22, r, { t: .36, lead: 4, n: 2, ln: 2, ramp: NIGHT, light: LIT(.08) }); } },
      { id: 'mantle', pv: [556, 500], par: 'torso', draw(g) {
        const M = x => (r, a) => [x + Math.cos(a) * r * 1.06, 372 + Math.sin(a) * r];
        for (const [x, list, k] of [[642, [[74, 80], [46, 88], [18, 86], [-12, 72]], .3], [494, [[106, 82], [136, 94], [166, 94], [196, 78]], .4]]) { for (const [a, r] of list) petal(g, M(x), a * RAD, 23 * RAD, 8, r, { t: k, lead: 3.8, n: 2, ln: 2, light: LIT(.06) }); for (const [a, r] of list) petal(g, M(x), (a + (x > 600 ? -12 : 14)) * RAD, 20 * RAD, 4, r * .58, { t: k + .08, lead: 3.2, n: 1, ln: 1, light: LIT(.06) }); g.gem('gold', x, 370, 14, { lead: 2.8, glow: .35 }); }
      } },
      { id: 'hair', pv: [570, 200], par: 'head', draw(g) {
        g.at(...HEAD, g => { g.s(['hair', 'hair', 'hair2'], '-20,-88 -72,-74 -92,-30 -84,24 -58,60 -30,40 -10,-20', { cut: 'x34', t: .46, lead: 4.6 }); g.s(['hair', 'hair2', 'hair'], '-70,-96 -112,-92 -134,-58 -120,-22 -84,-18 -58,-46', { cut: 'r7@-96,-56', t: .52, lead: 4.6 }); g.ink('-74,-62 -92,-76 -112,-62 -110,-44 -94,-40 -88,-54', 4, { c: 'hair2', taper: 'end' }); g.ink('-76,-40 -76,0 -62,40', 4, { c: 'hair2', taper: 'end' }); });
      } },
      { id: 'head', pv: [574, 300], par: 'torso', draw(g) {
        g.at(...HEAD, g => {
          /* 蒼白的玻璃臉：順著骨相切面 */
          const p = { a: [-46, -44], b: [-20, -58], c: [8, -66], d: [30, -56], e: [46, -40], f: [50, -14], h: [47, 22], i: [36, 54], j: [15, 80], k: [-12, 66], l: [-38, 40], m: [-49, 6], n: [14, -28], o: [-28, -18], q: [-10, 18], r: [14, 24], s: [28, 26], t: [-26, 32], u: [-6, 50], v: [30, 52] }, f = s => s.split('').map(k => p[k]);
          mesh(g, f('abcdefhijklm'), [[f('abcno'), 'skin', .66], [f('cdefn'), 'skin', .5], [f('aomm').slice(0, 3), 'skin', .6], [f('moqtl'), 'skin', .68], [f('onrq'), 'skin', .72], [f('nfhs'), 'skin2', .6], [f('nsr'), 'skin2', .66], [f('ltuk'), 'skin', .54], [f('qrsvut'), 'skin', .66], [f('shiv'), 'skin2', .56], [f('kuvij'), 'skin', .5]], { lead: 4.6, inner: 1.8, jit: .025 });
          g.s('skin2', '#16,0 26,23 17,30 11,27', { lead: 1.2, t: .5, inner: 0 }); g.ink('17,2 27,23 17,31', 2.4, { taper: 'start' });
          g.s('lips', '#-4,49 8,43~ 14,46 19,43~ 29,48 14,51', { lead: 2, t: .5 }); g.s('lips', '#-4,49 14,51 29,48 21,59~ 9,60~', { lead: 2, t: .66 }); g.s('glint', '8,53 15,54 11,57', { lead: 0, t: .8 });
          /* 黑蕾絲面罩：翼狀尖角、金邊 */
          const mk = g.s('black', '#-86,-58 -50,-44~ -20,-30~ 14,-22 38,-32~ 58,-46~ 76,-64 68,-28~ 52,10~ 34,14~ 20,2 6,14~ -26,24~ -54,10~ -70,-22~', { cut: 'r8@14,-8', t: .5, lead: 4 });
          g.on(mk, g => { for (const [x, y, k] of [[-12, -7, 1], [37, -10, .74]]) for (const r of [23, 31]) g.ink(Array.from({ length: 14 }, (_, i) => [x + Math.cos(i / 13 * TAU) * r * 1.25 * k, y + Math.sin(i / 13 * TAU) * r * .84, 0]), 2, { c: 'hair2', taper: 'none' }); });
          g.ink('#-84,-56 -50,-42~ -20,-28~ 14,-20 38,-30~ 58,-44~ 74,-61', 2.6, { c: 'gold', taper: 'none' }); g.ink('#-54,8 -26,21~ 6,11~ 20,0 34,11~ 52,7', 2.2, { c: 'gold', taper: 'none' });
          for (const [x, y] of [[-66, -40], [-50, -30], [-46, 6], [-28, 14], [-8, 12], [56, -32], [46, 3]]) g.circle('gold', x, y, 2.3, { lead: 1, n: 6, t: .6 }); g.gem('heart', 15, -24, 9, { lead: 2, glow: .85 });
          g.s('lace', '-36,-12! -14,-21 11,-8! -4,4 -24,4', { lead: 2, t: .5 }); g.eye(-12, -7, 18, 8, 'heart', { r: 9, px: .16, lead: 2 }); g.ink('-36,-16 -14,-22 9,-9', 4.4, { taper: 'end' });
          g.s('lace', '25,-10! 38,-21 53,-15! 45,2 32,2', { lead: 1.8, t: .5 }); g.eye(38, -9, 11.5, 6.6, 'heart', { r: -10, px: .14, lead: 1.8 }); g.ink('25,-9 38,-21 55,-17', 4, { taper: 'start' });
          /* 血淚 */ g.s('heart', '-14,3! -9,14 -10,26 -16,30 -21,25 -20,14', { lead: 2, glow: .9, t: .6 }); g.circle('heart', -17, 40, 3, { lead: 1.2, glow: .9, n: 8 });
          /* 額髮、鬢邊捲絲 */
          g.s('hair', '12,-62! -10,-60 -36,-46 -50,-18 -52,16! -74,-10 -78,-58 -42,-98 14,-106 56,-88 68,-52 54,-24! 46,-48 30,-60', { cut: 'x30', t: .48, lead: 4.6 }); g.s('hair2', '-62,-44 -30,-80 14,-90! 0,-74 -30,-58 -52,-24!', { cut: 'v3', t: .54, lead: 2.6 }); g.s('hair2', '24,-92! 52,-74 62,-46! 44,-62 26,-70', { t: .46, lead: 2.4 });
          g.ink('-52,10 -58,34 -50,54 -58,74 -70,72 -68,60', 8, { taper: 'end' }); g.ink('-52,12 -57,34 -50,54 -58,72', 3.4, { c: 'hair2', taper: 'end' });
        });
      } },
      { id: 'crown', pv: [580, 130], par: 'head', draw(g) {
        g.at(...HEAD, g => {
          for (const [x, y, u, v, w] of [[-62, -74, -100, -124, 8], [-42, -90, -64, -148, 9], [-16, -100, -26, -162, 10], [12, -104, 14, -174, 12], [38, -98, 54, -158, 10], [60, -82, 90, -136, 9], [-52, -82, -70, -112, 6], [-2, -102, -4, -136, 6], [26, -102, 34, -134, 6]]) { blade(g, x, y, u, v, w, 0, 'gold', .56, { lead: 3 }); }
          for (const c0 of ['-80,-58 -52,-94 -6,-98 30,-110 66,-80 74,-54', '-82,-68 -44,-80 -10,-110 34,-96 60,-96 76,-64']) { const c = walk(c0, 14); c.forEach((q, i) => { if (i % 2) { const s = i % 4 === 1 ? 1 : -1; blade(g, q.x, q.y, q.x - q.ty * s * 17 + q.tx * 8, q.y + q.tx * s * 17 + q.ty * 8, 4, 0, 'thorn', .5, { lead: 2.2 }); } }); const A = c.map(q => [q.x + q.ty * 5, q.y - q.tx * 5, 0]), B = c.map(q => [q.x - q.ty * 5, q.y + q.tx * 5, 0]); grid(g, A, B, 8, 1, i => ['vine', .54 + (i % 2 ? .1 : -.06)], { lead: 3 }); }
          leaf(g, -80, -72, 200, 40, .5); leaf(g, -66, -58, 128, 34, .5); smallRose(g, -58, -80, 30, .44); smallRose(g, 14, -110, 23, .52); smallRose(g, 64, -76, 18, .42);
        });
      } },
      { id: 'vineF', pv: [322, 442], par: 'armF', draw(g) { vine(g, '350,452 300,436 236,500 140,494 70,410 60,300 116,222 178,246 170,302 134,300', 15, 5, 19, { thorn: 30, from: 4, leaves: [[.3, -1, 60], [.52, 1, 62], [.7, -1, 50]] }); } },
      { id: 'armF', pv: [494, 388], par: 'torso', draw(g) {
        const M = (r, a) => [384 + Math.cos(a) * r, 460 + Math.sin(a) * r * .98]; for (const [a, r] of [[36, 90], [140, 104], [60, 122], [118, 134], [89, 146]]) petal(g, M, a * RAD, 18 * RAD, 12, r, { t: .36, lead: 4, n: 2, ln: 2, ramp: NIGHT, light: LIT(.05) });
        tube(g, '494,388 450,440 408,470 364,460 326,436', [33, 28, 23, 19, 15], 7, (i, j) => [i % 3 === 2 ? RED[1] : NIGHT[2], [.4, .54, .66][j]], { lead: 4.6 }); grid(g, '352,440 340,456 334,474', '334,430 324,446 318,464', 3, 1, i => ['gold', .58 + (i % 2 ? .08 : 0)], { lead: 3.2 });
        /* 手：握住藤鞭 */
        g.s('skin', '330,430 312,414 288,414 276,428 282,446 304,456 324,456', { cut: 'x26', t: .6, lead: 3.2 }); for (let i = 0; i < 4; i++) finger(g, 318 - i * 11.5, 420 - i * 1.5 + (i === 3 ? 3 : 0), 312 - i * 12, 454 - i * 1.5, 7, 5, .7 - i * .04); finger(g, 322, 420, 286, 408, 7, 5, .74);
      } },
      { id: 'drift', pv: [556, 500], par: 'root', draw(g) {
        for (const [x, y, r, s, t] of [[214, 596, 40, 1.7, .46], [60, 566, -50, 1.4, .4], [262, 296, 160, 1.5, .5], [392, 74, 30, 1.2, .54], [952, 190, 70, 1.5, .48], [1056, 566, -20, 1.6, .4], [772, 60, 200, 1.2, .5], [196, 130, 80, 1.6, .44]]) { const M = (q, a) => { const c = Math.cos(a + r * RAD), z = Math.sin(a + r * RAD); return [x + c * q * s, y + z * q * s * .82]; }; petal(g, M, 0, 40 * RAD, 0, 34, { t, lead: 2.8, n: 2, ln: 2, glow: .2 }); }
      } },
    ]
  });
})(globalThis.G);
