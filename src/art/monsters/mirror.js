/* 鏡魔 — 照過這面鏡子的人都少了一點什麼。鏡裡的那位倒是越來越完整 */
(function (G) {
  'use strict';
  const geo = G.art.geo, T = { s: .8, r: 4, ox: 330, oy: 700, dx: -46, dy: -108 }, CX = 316, CY = 356;
  const P = (rx, ry, a) => [CX + Math.cos(a) * rx, CY + Math.sin(a) * ry, 1];
  /* 凹多邊形切割：破布用 */
  const cleave = (q, px, py, nx, ny) => {
    const L0 = [], X = [], n = q.length, D = q.map(p => { const d = (p[0] - px) * nx + (p[1] - py) * ny; return Math.abs(d) < 1e-4 ? 1e-4 : d; });
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = q[i], b = q[j]; L0.push({ p: a }); if (D[i] * D[j] < 0) { const t = D[i] / (D[i] - D[j]), p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; X.push(L0.length); L0.push({ p, to: Math.sign(D[j]), u: p[1] * nx - p[0] * ny }); } }
    if (X.length < 2) return [q];
    X.sort((a, b) => L0[a].u - L0[b].u); for (let i = 0; i + 1 < X.length; i += 2) { L0[X[i]].mate = X[i + 1]; L0[X[i + 1]].mate = X[i]; }
    const out = []; for (const s of X) { if (L0[s].seen) continue; const L = []; let c = s, k, guard = 0; do { L0[c].seen = 1; L.push(L0[c].p); for (k = (c + 1) % L0.length; !L0[k].to; k = (k + 1) % L0.length) L.push(L0[k].p); L.push(L0[k].p); c = L0[k].mate; } while (c !== s && guard++ < 80); out.push(L); }
    return out;
  };
  const glass = (g, col, path, size, o) => {
    o = Object.assign({ vol: .5, t: .52 }, o, { cut: '0' }); const op = g.s(col, path, o), b = op.bb, cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2, hw = (b[2] - b[0]) / 2, hh = (b[3] - b[1]) / 2, R = g.R, cs = [].concat(col).map(c => g.col(c)), list = [op.poly];
    for (let i = 0, k = 0; i < list.length && k < 500;) { const q = list[i], e = geo.bbox(q), w = e[2] - e[0], h = e[3] - e[1]; if (Math.max(w, h) < size * 1.3 || geo.area(q) < size * size * .5) { i++; continue; } k++; const c = geo.centroid(q), a = (w > h ? 0 : Math.PI / 2) + R.range(-.5, .5), r = cleave(q, c[0] + R.range(-.14, .14) * w, c[1] + R.range(-.14, .14) * h, Math.cos(a), Math.sin(a)); if (r.length < 2) { i++; continue; } list.splice(i, 1, ...r); }
    op.cells = list.map(q => { const c = geo.centroid(q), nx = (c[0] - cx) / hw, ny = (c[1] - cy) / hh; return { q, c, t: G.clamp(o.t + (-nx * .22 - ny * .3) * o.vol + R.range(-.12, .12), .06, .97), hex: R.pick(cs), hj: R.range(-.05, .05), nx: G.clamp(nx * .8 + R.range(-.5, .5), -1, 1), ny: G.clamp(ny * .8 + R.range(-.5, .5), -1, 1) }; }); return op;
  };
  const sides = (c, w) => {
    const q = geo.flatten(c, false, 6), n = q.length, L = [], R = [];
    for (let i = 0; i < n; i++) { const a = q[Math.max(0, i - 1)], b = q[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, t = i / (n - 1) * (w.length - 1), k = Math.min(w.length - 2, Math.floor(t)), h = G.lerp(w[k], w[k + 1], t - k) / 2; L.push([q[i][0] - dy / l * h, q[i][1] + dx / l * h, 1]); R.push([q[i][0] + dy / l * h, q[i][1] - dx / l * h, 1]); }
    return [L, R];
  };
  const chain = (g, col, c, w, n, o) => { const [L, R] = sides(c, w), m = L.length - 1; for (let k = 0; k < n; k++) { const a = Math.round(m * k / n), b = Math.round(m * (k + 1) / n), oo = Object.assign({ lead: 3.4, t: .54 }, o); oo.t += k % 2 ? -.05 : .04; g.s(typeof col === 'function' ? col(k) : col, L.slice(a, b + 1).concat(R.slice(a, b + 1).reverse()), oo); } };
  /* 橢圓環逐段砌，光從左上來 */
  const ring = (g, col, r0, r1, n, o) => { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, b = (i + 1) / n * Math.PI * 2, m = (a + b) / 2; g.s(typeof col === 'function' ? col(i) : col, [P(r1[0], r1[1], a), P(r1[0], r1[1], m), P(r1[0], r1[1], b), P(r0[0], r0[1], b), P(r0[0], r0[1], m), P(r0[0], r0[1], a)], Object.assign({ lead: 3 }, o, { t: (o && o.t || .52) + Math.cos(m + 2.36) * .16 + (i % 2 ? .03 : -.03) })); } };
  /* 影爪：掌＋彎曲長指＋銀甲 */
  const claws = (g, x, y, r, s, t, fan, c) => g.at(x, y, { r, s }, g => {
    c = c || 'shade3';
    const finger = (a, b, ang, l, w) => g.at(a, b, { r: ang }, g => { chain(g, c, `-4,0 ${l * .5},${-l * .13} ${l},0`, [w, w * .92, w * .66], 2, { t, lead: 3 }); g.at(l - 2, 0, { r: 22 }, g => g.s('silver', '-2,-6! 18,-9 38,0 48,15! 26,8 0,7!', { cut: 'v2', lead: 2.8, t: t + .1 })); });
    finger(30, -20, -34 * fan, 46, 15); finger(40, -7, -11 * fan, 54, 16); finger(40, 8, 12 * fan, 50, 15); finger(28, 20, 36 * fan, 42, 14);
    g.at(4, -18, { r: -74 * fan }, g => { chain(g, c, '-4,0 14,-4 30,0', [15, 14, 10], 2, { t, lead: 3 }); g.at(28, 0, { r: 26 }, g => g.s('silver', '-2,-5! 14,-7 28,0 36,12! 20,7 0,6!', { lead: 2.6, t: t + .08 })); });
    g.s(c, '-18,-15! 4,-22 34,-27 50,-10 47,12 34,26 6,20 -18,14!', { cut: 'v3+h2', t: t + .02, lead: 3.6 }); g.ink('36,-18 22,-9 6,-7', 2.6, { taper: 'end' }); g.ink('44,-4 26,0 6,0', 2.6, { taper: 'end' }); g.ink('38,12 24,9 6,7', 2.6, { taper: 'end' });
  });
  /* 液態鏡面：斷續的漣漪弧，與包住手臂根部的唇緣 */
  const arc = (x, y, r, a, b, k) => [...Array(13)].map((_, i) => { const t = (a + (b - a) * i / 12) * Math.PI / 180; return `${(x + Math.cos(t) * r).toFixed(1)},${(y + Math.sin(t) * r * (k || .8)).toFixed(1)}`; }).join(' ');
  const waves = (g, x, y, L) => { for (const [r, a, b, w] of L) { const p = arc(x, y, r, a, b); g.ink(p, w + 3, { taper: 'both', a: .7 }); g.ink(p, w, { c: 'silver', glow: .35, taper: 'both' }); } };
  const lip = (g, x, y, r, a, b, ex, ey) => { const o = [...Array(13)].map((_, i) => { const t = (a + (b - a) * i / 12) * Math.PI / 180; return [x + Math.cos(t) * r, y + Math.sin(t) * r * .84, i === 0 || i === 12 ? 1 : 0]; }), n = [...Array(9)].map((_, i) => { const t = (b + (a - b) * i / 8) * Math.PI / 180; return [x + ex + Math.cos(t) * r * .52, y + ey + Math.sin(t) * r * .44, 0]; }); g.s(['glassA', 'silver', 'glassB'], o.concat(n), { cut: `r9@${x + ex},${y + ey}`, lead: 3.6, t: .56 }); };
  const icicle = (g, x, y, w, h, t) => g.s('ice', `#${x - w / 2},${y} ${x + w / 2},${y - 1} ${x + w * .1},${y + h}`, { cut: 'h' + Math.max(1, Math.round(h / 26)), lead: 2.6, t: t || .6, glow: .12 });
  const bez = (a, c, b, t) => [a[0] * (1 - t) * (1 - t) + 2 * c[0] * t * (1 - t) + b[0] * t * t, a[1] * (1 - t) * (1 - t) + 2 * c[1] * t * (1 - t) + b[1] * t * t];
  const A = [238, 288], B = [436, 276], UC = [334, 372], LC = [332, 486];
  /* 沿弧線排牙：d=1 朝下、-1 朝上 */
  const teeth = (g, C, n, d, l0, l1, o) => { for (let i = 0; i < n; i++) { const a = bez(A, C, B, i / n * .94 + .03), b = bez(A, C, B, (i + 1) / n * .94 + .03), m = (i + .5) / n, l = l0 + l1 * Math.sin(Math.PI * m); g.s('tooth', [[a[0], a[1], 1], [b[0], b[1], 1], [(a[0] + b[0]) / 2 + (m - .5) * -8, (a[1] + b[1]) / 2 + d * l, 1]], Object.assign({ lead: 2.2, t: .6, glow: .22 }, o)); } };

  G.figure('mirror', {
    w: 640, h: 676, gy: 650, top: 26, rig: 'float', crop: [202, 146, 198, 198],
    pal: { gold: '#f0b83a', gold2: '#c98a24', gold3: '#8a5a1c', bronze: '#5e3a20', silver: '#dcd6f6', glassA: '#a49ae0', glassB: '#7a6fc4', glassC: '#5448a0', shade: '#1a1034', shade2: '#2a1a52', shade3: '#4c3490', shade4: '#7a58c8', maw: '#6a1048', tooth: '#fff0fb', eye: '#ff64cc', gem: '#c85cff', cloth: '#8c2850', cloth2: '#5c1a3e', ice: '#a8e4ff', snow: '#f4fbff', white: '#f2eeff', dark: '#0d081c' },
    idle: { root: { dy: 8, sp: 1.2 }, body: { r: 1, sp: .9 }, shadow: { r: 1.6, sp: 1.5, ph: .5 }, head: { r: 3.4, sp: 1.1, ph: 1.2, dx: 3 }, jaw: { dy: 3.5, sp: 2.6, ph: .6 }, armF: { r: 2.4, sp: 1.3, ph: .4 }, foreF: { r: 4.5, sp: 1.3, ph: 1.4 }, armB: { r: 1.2, sp: 1.7 }, cape: { r: 2.6, sp: 1.1, ph: .8 }, shards: { dy: 7, sp: 1.6, ph: 2, r: 2.5 }, ripple: { sx: .08, sy: .08, sp: 2.4 } },
    acts: {
      /* 影爪破鏡而出 */
      attack: { hit: .46, dur: .84, keys: [[0, {}], [.3, { root: [-28, -4, -5], armF: [24, -14, 4], foreF: [-52], armB: [6], head: [-7, -8, 0], jaw: [0, 0, 4], cape: [-10], shards: [-4, -10, 0] }], [.46, { root: [58, -6, 7], armF: [-20, 34, -8, 1.1, 1.1], foreF: [70], armB: [-5], head: [3, 5, 4, 1.06, 1.06], shadow: [2, 4, 0, 1.03, 1.03], jaw: [0, 0, 20], cape: [18], ripple: [0, 0, 0, 1.7, 1.7], shards: [6, 30, -10, 1.1, 1.1] }], [.62, { root: [52, -4, 6], armF: [-17, 28, -6, 1.07, 1.07], foreF: [64], armB: [-4], head: [3, 4, 3, 1.05, 1.05], shadow: [2, 3, 0, 1.02, 1.02], jaw: [0, 0, 12], cape: [12], ripple: [0, 0, 0, 1.4, 1.4], shards: [5, 24, -6, 1.06, 1.06] }], [1, {}]] },
      cast: { hit: .5, dur: 1.05, keys: [[0, {}], [.36, { root: [-10, -14, -4, .98, 1.02], armF: [20, -10, 0], foreF: [-30], head: [-6, -4, 6, .92, .92], jaw: [0, 0, -4], shards: [-8, 0, 10, .84, .84], ripple: [0, 0, 0, .5, .5] }], [.5, { root: [18, -16, 4, 1.04, 1.04], armF: [-34, 8, -6, 1.05, 1.05], foreF: [16], head: [2, 2, 4, 1.08, 1.08], shadow: [0, 0, 0, 1.04, 1.03], jaw: [0, 0, 26], cape: [14], shards: [12, 0, -20, 1.3, 1.3], ripple: [0, 0, 0, 2.2, 2.2] }], [.76, { root: [14, -12, 3, 1.03, 1.03], armF: [-30, 6, -4, 1.04, 1.04], foreF: [12], head: [2, 2, 4, 1.07, 1.07], shadow: [0, 0, 0, 1.03, 1.02], jaw: [0, 0, 22], cape: [9], shards: [18, 0, -16, 1.24, 1.24], ripple: [0, 0, 0, 1.9, 1.9] }], [1, {}]] },
      /* 鏡面旋轉：縮爪入鏡，轉一圈再探出來 */
      buff: { hit: .66, dur: 1.15, keys: [[0, {}], [.2, { root: [0, -14, 0, .08, 1.02], armF: [6, -40, -20, .5, .5], foreF: [-40], armB: [0, 30, 10, .6, .6], head: [0, 0, 0, .9, .9] }], [.36, { root: [0, -22, 0, -1, 1.03], armF: [6, -20, -10, .02, .02], foreF: [-60], armB: [0, 20, 10, .02, .02], head: [0, 0, 0, .9, .9], jaw: [0, 0, -4] }], [.52, { root: [0, -18, 0, .08, 1.02], armF: [6, -40, -20, .4, .4], foreF: [-40], armB: [0, 30, 10, .6, .6], head: [0, 0, 0, 1.05, 1.05], jaw: [0, 0, 14] }], [.68, { root: [0, -10, 0, 1.06, 1.02], armF: [-16, 10, -4, 1.06, 1.06], foreF: [14], head: [0, 0, 0, 1.07, 1.07], jaw: [0, 0, 20], ripple: [0, 0, 0, 1.8, 1.8], shards: [0, 0, -8, 1.2, 1.2] }], [1, {}]] },
      /* 縮回鏡中，只露出笑臉 */
      block: { hit: .3, dur: .7, keys: [[0, {}], [.3, { root: [-14, 4, -5, 1.02, .99], armF: [10, -20, -10, .02, .02], foreF: [-50], armB: [0, 20, 10, .02, .02], head: [-4, -6, 8, .94, .94], jaw: [0, 0, 8], ripple: [0, 0, 0, 2, 2], shards: [0, 0, 6, .86, .86] }], [.7, { root: [-14, 4, -5, 1.02, .99], armF: [10, -20, -10, .02, .02], foreF: [-50], armB: [0, 20, 10, .02, .02], head: [-4, -6, 8, .94, .94], jaw: [0, 0, 8], ripple: [0, 0, 0, 1.7, 1.7], shards: [0, 0, 6, .86, .86] }], [1, {}]] },
      hurt: { hit: .1, dur: .56, keys: [[0, {}], [.18, { root: [-40, -4, -10], armF: [20], foreF: [-24], head: [14, -14, 6, .94, .94], shadow: [-4, -8, 0], jaw: [0, 0, 16], cape: [-18], shards: [-6, 34, -14, 1.25, 1.25] }], [.5, { root: [-22, -2, 4], head: [6, -6, 2], cape: [8], shards: [-3, 14, -6, 1.1, 1.1] }], [1, {}]] },
    },
    parts: [
      { id: 'cape', pv: [270, 84], par: 'body', tf: T, draw(g) {
        glass(g, ['cloth', 'cloth', 'cloth2'], '340,40! 240,48 150,96 84,190 48,310 24,420 10,520 22,590! 48,548 70,628! 96,566 126,652! 152,580 190,660! 210,600 260,640! 300,400 360,200', 54, { t: .52, lead: 4.4 });
        g.ink('170,110 110,240 78,400 66,540', 5); g.ink('200,120 150,260 122,420 120,590', 5); g.ink('130,140 74,260 46,400 34,520', 4); g.ink('210,300 178,440 176,600', 4.4);
      } },
      { id: 'back', pv: [316, 356], par: 'body', tf: T, draw(g) {
        g.at(-18, 5, {}, g => { ring(g, i => i % 2 ? 'gold3' : 'bronze', [176, 246], [206, 280], 30, { t: .5 }); });
      } },
      { id: 'core', pv: [316, 356], par: 'body', tf: T, draw(g) {
        g.circle('glassB', CX, CY, 164, { rx: 1, ry: 234 / 164, n: 44, cut: 'r15@392,236+x58', lead: 0, t: .52, hexFn: (x, y, R) => R.pick(x + y < 430 ? ['#c4bcf2', '#a79de4', '#8e84d2'] : x + y > 640 ? ['#9a90dc', '#7a6fc4', '#b4acea'] : ['#5a4eaa', '#4a3f94', '#6a5fba']) });
      } },
      { id: 'shadow', pv: [320, 560], par: 'body', tf: T, draw(g) {
        glass(g, ['shade2', 'shade2', 'shade3'], '226,590! 180,544 162,492 188,446 240,414 284,396 290,340! 372,340! 380,392 428,404 462,440 474,490 456,542 408,590!', 50, { t: .46, lead: 4 });
        g.ink('214,452 236,500 238,560', 5); g.ink('438,446 420,500 414,560', 5); g.s('shade4', '176,500 198,454 240,424 270,412! 236,440 208,474 190,522!', { cut: 'x26', lead: 2.8, t: .56 });
      } },
      { id: 'head', pv: [330, 390], par: 'body', tf: T, draw(g) {
        /* 向上飄散的影焰 */
        glass(g, ['shade2', 'shade3', 'shade2'], '220,322 206,262 216,210! 210,176 230,140! 244,162 258,158! 258,120 284,102! 292,130 306,138! 320,108 346,98! 348,126 362,142! 374,130 392,134! 392,154 406,172! 420,168 436,178! 440,204 450,252 444,320 406,390 330,414 256,384', 44, { t: .46, lead: 4 });
        g.s('shade4', '214,300! 210,244 232,188 272,154! 250,200 238,250 236,300!', { cut: 'x28', lead: 3, t: .6 }); g.ink('300,140 292,170 300,196', 4); g.ink('352,128 348,160 356,186', 4); g.ink('404,150 392,178 394,200', 4);
        /* 扭曲的眼：一大一小 */
        g.s('dark', '244,250! 262,218 300,214 326,256! 300,276 262,272!', { lead: 0 }); g.s('dark', '352,252! 372,222 410,216 426,238! 404,262 372,268!', { lead: 0 });
        g.eye(286, 247, 27, 14, 'eye', { r: 16, px: .24 }); g.eye(390, 243, 21, 9.5, 'eye', { r: -20, px: -.1 });
        g.ink('236,238 262,208 304,212 330,250', 6, { taper: 'both' }); g.ink('346,248 372,214 412,206 432,226', 6, { taper: 'both' }); g.ink('262,284 288,290 312,282', 3, { a: .7 });
        g.ink('330,262 326,286 332,296', 3.4); g.ink('346,262 350,284 344,295', 3.4);
        /* 口腔 */
        g.s('maw', [[A[0], A[1], 1], ...[.2, .4, .6, .8].map(t => [...bez(A, UC, B, t), 0]), [B[0], B[1], 1], [428, 344, 0], [396, 392, 0], [334, 410, 0], [272, 392, 0], [244, 344, 0]], { cut: 'v7', lead: 3, t: .5, glow: .12 });
        teeth(g, UC, 10, 1, 14, 19); g.ink([A, ...[.15, .3, .45, .6, .75, .9].map(t => bez(A, UC, B, t)), B].map(p => p.join(',')).join(' '), 7, { taper: 'both' });
        g.ink('240,290 226,280 222,264', 4.4, { taper: 'end' }); g.ink('434,278 446,266 446,250', 4.4, { taper: 'end' });
      } },
      { id: 'jaw', pv: [334, 380], par: 'head', tf: T, draw(g) {
        teeth(g, LC, 9, -1, 9, 14, { t: .52 });
        const o = [.03, .15, .3, .45, .6, .75, .9, .97].map(t => [...bez(A, LC, B, t), 0]), q = [.97, .8, .65, .5, .35, .2, .03].map(t => [...bez([232, 292], [330, 534], [442, 280], t), 0]); o[0][2] = o[o.length - 1][2] = 1; q[0][2] = q[q.length - 1][2] = 1;
        g.s(['shade3', 'shade2'], o.concat(q), { cut: 'v9', lead: 3.6, t: .54 });
      } },
      { id: 'glare', pv: [316, 356], par: 'body', tf: T, draw(g) {
        /* 鏡面反光與裂紋：蓋在黑影上，讓牠看起來被關在裡面 */
        const lens = g.s('white', [...Array(40)].map((_, i) => P(163, 233, i / 40 * Math.PI * 2)), { lead: 0, a: .02 });
        g.on(lens, g => { g.s('white', '#128,330 300,98 336,98 128,392', { lead: 0, a: .3, t: .6 }); g.s('white', '#128,424 356,98 368,98 128,446', { lead: 0, a: .24, t: .6 }); g.s('white', '#330,600 500,360 500,420 372,600', { lead: 0, a: .2, t: .6 }); });
        const K = [396, 208];
        for (const q of ['396,208 380,176 388,146 372,122', '396,208 432,190 446,196 470,176', '396,208 440,226 454,252 480,262', '396,208 424,260 422,300 446,342 440,384', '396,208 366,196 340,206 306,176 280,178']) { g.ink('#' + q, 5, { taper: 'end' }); g.ink('#' + q, 2, { c: 'white', glow: .7, taper: 'end' }); }
        g.ink('#380,176 412,170 432,190 440,226 424,250 388,236 366,196 380,176', 3.4, { taper: 'none' }); g.ink('#380,176 412,170 432,190 440,226 424,250 388,236 366,196 380,176', 1.4, { c: 'white', glow: .6, taper: 'none' });
        g.s('dark', `#${K[0] - 14},${K[1] - 12} ${K[0] + 4},${K[1] - 20} ${K[0] + 18},${K[1] - 4} ${K[0] + 10},${K[1] + 14} ${K[0] - 10},${K[1] + 10}`, { lead: 3, t: .5 });
      } },
      { id: 'ripple', pv: [332, 470], par: 'body', tf: T, draw(g) {
        waves(g, 332, 470, [[62, 150, 290, 4.6], [66, 320, 420, 4], [84, 100, 176, 3.8], [86, 200, 262, 3.4], [82, 300, 356, 3.4]]);
      } },
      { id: 'body', pv: [316, 640], par: 'root', tf: T, draw(g) {
        /* 底座與獸足 */
        g.s('gold2', '262,632! 370,632! 362,666 386,696! 246,696! 270,666', { cut: 'v5', t: .52 }); g.s('gold', '#228,690 404,690 412,712 220,712', { cut: 'v7', t: .56, lead: 3.6 });
        for (const [x, d] of [[236, -1], [396, 1]]) g.at(x, 712, { sx: d }, g => { g.s('gold2', '-26,-6! -10,-24 18,-20 34,0 36,20! -26,20!', { cut: 'v3', t: .54, lead: 3.6 }); for (const k of [-10, 8, 26]) { g.s('gold', `${k - 11},22! ${k - 11},8 ${k},0 ${k + 11},8 ${k + 11},22!`, { lead: 3, t: .6 }); g.s('silver', `#${k - 4},18 ${k + 8},17 ${k + 6},32`, { lead: 2, t: .66 }); } });
        /* 外緣葉飾 */
        for (let i = 0; i < 26; i++) { const a = -Math.PI / 2 + (i + .5) / 26 * Math.PI * 2; if (Math.abs(i - 12.5) < 1.2 || i < 1 || i > 24) continue; const p = P(196, 268, a), n = Math.atan2(Math.sin(a) / 268, Math.cos(a) / 196) * 180 / Math.PI, d = i < 13 ? 1 : -1, big = i % 2; g.at(p[0], p[1], { r: n, sy: d, sx: 1 }, g => { g.s(big ? 'gold' : 'gold2', big ? '-4,-17! 18,-21 38,-7 41,14! 27,3 14,5 10,18! -4,17!' : '-4,-12! 14,-10 25,2! 12,12 -4,12!', { cut: big ? 'v2' : '0', lead: 3.4, t: .52 - Math.cos(a + .8) * .12 }); if (big) g.ink('2,0 18,-8 33,2', 2.4, { taper: 'end' }); }); }
        ring(g, i => i % 4 === 0 ? 'gold2' : 'gold', [170, 240], [204, 276], 36, { t: .54, lead: 3.4 }); ring(g, i => i % 2 ? 'gold3' : 'bronze', [158, 227], [171, 241], 44, { t: .5, lead: 2.6 });
        for (const k of [1, 3, 5, 6, 7, 9, 10, 11, 13, 15]) { const p = P(187, 258, -Math.PI / 2 + k / 16 * Math.PI * 2); g.circle('gem', p[0], p[1], 8.5, { n: 8, cut: `r4@${p[0]},${p[1]}`, glow: .35, lead: 3 }); }
        /* 底部貝飾 */
        g.s('gold', '262,622! 256,592 284,580 316,592 348,580 376,592 370,622! 344,650 316,664 288,650', { cut: 'r8@316,664', t: .58, lead: 4 }); g.gem('gem', 316, 626, 15, { cut: 'r6@316,626', glow: .45, lead: 3.2 });
        for (const [x, y, w, h] of [[206, 594, 12, 40], [230, 616, 13, 54], [410, 612, 13, 48], [434, 588, 11, 32]]) icicle(g, x, y, w, h, .58);
        g.s('snow', '132,250! 146,206 176,160 212,124 250,104! 240,122 216,138 204,162 180,176 170,206 152,218 146,246!', { cut: 'x20', lead: 3, t: .58 });
        /* 頂飾：獸首 */
        g.at(316, 78, { s: 1.12 }, g => {
          for (const d of [-1, 1]) chain(g, 'bronze', `${d * 22},-26 ${d * 44},-58 ${d * 80},-60 ${d * 98},-32 ${d * 82},-10`, [22, 22, 18, 11, 2], 7, { t: .62, lead: 3 });
          for (let i = 0; i < 13; i++) { const a = (-200 + i * 18.4) * Math.PI / 180, l = i % 2 ? 66 : 56; g.at(Math.cos(a) * 26, Math.sin(a) * 26 + 6, { r: a * 180 / Math.PI }, g => g.s(i % 2 ? 'gold2' : 'gold3', `0,-14! ${l * .4},-12 ${l * .66},0! ${l * .4},11 0,14!`, { cut: 'h2', lead: 3, t: .56 })); }
          g.s('gold', '-36,-24! -18,-40 18,-40 36,-24! 41,2 32,26 18,40! -18,40! -32,26 -41,2', { cut: 'v4+h2', t: .56, lead: 3.8 });
          g.mirror(0, g => { g.s('gold', '27,-34! 40,-48 50,-32! 42,-18!', { lead: 3, t: .6 }); g.s('dark', '5,-10! 16,-16 34,-12! 28,2 12,2!', { lead: 0 }); g.eye(19, -5, 9.5, 5, 'eye', { r: -16, blank: 1 }); g.s('gold', '3,-14! 14,-27 36,-25 42,-10! 24,-15 10,-6!', { cut: 'v2', lead: 3, t: .72 }); g.s('gold2', '1,12! 14,10 25,18! 22,33 9,35 1,28!', { cut: 'v2', lead: 3, t: .6 }); });
          g.s('bronze', '-10,5! 0,-1 10,5! 5,16 -5,16!', { lead: 2.8, t: .56 }); g.s('maw', '-21,33! -9,36 0,30 9,36 21,33! 16,54 0,60 -16,54!', { lead: 3, t: .5 });
          for (const [x, h] of [[-15, 18], [15, 18], [-6, 9], [6, 9]]) g.s('tooth', `#${x - 4.5},34 ${x + 4.5},34 ${x},${34 + h}`, { lead: 1.8, t: .62 }); g.s('gold', '-18,52! 0,60 18,52! 12,66 0,71 -12,66!', { cut: 'v3', lead: 3, t: .56 });
          g.s('snow', '-34,-28! -18,-46 0,-50 18,-46 34,-28! 20,-33 10,-29 0,-36 -10,-29 -20,-33!', { cut: 'x18', lead: 2.8, t: .6 });
        });
      } },
      { id: 'shards', pv: [420, 300], par: 'root', tf: T, draw(g) {
        for (const [q, t] of [['520,150 552,128 560,170 538,184', .6], ['566,214 596,204 590,240', .54], ['540,262 556,250 566,280 548,290', .64], ['486,92 508,82 506,108', .56], ['600,300 618,292 616,316', .5], ['596,146 612,140 610,162', .58], ['520,610 546,596 550,630 530,640', .5], ['480,664 498,654 500,676', .54], ['560,664 574,656 576,674', .48]]) g.s(['glassA', 'silver'], '#' + q, { cut: 'v2', lead: 3, t, glow: .1 });
      } },
      { id: 'armB', pv: [244, 424], par: 'body', tf: T, draw(g) {
        waves(g, 246, 430, [[56, 10, 130, 4], [58, 230, 320, 3.4]]);
        g.circle('shade', 244, 428, 38, { ry: .84, n: 20, lead: 3.4, t: .5 });
        chain(g, k => k ? 'shade3' : 'shade2', '252,436 212,400 172,372', [44, 44, 32], 2, { t: .54, lead: 4 }); lip(g, 246, 430, 40, -64, 156, -6, -6);
        claws(g, 168, 368, 196, 1.02, .56, .92);
      } },
      { id: 'armF', pv: [332, 470], par: 'body', tf: T, draw(g) {
        g.circle('shade', 330, 468, 46, { ry: .84, n: 22, lead: 3.6, t: .5 });
        g.s('shade3', '#452,588 470,634 498,582', { cut: 'v2', lead: 3.4, t: .5 });
        chain(g, k => k ? 'shade3' : 'shade2', '318,460 396,508 478,566', [50, 54, 44], 3, { t: .54, lead: 4.2, cut: 'x34' }); g.ink('352,480 400,516 452,556', 4, { a: .8 });
        lip(g, 330, 468, 49, 104, 322, 9, 7);
      } },
      { id: 'foreF', pv: [474, 562], par: 'armF', tf: T, draw(g) {
        for (const [q, t] of [['#520,560 566,574 548,530', .5], ['#546,522 588,528 566,492', .54]]) g.s('shade4', q, { cut: 'v2', lead: 3.2, t });
        chain(g, 'shade3', '472,566 520,524 566,456', [48, 52, 32], 4, { t: .56, lead: 4.2, cut: 'x30' }); g.ink('492,552 526,514 556,470', 4, { a: .8 }); g.s('shade3', '452,560 458,538 482,534 500,552 496,578 470,586', { cut: 'v2', lead: 3.6, t: .6 });
        claws(g, 570, 450, -44, 1.34, .58, 1);
      } },
    ]
  });
  /* 其他動作名沿用自己的招式，不退回骨架預設 */
  { const A = G.art.figures.mirror.acts; A.heavy = A.stab = A.kick = A.attack; A.shoot = A.cast; }
})(globalThis.G);
