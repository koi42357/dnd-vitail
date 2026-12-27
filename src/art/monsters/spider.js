/* 晶背蛛 — 背著一座晶洞的獵手：獵物先聽見水晶互相敲擊的聲音，然後才看見紅色的眼睛 */
(function (G) {
  'use strict';
  const rad = Math.PI / 180;
  /* 沿曲線的帶狀片，橫向切片；color 可給陣列依序輪替 */
  function ribbon(g, color, path, ws, o) {
    const q = G.art.geo.flatten(path, false, 6), n = q.length, A = [], B = [], N = (o && o.n) || 4, cols = [].concat(color);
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
  /* 水晶柱：六個刻面，朝 deg 方向長出；左上方的面較亮 */
  function crystal(g, x, y, deg, L, w, o) {
    o = o || {}; const f = Math.cos(deg * rad) > .2 ? 1 : -1, p = (a, b) => [a * L, b * w * f, 1], d = o.d || 0, A = p(.7, -.5), B = p(.8, -.12), C = p(.85, .2), D = p(.74, .5), T = [L, -w * .04 * f, 1], c = o.c || ['c1', 'c2', 'c3'];
    g.at(x, y, { r: deg }, g => mosaic(g, [p(0, -.5), A, T, D, p(0, .5)], [{ c: c[0], q: [p(0, -.5), A, B, p(0, -.14)], t: .66 + d }, { c: c[1], q: [p(0, -.14), B, C, p(0, .22)], t: .5 + d }, { c: c[2], q: [p(0, .22), C, D, p(0, .5)], t: .4 + d }, { c: c[0], q: [A, T, B], t: .84 + d }, { c: c[1], q: [B, T, C], t: .66 + d }, { c: c[2], q: [C, T, D], t: .5 + d }], { lead: o.lead || 3.6, inner: o.inner || 1.7, vol: 0, jit: .03, glow: o.glow == null ? .2 : o.glow }));
  }
  /* 蜘蛛腿：股節、脛節、水晶尖足；關節有晶刺 */
  function leg(g, h, k, a, t, w, far) {
    const c = far ? ['ch3', 'ch2'] : ['ch1', 'ch2'], T = far ? .4 : .54, mid = (p, q, s, b) => { const dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy); return [p[0] + dx * s - dy / L * b, p[1] + dy * s + dx / L * b, 0]; }, b = k[0] > h[0] ? -1 : 1;
    const L3 = Math.hypot(t[0] - a[0], t[1] - a[1]), nx = -(t[1] - a[1]) / L3, ny = (t[0] - a[0]) / L3, m = mid(a, t, .4, -b * L3 * .07);
    mosaic(g, [[a[0] + nx * w * .34, a[1] + ny * w * .34, 1], [m[0] + nx * w * .24, m[1] + ny * w * .24, 1], [t[0], t[1], 1], [m[0] - nx * w * .24, m[1] - ny * w * .24, 1], [a[0] - nx * w * .34, a[1] - ny * w * .34, 1]], [{ c: far ? 'c3' : 'c2', q: [[a[0] + nx * w * .34, a[1] + ny * w * .34, 1], [m[0] + nx * w * .24, m[1] + ny * w * .24, 1], [m[0], m[1], 1], [a[0], a[1], 1]], t: T }, { c: far ? 'c3' : 'c1', q: [[a[0], a[1], 1], [m[0], m[1], 1], [m[0] - nx * w * .24, m[1] - ny * w * .24, 1], [a[0] - nx * w * .34, a[1] - ny * w * .34, 1]], t: T + .1 }, { c: far ? 'c3' : 'c1', q: [[m[0] + nx * w * .24, m[1] + ny * w * .24, 1], [t[0], t[1], 1], [m[0], m[1], 1]], t: T + .08 }, { c: far ? 'c3' : 'c2', q: [[m[0], m[1], 1], [t[0], t[1], 1], [m[0] - nx * w * .24, m[1] - ny * w * .24, 1]], t: T + .2 }], { lead: far ? 3.2 : 3.8, inner: 1.5, vol: 0, jit: .02, glow: far ? .08 : .16 });
    ribbon(g, c, [[k[0], k[1], 0], mid(k, a, .5, -b * w * .35), [a[0], a[1], 0]], [w * .6, w * .86, w * .78, w * .5], { n: 4, lead: far ? 3.4 : 4.2, t: T - .04 });
    const an = Math.atan2(k[1] - h[1], k[0] - h[0]) / rad; crystal(g, k[0], k[1], an - b * 8, w * 1.35, w * .5, { lead: 2.8, d: far ? -.12 : 0, glow: far ? .1 : .25 }); crystal(g, k[0], k[1], an + b * 34, w * .95, w * .4, { lead: 2.6, d: far ? -.14 : -.04, glow: far ? .1 : .25 });
    ribbon(g, c, [[h[0], h[1], 0], mid(h, k, .55, b * w * .3), [k[0], k[1], 0]], [w * .7, w * 1.2, w * 1.02, w * .6], { n: 4, lead: far ? 3.4 : 4.4, t: T }); g.circle(far ? 'ch3' : 'ch1', h[0], h[1], w * .52, { n: 9, lead: 3.4, t: T - .04 });
    g.circle(far ? 'ch2' : 'ch0', k[0], k[1], w * .46, { n: 8, lead: 3, t: T + .06, cut: 'v2' }); g.circle(far ? 'ch3' : 'ch1', a[0], a[1], w * .36, { n: 8, lead: 2.8, t: T + .06 });
  }
  const eye = (g, x, y, r, rx) => { g.circle('dark', x, y, r * 1.4, { n: 10, rx, lead: 1.6 }); g.circle('eye', x, y, r, { n: 9, rx, lead: 1.8, glow: .85, t: .5, vol: .4, cut: r > 9 ? `r5@${x},${y}` : '0', inner: 1.1 }); g.circle('eyeL', x - r * .3 * (rx || 1), y - r * .34, r * .3, { n: 6, lead: 0, glow: 1, t: .8 }); };

  G.figure('spider', {
    w: 740, h: 510, gy: 480, top: 84, rig: 'beast', crop: [434, 214, 200, 200],
    pal: { ch0: '#8d7cc4', ch1: '#5c4c96', ch2: '#41346f', ch3: '#2c2350', c1: '#d070ff', c2: '#9a34ea', c3: '#5a1cb4', ag1: '#f4d8ff', ag2: '#8a4fd8', ag3: '#3a1f78', core: '#ff7af0', eye: '#ff2f4e', eyeL: '#ffd8c8', dark: '#0c0714', fang: '#efe2d0', venom: '#4dffb0', fur: '#2a1f48' },
    idle: { body: { r: .8, sp: 2.2, sy: .014 }, tail: { r: 2.4, sp: 1.5, ph: 1, sy: .02 }, head: { r: 2.4, sp: 2.2, ph: .7 }, jaw: { r: 6, sp: 3.4 }, legFB: { r: 2.6, sp: 1.7, ph: .4 }, legFF: { r: .7, sp: 2.2 }, legBF: { r: .6, sp: 2.2, ph: .5 }, legBB: { r: .8, sp: 1.9, ph: 1 } },
    acts: {
      attack: { hit: .46, dur: .8, keys: [[0, {}], [.32, { root: [-40, 4, -13, 1, 1.02], legFF: [-34, 0, -6], legFB: [-40, 0, -8], legBF: [12], legBB: [12], head: [-8], jaw: [-24], tail: [-8] }], [.46, { root: [100, -12, 7, 1.06, .97], legFF: [24, 16, 0], legFB: [30, 14, 0], legBF: [-14], legBB: [-14], head: [10, 12, 6], jaw: [18], tail: [14] }], [.62, { root: [94, 0, 5, 1.03, .98], legFF: [16, 12, 0], legFB: [20, 10, 0], legBF: [-10], legBB: [-10], head: [12, 14, 10], jaw: [4], tail: [8] }], [1, {}]] },
      cast: { hit: .5, dur: 1.05, keys: [[0, {}], [.36, { root: [-12, 14, 4, 1.03, .94], tail: [-10, 0, 6, .96, .96], head: [6], legFF: [6], legFB: [8] }], [.5, { root: [14, -4, -4, 1, 1.03], tail: [40, 26, -10, 1.1, 1.1], head: [10, 6, 6], jaw: [-20], legFF: [-6], legFB: [-22] }], [.76, { root: [10, 0, -3], tail: [34, 22, -8, 1.06, 1.06], head: [8, 4, 4], jaw: [-10], legFB: [-14] }], [1, {}]] },
      buff: { hit: .45, dur: .95, keys: [[0, {}], [.4, { root: [0, -10, -9, 1, 1.03], legFF: [-22], legFB: [-34], head: [-12], jaw: [-26], tail: [12, 0, 0, 1.12, 1.12] }], [.72, { root: [0, -6, -7], legFF: [-16], legFB: [-24], head: [-8], jaw: [-14], tail: [8, 0, 0, 1.06, 1.06] }], [1, {}]] }
    },
    parts: [
      { id: 'legBB', pv: [404, 300], par: 'root', draw(g) { leg(g, [398, 300], [222, 216], [122, 322], [62, 462], 25, true); leg(g, [410, 300], [330, 178], [262, 340], [236, 466], 25, true); } },
      { id: 'legFB', pv: [474, 286], par: 'root', draw(g) { leg(g, [466, 292], [540, 190], [604, 330], [618, 466], 25, true); leg(g, [480, 284], [602, 158], [686, 256], [716, 380], 26, true); } },
      { id: 'tail', pv: [382, 286], par: 'body', draw(g) {
        const E = (a, k) => [258 + Math.cos(a * rad) * 124 * k, 246 + Math.sin(a * rad) * 88 * k];
        /* 背後一排大水晶 */
        for (const [a, d, L, w] of [[-166, -168, 70, 26], [-148, -150, 96, 32], [-60, -58, 88, 32], [-128, -130, 124, 38], [-82, -76, 118, 38], [-105, -104, 146, 46]]) { const p = E(a, .72); crystal(g, p[0], p[1], d, L, w, { glow: .18 }); }
        const b = g.s(['ch1', 'ch2', 'ch1'], '388,284! 378,234 330,184 262,162 192,172 142,214 126,262 146,308 200,334 268,336 332,326', { cut: 'r11@262,262+x64', t: .46, lead: 5, vol: 1 });
        g.s('ch3', '132,284 110,292 96,306! 112,312 124,322 142,310', { cut: 'v3', lead: 3.4, t: .5 }); g.s('fang', '#102,300 84,302 100,310', { lead: 2 });
        /* 晶洞剖面：瑪瑙同心環 */
        const O = (k, n) => Array.from({ length: n }, (_, i) => { const a = i / n * 360, w = 1 + .1 * Math.sin(i * 2.1) + .05 * Math.sin(i * 5.3); return [248 + Math.cos(a * rad) * 78 * k * w, 246 + Math.sin(a * rad) * 52 * k * w, 0]; });
        g.on(b, g => { g.s('ag3', O(1.16, 14), { cut: 'r14@248,246', lead: 3.6, t: .5 }); g.s('ag1', O(1, 14), { cut: 'r12@248,246', lead: 3, t: .5 }); g.s('ag2', O(.84, 14), { cut: 'r14@248,246', lead: 2.8, t: .5, glow: .15 }); g.s('dark', O(.66, 14), { lead: 2.8 }); });
        for (const [x, y, d, L, w] of [[206, 262, -30, 40, 16], [290, 262, -152, 40, 16], [222, 276, -58, 48, 18], [276, 276, -122, 46, 18], [248, 280, -92, 60, 22]]) crystal(g, x, y, d, L, w, { lead: 2.6, inner: 1.3, glow: .7, c: ['ag1', 'core', 'c2'] });
        /* 前排小水晶 */
        for (const [a, d, L, w] of [[-154, -160, 48, 20], [-134, -138, 62, 24], [-54, -46, 56, 22], [-116, -120, 74, 28], [-72, -68, 70, 26], [-94, -92, 84, 30]]) { const p = E(a, .9); crystal(g, p[0], p[1], d, L, w, { glow: .2, d: .02, lead: 3.4 }); }
        g.ink('372,250 330,204 288,182', 4, { taper: 'end' }); g.ink('150,300 200,322 262,326', 5, { taper: 'both' });
      } },
      { id: 'body', pv: [420, 330], par: 'root', draw(g) {
        g.s('ch2', '372,270 396,262 408,286 400,316 380,318 366,298', { cut: 'v2', t: .44, lead: 4 });
        g.s(['ch1', 'ch1', 'ch2'], '390,296 396,258 432,238 478,242 510,268 518,304 500,336 456,350 414,340', { cut: 'r8@452,300+x46', t: .5, lead: 4.8 });
        g.s('ch0', '414,262 440,248 474,254 492,276 462,280 430,278', { cut: 'v4', t: .56, lead: 3.4 }); g.ink('400,300 440,300 480,320', 5, { taper: 'end' });
      } },
      { id: 'legBF', pv: [412, 318], par: 'root', draw(g) { leg(g, [396, 318], [282, 318], [190, 384], [128, 480], 29); leg(g, [420, 326], [372, 250], [338, 372], [312, 480], 29); } },
      { id: 'legFF', pv: [456, 300], par: 'root', draw(g) { leg(g, [446, 322], [430, 226], [430, 366], [422, 480], 29); leg(g, [466, 290], [498, 138], [648, 262], [684, 480], 33); } },
      { id: 'jaw', pv: [512, 344], par: 'head', tf: { s: 1.24, ox: 470, oy: 318, dx: 4, dy: -14 }, draw(g) {
        for (const [x, y, s, t] of [[540, 338, .82, .42], [510, 342, 1, .56]]) g.at(x, y, { s }, g => { g.s('fang', '-8,30! 14,28! 24,46 22,68 10,90! 8,66 0,48', { cut: 'h3', lead: 3.6, t: t + .06, vol: .6 }); g.s('ch1', '-18,-14 14,-16 22,8 18,36 0,42 -14,34 -20,10', { cut: 'h3', lead: 4, t }); g.ink('-6,-6 0,14 -2,34', 3, { taper: 'end' }); g.s('venom', '10,86 15,96 10,106 5,96', { lead: 1.6, glow: .9, t: .54 }); });
        ribbon(g, ['ch2', 'ch1'], '486,344 466,374 474,404 492,414', [15, 13, 10, 5], { n: 4, lead: 3.2, t: .5 });
      } },
      { id: 'head', pv: [478, 304], par: 'body', tf: { s: 1.24, ox: 470, oy: 318, dx: 4, dy: -14 }, draw(g) {
        for (const [x, y, d, L, w] of [[488, 276, -138, 34, 15], [556, 276, -44, 28, 13], [503, 268, -114, 46, 18], [540, 268, -68, 40, 16], [522, 266, -91, 56, 20]]) crystal(g, x, y, d, L, w, { lead: 3 });
        g.s(['ch1', 'ch1', 'ch2'], '470,276! 500,258 538,262 562,284 566,316 548,340 516,352 484,342 470,316', { cut: 'x30', t: .5, lead: 4.6 });
        /* 額脊：往中間壓下的甲片 */
        g.s('ch0', '474,274! 500,254 530,262 540,288! 522,284 500,282', { cut: 'v3', lead: 3.4, t: .6 }); g.s('ch0', '574,272! 558,262 544,268 542,290! 554,284 564,284', { cut: 'v2', lead: 3.2, t: .5 });
        eye(g, 518, 306, 14, 1); eye(g, 551, 302, 10.5, .8); eye(g, 492, 304, 8, 1); eye(g, 500, 326, 6, 1); eye(g, 536, 328, 6, 1); eye(g, 556, 322, 4.6, .8); eye(g, 484, 286, 4.6, 1); eye(g, 508, 272, 4.4, 1); eye(g, 530, 274, 4, 1);
        g.ink('496,288 520,288 540,302', 6, { taper: 'start' }); g.ink('568,288 554,288 543,300', 5, { taper: 'start' });
      } },
    ]
  });
})(globalThis.G);
