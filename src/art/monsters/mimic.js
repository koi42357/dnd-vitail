/* 寶箱怪 — 會呼吸的華麗寶箱：金幣是餌，舌頭是手，黑暗裡每一隻眼睛都在數你們有幾個人 */
(function (G) {
  'use strict';
  const rad = Math.PI / 180, LX = 225, LZ = 300, Y0 = 34, Y1 = 176, AL = 42 * rad;
  /* 斜投影：X 後→前（畫面右）、Y 高度、Z 近→遠 */
  const pr = (X, Y, Z) => [112 + X * .77 + Z * .64, 512 - Y * .96 + X * .115 - Z * .14];
  /* 箱體：微微鼓起的活物 */
  const box = (X, Y, Z) => { const p = pr(X, Y, Z), a = (p[0] - 296) / 186, b = (p[1] - 425) / 72, k = 1 - Math.min(1, b * b); return [p[0] + a * 9 * k, p[1] + (1 - Math.min(1, a * a)) * (b > 0 ? Math.min(b, 1.2) * 7 : -Math.max(b, -1.2) * 6), 1]; };
  /* 箱蓋：u 由鉸鏈到前唇、v 為蓋面高度，已掀開 AL */
  const lid = (u, v, Z) => { const c = Math.cos(AL), s = Math.sin(AL), p = pr(u * c - v * s, Y1 + u * s + v * c, Z); return [p[0], p[1] - 9 * Math.sin(Math.PI * Z / LZ) * u / LX, 1]; };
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
  const edge = (P, u0, v0, u1, v1) => [0, .25, .5, .75, 1].map(t => P(u0 + (u1 - u0) * t, v0 + (v1 - v0) * t)), quad = (P, u0, v0, u1, v1) => [].concat(edge(P, u0, v0, u1, v0), edge(P, u1, v0, u1, v1).slice(1), edge(P, u1, v1, u0, v1).slice(1), edge(P, u0, v1, u0, v0).slice(1, -1));
  /* 一整面板：us×vs 的格子，col(i,j) 回傳 [色, 明暗] */
  function face(g, P, us, vs, col, o) {
    const L = [], n = us.length - 1, m = vs.length - 1; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const c = col(i, j, n - 1, m - 1); L.push({ c: c[0], q: quad(P, us[i], vs[j], us[i + 1], vs[j + 1]), t: c[1] + g.R.range(-.05, .05) }); }
    return mosaic(g, quad(P, us[0], vs[0], us[n], vs[m]), L, Object.assign({ lead: 4.8, inner: 2.2, vol: 0, jit: .04 }, o));
  }
  /* 牙：沿長軸劈成明暗兩片，b 為彎曲 */
  function tooth(g, p, deg, L, W, t, b) {
    g.at(p[0], p[1], { r: deg }, g => { const S = [0, .22, .45, .7, .88, 1], P = (s, k) => [L * s, (b || 0) * L * s * s + k * W * .5 * (1 - Math.pow(s, 1.7)) * (1 + .22 * Math.sin(Math.PI * Math.min(1, s * 2.4))), 1], up = S.map(s => P(s, -1)), dn = S.map(s => P(s, 1)), md = S.map(s => P(s, .1)); mosaic(g, up.concat(dn.slice(0, -1).reverse()), [{ c: 'tooth', q: up.concat(md.slice(0, -1).reverse()), t: t + .08 }, { c: 'tooth2', q: dn.concat(md.slice(0, -1).reverse()), t: t - .04 }], { lead: 3.2, inner: 1.6, vol: 0, jit: .03 }); });
  }
  function coin(g, x, y, r, rot, ry, t) { g.at(x, y, { r: rot || 0 }, g => { ry = ry || .55; g.circle('goldD', 0, r * .2, r, { n: 12, ry, lead: 2.6, t: .5 }); g.circle('gold', 0, 0, r, { n: 12, ry, lead: 2.4, t: t || .56, cut: 'v2' }); g.circle('gold2', 0, 0, r * .56, { n: 10, ry, lead: 1.5, t: (t || .56) + .08 }); }); }
  /* 黑暗中的眼睛 */
  function eye(g, x, y, r, rot, ry) { g.at(x, y, { r: rot || 0 }, g => { g.circle('dark', 0, 0, r * 1.32, { n: 12, ry, lead: 2 }); g.circle('eye', 0, 0, r, { n: 12, ry, lead: 2.2, cut: r > 12 ? 'r7@0,0' : '0', inner: 1.3, glow: .75, t: .5, vol: .5 }); const m = r * .17; g.s('dark', [[m, -r * .8 * ry, 1], [m + r * .25, 0, 0], [m, r * .8 * ry, 1], [m - r * .25, 0, 0]], { lead: 0 }); g.circle('pale', -r * .4, -r * .42 * ry, r * .17, { n: 6, lead: 0, glow: 1, t: .9 }); }); }
  /* 黃金獸爪足 */
  function paw(g, x, y, s, t) { g.at(x, y, { s }, g => { g.s('gold', '-26,-40! 20,-42! 24,-22 40,-14 48,2 42,12 -20,12 -32,2 -30,-20', { cut: 'v3', lead: 4, t }); for (const [a, b, r] of [[2, 4, 11], [21, 5, 12], [39, 3, 11]]) { g.circle('gold2', a, b - 3, r, { n: 9, lead: 3, t: t + .04 }); g.s('tooth', `${a - 3},${b - 1}! ${a + 10},${b - 3} ${a + 19},${b + 13}! ${a + 4},${b + 8}`, { lead: 2.6, t: t + .1 }); } g.ink('-20,-30 0,-26 18,-32', 3, { taper: 'both' }); }); }
  /* 蓋子的弧形側剖面 */
  const PF = [[0, 0], [0, 18]]; for (let i = 1; i < 7; i++) { const a = i / 7 * Math.PI, c = Math.cos(a); PF.push([LX / 2 - LX / 2 * Math.sign(c) * Math.pow(Math.abs(c), .8), 18 + 86 * Math.pow(Math.sin(a), .8)]); } PF.push([LX, 18], [LX, 0]);

  G.figure('mimic', {
    w: 660, h: 580, gy: 542, top: 126, rig: 'blob', crop: [178, 184, 232, 232],
    pal: { wood: '#9c3a2c', wood2: '#7a2a26', woodL: '#bd5638', gold: '#eeb032', gold2: '#ffd766', goldD: '#a4641a', gum: '#c2436f', gum2: '#8f2a58', pal: '#8a2a5c', palD: '#4c1540', maw: '#240a22', dark: '#0a0510', tooth: '#fbf1d6', tooth2: '#dcc79c', tg: '#a04ce0', tg2: '#8236c4', tgL: '#d49aff', eye: '#b6f02c', pale: '#fdffe0', ruby: '#ff3558', emer: '#22d98a', claw: '#2a1a22' },
    idle: { root: { sq: .02, sp: 1.9 }, lid: { r: 2.6, sp: 1.9, ph: .6 }, jaw: { r: 4.5, sp: 1.4, sx: .03 }, core: { dx: 2.6, dy: 1.6, sp: .9 } },
    acts: {
      attack: { hit: .46, dur: .84, keys: [[0, {}], [.28, { root: [-42, 4, -7, 1.06, .95], lid: [-14, -4, -6], jaw: [10, 0, 2, .86, .9], core: [0, 0, 0, 1.15, 1.15], tail: [0, 42, -4] }], [.38, { root: [44, -44, 3, .97, 1.05], lid: [-19, 0, -8], jaw: [-16], core: [0, 0, 0, 1.2, 1.2], tail: [0, -44, 44] }], [.46, { root: [104, 0, 8, 1.07, .95], lid: [21, 10, 52], jaw: [-22, 14, 40, 1.08, 1], core: [0, -8, 44, .7, .6], tail: [0, -104, 0] }], [.6, { root: [96, 0, 5, 1.02, .98], lid: [12, 6, 30], jaw: [-10, 6, 20], core: [0, -4, 24, .85, .8], tail: [0, -96, 0] }], [.78, { root: [54, -4, 0], lid: [-8], tail: [0, -54, 4] }], [1, {}]] },
      cast: { hit: .5, dur: 1, keys: [[0, {}], [.36, { root: [-20, 4, -5, 1.05, .96], lid: [9, 4, 18], jaw: [30, 0, 4, .7, .76], core: [0, 0, 16, .8, .8], tail: [0, 20, -4] }], [.5, { root: [34, 0, 4, .98, 1.03], lid: [-17, 0, -6], jaw: [-34, 6, 0, 1.42, 1.12], armB: [0, 0, 0, 1.22, 1.22], core: [0, 0, 0, 1.25, 1.25], tail: [0, -34, 0] }], [.7, { root: [28, 0, 3], lid: [-13, 0, -4], jaw: [-22, 4, 0, 1.26, 1.06], armB: [0, 0, 0, 1.14, 1.14], core: [0, 0, 0, 1.15, 1.15], tail: [0, -28, 0] }], [1, {}]] },
      buff: { hit: .45, dur: 1, keys: [[0, {}], [.24, { root: [0, 2, 0, 1.07, .93], lid: [12, 6, 28], jaw: [16, 6, 22, .8, .84], core: [0, -4, 24, .85, .8] }], [.45, { root: [0, -10, -4, .96, 1.07], lid: [-19, 0, -8], jaw: [-20, 0, 0, 1.1, 1.1], armB: [0, 0, 0, 1.12, 1.12], core: [0, 0, 0, 1.3, 1.3], tail: [0, 0, 10] }], [.74, { root: [0, -4, -3, .98, 1.04], lid: [-14, 0, -6], jaw: [-14], core: [0, 0, 0, 1.2, 1.2], tail: [0, 0, 4] }], [1, {}]] },
      hurt: { hit: .1, dur: .5, keys: [[0, {}], [.18, { root: [-34, 0, -7, .95, 1.05], lid: [-13, 0, -4], jaw: [16], core: [0, -4, 0, .7, .5], tail: [0, 34, 0] }], [.5, { root: [-14, 0, -2, 1.04, .97], lid: [8, 2, 14], jaw: [6], tail: [0, 14, 0] }], [1, {}]] }
    },
    parts: [
      { id: 'tail', pv: [300, 540], par: 'root', draw(g) {
        for (const [x, y, r, a, k] of [[62, 528, 15, -8, .5], [92, 538, 17, 6, .5], [548, 520, 14, 10, .5], [516, 534, 17, -6, .52], [404, 536, 15, 0, .5], [404, 528, 15, 3, .5], [406, 520, 15, -2, .5], [572, 536, 13, -4, .5]]) coin(g, x, y, r, a, k);
        g.s('emer', '#456,530 466,522 480,524 486,534 474,544 460,541', { cut: 'r6@471,533', lead: 2.8, glow: .3, t: .56 });
      } },
      { id: 'legFB', pv: [462, 470], par: 'root', draw(g) { const p = box(LX, 0, LZ - 26); paw(g, p[0], p[1] - 10, .84, .42); } },
      { id: 'lidB', pv: [140, 336], par: 'lid', draw(g) {
        /* 口腔側壁：隨蓋子轉動，補住張口時的縫 */
        g.s('maw', '296,312 330,238 366,206 392,246 404,300 396,336 330,336', { cut: 'r6@296,312', t: .42, lead: 4 });
        for (const [u, L, W] of [[92, 26, 15], [140, 34, 18], [186, 42, 20]]) tooth(g, lid(u, 0, LZ), 70, L, W, .36, .04);
        /* 上顎 */
        face(g, (u, v) => lid(u * LX, 0, v * LZ), [0, .22, .42, .6, .76, .9, 1], [0, .24, .5, .76, 1], i => [['dark', 'maw', 'palD', 'pal', 'gum2', 'gum'][i], [.4, .42, .42, .4, .42, .46][i]], { lead: 4 });
      } },
      { id: 'cape', pv: [300, 350], par: 'body', draw(g) {
        g.s('dark', '#114,345 176,304 252,284 330,286 404,312 470,330 306,372', { cut: 'x60', t: .4, lead: 3 }); g.s('maw', '296,304 358,250 390,270 404,316 470,330 330,350', { cut: 'r5@296,304', t: .36, lead: 4 });
        for (const [x, L, W] of [[96, 26, 15], [144, 32, 17], [190, 38, 19]]) tooth(g, box(x, Y1, LZ), -84, L, W, .36, -.04);
        face(g, (u, v) => box(u * LX, Y1, v * LZ), [0, .4, 1], [0, .3, .65, 1], i => [i ? 'palD' : 'dark', .4], { lead: 3.6 });
      } },
      { id: 'core', pv: [262, 300], par: 'body', draw(g) {
        eye(g, 238, 292, 22, -10, .9); eye(g, 306, 264, 14, -14, .9); eye(g, 186, 318, 12, -4, .9); eye(g, 286, 304, 9, 0, .9); eye(g, 268, 252, 7, -20, .9); eye(g, 340, 238, 7, -20, .9); eye(g, 372, 254, 9, -16, .9); eye(g, 208, 276, 7, -10, .9);
      } },
      { id: 'hair', pv: [300, 350], par: 'body', draw(g) {
        /* 金幣堆 */
        for (const [x, y, r, a] of [[222, 336, 17, -10], [262, 330, 18, 8], [306, 326, 18, -14], [350, 320, 18, 10], [392, 318, 17, -8], [430, 318, 16, 12], [242, 348, 18, 12], [286, 344, 19, -6], [330, 340, 19, 12], [374, 336, 18, -10], [416, 334, 18, 6], [452, 328, 15, -12]]) coin(g, x, y, r, a, .62, .5);
        g.s('ruby', '#318,322 328,312 342,314 346,326 334,334 322,331', { cut: 'r6@332,323', lead: 2.6, glow: .3, t: .5 });
      } },
      { id: 'armB', pv: [348, 302], par: 'body', draw(g) {
        /* 喉嚨 */
        g.circle('gum', 346, 300, 38, { n: 14, ry: .84, cut: 'r12@346,300', lead: 4, t: .46 }); g.circle('dark', 348, 300, 26, { n: 12, ry: .82, lead: 3 });
      } },
      { id: 'lid', pv: [140, 336], par: 'body', draw(g) {
        /* 上牙齦與上牙 */
        ribbon(g, ['gum', 'gum2'], [0, 1, 2, 3, 4, 5, 6].map(i => { const p = lid(LX - 2, -5, i / 6 * LZ); return [p[0], p[1], 0]; }), [18, 20, 18], { n: 9, lead: 3.4, t: .5 });
        ribbon(g, ['gum', 'gum2'], [0, 1, 2, 3].map(i => { const p = lid(40 + i / 3 * (LX - 40), -4, 0); return [p[0], p[1], 0]; }), [8, 14, 17], { n: 6, lead: 3.2, t: .44 });
        for (const [z, L, W, b] of [[50, 36, 22, .05], [92, 52, 25, -.03], [196, 36, 22, .05], [236, 48, 24, -.05], [284, 56, 26, .04]]) tooth(g, lid(LX, -4, z), 66, L, W, .56, b);
        for (const [u, L, W] of [[56, 16, 12], [92, 24, 16], [130, 32, 19], [168, 40, 21]]) tooth(g, lid(u, -2, 0), 62, L, W, .5, .03); tooth(g, lid(LX - 6, -4, 8), 66, 66, 31, .6, .05);
        /* 弧形蓋面：只畫朝向觀眾的木板 */
        const zs = [0, .09, .265, .43, .57, .735, .91, 1], ar = q => q.reduce((s, p, i) => { const n = q[(i + 1) % q.length]; return s + p[0] * n[1] - n[0] * p[1]; }, 0), n = PF.length, st = k => [lid(PF[k][0], PF[k][1], 0), lid(PF[k][0], PF[k][1], LZ), lid(PF[k + 1][0], PF[k + 1][1], LZ), lid(PF[k + 1][0], PF[k + 1][1], 0)], sg = Math.sign(ar(st(n - 2))); let k0 = n - 2; while (k0 > 0 && Math.sign(ar(st(k0 - 1))) === sg) k0--;
        const cells = [], zl = lids => lids.map(k => lid(PF[k][0], PF[k][1], 0)), ks = Array.from({ length: n - k0 }, (_, i) => k0 + i);
        for (const k of ks.slice(0, -1)) for (let j = 0; j < zs.length - 1; j++) { const P = (u, v) => { const a = PF[k], b = PF[k + 1]; return lid(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, v * LZ); }, lip = k === n - 2, band = j % 3 === 0; cells.push({ c: lip ? (j % 2 ? 'gold2' : 'gold') : band ? ((k + j) % 2 ? 'gold' : 'gold2') : ['woodL', 'wood', 'wood', 'wood2'][(k + j) % 4], q: quad(P, 0, zs[j], 1, zs[j + 1]), t: (lip ? .56 : .66 - (k - k0) * .035) + g.R.range(-.05, .05) }); }
        mosaic(g, [].concat(...ks.slice(0, -1).map(k => [lid(PF[k][0], PF[k][1], 0)]), [lid(LX, 0, 0)], [.2, .4, .6, .8].map(v => lid(LX, 0, v * LZ)), ks.slice().reverse().map(k => lid(PF[k][0], PF[k][1], LZ)), [.8, .6, .4, .2].map(v => lid(PF[k0][0], PF[k0][1], v * LZ))), cells, { lead: 5, inner: 2.3, vol: 0, jit: .05 });
        /* 側蓋：金框、木心、紅寶石 */
        const C = [LX / 2, 42], inn = PF.map(p => [C[0] + (p[0] - C[0]) * .8, C[1] + (p[1] - C[1]) * .72]), rim = PF.map((p, i) => { const q = (i + 1) % n; return { c: i % 2 ? 'gold' : 'gold2', q: [lid(p[0], p[1], 0), lid(PF[q][0], PF[q][1], 0), lid(inn[q][0], inn[q][1], 0), lid(inn[i][0], inn[i][1], 0)], t: .5 + g.R.range(-.05, .05) }; });
        mosaic(g, zl(PF.map((_, i) => i)), rim.concat({ c: 'wood', q: inn.map(p => lid(p[0], p[1], 0)), t: .4 }), { lead: 5, inner: 2.2, vol: 0, jit: .04 }); g.s(['wood', 'wood2', 'woodL'], inn.map(p => lid(p[0], p[1], 0)), { cut: 'a46:3', lead: 3.4, t: .46 });
        { const p = lid(C[0], C[1] + 4, 0); g.at(p[0], p[1], { r: -44 }, g => { g.s('gold2', '-34,0! -12,-12 0,-26! 12,-12 34,0! 12,12 0,26! -12,12', { cut: 'r8@0,0', lead: 3.2, t: .58 }); g.circle('ruby', 0, 0, 12, { n: 8, cut: 'r8@0,0', lead: 3, glow: .4, t: .52 }); }); }
        for (const v of [.045, .5, .955]) for (const k of ks.slice(1, -2)) { const a = PF[k], b = PF[k + 1], p = lid((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, v * LZ); g.circle(v === .5 ? 'emer' : 'gold2', p[0], p[1], v === .5 ? 6.5 : 4.6, { n: 8, lead: 2.2, glow: v === .5 ? .35 : 0, t: .6 }); }
        /* 斷掉的鎖扣 */
        { const p = lid(LX + 3, 14, LZ * .5); g.at(p[0], p[1], { r: -24 }, g => { g.s('gold2', '#-17,-14 17,-14 18,20 12,44 4,38 -4,50 -13,42 -18,20', { cut: 'h3', lead: 4, t: .56 }); g.circle('dark', 0, 18, 6, { n: 8, lead: 2 }); g.circle('gold', 0, -2, 5, { n: 8, lead: 2, t: .66 }); }); }
      } },
      { id: 'legBF', pv: [140, 480], par: 'root', draw(g) { const p = box(26, 0, 0); paw(g, p[0], p[1] - 12, .92, .48); } },
      { id: 'legFF', pv: [276, 500], par: 'root', draw(g) { const p = box(LX - 30, 0, 0); paw(g, p[0], p[1] - 12, 1.06, .56); } },
      { id: 'body', pv: [300, 500], par: 'root', draw(g) {
        /* 下牙齦與下牙 */
        ribbon(g, ['gum', 'gum2'], [0, 1, 2, 3, 4, 5, 6].map(i => { const p = box(LX - 2, Y1 + 5, i / 6 * LZ); return [p[0], p[1], 0]; }), [18, 20, 18], { n: 9, lead: 3.4, t: .5 });
        ribbon(g, ['gum', 'gum2'], [0, 1, 2, 3].map(i => { const p = box(40 + i / 3 * (LX - 40), Y1 + 4, 0); return [p[0], p[1], 0]; }), [8, 14, 17], { n: 6, lead: 3.2, t: .44 });
        for (const [z, L, W, b] of [[288, 42, 23, -.04], [250, 28, 20, .04], [168, 34, 22, -.05], [128, 26, 20, .03], [88, 48, 24, -.04], [48, 30, 21, .05]]) tooth(g, box(LX, Y1 + 5, z), -86, L, W, .56, b);
        for (const [x, L, W] of [[62, 14, 12], [98, 22, 15], [138, 30, 18], [178, 36, 20]]) tooth(g, box(x, Y1 + 4, 0), -92, L, W, .5, -.03); tooth(g, box(LX - 4, Y1 + 4, 4), -88, 62, 30, .62, -.05);
        /* 側板 */
        const S = (u, v) => box(u * LX, Y1 + (Y0 - Y1) * v, 0), F = (u, v) => box(LX, Y1 + (Y0 - Y1) * v, u * LZ);
        face(g, S, [0, .13, .38, .62, .87, 1], [0, .16, .5, .84, 1], (i, j, n, m) => i === 0 || i === n || j === 0 || j === m ? [(i + j) % 2 ? 'gold' : 'gold2', .46] : [['wood', 'wood2', 'woodL'][(i * 2 + j) % 3], .42]);
        face(g, F, [0, .09, .23, .37, .5, .63, .77, .91, 1], [0, .16, .5, .84, 1], (i, j, n, m) => i === 0 || i === n || j === 0 || j === m ? [(i + j) % 2 ? 'gold' : 'gold2', .58] : [['wood', 'woodL', 'wood', 'wood2'][(i * 2 + j) % 4], .54]);
        for (const [P, u, v, c] of [[S, .065, .08], [S, .065, .92], [F, .955, .08], [F, .955, .92], [F, .045, .92], [F, .045, .08]]) { const p = P(u, v); g.circle('ruby', p[0], p[1], 7, { n: 8, lead: 2.4, glow: .3, t: .54, rx: .8 }); }
        { const p = S(.5, .5); g.at(p[0], p[1], { r: 8 }, g => { g.s('gold', '-46,0! -16,-14 0,-34! 16,-14 46,0! 16,14 0,34! -16,14', { cut: 'r8@0,0', lead: 3.4, t: .5 }); g.circle('emer', 0, 0, 13, { n: 8, cut: 'r8@0,0', lead: 3, glow: .35, t: .52 }); }); }
        /* 鎖：鑰匙孔裡也有一隻眼睛 */
        const K = (z, y) => { const p = box(LX, 100 + y, LZ * .43 + z); return [p[0], p[1]]; }, sh = (l, f) => l.map(q => K(q[0], q[1]).concat(f == null ? q[2] || 0 : f));
        g.s(['gold2', 'gold'], sh([[-46, 52, 1], [-20, 58], [0, 74, 1], [20, 58], [46, 52, 1], [54, 14], [40, -24], [0, -56, 1], [-40, -24], [-54, 14]]), { cut: `r10@${K(0, 6)}`, lead: 4.4, t: .58 });
        g.s('goldD', sh([[-32, 36], [0, 46], [32, 36], [36, 6], [0, -34, 1], [-36, 6]]), { cut: '0', lead: 3, t: .46 });
        g.s('dark', sh([[-19, 18], [0, 36], [19, 18], [9, 2, 1], [15, -26, 1], [-15, -26, 1], [-9, 2, 1]]), { lead: 3 }); { const p = K(0, 17); eye(g, p[0], p[1], 9.5, -8, .9); }
      } },
      { id: 'jaw', pv: [350, 302], par: 'body', draw(g) {
        const T = '350,300 392,286 440,300 480,342 494,398 524,440 574,448 606,416 598,380 572,378';
        ribbon(g, ['tg', 'tg2'], T, [24, 42, 54, 56, 52, 46, 40, 32, 22, 8], { n: 17, lead: 5, t: .52, vol: .9 }); g.s('maw', '340,292 352,287 366,287 366,307 354,312 342,308', { lead: 0, a: .72 });
        ribbon(g, 'tgL', '372,300 402,297 436,310 470,350 484,400 514,448 570,462', [3, 9, 11, 11, 10, 9, 3], { n: 9, lead: 2.2, t: .52, glow: .12 });
        for (const [x, y, r] of [[418, 286, 5], [456, 304, 5.6], [488, 336, 5.6], [506, 372, 5], [522, 408, 4.6], [552, 428, 4.2], [580, 420, 3.6]]) g.circle('tgL', x, y, r, { n: 8, lead: 2, t: .6, glow: .1 });
        g.s('eye', '566,470 573,486 568,498 560,488', { lead: 2, glow: .6, t: .5 }); g.s('eye', '520,468 525,478 521,486 515,479', { lead: 1.8, glow: .6, t: .5 });
      } },
    ]
  });
})(globalThis.G);
