/* 首領・鑄光匠 伏爾坎 — 爐火從未熄滅，只是不再聽從匠人。胸膛是窯，背上是管風琴般的煙囪 */
(function (G) {
  'use strict';
  const geo = G.art.geo, K = G.art.color, lerp = G.lerp, TAU = Math.PI * 2, RAD = Math.PI / 180;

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
    const cs = cells.map(([p, c, t]) => { const q = p.map(f), m = geo.centroid(q); return { q, c: m, hex: g.col(typeof c === 'function' ? c(m[0], m[1], R) : c), t: G.clamp((t == null ? .5 : t) + R.range(-jit, jit) + (R.chance(.07) ? .1 : 0) + (.46 - m[1] / H) * .2, .05, .98), hj: R.range(-.04, .04), nx: R.range(-.6, .6), ny: R.range(-.6, .6) }; });
    const op = { k: 's', poly, cells: cs, bb: geo.bbox(poly), lead: o.lead == null ? 4 : o.lead, inner: o.inner == null ? 1.8 : o.inner, glow: o.glow || 0, a: o.a == null ? 1 : o.a, scale: null, clip: g.clipTo };
    g.ops.push(op); return op;
  };
  /* 兩條曲線之間的布褶（見 tombking.js 同名函式） */
  const drape = (g, A, B, n, m, fn, o) => {
    o = o || {}; const a = walk(A, n), b = walk(B, n), c = o.mid ? walk(o.mid, n) : null, R = g.R, cells = [], hem = [];
    const at = (i, v) => { const p = a[i], q = b[i]; if (!c) return [lerp(p.x, q.x, v), lerp(p.y, q.y, v)]; const r = c[i], cx = 2 * r.x - (p.x + q.x) / 2, cy = 2 * r.y - (p.y + q.y) / 2, u = 1 - v; return [u * u * p.x + 2 * u * v * cx + v * v * q.x, u * u * p.y + 2 * u * v * cy + v * v * q.y]; };
    for (let i = 0; i < n; i++) {
      const cut = [0]; for (let j = 1; j < m; j++) cut.push((j + R.range(-.3, .3)) / m); cut.push(1);
      const sl = cut.map((v, j) => j && j < m ? R.range(-.1, .1) / m : 0), h = o.hem ? o.hem(i, R) : 0;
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
  const trim = (g, c, A, B, n, t, o) => drape(g, A, B, n, 1, i => [c, t + (i % 2 ? .08 : -.06)], Object.assign({ lead: 3.6 }, o));
  const tube = (g, path, w, n, fn, o) => {
    o = o || {}; const rows = o.rows || [-1, -.1, 1], c = walk(path, n * 2), W = k => { const x = k * (w.length - 1), i = Math.min(w.length - 2, Math.floor(x)); return lerp(w[i], w[i + 1], G.smooth(x - i)); }, ch = o.chev || 0;
    const at = (i, r) => { const p = c[i], h = W(p.k), s = i > 0 && i < n * 2 ? (1 - Math.abs(r)) * ch : 0; return [p.x - p.ty * r * h + p.tx * s, p.y + p.tx * r * h + p.ty * s]; };
    const cells = [], L = [], Q = []; for (let i = 0; i <= n * 2; i++) { L.push(at(i, -1)); Q.push(at(i, 1)); }
    for (let i = 0; i < n; i++) for (let j = 0; j < rows.length - 1; j++) { const a = i * 2, r0 = rows[j], r1 = rows[j + 1]; cells.push([[at(a, r0), at(a + 1, r0), at(a + 2, r0), at(a + 2, r1), at(a + 1, r1), at(a, r1)], ...fn(i, j, (i + .5) / n)]); }
    return mesh(g, L.concat(Q.reverse()), cells, o);
  };
  const halo = (g, c, x, y, r, a, o) => { for (let i = 0; i < 10; i++) g.circle(c, x, y, r * (1 - i * .09), Object.assign({ n: 20, lead: 0, vol: 0, jit: 0, a: (a || .035) * (.4 + i * .16), glow: .2, t: .6 }, o)); };
  /* 一條火舌：沿著彎曲的中線保持厚度，只在尖端收束 */
  const tongue = (g, c, x, y, w, h, b, o) => { const f = g.R.range(-.6, .6), q = (v, s, e) => [x + b * v * v + (s + Math.sin(v * 5.2 + f) * .17 * Math.min(1, v * 3)) * w, y - h * v, e || 0]; return g.s(c, [q(-.03, -.3), q(.2, -.55), q(.42, -.48), q(.68, -.3), q(1, 0, 1), q(.74, .16), q(.46, .4), q(.2, .52), q(-.03, .28)], Object.assign({ cut: '0', lead: 2.6, inner: 1.2, glow: .85, vol: .3, jit: .05 }, o)); };
  /* 爐火：紅→橙→黃→白，多條火舌 */
  const flame = (g, x, y, w, h, b, n) => {
    const R = g.R, L = []; for (let i = 0; i < n; i++) { const u = n > 1 ? i / (n - 1) * 2 - 1 : 0; L.push([Math.abs(u), u, i]); } L.sort((p, q) => q[0] - p[0]);
    for (const [e, u, i] of L) { const k = (1 - e * .5) * R.range(.86, 1.04); tongue(g, i % 2 ? 'ember' : 'lava', x + u * w * .34, y, w * .46, h * k, (b + u * w * .25) * k, { t: .5, cut: h > 90 ? 'h2' : '0' }); }
    for (let i = 0; i < n - 1; i++) { const u = (i + .5) / (n - 1) * 2 - 1, k = (1 - Math.abs(u) * .4) * R.range(.9, 1.1); tongue(g, 'fire', x + u * w * .26, y, w * .28, h * .62 * k, b * .5 * k, { t: .56, lead: 2 }); }
    tongue(g, 'white', x, y, w * .22, h * .36, b * .3, { t: .66, lead: 1.6, glow: 1 });
  };
  /* 灼熱的熔縫：寬橙線疊細黃線 */
  const seam = (g, path, w) => { g.ink(path, w + 5, { c: 'black', a: .9 }); g.ink(path, w, { c: 'lava', glow: 1, a: 1 }); g.ink(path, w * .42, { c: 'white', glow: 1, a: 1 }); };
  const rivets = (g, list, r, c) => { for (const [x, y] of list) g.circle(c || 'brass', x, y, r || 7, { lead: 2.2, n: 8, t: .62 }); };
  /* 尖拱：底邊中點為原點往上長 L */
  const arch = (w0, w1, L, d) => { const Y = L - 1.5 * w1, w = w1 - d, a = [[-(w0 - d), -d, 1], [-w, -Y, 1]]; for (let i = 1; i <= 6; i++) { const t = i / 6 * Math.PI / 3; a.push([w - Math.cos(t) * 2 * w, -Y - Math.sin(t) * 1.732 * w, 1]); } return a.concat(a.slice(0, -1).reverse().map(p => [-p[0], p[1], 1])); };
  /* 鐵鍊：環正面與側面交錯 */
  const chain = (g, path, n, r, c) => { const p = walk(path, n); for (let i = 0; i <= n; i++) { const q = p[i], a = Math.atan2(q.ty, q.tx) / RAD; g.at(q.x, q.y, { r: a }, g => { if (i & 1) g.s(c || 'steel', `#${-r * 1.1},${-r * .3}~ ${r * 1.1},${-r * .3}~ ${r * 1.1},${r * .3}~ ${-r * 1.1},${r * .3}~`, { lead: 2.8, t: .5 }); else { g.circle(c || 'steel', 0, 0, r, { n: 10, rx: 1.25, ry: .85, lead: 3, t: .58 }); g.circle('black', 0, 0, r * .42, { n: 8, rx: 1.5, ry: .8, lead: 1.6, t: .4 }); } }); } };
  /* 吹玻璃瓶（掛在腰間） */
  const phial = (g, x, y, s, c, r) => g.at(x, y, { s, r: r || 0 }, g => { g.s('steel', '#-6,-30 6,-30 6,-18 -6,-18', { lead: 2.4 }); g.s(c, '-7,-20! 7,-20! 8,-6 22,14 14,38 -14,38 -22,14 -8,-6', { cut: 'v2+h2', lead: 3, t: .56, glow: .35 }); g.s('white', '-12,10 -6,2 -8,26 -13,24', { lead: 0, t: .8, a: .7, glow: .4 }); });

  /* 爐火、肩火與玻璃球把周圍的鋼鐵映成暖色 */
  const SRC = [[556, 540, 215, .66], [318, 312, 130, .6], [596, 168, 118, .42], [1046, 604, 175, .62], [556, 700, 120, .4]], glowAt = (x, y) => { let w = 0; for (const [a, b, r, k] of SRC) w = Math.max(w, k * Math.exp(-((x - a) * (x - a) + (y - b) * (y - b)) / r / r)); return w; };
  /* 色階：冷鋼 → 紫 → 鏽紅 → 赤銅 → 橙 */
  const HOT = [[.13, ['#43547e', '#4c5f8c', '#3b4a72', '#566a98'], ['#242c48', '#2a3352', '#1f2640']], [.26, ['#514f86', '#5c5a94', '#48508a'], ['#2e2a50', '#332c58']], [.38, ['#6e4a7c', '#7a4a70', '#5e4a84'], ['#44284c', '#4c2a46']], [.5, ['#934a4c', '#a0503e', '#86465c'], ['#5e2c34', '#6a3230']], [9, ['#c0622e', '#cf7030', '#b0562e'], ['#80401e', '#8c4a22']]];
  const FE = (o, dark) => Object.assign({ hexFn: (x, y, R) => { const w = glowAt(x, y) + R.range(-.05, .05); return R.pick(HOT.find(h => w < h[0])[dark ? 2 : 1]); }, shade: (x, y) => glowAt(x, y) * .12 }, o);
  /* 一小片聖窗：尖拱、菱格與玫瑰 */
  const pane = (g, x, y, s, r, C) => g.at(x, y, { s, r }, g => { const A = arch(30, 32, 150, 0), B = arch(26, 32, 150, 8), n = A.length, cells = []; g.s(C[0], B, { cut: 'a32:4+a-32:4', lead: 2.6 / s, glow: .5, t: .56, hexFn: (a, b, R) => R.pick(C) }); for (let i = 0; i < n - 1; i++) cells.push([[A[i], A[i + 1], B[i + 1], B[i]], 'brass', .62 - i / n * .16]); mesh(g, A.concat(B.slice().reverse()), cells, { lead: 3.2 / s }); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; g.circle(C[(i + 1) % C.length], Math.cos(a) * 10, -92 + Math.sin(a) * 10, 6, { n: 7, lead: 1.8 / s, glow: .7, t: .66 }); } g.circle('white', 0, -92, 5, { n: 7, lead: 1.6 / s, glow: 1, t: .9 }); });

  const HEAD = [612, 250, { s: 1.06, r: 2 }];
  G.figure('glasssmith', {
    w: 1150, h: 1040, gy: 1010, top: 40, rig: 'biped', crop: [458, 96, 310, 310],
    idle: { body: { r: .5, sp: 1, sy: .009 }, head: { r: 1.3, sp: 1, ph: .8 }, hair: { r: 3, sp: 3.3, sx: .04, sy: .1 }, fireF: { r: 3, sp: 2.9, ph: 1, sx: .04, sy: .12 }, pipes: { sy: .006, sp: 2 }, core: { sx: .03, sy: .06, sp: 3.1 }, armF: { r: 1.5, sp: 1, ph: .4 }, hammer: { r: 1.6, sp: 1, ph: 1 }, armB: { r: 1.7, sp: 1, ph: 1.2 }, bubble: { r: 3, sx: .07, sy: .07, sp: 1, ph: 2.2 } },
    acts: {
      /* 鎚由背後翻過頭頂砸下 */
      attack: { hit: .52, dur: 1.15, keys: [[0, {}], [.38, { root: [-30, 0, -5], body: [-8], head: [6], armF: [-24, 0, -8], hammer: [-30], armB: [12], fireF: [-8, 0, 0, 1, 1.2] }], [.52, { root: [122, 10, 6], body: [12], head: [-12], armF: [54, 112, 22, -1.16, 1.16], hammer: [-70], armB: [-26, -30, 0], hair: [-22], fireF: [-26], legF: [8], legB: [-10], core: [0, 0, 0, 1.08, 1.12] }], [.7, { root: [118, 10, 6], body: [11], head: [-10], armF: [60, 102, 26, -1.12, 1.12], hammer: [-76], armB: [-22, -26, 0], hair: [-12], fireF: [-14], legF: [8], legB: [-10] }], [1, {}]] },
      heavy: { hit: .57, dur: 1.5, keys: [[0, {}], [.4, { root: [-40, 6, -8, 1, 1.02], body: [-11], head: [8], armF: [-34, 0, -14], hammer: [-42], armB: [16], hair: [6, 0, 0, 1.1, 1.3], fireF: [-6, 0, 0, 1.1, 1.4], core: [0, 0, 0, 1.12, 1.16] }], [.49, { root: [-6, -30, -3, 1, 1.04], body: [-8], head: [6], armF: [-10, 0, -10], hammer: [-30], armB: [10] }], [.57, { root: [144, 16, 10, 1.03, .95], body: [16], head: [-14], armF: [60, 128, 34, -1.24, 1.24], hammer: [-82], armB: [-34, -36, 0], hair: [-28], fireF: [-34], legF: [12], legB: [-14], core: [0, 0, 0, 1.2, 1.2] }], [.78, { root: [140, 16, 9, 1.02, .97], body: [15], head: [-12], armF: [66, 116, 38, -1.18, 1.18], hammer: [-86], armB: [-28, -30, 0], hair: [-12], fireF: [-14], legF: [12], legB: [-14] }], [1, {}]] },
      stab: { hit: .46, dur: 1, keys: [[0, {}], [.32, { root: [-26, 0, -3], body: [-6], head: [4], armB: [8, -46, -10], armF: [-10] }], [.46, { root: [92, 6, 5], body: [8], head: [-5], armB: [-16, 66, 6], bubble: [0, 0, 0, 1.25, 1.1], armF: [16], hair: [-20], fireF: [-20], legF: [9], legB: [-10] }], [.66, { root: [86, 6, 5], body: [7], head: [-4], armB: [-14, 58, 6], armF: [12], hair: [-8], fireF: [-10], legF: [9], legB: [-10] }], [1, {}]] },
      /* 深吸一口氣，把熔玻璃吹脹 */
      cast: { hit: .54, dur: 1.45, keys: [[0, {}], [.4, { root: [-16, 0, -3, 1.01, 1.02], body: [-6, 0, 0, 1.03, 1.02], head: [-8], armB: [-16, -14, -6], bubble: [0, 0, 0, .74, .74], core: [0, 0, 0, 1.1, 1.2], hair: [0, 0, 0, 1.12, 1.35], fireF: [0, 0, 0, 1.12, 1.35], armF: [-12] }], [.54, { root: [34, 4, 4], body: [8], head: [6], armB: [6, 22, 4], bubble: [20, 26, 6, 1.95, 1.95], core: [0, 0, 0, 1.06, 1.1], hair: [-18, 0, 0, 1, 1.2], fireF: [-18, 0, 0, 1, 1.2], armF: [10] }], [.78, { root: [30, 4, 3], body: [7], head: [5], armB: [5, 18, 4], bubble: [30, 22, 6, 1.7, 1.7], armF: [8] }], [1, {}]] },
      buff: { hit: .46, dur: 1.25, keys: [[0, {}], [.2, { root: [0, 10, 0, 1.02, .97], body: [5], head: [8], armF: [12] }], [.46, { root: [0, 0, 0, 1.02, 1.03], body: [-5], head: [-12], armF: [-18, 0, -18], hammer: [-8], armB: [-22], core: [0, 0, 0, 1.12, 1.24], hair: [0, 0, 0, 1.35, 1.7], fireF: [0, 0, 0, 1.3, 1.8], pipes: [0, 0, -8, 1, 1.05] }], [.76, { root: [0, 0, 0, 1.01, 1.02], body: [-4], head: [-10], armF: [-15, 0, -14], hammer: [-6], armB: [-18], core: [0, 0, 0, 1.08, 1.16], hair: [0, 0, 0, 1.2, 1.4], fireF: [0, 0, 0, 1.2, 1.5] }], [1, {}]] },
      hurt: { hit: .1, dur: .6, keys: [[0, {}], [.18, { root: [-26, 0, -5], body: [-5], head: [12], armF: [10], armB: [14], hair: [16, 0, 0, .9, .7], fireF: [14, 0, 0, .9, .6], core: [0, 0, 0, .95, .8] }], [.5, { root: [-14, 0, -2], head: [5], armF: [4] }], [1, {}]] },
      /* 爐火熄滅，巨人跪坐下來 */
      down: { hit: .5, dur: 1.8, keys: [[0, {}], [.34, { root: [-14, 0, -3, 1, 1.02], body: [-6], head: [-12], core: [0, 0, 0, 1.2, 1.3], hair: [0, 0, 0, 1.3, 1.7], fireF: [0, 0, 0, 1.3, 1.8], armF: [-12], armB: [-14] }], [1, { root: [0, 0, 0, 1.05, .8], body: [15, 0, 26], head: [26, 14, 26], core: [0, 0, 0, .7, .3], hair: [10, 0, 0, .3, .08], fireF: [10, 0, 0, .3, .08], armF: [-46, 0, 30], hammer: [-34, 0, 20], armB: [34, -10, 30], bubble: [0, 0, 0, .5, .5], legF: [-6], legB: [6] }]] }
    },
    pal: { iron: '#4a5a80', iron2: '#2a3350', steel: '#8a9cc4', brass: '#cf9440', copper: '#a85a2c', leather: '#7a4526', leather2: '#4c2a1c', lava: '#ff7a1e', ember: '#d63a1a', fire: '#ffc23c', white: '#fff3bf', black: '#0d0b12', teal: '#2ab8b0', violet: '#8a4ad8' },
    parts: [
      /* 背上的管風琴煙囪 */
      { id: 'pipes', pv: [560, 420], par: 'body', draw(g) {
        const P = [[806, 300, 17], [776, 236, 20], [738, 168, 23], [372, 262, 18], [408, 196, 21], [452, 128, 24]];
        for (const [x, y, w] of P) {
          flame(g, x, y + 6, w * 2.3, 66 + w, -20, 3);
          tube(g, `${x},${y} ${x},490`, [w, w], 3, (i, j) => [j === 2 ? 'copper' : 'brass', [.44, .74, .42][j]], { rows: [-1, -.45, .1, 1], lead: 4.4 }); g.s('brass', `#${x - w - 5},${y - 5} ${x + w + 5},${y - 5} ${x + w + 5},${y + 11} ${x - w - 5},${y + 11}`, { cut: 'v2', lead: 3.8, t: .6 });
          g.s('black', `${x - w * .62},${y + 96}! ${x - w * .6},${y + 60} ${x},${y + 38}! ${x + w * .6},${y + 60} ${x + w * .62},${y + 96}! ${x},${y + 108}!`, { lead: 3 }); g.s('lava', `${x - w * .34},${y + 92}! ${x - w * .34},${y + 66} ${x},${y + 50}! ${x + w * .34},${y + 66} ${x + w * .34},${y + 92}!`, { lead: 0, glow: .95, t: .62 });
        }
      } },
      /* 遠側手臂：吹管與熔玻璃 */
      { id: 'armB', pv: [724, 396], par: 'body', draw(g) {
        g.s('iron', '690,350 750,356 800,430 846,520 838,590 790,606 748,560 706,470', FE({ cut: 'a62:4+x60', t: .42, lead: 5 })); seam(g, '736,440 768,470 790,520', 5);
        g.s('iron', '776,560 800,610 856,602 908,540 918,494 876,464 830,494', FE({ cut: 'a-46:4+x54', t: .5, lead: 5 })); g.s('leather', '#826,494 872,456 926,500 884,552', { cut: 'a-46:3', t: .5, lead: 4 }); trim(g, 'brass', '818,500 852,520 878,558', '806,512 838,534 866,572', 5, .5); g.circle('brass', 808, 584, 26, { cut: 'r7@808,584', n: 10, lead: 4, t: .5 }); g.circle('lava', 808, 584, 11, { glow: .9, lead: 2.4 });
        /* 吹管 */
        tube(g, '782,372 1000,560', [11, 11], 9, (i, j) => [i % 3 === 2 ? 'brass' : 'steel', [.7, .42][j]], { lead: 4 }); g.s('brass', '#768,352 792,348 806,384 780,392', { cut: 'v2', lead: 3.6, t: .6 });
        /* 拳 */
        g.s('leather', '862,440 896,424 930,446 930,494 898,512 866,492', { cut: 'x34', t: .5, lead: 4.2 }); for (let i = 0; i < 4; i++) g.at(884 + i * 13, 440 + i * 11, { r: 40 }, g => { g.s('leather', '-9,-6 0,-14 12,-10 14,18 4,26 -8,18', { t: .62 - i * .04, lead: 3.2 }); });
      } },
      { id: 'bubble', pv: [1000, 560], par: 'armB', draw(g) {
        halo(g, 'lava', 1046, 604, 118, .04);
        /* 旋臂：每圈往前扭一段，芯是白熱、邊緣冷成暗紅 */
        const N = 11, RR = [15, 34, 54, 74], P = (k, i) => { const a = (i + k * .95) / N * TAU, r = RR[k] * (k === 3 ? 1 + Math.sin(a * 2 + .6) * .045 : 1); return [1050 + Math.cos(a) * r, 606 + Math.sin(a) * r * 1.03]; }, out = [], cs = [];
        for (let i = 0; i < N; i++) { const a = (i + 2.85) / N * TAU; out.push(P(3, i), P(3, i + .5)); cs.push([[P(0, i), P(0, i + 1), P(1, i + 1), P(1, i)], i % 2 ? '#fff0b0' : '#ffd860', .74], [[P(1, i), P(1, i + 1), P(2, i + 1), P(2, i)], i % 2 ? '#ffc23a' : '#ff8a22', .62], [[P(2, i), P(2, i + 1), P(3, i + 1), P(3, i + .5), P(3, i)], i % 2 ? '#ff7a1c' : '#d8380e', .54 - Math.sin(a) * .1]); }
        mesh(g, out, cs, { lead: 4.8, inner: 2, glow: .75, jit: .04 }); g.circle('white', 1050, 606, 16, { n: 11, lead: 2.2, glow: 1, t: .92 });
        for (const [x, y, r] of [[968, 640, 7], [1010, 716, 8], [1100, 712, 6], [1136, 560, 5], [1128, 684, 4]]) g.circle('fire', x, y, r, { n: 7, lead: 2.2, glow: 1, t: .64 });
        g.s('white', '1092,558 1110,584 1114,616 1104,600 1094,578', { lead: 0, t: .8, glow: 1, a: .85 }); g.s('fire', '1040,680! 1060,678! 1056,708 1050,722! 1044,706', { lead: 3, glow: .9, t: .56 });
      } },
      { id: 'legB', pv: [630, 710], par: 'root', tf: { dx: 26 }, draw(g) {
        g.s('iron2', '566,690 690,690 716,800 700,850 596,850 576,780', FE({ cut: 'x56', t: .46, lead: 4.8 }, 1)); g.s('iron', '#592,826 706,820 732,890~ 716,966 606,970 586,900~', FE({ cut: 'v3+h2', t: .42, lead: 4.8 })); g.s('brass', '#640,846 660,842 668,948 646,950', { cut: 'h5', t: .46, lead: 3.4 }); seam(g, '700,850 712,890 700,936', 5); seam(g, '610,860 602,900 612,940', 4);
        g.s('brass', '#582,820 648,790 720,814 652,856', { cut: 'r6@650,822', t: .44, lead: 4.2 }); g.s('iron', '592,956! 712,948! 778,978 812,1010! 586,1010!', FE({ cut: 'v5', t: .44, lead: 4.8 })); trim(g, 'brass', '588,946 650,952 718,940', '590,968 650,974 726,960', 5, .44); rivets(g, [[742, 984], [768, 992]], 6);
      } },
      { id: 'legF', pv: [430, 710], par: 'root', tf: { dx: -26 }, draw(g) {
        g.s('iron2', '360,690 500,690 494,790 470,850 352,850 338,780', FE({ cut: 'x56', t: .5, lead: 4.8 }, 1)); g.s('iron', '#334,820 470,828 484,900~ 466,972 338,970 318,896~', FE({ cut: 'v3+h2', t: .54, lead: 5 })); g.s('brass', '#390,858 414,858 412,958 388,956', { cut: 'h5', t: .58, lead: 3.6 }); seam(g, '452,850 464,900 450,950', 7); seam(g, '350,860 340,904 354,950', 5);
        g.s('brass', '#320,814 398,780 482,820 402,866', { cut: 'r7@400,824', t: .54, lead: 4.4 }); g.circle('lava', 400, 824, 14, { glow: .9, lead: 3 }); g.s('iron', '326,960! 470,960! 540,980 580,1010! 306,1010!', FE({ cut: 'v6', t: .54, lead: 5 })); trim(g, 'brass', '318,950 400,958 480,950', '314,974 400,982 488,972', 7, .54); rivets(g, [[508, 990], [540, 998]], 7);
      } },
      { id: 'body', pv: [540, 700], par: 'root', draw(g) {
        g.s('iron', '304,410 344,336 440,300 560,292 684,308 750,366 760,452 722,566 662,650 560,690 446,676 372,610 318,510', FE({ cut: 'r14@556,500+x80', t: .44, vol: 1, lead: 5.4 }));
        g.s('iron2', '#412,630 700,622 690,712 420,718', FE({ cut: 'v6', t: .5, lead: 4.4 }, 1));
        /* 胸板的明暗與熔縫 */
        g.s('iron', '336,420 380,350 452,344 462,420 446,520 390,540 344,480', FE({ cut: 'x56', t: .62, lead: 4.6 })); g.s('iron', '650,346 712,366 738,430 716,520 668,540 648,460', FE({ cut: 'x56', t: .46, lead: 4.6 }));
        seam(g, '344,460 388,496 398,556 430,606', 10); seam(g, '388,496 420,480 432,452', 7); seam(g, '372,366 404,396 398,440', 7); seam(g, '740,450 706,476 700,530 676,584', 9); seam(g, '706,476 690,440 700,410', 6);
        rivets(g, [[356, 420], [440, 360], [432, 510], [686, 366], [724, 424], [684, 520]], 7);
        /* 銅管：從爐膛接到肩 */
        tube(g, '458,596 402,612 368,560 340,470', [13, 13], 7, (i, j) => [i % 2 ? 'copper' : 'brass', [.62, .4][j]], { lead: 3.8 }); tube(g, '650,592 700,594 724,540 742,460', [12, 12], 6, (i, j) => [i % 2 ? 'copper' : 'brass', [.52, .32][j]], { lead: 3.8 });
      } },
      { id: 'core', pv: [556, 630], par: 'body', draw(g) {
        halo(g, 'lava', 556, 540, 150, .03);
        g.at(556, 640, {}, g => g.s('lava', arch(84, 88, 226, 0), { cut: 'r9@0,0+x46', lead: 3, t: .5, vol: 0, glow: .85, hexFn: (x, y) => { const d = Math.hypot((x - 556) * 1.2, y - 634); return d < 62 ? '#fff0b0' : d < 104 ? '#ffc83c' : d < 150 ? '#ff8a22' : '#dc421a'; } }));
        flame(g, 556, 640, 150, 190, 8, 5);
      } },
      { id: 'grate', pv: [540, 700], par: 'body', draw(g) {
        /* 爐門：尖拱鐵框＋爐柵 */
        g.at(556, 644, {}, g => {
          const A = arch(108, 112, 256, 0), B = arch(104, 112, 256, 23), n = A.length, cells = []; for (let i = 0; i < n - 1; i++) cells.push([[A[i], A[i + 1], B[i + 1], B[i]], i % 2 ? 'brass' : 'copper', .56 + (i % 2 ? .06 : -.02) - i / n * .14]); mesh(g, A.concat(B.slice().reverse()), cells, { lead: 5, inner: 2.2 });
          for (const x of [-42, 0, 42]) g.s('iron2', `#${x - 7},-8 ${x + 7},-8 ${x + 6},${x ? -188 : -226} ${x - 6},${x ? -188 : -226}`, { cut: 'h4', t: .44, lead: 3.6 }); g.s('iron2', '#-86,-104 86,-104 86,-90 -86,-90', FE({ cut: 'v5', t: .5, lead: 3.6 }, 1));
          g.gem('fire', 0, -250, 19, { lead: 3.6 });
          g.s('brass', '#-116,-14 116,-14 104,18 -104,18', { cut: 'v9', t: .56, lead: 4.8 }); for (const [x, l, w] of [[-62, 46, 11], [-20, 82, 14], [34, 56, 12], [74, 34, 9]]) g.s('lava', [[x - w, 10, 1], [x + w, 10, 1], [x + w * .5, l * .5, 0], [x + w * .8, l * .86, 0], [x, l + 10, 0], [x - w * .8, l * .86, 0], [x - w * .5, l * .5, 0]], { lead: 3, glow: .9, t: .62, cut: 'h2' });
        });
        /* 皮圍裙：燒焦的下襬 */
        const hem = [-14, 22, -20, 26, -8, 24, -22, 18]; drape(g, '350,872 520,916 722,860', '342,914 520,958 730,902', 8, 1, (i) => [i % 3 === 1 ? 'lava' : 'ember', .4 + (i % 2 ? .1 : 0)], { hem: i => hem[i] + 6, lead: 4.6, glow: .55 });
        const ap = drape(g, '408,700 540,722 702,692', '346,888 520,932 726,876', 8, 3, (i, j, u, v) => [j === 2 ? 'leather2' : 'leather', .58 + (i % 2 ? .07 : -.05) - v * .06 - u * .1], { mid: '366,796 530,826 722,784', hem: i => hem[i] * .8, lead: 5.2 });
        g.on(ap, g => { g.ink('420,700 404,800 372,900', 4, { a: .55 }); g.ink('690,700 700,790 706,880', 4, { a: .55 }); });
        pane(g, 632, 838, .98, 9, ['#2ad0d8', '#e8357a', '#ffc93c', '#7a5cff', '#3ad07a']); g.s('leather', '#566,792 684,780 692,866 572,878', { cut: 'v3+h2', t: .64, lead: 4.4 }); for (let i = 0; i < 6; i++) { g.ink(`#${573 + i * 19},${800 - i * 2} ${584 + i * 19},${799 - i * 2}`, 3, { c: 'fire', taper: 'none', a: .8 }); }
        /* 鍊帶、玻璃瓶 */
        chain(g, '368,676 440,716 540,732 640,716 712,678', 12, 17, 'steel'); phial(g, 438, 780, 1.3, 'teal', 6); phial(g, 500, 800, 1.05, 'violet', -6); pane(g, 392, 874, .62, 10, ['#e8357a', '#ff8a3a', '#ffc93c']); chain(g, '376,640 340,720 330,800', 5, 13, 'steel'); g.s('steel', '322,806 338,806 340,836 356,848 366,832 380,838 366,870 340,866 324,842', { lead: 3.4, t: .56 });
      } },
      { id: 'hair', pv: [600, 170], par: 'head', draw(g) { flame(g, 582, 178, 176, 170, -58, 6); } },
      { id: 'head', pv: [590, 350], par: 'body', draw(g) {
        g.at(...HEAD, g => {
          g.s('leather2', '-98,-64 -54,-110 20,-116 74,-88 88,-30 70,70 24,136 -70,140 -124,80 -118,0', { cut: 'x44', t: .46, lead: 5 }); g.ink('-92,30 -84,80 -60,120', 4, { taper: 'end' }); g.ink('-104,-30 -90,-70 -56,-98', 4, { taper: 'end' });
          /* 焊接面具：以鼻稜分成受光面與背光面 */
          g.s('iron', '#-72,-70 -10,-98~ 30,-104 34,132 6,134~ -34,104~ -66,52~ -78,-10', FE({ cut: 'x44', t: .64, lead: 5.2 })); g.s('iron', '#30,-104 74,-86~ 92,-52 94,12~ 76,76~ 46,122~ 34,132', FE({ cut: 'x40', t: .42, lead: 5.2 }));
          g.s('steel', '#24,-102 36,-102 40,-32 28,-32', { t: .7, lead: 3 }); g.s('steel', '#28,30 40,30 38,128 32,130', { cut: 'h2', t: .64, lead: 3 });
          /* 單眼縫 */
          g.s('black', '#-68,-28 32,-14 96,-30 96,12 32,24 -70,12', { lead: 5, t: .4 }); halo(g, 'lava', 34, 0, 62, .07, { ry: .4 });
          g.s('lava', '#-58,-16 32,-4 88,-18 88,2 32,14 -58,2', { cut: 'v7', lead: 2.4, glow: 1, t: .56, hexFn: (x, y) => { const d = Math.abs(x - 660); return d < 24 ? '#fff3bf' : d < 54 ? '#ffd050' : '#ff8a22'; } }); g.s('white', '#42,-7~ 54,-12~ 62,-3~ 54,8~ 42,7~', { lead: 0, glow: 1, t: 1 });
          /* 眉板 */
          g.s('iron2', '#-82,-66 32,-44 104,-72 102,-34 32,-12 -80,-30', FE({ cut: 'v6', t: .54, lead: 4.8 }, 1)); g.ink('-78,-32 32,-13 102,-36', 5, { taper: 'none' }); rivets(g, [[-60, -48], [-16, -39], [66, -47]], 6);
          /* 散熱縫 */
          for (const [x, y, h] of [[-44, 40, 34], [-26, 44, 46], [-8, 48, 54], [10, 52, 60], [50, 50, 54], [66, 44, 40]]) { g.s('black', `#${x - 6},${y - 4} ${x + 6},${y - 2} ${x + 5},${y + h} ${x - 5},${y + h - 2}`, { lead: 2.6 }); g.s('lava', `#${x - 2.6},${y + 2} ${x + 2.6},${y + 3} ${x + 2},${y + h - 5} ${x - 2},${y + h - 6}`, { lead: 0, glow: 1, t: .62 }); }
          /* 熔淚 */ g.s('fire', '-42,2! -32,3! -33,26 -30,44 -37,52 -43,43 -40,24', { lead: 2.6, glow: 1, t: .6 });
          seam(g, '-60,-86 -44,-74 -48,-60', 4); seam(g, '-70,40 -56,56 -58,74', 4);
          g.circle('brass', -82, -12, 25, { cut: 'r8@-82,-12', n: 10, lead: 4.4, t: .56 }); g.circle('iron2', -82, -12, 11, { lead: 3, n: 6 });
        });
      } },
      { id: 'gorget', pv: [540, 700], par: 'body', draw(g) {
        g.s('iron', '#446,344 520,374~ 600,382~ 690,356 722,318 706,384~ 612,412~ 510,404~ 436,374', FE({ cut: 'v8', t: .52, lead: 5 })); trim(g, 'brass', '438,340 520,370 606,378 724,316', '444,357 520,387 608,396 720,335', 10, .58);
      } },
      /* 揮鎚的手臂：拳可再獨立轉腕 */
      { id: 'armF', pv: [346, 404], par: 'body', draw(g) {
        g.s('iron', '372,360 392,440 320,506 222,530 150,500 148,430 220,392 300,352', FE({ cut: 'a10:4+x56', t: .54, lead: 5.2 })); seam(g, '300,400 262,440 206,452', 7); g.ink('330,480 280,500 226,510', 4, { a: .6 });
        g.s('iron', '216,520 150,536 92,480 64,390 84,310 140,286 184,320 206,400', FE({ cut: 'h4+x58', t: .6, lead: 5.4 })); seam(g, '112,350 132,400 120,450', 6); g.ink('186,350 184,410 196,460', 4, { a: .6 });
        trim(g, 'brass', '74,384 140,392 206,372', '78,404 142,412 208,392', 7, .56); g.circle('brass', 176, 488, 36, { cut: 'r8@176,488', n: 10, lead: 4.6, t: .54 }); g.circle('lava', 176, 488, 15, { glow: .9, lead: 3 });
        g.s('leather', '#74,322 178,300 172,238~ 82,250~', { cut: 'v4', t: .56, lead: 4.6 }); trim(g, 'brass', '70,314 126,316 182,296', '70,334 126,338 188,314', 6, .58);
      } },
      { id: 'hammer', pv: [130, 230], par: 'armF', draw(g) {
        g.at(130, 236, { r: 12 }, g => {
          tube(g, '0,150 0,-150', [12, 12], 9, (i, j) => [i % 4 === 1 ? 'brass' : 'leather2', [.66, .46][j]], { lead: 4.2 }); g.s('brass', '#-19,146 19,146 24,166 0,184 -24,166', { cut: 'v3', lead: 4, t: .56 });
          /* 鎚頭：半熔的鐘 */
          g.at(0, -136, {}, g => {
            g.s('iron', '#-108,-62 104,-66 118,-50 118,52 102,66 -106,60 -128,40 -128,-44', FE({ cut: 'x64', t: .5, lead: 5.6, vol: 1 })); g.s('steel', '#104,-66 118,-50 118,52 102,66 92,54 92,-54', { cut: 'h3', t: .62, lead: 4 }); g.s('steel', '#-108,-62 -128,-44 -128,40 -106,60 -96,48 -96,-50', { cut: 'h3', t: .56, lead: 4 });
            for (const x of [-66, 62]) g.s('brass', `#${x - 13},-68 ${x + 13},-68 ${x + 13},66 ${x - 13},66`, { cut: 'h5', t: .56, lead: 4 });
            g.circle('brass', -2, -2, 43, { cut: 'r10@-2,-2', n: 14, lead: 4.2, t: .56 }); g.circle('lava', -2, -2, 32, { cut: 'r8@-2,-2', n: 12, lead: 3, glow: .9, t: .54 }); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, c = Math.cos(a), s = Math.sin(a); g.s('fire', [[-2 + c * 7, -2 + s * 7, 1], [-2 + c * 17 - s * 7, -2 + s * 17 + c * 7, 0], [-2 + c * 28, -2 + s * 28, 1], [-2 + c * 17 + s * 7, -2 + s * 17 - c * 7, 0]], { lead: 2, glow: 1, t: .6 }); } g.circle('white', -2, -2, 8, { lead: 1.6, glow: 1, t: .8, n: 8 });
            seam(g, '-92,-30 -78,-8 -88,24', 5); seam(g, '84,-40 78,-10 86,14 80,40', 5);
          });
        });
      } },
      { id: 'fistF', pv: [130, 230], par: 'hammer', draw(g) {
        g.at(130, 236, { r: 10 }, g => { g.s('leather', '-42,-26 -20,-44 26,-42 46,-20 42,26 14,42 -30,38 -46,10', { cut: 'x36', t: .52, lead: 4.6 }); for (let i = 0; i < 4; i++) g.s('leather', `${-38 + i * 21},${-26} ${-28 + i * 21},${-40} ${-18 + i * 21},${-26} ${-17 + i * 21},${20} ${-27 + i * 21},${30} ${-38 + i * 21},${20}`, { cut: 'h2', t: .66 - i * .05, lead: 3.6 }); rivets(g, [[-28, -14], [-7, -14], [14, -14], [35, -14]], 5, 'steel'); });
      } },
      { id: 'fireF', pv: [322, 330], par: 'body', draw(g) { flame(g, 318, 334, 156, 176, -44, 5); } },
      { id: 'pauldron', pv: [346, 404], par: 'body', draw(g) {
        g.s('iron', '234,452 226,392 256,336 316,306 388,316 432,364 436,424 400,462 316,474', FE({ cut: 'r9@330,470+x56', t: .52, lead: 5.6, vol: 1 }));
        for (let i = 0; i < 4; i++) { const x = 272 + i * 36; g.s('black', `${x},${392 - i * 2}! ${x + 8},${350 - Math.sin(i / 3 * 3) * 14} ${x + 20},${392 - i * 2}! ${x + 18},${430}! ${x + 2},${432}!`, { lead: 3 }); g.s('lava', `${x + 4},${396 - i * 2}! ${x + 9},${362 - Math.sin(i / 3 * 3) * 14} ${x + 16},${396 - i * 2}! ${x + 14},${426}! ${x + 5},${427}!`, { lead: 1.6, glow: .95, cut: 'h3', hexFn: (a, y) => y > 408 ? '#ffe27a' : y > 384 ? '#ffb02e' : '#ff7a1e' }); }
        trim(g, 'brass', '224,454 316,478 404,464 440,424', '236,438 316,458 392,446 424,410', 9, .56, { lead: 4.4 }); rivets(g, [[262, 340], [318, 314], [384, 326]], 8);
      } },
    ]
  });
})(globalThis.G);
