/* 花窗：尖拱窗、玫瑰窗、英雄聖像窗 */
(function (G) {
  'use strict';
  const Art = G.art, geo = Art.geo;
  /* 尖拱輪廓（等邊拱），d 為內縮量 */
  Art.lancetPts = function (W, H, d) { d = d || 0; const w = W - 2 * d, x0 = d, ys = W * .9, yb = H - d, a = []; a.push([x0, yb, 1], [x0, ys, 1]); const N = 9; for (let i = 1; i <= N; i++) { const t = i / N * Math.PI / 3; a.push([x0 + w - Math.cos(t) * w, ys - Math.sin(t) * w, 1]); } for (let i = N - 1; i >= 0; i--) { const t = i / N * Math.PI / 3; a.push([x0 + Math.cos(t) * w, ys - Math.sin(t) * w, 1]); } a.push([x0 + w, yb, 1]); return a; };
  /* 窗框花邊：沿輪廓排列小玻璃 */
  Art.border = function (g, W, H, d, bw, cols, o) { const A = geo.flatten(Art.lancetPts(W, H, d), true), B = geo.flatten(Art.lancetPts(W, H, d + bw), true); const len = a => { const l = [0]; for (let i = 0; i < a.length; i++) { const p = a[i], q = a[(i + 1) % a.length]; l.push(l[i] + Math.hypot(q[0] - p[0], q[1] - p[1])); } return l; }, la = len(A), lb = len(B); const at = (a, l, t) => { const D = G.mod(t, 1) * l[l.length - 1]; let i = 0; while (i < a.length - 1 && l[i + 1] < D) i++; const p = a[i], q = a[(i + 1) % a.length], k = (D - l[i]) / ((l[i + 1] - l[i]) || 1); return [G.lerp(p[0], q[0], k), G.lerp(p[1], q[1], k), 1]; }; const n = o && o.n || Math.round(la[la.length - 1] / (bw * (Art.clear ? 7 : 1.9))); for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, p = [at(A, la, t0), at(A, la, (t0 + t1) / 2), at(A, la, t1), at(B, lb, t1), at(B, lb, (t0 + t1) / 2), at(B, lb, t0)]; g.s(cols[i % cols.length], p, Object.assign({ cut: '0', lead: 2.6, vol: .3, jit: .16 }, o && o.s)); } };
  const ring = (cx, cy, r0, r1, a0, a1, n) => { const p = [], N = n || 5; for (let i = 0; i <= N; i++) { const a = a0 + (a1 - a0) * i / N; p.push([cx + Math.cos(a) * r1, cy + Math.sin(a) * r1, 1]); } for (let i = N; i >= 0; i--) { const a = a0 + (a1 - a0) * i / N; p.push([cx + Math.cos(a) * r0, cy + Math.sin(a) * r0, 1]); } return p; };
  Art.ringSeg = ring;
  Art.petal = (cx, cy, a, r0, r1, w) => { const c = Math.cos(a), s = Math.sin(a), q = (r, t) => [cx + c * r - s * t, cy + s * r + c * t]; return [[...q(r0, 0), 1], [...q(G.lerp(r0, r1, .45), w), 0], [...q(G.lerp(r0, r1, .85), w * .75), 0], [...q(r1, 0), 1], [...q(G.lerp(r0, r1, .85), -w * .75), 0], [...q(G.lerp(r0, r1, .45), -w), 0]]; };

  /* 地城牆上的窗；pal: 5~6 色，kind: diaper|rays|medal|flow|broken */
  Art.lancet = function (key, pal, kind, S) {
    const W = 220, H = 520;
    return Art.pane('lancet:' + key + ':' + kind, W, H, S || .8, {}, g => {
      const R = g.R, c = pal, clip = g.s(c[0], Art.lancetPts(W, H, 20), { cut: '0', lead: 0 });
      g.on(clip, g => {
        if (kind === 'diaper') { for (let y = -1; y < 13; y++) for (let x = -1; x < 6; x++) { const s = 46, px = x * s + (y & 1 ? s / 2 : 0), py = y * s, i = (x + y * 2 + 30) % 3; g.s(c[i % 2 ? 1 : 0], [[px, py - s * .98, 1], [px + s / 2, py, 1], [px, py + s * .98, 1], [px - s / 2, py, 1]], { cut: '0', lead: 2.6, jit: .2, vol: .1 }); if (i === 0) g.gem(c[3], px, py, 9, { cut: '0', glow: .5 }); } }
        else if (kind === 'rays') { g.s(c[0], [[0, 0, 1], [W, 0, 1], [W, H, 1], [0, H, 1]], { cut: 'r22@110,210+x64', lead: 0, hexFn: (x, y, R) => { const d = Math.hypot(x - 110, y - 210); return d < 70 ? c[3] : d < 150 ? R.pick([c[1], c[2]]) : R.pick([c[0], c[0], c[4]]); } }); for (let i = 0; i < 12; i++) g.s(i % 2 ? c[3] : c[2], Art.petal(110, 210, i / 12 * 6.283, 14, 62, 15), { lead: 2.6, jit: .15 }); g.circle(c[3], 110, 210, 16, { glow: .8, lead: 3 }); }
        else if (kind === 'medal') { g.s(c[0], [[0, 0, 1], [W, 0, 1], [W, H, 1], [0, H, 1]], { cut: 'd34', lead: 0, jit: .2, hexFn: (x, y, R) => R.pick([c[0], c[0], c[4]]) }); for (const cy of [150, 285, 420]) { g.circle(c[3], 110, cy, 66, { n: 16, cut: '0' }); g.circle(c[1], 110, cy, 57, { n: 16, cut: `r16@110,${cy}`, jit: .2 }); for (let i = 0; i < 8; i++) g.s(i % 2 ? c[2] : c[3], Art.petal(110, cy, i / 8 * 6.283 + .39, 8, 48, 14), { lead: 2.4 }); g.circle(c[3], 110, cy, 12, { glow: .8, lead: 2.6 }); } }
        else if (kind === 'spore') {
          g.s(c[0], [[0, 0, 1], [W, 0, 1], [W, H, 1], [0, H, 1]], { cut: 'x40', lead: 0, jit: .2, hexFn: (x, y, R) => { const d = Math.hypot(x - 110, y - 190); return d < 62 ? R.pick([c[3], c[1]]) : d < 130 ? R.pick([c[1], c[0]]) : R.pick([c[0], c[4], c[4]]); } });
          const cap = (x, y, w, col, k) => { const hh = w * .82; g.s(c[3], [[x - w * .13, y - 4, 0], [x + w * .13, y - 4, 0], [x + w * .17, H, 1], [x - w * .2, H, 1]], { cut: 'h34', lead: 3, glow: .28 }); g.s(col, [[x - w, y + 6, 1], [x - w * .82, y - hh * .5, 0], [x, y - hh, 0], [x + w * .82, y - hh * .5, 0], [x + w, y + 6, 1], [x + w * .4, y - 5, 0], [x - w * .4, y - 5, 0]], { cut: `r${k}@${x},${y + 10}`, lead: 3.4, jit: .2, glow: .3 }); for (const [a, b, r] of [[-.46, .32, .13], [.08, .58, .16], [.52, .28, .11]]) g.circle(c[3], x + w * a, y - hh * b, w * r, { n: 9, cut: '0', lead: 2.2, glow: .7 }); };
          cap(158, 262, 54, c[1], 7); cap(58, 330, 50, c[2], 7); cap(130, 404, 62, c[2], 8); for (const [x, y, r] of [[60, 190, 7], [96, 120, 9], [140, 158, 6], [118, 66, 7], [76, 246, 5], [170, 176, 5]]) g.gem(c[3], x, y, r, { cut: '0', glow: .9, lead: 2 });
        }
        else if (kind === 'briar') {
          g.s(c[0], [[0, 0, 1], [W, 0, 1], [W, H, 1], [0, H, 1]], { cut: 'x40', lead: 0, jit: .22, hexFn: (x, y, R) => { const d = Math.hypot(x - 110, y - 150); return d < 80 ? R.pick([c[1], c[1], c[0]]) : d < 170 ? c[0] : R.pick([c[0], c[4], c[4]]); } });
          const X = y => 110 + Math.sin(y * .0185) * 44; for (let y = H; y > 120; y -= 34) g.s(c[2], [[X(y) - 7, y, 0], [X(y) + 7, y, 0], [X(y - 36) + 6, y - 36, 0], [X(y - 36) - 6, y - 36, 0]], { cut: '0', lead: 2.8, jit: .16 }); for (let i = 0; i < 9; i++) { const y = 480 - i * 40, s = i % 2 ? 1 : -1; g.s(c[2], Art.petal(X(y), y, s > 0 ? -.5 : Math.PI + .5, 6, 50, 13), { cut: '0', lead: 2.6, jit: .22 }); }
          for (const [x, y, r] of [[110, 128, 44], [58, 262, 31], [166, 344, 34], [66, 442, 28]]) { for (let k = 0; k < 7; k++) g.s(k % 2 ? c[1] : c[3], Art.petal(x, y, k / 7 * 6.283, r * .3, r, r * .4), { cut: '0', lead: 2.6, jit: .16, glow: .12 }); for (let k = 0; k < 5; k++) g.s(c[1], Art.petal(x, y, k / 5 * 6.283 + .5, r * .1, r * .62, r * .3), { cut: '0', lead: 2.2, jit: .18 }); g.circle(c[3], x, y, r * .22, { n: 8, cut: '0', lead: 2.2, glow: .7 }); }
        }
        else { g.s(c[0], [[0, 0, 1], [W, 0, 1], [W, H, 1], [0, H, 1]], { cut: 'x44', lead: 0, jit: .22, hexFn: (x, y, R) => { const w = Math.sin(y * .018 + x * .03) * 30 + x; return c[Math.floor(G.mod(w / 42 + y * .004, 1) * 5)]; } }); g.s(c[3], '110,120 134,190 118,260 138,330 112,470 96,400 106,320 88,250 100,180', { cut: 'v2+x40', glow: .5 }); }
        if (kind === 'broken' || R.chance(0)) { }
      });
      Art.border(g, W, H, 4, 15, [c[2], c[0], c[1], c[0]]);
    });
  };

  /* 玫瑰窗；lit(i ring, k) 回傳亮度 0~1 */
  Art.rose = function (key, D, S, rings, pal) { return Art.pane('rose:' + key, D, D, S, {}, g => { const c = D / 2; rings(g, c, ring, Art.petal, pal); }); };
})(globalThis.G);
