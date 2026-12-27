/* 血玫瑰庭園 — 食人玫瑰：綻開的花心是一張長滿利齒的血口，根鬚纏著沒能回家的英雄 */
(function (G) {
  'use strict';
  const geo = G.art.geo, RD = Math.PI / 180, lerp = G.lerp;
  function walk(q, n) {
    const a = [0]; for (let i = 1; i < q.length; i++) a.push(a[i - 1] + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]));
    const L = a[a.length - 1], o = [];
    for (let k = 0, i = 0; k <= n; k++) { const d = L * k / n; while (i < q.length - 2 && a[i + 1] < d) i++; const t = (d - a[i]) / ((a[i + 1] - a[i]) || 1); o.push([lerp(q[i][0], q[i + 1][0], t), lerp(q[i][1], q[i + 1][1], t)]); }
    return o.map((p, k) => { const b = o[Math.max(0, k - 1)], c = o[Math.min(n, k + 1)], dx = c[0] - b[0], dy = c[1] - b[1], l = Math.hypot(dx, dy) || 1; return [p[0], p[1], dx / l, dy / l]; });
  }
  const at = (arr, u) => { if (!Array.isArray(arr)) return arr; const x = G.clamp(u, 0, 1) * (arr.length - 1), i = Math.max(0, Math.min(arr.length - 2, Math.floor(x))); return arr.length < 2 ? arr[0] : lerp(arr[i], arr[i + 1], x - i); };
  const cell = (g, q, hex, t, nx, ny) => { const c = geo.centroid(q), R = g.R; return { q, c, t: G.clamp(t + R.range(-.08, .08) + (R.chance(.07) ? .1 : 0) + (.46 - c[1] / g.fig.h) * .2, .06, .97), hex: g.col(hex), hj: R.range(-.05, .05), nx: G.clamp(nx * .8 + R.range(-.5, .5), -1, 1), ny: G.clamp(ny * .8 + R.range(-.5, .5), -1, 1) }; };
  const raw = (g, poly, cells, o) => { const tf = g.tf; g.tf = null; const op = g.s('#888888', poly.map(p => [p[0], p[1], 1]), Object.assign({}, o, { cut: '0' })); g.tf = tf; op.cells = cells; return op; };
  /* 花瓣：基部窄、中段寬，外緣不對稱地翻捲出亮邊；curl>0 時捲邊偏向右側 */
  function petal(g, x, y, a, L, W, cols, o) {
    o = o || {}; const T = g.tf || (p => p), c = Math.cos(a * RD), s = Math.sin(a * RD), b = o.bend || 0, N = 18, t0 = o.t == null ? .5 : o.t, rows = o.rows || 2, m = o.mid || .6, rim = o.rim || .8, cu = o.curl == null ? .5 : o.curl, F = o.lanes || [-1, -.36, .3, 1];
    const hw = u => W / 2 * (u < m ? (o.base || .3) + (1 - (o.base || .3)) * Math.sin(u / m * Math.PI / 2) : Math.pow(Math.max(0, Math.cos((u - m) / (1 - m) * Math.PI / 2)), o.tip || .5));
    const M = (u, v) => { const w = v * hw(u) + b * u * u * L, e = u + (o.point || 0) * (1 - Math.abs(v)) * u * u; return T([x + c * e * L - s * w, y + s * e * L + c * w]); };
    const R0 = v => rim + cu * .13 * v - (1 - v * v) * .05, A = [], B = [], cells = []; for (let i = 0; i <= N; i++) { A.push(M(i / N, -1)); B.push(M(i / N, 1)); }
    const push = (f0, f1, v0, v1, hex, t) => { const q = [], S = 6; for (let i = 0; i < S; i++) { const v = lerp(v0, v1, i / S); q.push(M(f0(v), v)); } for (let i = 0; i < S; i++) q.push(M(lerp(f0(v1), f1(v1), i / S), v1)); for (let i = S; i > 0; i--) { const v = lerp(v0, v1, i / S); q.push(M(f1(v), v)); } for (let i = S; i > 0; i--) q.push(M(lerp(f0(v0), f1(v0), i / S), v0)); const vm = (v0 + v1) / 2, nx = -s * vm, ny = c * vm; cells.push(cell(g, q, hex, t - (nx * .2 + ny * .28), nx, ny)); };
    for (let k = 0; k < rows; k++) for (let j = 0; j < F.length - 1; j++) { const sh = (j % 2 ? .09 : 0) * (k ? 1 : 0); push(v => R0(v) * (k / rows + (k ? sh : 0)), v => R0(v) * (k + 1 < rows ? (k + 1) / rows + (j % 2 ? .09 : 0) : 1), F[j], F[j + 1], cols[Math.min(cols.length - 2, Math.floor(k / rows * (cols.length - 1)))], t0 - .15 + k / rows * .22); }
    const cut = cu > 0 ? -.2 : .2; push(R0, () => 1, -1, cut, cols[cols.length - 1], t0 + .1); push(R0, () => 1, cut, 1, cols[cols.length - 1], t0 + .06);
    return raw(g, A.concat(B.slice(0, -1).reverse()), cells, { lead: o.lead || 4, inner: 1.6, glow: o.glow || 0 });
  }
  /* 帶刺藤蔓 */
  function vine(g, path, W, n, o) {
    o = o || {}; const P = walk(geo.flatten(path, false, 4), n), T = g.tf || (p => p), M = (i, v) => { const p = P[i], h = at(W, i / n), k = i && i < n ? h * .4 * (1 - v * v) : 0; return T([p[0] - p[3] * h * v + p[2] * k, p[1] + p[2] * h * v + p[3] * k]); }, A = [], B = [], cells = [], cols = o.cols || ['leaf', 'green', 'green2'];
    if (o.thorn !== 0) for (let i = o.t0 || 1; i < n; i += o.step || 2) { const p = P[i], sg = (i / (o.step || 2) | 0) % 2 ? 1 : -1, h = at(W, i / n), L = (o.thorn || 14) + h * .7, X = p[0] - p[3] * h * sg * .6, Y = p[1] + p[2] * h * sg * .6; g.s('thorn', [[X - p[2] * 8, Y - p[3] * 8, 1], [X - p[3] * L * .6 * sg + p[2] * 3, Y + p[2] * L * .6 * sg + p[3] * 3, 0], [X - p[3] * L * sg + p[2] * 12, Y + p[2] * L * sg + p[3] * 12, 1], [X + p[2] * 9, Y + p[3] * 9, 1]], { cut: 'x18', lead: 2.8, t: .56 }); }
    for (let i = 0; i <= n; i++) { A.push(M(i, -1)); B.push(M(i, 1)); }
    for (let i = 0; i < n; i++) cols.forEach((c, j) => { const v0 = -1 + 2 * j / cols.length, v1 = -1 + 2 * (j + 1) / cols.length, p = P[i], v = (v0 + v1) / 2; cells.push(cell(g, [M(i, v0), M(i + 1, v0), M(i + 1, v1), M(i, v1)], c, (o.t || .52) + (p[3] * v * .2 - p[2] * v * .28), -p[3] * v, p[2] * v)); });
    raw(g, A.concat(B.reverse()), cells, { lead: o.lead || 4, inner: 1.4 }); return P;
  }
  /* 鋸齒大葉：葉脈斜切 */
  function bigleaf(g, x, y, a, L, W, o) {
    o = o || {}; const T = g.tf || (p => p), c = Math.cos(a * RD), s = Math.sin(a * RD), b = o.bend || 0, n = o.n || 6, M = (u, v) => { const w = v + b * u * u * L; return T([x + c * u * L - s * w, y + s * u * L + c * w]); }, hw = u => W / 2 * Math.pow(Math.sin(Math.PI * Math.pow(u, .72)), .8), A = [], B = [], cells = [], sl = .16;
    for (let i = 0; i < n; i++) { const u0 = i / n, u1 = (i + 1) / n; for (const sg of [-1, 1]) { const E = [M(u0, sg * hw(u0) * .8), M(Math.min(1, u0 + .1), sg * hw(Math.min(1, u0 + .1))), M(Math.min(1, u1 + .02), sg * (hw(u1) + (i < n - 1 ? W * .06 : 0)))]; (sg < 0 ? A : B).push(...E); cells.push(cell(g, [M(Math.max(0, u0 - sl), 0), ...E, M(u1, sg * hw(u1) * .8), M(Math.max(0, u1 - sl), 0)], sg * (c < 0 ? -1 : 1) < 0 ? 'leaf' : i % 2 ? 'green' : 'green2', (o.t || .5) + (sg * (c < 0 ? -1 : 1) < 0 ? .06 : -.04), -s * sg, c * sg)); } }
    raw(g, [M(0, 0)].concat(A, [M(1.04, 0)], B.reverse()), cells, { lead: 4, inner: 1.5 }); g.ink([[...M(0, 0), 0], [...M(.5, 0), 0], [...M(1, 0), 0]].map(p => p), 5, { taper: 'end' });
  }
  /* 口緣橢圓：k 為縮放、a 為角度 */
  const CX = 478, CY = 346, E = (k, a) => { const x = Math.cos(a * RD) * 104 * k, y = Math.sin(a * RD) * 122 * k, r = -9 * RD; return [CX + x * Math.cos(r) - y * Math.sin(r), CY + x * Math.sin(r) + y * Math.cos(r)]; };
  const fang = (g, a, w, k, L, o) => { const p = E(k, a - w), q = E(k, a + w), m = E(k - L * .55, a + w * .5), tp = E(k - L, a + (o && o.c || 0)); const m2 = E(k - L * .5, a - w * .55); g.s('tooth', [[...p, 1], [...m2, 0], [...tp, 1], [...m, 0], [...q, 1]], { cut: '0', lead: 3, t: .6, vol: .7 }); };
  /* 唇：沿橢圓的一段弧帶 */
  const lip = (g, a0, a1, k0, k1, c, n, o) => { const p = [], q = [], m = 14; for (let i = 0; i <= m; i++) { const a = lerp(a0, a1, i / m), f = Math.sin(Math.PI * i / m) * .5 + .5; p.push([...E(lerp((k0 + k1) / 2, k1, f), a), 0]); q.push([...E(lerp((k0 + k1) / 2, k0, f), a), 0]); } return g.s(c, p.concat(q.reverse()), Object.assign({ cut: `r${n}@${CX},${CY}`, lead: 3.8, t: .54 }, o)); };
  function skull(g, x, y, s, r, f) {
    g.at(x, y, { s, r, sx: s * (f || 1), sy: s }, g => {
      g.s('bone', '-34,-6 -30,-34 -4,-48 24,-40 38,-16 36,4 28,12! 26,30! 2,34! -4,18! -26,16', { cut: 'x26', t: .56, lead: 3.6 / s }); g.s('socket', '2,-14 14,-20 24,-12 22,2 8,4', { lead: 2.4 / s, t: .3 }); g.s('socket', '30,-14 36,-12 37,0 31,0', { lead: 2 / s, t: .3 }); g.s('socket', '#24,6 30,4 31,14 25,14', { lead: 1.6 / s, t: .3 });
      g.s('bone', '#2,22 28,20 27,34 4,36', { cut: 'v5', lead: 2.4 / s, t: .58 }); g.ink('-18,-28 -8,-18 -14,-8', 2.6); g.ink('-22,4 -8,8 0,16', 2.4);
    });
  }

  /* 張口後仰，再猛然咬合 */
  const BITE = { hit: .44, dur: .88, keys: [[0, {}],
    [.31, { root: [-22, 0, -2, 1.05, .94], stem: [-9], head: [-12], lid: [-20, -4, -12], jaw: [16, -4, 12], core: [0, 0, 0, 1.05, 1.1], tongue: [-14, -26, 0, .6, .9], armF: [18], armB: [-24], leafB: [-5], leafF: [5] }],
    [.4, { root: [30, 0, 2, .99, 1.02], stem: [10], head: [6, 30, 10], lid: [0, 4, 8], jaw: [0, 2, -6], core: [0, 0, 0, 1, 1], tongue: [0, -30, -4, .05, .3], armF: [-8], armB: [4], leafB: [4], leafF: [-4] }],
    [.44, { root: [48, 0, 3, .98, 1.03], stem: [15], head: [12, 46, 16], lid: [33, 10, 56], jaw: [-29, 8, -44], core: [0, 6, 4, .94, .7], tongue: [6, -30, -8, .01, .01], armF: [-20], armB: [13], leafB: [7], leafF: [-7] }],
    [.62, { root: [44, 0, 2, 1.02, .98], stem: [13], head: [10, 40, 14], lid: [30, 10, 50], jaw: [-26, 8, -40], core: [0, 6, 4, .95, .74], tongue: [6, -28, -6, .01, .01], armF: [-15], armB: [10] }],
    [.8, { root: [14, 0, 1], stem: [4], head: [2, 12, 4], lid: [6, 2, 10], jaw: [-5, 2, -8], tongue: [0, -16, 0, .55, .8], armF: [-4], armB: [3] }], [1, {}]] };
  /* 藤鞭由上往前抽擊 */
  const WHIP = { hit: .5, dur: .98, keys: [[0, {}],
    [.36, { root: [-18, 0, -2, 1.05, .94], stem: [-8], head: [-6, 0, 2], armB: [-96, -14, 4, 1.06, 1], armF: [-10], lid: [-6], jaw: [6], tongue: [-10, -14, 0, .8, .94], leafB: [-4], leafF: [4] }],
    [.45, { root: [24, 0, 2], stem: [7], head: [5], armB: [-34, 24, -14, 1.24, 1.1], armF: [-26], lid: [-12], jaw: [10], tongue: [4, 0, 0, 1.1, 1] }],
    [.5, { root: [40, 0, 3, .98, 1.03], stem: [11], head: [8], armB: [-3, 44, -8, 1.3, 1.08], armF: [-32, -4, 4], lid: [-14], jaw: [12], tongue: [10, 0, 0, 1.12, 1], leafB: [6], leafF: [-6] }],
    [.68, { root: [32, 0, 2], stem: [8], head: [6], armB: [14, 34, 0, 1.18, 1.04], armF: [-24, -2, 2], lid: [-10], jaw: [8], tongue: [6] }], [1, {}]] };
  /* 縮成一團，再盛放噴吐蜜毒 */
  const SPEW = { hit: .5, dur: 1.1, keys: [[0, {}],
    [.35, { root: [-10, 0, -1, 1.08, .9], stem: [-7], head: [-6, 0, 0, .9, .92], lid: [18, 4, 26], jaw: [-14, 4, -20], core: [0, 0, 0, .9, .76], tongue: [0, -26, 0, .3, .5], armF: [12], armB: [-20], leafB: [-3], leafF: [3] }],
    [.5, { root: [16, 0, 2, .95, 1.08], stem: [8], head: [2, 10, 0, 1.12, 1.12], lid: [-24, -4, -16], jaw: [20, -2, 14], core: [0, 0, 0, 1.16, 1.24], tongue: [-6, 14, 0, 1.34, 1.1], armF: [-24, -6, 0], armB: [12, 10, 0, 1.06, 1.04], leafB: [6], leafF: [-6] }],
    [.77, { root: [12, 0, 1, .97, 1.05], stem: [6], head: [2, 8, 0, 1.08, 1.08], lid: [-20, -3, -12], jaw: [16, -2, 10], core: [0, 0, 0, 1.12, 1.18], tongue: [-4, 10, 0, 1.22, 1.06], armF: [-18, -4, 0], armB: [9, 6, 0, 1.03, 1.02], leafB: [4], leafF: [-4] }], [1, {}]] };

  G.figure('maneater', {
    w: 900, h: 800, gy: 772, top: 108, rig: 'blob', crop: [322, 186, 320, 320],
    pal: { wine: '#5a0c26', deep: '#8c1130', crim: '#cb1c35', rose: '#f0566a', blush: '#ffb0a6', maw: '#2a0414', flesh: '#b3213f', gum: '#e2566c', tooth: '#fbefd4', green: '#2f7f45', green2: '#1c5236', leaf: '#5fae4c', thorn: '#c4bc6c', bark: '#6a4a3a', bark2: '#463028', soil: '#33202a', bone: '#e6dabd', socket: '#1a0d12', nectar: '#ffc23a', hot: '#fff0a8' },
    parts: [
      { id: 'leafB', pv: [420, 690], par: 'root', draw(g) {
        bigleaf(g, 440, 700, -34, 236, 96, { bend: .1, t: .44 }); bigleaf(g, 380, 700, 214, 232, 100, { bend: -.12, t: .46 });
      } },
      { id: 'armB', pv: [448, 610], par: 'stem', draw(g) {
        const P = vine(g, '372,628 440,654 530,646 612,604 676,530 742,486 800,424', [24, 22, 20, 17, 13, 10, 8], 17, { step: 2, t0: 4, thorn: 17, t: .48 });
        /* 末端的鉤刃 */
        g.s('thorn', '788,436! 786,396 806,352 846,330 878,344! 846,356 832,384 836,414 822,446!', { cut: 'x28', lead: 3.8, t: .58 }); g.s('crim', '806,376! 822,346 850,334 878,344! 846,350 828,366', { cut: 'x24', lead: 2.4, t: .56, glow: .25 }); g.s('thorn', '#806,430 768,404 784,450', { lead: 3, t: .54 }); bigleaf(g, 800, 440, 74, 60, 34, { n: 3 }); bigleaf(g, 796, 444, 168, 54, 32, { n: 3 }); g.circle('leaf', 803, 436, 15, { n: 10, cut: 'x16', lead: 3.4, t: .54 });
        bigleaf(g, 616, 606, -96, 66, 40, { n: 3 }); bigleaf(g, 692, 520, 52, 62, 38, { n: 3 });
      } },
      { id: 'stem', pv: [404, 720], par: 'root', draw(g) { vine(g, '414,748 372,668 366,590 398,512 446,440', [40, 36, 33, 31, 30], 13, { step: 3, thorn: 22, t: .5, lead: 4.6 }); } },
      { id: 'head', pv: [420, 470], par: 'stem', draw(g) {
        /* 花萼 */
        for (const [a, L] of [[144, 232], [104, 206], [189, 226], [58, 186], [236, 206], [284, 186]]) { const p = E(.4, a); bigleaf(g, p[0], p[1], a, L, 74, { n: 5, t: .5 }); }
        const ring = (list, k, cols, o) => { for (const [a, L, W, b] of list) { const p = E(k, a); petal(g, p[0], p[1], a, L, W, cols, Object.assign({ bend: b }, o)); } };
        ring([[-12, 118, 132, .06], [36, 124, 136, -.04], [-60, 150, 140, .08], [78, 152, 144, -.04], [-108, 164, 146, .08], [122, 168, 150, -.06], [-156, 170, 150, .06], [168, 176, 152, 0]], .52, ['wine', 'wine', 'deep', 'crim'], { t: .47, point: .1, lead: 4.6, rows: 2, rim: .82 });
        ring([[10, 96, 116, 0], [-36, 106, 120, .08], [56, 108, 122, -.08], [-84, 118, 126, .08], [100, 122, 128, -.06], [-132, 128, 128, .06], [146, 132, 130, -.04], [-172, 132, 128, 0]], .6, ['wine', 'deep', 'crim', 'rose'], { t: .53, point: .07, lead: 4.2, rows: 2, rim: .8, curl: -.6 });
      } },
      { id: 'core', pv: [478, 350], par: 'head', draw(g) {
        const el = (k, n) => Array.from({ length: n }, (_, i) => [...E(k, i * 360 / n), 0]);
        const m = g.s('flesh', el(.98, 28), { cut: `r22@${CX - 26},${CY + 2}+x70`, t: .4, lead: 4.4, vol: .5, hexFn: (x, y) => Math.hypot((x - CX + 24) / 104, (y - CY) / 122) > .62 ? 'flesh' : 'wine' });
        g.on(m, g => { g.circle('wine', CX - 20, CY + 2, 62, { ry: 1.24, n: 20, cut: `r14@${CX - 24},${CY + 2}`, t: .4, lead: 3 }); g.circle('maw', CX - 26, CY + 2, 42, { ry: 1.3, n: 18, lead: 2.6, t: .4 }); g.circle('socket', CX - 28, CY - 6, 26, { ry: 1.2, n: 16, lead: 2, t: .3 }); });
        for (let i = 0; i < 15; i++) { const a = i * 24 + 6; fang(g, a, 7, .74, .22 + (i % 2) * .05); }
      } },
      { id: 'lid', pv: [384, 356], par: 'head', draw(g) {
        for (const [a, L, W, b] of [[-28, 66, 92, .1], [-150, 78, 100, -.06], [-62, 76, 100, .08], [-118, 84, 104, -.02], [-90, 84, 106, .04]]) { const p = E(.86, a); petal(g, p[0], p[1], a, L, W, ['deep', 'crim', 'rose', 'blush'], { bend: b, t: .57, rows: 2, base: .74, mid: .42, point: .1, rim: .72, curl: a % 4 ? .8 : -.8 }); }
        lip(g, -186, 2, .86, 1.12, 'gum', 15, { t: .52 }); for (const [a, L] of [[-172, .3], [-152, .42], [-131, .5], [-109, .62], [-87, .56], [-65, .62], [-44, .5], [-24, .4], [-7, .28]]) fang(g, a, 8.4, .97, L, { c: 3 });
      } },
      { id: 'jaw', pv: [386, 366], par: 'head', draw(g) {
        for (const [a, L, W, b] of [[24, 62, 88, -.08], [152, 74, 98, .06], [56, 74, 98, -.06], [122, 80, 102, .04], [90, 82, 106, 0]]) { const p = E(.86, a); petal(g, p[0], p[1], a, L, W, ['deep', 'crim', 'rose', 'blush'], { bend: b, t: .53, rows: 2, base: .74, mid: .42, point: .1, rim: .72, curl: a % 4 ? .8 : -.8 }); }
        lip(g, 188, -4, .86, 1.12, 'gum', 15, { t: .48 }); for (const [a, L] of [[172, .28], [152, .42], [132, .54], [110, .46], [88, .58], [66, .46], [45, .54], [25, .4], [8, .28]]) fang(g, a, 8.4, .97, L, { c: -3 });
        /* 蜜液 */
        for (const [a, L, w] of [[70, 58, 8], [104, 40, 6.4], [36, 34, 6]]) { const [x, y] = E(1.02, a); g.s('nectar', [[x - w, y - 6, 0], [x + w, y - 6, 0], [x + w * .4, y + L * .5, 0], [x + w * .8, y + L * .84, 0], [x, y + L, 0], [x - w * .8, y + L * .84, 0], [x - w * .4, y + L * .5, 0]], { cut: 'h2', lead: 2.6, glow: .85, t: .56 }); }
      } },
      { id: 'tongue', pv: [446, 352], par: 'head', draw(g) {
        const P = vine(g, '450,386 468,360 508,358 548,390 592,394 626,358 664,352 686,376', [14, 16, 18, 17, 15, 12, 9, 6], 15, { thorn: 0, cols: ['rose', 'gum', 'flesh'], t: .54, lead: 3.8 }); for (let i = 5; i < 14; i += 2) g.circle('blush', P[i][0], P[i][1] - 3, 3.6, { n: 6, lead: 1.4, t: .6 }); g.s('nectar', '682,370! 694,372 700,388 690,402 678,392', { lead: 2.8, glow: .9, t: .58 });
        /* 喉底的蜜池蓋住舌根 */
        g.s('nectar', '420,366! 424,388 444,403 472,402 492,386! 474,391 448,386 432,376', { cut: `r6@452,352`, lead: 2.8, glow: .95, t: .56 }); g.s('hot', '431,384 446,394 464,396 450,399 436,394', { lead: 0, glow: 1, t: .8 });
      } },
      { id: 'armF', pv: [384, 640], par: 'stem', draw(g) {
        vine(g, '388,638 318,664 232,636 176,560 172,474 142,396', [24, 21, 18, 15, 12, 10], 15, { step: 2, t0: 3, thorn: 18, t: .54 }); bigleaf(g, 384, 640, -58, 84, 50, { n: 4, t: .54 }); bigleaf(g, 380, 646, 62, 78, 48, { n: 4, t: .5 }); g.circle('leaf', 382, 642, 24, { n: 12, cut: 'r6@382,642', lead: 3.6, t: .54 }); bigleaf(g, 226, 632, 128, 74, 44, { n: 3 }); bigleaf(g, 176, 520, 202, 70, 42, { n: 3 });
        /* 捕蟲夾 */
        for (const [r, sg] of [[-104, 1], [-34, -1]]) g.at(140, 392, { r, sy: sg, sx: 1 }, g => { for (let i = 0; i < 7; i++) { const x = 18 + i * 15, y = 17 + Math.sin((i + 1) / 8 * Math.PI) * 5; g.s('tooth', `#${x - 5},${y - 4} ${x + 6},${y - 4} ${x + 5},${y + 24}`, { lead: 2.2, t: .58 }); } g.s('green', '-6,2! 14,-34 58,-46 104,-28 122,10! 60,20 10,18', { cut: 'x30', t: .52, lead: 3.8 }); g.s('crim', '8,8! 26,-18 62,-26 96,-14 112,10! 60,18', { cut: 'r7@10,10', t: .52, lead: 2.8 }); });
        g.circle('leaf', 142, 394, 15, { n: 10, cut: 'x16', lead: 3.4, t: .52 });
      } },
      { id: 'leafF', pv: [410, 720], par: 'root', draw(g) {
        bigleaf(g, 452, 722, -8, 214, 92, { bend: .1, t: .52 }); bigleaf(g, 366, 724, 190, 216, 96, { bend: -.1, t: .54 });
      } },
      { id: 'roots', pv: [410, 760], par: 'root', draw(g) {
        g.s('soil', '208,772! 246,744 320,730 410,722 500,730 580,746 626,772!', { cut: 'x40', t: .46, lead: 4 });
        const root = (p, w, n) => vine(g, p, w, n, { thorn: 0, cols: ['bark', 'bark2'], t: .5, lead: 3.6 });
        root('392,716 340,724 286,716 236,744 176,764', [19, 15, 11, 8, 3], 9); root('440,716 500,722 560,712 616,742 676,764', [19, 15, 11, 8, 3], 9);
        skull(g, 316, 736, .92, -14, -1); skull(g, 498, 730, 1.12, 9, 1); skull(g, 424, 748, .62, -8, 1);
        root('372,706 350,740 366,762 330,771', [15, 11, 8, 3], 7); root('414,704 456,728 508,706 548,720 560,762', [16, 12, 9, 7, 3], 10); root('396,702 402,736 392,768', [13, 9, 4], 5);
        g.s('bone', '560,762! 590,752 624,757! 632,750 638,760 632,770 622,767! 590,764 566,771!', { cut: 'v3', lead: 2.8, t: .54 });
      } },
    ],
    idle: { root: { sq: .012, sp: 1.5 }, stem: { r: 2, sp: 1.1 }, head: { r: 3, sp: 1.1, ph: .9, sx: .015, sy: .015 }, lid: { r: 3.4, sp: 1.6, ph: .4 }, jaw: { r: -3.4, sp: 1.6, ph: .4 }, core: { sx: .02, sy: .03, sp: 2.2 }, tongue: { r: 6, sp: 1.9, ph: 1.2, sy: .05 }, armF: { r: 4.5, sp: 1.2, ph: .6 }, armB: { r: 5, sp: 1.3, ph: 2 }, leafB: { r: 1.6, sp: 1, ph: 1 }, leafF: { r: -1.4, sp: 1, ph: 1.6 } },
    acts: { attack: BITE, heavy: WHIP, stab: WHIP, cast: SPEW, shoot: SPEW, buff: SPEW }
  });
})(globalThis.G);
