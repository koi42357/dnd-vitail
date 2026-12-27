/* 首領・孢子聖母 — 她不覺得自己在吃人，她覺得自己在把大家接回同一個夢裡。菌褶是她的光輪，傘是她的冠冕與裙襬 */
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
  const drape = (g, A, B, n, m, fn, o) => {
    o = o || {}; const a = Array.isArray(A) ? A : walk(A, n), b = Array.isArray(B) ? B : walk(B, n), c = o.mid ? walk(o.mid, n) : null, R = g.R, cells = [], hem = [], w = o.wob == null ? .3 : o.wob;
    const at = (i, v) => { const p = a[i], q = b[i]; if (!c) return [lerp(p.x, q.x, v), lerp(p.y, q.y, v)]; const r = c[i], cx = 2 * r.x - (p.x + q.x) / 2, cy = 2 * r.y - (p.y + q.y) / 2, u = 1 - v; return [u * u * p.x + 2 * u * v * cx + v * v * q.x, u * u * p.y + 2 * u * v * cy + v * v * q.y]; };
    for (let i = 0; i < n; i++) {
      const cut = [0]; for (let j = 1; j < m; j++) cut.push((j + R.range(-w, w)) / m); cut.push(1);
      const sl = cut.map((v, j) => j && j < m ? R.range(-w, w) * .33 / m : 0), h = o.hem ? o.hem(i, R) : 0;
      for (let j = 0; j < m; j++) {
        const L0 = cut[j] + sl[j], L1 = cut[j + 1] + sl[j + 1], R0 = cut[j] - sl[j], R1 = cut[j + 1] - sl[j + 1], p = [at(i, L0), at(i + 1, R0), at(i + 1, (R0 + R1) / 2), at(i + 1, R1)];
        if (j === m - 1 && h) { const e = at(i, 1), f = at(i + 1, 1); p.push([lerp(e[0], f[0], .78), lerp(e[1], f[1], .78) + h * .8], [lerp(e[0], f[0], .5), lerp(e[1], f[1], .5) + h], [lerp(e[0], f[0], .22), lerp(e[1], f[1], .22) + h * .8]); }
        p.push(at(i, L1), at(i, (L0 + L1) / 2)); cells.push([p, ...fn(i, j, (i + .5) / n, (cut[j] + cut[j + 1]) / 2)]);
        if (j === m - 1) { hem.push(at(i, 1)); if (h) hem.push(p[6], p[5], p[4]); }
      }
    }
    const top = [], rt = [], lf = []; for (let i = 0; i <= n; i++) top.push(at(i, 0)); for (let j = 1; j <= m * 2; j++) { rt.push(at(n, j / m / 2)); lf.push(at(0, j / m / 2)); }
    return mesh(g, top.concat(rt, hem.reverse(), lf.reverse().slice(1)), cells, o);
  };
  const tube = (g, path, w, n, fn, o) => {
    o = o || {}; const rows = o.rows || [-1, -.1, 1], c = walk(path, n * 2), W = k => { const x = k * (w.length - 1), i = Math.min(w.length - 2, Math.floor(x)); return lerp(w[i], w[i + 1], G.smooth(x - i)); };
    const at = (i, r) => { const p = c[i], h = W(p.k); return [p.x - p.ty * r * h, p.y + p.tx * r * h]; }, cells = [], L = [], Q = []; for (let i = 0; i <= n * 2; i++) { L.push(at(i, -1)); Q.push(at(i, 1)); }
    for (let i = 0; i < n; i++) for (let j = 0; j < rows.length - 1; j++) { const a = i * 2, r0 = rows[j], r1 = rows[j + 1]; cells.push([[at(a, r0), at(a + 1, r0), at(a + 2, r0), at(a + 2, r1), at(a + 1, r1), at(a, r1)], ...fn(i, j, (i + .5) / n)]); }
    return mesh(g, L.concat(Q.reverse()), cells, o);
  };
  const halo = (g, c, x, y, r, a, o) => { const n = o && o.k || 12; for (let i = 0; i < n; i++) g.circle(c, x, y, r * (1 - i / n), Object.assign({ n: 24, lead: 0, vol: 0, jit: 0, a: (a || .03) * (.4 + i / n * 1.6), glow: .2, t: .6 }, o)); };
  const finger = (g, x0, y0, x1, y1, w, b, t, c) => {
    const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, A = [], B = []; for (let i = 0; i <= 4; i++) { const k = i / 4, e = Math.sin(k * Math.PI * .8) * b, h = w * (1 - k * .42) * (i === 4 ? .5 : 1), px = x0 + dx * k + nx * e, py = y0 + dy * k + ny * e; A.push([px - nx * h, py - ny * h, 0]); B.push([px + nx * h, py + ny * h, 0]); }
    g.s(c || 'flesh', A.concat(B.reverse()), { cut: '0', t, lead: 2.6, inner: 1.2 });
  };
  /* 菇傘：c={x,y,rx,ry,drop}，drop>0 為俯視（傘緣前側下垂），<0 為仰視。回傳 P(經度°, 緯度0~1) */
  const cap = (g, c, n, vs, fn, o) => {
    o = o || {}; const R = g.R, P = (a, v) => { const s = Math.sin(v * Math.PI / 2), q = Math.cos(v * Math.PI / 2), w = 1 + (c.wob || .02) * Math.sin(a * RAD * 6 + (c.seed || 0)) * v; return [c.x + Math.sin(a * RAD) * c.rx * s * w, c.y - c.ry * q + Math.cos(a * RAD) * c.drop * Math.pow(v, 1.6) + (c.wave || 0) * Math.sin(a * RAD * (c.k || 7) + (c.seed || 0)) * Math.pow(v, 5)]; };
    const A = i => -90 + 180 * i / n, off = []; for (let i = 0; i < n; i++) off.push(vs.map((v, j) => j && j < vs.length - 2 ? R.range(-.035, .035) : 0)); const cells = [];
    for (let i = 0; i < n; i++) for (let j = 0; j < vs.length - 1; j++) { const a = A(i), b = A(i + 1), v0 = vs[j] + off[i][j], v1 = vs[j + 1] + off[i][j + 1], q = [P(a, v0)]; if (v0 > .001) q.push(P((a + b) / 2, v0), P(b, v0)); for (let k = 1; k <= 2; k++) q.push(P(b, lerp(v0, v1, k / 2))); q.push(P(lerp(b, a, .33), v1), P(lerp(b, a, .67), v1), P(a, v1), P(a, lerp(v1, v0, .5))); cells.push([q, ...fn(i, j, (i + .5) / n, (v0 + v1) / 2)]); }
    const out = [], v0 = vs[0]; for (let k = 0; k <= 10; k++) out.push(P(-90, lerp(1, v0, k / 10))); for (let i = 1; i < n * 2; i++) if (v0 > .001) out.push(P(-90 + 90 * i / n, v0)); for (let k = 0; k <= 10; k++) out.push(P(90, lerp(v0, 1, k / 10))); for (let i = n * 3 - 1; i > 0; i--) out.push(P(-90 + 60 * i / n, 1));
    mesh(g, out, cells, Object.assign({ lead: 4.6, inner: 2 }, o)); return P;
  };
  /* 傘面上的眼睛 */
  const eye = (g, x, y, r, c, o) => {
    o = o || {}; const px = o.px == null ? .3 : o.px, py = o.py == null ? .12 : o.py, k = o.sq || .78; g.circle(o.ring || 'deep', x, y, r * 1.32, { n: 16, ry: k * 1.04, lead: 3.6, t: .4, cut: 'r9@' + x + ',' + y }); g.circle('white', x, y, r, { n: 16, ry: k, lead: 2.6, t: .84, glow: .35 });
    g.circle(c, x + r * px, y + r * py, r * .62, { n: 14, ry: Math.min(1, k * 1.12), lead: 2.4, t: .56, glow: .85, cut: 'r8@' + (x + r * px) + ',' + (y + r * py) }); g.circle('deep', x + r * (px + .05), y + r * py, r * .27, { n: 10, ry: 1.18, lead: 0, t: .1 }); g.circle('white', x + r * (px - .17), y + r * (py - .2), r * .13, { n: 7, lead: 0, glow: 1, t: 1 });
  };
  /* 眼皮：k=遮住的比例；另成部件，施法時一起掀開 */
  const lid = (g, x, y, r, c, k, t) => { const q = .82, n = 7, U = [], D = []; for (let i = 0; i <= n; i++) { const a = Math.PI * (1 + i / n), cx = Math.cos(a), sy = Math.sin(a); U.push([x + cx * r * 1.3, y + sy * r * 1.3 * q, 0]); D.push([x + cx * r * 1.3, y + (cx * cx * .25 - 1 + k * 1.75) * r * q * Math.sqrt(1 - cx * cx * .96), 0]); } g.s(c, U.concat(D.reverse()), { cut: 'v3', lead: 3.4, t: t || .54 }); };
  /* 蕾絲菌裙：半透明底＋交錯的亮色網線 */
  const lace = (g, A, B, n, m, o) => {
    o = o || {}; const a = walk(A, n), b = walk(B, n), c = o.mid ? walk(o.mid, n) : null, at = (u, v) => { const x = G.clamp(u, 0, n), i = Math.min(n - 1, Math.floor(x)), k = x - i, f = q => [lerp(q[i].x, q[i + 1].x, k), lerp(q[i].y, q[i + 1].y, k)], p = f(a), r = f(b); if (!c) return [lerp(p[0], r[0], v), lerp(p[1], r[1], v)]; const s = f(c), w = 1 - v, cx = 2 * s[0] - (p[0] + r[0]) / 2, cy = 2 * s[1] - (p[1] + r[1]) / 2; return [w * w * p[0] + 2 * w * v * cx + v * v * r[0], w * w * p[1] + 2 * w * v * cy + v * v * r[1]]; };
    const cells = [], H = [], T = []; for (let j = 0; j < m; j++) for (let i = j % 2 ? 0 : -.5; i < n; i++) { const u0 = Math.max(0, i), u1 = Math.min(n, i + 1), um = G.clamp(i + .5, 0, n), v0 = j / m, v1 = (j + 1) / m; if (u1 - u0 > .2) cells.push([[at(um, Math.max(0, v0 - .35 / m)), at(u1, v0 + .25 / m), at(u1, v1 - .1 / m), at(um, Math.min(1, v1 + .3 / m)), at(u0, v1 - .1 / m), at(u0, v0 + .25 / m)], (i * 2 + j * 3) % 7 < 1 ? 'violet2' : o.c || 'veil', .46 + (o.dt || 0) - v0 * .06]); }
    for (let i = 0; i <= n * 2; i++) { T.push(at(i / 2, 0)); H.push(at(i / 2, 1)); } mesh(g, T.concat(H.reverse()), cells, { lead: 3.4, inner: 2.6, a: o.a || .82, glow: .1 });
    for (let j = 0; j < m; j++) { const p = []; for (let i = 0; i <= n * 2; i++) p.push([...at(i / 2, (j + ((i + j) % 2 ? 1 : .06)) / m), 0]); g.ink(p, 3.2, { c: 'cream', taper: 'none', glow: .3, a: .95 }); }
    for (let i = 0; i <= n; i++) { const p = at(i, 1); g.circle('gold', p[0], p[1] + 5, 6, { n: 8, lead: 2, glow: .6, t: .6 }); }
  };
  /* 發光觸絲：鞭身、光珠、末端菌囊 */
  const tendril = (g, path, w, n, o) => {
    o = o || {}; const p = walk(path, n); tube(g, path, w, n, (i, j) => [i % 4 === 2 ? 'cyan' : j ? 'violet' : 'violet2', [.62, .4][j]], { lead: o.lead || 4 }); g.ink(path, Math.max(2.4, w[0] * .3), { c: 'cyan', glow: .9, taper: 'end' });
    for (let i = 2; i < n; i += o.step || 3) { const q = p[i], r = Math.max(4, w[0] * .62 * (1 - q.k * .3)); g.circle('cyan', q.x, q.y, r, { n: 9, lead: 2.6, glow: .85, t: .62 }); }
    const e = p[n]; if (o.bulb) { halo(g, 'cyan', e.x, e.y, o.bulb * 1.9, .05); g.circle('cyan', e.x, e.y, o.bulb, { n: 12, cut: 'r7@' + e.x + ',' + e.y, lead: 3.4, glow: .8, t: .6 }); g.circle('white', e.x - o.bulb * .25, e.y - o.bulb * .3, o.bulb * .3, { n: 8, lead: 0, glow: 1, t: .9 }); }
  };
  /* 小菇；face 會有一張睡著的臉 */
  const shroom = (g, x, y, s, r, c1, c2, o) => g.at(x, y, { s, r: r || 0 }, g => {
    o = o || {}; const h = o.h || 46; tube(g, `0,4 ${-4},${-h * .5} 0,${-h}`, [15, 11, 12], 3, (i, j) => ['flesh', [.66, .44][j]], { lead: 3.4 / s }); g.s('deep', [[-30, -h + 2, 0], [0, -h - 8, 0], [30, -h + 2, 0], [0, -h + 11, 0]], { cut: 'v7', lead: 2.6 / s, t: .5 });
    cap(g, { x: 0, y: -h + 2, rx: 36, ry: 40, drop: -7, wob: .03 }, 5, [0, .5, .86, 1], (i, j, u) => [j === 2 ? c2 : c1, .64 - u * .26 - j * .02], { lead: 3.8 / s, inner: 1.6, glow: .14 }); for (const [a, v, q] of [[-36, .55, 5], [14, .42, 4], [40, .72, 4]]) { const z = Math.sin(v * Math.PI / 2); g.circle('white', Math.sin(a * RAD) * 36 * z, -h - 38 * Math.cos(v * Math.PI / 2) - 5 * v, q, { n: 7, lead: 1.8 / s, glow: .7, t: .7 }); }
    if (o.face) { g.ink(`-8,${-h * .56} -4.5,${-h * .5} -1,${-h * .55}`, 2, { taper: 'none' }); g.ink(`3,${-h * .55} 6.5,${-h * .5} 10,${-h * .56}`, 2, { taper: 'none' }); g.ink(`-1,${-h * .34} 2,${-h * .3} 5,${-h * .34}`, 1.8, { taper: 'none' }); }
  });
  const root = (g, path, w, n, t, o) => { tube(g, path, w, n, (i, j) => [i % 3 === 1 ? 'violet' : 'root', [.62, .42][j] + (t || 0)], Object.assign({ lead: 4.6 }, o)); g.ink(path, 3.6, { c: 'cyan', glow: .8, taper: 'end', a: .95 }); };

  /* 三層菇傘的幾何與各自的眼睛 */
  const TOP = { x: 540, y: 306, rx: 318, ry: 208, drop: -112, wob: .02, wave: 5, k: 9, seed: 1 }, MID = { x: 526, y: 646, rx: 296, ry: 168, drop: 56, wob: .025, wave: 7, k: 8, seed: 2 }, SKI = { x: 512, y: 780, rx: 446, ry: 206, drop: 70, wob: .022, wave: 9, k: 11, seed: 0 };
  const PT = (c, a, v) => { const s = Math.sin(v * Math.PI / 2), q = Math.cos(v * Math.PI / 2); return [c.x + Math.sin(a * RAD) * c.rx * s, c.y - c.ry * q + Math.cos(a * RAD) * c.drop * Math.pow(v, 1.6)]; };
  const ET = [[-2, .6, 35, .34, 'gold'], [-38, .7, 22, .5, 'cyan'], [37, .7, 23, .42, 'cyan'], [-66, .8, 15, .6, 'gold'], [66, .8, 16, .5, 'gold']], EM = [[-55, .76, 26, .4, 'pink'], [-76, .87, 14, .55, 'gold'], [57, .76, 25, .36, 'pink'], [77, .87, 13, .5, 'gold']], ES = [[-58, .74, 31, .46, 'gold'], [-30, .82, 38, .36, 'cyan'], [-6, .76, 25, .56, 'gold'], [18, .85, 36, .4, 'gold'], [44, .76, 33, .34, 'cyan'], [66, .82, 24, .5, 'gold'], [-76, .88, 17, .6, 'cyan']];
  const eyes = (g, c, L) => { for (const [a, v, r, k, col] of L) { const p = PT(c, a, v); eye(g, p[0], p[1], r, col, { sq: .84 - Math.abs(a) / 90 * .14, px: .34 - a / 90 * .1, py: .14 }); } }, lids = (g, c, L, col) => { for (const [a, v, r, k] of L) { const p = PT(c, a, v); lid(g, p[0], p[1], r, col, k, .6 - a / 90 * .12); } };
  const HEAD = [554, 326, { s: 1.24, r: 5 }];

  G.figure('sporemother', {
    w: 1120, h: 1000, gy: 968, top: 22, rig: 'blob', crop: [410, 184, 290, 290],
    idle: { root: { sq: .012, sp: 1.1 }, body: { r: .5, sx: .01, sy: .014, sp: 1.1 }, mid: { r: .8, sx: .01, sy: .014, sp: 1.1, ph: .7 }, torso: { r: .9, sp: 1.1, ph: 1.2 }, head: { r: 1.8, sp: 1.1, ph: 1.8 }, capT: { r: 1.1, sx: .01, sy: .016, sp: 1.1, ph: 1.6 }, cape: { r: 1, sp: 1.1, ph: 2.4 }, armF: { r: 4, sp: .9, ph: .6 }, armB: { r: -4, sp: .9, ph: 1.1 }, core: { sx: .05, sy: .05, sp: 2.2 }, lidS: { dy: 5, sp: .7 }, lidM: { dy: 4, sp: .8, ph: 2 }, lidT: { dy: 4, sp: .6, ph: 4 }, drift: { dy: 16, r: 1.4, sp: .6 } },
    acts: {
      /* 觸絲甩鞭 */
      attack: { hit: .5, dur: 1.05, keys: [[0, {}], [.34, { root: [-20, 0, -2, 1.03, .97], torso: [-5], capT: [-4], head: [6], armB: [36, 0, 0, .9, .92], armF: [14], lidS: [0, 0, 8], lidT: [0, 0, 6] }], [.5, { root: [54, 0, 3, .99, 1.02], torso: [5], capT: [6], head: [-5], armB: [-54, 34, 0, 1.28, 1.12], armF: [-34], core: [0, 0, 0, 1.12, 1.12], lidS: [0, 0, -14], lidM: [0, 0, -10], lidT: [0, 0, -13] }], [.68, { root: [48, 0, 3], torso: [4], capT: [5], head: [-4], armB: [-40, 28, 0, 1.2, 1.08], armF: [-24], lidS: [0, 0, -12], lidM: [0, 0, -8], lidT: [0, 0, -10] }], [1, {}]] },
      /* 整座菇傘壓下 */
      heavy: { hit: .56, dur: 1.35, keys: [[0, {}], [.4, { root: [-16, -26, -3, .95, 1.07], torso: [-6, 0, -10], capT: [-8, -10, -24], head: [8], armF: [30, 0, -10], armB: [-40, 0, -10], lidS: [0, 0, 8], lidT: [0, 0, 8] }], [.56, { root: [84, 0, 6, 1.08, .9], torso: [12, 20, 10], capT: [17, 46, 26, 1.14, .96], head: [2, 10, 8], armF: [-56], armB: [-46, 40, 20, 1.24, 1.1], lidS: [0, 0, -16], lidM: [0, 0, -11], lidT: [0, 0, -14], core: [0, 0, 0, 1.2, 1.2] }], [.76, { root: [76, 0, 5, 1.03, .97], torso: [9, 16, 4], capT: [12, 36, 16, 1.08, 1], head: [2, 8, 4], armF: [-40], armB: [-34, 32, 14, 1.16, 1.06], lidS: [0, 0, -12], lidT: [0, 0, -10] }], [1, {}]] },
      /* 所有眼睛同時睜開，孢子噴湧 */
      cast: { hit: .52, dur: 1.35, keys: [[0, {}], [.36, { root: [0, 0, 0, 1.05, .93], capT: [0, 0, 12, .95, .94], head: [8], core: [0, 0, 6, .78, .78], armF: [-10], armB: [10], lidS: [0, 0, 14], lidM: [0, 0, 10], lidT: [0, 0, 12], drift: [0, 0, 20, .86, .86] }], [.52, { root: [6, 0, 1, .98, 1.06], body: [0, 0, 0, 1.04, 1.03], mid: [0, 0, -6, 1.05, 1.05], torso: [-2, 0, -6], capT: [-3, 0, -18, 1.09, 1.09], cape: [0, 0, 0, 1.06, 1.06], head: [-7], core: [0, 6, -14, 1.75, 1.75], armF: [30, 0, -8], armB: [-30, 0, -8], lidS: [0, 0, -18], lidM: [0, 0, -12], lidT: [0, 0, -16], drift: [0, 0, -56, 1.26, 1.26] }], [.78, { root: [4, 0, 1, .99, 1.04], body: [0, 0, 0, 1.02, 1.02], mid: [0, 0, -4, 1.03, 1.03], capT: [-2, 0, -12, 1.05, 1.05], head: [-5], core: [0, 4, -10, 1.45, 1.45], armF: [22, 0, -6], armB: [-22, 0, -6], lidS: [0, 0, -16], lidM: [0, 0, -10], lidT: [0, 0, -13], drift: [0, 0, -44, 1.2, 1.2] }], [1, {}]] },
      buff: { hit: .46, dur: 1.2, keys: [[0, {}], [.22, { root: [0, 0, 0, 1.04, .95], capT: [0, 0, 8], head: [7], lidS: [0, 0, 12], lidM: [0, 0, 8], lidT: [0, 0, 10] }], [.46, { root: [0, 0, 0, .98, 1.05], capT: [0, 0, -14, 1.12, 1.06], cape: [0, 0, 0, 1.05, 1.05], head: [-9], torso: [0, 0, -5], core: [0, 0, -6, 1.4, 1.4], armF: [18, 0, -6], armB: [-18, 0, -6], lidS: [0, 0, -10], lidM: [0, 0, -7], lidT: [0, 0, -9], drift: [0, 0, -30, 1.12, 1.12] }], [.76, { root: [0, 0, 0, .99, 1.03], capT: [0, 0, -9, 1.07, 1.04], head: [-7], core: [0, 0, -4, 1.25, 1.25], armF: [13], armB: [-13], drift: [0, 0, -20, 1.08, 1.08] }], [1, {}]] },
      hurt: { hit: .1, dur: .6, keys: [[0, {}], [.18, { root: [-24, 0, -3, .97, 1.03], torso: [-5], capT: [-6, -8, -4], head: [11], armF: [20], armB: [22], core: [0, 0, 0, .84, .84], lidS: [0, 0, 16], lidM: [0, 0, 11], lidT: [0, 0, 13], drift: [0, -20, 0, 1.08, 1.08] }], [.5, { root: [-12, 0, -1, 1.02, .98], capT: [3], head: [4], lidS: [0, 0, 8] }], [1, {}]] },
      /* 傘塌下來，眼睛一一闔上 */
      down: { hit: .5, dur: 1.8, keys: [[0, {}], [.36, { root: [-8, 0, -2, .98, 1.04], capT: [-6, 0, -12], head: [-12], armF: [24], armB: [-24], core: [0, 0, -20, 1.5, 1.5], lidS: [0, 0, -16], lidM: [0, 0, -11], lidT: [0, 0, -14] }], [1, { root: [0, 0, 0, 1.08, .68], mid: [3, 0, 16, 1.04, .94], torso: [8, 10, 34], capT: [13, 24, 74, 1.02, .9], cape: [-6, 0, 0, .96, .8], head: [20, 6, 14], armF: [-20, 0, 30, 1, .8], armB: [30, 0, 30, 1, .8], core: [10, 6, 30, .5, .5], lidS: [0, 0, 20], lidM: [0, 0, 14], lidT: [0, 0, 18], drift: [0, 0, 90, 1.1, .8] }]] }
    },
    pal: { violet: '#5a3ab0', violet2: '#8a62dc', root: '#6a5aa4', deep: '#150e34', mag: '#d2369c', mag2: '#8c1f86', pink: '#ff74c0', teal: '#1c9cb4', blue: '#2a58c0', cyan: '#36e4e8', cream: '#ffeec4', veil: '#7a5ac0', gold: '#ffc94a', flesh: '#f2dcf0', flesh2: '#b48cd4', white: '#fbf6ff', mantle: '#2b3f9e', mantle2: '#1c2a74', lips: '#d8508c' },
    parts: [
      { id: 'legB', pv: [510, 900], par: 'root', draw(g) {
        for (const [p, w] of [['330,830 230,876 130,884 60,930 40,962', [30, 24, 16, 9, 3]], ['690,830 800,872 890,880 980,926 1010,962', [30, 24, 16, 9, 3]], ['420,850 340,900 250,906 190,956', [30, 22, 13, 3]], ['610,850 690,900 780,904 850,958', [30, 22, 13, 3]], ['470,860 432,924 352,934 292,970', [27, 21, 12, 3]], ['556,860 600,926 684,934 742,970', [27, 21, 12, 3]], ['512,860 524,930 486,952 494,982', [26, 20, 11, 3]]]) root(g, p, w, 8, -.06);
      } },
      /* 傘緣垂下的蕾絲菌裙，像聖母的頭紗 */
      { id: 'cape', pv: [546, 330], par: 'capT', draw(g) {
        lace(g, '236,318 300,372 372,402 452,412', '196,560 262,640 352,676 440,640', 8, 6, { mid: '214,430 276,500 358,532 446,528', dt: .04 }); lace(g, '640,412 714,400 786,368 846,314', '650,640 740,676 830,632 890,548', 8, 6, { mid: '644,528 724,532 806,494 866,424', dt: -.06 });
        for (const [x, y, l, b] of [[258, 340, 250, 8], [330, 388, 150, 6], [764, 384, 160, 6], [822, 336, 236, 8]]) { g.ink(`${x},${y} ${x - 6},${y + l * .5} ${x + 3},${y + l}`, 3.6, { c: 'cyan', glow: .9, taper: 'none' }); for (let i = 1; i < 4; i++) g.circle('cyan', x - 4, y + l * i / 4, 4.5, { n: 7, lead: 1.8, glow: .8 }); g.circle('cyan', x + 3, y + l + 8, b, { n: 9, ry: 1.3, lead: 2.6, glow: .9, t: .62 }); }
      } },
      { id: 'body', pv: [512, 930], par: 'root', draw(g) {
        /* 傘下的菌褶裙邊 */
        const f = (k, d) => Array.from({ length: 27 }, (_, i) => { const a = -86 + 172 * i / 26, p = PT(SKI, a, 1); return { x: SKI.x + (p[0] - SKI.x) * k, y: p[1] + d * Math.cos(a * RAD * .8) }; });
        drape(g, f(.96, -6), f(.87, 50), 26, 2, (i, j) => [i % 3 === 0 ? 'cyan' : i % 3 === 1 ? 'violet' : 'mag2', (j ? .38 : .54) + (i % 2 ? .05 : -.05)], { hem: i => 10 + i % 3 * 7, lead: 4, glow: .22 });
        cap(g, SKI, 17, [.3, .52, .7, .84, .945, 1], (i, j, u, v) => [j === 4 ? (i % 2 ? 'cyan' : 'pink') : j === 3 ? 'pink' : j === 2 ? 'mag' : j === 1 ? (i % 3 ? 'mag' : 'mag2') : 'mag2', .64 - u * .28 - (j === 0 ? .06 : 0) + (i % 2 ? .05 : -.03)], { lead: 5.2, glow: .1 });
        for (const [a, v, r] of [[-44, .56, 9], [-18, .58, 8], [8, .56, 10], [31, .6, 8], [56, .58, 9], [-70, .62, 7], [-44, .93, 8], [2, .93, 8], [32, .94, 7], [57, .93, 7], [-16, .93, 6]]) { const p = PT(SKI, a, v); g.circle('white', p[0], p[1], r, { n: 8, ry: .8, lead: 2.6, glow: .8, t: .7 }); }
        eyes(g, SKI, ES);
      } },
      { id: 'lidS', pv: [512, 800], par: 'body', draw(g) { lids(g, SKI, ES, 'mag'); } },
      { id: 'mid', pv: [526, 720], par: 'body', draw(g) {
        const f = (k, d) => Array.from({ length: 21 }, (_, i) => { const a = -86 + 172 * i / 20, p = PT(MID, a, 1); return { x: MID.x + (p[0] - MID.x) * k, y: p[1] + d * Math.cos(a * RAD * .8) }; });
        drape(g, f(.96, -6), f(.88, 40), 20, 1, i => [i % 3 === 0 ? 'cyan' : i % 3 === 1 ? 'blue' : 'violet', .46 + (i % 2 ? .05 : -.05)], { hem: i => 9 + i % 3 * 5, lead: 3.8, glow: .22 });
        cap(g, MID, 14, [.24, .48, .7, .86, .95, 1], (i, j, u) => [j === 4 ? (i % 2 ? 'cream' : 'cyan') : j === 3 ? 'cyan' : j === 2 ? 'teal' : j === 1 ? (i % 3 ? 'teal' : 'blue') : 'blue', .62 - u * .26 + (i % 2 ? .05 : -.03)], { lead: 5, glow: .1 });
        for (const [a, v, r] of [[-48, .6, 7], [-14, .62, 8], [24, .6, 7], [58, .62, 6], [-16, .93, 6], [26, .93, 6]]) { const p = PT(MID, a, v); g.circle('white', p[0], p[1], r, { n: 8, ry: .8, lead: 2.4, glow: .8, t: .7 }); } eyes(g, MID, EM);
      } },
      { id: 'lidM', pv: [526, 646], par: 'mid', draw(g) { lids(g, MID, EM, 'teal'); } },
      /* 從傘緣垂下的發光觸絲 */
      { id: 'armB', pv: [800, 350], par: 'capT', draw(g) { tendril(g, '776,332 878,414 948,520 968,630 1010,720 1068,730 1080,680 1048,664', [15, 13, 11, 8, 6], 17, { bulb: 17 }); tendril(g, '752,362 842,470 880,580 872,680 906,740', [8, 7, 5], 11, { bulb: 11, lead: 3, step: 4 }); } },
      { id: 'armF', pv: [276, 350], par: 'capT', draw(g) { tendril(g, '300,330 200,416 128,520 114,640 66,720 34,690 44,636 84,640', [16, 14, 12, 9, 6], 17, { bulb: 18 }); tendril(g, '330,360 240,478 206,590 220,690 184,752', [9, 7, 5], 11, { bulb: 12, lead: 3, step: 4 }); } },
      /* 冠冕之傘：仰望時，菌褶成為光輪 */
      { id: 'capT', pv: [546, 420], par: 'torso', draw(g) {
        for (const [a, s, r, h, c1, c2] of [[-62, .8, -40, 38, 'violet', 'cyan'], [-38, 1.06, -24, 46, 'teal', 'cyan'], [37, 1.08, 24, 44, 'teal', 'cyan'], [62, .78, 40, 38, 'violet', 'cyan'], [-13, 1.0, -9, 54, 'violet', 'pink'], [15, .94, 10, 50, 'violet', 'pink']]) { const p = PT(TOP, a, .3); shroom(g, p[0], p[1] + 12, s, r, c1, c2, { h }); }
        cap(g, TOP, 15, [0, .34, .6, .82, .95, 1], (i, j, u) => [j === 4 ? (i % 2 ? 'cream' : 'gold') : j === 3 ? 'pink' : j === 2 ? 'mag' : j === 1 ? (i % 3 ? 'mag' : 'mag2') : 'mag2', .66 - u * .26 + (i % 2 ? .05 : -.03)], { lead: 5.2, glow: .1 });
        for (const [a, v, r] of [[-20, .48, 9], [18, .46, 10], [-52, .56, 8], [52, .56, 8], [-20, .86, 8], [19, .86, 8], [-52, .88, 6], [52, .88, 6]]) { const p = PT(TOP, a, v); g.circle('white', p[0], p[1], r, { n: 8, ry: .84, lead: 2.6, glow: .8, t: .7 }); }
        /* 光輪：由臉後放射的菌褶 */
        const N = 52, c = [554, 340], E = (a, k) => [lerp(c[0], 540 + Math.cos(a) * 312, k), lerp(c[1], 306 + Math.sin(a) * 114, k)], out = [], cells = []; for (let i = 0; i < N; i++) { const a = i / N * TAU, b = (i + 1) / N * TAU, m = (a + b) / 2; out.push(E(a, 1), E(m, 1)); for (const [k0, k1, col, t] of [[.12, .46, i % 2 ? 'gold' : 'cream', .56], [.46, .74, i % 2 ? 'cyan' : 'violet', .5], [.74, 1, i % 2 ? 'violet2' : 'mag2', .46]]) cells.push([[E(a, k0), E(b, k0), E(b, k1), E(m, k1), E(a, k1)], col, t + (i % 2 ? .05 : -.06)]); } mesh(g, out, cells, { lead: 3.6, inner: 1.6, glow: .3, jit: .04 });
        const rim = [], r1 = [], r2 = []; for (let i = 0; i < 40; i++) { const a = i / 40 * TAU, b = (i + 1) / 40 * TAU; r1.push(E(a, 1.035)); r2.push(E(a, .97)); rim.push([[E(a, 1.035), E(b, 1.035), E(b, .97), E(a, .97)], i % 2 ? 'cream' : 'pink', .58]); } r1.push(r1[0]); r2.push(r2[0]); mesh(g, r1.concat(r2.reverse()), rim, { lead: 3.8, glow: .2 });
        eyes(g, TOP, ET);
      } },
      { id: 'lidT', pv: [540, 200], par: 'capT', draw(g) { lids(g, TOP, ET, 'mag'); } },
      { id: 'torso', pv: [532, 640], par: 'mid', draw(g) {
        /* 長袍與藍色斗篷（聖母的配色） */
        drape(g, '494,420 552,406 614,422', '428,604 530,640 652,596', 9, 4, (i, j, u, v) => [i % 3 === 1 ? 'flesh2' : 'flesh', .68 - u * .24 - v * .14], { mid: '476,510 540,520 622,506', hem: i => 10 + i % 2 * 8, lead: 4.4 });
        drape(g, '478,404 500,392 520,398', '330,566 392,622 470,640', 6, 5, (i, j, u) => [i % 2 ? 'mantle' : 'mantle2', .66 - u * .14], { mid: '392,486 432,510 484,514', hem: i => 12, lead: 5 }); drape(g, '588,398 612,392 636,408', '598,640 676,616 730,560', 6, 5, (i, j, u) => [i % 2 ? 'mantle' : 'mantle2', .5 - u * .14], { mid: '608,514 656,506 690,484', hem: i => 12, lead: 5 });
        for (const q of ['520,398 486,512 470,646', '588,398 606,512 598,646']) { const p = walk(q, 9); for (let i = 0; i < 9; i++) g.s('gold', [[p[i].x - 5, p[i].y, 1], [p[i].x + 5, p[i].y, 1], [p[i + 1].x + 5, p[i + 1].y, 1], [p[i + 1].x - 5, p[i + 1].y, 1]], { lead: 2.8, t: .6 }); } for (const [x, y] of [[420, 520], [384, 574], [446, 590], [664, 508], [690, 562], [640, 590]]) g.gem('gold', x, y, 8, { lead: 2, glow: .7 });
      } },
      { id: 'core', pv: [548, 540], par: 'torso', draw(g) {
        halo(g, 'cyan', 548, 532, 104, .045); g.circle('cyan', 548, 532, 58, { n: 18, cut: 'r11@548,532', lead: 4.6, glow: .7, t: .58, hexFn: (x, y) => { const d = Math.hypot(x - 548, y - 532); return d < 26 ? '#e8fff4' : d < 44 ? '#7cf4e4' : '#2ac8d0'; } });
        shroom(g, 548, 562, 1.02, -6, 'mag', 'pink', { h: 36, face: 1 }); g.s('white', '512,502 526,488 536,490 520,506 512,520', { lead: 0, glow: 1, t: .95, a: .85 });
      } },
      { id: 'hands', pv: [548, 470], par: 'torso', draw(g) {
        tube(g, '468,452 428,526 440,580 494,598', [20, 17, 14, 11], 6, (i, j) => [j ? 'flesh2' : 'flesh', [.68, .5][j]], { lead: 4 }); tube(g, '634,452 674,518 664,570 608,596', [18, 15, 13, 10], 6, (i, j) => [j ? 'flesh' : 'flesh2', [.42, .54][j]], { lead: 4 });
        for (const [x, y, u, v, b, t] of [[494, 588, 536, 574, -6, .74], [494, 594, 546, 588, -5, .7], [492, 601, 548, 602, -3, .64], [488, 608, 540, 616, 0, .58]]) finger(g, x, y, u, v, 7, b, t); for (const [x, y, u, v, b, t] of [[606, 584, 572, 566, 6, .6], [608, 591, 562, 580, 5, .56], [610, 598, 560, 596, 3, .5], [612, 605, 566, 612, 0, .46]]) finger(g, x, y, u, v, 6.6, b, t);
      } },
      { id: 'head', pv: [548, 420], par: 'torso', draw(g) {
        g.at(...HEAD, g => {
          /* 菌肉頭巾 */
          const W = [], V = [], cs = []; for (let i = 0; i <= 18; i++) { const a = (118 + i * 304 / 18) * RAD; W.push([4 + Math.cos(a) * 84, -6 + Math.sin(a) * 96]); V.push([4 + Math.cos(a) * 56, -4 + Math.sin(a) * 72]); } for (let i = 0; i < 18; i++) cs.push([[W[i], W[i + 1], V[i + 1], V[i]], i % 2 ? 'mantle' : 'violet', .64 - i / 18 * .24]); mesh(g, W.concat(V.slice().reverse()), cs, { lead: 4.6 }); const X = W.map(p => [4 + (p[0] - 4) * 1.09, -6 + (p[1] + 6) * 1.08]), xs = []; for (let i = 0; i < 18; i++) xs.push([[X[i], X[i + 1], W[i + 1], W[i]], 'gold', .62 - i / 18 * .16]); mesh(g, X.concat(W.slice().reverse()), xs, { lead: 3.4, glow: .2 });
          g.s('mantle2', '#4,-78 46,-64 64,-24 62,22 44,58 14,80 -18,72 -46,40 -60,-4 -48,-50', { t: .3, lead: 2 });
          /* 臉 */
          const p = { a: [-46, -42], b: [-22, -64], c: [10, -72], d: [40, -58], e: [55, -26], f: [54, 12], h: [40, 44], i: [16, 68], j: [-12, 62], k: [-40, 34], l: [-53, -6], m: [14, -34], n: [-28, -26], o: [-34, 18], q: [-8, 30], r: [18, 30], s: [38, 26], u: [-4, 48], v: [32, 50] }, f = s => s.split('').map(k => p[k]);
          mesh(g, f('abcdefhijkl'), [[f('abcmn'), 'flesh', .74], [f('cdem'), 'flesh', .6], [f('anol'), 'flesh', .6], [f('loqk'), 'flesh', .68], [f('nmrqo'), 'flesh', .76], [f('mefsr'), 'flesh', .56], [f('kquj'), 'flesh', .6], [f('qrsvu'), 'flesh', .68], [f('sfhv'), 'flesh2', .62], [f('juvhi'), 'flesh', .54]], { lead: 4, inner: 1.6, jit: .02, glow: .2 });
          for (const [x, y, r] of [[-30, 32, 11], [44, 28, 8]]) { halo(g, 'pink', x, y, r * 1.5, .08); } for (const [x, y, r] of [[-38, 22, 3.4], [-28, 28, 2.8], [-38, 34, 2.6], [47, 20, 2.8], [42, 28, 2.4], [0, -52, 3.6], [-12, -48, 2.6], [13, -50, 2.6]]) g.circle('cyan', x, y, r, { n: 7, lead: 1.4, glow: .9, t: .7 });
          /* 溫柔得過分的雙眼 */
          for (const [x, y, w, h, ix] of [[-15, 0, 24, 15.5, 4], [35, -1, 16.5, 13.5, 3]]) { g.s('deep', [[x - w * 1.1, y + 2, 0], [x - w * .5, y - h * 1.1, 0], [x + w * .5, y - h * 1.1, 0], [x + w * 1.12, y + 2, 0], [x + w * .5, y + h * 1.08, 0], [x - w * .5, y + h * 1.08, 0]], { lead: 3, t: .3 }); g.s('white', [[x - w * .92, y + 2, 0], [x - w * .4, y - h * .86, 0], [x + w * .5, y - h * .86, 0], [x + w * .94, y + 2, 0], [x + w * .4, y + h * .9, 0], [x - w * .4, y + h * .9, 0]], { lead: 0, t: .8, glow: .3 }); g.circle('gold', x + ix, y + 2, h * .84, { n: 14, cut: 'r8@' + (x + ix) + ',' + (y + 2), lead: 2.2, glow: .8, t: .56, rx: w > 20 ? 1 : .86 }); g.circle('deep', x + ix + 1, y + 2, h * .42, { n: 12, lead: 0, t: .08, rx: w > 20 ? 1 : .86 }); g.circle('white', x + ix - 4, y - 4, h * .22, { n: 8, lead: 0, glow: 1, t: 1 }); g.circle('white', x + ix + 5, y + 7, h * .12, { n: 6, lead: 0, glow: 1, t: 1 }); }
          /* 上眼瞼、睫毛、微蹙的眉 */
          g.s('flesh2', '-42,0! -30,-17 -8,-20 10,-3! -4,-9 -26,-8', { lead: 2.6, t: .7 }); g.s('flesh2', '17,-3! 27,-17 44,-16 54,-1! 45,-8 28,-9', { lead: 2.4, t: .6 }); g.ink('-43,2 -27,-8 -4,-9 11,-2', 4, { taper: 'end' }); g.ink('16,-2 28,-9 45,-8 55,0', 3.6, { taper: 'start' }); for (const q of ['-41,0 -53,-8', '-35,-5 -47,-16', '52,-2 62,-9', '47,-7 56,-16']) g.ink(q, 3, { taper: 'end' });
          g.ink('4,-28 -14,-32 -36,-23', 3.4, { c: 'mag2', taper: 'end' }); g.ink('25,-28 38,-31 52,-23', 3, { c: 'mag2', taper: 'end' });
          g.ink('20,6 26,24 18,28', 2.4, { taper: 'start' }); g.s('lips', '#0,43 13,39~ 19,41 25,39~ 37,42 19,46', { lead: 1.8, t: .5 }); g.s('lips', '#0,43 19,46 37,42 27,52~ 12,52~', { lead: 1.8, t: .64 }); g.ink('-5,40 0,43', 2, { taper: 'start' }); g.ink('37,42 42,39', 2, { taper: 'end' });
          /* 額飾 */ g.gem('cyan', 12, -78, 13, { lead: 3, glow: .9 }); g.gem('gold', -14, -74, 7, { lead: 2, glow: .6 }); g.gem('gold', 36, -72, 7, { lead: 2, glow: .6 });
        });
      } },
      { id: 'legF', pv: [510, 900], par: 'root', draw(g) {
        shroom(g, 92, 962, 1.24, -10, 'teal', 'cyan', { h: 50 }); shroom(g, 164, 966, 1.66, 4, 'mag', 'pink', { h: 54, face: 1 }); shroom(g, 226, 968, .9, 12, 'violet', 'cyan', { h: 38 }); shroom(g, 1010, 964, 1.4, 9, 'violet', 'pink', { h: 54 }); shroom(g, 936, 968, 1.12, -6, 'teal', 'cyan', { h: 46, face: 1 }); shroom(g, 1068, 966, .84, 14, 'mag', 'pink', { h: 40 }); shroom(g, 880, 968, .72, -12, 'mag', 'pink', { h: 36 });
      } },
      { id: 'drift', pv: [540, 560], par: 'root', draw(g) { const R = g.R; for (const [x, y, r, c] of [[60, 420, 9, 'cyan'], [130, 330, 6, 'gold'], [190, 220, 8, 'pink'], [96, 560, 5, 'gold'], [250, 90, 6, 'cyan'], [920, 330, 8, 'cyan'], [1000, 440, 6, 'pink'], [880, 180, 6, 'gold'], [1060, 540, 9, 'cyan'], [960, 250, 5, 'pink'], [820, 70, 7, 'cyan'], [1040, 340, 5, 'gold'], [40, 820, 6, 'pink'], [1090, 840, 6, 'gold']]) { halo(g, c, x, y, r * 2.4, .06, { k: 6 }); g.circle(c, x, y, r, { n: 9, lead: 2, glow: .95, t: .66 }); } } },
    ]
  });
})(globalThis.G);
