/* 倒懸聖堂 — 墜落熾天使：六翼、蒙眼、胸口睜著一隻巨眼的光劍審判者 */
(function (G) {
  'use strict';
  const geo = G.art.geo, RD = Math.PI / 180, lerp = G.lerp;
  /* 等距取樣：回傳 [x, y, 切線x, 切線y] */
  function walk(q, n) {
    const a = [0]; for (let i = 1; i < q.length; i++) a.push(a[i - 1] + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]));
    const L = a[a.length - 1], o = [];
    for (let k = 0, i = 0; k <= n; k++) { const d = L * k / n; while (i < q.length - 2 && a[i + 1] < d) i++; const t = (d - a[i]) / ((a[i + 1] - a[i]) || 1); o.push([lerp(q[i][0], q[i + 1][0], t), lerp(q[i][1], q[i + 1][1], t)]); }
    return o.map((p, k) => { const b = o[Math.max(0, k - 1)], c = o[Math.min(n, k + 1)], dx = c[0] - b[0], dy = c[1] - b[1], l = Math.hypot(dx, dy) || 1; return [p[0], p[1], dx / l, dy / l]; });
  }
  const at = (arr, u) => { if (!Array.isArray(arr)) return arr; const x = G.clamp(u, 0, 1) * (arr.length - 1), i = Math.max(0, Math.min(arr.length - 2, Math.floor(x))); return arr.length < 2 ? arr[0] : lerp(arr[i], arr[i + 1], x - i); };
  /* 自訂玻璃片：自己決定切割方向，光影算法與畫筆一致 */
  const cell = (g, q, hex, t, nx, ny) => { const c = geo.centroid(q), R = g.R; return { q, c, t: G.clamp(t + R.range(-.09, .09) + (R.chance(.08) ? .1 : 0) + (.46 - c[1] / g.fig.h) * .2, .06, .97), hex: g.col(hex), hj: R.range(-.05, .05), nx: G.clamp(nx * .8 + R.range(-.5, .5), -1, 1), ny: G.clamp(ny * .8 + R.range(-.5, .5), -1, 1) }; };
  const raw = (g, poly, cells, o) => { const tf = g.tf; g.tf = null; const op = g.s('#888888', poly.map(p => [p[0], p[1], 1]), Object.assign({}, o, { cut: '0' })); g.tf = tf; op.cells = cells; return op; };
  /* 羽毛：a 為方向角（0 右、90 下），cols 由羽根到羽尖 */
  function feather(g, x, y, a, L, W, cols, o) {
    o = o || {}; const T = g.tf || (p => p), c = Math.cos(a * RD), s = Math.sin(a * RD), b = o.bend || 0, tip = o.tip || .72, N = 15, n = cols.length, ch = .42 * W / L, t0 = o.t == null ? .5 : o.t;
    const M = (u, v) => { const w = v + b * u * u * L; return T([x + c * u * L - s * w, y + s * u * L + c * w]); };
    const hw = u => W / 2 * (u < .45 ? .38 + .62 * Math.sin(u / .45 * Math.PI / 2) : Math.pow(Math.max(0, Math.cos((u - .45) / .55 * Math.PI / 2)), tip));
    const A = [], B = []; for (let i = 0; i <= N; i++) { const u = i / N; A.push(M(u, -hw(u))); B.push(M(u, hw(u))); }
    const cuts = cols.map((_, k) => Math.pow(k / n, n > 4 ? 1.28 : .95)).concat(1), cells = [];
    const edge = (u0, u1, sg) => { const r = []; for (let j = 0; j <= 4; j++) { const u = lerp(u0, u1, j / 4); r.push(M(u, sg * hw(u))); } return r; };
    for (let k = 0; k < n; k++) {
      const u0 = cuts[k], u1 = cuts[k + 1], m0 = M(k ? Math.min(1, u0 + ch) : 0, 0), m1 = M(Math.min(1, u1 + ch * (k < n - 1 ? 1 : 0)), 0), ao = k === 0 ? -.1 : 0;
      for (const sg of o.split && k < n ? [-1, 1] : [0]) {
        if (sg) { const e = edge(u0, u1, sg); cells.push(cell(g, e.concat([m1, m0]), cols[k], t0 + ao + (s * sg * -.1 - c * sg * -.14) * -1, -s * sg, c * sg)); }
        else cells.push(cell(g, edge(u0, u1, -1).concat([m1], edge(u0, u1, 1).reverse(), [m0]), cols[k], t0 + ao, 0, 0));
      }
    }
    return raw(g, A.concat(B.slice(0, -1).reverse()), cells, { lead: o.lead || 2.8, inner: o.inner == null ? 1.2 : o.inner, glow: o.glow || 0, hush: 1 });
  }
  /* 沿翼骨排一層羽毛（先畫外側，內側疊在上面） */
  function fan(g, bone, n, o) { const B = walk(geo.flatten(bone, false, 4), 40); for (let i = n - 1; i >= 0; i--) { const u = i / (n - 1), p = B[Math.round(lerp(o.u[0], o.u[1], u) * 40)]; feather(g, p[0], p[1], at(o.a, u), at(o.L, u) * g.R.range(.97, 1.03), at(o.W, u), o.cols, { t: o.t, bend: at(o.bend || 0, u), split: o.split, lead: o.lead, tip: o.tip }); } }
  /* 圓環片段 */
  function ring(g, x, y, r0, r1, a0, a1, n, cols, o) {
    o = o || {}; const T = g.tf || (p => p), P = (r, a) => T([x + Math.cos(a * RD) * r, y + Math.sin(a * RD) * r]), A = [], B = [], cells = [], m = 4;
    for (let i = 0; i <= n * m; i++) { const a = lerp(a0, a1, i / n / m); A.push(P(r1, a)); B.push(P(r0, a)); }
    for (let i = 0; i < n; i++) { const am = lerp(a0, a1, (i + .5) / n) * RD, q = A.slice(i * m, i * m + m + 1).concat(B.slice(i * m, i * m + m + 1).reverse()); cells.push(cell(g, q, cols[i % cols.length], (o.t == null ? .55 : o.t) - Math.cos(am) * .1 - Math.sin(am) * .16, Math.cos(am), Math.sin(am))); }
    return raw(g, A.concat(B.reverse()), cells, o);
  }
  /* 火舌 */
  const flame = (g, x, y, a, L, W, cols, o) => { o = o || {}; g.at(x, y, { r: a + 90 }, g => { const b = o.b || .22; cols.forEach((c, i) => { const k = 1 - i * .34; g.s(c, [[-W * .5 * k, -L * .04, 0], [-W * .42 * k, -L * .36 * k, 0], [W * b * k, -L * .66 * k, 0], [W * (b - .3) * k, -L * k, 1], [W * .6 * k, -L * .52 * k, 0], [W * .5 * k, -L * .1, 0], [0, L * .06, 0]], { lead: i ? 0 : o.lead || 2.4, glow: o.glow == null ? .9 : o.glow, vol: .3, t: .56 + i * .06 }); }); }); };

  /* 手指：由掌根伸出的細長玻璃 */
  const finger = (g, x, y, a, L, W, o) => g.at(x, y, { r: a }, g => g.s('skin', [[0, -W * .5, 0], [L * .5, -W * .55, 0], [L * .92, -W * .3, 0], [L, W * .1, 0], [L * .6, W * .5, 0], [0, W * .5, 0]], Object.assign({ lead: 2.4, t: .62, vol: .5 }, o)));

  const LONG = ['w2', 'w', 'w', 'lil', 'plum', 'ink'], MID = ['w2', 'w', 'lil'], SHORT = ['w2', 'w'];
  /* 上翼：如火焰般向上收束，圍住光環 */
  const upper = g => {
    const B = '408,312 360,264 322,212 304,150';
    fan(g, B, 8, { u: [.1, 1], a: [194, 203, 213, 224, 236, 249, 263, 279], L: [104, 122, 138, 150, 158, 160, 156, 138], W: [36, 38, 39, 38, 37, 35, 32, 28], cols: LONG, t: .5, bend: [-.05, .02, .07, .1], tip: .8 });
    fan(g, B, 6, { u: [.12, .98], a: [202, 214, 228, 244, 262, 282], L: [62, 70, 78, 84, 84, 72], W: [34, 34, 33, 32, 30, 26], cols: MID, t: .6, bend: .04 });
    g.s('w2', '416,326! 370,276 328,220 304,164 302,128! 322,152 344,204 384,252 428,292', { cut: 'a50:9', t: .62, lead: 3.4 });
    g.s('gold', '424,308! 384,264 344,212 322,158 302,124! 334,152 356,202 396,248 432,286', { cut: 'a50:9', t: .54, lead: 2.8 });
  };
  /* 中翼：大幅張開 */
  const middle = g => {
    const B = '410,336 344,280 256,252 176,270';
    fan(g, B, 10, { u: [.06, 1], a: [90, 96, 103, 111, 120, 130, 140, 150, 160, 170], L: [142, 172, 194, 210, 220, 222, 216, 204, 184, 156], W: [40, 42, 43, 43, 42, 41, 39, 37, 34, 29], cols: LONG, t: .49, bend: [.02, -.03, -.06, -.1] });
    fan(g, B, 8, { u: [.05, .97], a: [94, 103, 113, 124, 136, 148, 160, 172], L: [84, 98, 108, 112, 112, 106, 96, 80], W: [38, 39, 39, 38, 37, 35, 33, 28], cols: MID, t: .59, bend: -.03 });
    fan(g, B, 7, { u: [.06, .94], a: [98, 108, 120, 134, 148, 160, 172], L: [46, 52, 55, 56, 54, 50, 42], W: [36, 36, 36, 34, 32, 29, 25], cols: SHORT, t: .62 });
    g.s('w2', '420,348! 390,324 340,292 256,266 176,284 160,272! 178,252 256,234 346,262 404,300 430,326!', { cut: 'v10', t: .63, lead: 3.6 });
    g.s('gold', '430,326! 404,300 346,262 256,234 178,252 160,272! 172,242 254,218 350,246 412,284 438,308!', { cut: 'v9', t: .54, lead: 2.8 });
    for (const [x, y] of [[258, 243], [340, 265]]) g.gem('gem', x, y, 9);
  };
  /* 下翼：交疊遮住雙腿 */
  const lower = g => {
    const B = '404,454 364,478 344,522 348,562';
    fan(g, B, 7, { u: [0, 1], a: [58, 64, 70, 76, 83, 90, 98], L: [196, 214, 222, 218, 206, 188, 162], W: [38, 40, 41, 40, 38, 36, 32], cols: LONG, t: .5, bend: [.06, .02, -.04] });
    fan(g, B, 6, { u: [0, .92], a: [52, 60, 68, 77, 87, 98], L: [100, 112, 118, 116, 106, 90], W: [37, 38, 38, 36, 34, 30], cols: MID, t: .6 });
    g.s('w2', '414,438! 372,458 338,508 336,568! 356,562 372,514 408,478!', { cut: 'a60:6', t: .64, lead: 3.4 });
    g.s('gold', '414,432! 366,450 330,504 334,572! 344,562 348,510 378,464 414,446!', { cut: 'a60:6', t: .54, lead: 2.8 });
  };
  const HEAD = { s: 1.24, ox: 452, oy: 250, dx: 2, dy: 2 };

  /* 整張等比縮放：畫完才縮，玻璃的切割與配色都不變 */
  function resize(k, d) {
    const S = v => Math.round(v * k), H = d.h, seen = new Set(), xy = (a, i) => { if (seen.has(a)) return; seen.add(a); for (const j of [i, i + 1]) if (a[j]) a[j] *= k; };
    for (const n of ['w', 'h', 'gy', 'top']) d[n] = S(d[n]); d.crop = d.crop.map(S);
    for (const c of Object.values(d.acts || {})) if (!seen.has(c)) { seen.add(c); for (const [, pose] of c.keys) for (const n in pose) xy(pose[n], n === 'root' ? 0 : 1); }
    for (const s of Object.values(d.idle || {})) for (const n of ['dx', 'dy']) if (s[n]) s[n] *= k;
    for (const p of d.parts) {
      const draw = p.draw, t = p.tf; if (t) { const a = (t.r || 0) * RD, x = (p.pv[0] - (t.ox || 0)) * (t.sx || t.s || 1), y = (p.pv[1] - (t.oy || 0)) * (t.sy || t.s || 1); p.pv = [x * Math.cos(a) - y * Math.sin(a) + (t.ox || 0) + (t.dx || 0), x * Math.sin(a) + y * Math.cos(a) + (t.oy || 0) + (t.dy || 0)]; delete p.tf; }
      p.pv = p.pv.map(v => v * k);
      p.draw = g => {
        const h = g.fig.h, m = q => q.map(v => [v[0] * k, v[1] * k]), polys = new Map(); g.fig.h = H; if (t) g.at(t.dx || 0, t.dy || 0, t, draw); else draw(g); g.fig.h = h;
        for (const o of g.ops) { const q = m(o.poly); polys.set(o.poly, q); o.poly = q; o.bb = o.bb.map(v => v * k); if (o.cells) for (const c of o.cells) { c.q = m(c.q); c.c = [c.c[0] * k, c.c[1] * k]; } if (o.lead) o.lead *= (k + 1) / 2; if (o.inner) o.inner *= (k + 1) / 2; if (o.scale) o.scale.s *= k; }
        for (const o of g.ops) if (o.clip) o.clip = polys.get(o.clip) || o.clip;
      };
    }
    return d;
  }

  G.figure('seraph', resize(0.86, {
    w: 900, h: 870, gy: 836, top: 14, rig: 'float', crop: [360, 74, 200, 200],
    pal: { w: '#e9e0ec', w2: '#fbf3e4', lil: '#bda4e0', plum: '#55298a', ink: '#261040', gold: '#eeb23c', gold2: '#c98324', skin: '#ecd9dc', skin2: '#c7aebf', robe: '#f3e9ee', robe2: '#cbb7de', hair: '#f3d08a', hair2: '#d99f49', gem: '#ffe27a', fire: '#ff8f28', fire2: '#ffd552', hot: '#fff6c8', eye: '#ffc233', iris: '#ff7f1a', wine: '#8c1f52', dark: '#1c0f2c' },
    parts: [
      { id: 'wingB2', pv: [500, 304], par: 'body', draw(g) { g.at(0, 0, { sx: -.96, sy: 1, ox: 453, oy: 300 }, upper); } },
      { id: 'wingF2', pv: [404, 308], par: 'body', draw(g) { upper(g); } },
      { id: 'halo', pv: [456, 186], par: 'body', draw(g) {
        const X = 456, Y = 186, R1 = 118;
        for (const [a, L, W] of [[-232, 50, 30], [-212, 66, 34], [-192, 52, 30], [-172, 80, 38], [-150, 60, 32], [-130, 88, 40], [-108, 66, 32], [-88, 56, 28], [-8, 62, 32], [10, 80, 38], [30, 58, 32], [50, 44, 26]]) flame(g, X + Math.cos(a * RD) * (R1 - 4), Y + Math.sin(a * RD) * (R1 - 4), a, L, W, ['plum', 'fire', 'fire2'], { b: g.R.range(-.25, .3) });
        ring(g, X, Y, 98, R1, -240, -80, 16, ['gold', 'gem', 'gold'], { glow: .6, t: .58, lead: 3.8 });
        ring(g, X, Y, 98, R1, -16, 62, 8, ['gold', 'gold', 'gem'], { glow: .6, t: .58, lead: 3.8 });
        /* 斷裂飛散的光環碎片 */
        for (const [x, y, r, s] of [[510, 66, 30, 1.3], [548, 96, 62, 1.15], [540, 52, 10, .8], [578, 128, 78, .95]]) g.at(x, y, { r, s }, g => g.s('gem', '#-13,-8 10,-11 15,6 -8,11', { cut: 'v2', lead: 2.6, glow: .7 }));
      } },
      { id: 'wingB', pv: [506, 334], par: 'body', draw(g) { g.at(0, 0, { sx: -.92, sy: .98, ox: 455, oy: 334 }, middle); } },
      { id: 'wingF', pv: [402, 336], par: 'body', draw(g) { middle(g); } },
      { id: 'cape', pv: [452, 440], par: 'body', draw(g) {
        g.s('gold', '396,430! 510,430! 540,540 540,650 566,722 622,790! 552,772 530,834! 484,770 446,852! 424,778 362,820! 382,744 320,752! 366,670 370,540', { cut: 'v13', t: .5, vol: .5 });
        g.s(['robe', 'robe', 'robe2'], '398,430! 508,430! 532,540 530,650 550,716 588,766! 542,752 524,806! 484,744 448,822! 426,752 376,796! 392,724 342,738! 378,664 376,540', { cut: 'v9', t: .5, vol: .7, lead: 3 });
        g.ink('410,560 400,650 384,740', 5); g.ink('446,560 446,680 442,780', 5); g.ink('492,560 506,660 524,760', 5);
      } },
      { id: 'veilB', pv: [492, 454], par: 'body', draw(g) { g.at(0, 0, { sx: -.94, ox: 453 }, lower); } },
      { id: 'veilF', pv: [412, 454], par: 'body', draw(g) { lower(g); } },
      { id: 'armB', pv: [528, 316], par: 'body', draw(g) {
        g.s('skin', '510,300 546,298 584,344 604,384 580,404 548,374 520,342', { cut: 'a50:3', t: .5 });
        for (const [x, y, a, L] of [[688, 331, -30, 50], [696, 341, -13, 60], [695, 352, 3, 56], [688, 362, 19, 44]]) finger(g, x, y, a, L, 13);
        g.s('skin', '582,398 572,376 606,350 652,330 684,322 703,336 700,360 680,372 650,366 620,382', { cut: '0', t: .56 });
        finger(g, 662, 332, -62, 40, 13);
        g.s('gold', '568,376! 600,346 640,324! 658,350! 626,376 592,408!', { cut: 'v5', t: .56 }); g.s('hot', '#590,376 632,346 640,356 602,388', { cut: 'v2', lead: 2, t: .5, glow: .2 });
        g.gem('gem', 682, 347, 8);
        g.s('gold', '502,300! 520,282 548,284 574,312! 566,336 540,352! 520,336', { cut: 'r6@528,330', t: .52 });
      } },
      { id: 'body', pv: [452, 440], par: 'root', draw(g) {
        g.s('skin2', '430,236! 480,236! 486,282 520,298! 452,318 384,298! 424,280', { cut: 'v3', t: .5 }); g.ink('444,252 450,292', 3); g.ink('474,252 466,292', 3);
        g.s('robe', '368,300! 408,284 452,308 498,284 540,302! 548,348 526,400 514,444! 390,444! 378,396 358,344', { cut: 'x46', t: .52 });
        g.ink('398,434 392,400 376,366', 4); g.ink('508,434 514,402 530,368', 4); g.ink('420,440 424,414', 3.4); g.ink('486,440 482,414', 3.4);
        /* 光芒領與腰帶 */
        g.s('gold', '#362,302 408,278 452,304 498,278 546,304 534,324 498,304 452,328 408,304 374,324', { cut: 'v10', t: .56, lead: 3.4 });
        g.s('gold', '#388,432 516,432 520,454 384,454', { cut: 'v9', t: .54 }); g.s('wine', '#428,424 476,424 470,464 452,478 434,464', { cut: 'r6@452,444', t: .52 }); g.gem('gem', 452, 446, 14);
      } },
      { id: 'core', pv: [456, 372], par: 'body', draw(g) {
        const X = 456, Y = 372;
        for (let i = 0; i < 18; i++) { const a = i * 20 + 10, c = Math.cos(a * RD), s = Math.sin(a * RD), k = i % 2 ? 1 : .8; g.s(i % 2 ? 'gold' : 'gem', [[X + c * 40 - s * 7, Y + s * 24 + c * 7, 1], [X + c * 80 * k, Y + s * 58 * k, 1], [X + c * 40 + s * 7, Y + s * 24 - c * 7, 1]], { lead: 2.2, glow: .35, t: .56 }); }
        g.at(0, 4, {}, g => {
          g.s('gold', '392,370! 418,341 456,329 498,343 522,366! 496,395 456,407 416,397', { cut: 'r14@456,368', t: .56, lead: 3.8 });
          const e = g.s('hot', '401,370! 424,349 457,338 492,350 513,366! 490,387 456,397 422,389', { cut: 'r11@456,368', t: .5, lead: 2.6, glow: .35 });
          g.on(e, g => { for (const p of ['404,368 418,366 430,360', '410,380 424,376 432,378', '510,364 498,362 490,366', '502,378 492,376 486,380']) g.ink(p, 2, { c: 'wine', a: .8, taper: 'end' }); g.circle('iris', 464, 367, 29, { n: 16, cut: 'r12@464,367', glow: 1, t: .56, lead: 3 }); g.circle('eye', 464, 367, 19, { n: 14, cut: 'r8@464,367', glow: 1, t: .66, lead: 1.6 }); g.s('dark', '464,339! 474,367 464,395! 454,367', { lead: 0, t: .2 }); g.circle('hot', 454, 355, 5.4, { lead: 0, glow: 1, t: .95, n: 8 }); });
          g.ink('396,370 420,343 457,331 496,344 520,366', 5.4); g.ink('404,374 424,395 456,405 492,395 514,370', 3.4);
        });
      } },
      { id: 'hair', pv: [440, 176], par: 'head', tf: HEAD, draw(g) {
        g.s('hair2', '452,126 414,126 388,146 360,140 338,112! 338,152 366,172 406,162 440,152', { cut: 'a10:4', t: .5, lead: 3.6 }); g.ink('440,136 404,146 366,156', 3);
        g.s('hair', '440,140 404,158 392,196 366,214 326,202! 350,234 394,226 416,196 432,170', { cut: 'a130:4', t: .54, lead: 3.6 }); g.ink('428,156 404,196 366,222', 3);
        g.s('hair2', '424,176 412,214 408,248 382,268 346,266! 374,290 416,274 430,238 436,204', { cut: 'a110:4', t: .5, lead: 3.6 }); g.ink('428,196 418,246 386,278', 3);
      } },
      { id: 'head', pv: [452, 246], par: 'body', tf: HEAD, draw(g) {
        /* 飄帶 */
        g.s('w2', '420,188! 396,184 372,198 350,188 324,202! 340,208 334,222! 370,216 398,206 420,208!', { cut: 'v5', t: .54, lead: 3 }); g.s('gold', '#324,202 340,208 334,222 322,224 314,208', { lead: 2 });
        /* 臉：暗面、亮面、鼻 */
        g.s('skin2', '422,196 426,166 448,148 480,148 500,168 506,192! 515,215! 505,220 506,230 500,241 484,255! 464,253 440,238 427,216', { cut: '0', t: .56, lead: 3.8 });
        g.s('skin', '452,206! 507,192! 516,215! 505,220 506,230 500,241 485,254! 478,240 462,228', { cut: '0', t: .62, lead: 1.2, vol: .4 });
        g.ink('498,200 502,210 499,217', 2.2, { a: .55 }); g.ink('506,220 498,221 494,217', 2.8);
        g.s('wine', '486,233! 494,229 498,230 502,229 507,232! 498,239', { lead: 1.4, t: .56 }); g.ink('483,233 497,234 508,232', 1.8); g.ink('492,245 486,247', 2.4); g.ink('430,218 446,238 466,250', 3, { a: .6 });
        /* 髮流 */
        g.s(['hair', 'hair2', 'hair'], '416,206! 404,166 424,134 464,120 500,136 512,170! 496,154 470,156 446,170 432,198', { cut: 'r8@496,132', t: .58, lead: 3.8 });
        g.s('gold', '#452,134 458,116 470,126 482,104 492,128 506,122 511,150 490,139 468,136 452,144', { cut: 'v5', lead: 2.8, t: .58 }); g.gem('wine', 482, 129, 7, { glow: .5 });
        /* 蒙眼布與金淚 */
        g.s('gold', '412,184! 440,182 478,176 511,170! 516,204! 480,213 442,217 414,213!', { cut: 'v7', t: .54, lead: 3.4 });
        g.s('w2', '414,190! 440,188 478,182 512,176! 515,198! 480,207 442,211 415,207!', { cut: 'v4', t: .58, lead: 1.8 });
        g.ink('446,196 456,202 468,198', 2.4, { a: .75 }); g.ink('488,193 498,196 508,190', 2.4, { a: .75 });
        g.s('gold', '#477,176 482,190 495,193 483,198 480,212 475,199 462,196 474,191', { lead: 1.6, glow: .5, t: .6 });
        for (const [x, y, L, w] of [[463, 210, 40, 4.6], [499, 204, 26, 4], [446, 214, 24, 3.6]]) g.s('gem', [[x - .8, y, 1], [x + .8, y, 1], [x + w * .5, y + L * .7, 0], [x + w * .8, y + L * .9, 0], [x, y + L, 0], [x - w * .8, y + L * .9, 0], [x - w * .5, y + L * .7, 0]], { lead: 1.3, glow: .95, t: .62 });
      } },
      { id: 'armF', pv: [386, 316], par: 'body', draw(g) {
        /* 光之劍：劍身燃著白金色的火 */
        g.at(284, 506, { r: 24 }, g => {
          g.s('fire', '-14,24! -46,34! -32,66 -20,84 -52,92! -34,124 -18,146 -46,154! -30,184 -14,204 -38,214! -22,246 0,318! 20,240 40,206! 18,196 16,180 48,142! 24,136 20,112 50,76! 26,72 20,56 44,28! 14,24!', { cut: 'h11', t: .56, glow: .9, lead: 3, vol: .3 });
          g.s('fire2', '-14,24! -34,46! -26,74 -20,96 -36,106! -26,132 -17,160 -32,170! -22,196 -12,216 0,306! 14,218 28,190! 17,176 18,158 34,130! 20,122 19,96 34,68! 22,58 14,24!', { cut: 'h9', t: .58, glow: .9, lead: 0, vol: .3 });
          g.s('hot', '#-19,26 19,26 17,190 0,296 -17,190', { cut: 'h8', t: .62, glow: .85, lead: 4 }); g.s('fire2', '#-6,30 6,30 5,196 0,250 -5,196', { cut: 'h5', lead: 1.8, glow: 1, t: .6 });
          g.s('gold', '-9,12! -40,2 -68,-16! -60,12 -34,28 0,34! 34,28 60,12 68,-16! 40,2 9,12!', { cut: 'v8', t: .56 }); g.gem('wine', 0, 21, 11, { glow: .5 });
          g.s('wine', '#-7,-40 7,-40 8,12 -8,12', { cut: 'h5', lead: 2.6 }); g.gem('gem', 0, -48, 12);
        });
        g.s('skin', '362,300 406,304 404,344 374,400 336,398 340,350', { cut: 'a110:3', t: .56 });
        g.s('skin', '338,388 374,398 346,444 312,494 288,480 306,434', { cut: '0', t: .56 });
        g.s('gold', '332,388! 378,402! 354,440 326,480! 292,460! 310,424', { cut: 'a120:5', t: .56 }); g.s('hot', '#334,408 350,414 328,452 312,444', { cut: '0', lead: 2, glow: .25, t: .5 });
        g.s('gold', '#344,346 402,356 392,378 338,368', { cut: 'v4', t: .56 });
        g.s('skin', '282,474 306,480 314,502 304,526 280,530 262,514 264,488', { cut: 'a114:4', t: .62, lead: 3.4 }); g.s('skin', '296,488 312,492 310,512 292,510', { lead: 2.2, t: .66 });
        /* 日芒肩甲 */
        for (const [a, L] of [[172, 44], [196, 52], [220, 56], [244, 54], [268, 44]]) { const c = Math.cos(a * RD), s = Math.sin(a * RD), X = 392 + c * 24, Y = 318 + s * 24; g.s('hot', [[X - s * 10, Y + c * 10, 1], [X + c * L, Y + s * L, 1], [X + s * 10, Y - c * 10, 1]], { lead: 2.8, t: .56, glow: .25 }); }
        g.s('gold', '352,332! 354,300 376,280 404,280 426,300! 416,324 398,344 372,346', { cut: 'r7@396,330', t: .58 }); g.gem('wine', 390, 312, 12, { glow: .5 });
      } },
    ],
    idle: {
      root: { dy: 9, sp: 1.3 }, body: { r: 1.2, sp: .9 }, head: { r: 2, sp: .9, ph: .6 }, hair: { r: 4, sp: 1.1, ph: 1.2 }, halo: { r: 7, sp: .5 }, core: { sx: .02, sy: .05, sp: 1.7 },
      wingF: { r: 7, sp: 1.6 }, wingB: { r: -7, sp: 1.6 }, wingF2: { r: 5, sp: 1.6, ph: -.7 }, wingB2: { r: -5, sp: 1.6, ph: -.7 }, veilF: { r: 2.4, sp: 1.6, ph: -1.2 }, veilB: { r: -2.4, sp: 1.6, ph: -1.2 }, cape: { r: 3, sp: 1.1, ph: .9 }, armF: { r: 3, sp: 1.3, ph: .5 }, armB: { r: 3, sp: 1.3, ph: 1.4 }
    },
    acts: {
      /* 收翼後拍、光劍自下而上斬出 */
      attack: { hit: .43, dur: .82, keys: [[0, {}], [.31, { root: [-42, -26, -8, .97, 1.04], armF: [44], armB: [-18], body: [-6], head: [7], cape: [-10], wingF: [26], wingB: [-26], wingF2: [15], wingB2: [-15], veilF: [6], veilB: [-6], halo: [-20] }], [.43, { root: [96, 8, 12, 1.06, .97], armF: [-108, 14, -4], armB: [26], body: [9], head: [-7], cape: [22], hair: [14], wingF: [-28], wingB: [26], wingF2: [-14], wingB2: [14], veilF: [10], veilB: [4], halo: [30], core: [0, 0, 0, 1.18, 1.18] }], [.62, { root: [88, 4, 10, 1.03, .98], armF: [-118, 12, -4], armB: [20], body: [8], head: [-5], cape: [14], hair: [8], wingF: [-20], wingB: [18], halo: [36], core: [0, 0, 0, 1.1, 1.1] }], [1, {}]] },
      /* 闔眼蓄光、睜眼審判 */
      cast: { hit: .52, dur: 1.1, keys: [[0, {}], [.36, { root: [-6, -30, -3, .97, 1.04], core: [0, 0, 0, .96, .16], armF: [18], armB: [26], head: [10], wingF: [-20], wingB: [20], wingF2: [-14], wingB2: [14], veilF: [-4], veilB: [4], halo: [-40] }], [.52, { root: [12, -16, 3, 1.05, 1.02], core: [0, 0, 0, 1.5, 1.62], armF: [30], armB: [-34], head: [-14], hair: [-12], wingF: [24], wingB: [-24], wingF2: [18], wingB2: [-18], veilF: [8], veilB: [-8], halo: [70, 0, -8, 1.16, 1.16], cape: [6, 0, 0, 1.1, 1] }], [.78, { root: [10, -18, 2, 1.04, 1.02], core: [0, 0, 0, 1.38, 1.46], armF: [26], armB: [-28], head: [-12], wingF: [20], wingB: [-20], wingF2: [15], wingB2: [-15], veilF: [6], veilB: [-6], halo: [90, 0, -6, 1.12, 1.12] }], [1, { halo: [0] }]] },
      buff: { hit: .45, dur: 1, keys: [[0, {}], [.45, { root: [0, -34, 0, 1.05, 1.05], armF: [38], armB: [-46], head: [-12], wingF: [24], wingB: [-24], wingF2: [18], wingB2: [-18], veilF: [6], veilB: [-6], halo: [40, 0, -8, 1.18, 1.18] }], [.74, { root: [0, -28, 0, 1.04, 1.04], armF: [34], armB: [-42], head: [-11], wingF: [18], wingB: [-18], wingF2: [14], wingB2: [-14], halo: [54, 0, -6, 1.12, 1.12] }], [1, {}]] },
      hurt: { hit: .1, dur: .5, keys: [[0, {}], [.18, { root: [-46, -8, -13, .96, 1.03], head: [16], armF: [26], armB: [22], wingF: [-18], wingB: [18], wingF2: [-12], wingB2: [12], halo: [-26], core: [0, 0, 0, 1, .4], cape: [16] }], [1, {}]] }
    }
  }));
})(globalThis.G);
