/* 首領・凜冬院長 賽拉芬 — 他祈禱了一場不會有人死去的冬天。六口冰棺在他背後張開，像熾天使的六翼 */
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
  const mesh = (g, outline, cells, o) => {
    o = o || {}; const f = p => g.tf ? g.tf([p[0], p[1], 0]) : p, R = g.R, H = g.fig.h, jit = o.jit == null ? .07 : o.jit, poly = outline.map(f);
    const cs = cells.map(([p, c, t]) => { const q = p.map(f), m = geo.centroid(q); return { q, c: m, hex: g.col(typeof c === 'function' ? c(m[0], m[1], R) : c), t: G.clamp((t == null ? .5 : t) + R.range(-jit, jit) + (R.chance(.07) ? .1 : 0) + (.46 - m[1] / H) * .2, .05, .98), hj: R.range(-.04, .04), nx: R.range(-.6, .6), ny: R.range(-.6, .6) }; });
    const op = { k: 's', poly, cells: cs, bb: geo.bbox(poly), lead: o.lead == null ? 4 : o.lead, inner: o.inner == null ? 1.8 : o.inner, glow: o.glow || 0, a: o.a == null ? 1 : o.a, scale: null, clip: g.clipTo };
    g.ops.push(op); return op;
  };
  /* 兩條曲線之間的布褶，下襬可參差 */
  const drape = (g, A, B, n, m, fn, o) => {
    o = o || {}; const a = walk(A, n), b = walk(B, n), c = o.mid ? walk(o.mid, n) : null, R = g.R, cells = [], hem = [], w = o.wob == null ? .3 : o.wob;
    const at = (i, v) => { const p = a[i], q = b[i]; if (!c) return [lerp(p.x, q.x, v), lerp(p.y, q.y, v)]; const r = c[i], cx = 2 * r.x - (p.x + q.x) / 2, cy = 2 * r.y - (p.y + q.y) / 2, u = 1 - v; return [u * u * p.x + 2 * u * v * cx + v * v * q.x, u * u * p.y + 2 * u * v * cy + v * v * q.y]; };
    for (let i = 0; i < n; i++) {
      const cut = [0]; for (let j = 1; j < m; j++) cut.push((j + R.range(-w, w)) / m); cut.push(1);
      const sl = cut.map((v, j) => j && j < m ? R.range(-w, w) * .33 / m : 0), h = o.hem ? o.hem(i, R) : 0;
      for (let j = 0; j < m; j++) {
        const L0 = cut[j] + sl[j], L1 = cut[j + 1] + sl[j + 1], R0 = cut[j] - sl[j], R1 = cut[j + 1] - sl[j + 1], p = [at(i, L0), at(i + 1, R0), at(i + 1, (R0 + R1) / 2), at(i + 1, R1)];
        if (j === m - 1 && h) { const e = at(i, 1), f = at(i + 1, 1), k = R.range(.35, .65); p.push([lerp(e[0], f[0], k), lerp(e[1], f[1], k) + h]); }
        p.push(at(i, L1), at(i, (L0 + L1) / 2)); cells.push([p, ...fn(i, j, (i + .5) / n, (cut[j] + cut[j + 1]) / 2)]);
        if (j === m - 1) { hem.push(at(i, 1)); if (h) hem.push(p[4]); }
      }
    }
    const top = [], rt = [], lf = []; for (let i = 0; i <= n; i++) top.push(at(i, 0)); for (let j = 1; j <= m * 2; j++) { rt.push(at(n, j / m / 2)); lf.push(at(0, j / m / 2)); }
    return mesh(g, top.concat(rt, hem.reverse(), lf.reverse().slice(1)), cells, o);
  };
  const grid = (g, A, B, n, fn, o) => { const a = walk(A, n), b = walk(B, n), cells = []; for (let i = 0; i < n; i++) cells.push([[[a[i].x, a[i].y], [a[i + 1].x, a[i + 1].y], [b[i + 1].x, b[i + 1].y], [b[i].x, b[i].y]], ...fn(i)]); return mesh(g, a.map(p => [p.x, p.y]).concat(b.map(p => [p.x, p.y]).reverse()), cells, o); };
  const trim = (g, c, A, B, n, t, o) => drape(g, A, B, n, 1, i => [c, t + (i % 2 ? .08 : -.06)], Object.assign({ lead: 3.6 }, o));
  const halo = (g, c, x, y, r, a, o) => { const k = o && o.k || 10; for (let i = 0; i < k; i++) g.circle(c, x, y, r * (1 - i / k * .92), Object.assign({ n: 20, lead: 0, vol: 0, jit: 0, a: (a || .035) * (.3 + i / k * 1.7), glow: .2, t: .6 }, o)); };
  /* 冰稜：一亮一暗兩個切面 */
  const blade = (g, x0, y0, x1, y1, w, b, c, t, o) => {
    const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, A = [], B = [], M = [], n = 3;
    for (let i = 0; i <= n; i++) { const k = i / n, e = Math.sin(k * Math.PI) * b, h = w * (k < .3 ? 1 : Math.pow((1 - k) / .7, .9)), px = x0 + dx * k + nx * e, py = y0 + dy * k + ny * e; A.push([px - nx * h, py - ny * h]); B.push([px + nx * h, py + ny * h]); M.push([px + nx * h * .1, py + ny * h * .1]); }
    const lit = nx * .5 + ny * .85 > 0 ? 1 : -1; return mesh(g, A.concat(B.slice(0, -1).reverse()), [[A.concat(M.slice(0, -1).reverse()), c, t + .15 * lit], [M.concat(B.slice(0, -1).reverse()), c, t - .15 * lit]], Object.assign({ lead: 3, inner: 1.4, jit: .03, glow: .06 }, o));
  };
  /* 沿著一條邊垂下的冰柱 */
  const icicles = (g, path, n, L, w, o) => { o = o || {}; const N = Math.round(n * 1.45), p = walk(path, N * 2), R = g.R, S = [], K = [1, .36, .62, .28, .82, .46, .3]; for (let i = 0; i < N; i++) S.push([p[i * 2 + 1], K[i % 7] * R.range(.86, 1.14)]); S.sort((a, b) => a[1] - b[1]); for (const [q, k] of S) blade(g, q.x, q.y - 3, q.x + (o.lean || 0) * k, q.y + L * 1.18 * k, w * (.42 + k * .34), 0, o.c || R.pick(['ice', 'ice', 'white', 'ice2']), o.t || .56, { lead: 2.4, glow: o.glow == null ? .08 : o.glow }); };
  const finger = (g, x0, y0, x1, y1, w, b, t) => {
    const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, A = [], B = []; for (let i = 0; i <= 4; i++) { const k = i / 4, e = Math.sin(k * Math.PI * .8) * b, h = w * (1 - k * .42) * (i === 2 ? 1.12 : 1) * (i === 4 ? .45 : 1), px = x0 + dx * k + nx * e, py = y0 + dy * k + ny * e; A.push([px - nx * h, py - ny * h, 0]); B.push([px + nx * h, py + ny * h, 0]); }
    g.s('skin', A.concat(B.reverse()), { cut: 'x' + l * .5, t, lead: 2.8, inner: 1.2 });
  };
  const arch = (w0, w1, L, d) => { const Y = L - 1.5 * w1, w = w1 - d, a = [[-(w0 - d), -d, 1], [-w, -Y, 1]]; for (let i = 1; i <= 6; i++) { const t = i / 6 * Math.PI / 3; a.push([w - Math.cos(t) * 2 * w, -Y - Math.sin(t) * 1.732 * w, 1]); } return a.concat(a.slice(0, -1).reverse().map(p => [-p[0], p[1], 1])); };
  /* 冰裡的修士：腳在原點，身高 100 */
  const monk = (g, o) => {
    o = o || {}; g.s(o.c || 'cowl', '#-19,0 -25,-38~ -20,-62~ 20,-62~ 25,-38~ 19,0', { cut: 'v4', t: .5, lead: 2.6 }); g.s(o.c || 'cowl', '#-19,-56 -22,-80~ 0,-106 22,-80~ 19,-56 0,-50', { cut: 'v2', t: .4, lead: 2.8 });
    g.s('skin', '0,-93 10,-84 10,-72 0,-61 -10,-72 -10,-84', { cut: '0', t: .7, lead: 2.2, glow: .2 }); g.ink('-8,-79 -5,-76.5 -1.6,-78.5', 1.7, { taper: 'none' }); g.ink('1.6,-78.5 5,-76.5 8,-79', 1.7, { taper: 'none' }); g.s('deep', '-2.4,-69 0,-71 2.4,-69 0,-65.5', { lead: 0, t: .2 });
    g.s(o.c || 'cowl', '#-24,-44 -5,-36 -5,-26 -20,-28', { t: .66, lead: 2 }); g.s(o.c || 'cowl', '#24,-44 5,-36 5,-26 20,-28', { t: .56, lead: 2 }); g.s('skin', '#-5,-30 0,-54 0,-30', { t: .74, lead: 1.8 }); g.s('skin', '#5,-30 0,-54 0,-30', { t: .5, lead: 1.8 });
  };
  /* 冰棺：底部在原點、朝 -y 伸出，外框是厚冰 */
  const coffin = (g, ox, oy, ang, r0, L, W, dim) => {
    const S = Math.sin(ang * RAD), C = Math.cos(ang * RAD), P = (u, v) => [ox + u * C + v * S, oy + u * S - v * C]; dim = dim || 0;
    g.at(ox + r0 * S, oy - r0 * C, { r: ang }, g => {
      const O = k => [[-.27, 0], [-.4, .34], [-.5, .68], [-.33, .9], [0, 1], [.33, .9], [.5, .68], [.4, .34], [.27, 0]].map(([u, v]) => [u * (W - k * 2), v === 0 ? -k : -v * L + (v > .95 ? k * 1.5 : v > .8 ? k * .8 : 0)]), A = O(0), B = O(13), cells = [];
      const fill = g.s('ice3', B.map(p => [p[0], p[1], 1]), { cut: 'r9@0,' + (-L * .72) + '+x58', lead: 3.4, t: .5 - dim, vol: .4, glow: .3, hexFn: (x, y) => { const d = Math.hypot(x - ox - (r0 + L * .74) * S, y - oy + (r0 + L * .74) * C) / L; return d < .2 ? '#9fe4ff' : d < .36 ? '#5cb4ee' : d < .56 ? '#3a7cc8' : '#28549c'; } });
      g.at(0, -L * .05, { sx: W * .0148, sy: L * .0078 }, g => monk(g));
      g.on(fill, g => { g.s('white', `#${-W * .5},${-L * .5} ${W * .1},${-L * .86} ${W * .22},${-L * .8} ${-W * .5},${-L * .36}`, { lead: 0, a: .2, t: .9, glow: .3 }); g.s('white', `#${-W * .5},${-L * .3} ${W * .5},${-L * .62} ${W * .5},${-L * .58} ${-W * .5},${-L * .24}`, { lead: 0, a: .16, t: .9, glow: .3 }); });
      for (let i = 0; i < 9; i++) { const a = A[i], b = A[(i + 1) % 9], c = B[(i + 1) % 9], d = B[i], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 62)); for (let j = 0; j < n; j++) { const e = (p, q, k) => [lerp(p[0], q[0], k), lerp(p[1], q[1], k)]; cells.push([[e(a, b, j / n), e(a, b, (j + 1) / n), e(d, c, (j + 1) / n), e(d, c, j / n)], (i + j) % 3 ? 'ice' : 'white', .6 - i * .025 - dim]); } } mesh(g, A.concat([A[0]], [B[0]], B.slice().reverse()), cells, { lead: 4.2, inner: 2, glow: .16 });
    });
    /* 棺沿的冰柱永遠朝下；棺首長出冰稜 */
    const s = ang < 0 ? -1 : 1; for (let i = 0; i < 5; i++) { const k = .18 + i * .15, u = s * W * lerp(.32, .48, Math.min(1, k / .68)), p = P(u, r0 + L * k); if (Math.abs(ang) > 40) blade(g, p[0], p[1] - 4, p[0], p[1] + (i % 2 ? 58 : 34), 8, 0, 'ice', .56 - dim, { lead: 2.6, glow: .2 }); }
    for (const [d, l] of [[-24, 30], [22, 34], [0, 52]]) { const p = P(d * .5, r0 + L * .97), q = [p[0] + Math.sin((ang + d) * RAD) * l, p[1] - Math.cos((ang + d) * RAD) * l]; blade(g, p[0], p[1], q[0], q[1], 9, 0, 'white', .56 - dim, { lead: 2.8, glow: .3 }); }
  };
  /* 袍上的冰龕 */
  const niche = (g, x, y, w, h, r, t) => g.at(x, y, { r: r || 0 }, g => {
    const A = arch(w, w, h, 0), B = arch(w - 3, w, h, 10), n = A.length, cells = []; g.s('ice2', B, { cut: 'r8@0,' + (-h * .56), lead: 3, t: t, vol: 0, glow: .5, hexFn: (a, b) => b > y - h * .3 ? '#2f74c4' : b > y - h * .62 ? '#7fd4ff' : '#4aa4e4' });
    g.at(0, -11, { sx: w * .031, sy: (h - 24) / 128 }, g => monk(g, { c: 'cowl2' })); g.s('white', `#${-w + 12},${-h * .3} ${w * .1},${-h * .86} ${w * .3},${-h * .8} ${-w + 12},${-h * .14}`, { lead: 0, a: .16, t: .9, glow: .3 });
    for (let i = 0; i < n - 1; i++) cells.push([[A[i], A[i + 1], B[i + 1], B[i]], 'gold', .62 - i / n * .22 + (i % 2 ? .05 : -.05)]); mesh(g, A.concat(B.slice().reverse()), cells, { lead: 4, inner: 1.8 });
  });
  /* 凍在冰裡、只露出臉的修士 */
  const frozen = (g, x, y, s, r) => g.at(x, y, { s, r: r || 0 }, g => {
    g.s(['ice2', 'ice3', 'ice2'], '#-40,-20 -22,-52 14,-56 42,-30 46,14 22,50 -18,52 -44,22', { cut: 'r8@2,-4', lead: 4, t: .54, glow: .34 }); g.s('cowl2', '#-24,26 -29,-8~ -4,-42 25,-10~ 24,26 0,36~', { cut: 'v2', t: .4, lead: 3 });
    g.s('skin', '0,-24 14,-14 15,4 8,20 0,25 -8,20 -15,4 -14,-14', { cut: 'v2+h2', t: .68, lead: 2.6, glow: .25 }); g.ink('-12,-4 -7,0 -2,-3', 2.4, { taper: 'none' }); g.ink('2,-3 7,0 12,-4', 2.4, { taper: 'none' }); g.s('deep', '0,8 3.6,12 0,18 -3.6,12', { lead: 1.4, t: .2 });
  });
  const flake = (g, x, y, r, t) => { for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + .3, c = Math.cos(a), s = Math.sin(a); g.s(i % 2 ? 'ice' : 'white', [[x, y, 1], [x + c * r * .5 - s * r * .2, y + s * r * .5 + c * r * .2, 1], [x + c * r, y + s * r, 1], [x + c * r * .5 + s * r * .2, y + s * r * .5 - c * r * .2, 1]], { lead: 1.8, inner: 1, t: t || .62, glow: .5 }); } };
  const cross = (g, x, y, s, c) => g.at(x, y, { s }, g => g.s(c || 'gold', '#-6,-6 -9,-30 9,-30 6,-6 24,-9 24,9 6,6 10,46 -10,46 -6,6 -24,9 -24,-9', { cut: '0', lead: 3 / s, t: .62 }));

  const BACK = [560, 420], HEAD = [706, 338, { s: 1.3, r: 7 }];
  G.figure('abbot', {
    w: 1150, h: 1040, gy: 1010, top: 24, rig: 'float', crop: [548, 118, 330, 330],
    idle: { root: { dy: 5, sp: .9 }, body: { r: .5, sy: .006, sp: .9 }, wingF: { r: 1.6, sp: .9, ph: .4 }, wingF2: { r: 1.2, sp: .9, ph: .8 }, wingF3: { r: 1.2, sp: .9, ph: 1.2 }, wingB: { r: -1.6, sp: .9, ph: .6 }, wingB2: { r: -1.2, sp: .9, ph: 1 }, wingB3: { r: -1.2, sp: .9, ph: 1.4 }, head: { r: 1.6, sp: .9, ph: .9 }, jaw: { r: 1.4, sy: .012, sp: .9, ph: 1.8 }, dial: { r: 1.2, sp: .5 }, armF: { r: 1, sp: .9, ph: .5 }, armB: { r: 1.4, sp: .9, ph: 1.3 }, bell: { r: 5, sp: 1.3, ph: .6 }, core: { sx: .12, sy: .12, sp: 2 }, drift: { dy: 14, r: 1.4, sp: .6 } },
    acts: {
      /* 冰鐘先盪向身後，再整口甩向前方 */
      attack: { hit: .5, dur: 1.15, keys: [[0, {}], [.34, { root: [-18, 0, -2], body: [-4], head: [5], armB: [16, -10, 6], bell: [44], armF: [-3], wingF: [6], wingB: [-6] }], [.5, { root: [58, 0, 3], body: [6], head: [-6], armB: [-20, 34, -4], bell: [-74, 0, 0, 1.08, 1.12], armF: [5], wingF: [-8], wingB: [8], jaw: [4] }], [.68, { root: [52, 0, 3], body: [5], head: [-5], armB: [-14, 28, 0], bell: [-40], armF: [4], wingF: [-5], wingB: [5] }], [1, { bell: [6] }]] },
      /* 牧杖頓地，六翼齊張 */
      heavy: { hit: .55, dur: 1.4, keys: [[0, {}], [.38, { root: [-14, -10, -2, .99, 1.02], body: [-5], head: [-10], armF: [8, 6, -64], core: [0, 0, 0, 1.6, 1.6], armB: [10], bell: [30], wingF: [10], wingB: [-10] }], [.55, { root: [30, 6, 2, 1.03, .96], body: [6], head: [8], armF: [-4, 0, 26], core: [0, 0, 0, 2.8, 2.8], armB: [-16, 18, 0], bell: [-46], wingF: [-14], wingF2: [-9], wingF3: [-6], wingB: [14], wingB2: [9], wingB3: [6], jaw: [6, 0, 6, 1, 1.05] }], [.78, { root: [26, 4, 2, 1.02, .98], body: [5], head: [6], armF: [-3, 0, 20], core: [0, 0, 0, 2, 2], armB: [-10, 12, 0], bell: [18], wingF: [-10], wingF2: [-6], wingF3: [-4], wingB: [10], wingB2: [6], wingB3: [4] }], [1, {}]] },
      /* 誦經：仰首張口，棺翼展開，鐘聲響起 */
      cast: { hit: .52, dur: 1.4, keys: [[0, {}], [.34, { root: [-4, 4, 0, 1.01, .98], body: [3], head: [10], armF: [3, 0, 14], core: [0, 0, 0, .6, .6], armB: [6], bell: [26], wingF: [10], wingF2: [5], wingB: [-10], wingB2: [-5] }], [.52, { root: [10, -8, 1, 1, 1.03], body: [-4], head: [-13, 4, -6], jaw: [9, 0, 12, 1.04, 1.06], dial: [30, 0, 0, 1.14, 1.14], armF: [-3, 0, -46], core: [0, 0, 0, 3, 3], armB: [-10, 6, -8], bell: [-36], wingF: [-13], wingF2: [-9], wingF3: [-7], wingB: [13], wingB2: [9], wingB3: [7] }], [.76, { root: [8, -6, 1, 1, 1.02], body: [-3], head: [-11, 3, -5], jaw: [7, 0, 9, 1.03, 1.04], dial: [36, 0, 0, 1.09, 1.09], armF: [-3, 0, -40], core: [0, 0, 0, 2.2, 2.2], armB: [-8, 5, -6], bell: [28], wingF: [-10], wingF2: [-7], wingF3: [-5], wingB: [10], wingB2: [7], wingB3: [5] }], [1, {}]] },
      buff: { hit: .46, dur: 1.2, keys: [[0, {}], [.22, { root: [0, 6, 0, 1.01, .97], head: [9], wingF: [12], wingB: [-12], bell: [14] }], [.46, { root: [0, -10, 0, 1.01, 1.04], body: [-2], head: [-9], jaw: [5, 0, 7], dial: [-24, 0, 0, 1.22, 1.22], armF: [-2, 0, -26], core: [0, 0, 0, 2.2, 2.2], armB: [-12], bell: [-22], wingF: [-16, 0, 0, 1.05, 1.05], wingF2: [-9], wingF3: [-8], wingB: [16, 0, 0, 1.05, 1.05], wingB2: [9], wingB3: [8] }], [.76, { root: [0, -8, 0, 1, 1.03], head: [-7], dial: [-18, 0, 0, 1.14, 1.14], armF: [-2, 0, -20], core: [0, 0, 0, 1.7, 1.7], armB: [-9], bell: [14], wingF: [-12, 0, 0, 1.03, 1.03], wingF2: [-7], wingF3: [-6], wingB: [12, 0, 0, 1.03, 1.03], wingB2: [7], wingB3: [6] }], [1, {}]] },
      hurt: { hit: .1, dur: .65, keys: [[0, {}], [.18, { root: [-22, 0, -3], body: [-4], head: [13, -4, 4], jaw: [-6], armF: [4], armB: [12], bell: [38], wingF: [9], wingF2: [5], wingB: [-9], wingB2: [-5], core: [0, 0, 0, .7, .7], dial: [-12] }], [.5, { root: [-12, 0, -1], head: [6], armB: [5], bell: [-22], wingF: [4], wingB: [-4] }], [1, {}]] },
      /* 鐘落地，棺翼垂下，禱告終於停了 */
      down: { hit: .5, dur: 1.8, keys: [[0, {}], [.36, { root: [-10, 0, -2], body: [-4], head: [-16], jaw: [8, 0, 10], wingF: [-14], wingB: [14], core: [0, 0, 0, 2.6, 2.6], bell: [-20] }], [1, { root: [0, 0, 0, 1.03, .84], body: [5], head: [26, 14, 34], jaw: [-8], dial: [60, 0, 0, .8, .8], armF: [-9, -20, 40], core: [0, 0, 0, .2, .2], armB: [16, 0, 40], bell: [6, 10, 128], wingF: [-34], wingF2: [-22], wingF3: [-16], wingB: [34], wingB2: [18], wingB3: [14] }]] }
    },
    pal: { ice: '#b4e6ff', ice2: '#5cb0ea', ice3: '#2f6cb8', deep: '#122a58', white: '#f0fbff', robe: '#382c78', robe2: '#221c50', violet: '#573a9e', cowl: '#3a2a68', cowl2: '#2a2150', stole: '#9c2458', gold: '#c49a4c', skin: '#a6cbe2', skin2: '#4c74a8', bronze: '#8a6a3a' },
    parts: [
      { id: 'wingB', pv: BACK, par: 'body', draw(g) { coffin(g, ...BACK, 82, 70, 356, 128, .1); } },
      { id: 'wingB2', pv: BACK, par: 'wingB', draw(g) { coffin(g, ...BACK, 60, 70, 382, 134, .07); } },
      { id: 'wingB3', pv: BACK, par: 'wingB2', draw(g) { coffin(g, ...BACK, 37, 70, 392, 136, .04); } },
      { id: 'wingF', pv: BACK, par: 'body', draw(g) { coffin(g, ...BACK, -73, 60, 326, 132, .02); } },
      { id: 'wingF2', pv: BACK, par: 'wingF', draw(g) { coffin(g, ...BACK, -47, 60, 362, 138, 0); } },
      { id: 'wingF3', pv: BACK, par: 'wingF2', draw(g) { coffin(g, ...BACK, -21, 60, 356, 140, 0); } },
      /* 停在午夜的鐘面，成了他的聖輪 */
      { id: 'dial', pv: [690, 268], par: 'head', draw(g) {
        g.at(688, 262, {}, g => { g.circle('deep', 0, 0, 142, { n: 24, cut: 'r12@0,0', lead: 4, t: .46 }); const n = 24, A = [], B = [], cells = []; for (let i = 0; i <= n; i++) { const a = i / n * TAU; A.push([Math.cos(a) * 146, Math.sin(a) * 146]); B.push([Math.cos(a) * 126, Math.sin(a) * 126]); } for (let i = 0; i < n; i++) cells.push([[A[i], A[i + 1], B[i + 1], B[i]], i % 2 ? 'gold' : 'bronze', .56 - Math.sin((i / n) * TAU + .8) * .1]); mesh(g, A.concat(B.reverse()), cells, { lead: 3.8 });
          for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, c = Math.cos(a), s = Math.sin(a), l = i % 3 ? 178 : 200; blade(g, c * 146, s * 146, c * l, s * l, i % 3 ? 8 : 11, 0, 'ice', .58, { lead: 2.8, glow: .35 }); g.gem(i % 3 ? 'ice' : 'white', c * 112, s * 112, i % 3 ? 6 : 10, { lead: 2, glow: .5 }); } });
      } },
      { id: 'legB', pv: [540, 900], par: 'root', draw(g) { halo(g, 'ice2', 520, 984, 330, .016, { ry: .16 }); } },
      { id: 'body', pv: [540, 980], par: 'root', draw(g) {
        /* 結冰的長袍：布褶往下漸漸凍成冰 */
        drape(g, '392,352 470,288 570,286 660,344 726,440', '150,936 330,986 520,1000 720,986 880,930', 15, 7, (i, j, u, v) => [v > .88 ? (i % 2 ? 'ice2' : 'ice') : v > .74 ? (i % 2 ? 'ice3' : 'violet') : i % 3 === 1 ? 'violet' : i % 3 ? 'robe' : 'robe2', .56 - u * .16 + (i % 2 ? .07 : -.05) + (v > .74 ? .04 : 0)], { mid: '262,660 380,690 520,700 680,690 800,650', hem: (i, R) => R.range(6, 26), lead: 5.2 });
        icicles(g, '164,940 330,992 520,1004 720,990 868,936', 17, 40, 12);
      } },
      { id: 'reliquary', pv: [540, 980], par: 'body', draw(g) {
        niche(g, 262, 934, 46, 178, 9, .5); niche(g, 382, 962, 49, 196, 5, .56); niche(g, 706, 958, 47, 188, -6, .5); niche(g, 812, 926, 41, 164, -11, .42);
        frozen(g, 474, 712, 1.06, 4); frozen(g, 744, 698, .98, -8); frozen(g, 322, 742, .86, 14);
      } },
      { id: 'stole', pv: [640, 470], par: 'body', draw(g) {
        drape(g, '608,470 694,478', '500,966 612,972', 3, 8, (i, j) => ['stole', .5 + (i === 1 ? .1 : i ? -.08 : 0) - (j % 2) * .05], { mid: '574,720 668,730', wob: .2, lead: 4.4 }); for (const [A, B] of [['594,470 548,720 486,964', '609,471 563,721 501,966'], ['693,478 658,730 611,972', '708,480 672,731 626,974']]) grid(g, A, B, 15, i => ['gold', .58 + (i % 2 ? .1 : -.05)], { lead: 3.6 });
        for (let i = 0; i < 4; i++) cross(g, lerp(640, 566, i / 3) + 4, 630 + i * 92, 1, 'gold'); icicles(g, '490,966 556,970 620,972', 5, 44, 11);
      } },
      { id: 'cape', pv: [560, 330], par: 'body', draw(g) {
        /* 駝背上的冰稜 */
        for (const [x, y, u, v, w] of [[372, 420, 312, 382, 14], [384, 384, 330, 320, 17], [410, 350, 372, 272, 18], [448, 322, 424, 238, 19], [496, 300, 486, 222, 18], [544, 292, 552, 232, 15], [396, 366, 346, 306, 10], [470, 312, 456, 254, 10]]) blade(g, x, y, u, v, w, 0, 'ice', .56, { lead: 4, glow: .25 });
        drape(g, '424,336 490,288 568,286 640,322 694,392', '306,520 420,604 560,632 690,596 762,500', 13, 3, (i, j, u, v) => [i % 4 === 1 ? 'violet' : i % 4 === 3 ? 'robe2' : 'robe', .62 - u * .2 - v * .06 + (i % 4 === 1 ? .06 : 0)], { mid: '344,420 440,444 566,450 676,440 740,430', wob: .42, lead: 5.2 });
        trim(g, 'gold', '312,500 424,582 560,609 686,575 756,482', '303,526 420,610 560,638 692,602 766,504', 15, .56, { lead: 4.4 }); icicles(g, '306,526 420,608 560,636 690,600 760,508', 14, 50, 12);
        for (const [x, y] of [[404, 470], [486, 508], [570, 522], [650, 504]]) cross(g, x, y, .62, 'gold');
      } },
      /* 遠側手臂垂著冰鐘 */
      { id: 'armB', pv: [716, 440], par: 'body', draw(g) {
        g.s('deep', '898,424 926,470 918,540 890,600 850,640! 862,540!', { cut: 'x44', t: .22, lead: 4 }); grid(g, '900,420 936,470 928,548 898,612 852,652', '896,428 924,472 916,542 888,602 850,638', 7, i => ['gold', .5 + (i % 2 ? .08 : -.05)], { lead: 3.4 });
        drape(g, '672,396 676,470 712,560', '902,420 878,480 862,560 850,646', 6, 4, (i, j, u, v) => [i % 3 === 0 ? 'violet' : i % 3 === 1 ? 'robe' : 'robe2', .54 - u * .12 - v * .05], { mid: '788,396 780,480 780,612', wob: .4, lead: 5 }); trim(g, 'gold', '900,420 876,480 860,560 848,646', '888,416 862,478 846,556 834,636', 8, .54, { lead: 4 }); icicles(g, '716,564 780,614 850,648', 6, 46, 12);
        /* 手 */
        g.s('skin', '886,420 916,410 944,420 950,444 930,462 900,456', { cut: 'x26', t: .5, lead: 3.6 }); finger(g, 924, 416, 958, 446, 9, -8, .62); finger(g, 936, 428, 962, 464, 8.5, -7, .54); finger(g, 928, 440, 948, 476, 8, -6, .5); finger(g, 912, 446, 930, 482, 7.5, -5, .46);
      } },
      { id: 'bell', pv: [940, 456], par: 'armB', draw(g) {
        for (let i = 0; i < 5; i++) { if (i & 1) g.s('gold', `#934,${462 + i * 19} 946,${462 + i * 19} 946,${486 + i * 19} 934,${486 + i * 19}`, { lead: 2.8, t: .5 }); else { g.circle('gold', 940, 474 + i * 19, 14, { n: 10, rx: .8, ry: 1.2, lead: 3, t: .6 }); g.circle('deep', 940, 474 + i * 19, 6, { n: 8, rx: .8, ry: 1.4, lead: 1.6, t: .3 }); } }
        /* 鐘：上窄下闊，內藏冷光 */
        const prof = [[0, 44], [.1, 62], [.26, 74], [.44, 82], [.62, 92], [.78, 108], [.9, 128], [1, 136]], T = 582, Hh = 232, wAt = v => { let i = 0; while (i < prof.length - 2 && prof[i + 1][0] < v) i++; const a = prof[i], b = prof[i + 1]; return lerp(a[1], b[1], (v - a[0]) / (b[0] - a[0])); };
        const at = (u, v) => [940 + u * wAt(v), T + v * Hh + (1 - u * u) * 12 * (.4 + v)], cells = [], vs = [0, .1, .24, .42, .58, .72, .82, .92, 1], us = [-1, -.72, -.3, .2, .64, 1], L = [], Q = [], bot = [];
        g.s('deep', '#806,812 830,832 940,848 1050,832 1074,812 940,796', { cut: 'v6', t: .24, lead: 4 }); g.s('ice2', '940,790 962,822 954,856 940,866 926,856 918,822', { cut: 'x26', lead: 4, t: .6, glow: .8 });
        for (let j = 0; j < 8; j++) for (let i = 0; i < 5; i++) { const band = j === 1 || j === 6; cells.push([[at(us[i], vs[j]), at((us[i] + us[i + 1]) / 2, vs[j]), at(us[i + 1], vs[j]), at(us[i + 1], vs[j + 1]), at((us[i] + us[i + 1]) / 2, vs[j + 1]), at(us[i], vs[j + 1])], band ? 'gold' : i === 1 ? (j % 2 ? 'ice' : 'white') : (i + j) % 3 ? 'ice2' : i > 2 ? 'ice3' : 'ice', (band ? .58 : .54) + [-.02, .12, .02, -.08, -.16][i]]); }
        for (const v of vs) { L.push(at(-1, v)); Q.push(at(1, v)); } for (let i = 1; i < 10; i++) bot.push(at(-1 + i * .2, 1)); const top = []; for (let i = 1; i < 6; i++) top.push(at(1 - i / 3, 0));
        const b = mesh(g, L.concat(bot, Q.reverse(), top), cells, { lead: 5, inner: 2.2, glow: .06 }); g.s('gold', '918,584! 916,560 930,546 950,546 964,560 962,584!', { cut: 'v3', lead: 4, t: .6 });
        /* 鐘面的禱告之臉與裂紋 */
        g.at(934, 690, { s: 1.16 }, g => { g.s('ice3', '#-26,30 -32,-8~ 0,-48 32,-8~ 26,30 0,42~', { cut: 'v2', lead: 3.4, t: .44, glow: .2 }); g.s('white', '0,-27 16,-15 17,6 8,24 0,30 -8,24 -17,6 -16,-15', { cut: 'v2+h2', t: .58, lead: 3, glow: .35 }); g.ink('-13,-4 -7,1 -2,-3', 3, { taper: 'none' }); g.ink('2,-3 7,1 13,-4', 3, { taper: 'none' }); g.s('deep', '0,9 5,14 0,23 -5,14', { lead: 1.6, t: .2 }); });
        g.ink('880,800 888,770 876,744 890,716', 5, { c: 'white', glow: 1 }); g.ink('888,770 900,758', 4, { c: 'white', glow: 1 }); icicles(g, '810,818 870,838 940,846 1010,838 1068,818', 9, 54, 12);
      } },
      { id: 'hood', pv: [640, 400], par: 'body', draw(g) {
        g.s('robe2', '596,420 584,340 612,262 672,232 720,252 700,330 716,420 700,476 640,480', { cut: 'x52', t: .46, lead: 5 }); g.s('violet', '#604,404 592,340~ 618,272~ 668,246 654,300~ 640,360~ 652,430 640,456', { cut: 'h5', t: .6, lead: 4 });
      } },
      { id: 'head', pv: [664, 410], par: 'body', draw(g) {
        g.at(...HEAD, g => {
          /* 枯瘦的臉：眼窩深陷、顴骨高聳、鷹鉤鼻 */
          const p = { a: [-46, -64], b: [-4, -70], c: [40, -68], d: [57, -40], e: [59, -4], f: [55, 26], h: [40, 66], i: [10, 86], j: [-22, 70], k: [-42, 34], l: [-52, -14], m: [15, -30], n: [-32, -30], o: [-40, 10], q: [-14, 20], r: [15, 34], s: [38, 30], t: [50, 10], u: [-16, 52], v: [28, 56], w: [8, -48] }, f = s => s.split('').map(k => p[k]);
          mesh(g, f('abcdefhijkl'), [[f('abwn'), 'skin', .66], [f('bcdmw'), 'skin', .52], [f('nwm'), 'skin2', .56], [f('anl'), 'skin2', .5], [f('lno'), 'skin2', .4], [f('nmrqo'), 'skin', .7], [f('mdets'), 'skin2', .5], [f('msr'), 'skin', .54], [f('loqk'), 'skin', .74], [f('kquj'), 'skin2', .24], [f('qrvu'), 'skin', .56], [f('stef'), 'skin', .46], [f('sfhv'), 'skin2', .22], [f('rsv'), 'skin2', .5], [f('juvhi'), 'skin2', .4]], { lead: 4, inner: 1.6, jit: .02 });
          for (const [x, y, w, h] of [[-10, -6, 28, 20], [39, -8, 18, 16]]) { g.s('deep', [[x - w, y + 1, 0], [x - w * .5, y - h * .85, 0], [x + w * .5, y - h * .8, 0], [x + w, y - 1, 0], [x + w * .5, y + h * .95, 0], [x - w * .45, y + h * .9, 0]], { cut: 'r6@' + x + ',' + y, t: .1, lead: 4 }); halo(g, 'ice2', x + 1, y + 1, w * .95, .08); g.s('white', [[x - w * .5, y - 1, 0], [x - w * .1, y - h * .3, 0], [x + w * .5, y - h * .14, 0], [x + w * .34, y + h * .34, 0], [x - w * .2, y + h * .38, 0]], { lead: 2, glow: 1, t: .96 }); }
          /* 眼下的霜痕 */
          blade(g, -10, 11, -16, 44, 4, 0, 'white', .7, { lead: 2, glow: .5 }); blade(g, 42, 6, 46, 32, 3, 0, 'white', .6, { lead: 1.8, glow: .5 });
          g.s('skin', '#15,-24 23,-24 31,2~ 42,20~ 41,31 29,38 17,34 19,8~', { cut: 'h3', t: .74, lead: 3.4 }); g.s('skin2', '#25,-20 32,3~ 43,21~ 42,32 31,38 29,24~', { lead: 2.2, t: .3 }); g.ink('18,34 22,29 28,32', 2.4, { taper: 'both' });
          for (const q of ['-40,-52 -18,-56 6,-54', '-38,-44 -16,-47 4,-45', '-46,2 -54,10', '-44,-6 -54,-4']) g.ink(q, 2.2, { taper: 'both' }); g.ink('-16,22 -24,34 -20,50', 3, { taper: 'end' });
          /* 冰霜的長眉 */
          blade(g, 12, -21, -74, -46, 12, -9, 'white', .62, { lead: 3 }); blade(g, 4, -30, -52, -62, 6, -5, 'ice', .6, { lead: 2.4 }); blade(g, 27, -21, 88, -46, 10, 7, 'white', .5, { lead: 3 });
        });
      } },
      /* 結冰的長鬚：誦經時隨下顎開合 */
      { id: 'jaw', pv: [716, 400], par: 'head', draw(g) {
        g.at(...HEAD, g => {
          g.s('ice2', '#-44,30 -20,58 34,60 54,32 60,90 40,140 -30,150 -54,90', { cut: 'x40', t: .34, lead: 3.6 });
          const S = [[-50, 6, -76, 122, 13, 8], [58, 12, 80, 116, 11, -7], [-44, 24, -62, 186, 16, 9], [54, 30, 66, 178, 14, -7], [-30, 44, -40, 250, 18, 7], [42, 48, 46, 240, 16, -6], [-10, 58, -14, 310, 20, 5], [26, 58, 22, 290, 19, -3], [8, 58, 4, 228, 15, 0]];
          S.forEach(([x, y, u, v, w, b], i) => { const n = 6, A = [], B = [], C = [], dx = u - x, dy = v - y; for (let k = 0; k <= n; k++) { const t = k / n, e = Math.sin(t * Math.PI) * b + Math.sin(t * 7 + i) * 3, h = w * (t < .2 ? .34 + t * 3.3 : Math.pow((1 - t) / .8, .8)); A.push([x + dx * t - h + e, y + dy * t]); B.push([x + dx * t + h + e, y + dy * t]); C.push([x + dx * t - h * .1 + e, y + dy * t + (k && k < n ? 6 : 0)]); } const cells = []; for (let k = 0; k < n; k++) { cells.push([[A[k], C[k], C[k + 1], A[k + 1]], (k + i) % 3 ? 'ice' : 'white', .7 - k * .02 - i % 2 * .05]); cells.push([[C[k], B[k], B[k + 1], C[k + 1]], (k + i) % 3 ? 'ice2' : 'ice', .52 - k * .02 - i % 2 * .06]); } mesh(g, A.concat(B.reverse()), cells, { lead: 3.4, inner: 1.6, glow: .06 }); });
          g.s('deep', '#-2,53 18,48 38,52 31,68 8,71', { t: .12, lead: 3 });
        });
      } },
      { id: 'brow', pv: [664, 410], par: 'head', draw(g) {
        g.at(...HEAD, g => {
          blade(g, 12, 47, -28, 98, 7, 8, 'ice', .6, { lead: 2.6 }); blade(g, 36, 47, 56, 94, 6, -7, 'ice', .5, { lead: 2.6 }); blade(g, 20, 42, -50, 70, 11, 13, 'white', .66, { lead: 3 }); blade(g, 30, 42, 68, 70, 9, -11, 'white', .54, { lead: 3 });
          /* 冰柱主教冠 */
          const M = (A, B, n, c, t) => { const a = walk(A, n), b = walk(B, n), cells = []; for (let i = 0; i < n; i++) { const p = [a[i].x, a[i].y], q = [a[i + 1].x, a[i + 1].y], r = [b[i + 1].x, b[i + 1].y], s = [b[i].x, b[i].y], m1 = [lerp(p[0], s[0], .5 + (i % 2 ? .1 : -.08)), lerp(p[1], s[1], .5 + (i % 2 ? .1 : -.08))], m2 = [lerp(q[0], r[0], .5 + (i % 2 ? .1 : -.08)), lerp(q[1], r[1], .5 + (i % 2 ? .1 : -.08))]; cells.push([[p, q, m2, m1], i === 1 ? 'white' : i % 3 === 2 ? 'ice2' : c, t + .08 - i * .035], [[m1, m2, r, s], i === 2 ? 'white' : i % 3 === 0 ? 'ice2' : c, t - .02 - i * .035]); } return mesh(g, a.map(p => [p.x, p.y]).concat(b.map(p => [p.x, p.y]).reverse()), cells, { lead: 4.6, inner: 2, glow: .05 }); };
          M('#-70,-64 -90,-112~ -64,-172 -24,-226 10,-180 26,-130', '#-66,-58 -40,-60 -10,-62 10,-64 22,-66 26,-68', 6, 'ice3', .46);
          for (const [x, y, u, v, w] of [[-70, -116, -112, -176, 11], [-50, -148, -88, -226, 13], [-26, -174, -46, -240, 11], [0, -202, -2, -258, 12], [24, -178, 40, -243, 11], [48, -152, 80, -226, 12], [66, -114, 108, -166, 10]]) blade(g, x, y, u, v, w, 0, 'white', .52, { lead: 3, glow: .12 });
          M('#-60,-62 -80,-118~ -58,-160 0,-228 56,-166 76,-124~ 66,-72', '#-60,-60 -40,-64 -18,-67 4,-69 26,-71 46,-72 66,-70', 7, 'ice', .56);
          g.s('gold', '#-7,-72 15,-74 13,-206 1,-220 -9,-204', { cut: 'h6', t: .58, lead: 3.8 }); g.s('gold', '#-64,-70 -20,-76~ 24,-79~ 72,-78 70,-54 24,-55~ -20,-52~ -62,-46', { cut: 'v7', t: .6, lead: 4.2 }); g.s('gold', '#-48,-158 -6,-162 -6,-144 -54,-140', { cut: 'v2', t: .6, lead: 3.4 }); g.s('gold', '#14,-163 54,-160 60,-142 14,-145', { cut: 'v2', t: .48, lead: 3.4 });
          g.gem('stole', 4, -154, 18, { lead: 3.2, glow: .6 }); for (const [x, y] of [[-42, -61], [4, -65], [48, -67]]) g.gem('stole', x, y, 9, { lead: 2.4, glow: .5 });
          icicles(g, '#-62,-48 -34,-51', 3, 24, 6); icicles(g, '#36,-56 70,-56', 3, 20, 6);
        });
      } },
      /* 近側手臂握著冰晶牧杖 */
      { id: 'staff', pv: [152, 520], par: 'armF', draw(g) {
        for (const [x, y, u, v, k] of [[148, 330, 98, 286, 11], [152, 380, 204, 334, 10], [154, 730, 106, 690, 10], [158, 790, 206, 748, 10], [160, 890, 118, 858, 9]]) blade(g, x, y, u, v, k, 0, 'ice', .56, { lead: 3 });
        const A = walk('146,214 150,420 156,640 164,1000', 13), w = 11, L = A.map(p => [p.x - w, p.y]), Q = A.map(p => [p.x + w, p.y]), cells = []; for (let i = 0; i < 13; i++) { const m = [A[i].x + 1, A[i].y], k = [A[i + 1].x + 1, A[i + 1].y]; cells.push([[L[i], m, k, L[i + 1]], i % 4 === 1 ? 'gold' : 'ice', .66], [[m, Q[i], Q[i + 1], k], i % 4 === 1 ? 'gold' : 'ice2', .44]); } mesh(g, L.concat(Q.reverse()), cells, { lead: 4.4, glow: .12 }); blade(g, 164, 992, 166, 1022, 11, 0, 'white', .5);
        /* 牧杖彎頭：由大至小的冰晶螺旋 */
        const pts = [[146, 236], [140, 196], ...[...Array(15)].map((_, i) => { const a = (180 + i * 30) * RAD, r = 76 - i * 4; return [152 + Math.cos(a) * r, 128 + Math.sin(a) * r]; })], n = pts.length - 1, o1 = [], o2 = [], cs = []; pts.forEach((q, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, h = 17 - i * .75; o1.push([q[0] + (b[1] - a[1]) / l * h, q[1] - (b[0] - a[0]) / l * h]); o2.push([q[0] - (b[1] - a[1]) / l * h, q[1] + (b[0] - a[0]) / l * h]); });
        for (let i = 3; i < 13; i += 1) { const q = pts[i], a = Math.atan2(q[1] - 128, q[0] - 152), l = i % 2 ? 40 : 24; if (i < 11) blade(g, q[0] + Math.cos(a) * 8, q[1] + Math.sin(a) * 8, q[0] + Math.cos(a) * (14 + l), q[1] + Math.sin(a) * (14 + l), 9, 0, 'white', .56, { lead: 3, glow: .3 }); }
        for (let i = 0; i < n; i++) cs.push([[o1[i], o1[i + 1], o2[i + 1], o2[i]], i % 3 === 0 ? 'gold' : i % 3 === 1 ? 'ice' : 'white', .62 - Math.min(1, i / n) * .1]); mesh(g, o1.concat(o2.reverse()), cs, { lead: 4.4, inner: 2, glow: .25 }); g.s('gold', '#128,222 170,220 166,250 134,252', { cut: 'v3', lead: 4, t: .58 });
      } },
      { id: 'core', pv: [150, 128], par: 'staff', draw(g) { halo(g, 'ice2', 150, 128, 84, .026, { k: 26, n: 30 }); flake(g, 150, 128, 30, .74); g.circle('white', 150, 128, 9, { lead: 2, glow: 1, t: .95 }); } },
      { id: 'armF', pv: [420, 400], par: 'body', draw(g) {
        g.s('deep', '224,490 184,540 176,620 196,700 252,748! 244,600!', { cut: 'x44', t: .24, lead: 4 }); grid(g, '220,484 174,538 164,622 186,708 250,760', '226,492 187,542 178,620 198,696 252,746', 9, i => ['gold', .6 + (i % 2 ? .08 : -.05)], { lead: 3.4 });
        drape(g, '416,338 462,424 450,540', '220,484 236,560 246,650 252,750', 7, 4, (i, j, u, v) => [i % 3 === 0 ? 'violet' : i % 3 === 1 ? 'robe' : 'robe2', .66 - u * .16 - v * .04], { mid: '326,398 344,490 346,646', wob: .4, lead: 5.2 }); grid(g, '414,336 460,424 448,542', '426,330 474,424 462,548', 8, i => ['gold', .6 + (i % 2 ? .08 : -.05)], { lead: 3.6 });
        trim(g, 'gold', '222,482 238,560 248,650 254,752', '238,476 254,556 264,646 268,738', 9, .6, { lead: 4.4 }); icicles(g, '262,744 330,668 400,600 446,546', 8, 58, 13);
        /* 枯骨般的手 */
        g.s('skin', '212,494 182,488 152,496 144,520 160,546 194,552 214,532', { cut: 'x28', t: .62, lead: 3.8 }); for (let i = 0; i < 4; i++) finger(g, 168 - i * 1.5, 496 + i * 15, 130 - i * 1.5, 512 + i * 14, 9 - i * .4, -7, .72 - i * .05); finger(g, 176, 494, 164, 456, 8.5, 5, .7);
      } },
      { id: 'drift', pv: [560, 560], par: 'root', draw(g) { for (const [x, y, r] of [[58, 348, 24], [262, 52, 17], [1086, 300, 26], [1010, 96, 18], [54, 706, 19], [1108, 604, 17], [1056, 952, 22], [96, 916, 15]]) flake(g, x, y, r); } },
    ]
  });
})(globalThis.G);
