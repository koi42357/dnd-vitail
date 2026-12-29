/* 血玫瑰庭園 — 血棘舞者：荊棘為骨、花瓣為裳，戴著瓷白面具單足旋舞的劍舞者 */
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
  /* 花瓣：由基部朝 a 方向展開，邊緣翻出一道亮邊 */
  function petal(g, x, y, a, L, W, cols, o) {
    o = o || {}; const T = g.tf || (p => p), c = Math.cos(a * RD), s = Math.sin(a * RD), b = o.bend || 0, N = 16, t0 = o.t == null ? .5 : o.t, rows = o.rows || 3, lanes = o.lanes || 3, sk = o.skew || 0;
    const hw = u => W / 2 * (u < .62 ? .2 + .8 * Math.sin(u / .62 * Math.PI / 2) : Math.pow(Math.max(0, Math.cos((u - .62) / .38 * Math.PI / 2)), o.tip || .55));
    const M = (u, v) => { const w = v * hw(u) + (b * u * u + sk * u) * L; return T([x + c * u * L - s * w, y + s * u * L + c * w]); };
    const A = [], B = [], cells = []; for (let i = 0; i <= N; i++) { A.push(M(i / N, -1)); B.push(M(i / N, 1)); }
    for (let k = 0; k < rows; k++) for (let j = 0; j < lanes; j++) {
      const u0 = k / rows * .82, u1 = (k + 1) / rows * .82, v0 = -1 + 2 * j / lanes, v1 = -1 + 2 * (j + 1) / lanes, q = []; for (let i = 0; i <= 3; i++) q.push(M(lerp(u0, u1, i / 3), v0)); for (let i = 3; i >= 0; i--) q.push(M(lerp(u0, u1, i / 3), v1));
      const vm = (v0 + v1) / 2, nx = -s * vm, ny = c * vm; cells.push(cell(g, q, cols[Math.min(cols.length - 2, Math.floor(k / rows * (cols.length - 1)))], t0 - .12 + k / rows * .16 - (nx * .2 + ny * .28), nx, ny));
    }
    for (let j = 0; j < lanes; j++) { const v0 = -1 + 2 * j / lanes, v1 = -1 + 2 * (j + 1) / lanes, q = [M(.82, v0)]; for (let i = 1; i <= 4; i++) q.push(M(lerp(.82, 1, i / 4), v0)); for (let i = 4; i >= 0; i--) q.push(M(lerp(.82, 1, i / 4), v1)); cells.push(cell(g, q, cols[cols.length - 1], t0 + .1, 0, 0)); }
    return raw(g, A.concat(B.slice(0, -1).reverse()), cells, { lead: o.lead || 3.2, inner: 1.2, glow: o.glow || 0, hush: 1 });
  }
  /* 荊棘：主藤＋纏繞的細藤＋刺 */
  function vine(g, path, W, n, o) {
    o = o || {}; const P = walk(geo.flatten(path, false, 4), n), T = g.tf || (p => p), M = (i, v) => { const p = P[i], h = at(W, i / n); return T([p[0] - p[3] * h * v, p[1] + p[2] * h * v]); }, A = [], B = [], cells = [], cols = o.cols || ['green', 'green2'];
    for (let i = o.t0 || 1; i < n; i += o.step || 2) { const p = P[i], sg = (i / (o.step || 2) | 0) % 2 ? 1 : -1, h = at(W, i / n), L = (o.thorn || 11) + h * .5, X = p[0] - p[3] * h * sg * .6, Y = p[1] + p[2] * h * sg * .6; g.s(o.tc || 'thorn', [[X - p[2] * 5, Y - p[3] * 5, 1], [X - p[3] * L * sg + p[2] * 4, Y + p[2] * L * sg + p[3] * 4, 1], [X + p[2] * 6, Y + p[3] * 6, 1]], { lead: 2.2, t: .58 }); }
    for (let i = 0; i <= n; i++) { A.push(M(i, -1)); B.push(M(i, 1)); }
    for (let i = 0; i < n; i++) for (const [v0, v1, c, d] of [[-1, .1, cols[0], .06], [.1, 1, cols[1], -.06]]) { const k = i < n - 1 ? 1 : 0, p = P[i], v = (v0 + v1) / 2; cells.push(cell(g, [M(i, v0), M(i + 1, v0), M(i + 1, v1), M(i, v1)], c, (o.t || .52) + d + (p[3] * v * .2 - p[2] * v * .26), -p[3] * v, p[2] * v)); }
    raw(g, A.concat(B.reverse()), cells, { lead: o.lead || 3.4, inner: 1.2 });
    if (o.wrap !== 0) { const q = []; for (let i = 0; i <= n * 3; i++) { const u = i / (n * 3), j = Math.min(n - 1, Math.floor(u * n)), f = u * n - j, p = P[j], r = P[j + 1], h = at(W, u), v = Math.sin(u * n * (o.wf || 1.1)) * h * 1.02; q.push([lerp(p[0], r[0], f) - p[3] * v, lerp(p[1], r[1], f) + p[2] * v, 0]); } g.ink(q, (o.ww || 5) + 2.6, { taper: 'none', a: 1 }); g.ink(q, o.ww || 5, { taper: 'none', c: o.wc || 'leaf', a: 1 }); }
  }
  /* 玫瑰：由外而內四層花瓣 */
  function rose(g, x, y, r, rot, o) {
    o = o || {}; const sm = r < 26, lay = sm ? [[5, 1, .2, 'crim'], [3, .58, .04, 'deep']] : [[5, 1, .3, 'deep'], [5, .8, .22, 'crim'], [4, .58, .14, 'deep'], [3, .38, .04, 'crim']];
    lay.forEach(([n, R1, R0, c], k) => { for (let i = 0; i < n; i++) { const a = rot + i * 360 / n + k * 37, d = 180 / n * 1.24, P = (q, b) => [x + Math.cos((a + b) * RD) * r * q, y + Math.sin((a + b) * RD) * r * q * (o.sq || 1), 0]; const wob = g.R.range(.94, 1.06); g.s(c, [P(R0, -d * .6), P(R1 * .82, -d), P(R1 * wob, -d * .5), P(R1 * 1.04 * wob, d * .05), P(R1 * wob, d * .55), P(R1 * .82, d), P(R0, d * .6)], { cut: sm ? '0' : `r2@${x},${y}`, lead: sm ? 2.2 : k < 2 ? 3 : 2.4, inner: 1, t: .5 + k * .02, vol: .9 }); if (!sm) g.s('rose', [P(R1 * .84, -d * .92), P(R1 * wob, -d * .5), P(R1 * 1.04 * wob, d * .05), P(R1 * wob, d * .55), P(R1 * .84, d * .92), P(R1 * .9 * wob, d * .4), P(R1 * .92 * wob, -d * .1), P(R1 * .88 * wob, -d * .5)], { lead: 1.1, t: .6, vol: .5 }); } });
    if (sm) { g.circle('rose', x, y, r * .22, { n: 7, lead: 1.6, t: .56 }); return; }
    g.circle('deep', x, y, r * .17, { n: 8, lead: 2, t: .4 }); g.ink([[x - r * .1, y + r * .06, 0], [x - r * .02, y - r * .1, 0], [x + r * .1, y - r * .02, 0], [x + r * .03, y + r * .08, 0]], 2.2);
  }
  const leaf = (g, x, y, a, L, W, o) => g.at(x, y, { r: a }, g => { const s = g.s((o && o.c) || 'leaf', `0,0! ${L * .3},${-W * .5} ${L * .7},${-W * .4} ${L},0! ${L * .7},${W * .4} ${L * .3},${W * .5}`, { cut: `a${a}:3`, lead: 2.8, t: .5 }); g.ink(`0,0 ${L * .5},${-W * .04} ${L * .94},0`, 2.2, { taper: 'end' }); return s; });
  /* 荊棘細刃 */
  const blade = (g, x, y, a, L) => g.at(x, y, { r: a }, g => {
    g.s('thorn2', '#-34,-4 0,-5 0,5 -34,4', { cut: 'v3', lead: 2.8, t: .46 }); g.s('blade', `4,-7! ${L * .5},-9 ${L},-2! ${L * .6},4 4,7!`, { cut: `a${a}:7`, t: .62, lead: 3.2, glow: .32 }); g.s('rose', `#8,1 ${L * .62},-1 ${L * .9},-2 ${L * .6},2.4 8,5`, { cut: `a${a}:4`, lead: 1.3, t: .56, glow: .5 });
    for (const [u, s] of [[.2, -1], [.36, 1], [.52, -1]]) g.s('blade', `#${L * u - 7},${s * 5} ${L * u + 12},${s * 20} ${L * u + 9},${s * 4}`, { lead: 2.4, t: .6, glow: .2 });
    for (const b of [-112, -56, 56, 112]) petal(g, 0, 0, b, 21, 17, ['crim', 'rose'], { rows: 1, lanes: 2, lead: 2.4 }); g.circle('gem', 0, 0, 5.4, { n: 8, lead: 2, glow: .7 });
  });
  const HEAD = { s: 1.2, ox: 412, oy: 262, dx: 0, dy: 4 };

  /* 旋身斬：以水平翻轉做出旋轉 */
  const SPIN = { hit: .46, dur: .86, keys: [[0, {}], [.26, { root: [-34, 10, -7, .92, .95], armF: [-34, -10, 6], armB: [26], body: [-8], head: [9], skirtF: [12], skirtB: [12], cape: [14], hair: [12], legB: [18] }], [.36, { root: [22, -16, 2, -1, 1.03], armF: [-6], armB: [-20], body: [4], skirtF: [-14, 0, 0, 1.14, .94], skirtB: [-14, 0, 0, 1.18, .94], cape: [-24, 0, 0, 1.12, 1], hair: [-22], legB: [-12] }], [.46, { root: [98, 2, 9, 1.05, .98], armF: [10, 26, -4], armB: [48, 10, 0], body: [10], head: [-8], skirtF: [16, 0, 0, 1.16, .92], skirtB: [20, 0, 0, 1.2, .92], cape: [30, 0, 0, 1.14, 1], hair: [26], legB: [14] }], [.64, { root: [92, 2, 7, 1.03, .99], armF: [14, 22, -4], armB: [42, 8, 0], body: [9], head: [-7], skirtF: [8, 0, 0, 1.08, .96], skirtB: [10, 0, 0, 1.1, .96], cape: [16, 0, 0, 1.08, 1], hair: [12], legB: [8] }], [1, {}]] };
  const BLOOM = { hit: .5, dur: 1.05, keys: [[0, {}], [.34, { root: [0, 16, 0, .96, .95], armF: [40, -12, 0], armB: [66, 0, 0], body: [6], head: [14], skirtF: [0, 0, 0, .8, 1.08], skirtB: [0, 0, 0, .78, 1.08], cape: [8, 0, 0, .9, 1], hair: [6] }], [.5, { root: [0, -22, 0, 1, 1.05], armF: [-44, 0, -10], armB: [-12, 0, -10], body: [-5], head: [-13], skirtF: [0, 0, 0, 1.24, 1.02], skirtB: [0, 0, 0, 1.3, 1.02], cape: [-12, 0, 0, 1.24, 1.05], hair: [-16], legB: [-12] }], [.76, { root: [0, -18, 0, 1, 1.04], armF: [-38, 0, -8], armB: [-10, 0, -8], body: [-4], head: [-12], skirtF: [0, 0, 0, 1.18, 1.01], skirtB: [0, 0, 0, 1.22, 1.01], cape: [-8, 0, 0, 1.18, 1.03], hair: [-12], legB: [-10] }], [1, {}]] };
  const LUNGE = { hit: .4, dur: .7, keys: [[0, {}], [.27, { root: [-30, 8, -8, .97, .97], armF: [22, -44, 4], armB: [18], body: [-8], head: [8], skirtF: [10], skirtB: [10], cape: [12], hair: [10] }], [.4, { root: [112, 10, 14, 1.06, .97], armF: [4, 46, -4], armB: [-30], body: [12], head: [-10], skirtF: [18], skirtB: [22], cape: [30], hair: [28], legB: [-22] }], [.58, { root: [106, 8, 12, 1.04, .98], armF: [4, 40, -4], armB: [-26], body: [11], head: [-9], skirtF: [12], skirtB: [14], cape: [20], hair: [16], legB: [-18] }], [1, {}]] };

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

  G.figure('thorndancer', resize(0.88, {
    w: 800, h: 770, gy: 740, top: 84, rig: 'biped', crop: [330, 118, 170, 170],
    pal: { crim: '#c9182f', deep: '#7d0f28', wine: '#4c0a20', rose: '#ff6b74', blush: '#ffb7ae', green: '#2f7a46', green2: '#1d4f35', leaf: '#5aa84e', leaf2: '#2f6b3c', thorn: '#a9b56a', thorn2: '#5d2a34', white: '#fbf3ea', white2: '#d9c4cd', blade: '#efe8cf', gem: '#ffd76a', glow: '#ff3b55', dark: '#1a0a14' },
    parts: [
      { id: 'cape', pv: [376, 300], par: 'body', draw(g) {
        for (const [p, w] of [['372,292 300,300 232,350 160,344 96,388', 5], ['376,306 306,340 250,404 178,418 128,470', 4.6]]) { g.ink(p, w + 3, { taper: 'end', a: 1 }); g.ink(p, w, { taper: 'end', c: 'green', a: 1 }); }
        petal(g, 384, 292, 170, 150, 74, ['wine', 'deep', 'crim'], { bend: -.14, t: .5, tip: .8, rows: 3, lanes: 3 });
        petal(g, 382, 296, 156, 176, 82, ['wine', 'deep', 'crim'], { bend: -.16, t: .5, tip: .8, rows: 3, lanes: 3 });
        petal(g, 380, 300, 138, 168, 80, ['deep', 'crim', 'rose'], { bend: -.12, t: .52, tip: .8, rows: 3, lanes: 3 });
        for (const [x, y, a, s] of [[110, 372, 150, 1], [160, 328, 200, .8], [142, 448, 130, .9], [206, 398, 110, .7]]) petal(g, x, y, a, 40 * s, 30 * s, ['crim', 'rose'], { rows: 1, lanes: 2, lead: 2.6 });
      } },
      { id: 'legB', pv: [366, 440], par: 'root', draw(g) {
        vine(g, '372,428 318,486 262,520', [17, 14, 12], 6, { t: .46, wf: 1.2 }); vine(g, '266,518 206,540 146,522', [12, 10, 7], 6, { t: .48, wf: 1.2, step: 3 });
        petal(g, 172, 534, 196, 60, 26, ['deep', 'crim', 'rose'], { rows: 2, lanes: 2, tip: 1, bend: .1 }); g.s('deep', '#160,518 172,514 178,546 166,548', { cut: 'h2', lead: 2.6 });
        petal(g, 262, 518, 60, 38, 26, ['crim', 'rose'], { rows: 1, lanes: 2, lead: 2.6 }); petal(g, 258, 516, 120, 36, 26, ['crim', 'rose'], { rows: 1, lanes: 2, lead: 2.6 });
      } },
      { id: 'skirtB', pv: [386, 392], par: 'body', draw(g) {
        for (const [a, L, W, b] of [[172, 176, 78, -.1], [34, 150, 74, .14], [156, 206, 92, -.1], [50, 184, 88, .12], [138, 214, 96, -.08], [68, 206, 94, .08], [120, 214, 96, -.04], [86, 214, 96, .02], [102, 218, 96, 0]]) petal(g, 386 + Math.cos(a * RD) * 10, 390, a, L, W, ['wine', 'wine', 'deep', 'crim'], { bend: b, t: .48, tip: .7, rows: 3, lanes: 3, lead: 3.6 });
      } },
      { id: 'legF', pv: [384, 440], par: 'root', draw(g) {
        vine(g, '386,430 394,506 390,574', [19, 16, 13], 7, { t: .5, wf: 1.2 }); vine(g, '390,566 384,630 394,690', [13, 11, 7.5], 7, { t: .52, wf: 1.3, step: 3 });
        petal(g, 390, 566, 146, 40, 28, ['crim', 'rose'], { rows: 1, lanes: 2, lead: 2.6 }); petal(g, 392, 566, 36, 40, 28, ['crim', 'rose'], { rows: 1, lanes: 2, lead: 2.6 }); petal(g, 391, 564, 92, 40, 30, ['crim', 'rose'], { rows: 1, lanes: 2, lead: 2.6 });
        /* 足尖 */
        g.s('crim', '382,660! 407,656! 414,682 413,706 405,726 402,740! 393,740! 390,718 382,700 379,680', { cut: 'h4+v2', t: .54, lead: 3.4 }); g.s('rose', '#393,740 391,726 404,726 402,740', { lead: 2, t: .58 });
        for (const [y, k] of [[646, 0], [662, 3]]) g.s('rose', `#${379 - k},${y} ${407 + k * .4},${y - 4} ${408 + k * .4},${y + 4} ${379 - k},${y + 9}`, { cut: 'v3', lead: 2.4, t: .56 });
      } },
      { id: 'armB', pv: [424, 296], par: 'body', draw(g) {
        blade(g, 452, 122, 197, 212);
        vine(g, '422,298 474,262 500,212', [13, 11, 10], 6, { t: .46, cols: ['green', 'green2'] }); vine(g, '500,216 494,164 456,126', [10, 8.5, 7], 6, { t: .48, step: 3 });
        g.s('white2', '468,142! 474,128 462,112 446,108 438,116 444,130 456,142', { cut: 'a40:3', lead: 2.8, t: .56 });
        petal(g, 498, 210, 20, 36, 26, ['crim', 'rose'], { rows: 1, lanes: 2, lead: 2.6 }); petal(g, 498, 212, -40, 34, 24, ['crim', 'rose'], { rows: 1, lanes: 2, lead: 2.6 });
      } },
      { id: 'body', pv: [384, 440], par: 'root', draw(g) {
        g.s('wine', '356,394! 416,394! 430,440 412,470 366,470 344,440', { cut: 'x30', t: .4 });
        /* 萼葉胸衣 */
        g.s('green2', '362,300! 384,284 420,282 440,302! 442,332 426,362 418,398! 354,398! 358,358 352,326', { cut: 'x34', t: .46 });
        g.s('leaf2', '360,304! 392,318 408,352 402,398! 356,398! 360,356 352,328', { cut: 'r5@404,396', t: .52, lead: 3 }); g.s('green', '440,304! 416,322 404,356 404,398! 418,398! 428,358 443,334', { cut: 'r4@404,396', t: .5, lead: 3 });
        g.ink('396,324 406,356 404,394', 3.4); for (const y of [340, 358, 376]) g.ink(`${394 + (y - 340) * .1},${y} ${410 + (y - 340) * .02},${y - 4}`, 2.6, { c: 'gem', taper: 'none', a: 1 });
        /* 立領與頸 */
        g.s('white2', '390,222! 424,222! 424,262 430,288 408,296 386,288 392,262', { cut: '0', t: .5 }); g.ink('400,250 406,288', 2.6, { a: .7 });
        for (const [x, y, a, L, W] of [[392, 298, 236, 44, 26], [430, 296, 304, 42, 26], [402, 302, 256, 40, 28], [420, 302, 284, 40, 28]]) petal(g, x, y, a, L, W, ['leaf2', 'leaf'], { rows: 1, lanes: 2, lead: 2.8, tip: 1, t: .52 });
      } },
      { id: 'skirtF', pv: [386, 392], par: 'body', draw(g) {
        for (const [a, L, W, b] of [[164, 134, 70, -.12], [38, 118, 66, .14], [146, 150, 78, -.08], [56, 142, 76, .1], [126, 158, 80, -.05], [76, 156, 80, .05], [101, 162, 82, 0]]) petal(g, 386 + Math.cos(a * RD) * 8, 392, a, L, W, ['deep', 'crim', 'crim', 'rose'], { bend: b, t: .5, tip: .65, rows: 3, lanes: 3, lead: 3.4 });
        for (const [a, L, W, b] of [[156, 78, 52, -.1], [44, 72, 48, .1], [132, 86, 56, -.05], [68, 84, 56, .05], [100, 90, 58, 0]]) petal(g, 386 + Math.cos(a * RD) * 6, 390, a, L, W, ['crim', 'rose', 'blush'], { bend: b, t: .54, tip: .6, rows: 2, lanes: 3, lead: 3.2 });
        vine(g, '352,392 370,402 398,403 420,393', [6, 6.5, 6], 6, { wrap: 0, step: 2, thorn: 9, t: .56, cols: ['leaf', 'green'] }); rose(g, 362, 400, 21, 10); leaf(g, 350, 408, 140, 30, 17); leaf(g, 372, 412, 74, 28, 16);
      } },
      { id: 'mantle', pv: [402, 296], par: 'body', draw(g) {
        for (const [x, y, a, L, W, b] of [[424, 294, 26, 62, 46, .1], [386, 294, 158, 70, 50, -.1], [418, 298, 52, 62, 46, .06], [392, 298, 130, 70, 50, -.06], [404, 300, 92, 62, 50, 0]]) petal(g, x, y, a, L, W, ['deep', 'crim', 'rose'], { bend: b, t: .54, rows: 2, lanes: 3, lead: 3.2, tip: .6 });
        g.gem('gem', 406, 300, 8);
      } },
      { id: 'hair', pv: [384, 200], par: 'head', tf: HEAD, draw(g) {
        for (const [p, w] of [['378,196 340,214 316,250 280,258 256,290', 5.4], ['380,206 352,236 342,276 312,300 300,336', 5], ['376,188 336,190 300,208 262,200 232,216', 4.6]]) { g.ink(p, w + 3, { taper: 'end', a: 1 }); g.ink(p, w, { taper: 'end', c: 'green', a: 1 }); }
        for (const [x, y, a, L] of [[330, 224, 70, 26], [296, 252, 140, 28], [262, 282, 120, 24], [350, 238, 160, 24], [338, 280, 60, 26], [308, 304, 160, 24], [302, 334, 100, 22], [318, 198, 230, 26], [286, 206, 110, 26], [250, 204, 200, 26]]) leaf(g, x, y, a, L, 14); rose(g, 280, 256, 13, 0); rose(g, 312, 302, 11, 30);
      } },
      { id: 'head', pv: [410, 264], par: 'body', tf: HEAD, draw(g) {
        /* 髮髻：盛開的玫瑰 */
        for (const [x, y, a, L] of [[352, 158, 214, 38], [346, 186, 168, 38], [364, 214, 128, 36], [378, 146, 262, 34]]) leaf(g, x, y, a, L, 24);
        rose(g, 372, 178, 40, -14);
        g.s('green2', '384,192! 390,168 412,154 438,158 454,178! 452,200! 440,184 420,178 402,184 394,206 402,236! 386,226 380,208', { cut: 'r8@420,206', t: .5, lead: 3.4 });
        /* 荊冠 */
        for (const [x, y, a, L] of [[396, 166, 236, 24], [410, 158, 256, 30], [426, 156, 274, 34], [442, 162, 296, 28], [452, 174, 320, 20]]) { const c = Math.cos(a * RD), s = Math.sin(a * RD); g.s('thorn', [[x - s * 5, y + c * 5, 1], [x + c * L, y + s * L, 1], [x + s * 5, y - c * 5, 1]], { lead: 2.4, t: .58 }); }
        g.ink('388,176 408,160 432,158 456,182', 8, { taper: 'none', a: 1 }); g.ink('388,176 408,160 432,158 456,182', 5, { taper: 'none', c: 'leaf', a: 1 });
        /* 瓷白面具 */
        g.s('white', '394,186! 412,174 438,176 452,192! 456,210! 450,230 432,256! 408,244 394,222', { cut: '0', t: .6, lead: 3.8 }); g.s('white2', '394,188! 404,198 402,220 414,240 432,256! 408,244 394,222', { cut: '0', t: .52, lead: 1, vol: .4 });
        g.s('dark', '399,208! 408,200 422,201 431,209! 421,213 409,214', { lead: 1.4, t: .3 }); g.s('glow', '405,209! 413,204 422,205 427,209! 418,211', { lead: 0, glow: 1, t: .6 }); g.s('dark', '438,208! 443,201 452,200 455,206! 449,211', { lead: 1.4, t: .3 }); g.s('glow', '442,207! 446,204 451,204 452,207! 447,209', { lead: 0, glow: 1, t: .6 });
        g.ink('396,206 410,196 424,197 433,206', 4.4); g.ink('437,206 443,198 455,198', 3.6); g.ink('402,190 414,186 426,190', 2.6); g.ink('440,190 447,187 453,191', 2.2);
        g.ink('434,208 440,222 433,225', 2.2, { a: .7 }); g.s('crim', '426,237! 432,234 436,236 440,234 445,236! 436,243', { lead: 1.2, t: .5 }); g.ink('426,237 436,238 445,236', 1.4);
        /* 紅妝與裂痕 */
        g.s('crim', '#412,214 416,214 414,240', { lead: .8, t: .52 }); g.s('crim', '#445,211 448,211 447,226', { lead: .8, t: .5 }); g.s('crim', '#420,176 425,184 420,194 415,184', { lead: 1.4, t: .55, glow: .3 }); g.ink('#437,177 432,184 436,190 431,196', 1.8, { taper: 'end' }); g.ink('#432,184 426,186', 1.4, { taper: 'end' });
      } },
      { id: 'armF', pv: [380, 300], par: 'body', draw(g) {
        blade(g, 566, 316, -10, 206);
        vine(g, '382,304 424,352 470,356', [15, 13, 11], 6, { t: .54 }); vine(g, '464,358 512,346 556,322', [11, 9.5, 7.5], 6, { t: .56, step: 3 });
        petal(g, 466, 356, 118, 40, 28, ['crim', 'rose'], { rows: 1, lanes: 2, lead: 2.6 }); petal(g, 468, 356, 72, 38, 28, ['crim', 'rose'], { rows: 1, lanes: 2, lead: 2.6 });
        g.s('white', '546,336! 540,322 552,308 568,304 578,312 574,326 560,336', { cut: 'a70:3', lead: 3, t: .6 }); g.ink('556,310 562,330', 2.2); g.ink('566,308 570,326', 2.2);
        petal(g, 392, 298, 116, 64, 48, ['deep', 'crim', 'rose'], { rows: 2, lanes: 3, lead: 3.2, t: .56, tip: .6 }); petal(g, 384, 296, 152, 58, 46, ['deep', 'crim', 'rose'], { rows: 2, lanes: 3, lead: 3.2, t: .56, tip: .6 });
      } },
    ],
    idle: { root: { dy: 3, sp: 2.2 }, body: { r: 1.6, sp: 1.1, sy: .008 }, head: { r: 3, sp: 1.1, ph: .8 }, armF: { r: 3, sp: 1.1, ph: .4 }, armB: { r: 3.4, sp: 1.1, ph: 1.4 }, skirtF: { r: 2.6, sp: 1.3, ph: .8, sx: .02 }, skirtB: { r: 3.4, sp: 1.3, ph: .3, sx: .025 }, legB: { r: 3, sp: 1.1, ph: 1.8 }, cape: { r: 4, sp: 1.2, ph: 1.6 }, hair: { r: 5, sp: 1.4, ph: 1.2 }, mantle: { r: 1.4, sp: 1.3, ph: 1 } },
    acts: { attack: SPIN, heavy: SPIN, stab: LUNGE, shoot: LUNGE, cast: BLOOM, buff: BLOOM }
  }));
})(globalThis.G);
