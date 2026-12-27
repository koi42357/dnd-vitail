/* 孢子巨菇 — 溶洞裡緩慢而沉默的牧者：不說話，只是抖一抖菇傘，讓孢子替牠思考 */
(function (G) {
  'use strict';
  /* 沿曲線的帶狀片，橫向切片 */
  function ribbon(g, color, path, ws, o) {
    const q = G.art.geo.flatten(path, false, 6), n = q.length, A = [], B = [], N = (o && o.n) || 4;
    for (let i = 0; i < n; i++) { const a = q[Math.max(0, i - 1)], b = q[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, t = i / (n - 1) * (ws.length - 1), j = Math.min(ws.length - 2, Math.floor(t)), w = G.lerp(ws[j], ws[j + 1], t - j) / 2, nx = -(b[1] - a[1]) / l * w, ny = (b[0] - a[0]) / l * w; A.push([q[i][0] + nx, q[i][1] + ny, 1]); B.push([q[i][0] - nx, q[i][1] - ny, 1]); }
    const op = g.s(color, A.concat(B.slice().reverse()), Object.assign({ lead: 3 }, o, { cut: '0' })), keep = g.ops, cells = []; g.ops = [];
    for (let k = 0; k < N; k++) { const i0 = Math.round(k / N * (n - 1)), i1 = Math.round((k + 1) / N * (n - 1)); if (i1 > i0) cells.push(...g.s(color, A.slice(i0, i1 + 1).concat(B.slice(i0, i1 + 1).reverse()), Object.assign({}, o, { cut: '0', lead: 0 })).cells); }
    g.ops = keep; op.cells = cells; return op;
  }
  /* 自訂切片：outline 為外框，list = [{c:色, q:多邊形, t:明暗}] */
  function mosaic(g, outline, list, o) {
    const op = g.s(list[0].c, outline, Object.assign({}, o, { cut: '0' })), keep = g.ops, cells = []; g.ops = [];
    for (const k of list) cells.push(...g.s(k.c, k.q, Object.assign({}, o, { cut: '0', lead: 0, t: k.t })).cells); g.ops = keep; op.cells = cells; return op;
  }
  const rad = Math.PI / 180;
  /* 菇傘：由經線與緯線切成的玻璃圓頂（從稍低處仰望，傘緣前側往上拱）。c:{x,y,rx,ry,h} */
  function dome(g, c, cols, o) {
    o = o || {}; const wob = o.wob == null ? .035 : o.wob, nu = o.nu || 9, lat = o.lat || [0, 30, 52, 72, 90], at = (la, ph) => { const s = Math.sin(la * rad), w = 1 + wob * Math.sin(ph * rad * 5 + (o.seed || 0)) * s; return [c.x + c.rx * s * w * Math.cos(ph * rad), c.y - c.h * Math.cos(la * rad) - c.ry * s * Math.sin(ph * rad) + (la > 80 ? Math.sin(ph * rad * 7) * c.ry * .07 : 0), 1]; };
    const arc = (la, a, b, n) => Array.from({ length: n + 1 }, (_, i) => at(la, a + (b - a) * i / n)), list = [];
    for (let i = 0; i < lat.length - 1; i++) { const n = i === 0 ? Math.ceil(nu / 2) : nu; for (let k = 0; k < n; k++) { const a = 180 * k / n, b = 180 * (k + 1) / n, m = at((lat[i] + lat[i + 1]) / 2, (a + b) / 2), u = (m[0] - c.x + c.rx) / (2 * c.rx); list.push({ c: cols(u, i / (lat.length - 1), g.R), q: arc(lat[i + 1], a, b, 5).concat(i ? arc(lat[i], b, a, 5) : [at(0, 0)]), t: (o.t || .5) + (1 - u) * .12 - .02 + (i === 0 ? .1 : i === lat.length - 2 ? -.08 : 0) + g.R.range(-.07, .07) }); } }
    /* 外框：左右輪廓用球面極限，底部為前緣 */
    const side = s => [86, 78, 66, 52, 38, 24, 10].map(la => at(la, s > 0 ? 0 : 180)); mosaic(g, arc(90, 0, 180, 40).concat(side(-1)).concat([at(0, 0)]).concat(side(1).reverse()), list, Object.assign({ lead: 4.6, vol: 0, jit: .02 }, o.s)); return at;
  }
  /* 傘下菌褶：放射細片 */
  function gills(g, c, n, cols, o) {
    const p = (k, a) => [c.x + (c.ix || 0) * (1 - k) + Math.cos(a * rad) * c.rx * k, c.y + Math.sin(a * rad) * c.ry * k + (1 - k) * (c.dy || 0), 1], list = [];
    for (let i = 0; i < n; i++) { const a = 360 * i / n, b = 360 * (i + 1) / n; list.push({ c: cols[i % cols.length], q: [p(.12, a), p(1, a), p(1, (a + b) / 2), p(1, b), p(.12, b)], t: (o && o.t || .46) + (i % 2 ? .06 : -.06) }); }
    return mosaic(g, Array.from({ length: 48 }, (_, i) => p(1, i * 7.5)), list, Object.assign({ lead: 4, inner: 1.6, vol: 0, jit: .02 }, o));
  }
  const capCol = (u, v, R) => { const L = ['cy', 'cy', 'bl', 'vi', 'mg', 'mg', 'pk']; return L[G.clamp(Math.floor((u * .92 + v * .16 + R.range(-.05, .05)) * L.length), 0, L.length - 1)]; };
  /* 小菇 */
  function shroom(g, x, y, r, rot, u, h) {
    g.at(x, y, { r: rot }, g => { ribbon(g, 'stalk', [[0, 0, 0], [r * .08, -h * .5, 0], [0, -h, 0]], [r * .5, r * .36, r * .4], { n: 2, lead: 3, t: .5 }); g.s('gill2', [[-r * .9, -h, 0], [0, -h - r * .12, 0], [r * .9, -h, 0], [0, -h + r * .2, 0]], { cut: 'v5', lead: 2.4, glow: .2 });
      dome(g, { x: 0, y: -h, rx: r, ry: r * .1, h: r * .86 }, (a, v, R) => capCol(G.clamp(u + (a - .5) * .4, 0, 1), v, R), { nu: 4, lat: [0, 46, 90], wob: .03, s: { lead: 3.4, glow: .16, inner: 1.6 } }); g.circle('spot', -r * .28, -h - r * .48, r * .15, { n: 7, lead: 1.8, glow: .6 }); g.circle('spot', r * .3, -h - r * .34, r * .11, { n: 7, lead: 1.6, glow: .6 }); });
  }

  G.figure('myconid', {
    w: 660, h: 640, gy: 612, top: 92, rig: 'blob', crop: [252, 258, 196, 196],
    pal: { cy: '#12c8c8', bl: '#2a86e4', vi: '#7656e2', mg: '#c63cc8', pk: '#ff4f9e', spot: '#c8ffe0', gill: '#ff8fce', gill2: '#a548c4', stalk: '#d6c9de', stalk2: '#9c8cb4', stalkL: '#f0e8f2', shade: '#2a1f42', shade2: '#46356a', skirt: '#9fe0d6', skirt2: '#4fa8b0', root: '#7a688e', eye: '#ffe23a', dark: '#0d0916', moss: '#58b04a' },
    idle: { root: { sq: .022, sp: 1.4 }, body: { r: .8, sp: 1.4 }, lid: { r: 1.8, sp: 1.4, ph: .8, sy: .02 }, armF: { r: 3, sp: 1.4, ph: .4 }, armB: { r: 3, sp: 1.4, ph: 1.2 }, core: { r: 2.4, sp: .8, dy: 9, sx: .02 }, eyes: { sy: .14, sp: 1.1, ph: 2 } },
    acts: {
      attack: { hit: .48, dur: .92, keys: [[0, {}], [.32, { root: [-24, 0, -6, 1.1, .88], lid: [-8, -8, 6], armF: [46, 0, -4], armB: [26, 0, 0], core: [0, 0, 0, .9, .9] }], [.42, { root: [36, -30, 8, .94, 1.1], lid: [8], armF: [-60, 0, -10], armB: [-40] }], [.48, { root: [76, 0, 9, 1.12, .9], lid: [13, 10, 8], armF: [-84, 26, 0], armB: [-56, 16, 0], core: [0, 20, 0, 1.15, 1.15] }], [.66, { root: [62, 0, 5, 1.02, .98], lid: [6, 4, 2], armF: [-66, 16, 0], armB: [-44, 8, 0] }], [1, {}]] },
      cast: { hit: .5, dur: 1.1, keys: [[0, {}], [.36, { root: [0, 0, 0, 1.14, .84], lid: [0, 0, 16, .96, .92], armF: [12], armB: [-12], core: [0, 0, 16, .7, .7] }], [.5, { root: [8, 0, 2, .93, 1.13], lid: [-6, 0, -20, 1.1, 1.08], armF: [46, -6, -6], armB: [-46, 6, -6], core: [6, 6, -14, 1.5, 1.4] }], [.74, { root: [6, 0, 1, 1.02, .98], lid: [-3, 0, -6, 1.04, 1.02], armF: [30], armB: [-30], core: [10, 10, -26, 1.7, 1.6] }], [1, {}]] },
      buff: { hit: .45, dur: 1, keys: [[0, {}], [.4, { root: [0, 0, 0, .94, 1.12], lid: [0, 0, -14, 1.06, 1.1], armF: [58, 0, -6], armB: [-58, 0, -6], core: [0, 0, -14, 1.25, 1.25] }], [.7, { root: [0, 0, 0, 1.05, .96], lid: [0, 0, 2], armF: [30], armB: [-30], core: [0, 0, -20, 1.3, 1.3] }], [1, {}]] },
      hurt: { hit: .1, dur: .55, keys: [[0, {}], [.18, { root: [-28, 0, -6, .9, 1.08], lid: [-12, -8, -8], armF: [24], armB: [20], core: [0, -20, 0, 1.2, 1.2] }], [.45, { root: [-10, 0, 0, 1.08, .93], lid: [6, 0, 6] }], [1, {}]] }
    },
    parts: [
      { id: 'lidB', pv: [334, 330], par: 'lid', draw(g) {
        gills(g, { x: 336, y: 300, rx: 246, ry: 56, ix: 6, dy: 10 }, 44, ['gill', 'gill2'], { t: .42, glow: .3 });
        /* 傘緣垂下的菌絲 */
        for (const [x, y, l, c] of [[104, 306, 44, 'cy'], [132, 326, 66, 'cy'], [168, 340, 38, 'bl'], [506, 338, 46, 'mg'], [540, 324, 72, 'pk'], [568, 304, 40, 'pk']]) { ribbon(g, c, [[x, y - 8, 0], [x + 3, y + l * .5, 0], [x - 2, y + l, 0]], [6, 4, 3], { n: 2, lead: 2, t: .5 }); g.circle(c, x - 2, y + l + 5, 6, { n: 8, lead: 2, glow: .8, ry: 1.3, t: .6 }); }
      } },
      { id: 'armB', pv: [430, 410], par: 'body', draw(g) {
        g.s('stalk2', '408,384 440,388 476,440 502,506 508,540! 476,548! 462,500 428,446', { cut: 'a62:6+x46', t: .42 }); g.ink('436,410 470,470 486,530', 4);
        for (const [p, w] of [['480,536 466,562 470,590', 13], ['490,540 488,570 496,598', 14], ['500,536 514,562 526,586', 13], ['506,528 528,540 544,560', 11]]) ribbon(g, 'root', p, [w, w * .8, 3], { n: 3, lead: 3, t: .5 });
        shroom(g, 494, 474, 19, 34, .95, 20);
      } },
      { id: 'body', pv: [330, 600], par: 'root', draw(g) {
        /* 菇柄：粗壯身軀 */
        g.s(['stalk', 'stalk', 'stalk2'], '276,318! 336,302 400,318! 408,356 436,408 462,468 470,530 456,586 426,610! 236,610! 206,586 190,540 198,476 228,410 264,356', { cut: 'v8+x84', t: .52, vol: .9 });
        for (const [p, w] of [['262,430 236,500 238,580', 6], ['304,450 290,520 296,590', 5], ['356,452 366,520 360,590', 5], ['406,430 424,500 420,580', 6]]) g.ink(p, w);
        /* 傘影中的臉 */
        const f = g.s(['shade2', 'shade', 'shade2'], '250,300! 284,300 336,290 390,300 424,300! 408,332 412,372 396,406 344,424 290,408 268,370 272,332', { cut: 'r9@344,300+x52', t: .46, lead: 3.4 });
        g.on(f, g => g.s('shade', '240,290! 432,290! 412,322 344,332 270,322', { cut: 'v6', lead: 2, t: .28 }));
        /* 皺紋與眼窩 */
        g.s('dark', '304,362! 322,346 346,350 356,366! 340,382 316,378', { lead: 1.6 }); g.s('dark', '370,366! 382,350 398,350 406,362! 398,378 380,378', { lead: 1.6 });
        for (const p of ['296,384 316,394 336,388', '404,382 390,392 374,388', '330,336 346,340 362,336', '334,328 348,331 364,327']) g.ink(p, 3, { c: 'stalk2', a: .75 });
        /* 菌環：像披肩一樣的裙膜 */
        const s = g.s(['skirt', 'skirt2', 'skirt'], '244,396! 286,414 336,424 388,416 428,392! 462,428 482,462! 456,456 442,484! 414,462 392,496! 364,470 336,504! 308,472 280,498! 262,466 232,488! 220,458 188,470! 210,430', { cut: 'r13@336,350', t: .54, glow: .06, lead: 4.2 });
        g.on(s, g => { for (const p of ['250,410 226,460', '290,424 282,486', '336,432 338,494', '384,424 394,484', '422,404 448,470']) g.ink(p, 4, { taper: 'end' }); });
        ribbon(g, 'stalkL', '242,392 288,412 336,421 388,412 430,388', [12, 14, 15, 14, 12], { n: 8, t: .6, lead: 3 });
        /* 菌絲長鬚 */
        for (const [p, w, t] of [['312,398 298,424 304,452 294,474', 11, .5], ['396,392 408,418 402,446 412,466', 10, .46], ['326,402 316,440 326,476 318,508', 13, .56], ['382,398 392,434 382,470 390,498', 12, .5], ['342,402 338,452 346,500 338,536', 13, .62], ['364,400 372,450 362,494 368,520', 12, .56], ['352,398 354,440 350,474', 14, .66]]) ribbon(g, ['stalkL'], p, [w, w * .95, w * .6, 2], { n: 4, t, lead: 2.8 });
        g.s('stalkL', '300,394! 322,382 350,390! 380,382 406,390! 392,406 366,404 352,398! 336,408 314,408', { t: .68, lead: 3 }); g.ink('318,394 334,394 346,398', 2.4); g.ink('390,392 374,392 360,398', 2.4);
        /* 根足 */
        for (const [p, w] of [['232,592 206,602 176,610', 24], ['276,598 262,606 236,612', 24], ['340,598 340,606 330,612', 28], ['398,598 416,606 440,612', 24], ['438,590 466,600 494,610', 22]]) ribbon(g, 'root', p, [w, w * .8, 8], { n: 3, lead: 3.4, t: .5 });
        for (const [x, y, r] of [[250, 540, 9], [268, 556, 6], [410, 536, 8], [392, 552, 5], [330, 560, 7]]) g.circle('skirt', x, y, r, { n: 8, lead: 2.2, glow: .45, t: .6 });
        shroom(g, 436, 600, 26, 16, .75, 26); shroom(g, 464, 604, 17, 26, .9, 16);
      } },
      { id: 'eyes', pv: [360, 366], par: 'body', draw(g) {
        g.eye(331, 367, 20, 9, 'eye', { r: 8, blank: true }); g.eye(389, 365, 14, 8, 'eye', { r: -8, blank: true }); g.s('spot', '324,366 336,364 342,369 330,371', { lead: 0, glow: 1, t: .7 }); g.s('spot', '384,364 392,363 396,367 387,369', { lead: 0, glow: 1, t: .7 });
        g.s('stalk2', '300,362! 318,344 344,344 362,366! 342,358 318,358', { cut: 'v3', lead: 2.6, t: .46 }); g.s('stalk2', '410,360! 398,344 382,346 366,364! 382,358 396,356', { cut: 'v2', lead: 2.6, t: .42 });
      } },
      { id: 'lid', pv: [334, 330], par: 'body', draw(g) {
        const at = dome(g, { x: 336, y: 298, rx: 250, ry: 40, h: 206 }, capCol, { nu: 11, lat: [0, 26, 46, 66, 82, 90], t: .5, seed: .8, s: { glow: .12, lead: 5 } });
        /* 發光斑點 */
        for (const [la, ph, r, q] of [[20, 112, 25, 1.1], [44, 62, 27, 1], [60, 100, 26, 1.1], [66, 140, 17, .9], [68, 36, 21, .8], [26, 20, 15, .9], [72, 74, 13, 1], [74, 168, 12, .6], [74, 118, 9, 1], [76, 14, 10, .6]]) { const [x, y] = at(la, ph); g.circle('spot', x, y, r, { n: 9, rx: q, ry: .8, cut: r > 18 ? 'x24' : '0', lead: 3, glow: .55, t: .56, vol: .6 }); }
        /* 傘緣亮邊 */
        const rim = Array.from({ length: 13 }, (_, i) => { const p = at(88, 6 + i * 14); return [p[0], p[1] + 3, 0]; }); ribbon(g, 'gill', rim, [5, 8, 8, 8, 8, 5], { n: 14, lead: 2.4, glow: .3, t: .56 });
        shroom(g, 186, 152, 30, -34, .12, 24); shroom(g, 222, 126, 17, -16, .3, 17);
      } },
      { id: 'armF', pv: [238, 412], par: 'body', draw(g) {
        g.s('stalk', '216,390 250,386 262,420 236,476 206,528 188,556! 152,540! 164,494 190,436', { cut: 'a118:6+x48', t: .56 }); g.ink('240,410 206,476 176,540', 4.4); g.ink('222,404 196,452', 3.4);
        for (const [p, w] of [['160,540 136,560 118,584', 15], ['168,550 156,576 146,602', 17], ['180,554 180,582 178,608', 17], ['190,548 202,572 206,594', 14]]) ribbon(g, 'root', p, [w, w * .82, 3], { n: 3, lead: 3.2, t: .56 });
        /* 肩上的菇叢 */
        shroom(g, 214, 414, 34, -32, .2, 34); shroom(g, 240, 398, 25, 2, .42, 30); shroom(g, 192, 440, 20, -58, .05, 20);
      } },
      { id: 'core', pv: [336, 330], par: 'root', draw(g) {
        for (const [x, y, r, c] of [[52, 250, 7, 'cy'], [84, 372, 5, 'spot'], [60, 436, 8, 'cy'], [112, 196, 4, 'spot'], [140, 94, 6, 'cy'], [250, 58, 5, 'spot'], [420, 52, 7, 'mg'], [540, 104, 5, 'spot'], [606, 190, 7, 'pk'], [622, 300, 5, 'spot'], [596, 392, 8, 'mg'], [560, 456, 5, 'spot'], [618, 484, 6, 'pk'], [92, 510, 5, 'cy'], [40, 340, 4, 'spot'], [580, 250, 4, 'spot']]) g.circle(c, x, y, r, { n: 8, lead: 1.6, glow: .95, t: .6, vol: .3 });
      } },
    ]
  });
})(globalThis.G);
