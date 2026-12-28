/* 最終首領・碎光之龍 維特拉爾 — 聖窗的每一塊碎片，都是牠的鱗。
   設計核心：胸口的玫瑰窗是光源，光往外折射成光譜——越靠近心臟越金，越遠越冷；雙翼就是大教堂的花窗。 */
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
  /* 自訂切片的玻璃：cells=[[點陣列, 色, 明暗], …]；色可為 (x,y,R)=>hex */
  const mesh = (g, outline, cells, o) => {
    o = o || {}; const f = p => g.tf ? g.tf([p[0], p[1], 0]) : p, R = g.R, H = g.fig.h, jit = o.jit == null ? .07 : o.jit, poly = outline.map(f);
    const cs = cells.map(([p, c, t]) => { const q = p.map(f), m = geo.centroid(q); return { q, c: m, hex: g.col(typeof c === 'function' ? c(m[0], m[1], R) : c), t: G.clamp((t == null ? .5 : t) + R.range(-jit, jit) + (R.chance(.07) ? .1 : 0) + (.46 - m[1] / H) * .16, .05, .98), hj: R.range(-.04, .04), nx: R.range(-.6, .6), ny: R.range(-.6, .6) }; });
    const op = { k: 's', poly, cells: cs, bb: geo.bbox(poly), lead: o.lead == null ? 4 : o.lead, inner: o.inner == null ? 1.8 : o.inner, glow: o.glow || 0, a: o.a == null ? 1 : o.a, scale: null, clip: g.clipTo };
    g.ops.push(op); return op;
  };
  const strip = (g, A, B, n, fn, o) => { const a = walk(A, n), b = walk(B, n), cells = []; for (let i = 0; i < n; i++) cells.push([[[a[i].x, a[i].y], [a[i + 1].x, a[i + 1].y], [b[i + 1].x, b[i + 1].y], [b[i].x, b[i].y]], ...fn(i, (i + .5) / n)]); return mesh(g, a.map(p => [p.x, p.y]).concat(b.map(p => [p.x, p.y]).reverse()), cells, o); };
  /* 菱鱗管（頸、尾、翼臂）：n 節、m 排菱格；o.belly 為腹甲佔的寬度（r 正側），fn(k, r) → [色, 明暗] */
  const serpent = (g, path, w, n, m, fn, o) => {
    o = o || {}; const N = n * 2, c = walk(path, N), W = k => { const x = k * (w.length - 1), i = Math.min(w.length - 2, Math.floor(x)); return lerp(w[i], w[i + 1], G.smooth(x - i)); }, top = 1 - (o.belly || 0);
    const at = (i, r) => { const p = c[G.clamp(i, 0, N)], h = W(p.k); return [p.x - p.ty * r * h, p.y + p.tx * r * h]; }, row = j => -1 + G.clamp(j, 0, m * 2) / (m * 2) * (top + 1), cells = [], L = [], Q = [];
    for (let i = 0; i <= N; i++) { L.push(at(i, -1)); Q.push(at(i, 1)); for (let j = 0; j <= m * 2; j++) { if ((i + j) & 1) continue; const p = []; if (i > 0) p.push(at(i - 1, row(j))); if (j > 0) p.push(at(i, row(j - 1))); if (i < N) p.push(at(i + 1, row(j))); if (j < m * 2) p.push(at(i, row(j + 1))); if (p.length > 2) cells.push([p, ...fn(i / N, row(j))]); } }
    if (o.belly) for (let i = 0; i < n; i++) { const a = i * 2; cells.push([[at(a, top), at(a + 1, top), at(a + 2, top), at(a + 2, 1), at(a + 1, 1), at(a, 1)], ...o.plate((i + .5) / n, i)]); }
    return mesh(g, L.concat(Q.reverse()), cells, o);
  };
  const withTf = (g, f, fn) => { const old = g.tf; g.tf = old ? p => old(f(p)) : f; fn(g); g.tf = old; };

  /* 光譜：0＝核心的白金，1＝最遠端的翠光 */
  const STOPS = ['#fff0bc', '#ffd04a', '#ff9a2c', '#f5482c', '#de2a64', '#b02cc4', '#6a3ee8', '#2f63ee', '#1fa2f0', '#20d4c6', '#66f0a4'], SC = {};
  const hex = c => '#' + c.map(v => Math.round(v * 255).toString(16).padStart(2, '0')).join('');
  const spec = k => { k = Math.round(G.clamp(k, 0, 1) * 60) / 60; if (SC[k]) return SC[k]; const x = k * (STOPS.length - 1), i = Math.min(STOPS.length - 2, Math.floor(x)), a = K.lch(STOPS[i]), b = K.lch(STOPS[i + 1]), t = x - i; let dh = b[2] - a[2]; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); return SC[k] = hex(K.lch2rgb([lerp(a[0], b[0], t), lerp(a[1], b[1], t), a[2] + dh * t])); };
  const CX = 604, CY = 660, HX = 868, HY = 306, HEAD = [906, 298, { s: 1.12, r: 10 }];
  const glow = off => (x, y, R) => spec(Math.hypot(x - CX, y - CY) / 690 + (off || 0) + (R ? R.range(-.03, .03) : 0));      /* 以心臟為光源 */
  const halo = off => (x, y, R) => spec(.1 + Math.hypot(x - HX, y - HY) / 520 + (off || 0) + (R ? R.range(-.03, .03) : 0));   /* 頭部鬃窗：以龍首為光源 */

  /* 尖拱窗輪廓：底邊中點為原點往上長 L；w0 底半寬、w1 肩半寬、d 內縮 */
  const arch = (w0, w1, L, d) => { const Y = L - 1.732 * w1, w = w1 - d, a = [[-(w0 - d), 0, 1], [-(lerp(w0, w1, .62) - d), -Y * .5, 1], [-w, -Y, 1]]; for (let i = 1; i <= 6; i++) { const t = i / 6 * Math.PI / 3; a.push([w - Math.cos(t) * 2 * w, -Y - Math.sin(t) * 2 * w, 1]); } return a.concat(a.slice(0, -1).reverse().map(p => [-p[0], p[1], 1])); };
  /* 沿兩條同構輪廓排一圈小玻璃 */
  const rim = (g, A, B, n, fn, o) => {
    const L = [0]; for (let i = 1; i < A.length; i++) L.push(L[i - 1] + Math.hypot(A[i][0] - A[i - 1][0], A[i][1] - A[i - 1][1])); const T = L[L.length - 1], cells = [];
    const at = (d, P) => { let i = 0; while (i < L.length - 2 && L[i + 1] < d) i++; const k = (d - L[i]) / (L[i + 1] - L[i]); return [lerp(P[i][0], P[i + 1][0], k), lerp(P[i][1], P[i + 1][1], k)]; };
    for (let i = 0; i < n; i++) { const d0 = T * i / n, d1 = T * (i + 1) / n, mid = []; L.forEach((l, j) => { if (l > d0 + .5 && l < d1 - .5) mid.push(j); }); cells.push([[at(d0, A), ...mid.map(j => A[j]), at(d1, A), at(d1, B), ...mid.slice().reverse().map(j => B[j]), at(d0, B)], ...fn(i, (i + .5) / n)]); }
    return mesh(g, A.concat(B.slice().reverse()), cells, o);
  };
  const petal = (cx, cy, a, r0, r1, w) => { const c = Math.cos(a), s = Math.sin(a), q = (r, t, e) => [cx + c * r - s * t, cy + s * r + c * t, e || 0]; return [q(r0, 0, 1), q(lerp(r0, r1, .45), w), q(lerp(r0, r1, .85), w * .75), q(r1, 0, 1), q(lerp(r0, r1, .85), -w * .75), q(lerp(r0, r1, .45), -w)]; };
  const disc = (x, y, r, n) => Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * TAU) * r, y + Math.sin(i / n * TAU) * r, 0]);
  /* 小圓窗 */
  const roundel = (g, x, y, r, n, cf, off, tt) => {
    tt = tt || 0; g.circle('gold', x, y, r, { n: 14, cut: '0', lead: 2.8, t: .52 + tt }); g.s('ink', disc(x, y, r - 5, 14), { lead: 1.6, cut: `r${n}@${x},${y}`, hexFn: cf(off), t: .34 + tt, vol: .2 });
    for (let i = 0; i < n; i++) g.s('ink', petal(x, y, i / n * TAU - Math.PI / 2, r * .16, r - 7, r * .24), { lead: 2, hexFn: cf(off + (i % 2 ? .14 : .28)), t: .6 + tt, vol: .2, glow: .2 }); g.circle('light', x, y, r * .24, { n: 8, lead: 2, glow: .8, t: .7 + tt });
  };
  /* 大玫瑰窗：金石外圈、珠圈、放射狀小拱窗、中央花心；c 的數值都是光譜位置 */
  const rose = (g, R, N, c) => {
    const s = R / 104, gl = c.gl; g.s('gold', disc(0, 0, R, 24), { cut: `r${c.ring || 16}@0,0`, lead: 5, t: c.t || .52 }); g.s('ink', disc(0, 0, R - 13 * s, 24), { cut: `r${N}@0,0`, lead: 2.8, t: .36, vol: .3, hexFn: (x, y, r) => spec(c.bg + r.range(-.03, .03)) });
    for (let i = 0; i < N; i++) { const a = (i + .5) / N * TAU; g.circle('ink', Math.cos(a) * 80 * s, Math.sin(a) * 80 * s, 9 * s, { n: 8, lead: 2, hexFn: () => spec(c.pearl[i % c.pearl.length]), glow: gl * .6, t: .6 }); }
    g.circle('gold', 0, 0, 69 * s, { n: 24, lead: 2.6, t: .46 });
    for (let i = 0; i < N; i++) g.at(0, 0, { r: i / N * 360 }, g => { const w = 64 * s * Math.sin(Math.PI / N), a = 22 * s, b = 64 * s; g.s('ink', [[-w * .38, -a, 1], [-w * .94, -b + w * .9, 1], [-w * .56, -b + w * .24, 0], [0, -b, 1], [w * .56, -b + w * .24, 0], [w * .94, -b + w * .9, 1], [w * .38, -a, 1]], { cut: 'h2', lead: 2.4, inner: 1.6, hexFn: (x, y, r) => spec(c.pane[i % c.pane.length] + r.range(-.03, .03)), t: .54, glow: gl * .6, vol: .3 }); });
    for (let i = 0; i < 6; i++) g.s('ink', petal(0, 0, i / 6 * TAU, 5 * s, 33 * s, 11 * s), { lead: 2.4, hexFn: () => spec(c.eye), t: .6, glow: gl * .9, vol: .2 });
    g.s('light', disc(0, 0, 13 * s, 10), { lead: 2.4, glow: gl, t: .84 });
  };
  /* 翼窗裡的萬獸聖像（單位座標，左右對稱的輪廓只寫右半） */
  const sym = q => { const p = geo.parse(q); return p.concat(p.slice().reverse().map(a => [-a[0], a[1], a[2]])); };
  const BEASTS = [
    g => { g.s('light', sym('#0,-.34 .16,-.3 .5,-.86 .62,-.5~ .4,-.02 .24,.3 .16,.62 0,.72'), { lead: 1.8, glow: .4, t: .6 }); },                                                       /* 狐 */
    g => { g.s('light', sym('#0,-.2 .1,-.2 .2,-.92~ .42,-.96~ .4,-.3~ .3,.04 .3,.36~ .14,.66~ 0,.7'), { lead: 1.8, glow: .4, t: .6 }); },                                            /* 兔 */
    g => { g.s('light', sym('#0,.02 .12,-.06 .2,-.3 .16,-.62 .32,-.42 .4,-.86 .5,-.46 .78,-.62 .56,-.2 .3,.04 .3,.16 .16,.22 .13,.58 0,.76'), { lead: 1.8, glow: .4, t: .6 }); },   /* 鹿 */
    g => { g.s('gold', Array.from({ length: 24 }, (_, i) => { const a = i / 24 * TAU, r = i & 1 ? .66 : .92; return [Math.cos(a) * r, Math.sin(a) * r, 1]; }), { lead: 1.8, t: .5 }); g.s('light', sym('#0,-.44 .34,-.4~ .46,-.02~ .3,.24 .2,.52~ 0,.6'), { lead: 1.8, glow: .4, t: .6 }); }, /* 獅 */
    g => { g.s('light', sym('#0,-.7~ .16,-.6~ .16,-.4 .4,-.36 .92,-.7 .86,-.2~ .62,.1 .34,.2 .22,.3 .34,.74 0,.62'), { lead: 1.8, glow: .4, t: .6 }); },                              /* 鷹 */
    g => { g.s('light', sym('#0,-.22 .24,-.26 .5,-.4~ .66,-.8 .86,-.44~ .7,-.08~ .34,.06 .26,.4 .2,.62~ 0,.68'), { lead: 1.8, glow: .4, t: .6 }); },                                  /* 牛 */
    g => { g.s('light', '#-.62,.5 -.2,.62~ .3,.5~ .28,.18~ -.24,.06~ -.4,-.36~ .04,-.74~ .5,-.62 .72,-.36 .36,-.38 .06,-.42~ -.06,-.2~ .46,-.02~ .64,.42~ .3,.82~ -.3,.84~', { lead: 1.8, glow: .4, t: .6 }); } /* 蛇 */
  ];
  /* 一扇翼窗：窗框、光譜菱格、圓窗；o.near 為細緻版 */
  const lancet = (g, x, y, ang, w0, w1, L, bend, o) => withTf(g, p => { const v = p[1] / L, X = p[0] + bend * v * v, c = Math.cos(ang * RAD), s = Math.sin(ang * RAD); return [x + X * c - p[1] * s, y + X * s + p[1] * c, p[2]]; }, g => {
    const near = o.near, d = o.d || (near ? 11 : 9), tt = o.tt || 0, cf = o.cf || glow, Y = L - 1.732 * w1, m = Math.round(L / 62), w = w1 - d;
    const f = g.s('ink', arch(w0, w1, L, d), { cut: o.cut || (near ? `a${45 + ang}:${m}+a${-45 + ang}:${m}` : `a${ang}:3+a${90 + ang}:${Math.round(L / 60)}`), lead: 2, inner: 1.7, t: .46 + tt, vol: .2, jit: .15, hexFn: cf(0), shade: near ? (X, Z) => G.clamp((Math.hypot(X - CX, Z - CY) - 430) / 1700, -.12, .14) : null });
    rim(g, arch(w0, w1, L, 0), arch(w0, w1, L, d), o.n || (near ? 17 : 13), i => i % 3 === 1 ? [cf(.24), .5 + tt] : ['gold', .48 + (i % 2 ? .1 : 0) + tt], { lead: o.lead || (near ? 4.6 : 4), inner: 1.6 });
    if (near) g.on(f, g => {
      roundel(g, 0, -Y - w * .87, w * .44, 6, () => () => '#ffd04a', 0, -.02); const R = w * .82, my = -Y + w * .36, i = o.idx, deep = [spec(.44), spec(.62)][i & 1];
      g.s('gold', disc(0, my, R, 20), { cut: `r10@0,${my}`, lead: 3, inner: 1.5, t: .52 }); g.s('ink', disc(0, my, R - 6, 20), { cut: `r7@0,${my}`, lead: 2, inner: 1.5, t: .3, vol: .3, hexFn: () => deep }); g.at(0, my + 1, { s: R - 9 }, BEASTS[i % 7]);
      if (L > 260) { g.gem('light', 0, my + R + 20, 12, { cut: 'v2', glow: .7 }); if (L > 330) { g.gem('gold', 0, my + R + 54, 10, { cut: 'v2', glow: .4 }); g.gem('ink', 0, my + R + 84, 8, { cut: '0', glow: .4, hexFn: () => '#ffd04a' }); } }
    });
    else if (!o.plain) g.on(f, g => roundel(g, 0, -Y - w1 * .4, w1 * .56, 6, cf, .2, tt));
  });
  const pinnacle = (g, x0, y0, x1, y1, w, t) => { const l = Math.hypot(x1 - x0, y1 - y0), a = Math.atan2(x1 - x0, -(y1 - y0)) / RAD; g.at(x0, y0, { r: a }, g => { g.s('gold', `#${-w},0 ${w},0 ${w * .7},${-l + 46} ${w * 1.9},${-l + 40} ${w * .6},${-l + 22} 0,${-l} ${-w * .6},${-l + 22} ${-w * 1.9},${-l + 40} ${-w * .7},${-l + 46}`, { cut: 'h7', lead: 3.6, t }); }); };
  const wing = (g, list, o) => {
    const tip = ([x, y, a, , , L, b], k) => { const c = Math.cos(a * RAD), s = Math.sin(a * RAD), X = b * k * k, Y = -L * k; return [x + X * c - Y * s, y + X * s + Y * c]; };
    const V = []; for (let i = 0; i < list.length - 1; i++) { const p = tip(list[i], .82), q = tip(list[i + 1], .82); V.push([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 1]); }
    g.s('ink', [...list.map(l => [l[0], l[1], 1]), [...tip(list[list.length - 1], .7), 1], ...V.slice().reverse(), [...tip(list[0], .7), 1]], { cut: 'x90', t: .2, lead: 4, hexFn: glow(.06) });
    V.forEach((v, i) => { const m = [(list[i][0] + list[i + 1][0]) / 2, (list[i][1] + list[i + 1][1]) / 2], l = Math.hypot(v[0] - m[0], v[1] - m[1]), u = [(v[0] - m[0]) / l, (v[1] - m[1]) / l], e = o.near ? 52 : 40; pinnacle(g, m[0], m[1], v[0] + u[0] * e, v[1] + u[1] * e, o.near ? 6.5 : 5, o.near ? .52 : .34); });
    list.forEach((l, i) => lancet(g, ...l, Object.assign({ idx: i }, o)));
  };
  /* 水晶爪、棘刺：一亮一暗兩個切面，b 為彎度 */
  const blade = (g, x0, y0, x1, y1, w, b, c, t, o) => {
    const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy), nx = -dy / l, ny = dx / l, A = [], B = [], M = [], n = 4;
    for (let i = 0; i <= n; i++) { const k = i / n, e = Math.sin(k * Math.PI) * b, h = w * Math.pow(1 - k, .8), px = x0 + dx * k + nx * e, py = y0 + dy * k + ny * e; A.push([px - nx * h, py - ny * h]); B.push([px + nx * h, py + ny * h]); M.push([px + nx * h * .15, py + ny * h * .15]); }
    return mesh(g, A.concat(B.slice(0, -1).reverse()), [[A.concat(M.slice(0, -1).reverse()), c, t + .14], [M.concat(B.slice(0, -1).reverse()), c, t - .14]], Object.assign({ lead: 3.2, inner: 1.5, jit: .03 }, o));
  };
  /* 腳趾與爪：由遠到近畫，近的壓在遠的上面 */
  const toes = (g, list, off) => { for (const [x, y, s] of list) g.at(x, y, { s }, g => { g.s('ink', '-22,0! -26,-34 -4,-54 26,-46 50,-18 54,0!', { cut: 'v2', hexFn: glow(off), t: .52, lead: 4.2 }); blade(g, 40, -20, 98, 0, 16, -9, 'claw', .64, { glow: .1 }); }); };
  /* 有節的角 */
  const horn = (g, path, w, n, t) => { const c = walk(path, n), L = [], Q = [], cells = [], e = c[n]; for (let i = 0; i < n; i++) { const p = c[i], h = w * Math.pow(1 - i / n, .85); L.push([p.x + p.ty * h, p.y - p.tx * h]); Q.push([p.x - p.ty * h, p.y + p.tx * h]); } const T = [e.x, e.y]; for (let i = 0; i < n; i++) { const m0 = [lerp(L[i][0], Q[i][0], .42), lerp(L[i][1], Q[i][1], .42)], last = i === n - 1, m1 = last ? T : [lerp(L[i + 1][0], Q[i + 1][0], .42), lerp(L[i + 1][1], Q[i + 1][1], .42)], k = i % 2; cells.push([last ? [L[i], T, m0] : [L[i], L[i + 1], m1, m0], k ? 'gold' : 'claw', t + .12], [last ? [m0, T, Q[i]] : [m0, m1, Q[i + 1], Q[i]], k ? 'gold' : 'claw', t - .12]); } return mesh(g, L.concat([T], Q.reverse()), cells, { lead: 4.2, inner: 1.7, jit: .04, glow: .06 }); };
  /* 漂浮的碎玻璃 */
  const drift = (g, list) => { for (const [x, y, s, k] of list) { const a = g.R.range(0, 6.28), p = []; for (let i = 0; i < 4; i++) { const b = a + i * TAU / 4 + g.R.range(-.35, .35), r = s * (i & 1 ? .55 : 1.1); p.push([x + Math.cos(b) * r, y + Math.sin(b) * r, 1]); } g.s('ink', p, { cut: s > 15 ? 'v2' : '0', hexFn: () => spec(k), lead: 2.6, t: .62, glow: .35 }); } };
  const facet = (off, c) => Object.assign({ hexFn: glow(off), lead: 5 }, c);

  G.figure('vitrail', {
    w: 1150, h: 1040, gy: 1010, top: 14, rig: 'beast', crop: [776, 146, 360, 360],
    idle: { root: { dy: 0, sp: .8 }, body: { r: .5, sp: .8, sy: .008 }, neck: { r: 1.7, sp: .8, ph: .5 }, head: { r: 2.2, sp: .8, ph: 1.3 }, jaw: { r: 2.6, sp: .8, ph: 2.1 }, breath: { r: 14, sx: .22, sy: .22, sp: 2.6 }, tail: { r: 2.6, sp: .9, ph: 1 }, wingF: { r: 2, sp: .8 }, wingB: { r: -2, sp: .8 }, legFB: { r: 2.4, sp: .8, ph: .9 }, core: { r: 5, sp: .5, sx: .025, sy: .025 }, rays: { r: 1.4, sp: .35, sx: .035, sy: .035 }, shardA: { r: 6, dy: 9, sp: 1.1 }, shardB: { r: 2.5, dy: -8, sp: .9, ph: 1 }, shardC: { r: 3, dx: -5, dy: -7, sp: 1, ph: 2 } },
    acts: {
      /* 長頸後仰，再整條甩出去咬合 */
      attack: { hit: .5, dur: 1.15, keys: [[0, {}], [.36, { root: [-34, 4, -4, 1, 1.01], neck: [-17, -14, 4], head: [-9], jaw: [13], wingF: [-7], wingB: [6], legFB: [-16], tail: [7] }], [.5, { root: [74, 4, 6, 1.02, .98], neck: [19, 34, 6], head: [2, 14, 2], jaw: [-25], wingF: [9], wingB: [-7], legFB: [18], tail: [-9], breath: [0, 0, 0, .2, .2] }], [.68, { root: [68, 4, 5], neck: [17, 30, 6], head: [4, 10, 2], jaw: [-20], wingF: [6], wingB: [-4], legFB: [14], tail: [-6] }], [1, {}]] },
      /* 揚翼起身，前爪由上往下撕開 */
      heavy: { hit: .55, dur: 1.4, keys: [[0, {}], [.4, { root: [-40, 4, -9, 1, 1.03], neck: [-10], head: [-6], jaw: [8], wingF: [-12, 0, -8], wingB: [10, 0, -8], legFB: [-74, 0, -20], tail: [10] }], [.55, { root: [92, 10, 10, 1.03, .96], neck: [9, 10, 0], head: [6], jaw: [6], wingF: [15], wingB: [-12], legFB: [44, 26, 16], tail: [-14], core: [0, 0, 0, 1.15, 1.15] }], [.75, { root: [86, 10, 9, 1.02, .97], neck: [8, 8, 0], head: [5], jaw: [2], wingF: [10], wingB: [-8], legFB: [40, 22, 14], tail: [-9] }], [1, {}]] },
      /* 轉過身，整條尾巴甩過去 */
      tail: { hit: .5, dur: 1.5, keys: [[0, {}], [.22, { root: [-30, 10, -6, 1, .96], neck: [-8], head: [8], wingF: [8], wingB: [-6], legFB: [-14], tail: [-14] }], [.36, { root: [10, 0, 3, -1, 1], neck: [10], head: [-6], wingF: [-8], wingB: [8], tail: [128, 0, 0, 1.5, -1.5] }], [.5, { root: [60, 6, -4, -1.02, .98], neck: [16], head: [-14], jaw: [8], wingF: [-14], wingB: [12], tail: [66, 0, 0, 1.75, -1.75], legFB: [20] }], [.66, { root: [56, 6, -3, -1.01, .99], neck: [14], head: [-12], jaw: [6], wingF: [-10], wingB: [9], tail: [54, 0, 0, 1.7, -1.7], legFB: [16] }], [.82, { root: [10, 0, 0, 1, 1], tail: [-10, 0, 0, 1.06, 1.06] }], [1, {}]] },
      /* 花窗亮起，光從喉中噴出 */
      cast: { hit: .52, dur: 1.45, keys: [[0, {}], [.4, { root: [-20, 0, -5, 1, 1.02], neck: [-13, -10, 0], head: [-13], jaw: [-14], wingF: [-11, 0, -6, 1.05, 1.05], wingB: [9, 0, -6, 1.05, 1.05], core: [20, 0, 0, 1.22, 1.22], rays: [0, 0, 0, 1.1, 1.1], breath: [40, 0, 0, 1.6, 1.6], tail: [8], legFB: [-10] }], [.52, { root: [28, 0, 5, 1.02, .99], neck: [13, 16, 4], head: [6, 8, 0], jaw: [13], wingF: [7, 0, 0, 1.02, 1.02], wingB: [-6, 0, 0, 1.02, 1.02], core: [60, 0, 0, 1.3, 1.3], rays: [5, 0, 0, 1.3, 1.3], breath: [120, 46, 8, 6.8, 6.8], tail: [-8], legFB: [12] }], [.76, { root: [24, 0, 4, 1.01, 1], neck: [11, 14, 4], head: [5, 6, 0], jaw: [11], wingF: [4], wingB: [-3], core: [80, 0, 0, 1.16, 1.16], rays: [7, 0, 0, 1.18, 1.18], breath: [190, 46, 8, 5.2, 5.2], tail: [-5], legFB: [9] }], [1, {}]] },
      /* 全翼展開的咆哮 */
      buff: { hit: .46, dur: 1.35, keys: [[0, {}], [.2, { root: [0, 10, 0, 1.02, .97], neck: [8], head: [8], jaw: [-12], wingF: [8], wingB: [-6] }], [.46, { root: [0, -4, -4, 1.01, 1.03], neck: [-12], head: [-20], jaw: [14], wingF: [-13, -6, -8, 1.06, 1.06], wingB: [11, 6, -8, 1.06, 1.06], core: [40, 0, 0, 1.34, 1.34], rays: [4, 0, 0, 1.36, 1.36], breath: [60, 10, -4, 2.6, 2.6], legFB: [-18], tail: [14] }], [.76, { root: [0, -3, -3, 1.01, 1.02], neck: [-11], head: [-18], jaw: [12], wingF: [-11, -4, -6, 1.04, 1.04], wingB: [9, 4, -6, 1.04, 1.04], core: [60, 0, 0, 1.18, 1.18], rays: [6, 0, 0, 1.22, 1.22], breath: [90, 8, -4, 2.2, 2.2], legFB: [-15], tail: [10] }], [1, {}]] },
      hurt: { hit: .1, dur: .6, keys: [[0, {}], [.18, { root: [-30, 2, -5], neck: [-12], head: [14, -6, 4], jaw: [10], wingF: [8], wingB: [-7], legFB: [-14], tail: [-10], core: [0, 0, 0, .9, .9], rays: [0, 0, 0, .8, .8] }], [.5, { root: [-16, 0, -2], neck: [-5], head: [6], wingF: [3], wingB: [-3] }], [1, {}]] },
      down: { hit: .5, dur: 1.5, keys: [[0, {}], [.4, { root: [-20, 16, -7, 1.02, .95], neck: [-16], head: [-14], jaw: [12], wingF: [-10], wingB: [9], tail: [12] }], [1, { root: [-10, 34, 3, 1.05, .84], neck: [36, 0, 34], head: [22], jaw: [-16], wingF: [-26, 0, 30], wingB: [24, 0, 30], legFB: [50, -10, 30], tail: [-10], core: [0, 0, 0, .8, .8], rays: [0, 0, 0, .05, .05], breath: [0, 0, 0, .1, .1] }]] }
    },
    pal: { gold: '#e2b04c', ink: '#2a1c58', light: '#fff6d8', claw: '#fff0cc', mouth: '#7a0f2c', ice: '#c4ecff', night: '#120c2a' },
    parts: [
      { id: 'wingB', pv: [640, 540], par: 'body', draw(g) {
        wing(g, [[672, 476, 27, 22, 46, 330, 12], [640, 482, 14, 24, 52, 388, 10], [606, 490, 1, 24, 52, 412, 2], [576, 500, -11, 22, 48, 396, -8]], { tt: -.13 });
        serpent(g, '600,600 632,540 684,474', [44, 38, 26], 4, 1, () => [glow(.05), .34]);
      } },
      { id: 'tail', pv: [320, 900], par: 'body', draw(g) {
        const path = '340,884 262,950 158,968 76,908 62,800 112,716 168,664 166,600', W = [66, 56, 44, 33, 25, 19, 14, 9], c = walk(path, 26), w = k => { const x = k * 7, i = Math.min(6, Math.floor(x)); return lerp(W[i], W[i + 1], x - i); };
        lancet(g, 166, 612, -34, 6, 17, 92, -26, { plain: 1, d: 6, n: 7, cut: 'h3', lead: 3.6, cf: () => () => spec(.86) }); lancet(g, 168, 612, 34, 6, 17, 92, 26, { plain: 1, d: 6, n: 7, cut: 'h3', lead: 3.6, cf: () => () => spec(.86) }); lancet(g, 167, 616, 0, 8, 22, 136, 0, { plain: 1, d: 7, n: 9, cut: 'h4', lead: 3.8, cf: () => () => spec(.96) });
        for (let i = 3; i < 25; i += 2) { const p = c[i], h = w(p.k), nx = -p.ty, ny = p.tx, L = 52 - i; blade(g, p.x + nx * h * .8, p.y + ny * h * .8, p.x + nx * (h + L) + p.tx * 24, p.y + ny * (h + L) + p.ty * 24, 14 - i * .3, -4, i % 4 === 3 ? 'gold' : spec(.5 + p.k * .42), .54); }
        serpent(g, path, W, 15, 2, (k, r) => [(x, y, R) => spec(.36 + k * .62 + R.range(-.02, .02)), .56 - Math.abs(r - .2) * .22], { lead: 5 });
        g.circle('gold', 167, 606, 15, { n: 10, lead: 3.4, t: .56 });
      } },
      { id: 'shardA', pv: [120, 600], par: 'tail', draw(g) { drift(g, [[88, 512, 15, .95], [34, 474, 21, .84], [66, 640, 22, .92], [104, 560, 13, .8], [250, 610, 17, .98], [226, 676, 11, .72], [40, 566, 10, .98], [282, 556, 9, .6]]); } },
      { id: 'shardC', pv: [60, 240], par: 'wingF', draw(g) { drift(g, [[24, 176, 17, .98], [58, 112, 11, .9], [10, 402, 12, .82], [128, 44, 13, .96], [92, 74, 8, .86], [12, 120, 9, .92], [452, 60, 10, .8], [462, 100, 15, .7]]); } },
      { id: 'shardB', pv: [200, 740], par: 'root', draw(g) { drift(g, [[176, 786, 15, .66], [14, 716, 11, .86], [222, 736, 9, .9], [136, 850, 11, .56], [30, 988, 12, .7], [730, 960, 12, .42], [786, 900, 16, .3], [836, 968, 10, .55]]); } },
      { id: 'legBB', pv: [470, 860], par: 'root', draw(g) { g.s('ink', '500,880 600,880 640,950 690,1000! 520,1006! 500,950', facet(.04, { cut: 'x44', t: .3 })); for (const x of [630, 660, 686]) blade(g, x - 4, 988, x + 30, 1009, 10, -4, 'claw', .4); } },
      { id: 'legFB', pv: [690, 640], par: 'body', draw(g) {
        blade(g, 780, 782, 768, 872, 17, 10, 'gold', .46);
        g.s('ink', '640,580 712,592 786,682 818,750 776,800 706,760 650,700', facet(0, { cut: `r5@640,600+x56`, t: .42 }));
        g.s('ink', '750,760 768,804 824,790 892,722 910,676 872,644 822,676', facet(.02, { cut: 'a40:3+x50', t: .48 }));
        strip(g, '852,634 880,668 916,706', '838,652 866,690 900,724', 5, i => ['gold', .5 + (i % 2 ? .08 : -.04)], { lead: 3.6 });
        const F = [[884, 652, 938, 604, 984, 590], [896, 672, 962, 652, 1010, 660], [894, 694, 954, 706, 992, 734], [874, 706, 906, 752, 916, 790]];
        for (const [a, b, c, d, e, f] of F) { const u = Math.atan2(d - b, c - a), v = Math.atan2(f - d, e - c), S = (x0, y0, x1, y1, w, A) => { const nx = -Math.sin(A) * w, ny = Math.cos(A) * w; g.s('ink', [[x0 - nx, y0 - ny, 0], [lerp(x0, x1, .5) - nx * 1.05, lerp(y0, y1, .5) - ny * 1.05, 0], [x1 - nx * .8, y1 - ny * .8, 0], [x1 + Math.cos(A) * 6, y1 + Math.sin(A) * 6, 0], [x1 + nx * .8, y1 + ny * .8, 0], [x0 + nx, y0 + ny, 0]], facet(.04, { cut: 'v2', t: .54, lead: 3.8 })); }; blade(g, e, f, e + Math.cos(v + .22) * 82, f + Math.sin(v + .22) * 82, 14, -12, 'claw', .58, { glow: .15 }); S(c, d, e, f, 13, v); S(a, b, c, d, 17, u); }
        g.s('ink', '856,664 888,640 914,664 912,700 884,722 858,704', facet(.05, { cut: 'x30', t: .56, lead: 4.2 }));
      } },
      { id: 'neck', pv: [610, 580], par: 'body', draw(g) {
        const path = '586,640 664,590 748,520 780,424 796,346 856,306', W = [104, 92, 72, 58, 48, 46], c = walk(path, 24);
        for (let i = 3; i < 23; i += 2) { const p = c[i], x = p.k * 5, j = Math.min(4, Math.floor(x)), h = lerp(W[j], W[j + 1], x - j), nx = p.ty, ny = -p.tx, L = 74 - Math.abs(i - 13) * 2.6; blade(g, p.x + nx * h * .82, p.y + ny * h * .82, p.x + nx * (h + L) - p.tx * 34, p.y + ny * (h + L) - p.ty * 34, 16, 5, i % 4 === 3 ? 'gold' : spec(.2 + p.k * .5), .54); }
        serpent(g, path, W, 13, 3, (k, r) => [(x, y, R) => spec(.16 + k * .56 + R.range(-.025, .025)), .54 - Math.abs(r + .1) * .24], { belly: .5, plate: (k, i) => [spec(.13 + k * .1), .56 - (i % 2 ? .09 : 0) + k * .06], lead: 5.4 });
      } },
      { id: 'body', pv: [480, 860], par: 'root', draw(g) {
        for (const [x, y, k] of [[404, 596, .3], [356, 644, .4], [312, 700, .46], [272, 764, .54], [244, 834, .6]]) blade(g, x, y + 14, x - 74, y - 46, 17, 8, k === .4 || k === .54 ? 'gold' : spec(k), .52);
        g.s('ink', '222,900 236,800 300,696 384,606 452,548 530,512 640,522 720,596 734,684 710,796 664,896 584,966 430,980 306,968', facet(0, { cut: `r16@${CX},${CY}+x80`, t: .43, vol: 1, lead: 5.4, shade: (x, y) => .13 - Math.hypot(x - CX, y - CY) / 1900 }));
        g.ink('330,716 384,756 402,840', 5, { taper: 'end' }); g.ink('292,770 340,800 356,880', 5, { taper: 'end' });
        /* 腹甲：中央有稜的 V 形板 */
        const A = walk('528,742 548,824 532,900 484,964', 7), B = walk('612,770 626,846 602,922 536,984', 7), C = walk('690,730 700,820 668,900 588,966', 7), q = p => [p.x, p.y], cells = [];
        for (let i = 0; i < 7; i++) { const c = spec(.17 + i * .042), t = .5 - (i % 2 ? .08 : 0) - i * .012; cells.push([[q(A[i]), q(B[i]), q(B[i + 1]), q(A[i + 1])], c, t + .06], [[q(B[i]), q(C[i]), q(C[i + 1]), q(B[i + 1])], c, t - .1]); }
        mesh(g, A.map(q).concat([q(B[7])], C.map(q).reverse(), [q(B[0])]), cells, { lead: 4.6, inner: 2.2 });
        /* 頸甲 */
        strip(g, '452,556 530,508 646,518 734,592', '470,592 540,548 640,556 712,622', 9, i => ['gold', .5 + (i % 2 ? .1 : -.02)], { lead: 4.6 }); for (const [x, y] of [[512, 541], [592, 530], [668, 554]]) g.gem('light', x, y, 12, { lead: 2.2, glow: .6 });
      } },
      { id: 'core', pv: [CX, CY], par: 'body', draw(g) { g.at(CX, CY, { sx: .95, r: 4 }, g => rose(g, 108, 12, { bg: .7, pearl: [.1, .82], pane: [.36, .2], eye: .1, gl: 1, ring: 20, t: .58 })); } },
      { id: 'wingF', pv: [450, 600], par: 'body', z: 8.5, draw(g) {
        wing(g, [[202, 420, -62, 18, 36, 190, -10], [226, 430, -43, 24, 50, 300, -14], [256, 446, -26, 26, 57, 396, -14], [296, 468, -11, 28, 60, 446, -10], [338, 492, 3, 28, 60, 450, 4], [382, 514, 16, 26, 56, 410, 14], [424, 530, 29, 24, 48, 336, 18]], { near: 1 });
      } },
      { id: 'wingArm', pv: [450, 600], par: 'wingF', z: 8.6, draw(g) {
        blade(g, 206, 424, 92, 470, 18, 18, 'claw', .56, { glow: .1 }); blade(g, 330, 512, 300, 590, 17, -8, 'gold', .5);
        serpent(g, '486,640 414,566 312,496 208,426', [66, 50, 38, 32], 8, 2, (k, r) => [(x, y, R) => spec(.18 + k * .32 + R.range(-.02, .02)), .5 + r * .1 - Math.abs(r) * .1], { lead: 5.2 });
        strip(g, '356,482 330,512 316,546', '336,466 310,494 290,532', 4, i => ['gold', .5 + (i % 2 ? .1 : 0)], { lead: 3.8 });
        g.circle('gold', 208, 424, 44, { n: 14, cut: 'r10@208,424', lead: 4.8, t: .52 }); roundel(g, 208, 424, 33, 6, glow, .2);
      } },
      { id: 'legBF', pv: [330, 830], par: 'root', draw(g) {
        toes(g, [[392, 1010, 1], [352, 1010, 1], [312, 1010, 1.04]], .06);
        g.s('ink', '216,1010! 208,966 246,934 336,934 396,960 372,984 346,1010!', facet(.07, { cut: 'v3', t: .4, lead: 4.8 }));
        const h = g.s('ink', '198,936 202,824 258,736 346,708 428,758 454,858 414,938 316,972', facet(.02, { cut: `r7@${CX},${CY}+x70`, t: .42, lead: 5.4 }));
        g.on(h, g => g.at(322, 838, { r: 12 }, g => rose(g, 96, 10, { bg: .72, pearl: [.44], pane: [.6, .52], eye: .82, gl: .25, t: .42 })));
      } },
      { id: 'legFF', pv: [452, 650], par: 'body', draw(g) {
        blade(g, 428, 808, 340, 868, 20, -12, 'gold', .5);
        toes(g, [[590, 1010, 1.06], [546, 1010, 1.1], [500, 1010, 1.14]], .05);
        g.s('ink', '430,776 512,770 546,858 548,930 530,984 470,1010! 448,1004! 452,930 428,870', facet(.04, { cut: 'v2+x60', t: .44, lead: 5 }));
        lancet(g, 502, 950, -8, 15, 24, 146, 0, { plain: 1, d: 6, n: 11, cut: 'h4', lead: 4, cf: () => (x, y) => spec(.12 + (950 - y) / 1100) });
        strip(g, '446,940 500,930 556,940', '444,966 500,957 560,968', 5, i => ['gold', .52 + (i % 2 ? .1 : 0)], { lead: 3.8 });
        g.s('ink', '374,690 430,640 516,680 548,760 520,820 458,836 402,790', facet(.03, { cut: `r5@${CX},${CY}+x64`, t: .46, lead: 5.2 }));
        /* 肩甲：一扇扇小拱窗疊成的護肩 */
        [[-96, 128], [16, 124], [-68, 142], [-12, 144], [-40, 150]].forEach(([a, L]) => lancet(g, 462, 722, a, 16, 29, L, 0, { d: 7.5, n: 13, cut: `a${a + 90}:3`, lead: 4.6, cf: () => (x, y) => spec(.44 - Math.hypot(x - 462, y - 722) / 460), plain: 1 }));
        g.circle('gold', 462, 716, 30, { n: 12, cut: 'r8@462,716', lead: 4.4, t: .52 }); g.gem('light', 462, 716, 17, { glow: .9, lead: 2.6 });
      } },
      { id: 'mane', pv: [866, 306], par: 'head', draw(g) {
        const A = [-178, -154, -130, -106, -82, -58, -34];
        A.forEach((a, i) => { if (i) { const b = (a - 12) * RAD; blade(g, HX + Math.sin(b) * 60, HY - Math.cos(b) * 60, HX + Math.sin(b) * 176, HY - Math.cos(b) * 176, 9, 0, 'gold', .46); } });
        A.forEach((a, i) => lancet(g, HX - 4, HY, a, 12, [16, 19, 21, 22, 21, 20, 18][i], [128, 150, 164, 168, 164, 154, 138][i], a > -110 ? -10 : 10, { plain: 1, d: 6.5, n: 11, cut: `a${a + 90}:4`, lead: 4.2, cf: halo, tt: .03 }));
      } },
      { id: 'head', pv: [856, 316], par: 'neck', draw(g) {
        g.at(...HEAD, g => {
          horn(g, '-8,-46 6,-108 -12,-164 -50,-206', 18, 7, .42); horn(g, '-36,-48 -60,-114 -110,-160 -172,-178', 21, 8, .5);
          /* 口腔：光從喉嚨深處湧出 */
          const mo = g.s('mouth', '-60,46 20,40 60,24 108,24! 78,72! 100,126! 40,114 -22,86', { lead: 3.2, t: .4 });
          g.on(mo, g => { const C = [-66, 56], Rr = [0, 52, 92, 128, 166, 210], q = (r, a) => [C[0] + Math.cos(a) * r, C[1] + Math.sin(a) * r], cells = [], N = 7, A = i => -.24 + i / N * .92; for (let j = 0; j < 5; j++) for (let i = 0; i < N; i++) { const r0 = Rr[j], r1 = Rr[j + 1], p = r0 ? [q(r0, A(i)), q(r1, A(i)), q(r1, A(i + 1)), q(r0, A(i + 1))] : [C, q(r1, A(i)), q(r1, A(i + 1))]; cells.push([p, spec([0, .05, .14, .24, .34][j]), .66 - j * .03 + (i % 2 ? .05 : -.05)]); } mesh(g, [C, ...Array.from({ length: N + 1 }, (_, i) => q(210, A(i)))], cells, { lead: 0, inner: 1.6, glow: .5 }); });
          /* 上排牙 */
          for (const [x, y, l, w] of [[174, 14, 50, 11], [146, 20, 28, 9], [120, 10, 26, 8.5], [93, 24, 38, 10], [62, 16, 22, 8], [32, 34, 20, 8]]) blade(g, x, y - 6, x + 2, y + l, w, -4, 'claw', .64, { lead: 2.8 });
          g.s('ink', '-62,58! -92,22 -86,-24 -52,-56 -6,-58 40,-40! 56,-24 90,-34 122,-46 150,-50 178,-34 194,-6! 186,28! 168,16 146,28! 120,18 94,32! 62,22 30,42! -8,48', { cut: 'r8@-10,6+x46', t: .46, lead: 5.6, hexFn: (x, y, R) => spec(.88 - (x - 800) / 1300 + R.range(-.04, .04)) });
          strip(g, '-50,54 -8,46 28,38 60,20 94,28 120,14 146,23 168,11 187,20', '-52,44 -10,36 26,27 60,10 94,18 120,4 146,13 170,1 191,8', 12, i => ['gold', .5 + (i % 2 ? .1 : 0)], { lead: 2.8 });
          /* 鼻樑受光面、鼻孔 */
          g.s('ice', '54,-24! 90,-34 122,-46 150,-50 178,-34 192,-10! 172,-24 148,-34 122,-28 92,-14 64,2!', { cut: 'v5', t: .68, lead: 3.8 });
          for (const [x, y, l] of [[104, -40, 26], [128, -47, 30], [152, -48, 24]]) blade(g, x, y + 5, x - 16, y - l, 8, 3, 'gold', .54, { lead: 2.8 });
          g.s('night', '148,-10! 156,-22 174,-22 182,-12! 168,-13 158,-5', { lead: 2.4 }); g.ink('140,-14 154,-31 182,-22', 4, { taper: 'both' });
          /* 頰甲：往後的刃 */
          for (const [x, y, u, v, c] of [[-64, 14, -150, 6, 'gold'], [-62, 32, -152, 48, 'ink'], [-52, 48, -128, 88, 'gold']]) blade(g, x, y, u, v, 15, 5, c === 'ink' ? spec(.7) : c, .54);
          g.s('ink', '-84,20! -46,2 0,18 34,34! -4,42 -60,60!', { cut: 'x34', t: .5, lead: 4.2, hexFn: (x, y, R) => spec(.6 + R.range(-.04, .04)) });
          /* 眼：壓低的眉、細長豎瞳 */
          g.s('night', '-40,-22! 4,-26 50,-4! 34,14 0,17 -30,6', { lead: 3 });
          g.s('ink', '#-26,-4 -4,-15~ 18,-9~ 38,7 14,11~ -10,6~', { lead: 2.4, glow: 1, t: .66, cut: 'r5@8,-1', inner: .8, hexFn: () => spec(.07) }); g.s('night', '#7,-14~ 12.5,-2~ 9,11~ 3,-2~', { lead: 0 }); g.s('light', '-8,-9 -1,-8 -5,-3', { lead: 0, glow: 1, t: 1 });
          g.s('gold', '#-100,-58 -52,-56~ -6,-58~ 44,-42 74,2 40,-10~ 6,-22~ -36,-22~', { cut: 'v5', t: .58, lead: 4.8 }); g.ink('-40,-18 4,-18 40,-4 68,8', 7, { taper: 'end' }); g.gem('mouth', -20, -42, 12, { lead: 2.6, hexFn: () => '#f5304c', glow: .7 });
          horn(g, '-62,-34 -110,-80 -172,-98 -236,-80', 21, 8, .6);
        });
      } },
      { id: 'jaw', pv: [848, 342], par: 'head', z: 14.5, draw(g) {
        g.at(...HEAD, g => {
          for (const [x, y, u, v, c] of [[60, 146, 26, 192, spec(.8)], [106, 158, 78, 208, 'gold'], [148, 158, 132, 206, spec(.9)]]) blade(g, x, y, u, v, 12, 6, c, .5);
          g.s('ink', '-24,80 30,84 70,72 104,82 136,66! 124,98 84,106 40,118 -10,100', { cut: 'v4', lead: 3, t: .5, hexFn: () => spec(.38), glow: .3 });
          for (const [x, y, l, w] of [[152, 118, 48, 10.5], [126, 128, 28, 9], [99, 132, 24, 8.5], [70, 126, 32, 9], [42, 114, 18, 8]]) blade(g, x, y + 6, x + 3, y - l, w, 4, 'claw', .58, { lead: 2.8 });
          g.s('ink', '-70,44! -22,82 40,112 94,130 134,124 162,106! 174,136 152,166! 108,166 44,150 -14,124 -66,94', { cut: 'r6@-40,60+x50', t: .42, lead: 5.2, hexFn: (x, y, R) => spec(.84 + R.range(-.05, .05)) });
          strip(g, '-46,68 -16,86 40,112 94,130 134,124', '-52,82 -20,100 38,126 94,143 140,136', 9, i => ['gold', .46 + (i % 2 ? .1 : 0)], { lead: 2.8 });
        });
      } },
      { id: 'breath', pv: [962, 380], par: 'head', draw(g) { g.at(962, 380, {}, g => { const st = (r, k, c, o) => g.s(c, Array.from({ length: 16 }, (_, i) => { const a = i / 16 * TAU, q = i & 1 ? r * k : i & 2 ? r * .62 : r; return [Math.cos(a) * q, Math.sin(a) * q, 1]; }), o); st(24, .36, 'ink', { hexFn: () => spec(.1), lead: 1.6, glow: 1, t: .6, a: .9 }); st(15, .4, 'light', { lead: 0, glow: 1, t: .95 }); }); } },
      /* 放射光紋：心臟的白金光往外折射，越遠越冷；墊在最底層 */
      { id: 'rays', pv: [CX, CY], par: 'body', z: -1, draw(g) {
        /* 每道光都是兩頭尖的長針：一長兩短交錯，疊兩層讓光芒往尖端淡去 */
        for (let i = 0; i < 27; i++) {
          const a = (182 + (i + .5) / 27 * 176) * RAD, c = Math.cos(a), s = Math.sin(a), big = i % 3 === 1, lim = Math.min(Math.abs(c) < .01 ? 1e4 : c > 0 ? (1142 - CX) / c : (CX - 8) / -c, (CY - 6) / Math.max(.01, -s)), L = Math.min(lim, (big ? 640 : 500) * g.R.range(.92, 1.08)), w = big ? 12 : 6.5;
          for (let k = 0; k < 2; k++) { const e = L * (1 - k * .16), A = [], Z = [], cells = [], q = (r, u) => [CX + c * r - s * u, CY + s * r + c * u], H = [.5, 1, .78, .42, 0]; for (let j = 0; j <= 4; j++) { const r = lerp(120, e, j / 4), h = w * (1 - k * .5) * H[j]; A.push(q(r, -h)); Z.push(q(r, h)); if (j) cells.push([[A[j - 1], A[j], Z[j], Z[j - 1]], spec(lerp(120, e, (j - .5) / 4) / 700), .66]); } mesh(g, A.concat(Z.slice().reverse()), cells, { lead: 0, inner: 0, jit: 0, a: k ? .2 : .11, glow: .55 }); }
        }
      } }
    ]
  });
})(globalThis.G);
