/* 倒懸聖堂 — 玫瑰之眼：從牆上掙脫的玫瑰花窗，每一格玻璃都睜著眼，斷裂的鉛條垂成觸鬚 */
(function (G) {
  'use strict';
  const geo = G.art.geo, RD = Math.PI / 180, lerp = G.lerp, X = 372, Y = 334;
  function walk(q, n) {
    const a = [0]; for (let i = 1; i < q.length; i++) a.push(a[i - 1] + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]));
    const L = a[a.length - 1], o = [];
    for (let k = 0, i = 0; k <= n; k++) { const d = L * k / n; while (i < q.length - 2 && a[i + 1] < d) i++; const t = (d - a[i]) / ((a[i + 1] - a[i]) || 1); o.push([lerp(q[i][0], q[i + 1][0], t), lerp(q[i][1], q[i + 1][1], t)]); }
    return o.map((p, k) => { const b = o[Math.max(0, k - 1)], c = o[Math.min(n, k + 1)], dx = c[0] - b[0], dy = c[1] - b[1], l = Math.hypot(dx, dy) || 1; return [p[0], p[1], dx / l, dy / l]; });
  }
  const cell = (g, q, hex, t, nx, ny) => { const c = geo.centroid(q), R = g.R; return { q, c, t: G.clamp(t + R.range(-.09, .09) + (R.chance(.08) ? .1 : 0) + (.46 - c[1] / g.fig.h) * .2, .06, .97), hex: g.col(hex), hj: R.range(-.05, .05), nx: G.clamp(nx * .8 + R.range(-.5, .5), -1, 1), ny: G.clamp(ny * .8 + R.range(-.5, .5), -1, 1) }; };
  const raw = (g, poly, cells, o) => { const tf = g.tf; g.tf = null; const op = g.s('#888888', poly.map(p => [p[0], p[1], 1]), Object.assign({}, o, { cut: '0' })); g.tf = tf; op.cells = cells; return op; };
  function ring(g, x, y, r0, r1, a0, a1, n, cols, o) {
    o = o || {}; const T = g.tf || (p => p), P = (r, a) => T([x + Math.cos(a * RD) * r, y + Math.sin(a * RD) * r]), A = [], B = [], cells = [], m = 4;
    for (let i = 0; i <= n * m; i++) { const a = lerp(a0, a1, i / n / m); A.push(P(r1, a)); B.push(P(r0, a)); }
    for (let i = 0; i < n; i++) { const am = lerp(a0, a1, (i + .5) / n) * RD, q = A.slice(i * m, i * m + m + 1).concat(B.slice(i * m, i * m + m + 1).reverse()); cells.push(cell(g, q, cols[i % cols.length], (o.t == null ? .55 : o.t) - Math.cos(am) * .1 - Math.sin(am) * .16, Math.cos(am), Math.sin(am))); }
    return raw(g, A.concat(B.reverse()), cells, o);
  }
  /* 斷裂的鉛條：帶分岔殘根，末端還咬著一塊玻璃 */
  function came(g, path, w0, w1, n, o) {
    o = o || {}; const P = walk(geo.flatten(path, false, 4), n), A = [], B = [], cells = [], h = i => lerp(w0, w1, i / n);
    for (const i of o.stub || []) { const p = P[i], s = i % 2 ? 1 : -1, nx = -p[3] * s, ny = p[2] * s, L = o.sl || 22; g.s('lead', [[p[0] - p[2] * 5, p[1] - p[3] * 5, 1], [p[0] + nx * L + p[2] * 7, p[1] + ny * L + p[3] * 7, 1], [p[0] + nx * (L - 4) + p[2] * 14, p[1] + ny * (L - 4) + p[3] * 14, 1], [p[0] + p[2] * 6, p[1] + p[3] * 6, 1]], { lead: 2.4, t: .5 }); }
    for (let i = 0; i <= n; i++) { const p = P[i]; A.push([p[0] - p[3] * h(i), p[1] + p[2] * h(i)]); B.push([p[0] + p[3] * h(i), p[1] - p[2] * h(i)]); }
    for (let i = 0; i < n; i++) cells.push(cell(g, [A[i], A[i + 1], B[i + 1], B[i]], i % 3 === 1 ? 'lead2' : 'lead', .56, 0, 0));
    raw(g, A.concat(B.reverse()), cells, { lead: 3, inner: 1.2 });
    if (o.shard) { const p = P[n], [c, s, r] = o.shard; g.at(p[0], p[1], { r: (Math.atan2(p[3], p[2]) / RD) - 90 + (r || 0), s }, g => { g.s(c, g.R.pick(SHARDS), { cut: 'x24', lead: 3, glow: .3, t: .56 }); }); }
  }
  const SHARDS = ['#-13,-8 9,-15 17,8 3,40 -9,20', '#-16,-4 2,-18 20,2 -4,34', '#-10,-12 14,-8 20,20 -2,46 -16,14', '#-18,2 -4,-16 12,-10 10,14 -2,30'];
  const pol = (r, a, f) => [X + Math.cos(a * RD) * r, Y + Math.sin(a * RD) * r, f ? 1 : 0];
  /* 左上角碎掉一塊的圓盤 */
  const broken = (r, k) => { const p = []; for (let a = 250; a <= 566; a += 7.9) p.push(pol(r, a)); return p.concat([pol(r, 566.5, 1), pol(224 - k, 210, 1), pol(238 - k, 215, 1), pol(200 - k, 221, 1), pol(228 - k, 227, 1), pol(206 - k, 235, 1), pol(238 - k, 241, 1), pol(r, 249, 1)]); };
  const disc = (g, fn) => g.at(0, 0, { sx: .955, ox: X }, fn);
  /* 花窗的一格花瓣 */
  const petal = (g, a, r0, r1, w, c, o) => g.s(c, [pol(r0, a - w * .55, 1), pol(lerp(r0, r1, .6), a - w * 1.02), pol(lerp(r0, r1, .9), a - w * .72), pol(r1, a, o && o.pt), pol(lerp(r0, r1, .9), a + w * .72), pol(lerp(r0, r1, .6), a + w * 1.02), pol(r0, a + w * .55, 1)], Object.assign({ cut: `r3@${X},${Y}+x46`, lead: 3.4, inner: 1.4, t: .52, vol: .3 }, o));

  G.figure('roseeye', {
    w: 740, h: 800, gy: 770, top: 8, rig: 'float', crop: [238, 200, 268, 268],
    pal: { stone: '#4c3f6b', stone2: '#372b52', gold: '#efb540', gold2: '#b9761f', viol: '#6e33b8', viol2: '#4a2292', mag: '#b62c98', red: '#cc2140', red2: '#7f1234', blue: '#3936a6', hot: '#fff1c9', white: '#f6ead9', gem: '#ffdf73', iris: '#ff9420', iris2: '#ffc93e', void: '#0e0818', lead: '#7d7896', lead2: '#5a5576', wine: '#8e1838' },
    parts: [
      { id: 'tail', pv: [372, 560], par: 'body', draw(g) {
        came(g, '330,560 318,620 338,668 322,716 334,744', 6.5, 4, 10, { stub: [3, 6], shard: ['viol', .8, 10] });
        came(g, '404,566 420,618 402,660 418,704 408,730', 6.5, 4, 10, { stub: [4, 7], shard: ['red', .72, -8] });
        came(g, '368,570 366,630 378,690 366,744', 7.5, 4.5, 11, { stub: [2, 5, 8], shard: ['gold', .85, 0] });
      } },
      { id: 'tailL', pv: [270, 530], par: 'body', draw(g) {
        came(g, '232,508 200,560 214,612 184,652 194,690', 6.5, 3.6, 10, { stub: [3, 6], shard: ['mag', .78, 14] });
        came(g, '280,540 262,594 276,640 254,690', 6.5, 4, 9, { stub: [3, 6], shard: ['gold', .7, -6] });
      } },
      { id: 'tailR', pv: [470, 530], par: 'body', draw(g) {
        came(g, '508,508 540,558 524,606 552,644 540,676', 6.5, 3.6, 10, { stub: [4, 7], shard: ['viol', .74, -12] });
        came(g, '462,540 482,592 466,642 486,688', 6.5, 4, 9, { stub: [3, 5], shard: ['red', .76, 6] });
      } },
      { id: 'bits', pv: [170, 180], par: 'body', draw(g) {
        [[172, 128, 140, 1.5, 'viol'], [128, 172, 96, 1.05, 'gold'], [214, 84, 190, 1.15, 'mag'], [104, 122, 60, .8, 'red'], [152, 70, 160, .8, 'gem'], [206, 160, 128, .8, 'blue']].forEach(([x, y, r, s, c], i) => g.at(x, y, { r, s }, g => g.s(c, SHARDS[i % 4], { cut: 'x26', lead: 3 / s, glow: .3, t: .56 })));
      } },
      { id: 'body', pv: [372, 340], par: 'root', draw(g) {
        /* 圓窗厚度（朝左），顯出它正轉向右方 */
        g.at(-17, 7, { sx: .955, ox: X }, g => g.s('gold2', broken(262, 4), { cut: `r30@${X},${Y}`, t: .32, lead: 4.6, vol: .4 }));
        disc(g, g => {
          /* 外緣卷葉尖飾 */
          for (let i = 0; i < 12; i++) { const a = i * 30 - 90; if (i === 10 || i === 0) continue; if (i % 3 === 0) g.s('gem', [pol(256, a - 5.4, 1), pol(278, a - 4.4), pol(310, a, 1), pol(278, a + 4.4), pol(256, a + 5.4, 1)], { cut: 'v2', t: .54, lead: 3.2, glow: .35 }); else for (const [d, L] of [[-3.4, 24], [3.4, 24], [0, 40]]) g.s('gold', [pol(254, a + d - 2.6, 1), pol(256 + L * .5, a + d * 1.3 - 2.2), pol(256 + L, a + d * 1.7, 1), pol(256 + L * .5, a + d * 1.3 + 2.2), pol(254, a + d + 2.6, 1)], { t: .54, lead: 2.8 }); }
          g.s('gold', [pol(254, -101, 1), pol(278, -99), pol(276, -103, 1), pol(292, -99), pol(300, -94), pol(326, -90, 1), pol(300, -86), pol(292, -81), pol(276, -77, 1), pol(278, -81), pol(254, -79, 1)], { cut: 'v4', t: .56, lead: 3.4 }); g.gem('red', X, Y - 284, 13, { glow: .7 });
          g.s('stone', broken(254, 0), { cut: `r24@${X},${Y}+x80`, t: .4, lead: 4.6, vol: .5 });
          ring(g, X, Y, 238, 263, -112, 206, 40, ['gold', 'gold', 'gold2'], { t: .54, lead: 4.6, inner: 1.8 });
          /* 十二格外花瓣 */
          const cols = ['viol', 'red', 'blue', 'mag']; for (let i = 0; i < 12; i++) { const a = i * 30 - 75; if (i === 10) { petal(g, a, 150, 206, 12.5, 'viol2', { t: .42 }); continue; } petal(g, a, 148, 233, 13, cols[i % 4], { t: .55, glow: .12 }); }
          for (let i = 0; i < 12; i++) { const a = i * 30 - 90; if (i === 10 || i === 11) continue; const p = pol(222, a); g.circle(i % 2 ? 'gem' : 'gold', p[0], p[1], 9.5, { n: 9, cut: '0', lead: 3, glow: .45 }); }
          /* 窗格裡的小眼，全都盯著右邊 */
          for (const [i, s, r] of [[0, 1.05, 14], [1, .8, -8], [2, 1, 6], [3, .82, 16], [4, 1.05, -10], [5, .8, 8], [6, 1, -14], [7, .85, 10], [8, 1.05, -6], [9, .8, 12], [11, 1, -8]]) { const p = pol(192, i * 30 - 75); g.at(p[0], p[1], { r, s }, g => { g.s('gold', '-27,1! -8,-16 14,-14 27,2! 10,16 -10,15', { cut: '0', lead: 2.8, t: .56 }); g.s('white', '-21,1! -6,-11 12,-10 21,2! 8,11 -8,10', { cut: '0', lead: 1.6, t: .6, glow: .25 }); g.circle(i % 2 ? 'red' : 'iris', 5, 0, 8.6, { n: 9, lead: 1.4, glow: .8 }); g.circle('void', 6.5, 0, 4.4, { n: 7, lead: 0, t: .3 }); g.circle('hot', 2.5, -3.6, 1.9, { n: 5, lead: 0, glow: 1, t: .95 }); }); }
          for (const [p, w] of [['208,222 236,246 246,276 270,290', 3.6], ['236,246 262,240 280,252', 2.8], ['196,260 222,272 232,300', 2.8]]) g.ink(p, w, { taper: 'end' });
        });
      } },
      { id: 'wheel', pv: [372, 334], par: 'body', draw(g) {
        disc(g, g => {
          for (let i = 0; i < 12; i++) petal(g, i * 30 - 90, 64, 146, 13.4, ['gold', 'red', 'viol', 'red'][i % 4], { pt: 1, cut: `r2@${X},${Y}+x48`, t: .54, glow: .2, lead: 3 });
          ring(g, X, Y, 138, 153, 0, 360, 36, ['gold', 'gold2', 'gold'], { t: .56, lead: 3.4, inner: 1.5 });
          for (let i = 0; i < 12; i++) { const p = pol(145.5, i * 30 - 75); g.gem('gem', p[0], p[1], 8); }
        });
      } },
      { id: 'head', pv: [376, 334], par: 'body', draw(g) {
        /* 睫刺 */
        for (let i = 0; i < 9; i++) { const a = -158 + i * 17; const x = 376 + Math.cos(a * RD) * 112, y = 330 + Math.sin(a * RD) * 74, L = 34 - Math.abs(i - 4) * 2.4; g.s('stone2', [[x - 8, y + 8, 1], [x + Math.cos(a * RD) * L + 7, y + Math.sin(a * RD) * L, 1], [x + 8, y + 8, 1]], { lead: 2.6, t: .55 }); }
        g.s('gold', '244,338! 278,288 328,254 380,246 436,258 484,294 514,330! 484,376 434,412 376,420 318,406 272,372', { cut: 'r22@376,334', t: .56, lead: 4.6 });
        const e = g.s('white', '260,338! 290,298 334,268 380,260 430,272 472,304 498,331! 470,368 426,398 376,406 324,394 284,366', { cut: 'r15@376,334', t: .56, lead: 3.6, glow: .22 });
        g.on(e, g => { for (const [p, w] of [['262,336 290,334 312,322 322,326', 3.6], ['290,334 306,344 318,342', 2.6], ['276,358 300,360 316,372', 3], ['496,332 474,336 458,328', 3.4], ['474,336 462,346 452,346', 2.6], ['484,356 464,362 452,374', 3], ['300,300 316,306 322,300', 2.6], ['462,300 448,304 440,298', 2.6]]) g.ink(p, w, { c: 'red', a: .85, taper: 'end' }); });
      } },
      { id: 'core', pv: [388, 334], par: 'head', draw(g) {
        const x = 388, y = 334;
        g.circle('wine', x, y, 61, { n: 22, cut: `r20@${x},${y}`, t: .46, lead: 4, glow: .35 });
        for (let i = 0; i < 12; i++) { const a = i * 30, P = (r, d, f) => [x + Math.cos((a + d) * RD) * r, y + Math.sin((a + d) * RD) * r, f ? 1 : 0]; g.s(i % 2 ? 'iris2' : 'iris', [P(18, -12, 1), P(40, -15), P(55, 0, 1), P(40, 15), P(18, 12, 1)], { lead: 1.8, glow: 1, t: .56, vol: .3 }); }
        g.circle('red', x, y, 28, { n: 14, cut: `r8@${x},${y}`, lead: 2.6, glow: .9, t: .54 }); g.circle('void', x + 1, y, 23, { n: 14, lead: 0, t: .2 });
        g.at(371, 321, { r: 34 }, g => g.circle('hot', 0, 0, 10, { rx: .62, n: 10, lead: 0, glow: 1, t: .95 })); g.circle('hot', 402, 350, 4.5, { n: 7, lead: 0, glow: 1, t: .9 });
      } },
      { id: 'lidL', pv: [376, 412], par: 'head', draw(g) {
        g.s('viol2', '262,344! 304,374 352,386 402,384 456,366 498,336! 484,376 434,412 376,420 318,406 272,372', { cut: 'r10@376,250', t: .5, lead: 3.6 }); g.s('gold', '262,344! 304,374 352,386 402,384 456,366 498,336! 458,357 402,374 352,376 304,365', { cut: 'v9', lead: 2.4, t: .56 });
      } },
      { id: 'lidU', pv: [376, 256], par: 'head', draw(g) {
        g.s(['viol', 'viol', 'mag'], '242,340! 278,286 328,252 380,244 436,256 486,292 516,330! 470,316 424,306 380,290 330,292 288,314', { cut: 'r13@380,420+x60', t: .52, lead: 4.2 });
        g.s('gold', '242,340! 288,314 330,292 380,290 424,306 470,316 516,330! 470,328 422,318 380,302 332,304 290,326', { cut: 'v11', lead: 2.8, t: .58 });
        g.ink('300,284 340,264 384,258 430,268', 3.4); g.ink('286,302 330,278 380,272 432,284 470,302', 3);
      } },
    ],
    idle: { root: { dy: 10, sp: 1.2 }, body: { r: 2.2, sp: .8 }, wheel: { r: 34, sp: .45 }, head: { r: 2, sp: .9, ph: 1 }, core: { dx: 9, dy: 3, sp: .7, ph: .4, sx: .03, sy: .03 }, lidU: { dy: 5, sp: 1.5 }, lidL: { dy: 2, sp: 1.5, ph: 3 }, tail: { r: 5, sp: 1.3, ph: 1.2 }, tailL: { r: 7, sp: 1.1, ph: .4 }, tailR: { r: 7, sp: 1.2, ph: 2 }, bits: { dy: 8, r: 5, sp: 1, ph: .8 } },
    acts: {
      attack: { hit: .43, dur: .82, keys: [[0, {}], [.31, { root: [-46, -14, -9, .96, 1.04], lidU: [0, 58, 0, 1, 1.12], lidL: [0, -26, 0, 1, 1.1], core: [0, -10, 0, .72, .72], wheel: [-40], tail: [16], tailL: [18], tailR: [14], bits: [-10, -10, -6] }], [.43, { root: [98, 8, 13, 1.07, .97], lidU: [0, -16, 0, 1.02, .6], lidL: [0, 8, 0, 1, .7], core: [0, 16, 0, 1.34, 1.34], wheel: [70], tail: [-26], tailL: [-30], tailR: [-24], bits: [16, -22, 10] }], [.62, { root: [88, 4, 10, 1.03, .99], lidU: [0, -14, 0, 1.01, .66], lidL: [0, 7, 0, 1, .74], core: [0, 14, 0, 1.24, 1.24], wheel: [86], tail: [-16], tailL: [-18], tailR: [-14], bits: [10, -14, 6] }], [1, {}]] },
      cast: { hit: .5, dur: 1.1, keys: [[0, {}], [.36, { root: [-10, -24, -4, .95, 1.05], lidU: [0, 62, 0, 1, 1.14], lidL: [0, -28, 0, 1, 1.1], core: [0, -6, 0, .7, .7], wheel: [-70], tail: [0, 0, 0, 1, .86], tailL: [-14], tailR: [14] }], [.5, { root: [14, -14, 4, 1.08, 1.06], lidU: [0, -18, 0, 1.04, .52], lidL: [0, 9, 0, 1.02, .64], core: [0, 8, 0, 1.52, 1.52], wheel: [130], tail: [0, 0, 0, 1, 1.08], tailL: [26], tailR: [-26], bits: [40, -20, -20, 1.2, 1.2] }], [.78, { root: [10, -14, 3, 1.05, 1.04], lidU: [0, -16, 0, 1.03, .56], lidL: [0, 8, 0, 1.01, .68], core: [0, 6, 0, 1.4, 1.4], wheel: [200], tailL: [20], tailR: [-20], bits: [30, -14, -14, 1.1, 1.1] }], [1, {}]] },
      buff: { hit: .45, dur: 1, keys: [[0, {}], [.45, { root: [0, -34, 0, 1.07, 1.07], lidU: [0, -12, 0, 1, .7], core: [0, 0, -4, 1.2, 1.2], wheel: [150], tailL: [24], tailR: [-24], bits: [50, -10, -20] }], [.74, { root: [0, -28, 0, 1.05, 1.05], lidU: [0, -8, 0, 1, .8], core: [0, 0, -2, 1.12, 1.12], wheel: [210], tailL: [18], tailR: [-18], bits: [40, -6, -14] }], [1, {}]] },
      hurt: { hit: .1, dur: .5, keys: [[0, {}], [.18, { root: [-48, -8, -14, .96, 1.03], lidU: [0, 64, 0, 1, 1.14], lidL: [0, -28, 0, 1, 1.1], wheel: [-50], tail: [22], tailL: [26], tailR: [20], bits: [-20, -30, -20] }], [1, {}]] }
    }
  });
})(globalThis.G);
