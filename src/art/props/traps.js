/* 陷阱：地刺、爆裂符文、毒氣口、擺盪巨刃、崩裂坑洞、獸口箭孔、蛛網、爆裂水晶 */
(function (G) {
  'use strict';
  /* ---------- 小工具 ---------- */
  const rad = d => d * Math.PI / 180, lerp = G.lerp, M = Object.assign, TAU = Math.PI * 2;
  const hx = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16));
  const mix = (a, b, t) => { const p = hx(a), q = hx(b); t = Math.round(G.clamp(t, 0, 1) * 8) / 8; return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  /* 受光：離 (x0,y0) 越近越染上光色、越亮 */
  const lit = (cols, lc, x0, y0, r, k) => ({ hexFn: (x, y, R) => mix(Array.isArray(cols) ? R.pick(cols) : cols, lc, Math.max(0, 1 - Math.hypot(x - x0, y - y0) / r) * (k || .7)), shade: (x, y) => Math.max(0, 1 - Math.hypot(x - x0, y - y0) / r) * .2 });
  const arc = (cx, cy, rx, ry, a0, a1, n, s) => Array.from({ length: n + 1 }, (_, i) => { const a = rad(a0 + (a1 - a0) * i / n); return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, s ? 1 : 0]; });
  const seg = (cx, cy, r0, r1, a0, a1, n, ky) => arc(cx, cy, r1, r1 * (ky || 1), a0, a1, n || 3, 1).concat(arc(cx, cy, r0, r0 * (ky || 1), a1, a0, n || 3, 1));
  const petal = (cx, cy, a, r0, r1, w) => { const c = Math.cos(a), s = Math.sin(a), q = (r, t, k) => [cx + c * r - s * t, cy + s * r + c * t, k]; return [q(r0, 0, 1), q(lerp(r0, r1, .45), w, 0), q(lerp(r0, r1, .85), w * .75, 0), q(r1, 0, 1), q(lerp(r0, r1, .85), -w * .75, 0), q(lerp(r0, r1, .45), -w, 0)]; };
  const rect = (x0, y0, x1, y1) => [[x0, y0, 1], [x1, y0, 1], [x1, y1, 1], [x0, y1, 1]];
  /* 柔光面：平塗、沒有稜鏡反光，也不會碎成玻璃片 */
  const wash = (g, path, c, a, glow) => { const q = G.art.geo.flatten(g.pts(path), true); g.ops.push({ k: 'i', poly: q, bb: G.art.geo.bbox(q), col: c, a, glow: glow == null ? .3 : glow, clip: g.clipTo }); };
  const ray = (g, x, y, ang, w0, w1, len, c, a) => { c = mix(c, '#2a1408', .375); a = Math.min(1, a * 1.8); const s = Math.sin(rad(ang)), k = -Math.cos(rad(ang)), q = (d, t) => [x + s * d - k * t, y + k * d + s * t, 1], N = 11, F = i => i > N ? 0 : Math.pow(1 - i / N, 1.7); for (let i = N; i > 0; i--) { const f = i / N, h = lerp(w0, w1, f) / 2; wash(g, [q(0, -w0 / 2), q(0, w0 / 2), q(len * f, h), q(len * f, -h)], c, a * (F(i - .5) - (i < N ? F(i + .5) : 0))); } };
  const halo = (g, x, y, r, c, a, ky) => { const N = Math.max(10, Math.min(24, Math.round(r / 9))), p = hx(c), q = a * 10 / N; for (let i = N; i > 0; i--) { const k = Math.pow(1 - i / (N + .6), .85); wash(g, arc(x, y, r * i / N, r * i / N * (ky || 1), 0, 348, 29), '#' + p.map(v => Math.round(v * k).toString(16).padStart(2, '0')).join(''), Math.min(.9, q * (.17 - .1 * i / N))); } };
  const stud = (g, c, x, y, r, o) => g.circle(c, x, y, r, M({ lead: 1.8, n: 7, t: .66, glow: .1 }, o));
  const tube = (g, c, path, w0, w1, o) => { const q = G.art.geo.flatten(path, false, 8), n = q.length, L = [], R = []; for (let i = 0; i < n; i++) { const a = q[Math.max(0, i - 1)], b = q[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, w = lerp(w0, w1, i / (n - 1)) / 2; L.push([q[i][0] - dy / l * w, q[i][1] + dx / l * w, 1]); R.push([q[i][0] + dy / l * w, q[i][1] - dx / l * w, 1]); } return g.s(c, L.concat(R.reverse()), M({ cut: 'x26', lead: 3 }, o)); };
  /* 葉片與藤蔓 */
  const LEAF = ['#6f9a3c', '#557f34', '#8fb84c'];
  const leaf = (g, x, y, a, k, c) => { g.s(c || LEAF, petal(x, y, a, 0, k, k * .4), { lead: 2.2, t: .54, vol: .5 }); g.ink([[x, y, 0], [x + Math.cos(a) * k * .8, y + Math.sin(a) * k * .8, 0]], 1.5, { a: .6 }); };
  const ivy = (g, path, n, s, c) => { const q = G.art.geo.flatten(path, false, 6), L = q.length; g.ink(path, 4, { c: '#3a5426', a: 1, taper: 'end' }); for (let i = 0; i < n; i++) { const t = (i + .6) / n, j = Math.min(L - 2, Math.floor(t * (L - 1))), a = Math.atan2(q[j + 1][1] - q[j][1], q[j + 1][0] - q[j][0]) + (i & 1 ? 1 : -1) * g.R.range(.6, 1.15); leaf(g, q[j][0], q[j][1], a, s * (1.15 - t * .45) * g.R.range(.88, 1.15), c); } };
  const RUNE = ['0,10 0,-10|0,-10 7,-4|0,-2 7,4', '-5,10 -5,-10 5,0 -5,3', '0,10 0,-10|-7,-3 0,-10 7,-3', '-6,10 -6,-10|6,10 6,-10|-6,-4 6,4', '0,10 0,-10|0,0 7,-7|0,0 7,7', '-5,-10 5,-3 -5,4 5,10', '0,-10 7,0 0,10 -7,0 0,-10', '-6,10 0,-10 6,10|-3,2 3,2', '0,10 0,-10|-6,-8 6,8', '-6,-10 6,10|6,-10 -6,10', '-5,10 -5,-10 6,-5 -5,0 6,10', '0,10 0,-2|-7,-10 0,-2 7,-10'];
  const rune = (g, i, x, y, s, c, r, w, a, sy) => g.at(x, y, { sx: s, sy: s * (sy || 1), r: r || 0 }, g => RUNE[i % RUNE.length].split('|').forEach(p => g.ink('#' + p, w || 3, { c, glow: 1, a: a || 1, taper: 'none' })));
  const star = (g, x, y, r, c, a) => g.s(c, [[x, y - r, 1], [x + r * .16, y - r * .16, 1], [x + r, y, 1], [x + r * .16, y + r * .16, 1], [x, y + r, 1], [x - r * .16, y + r * .16, 1], [x - r, y, 1], [x - r * .16, y - r * .16, 1]], { lead: 0, glow: 1, t: .75, vol: 0, a: a || 1 });
  /* 地面石板：把橢圓範圍切成透視磚，keep(x,y) 決定要不要畫 */
  const slabs = (g, cx, cy, W, H, rows, n, c, o, keep) => { for (let r = 0; r < rows; r++) { const v0 = r / rows, v1 = (r + 1) / rows, y0 = cy - H / 2 + H * Math.pow(v0, 1.25), y1 = cy - H / 2 + H * Math.pow(v1, 1.25), k0 = lerp(.72, 1, v0), k1 = lerp(.72, 1, v1), off = r & 1 ? .5 : 0; for (let i = -1; i < n; i++) { const u0 = Math.max(0, (i + off) / n), u1 = Math.min(1, (i + 1 + off) / n); if (u1 - u0 < .04) continue; const P = [[cx + (u0 - .5) * W * k0, y0, 1], [cx + (u1 - .5) * W * k0, y0, 1], [cx + (u1 - .5) * W * k1, y1, 1], [cx + (u0 - .5) * W * k1, y1, 1]]; if (keep && !keep((P[0][0] + P[2][0]) / 2, (y0 + y1) / 2, r, i)) continue; g.s(c, P, M({ lead: 3.2, vol: .3, jit: .14, t: .5, cut: g.R.chance(.25) ? 'x40' : '0' }, o)); } } };
  const STONE = ['#78819c', '#6b7492', '#878fa9'], STONE2 = ['#4c546d', '#565f7b', '#454c64'], GOLD = ['#e8a92e', '#f6c148', '#d9962a'], WOOD = ['#7a5230', '#8c6038', '#6a4526'], WOOD2 = ['#55381f', '#4a301c'], IRON = ['#5f6b87', '#6f7c9b', '#525d78'], STEEL = ['#7a94b6', '#6682a6', '#8ea6c4'];

  /* ================= 地刺：半伸出的鋼刺 ================= */
  G.figure('p_trap_spikes', {
    w: 620, h: 300, gy: 270, top: 60, rig: 'static', crop: [200, 40, 220, 220],
    idle: { back: { dy: 5, sp: 1.4, ph: .8 }, front: { dy: 6, sp: 1.4 }, root: { sq: 0, sp: 1 } },
    parts: [
      { id: 'plate', pv: [310, 220], par: 'root', draw(g) {
        halo(g, 310, 168, 236, '#ff4a3a', .9, .42); const L = lit(STONE, '#ff7a5a', 310, 210, 230, .45); slabs(g, 310, 214, 596, 128, 4, 6, STONE, L, (x, y) => !(Math.abs(x - 310) < 216 && y > 166 && y < 262));
        /* 凹陷的機關底盤，縫隙透著紅光 */
        g.s('#1c0c14', '#118,168 502,168 548,264 72,264', { lead: 4.6, t: .4, cut: 'x60', glow: .1, hexFn: (x, y, R) => R.pick(['#2a0e18', '#1c0c14', '#3a121a']) }); g.s(IRON, '#110,160 510,160 516,172 104,172', { cut: 'v9', lead: 3.4, t: .56 }); for (const k of [-1, 1]) g.s(IRON, [[310 + k * 194, 166, 1], [310 + k * 208, 166, 1], [310 + k * 256, 268, 1], [310 + k * 236, 268, 1]], { cut: 'h4', lead: 3.4, t: .52 });
        halo(g, 310, 216, 210, '#ff3a1a', 1, .24);
      } },
      { id: 'back', pv: [310, 190], par: 'root', draw(g) { const L = lit(STEEL, '#ff8a5a', 310, 250, 170, .7); for (let i = 0; i < 6; i++) { const x = 310 + (i - 2.5) * 62, h = [92, 112, 100, 118, 96, 106][i]; spike(g, x, 187, 15, h, L); } for (let i = 0; i < 5; i++) { const x = 344 + (i - 2.5) * 67.3, h = [128, 146, 136, 150, 126][i]; spike(g, x, 213, 17, h, L, i === 2 ? { blood: 1 } : null); } } },
      { id: 'front', pv: [310, 240], par: 'root', draw(g) { const L = lit(STEEL, '#ff8a5a', 310, 290, 150, .7); for (let i = 0; i < 6; i++) { const x = 310 + (i - 2.5) * 72.5, h = [140, 168, 154, 172, 150, 162][i]; spike(g, x, 241, 19, h, L, i === 1 ? { shield: 1, d: 3 } : i === 4 ? { blood: 1, d: -4 } : null); } } },
      { id: 'rim', pv: [310, 270], par: 'root', draw(g) {
        g.s(IRON, '#70,260 550,260 562,280 58,280', { cut: 'v11', lead: 4, t: .5 }); for (let i = 0; i < 9; i++) stud(g, '#ffb09a', 92 + i * 54.5, 270, 4.4); g.s(STONE, '#52,280 176,280 170,296 40,296', M({ cut: 'v2', lead: 3.4, t: .5 }, null)); g.s(STONE, '#178,280 330,280 332,298 172,296', { cut: 'v2', lead: 3.4, t: .54 }); g.s(STONE, '#332,280 470,280 474,296 334,298', { cut: 'v2', lead: 3.4, t: .5 }); g.s(STONE, '#472,280 566,280 580,296 476,296', { cut: 'v2', lead: 3.4, t: .54 });
        /* 前人的頭骨 */
        g.s('#e6dabc', '486,268! 482,250 496,238 514,240 522,254 516,268!', { cut: 'x14', lead: 3, t: .56 }); g.circle('#1a0a12', 496, 255, 4.4, { lead: 0, n: 7 }); g.circle('#1a0a12', 510, 256, 4, { lead: 0, n: 7 });
      } },
    ]
  });
  /* 一根從孔中竄出的鍛造長刺：受光面＋背光面，孔緣前半圈壓在最前面 */
  function spike(g, x, y, w, h, L, o) {
    o = o || {}; const d = o.d == null ? g.R.range(-7, 7) : o.d, hw = f => f < .42 ? lerp(w, w * .6, f / .42) : lerp(w * .6, 0, (f - .42) / .58), P = (f, k, q) => [x + d * f + hw(f) * k, y - h * f, q || 0], tip = [x + d, y - h, 1], foot = [x + w * .2, y + w * .36, 1];
    g.s(STEEL, [P(0, -1, 1), P(.42, -1), tip, P(.42, .16), foot], M({ cut: 'h3', lead: 3.4, t: .6 }, L)); g.s(STEEL, [foot, P(.42, .16), tip, P(.42, 1), P(0, 1, 1)], M({ cut: 'h2', lead: 3.4, t: .36 }, L)); g.ink([P(.04, -.5), P(.42, -.45), P(.86, -.3)], 2.6, { c: '#e2eefb', a: .55, taper: 'end' });
    if (o.blood) g.s(['#c81e3c', '#a81830'], [tip, P(.8, 1), P(.6, 1), P(.5, .62), P(.62, .3), P(.4, .02), P(.6, -.3), P(.5, -.7), P(.64, -1), P(.8, -1)], { cut: 'h2', lead: 2.4, t: .5 });
    g.s(['#ff5a2a', '#ff7a3a'], [...arc(x, y, w * 1.5, w * .62, -8, 188, 10, 1), ...arc(x, y, w * 1.02, w * .3, 188, -8, 10, 1)], { cut: 'v3', lead: 2.6, glow: .85, t: .5, vol: 0 });
    /* 被整根刺穿的圓盾 */
    if (o.shield) { const Y = y - h * .5, X = x + d * .5; g.at(X, Y, { r: -14 }, g => { g.s(WOOD, arc(0, 0, 38, 30, 0, 348, 22), { cut: 'v6', lead: 4, t: .56 }); for (let i = 0; i < 9; i++) g.s(IRON, seg(0, 0, 32, 41, i * 40 + 1, i * 40 + 39, 4, .79), { lead: 2.4, t: .56 }); g.s(GOLD, '#-9,-7 0,-15 9,-7 9,5 0,14 -9,5', { cut: 'x9', lead: 2.6, t: .5 }); g.s('#1a0c10', '-10,4! -4,-7 5,-8 12,1! 6,8 -4,9', { lead: 1.6, t: .3 }); for (const p of ['8,2 20,10 24,20', '-8,4 -18,12 -28,12', '4,-8 10,-18 8,-26']) g.ink(p, 4, { a: 1, taper: 'end' }); }); g.s(STEEL, [P(.5, -.7, 1), tip, P(.5, .16, 1)], M({ lead: 2.8, t: .6 }, L)); g.s(STEEL, [P(.5, .16, 1), tip, P(.5, .7, 1)], M({ lead: 2.8, t: .38 }, L)); }
  }

  /* ================= 爆裂符文圈 ================= */
  G.figure('p_trap_rune', {
    w: 640, h: 330, gy: 296, top: 30, rig: 'static', crop: [200, 80, 240, 240],
    idle: { ring: { sx: .012, sp: 2 }, light: { sy: .07, sp: 2.4 }, orbs: { dy: 9, sp: 1.6 }, root: { sq: 0, sp: 1 } },
    parts: [
      { id: 'floor', pv: [320, 222], par: 'root', draw(g) { halo(g, 320, 192, 296, '#ff5a2a', 1, .36); const L = lit(STONE2, '#ff8a4a', 320, 218, 300, .6); slabs(g, 320, 222, 620, 160, 5, 6, STONE2, L); for (const p of ['320,218 260,196 214,200 160,180', '320,218 392,238 440,232 520,256', '320,218 300,262 330,286 316,302', '320,218 350,184 396,176 430,154']) { g.ink(p, 9, { a: 1, taper: 'end' }); g.ink(p, 5, { c: '#ff9a3a', a: 1, glow: 1, taper: 'end' }); } } },
      { id: 'ring', pv: [320, 218], par: 'root', draw(g) {
        const cx = 320, cy = 218, ky = .29, HOT = ['#ff5a2a', '#ff7a3a', '#f03a22'];
        for (let i = 0; i < 24; i++) g.s(i % 3 ? HOT : ['#ffb84a', '#ffcf6a'], seg(cx, cy, 236, 256, i * 15 + 1, i * 15 + 14, 3, ky), { lead: 2.4, glow: .9, t: .54, vol: 0 }); for (let i = 0; i < 24; i++) g.s(['#7a1a1a', '#8e2220', '#661416'], seg(cx, cy, 186, 233, i * 15 + 7.5, i * 15 + 22.5, 3, ky), { lead: 2.6, glow: .3, t: .5, vol: 0 }); for (let i = 0; i < 12; i++) { const a = rad(i * 30 + 15); rune(g, i + 2, cx + Math.cos(a) * 210, cy + Math.sin(a) * 210 * ky, 1.5, '#ffe9a0', 0, 4, 1, .55); } for (let i = 0; i < 18; i++) g.s(HOT, seg(cx, cy, 172, 183, i * 20 + 1, i * 20 + 19, 3, ky), { lead: 2.2, glow: .9, t: .54, vol: 0 });
        /* 兩枚交疊的三角＋中央怒目 */
        for (const o of [90, 270]) { const P = [0, 1, 2].map(i => [cx + Math.cos(rad(o + i * 120)) * 172, cy + Math.sin(rad(o + i * 120)) * 172 * ky]); for (let i = 0; i < 3; i++) { const a = P[i], b = P[(i + 1) % 3]; g.ink([[...a, 0], [...b, 0]], 9, { a: 1, taper: 'none' }); g.ink([[...a, 0], [...b, 0]], 5, { c: '#ffb84a', a: 1, glow: 1, taper: 'none' }); } }
        for (let i = 0; i < 12; i++) g.s(['#c8281e', '#e0402a'], seg(cx, cy, 52, 84, i * 30 + 2, i * 30 + 28, 3, ky), { lead: 2.2, glow: .6, t: .5, vol: 0 }); g.circle('#ffd24a', cx, cy, 50, { ry: ky * 1.1, n: 16, cut: `r12@${cx},${cy}`, lead: 3, glow: 1, t: .56, vol: 0 }); g.s('#2a0a10', [[cx, cy - 13, 1], [cx + 9, cy, 0], [cx, cy + 13, 1], [cx - 9, cy, 0]], { lead: 0, vol: 0 });
      } },
      { id: 'light', pv: [320, 222], par: 'root', draw(g) { for (let i = 0; i < 11; i++) { const a = rad(180 + i * 18), x = 320 + Math.cos(a) * 246, y = 218 + Math.sin(a) * 246 * .29; ray(g, x, y, (i - 5) * 3, 16, 34, 120 + (i % 3) * 26, i % 2 ? '#ff6a2a' : '#ffb84a', .3); } for (let i = 0; i < 9; i++) { const a = rad(i * 22.5), x = 320 + Math.cos(a) * 246, y = 218 + Math.sin(a) * 246 * .29; ray(g, x, y, Math.cos(a) * 12, 14, 30, 74 + (i % 3) * 18, i % 2 ? '#ff6a2a' : '#ffb84a', .24); } ray(g, 320, 214, 0, 40, 110, 180, '#ffcf6a', .36); } },
      { id: 'orbs', pv: [320, 150], par: 'root', draw(g) { for (const [x, y, s, i] of [[320, 92, 1.9, 9], [214, 124, 1.35, 4], [430, 116, 1.4, 6], [136, 158, 1, 1], [508, 154, 1.05, 11]]) { halo(g, x, y, 26 * s, '#ff8a3a', 1.1); g.at(x, y, {}, g => { rune(g, i, 0, 0, s * 1.25, '#5a1410', 0, 9 * s ** .4); rune(g, i, 0, 0, s * 1.25, '#ffd87a', 0, 4.6 * s ** .4); }); } for (const [x, y, r] of [[262, 78, 7], [382, 66, 8], [176, 98, 5], [470, 88, 6], [90, 126, 5], [556, 118, 5], [300, 48, 5]]) star(g, x, y, r * 1.5, '#ffe9b0'); } },
    ]
  });

  /* ================= 毒氣口 ================= */
  const VEN = ['#5a7a6a', '#4c6a5c', '#6a8c7a'];
  G.figure('p_trap_gas', {
    w: 620, h: 420, gy: 392, top: 16, rig: 'static', crop: [186, 60, 250, 250],
    idle: { fogB: { dx: 9, sx: .03, sp: .8 }, skull: { dy: 7, sx: .02, sp: 1 }, fogF: { dx: -10, sx: .03, sp: .7, ph: 1 }, root: { sq: 0, sp: 1 } },
    parts: [
      { id: 'floor', pv: [310, 392], par: 'root', draw(g) {
        halo(g, 310, 228, 270, '#8aff4a', .75, .6); const L = lit(STONE2, '#a8f06a', 310, 330, 260, .6); slabs(g, 310, 346, 596, 96, 4, 6, STONE2, L);
        /* 銅製蛇口蓋板與格柵 */
        g.s(['#8a9a4a', '#7a8a3e'], arc(310, 344, 150, 40, 0, 360, 24), { cut: 'r16@310,344', lead: 4.6, t: .5 }); g.s('#d8ff8a', arc(310, 342, 118, 29, 0, 360, 22), { cut: 'x40', lead: 3.4, glow: 1, t: .54, vol: 0, hexFn: (x, y, R) => mix('#4ab82a', '#e8ff9a', Math.max(0, 1 - Math.hypot((x - 310) / 118, (y - 342) / 29))) }); for (let i = -4; i <= 4; i++) { const x = 310 + i * 25, h = 29 * Math.sqrt(1 - (i * 25 / 118) ** 2); g.s(IRON, rect(x - 5, 342 - h, x + 5, 342 + h), { cut: 'h2', lead: 3, t: .44 }); } g.s(IRON, '#192,336 428,336 428,348 192,348', { cut: 'v7', lead: 3, t: .5 }); for (let i = 0; i < 12; i++) { const a = rad(i * 30 + 15); stud(g, '#e8f0a8', 310 + Math.cos(a) * 134, 344 + Math.sin(a) * 34, 5); }
      } },
      { id: 'fogB', pv: [310, 340], par: 'root', draw(g) {
        const D = ['#3f8a2c', '#4c9a30', '#357a2a'], C = ['#5cb034', '#6cc23c', '#4fa030'];
        wisp(g, '236,342 176,312 134,262 152,208 112,164 126,118 88,92', 30, 40, D, { a: .56 }); wisp(g, '386,342 446,310 488,258 468,204 510,160 494,110 534,84', 30, 40, D, { a: .56 }); wisp(g, '262,342 206,280 180,214 204,154 172,104 188,58 160,24', 40, 50, C, { a: .5 }); wisp(g, '360,342 416,278 442,212 416,150 450,98 434,54 464,18', 40, 50, C, { a: .5 });
        wisp(g, '310,342 294,262 326,190 298,110 324,58 302,14', 110, 116, C, { a: .46 }); wisp(g, '268,200 250,150 262,104 236,66 246,38', 20, 34, D, { a: .5 }); wisp(g, '356,200 372,148 360,100 386,64 374,32', 20, 34, D, { a: .5 });
      } },
      { id: 'skull', pv: [310, 200], par: 'root', draw(g) {
        /* 毒霧凝成的骷髏：下頜化進煙裡 */
        g.s(['#8ad246', '#76c238', '#a2e05c'], '232,152 240,100 282,68 340,68 382,100 390,154 376,186 358,198! 354,222 336,246! 324,232 310,252! 296,232 282,246! 268,222 264,198! 246,186', { cut: 'x36', lead: 1.6, inner: .9, glow: .16, a: .68, t: .54 }); g.s('#173c16', '250,132! 280,136 304,150! 298,172 272,178 254,162', { lead: 2, a: .92, t: .5, vol: 0 }); g.s('#173c16', '372,132! 342,136 318,150! 324,172 350,178 368,162', { lead: 2, a: .92, t: .5, vol: 0 }); g.ink('240,118 274,124 306,146', 8, { a: .9, taper: 'start' }); g.ink('382,118 348,124 316,146', 8, { a: .9, taper: 'start' });
        for (const x of [280, 342]) { halo(g, x, 156, 22, '#e8ff8a', 1.1); g.circle('#eaffa0', x, 156, 5.4, { lead: 0, n: 8, glow: 1, t: .7 }); } g.s('#173c16', '311,172! 322,192 314,198 311,190! 308,198 300,192', { lead: 1.4, a: .9, vol: 0 }); for (let i = 0; i < 6; i++) g.ink([[278 + i * 13, 206 - Math.abs(i - 2.5), 0], [279 + i * 12.6, 224 + (i % 2) * 5, 0]], 3.8, { c: '#173c16', a: .9, taper: 'end' }); g.ink('264,208 290,203 332,203 358,208', 3.6, { c: '#173c16', a: .85 }); g.ink('252,176 264,188 268,204', 4, { c: '#173c16', a: .6 }); g.ink('370,176 358,188 354,204', 4, { c: '#173c16', a: .6 }); g.ink('288,82 296,98 290,112 300,122', 3, { c: '#173c16', a: .7 });
      } },
      { id: 'snakes', pv: [310, 380], par: 'root', draw(g) {
        /* 兩側噴氣的蛇首 */
        for (const k of [-1, 1]) { const X = x => 310 + k * x; tube(g, VEN, [[X(258), 386, 0], [X(262), 340, 0], [X(236), 306, 0], [X(206), 300, 0]], 30, 26, M({ cut: 's13', lead: 4, t: .5 }, null)); g.s(VEN, [[X(222), 276, 1], [X(196), 270, 0], [X(166), 284, 0], [X(152), 300, 1], [X(182), 304, 0], [X(212), 312, 1], [X(228), 298, 0]], { cut: 'x18', lead: 3.8, t: .56 }); g.s(VEN, [[X(214), 312, 1], [X(184), 312, 0], [X(162), 322, 1], [X(184), 328, 0], [X(216), 328, 1]], { cut: 'v3', lead: 3.4, t: .5 }); g.s('#c8ff6a', [[X(200), 308, 1], [X(172), 304, 0], [X(162), 318, 0], [X(196), 316, 1]], { lead: 1.6, glow: 1, t: .6 }); g.s('#f4f0d0', [[X(164), 300, 1], [X(172), 301, 1], [X(166), 314, 1]], { lead: 1.4 }); g.gem('#ffcf4a', X(194), 286, 6.4, { lead: 1.8 }); g.ink([[X(208), 278, 0], [X(194), 278, 0], [X(180), 286, 0]], 3.6, { taper: 'end' }); }
      } },
      { id: 'fogF', pv: [310, 350], par: 'root', draw(g) {
        const C = ['#7ccc42', '#8edc52', '#66b838'];
        wisp(g, '286,346 262,318 270,282 244,256 252,226 232,214', 40, 34, C, { a: .5 }); wisp(g, '334,346 360,316 350,280 376,252 368,222 390,206', 40, 34, C, { a: .5 }); wisp(g, '310,348 318,314 302,286 314,262 306,240', 46, 30, C, { a: .46 });
        /* 蛇口噴流與沿地面爬行的霧 */
        for (const k of [-1, 1]) { const X = x => 310 + k * x; wisp(g, [[X(160), 312, 0], [X(130), 322, 0], [X(104), 308, 0], [X(78), 318, 0], [X(56), 300, 0]], 8, 30, C, { a: .6 }); wisp(g, [[X(120), 366, 0], [X(170), 372, 0], [X(212), 362, 0], [X(252), 374, 0], [X(292), 366, 0]], 10, 18, C, { a: .36 }); }
        for (const [x, y, r] of [[216, 96, 8], [424, 92, 8], [146, 140, 6], [476, 132, 7], [262, 34, 5], [368, 30, 6], [92, 232, 7], [540, 222, 6], [140, 262, 5], [492, 268, 5]]) { g.circle(['#c0f070', '#a4e058'], x, y, r, { lead: 1.6, n: 10, glow: .6, a: .85, t: .56 }); g.circle('#ffffff', x - r * .3, y - r * .3, r * .26, { lead: 0, n: 6, glow: 1, t: 1 }); }
      } },
    ]
  });
  /* 一縷煙：沿曲線先胖後尖的半透明色帶，中間透出較亮的流紋 */
  function wisp(g, path, w0, wm, c, o) { const q = G.art.geo.flatten(g.pts(path), false, 9), n = q.length, S = [[], []], I = [[], []]; for (let i = 0; i < n; i++) { const a = q[Math.max(0, i - 1)], b = q[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, t = i / (n - 1), w = (w0 * (1 - t) + wm * Math.sin(Math.PI * Math.pow(t, .8))) / 2; for (const [P, m] of [[S, 1], [I, .52]]) { P[0].push([q[i][0] - dy / l * w * m, q[i][1] + dx / l * w * m, 1]); P[1].push([q[i][0] + dy / l * w * m, q[i][1] - dx / l * w * m, 1]); } } const A = o.a; g.s(c, S[0].concat(S[1].reverse()), { cut: 'x46', lead: 1.5, inner: .8, a: A, glow: .14, t: .5, vol: .5 }); g.s(c[1], I[0].concat(I[1].reverse()), { lead: 0, inner: 0, a: A * .5, glow: .16, t: .6, vol: 0 }); g.ink(path, 3.4, { c: '#d4ff96', a: A * .9, glow: .3 }); }
  /* ================= 擺盪巨刃 ================= */
  G.figure('p_trap_blade', {
    w: 640, h: 680, gy: 660, top: 20, rig: 'static', crop: [190, 380, 260, 260],
    idle: { blade: { r: 9, sp: 1.9 }, gear: { r: 22, sp: 1.9 }, root: { sq: 0, sp: 1 } },
    parts: [
      { id: 'frame', pv: [320, 660], par: 'root', draw(g) {
        halo(g, 320, 446, 212, '#ff4a2a', .8); const L = lit(STONE2, '#ff8a5a', 320, 500, 330, .55), LS = lit(STONE, '#ff8a5a', 320, 500, 340, .5);
        /* 兩側石柱：刻著刀痕 */
        for (const k of [-1, 1]) { const X = x => 320 + k * x; for (let i = 0; i < 8; i++) { const y0 = 92 + i * 66, w = i & 1 ? 8 : 0; g.s(STONE2, [[X(226 - w), y0, 1], [X(294), y0, 1], [X(294), y0 + 66, 1], [X(226 - w), y0 + 66, 1]], M({ cut: i & 1 ? 'v2' : '0', lead: 4, t: .52 }, L)); } g.s(STONE, [[X(208), 618, 1], [X(306), 618, 1], [X(312), 660, 1], [X(200), 660, 1]], M({ cut: 'v3', lead: 4, t: .52 }, LS)); for (const [a, b, c, d] of [[222, 452, 252, 470], [222, 480, 262, 494], [220, 520, 248, 534]]) { g.ink([[X(a), b, 0], [X(c), d, 0]], 8, { a: 1, taper: 'end' }); g.ink([[X(a), b, 0], [X(c), d, 0]], 3.4, { c: '#ff8a4a', a: 1, glow: 1, taper: 'end' }); } }
        /* 上方橫樑與軸承 */
        g.s(STONE, '#14,24 626,24 634,96 6,96', M({ cut: 'h2+v7', lead: 4.6, t: .54 }, LS)); g.s(IRON, '#226,18 414,18 414,104 226,104', { cut: 'x44', lead: 4.6, t: .5 }); for (const [x, y] of [[238, 30], [402, 30], [238, 92], [402, 92]]) stud(g, '#c8d0e0', x, y, 5); g.s('#12080e', arc(320, 62, 60, 36, 0, 360, 20), { lead: 3.4, t: .4 }); ivy(g, '40,96 58,140 44,190 66,232', 7, 26); ivy(g, '610,30 588,58 602,96 584,130', 6, 24);
        /* 地上的溝痕 */
        g.s('#1a0c12', '132,650! 230,634 410,634 508,650! 410,664 230,664', { lead: 3.4, t: .4, cut: 'v6' }); g.ink('160,650 320,642 480,650', 5, { c: '#ff6a2a', a: .9, glow: .8 });
      } },
      { id: 'gear', pv: [320, 62], par: 'root', draw(g) { const P = []; for (let i = 0; i < 12; i++) for (const [d, r] of [[-9, 33], [-6, 44], [6, 44], [9, 33]]) P.push([320 + Math.cos(rad(i * 30 + d)) * r, 62 + Math.sin(rad(i * 30 + d)) * r, 1]); g.s(GOLD, P, { cut: 'r12@320,62', lead: 3.6, t: .54 }); g.circle(IRON, 320, 62, 22, { n: 12, cut: 'r6@320,62', lead: 3, t: .56 }); } },
      { id: 'blade', pv: [320, 62], par: 'root', draw(g) {
        const L = lit(STEEL, '#ffb08a', 320, 600, 150, .6);
        /* 刀桿 */
        g.s(IRON, '#308,62 332,62 336,430 304,430', { cut: 'h9', lead: 4.2, t: .56 }); for (const y of [120, 200, 280, 360]) { g.s(GOLD, rect(300, y, 340, y + 16), { cut: 'v3', lead: 3, t: .54 }); for (const k of [-1, 1]) g.s(IRON, [[320 + k * 20, y, 1], [320 + k * 40, y + 8, 1], [320 + k * 20, y + 16, 1]], { lead: 2.8, t: .6 }); }
        /* 新月形巨刃 */
        const HOT = ['#ff4a2a', '#ff6a3a', '#e8301e'], out = [], inn = []; for (let i = 0; i <= 14; i++) { const a = rad(8 + i * 164 / 14); out.push([320 + Math.cos(a) * 178, 420 + Math.sin(a) * 186, i === 0 || i === 14 ? 1 : 0]); inn.push([320 + Math.cos(a) * 160, 420 + Math.sin(a) * 164, 0]); }
        g.s(['#6f86a8', '#5f7698', '#8298b8'], '478,434! 440,466 396,468 352,440 320,432 288,440 244,468 200,466 162,434! 176,520 230,572 320,592 410,572 464,520', M({ cut: 'r15@320,380+x54', lead: 5, t: .5 }, L)); g.s(STEEL, out.concat(inn.slice().reverse()), M({ cut: 'r17@320,420', lead: 4.6, t: .62 }, null)); for (let i = 0; i < 14; i++) { const a = 10 + i * 160 / 14; g.s(HOT, [[320 + Math.cos(rad(a)) * 180, 420 + Math.sin(rad(a)) * 188, 1], [320 + Math.cos(rad(a + 11.4)) * 180, 420 + Math.sin(rad(a + 11.4)) * 188, 1], [320 + Math.cos(rad(a + 11.4)) * 173, 420 + Math.sin(rad(a + 11.4)) * 180, 1], [320 + Math.cos(rad(a)) * 173, 420 + Math.sin(rad(a)) * 180, 1]], { lead: 1.6, glow: 1, t: .56, vol: 0 }); }
        for (const p of ['250,500 262,540 292,566', '390,500 378,540 348,566', '204,484 220,520 244,544', '436,484 420,520 396,544']) g.ink(p, 4, { a: .8 }); for (const [p, w] of [['446,560 432,540 440,522', 7], ['236,590 246,568 236,552', 6]]) { g.ink(p, w, { a: 1, taper: 'end' }); }
        /* 刃心的獸面：怒目與獠牙 */
        g.s(GOLD, '320,392! 356,404 378,440 370,482 344,510 320,520! 296,510 270,482 262,440 284,404', { cut: 'r12@320,456', lead: 4.4, t: .5 }); g.mirror(320, g => { g.s(GOLD, '346,412! 372,392 384,364! 392,404 372,430!', { cut: 'x18', lead: 3.4, t: .56 }); g.s('#1a070c', '328,452! 344,434 364,436! 358,456 340,462', { lead: 2.4, t: .4 }); g.s('#ff5a3a', '333,451! 346,440 359,441! 353,453 342,457', { lead: 0, glow: 1, t: .6 }); g.ink('326,440 344,428 368,428', 6, { taper: 'start' }); g.s('#f4ecd8', '#336,488 346,484 342,506', { lead: 1.8, t: .62 }); }); g.s('#1a070c', '296,480! 320,488 344,480! 336,500 320,506 304,500', { lead: 2.6, t: .4 }); g.s('#1a070c', '#312,466 328,466 320,476', { lead: 1.6, t: .4 }); for (let i = 0; i < 4; i++) g.s('#f4ecd8', `#${307 + i * 7},485 ${313 + i * 7},485 ${310 + i * 7},494`, { lead: 1.2, t: .62 });
      } },
    ]
  });

  /* ================= 崩裂的坑洞 ================= */
  G.figure('p_trap_pit', {
    w: 680, h: 300, gy: 262, top: 30, rig: 'static', crop: [216, 40, 240, 240],
    idle: { eyes: { dy: 2.5, sy: .04, sp: 1.3 }, motes: { dy: 12, sp: 1 }, root: { sq: 0, sp: 1 } },
    parts: [
      { id: 'body', pv: [340, 180], par: 'root', draw(g) {
        const cx = 340, cy = 166, ky = .33, L = lit(STONE, '#8a9aff', cx, cy, 330, .5); halo(g, cx, cy - 10, 310, '#6a6aff', .8, .42);
        g.s('#12101f', '#112,84 568,84 668,256 12,256', { lead: 4, t: .42, cut: 'x70' }); slabs(g, cx, 170, 656, 172, 5, 6, STONE2, lit(STONE2, '#7a8aff', cx, cy, 320, .5), (x, y) => Math.hypot((x - cx) / 206, (y - cy) / 66) > 1);
        /* 參差的坑緣石塊 */
        const R0 = [], N = 17; for (let i = 0; i < N; i++) R0.push(198 * g.R.range(.88, 1.12)); const E = (i, k) => { const a = rad(i * 360 / N), r = R0[(i + N) % N] * k; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r * ky, 1]; };
        for (let i = 0; i < N; i++) { const o = g.R.range(1.2, 1.36), j = g.R.range(-5, 5); g.s(STONE, [E(i, 1), E(i + 1, 1), E(i + 1, o), [E(i + .5 | 0, o + .06)[0], E(i, o + .06)[1] + j, 1], E(i, o)], M({ lead: 3.6, t: .54, cut: g.R.chance(.4) ? 'v2' : '0' }, L)); }
        /* 坑壁：一層層往下、越深越藍 */
        const hole = g.s('#0a0818', Array.from({ length: N }, (_, i) => E(i, 1)), { lead: 4.6, t: .4, vol: 0 }); g.on(hole, g => { const C = [['#5a648a', '#4c5678'], ['#434c78', '#3a4268'], ['#343a72', '#2c3264'], ['#3038a0', '#2a3088']]; for (let r = 0; r < 4; r++) { const k0 = 1.04 - r * .15, k1 = k0 - .15, d0 = r * 22, d1 = d0 + 22; for (let i = 0; i < 15; i++) { const a = 176 + i * 188 / 15 - (r & 1 ? 6 : 0), b = a + 188 / 15, P = (q, k, d) => [cx + Math.cos(rad(q)) * 212 * k, cy + Math.sin(rad(q)) * 212 * ky * k + d, 1]; g.s(C[r], [P(a, k0, d0), P(b, k0, d0), P(b, k1, d1), P(a, k1, d1)], { lead: 2.4, t: .5 - r * .03, vol: .2, glow: r * .08 }); } } halo(g, cx, cy + 62, 120, '#5a6aff', 1.6, .42); });
        /* 往外蔓延的裂縫 */
        for (const p of ['160,162 128,150 106,160 82,148', '180,206 146,222 134,240 104,250', '520,146 548,134 572,142 594,130', '480,214 516,228 526,244 566,251', '300,112 290,102 298,96 288,87']) { g.ink(p, 8, { a: 1, taper: 'end' }); g.ink(p, 4, { c: '#8aa0ff', a: 1, glow: 1, taper: 'end' }); }
        /* 墜落中的碎石與傾斜的石板 */
        for (const [x, y, s, r] of [[262, 178, 1, 14], [398, 196, .8, -24], [330, 206, .6, 40], [440, 170, .6, 10]]) g.at(x, y, { s, r }, g => { g.s(STONE, '#-22,-9 14,-13 24,4 4,13 -20,8', { cut: 'x20', lead: 3, t: .54 }); g.s(STONE2, '#-20,8 4,13 24,4 23,12 4,22 -18,16', { cut: 'v2', lead: 2.6, t: .5 }); }); g.at(168, 146, { r: 16 }, g => { g.s(STONE, '#-52,-13 34,-16 48,8 -40,12', M({ cut: 'x34', lead: 3.8, t: .58 }, null)); g.s(STONE2, '#-40,12 48,8 47,19 -38,24', { cut: 'v3', lead: 3.2, t: .5 }); }); g.at(520, 196, { r: -13 }, g => { g.s(STONE, '#-44,-12 42,-14 54,8 -34,12', { cut: 'x34', lead: 3.8, t: .56 }); g.s(STONE2, '#-34,12 54,8 52,20 -32,24', { cut: 'v3', lead: 3.2, t: .48 }); });
      } },
      { id: 'eyes', pv: [340, 210], par: 'root', draw(g) { for (const [x, y, s, c] of [[318, 190, 1.05, '#ffd24a'], [386, 176, .72, '#ff7a9a'], [262, 202, .66, '#8affc8']]) for (const k of [-1, 1]) g.at(x + k * 11 * s, y, { sx: k * s, sy: s }, g => { g.s(c, '-8,3! -1,-4 8,-5! 4,4', { lead: 1.4, glow: 1, t: .58, vol: 0 }); g.s('#0a0818', '0,-4 2.4,0 0,3.4 -2,0', { lead: 0, vol: 0 }); }); } },
      { id: 'front', pv: [340, 262], par: 'root', draw(g) {
        /* 緊抓坑緣的骨手、斷裂的繩索 */
        g.at(420, 222, { r: -10 }, g => { for (const [x, l, r] of [[-15, 24, -16], [-5, 28, -5], [6, 27, 6], [16, 22, 17]]) g.at(x, 0, { r }, g => { g.s('#e6dabc', [[-4, 0, 0], [-4.4, -l * .5, 0], [4.4, -l * .5, 0], [4, 0, 0]], { lead: 2.4, t: .56 }); g.s('#e6dabc', [[-4, -l * .5, 0], [-2, -l, 0], [2, -l, 0], [4, -l * .5, 0]], { lead: 2.4, t: .6 }); }); g.s('#e6dabc', '-20,-4 0,-8 20,-4 18,12 0,16 -18,12', { cut: 'v4', lead: 3, t: .54 }); g.s('#e6dabc', '#-8,14 8,14 7,34 -7,34', { cut: 'v2', lead: 2.8, t: .5 }); }); g.ink('150,262 196,250 230,236 246,214 250,190', 8, { a: 1, taper: 'none' }); g.ink('150,262 196,250 230,236 246,214 250,190', 5, { c: '#d9b878', a: 1, taper: 'none' }); for (const p of ['250,194 244,180 236,174', '250,194 251,178 248,168', '250,194 258,182 264,178']) { g.ink(p, 5.4, { a: 1, taper: 'end' }); g.ink(p, 3, { c: '#d9b878', a: 1, taper: 'end' }); } g.s(WOOD, '#140,240 152,238 158,276 146,278', { cut: 'h2', lead: 3, t: .54 });
      } },
      { id: 'motes', pv: [340, 100], par: 'root', draw(g) { for (const [x, y, r] of [[262, 96, 7], [352, 70, 8], [430, 104, 6], [300, 42, 5], [480, 62, 6], [206, 66, 5]]) star(g, x, y, r * 1.5, '#c8d4ff', .95); for (const [a, x, w] of [[-12, 270, 34], [2, 340, 44], [13, 410, 34]]) ray(g, x, 176, a, w, w * 2, 150, '#7a8aff', .3); } },
    ]
  });

  /* ================= 牆上獸口箭孔 ================= */
  G.figure('p_trap_arrow', {
    w: 520, h: 500, gy: 476, top: 26, rig: 'static', crop: [136, 96, 248, 248],
    idle: { bolt: { dx: 0, dy: 0, sx: .03, sp: 2.4 }, eyes: { sy: .06, sp: 2.2 }, root: { sq: 0, sp: 1 } },
    parts: [
      { id: 'wall', pv: [260, 476], par: 'root', draw(g) {
        const L = lit(STONE2, '#ffb06a', 260, 260, 260, .5), rows = 7; halo(g, 260, 240, 240, '#ff8a3a', .7);
        /* 殘牆：上緣崩塌 */
        const top = [160, 116, 40, 40, 60, 116]; for (let r = 0; r < rows; r++) { const y0 = 34 + r * 61, off = r & 1 ? .5 : 0; for (let i = -1; i < 6; i++) { const x0 = Math.max(56, 56 + (i + off) * 68), x1 = Math.min(464, 56 + (i + 1 + off) * 68); if (x1 - x0 < 8) continue; const c = G.clamp(Math.round((x0 + x1) / 2 / 520 * 5), 0, 5); if (y0 + 40 < top[c]) continue; g.s(STONE2, rect(x0, y0, x1, y0 + 61), M({ lead: 3.8, vol: .3, t: .52, cut: g.R.chance(.3) ? 'x36' : '0' }, L)); } }
        g.s(STONE, '#30,452 490,452 502,476 18,476', M({ cut: 'v7', lead: 4.2, t: .52 }, lit(STONE, '#ffb06a', 260, 300, 260, .4))); ivy(g, '70,452 88,380 70,310 96,240 78,170 104,110', 13, 29); ivy(g, '452,452 440,410 456,366 438,322', 7, 27);
        /* 小箭孔與斷箭 */
        for (const [x, y] of [[104, 200], [416, 200], [128, 360], [392, 360]]) { g.s(IRON, [[x, y - 25, 1], [x + 18, y, 1], [x, y + 25, 1], [x - 18, y, 1]], { cut: `r8@${x},${y}`, lead: 3.4, t: .54 }); g.s('#12080e', [[x, y - 14, 1], [x + 9, y, 1], [x, y + 14, 1], [x - 9, y, 1]], { lead: 2, t: .3 }); g.s('#ffb06a', [[x, y - 7, 1], [x + 4, y, 1], [x, y + 7, 1], [x - 4, y, 1]], { lead: 0, glow: 1, t: .6 }); }
        for (const [x, y, r, l] of [[156, 452, -24, 92], [352, 454, 18, 80], [382, 452, 34, 66]]) g.at(x, y, { r }, g => { g.ink([[0, 0, 0], [0, -l, 0]], 6.4, { a: 1, taper: 'none' }); g.ink([[0, 0, 0], [0, -l, 0]], 3.8, { c: '#c89454', a: 1, taper: 'none' }); for (const k of [-1, 1]) g.s(['#c8324a', '#e0485e'], [[0, -l + 26, 1], [k * 9, -l + 16, 1], [k * 9, -l - 8, 1], [0, -l + 2, 1]], { cut: 'h2', lead: 2.2, t: .54 }); });
      } },
      { id: 'face', pv: [260, 250], par: 'root', draw(g) {
        const cx = 260, ST = ['#8f97b0', '#7f88a4', '#a0a8c0'], L = lit(ST, '#ffc07a', cx, 292, 170, .65);
        /* 石獅浮雕 */
        const lock = (cy, a, r0, r1, w, c, o) => { a = rad(a); const q = (r, t, k) => { const b = Math.pow((r - r0) / (r1 - r0), 2) * w * .9; return [cx + Math.cos(a) * r - Math.sin(a) * (t + b), cy + Math.sin(a) * r + Math.cos(a) * (t + b), k]; }; g.s(c, [q(r0, -w, 1), q(lerp(r0, r1, .4), -w * .96, 0), q(lerp(r0, r1, .75), -w * .5, 0), q(r1, 0, 1), q(lerp(r0, r1, .7), w * .62, 0), q(lerp(r0, r1, .35), w, 0), q(r0, w, 1)], o); g.ink([q(lerp(r0, r1, .2), 0, 0), q(lerp(r0, r1, .55), 0, 0), q(lerp(r0, r1, .88), 0, 0)], 2.6, { a: .7, taper: 'end' }); };
        for (let i = 0; i < 17; i++) lock(238, i * 360 / 17 + 98, 84, 158 + (i % 2) * 18, 20, STONE, M({ cut: 'x36', lead: 3.8, t: .46 }, lit(STONE, '#ffb06a', cx, 280, 190, .5))); for (let i = 0; i < 15; i++) lock(242, i * 24 + 102, 66, 126 + (i % 2) * 10, 18, ST, M({ cut: 'x40', lead: 3.4, t: .52 }, L));
        g.mirror(cx, g => { g.s(ST, '312,170! 322,142 350,138 358,164 336,186!', { cut: 'x18', lead: 3.6, t: .56 }); g.s(STONE2, '322,170 328,152 344,150 348,164 336,176', { lead: 2 }); });
        g.s(ST, '260,146 304,152 338,184 346,232 334,282 312,326 292,352! 228,352! 208,326 186,282 174,232 182,184 216,152', M({ cut: 'x34', lead: 4.8, t: .56 }, L));
        /* 大張的口：黑暗中蓄著火光 */
        g.s('#12060a', '208,286! 232,272 288,272 312,286! 318,318 302,350 260,362 218,350 202,318', { lead: 4.4, t: .4, cut: 'x40', hexFn: (x, y, R) => mix('#16060a', '#ff6a2a', Math.max(0, .85 - Math.hypot(x - cx, y - 316) / 46)), glow: .5 }); for (const [x, h, w] of [[222, 34, 13], [298, 34, 13], [240, 16, 9], [260, 13, 9], [280, 16, 9]]) g.s('#f0ead8', [[x - w * .6, 277, 1], [x + w * .6, 277, 1], [x, 277 + h, 1]], { lead: 2.4, t: .62 }); for (const [x, h, w] of [[232, 24, 11], [288, 24, 11], [250, 12, 8], [270, 12, 8]]) g.s('#f0ead8', [[x - w * .6, 354, 1], [x + w * .6, 354, 1], [x, 354 - h, 1]], { lead: 2.4, t: .52 });
        g.s(ST, '232,232! 260,222 288,232! 296,256 278,272 260,264 242,272 224,256', M({ cut: 'x18', lead: 3.6, t: .64 }, L)); g.s(STONE2, '242,226! 278,226! 272,242 260,250 248,242', { cut: 'v2', lead: 3, t: .5 }); g.s(ST, '#250,160 270,160 276,222 244,222', M({ cut: 'h3', lead: 2.8, t: .66 }, L)); g.mirror(cx, g => { g.s('#12080e', '272,214! 292,192 324,186! 320,208 296,222', { lead: 3, t: .4 }); g.s(ST, '264,206! 276,184 302,168 334,164! 336,176 306,184 282,204 270,216!', M({ cut: 'v3', lead: 3.4, t: .66 }, L)); g.ink('282,240 304,246 318,268', 4); g.ink('300,170 312,166 322,172', 3.4, { a: .8 }); });
        g.ink('216,154 226,176 218,196 230,214', 3.6, { a: .9 }); g.ink('226,176 240,184', 2.8, { a: .9 });
      } },
      { id: 'eyes', pv: [260, 206], par: 'root', draw(g) { g.mirror(260, g => { halo(g, 300, 206, 34, '#ff8a3a', 1.4); g.s('#ffb02e', '279,212! 296,199 318,192! 313,206 297,216', { lead: 0, glow: 1, t: .58 }); g.s('#2a0a08', '299,198 304,206 299,214 295,206', { lead: 0, vol: 0 }); }); } },
      { id: 'bolt', pv: [260, 316], par: 'root', draw(g) {
        /* 正對著你的弩箭頭 */
        halo(g, 260, 316, 60, '#ff9a4a', 1.3); for (let i = 0; i < 4; i++) { const a = i * 90 + 45, P = (q, r) => [260 + Math.cos(rad(q)) * r, 316 + Math.sin(rad(q)) * r, 1]; g.s([STEEL[2], STEEL[0], STEEL[1], STEEL[0]][i], [P(a, 6), P(a + 45, 27), P(a + 90, 6), [260, 316, 1]], { lead: 2.4, t: [.4, .5, .72, .6][i], glow: .1 }); } for (let i = 0; i < 4; i++) { const P = (q, r) => [260 + Math.cos(rad(q)) * r, 316 + Math.sin(rad(q)) * r, 1]; g.s(['#e8f2fa', '#a8bcd4', '#7a90ac', '#c8d8e8'][i], [P(i * 90 - 90, 31), P(i * 90, 31), [260, 316, 1]], { lead: 2.8, t: .56, glow: .12 }); } g.circle('#fff2d0', 260, 316, 5, { lead: 0, n: 8, glow: 1, t: .8 });
      } },
    ]
  });

  /* ================= 滿佈的蛛網 ================= */
  G.figure('p_trap_web', {
    w: 680, h: 520, gy: 496, top: 30, rig: 'static', crop: [216, 110, 250, 250],
    idle: { web: { sx: .008, sy: .008, sp: 1.6 }, spider: { dy: 8, r: 2, sp: 1.3 }, dew: { sx: .006, sy: .006, sp: 1.6 }, root: { sq: 0, sp: 1 } },
    parts: [
      { id: 'posts', pv: [340, 496], par: 'root', draw(g) {
        halo(g, 340, 260, 290, '#a08aff', .5, .85); const L = lit(STONE2, '#c8b8ff', 340, 250, 330, .45);
        /* 兩側斷柱與枯木 */
        for (const [k, h] of [[-1, 64], [1, 118]]) { const X = x => 340 + k * x; let y = 470, i = 0; while (y > h) { const y0 = Math.max(h, y - 58), w = i & 1 ? 6 : 0; g.s(STONE2, [[X(248 - w), y0 + (y0 === h ? 22 : 0), 1], [X(306), y0, 1], [X(306), y, 1], [X(248 - w), y, 1]], M({ cut: i % 3 === 1 ? 'v2' : i % 3 === 2 ? 'x40' : '0', lead: 4, t: .52 }, L)); y = y0; i++; } g.s(STONE, [[X(232), 468, 1], [X(318), 468, 1], [X(326), 496, 1], [X(222), 496, 1]], M({ cut: 'v3', lead: 3.8, t: .52 }, L)); }
        tube(g, WOOD2, '606,150 540,86 452,52 330,44 214,58 120,30', 26, 12, { cut: 'x34', lead: 4.2, t: .56 }); tube(g, WOOD2, '452,54 420,24 376,12', 14, 7, { cut: 'x24', lead: 3.4, t: .6 }); tube(g, WOOD2, '300,46 270,26 262,6', 11, 6, { cut: 'x22', lead: 3.2, t: .6 }); for (const p of ['#200,496 224,474 262,480 270,496', '#430,496 440,482 470,484 482,496']) g.s(STONE2, p, M({ cut: 'x24', lead: 3.4, t: .54 }, L));
      } },
      { id: 'web', pv: [330, 250], par: 'root', draw(g) {
        const W = { c: '#cfc8ec', a: .94, taper: 'none' }, wheel = (cx, cy, T, rings, w) => { for (const [x, y] of T) g.ink([[cx, cy, 0], [lerp(cx, x, .5), lerp(cy, y, .5) + 3, 0], [x, y, 0]], w, W); for (let j = 1; j <= rings; j++) { const k = .1 + .84 * Math.pow(j / rings, 1.12); for (let i = 0; i < T.length; i++) { const a = T[i], b = T[(i + 1) % T.length], p = [lerp(cx, a[0], k), lerp(cy, a[1], k)], q = [lerp(cx, b[0], k), lerp(cy, b[1], k)], m = .17; if (j === rings - 1 && i % 5 === 2) continue; g.ink([[...p, 0], [lerp((p[0] + q[0]) / 2, cx, m), lerp((p[1] + q[1]) / 2, cy, m), 0], [...q, 0]], w * .78, W); } } };

        wheel(326, 236, [[596, 240], [588, 340], [520, 474], [392, 492], [270, 490], [146, 474], [94, 360], [92, 226], [96, 110], [186, 60], [330, 56], [470, 66], [584, 150]], 9, 4); wheel(516, 414, [[594, 398], [590, 470], [540, 494], [470, 490], [420, 440], [440, 380], [500, 348], [586, 340]], 4, 2.8); wheel(146, 132, [[196, 66], [240, 96], [236, 160], [180, 210], [92, 196], [92, 120], [110, 68]], 4, 2.8); for (const p of ['330,60 338,110 332,150', '416,58 424,120 414,170', '250,56 246,92 252,124']) g.ink(p, 3, W);
      } },
      { id: 'dew', pv: [330, 250], par: 'root', draw(g) {
        /* 被纏住的發光飛蛾與獵物 */
        g.at(236, 316, { r: -18 }, g => { halo(g, 0, 0, 66, '#ffb84a', 1.2); for (const k of [-1, 1]) { g.s(['#ffb02e', '#ffcf4a', '#ff8a2e'], [[0, -6, 1], [k * 24, -40, 0], [k * 48, -34, 0], [k * 42, -6, 0], [k * 14, 6, 1]], { cut: 'r5@0,-4', lead: 3, glow: .22, t: .52 }); g.s(['#ff7a3a', '#ff9a4a'], [[0, 4, 1], [k * 26, 6, 0], [k * 34, 26, 0], [k * 14, 30, 0]], { cut: 'r3@0,4', lead: 2.8, glow: .22, t: .5 }); g.circle('#5a1a2a', k * 32, -26, 5.6, { lead: 1.6, n: 8 }); g.ink([[k * 2, -18, 0], [k * 8, -34, 0], [k * 16, -38, 0]], 2.6, { a: 1 }); } g.s('#6a3a24', '0,-20 6,-10 5,14 0,28 -5,14 -6,-10', { cut: 'h4', lead: 2.6, t: .56 }); }); for (const p of ['196,290 236,312 280,330', '208,340 240,312 262,280', '216,356 246,330 290,304']) g.ink(p, 4, { c: '#f0ecff', a: .95 });
        g.at(446, 330, { r: 8 }, g => { g.s(['#c8c4dc', '#b4aecb', '#dcd8ea'], '0,-52! 20,-30 26,4 16,40 0,56! -16,40 -26,4 -20,-30', { cut: 'a24:8', lead: 3.6, t: .5 }); for (const p of ['-24,-14 0,-4 24,-20', '-26,14 2,24 24,6', '-20,-32 2,-26 20,-34']) g.ink(p, 3, { c: '#ece8fa', a: .9 }); g.ink('0,-52 -2,-90', 4, { c: '#e0dcf4', a: 1, taper: 'none' }); g.s(['#8a4a2a', '#9c5834'], '-9,40! 7,42! 8,60 20,66 21,75! -8,76!', { cut: 'h2', lead: 2.8, t: .56 }); g.ink('-8,48 8,49', 3.4, { c: '#e8a92e', a: 1, taper: 'none' }); });
        for (const [x, y, r] of [[330, 150, 8], [404, 196, 7], [268, 176, 6], [196, 226, 7], [470, 232, 8], [370, 306, 6], [330, 400, 7], [168, 392, 6], [544, 288, 6], [420, 116, 6], [150, 132, 6], [516, 414, 7], [292, 452, 5], [234, 112, 5], [548, 180, 5]]) star(g, x, y, r * 1.35, '#e8f0ff', .95);
      } },
      { id: 'spider', pv: [404, 60], par: 'root', draw(g) {
        /* 倒掛的紫晶蛛 */
        const B = ['#5a2f8a', '#6c3aa2', '#4a2574']; g.ink('404,40 404,130', 3.4, { c: '#e0dcf4', a: 1, taper: 'none' }); g.at(404, 166, { r: 180 }, g => { for (const k of [-1, 1]) for (const [a, b, c, d] of [[34, -34, 54, -4], [44, -16, 68, 18], [42, 4, 62, 42], [30, 18, 42, 58]]) { g.ink([[k * 10, 0, 0], [k * a, b, 0], [k * c, d, 0]], 8, { a: 1, taper: 'end' }); g.ink([[k * 10, 0, 0], [k * a, b, 0], [k * c, d, 0]], 4.4, { c: '#8a5ac8', a: 1, taper: 'end' }); } g.s(B, '0,2 22,12 28,36 18,58 0,66! -18,58 -28,36 -22,12', { cut: 'r9@0,30', lead: 4, t: .54 }); g.gem('#ff5a7a', 0, 38, 14, { lead: 2.4, glow: .9 }); g.s(B, '0,-26 17,-18 20,-2 10,10 -10,10 -20,-2 -17,-18', { cut: 'x15', lead: 3.6, t: .6 }); for (const [x, y, r] of [[-6, -15, 3.6], [6, -15, 3.6], [-12, -9, 2.6], [12, -9, 2.6], [-4, -22, 2], [4, -22, 2]]) g.circle('#ff4a5a', x, y, r, { lead: 1.2, n: 7, glow: 1, t: .62 }); for (const k of [-1, 1]) g.s('#e8d8f8', [[k * 3, -24, 1], [k * 8, -25, 1], [k * 4, -37, 1]], { lead: 1.6 }); });
      } },
    ]
  });

  /* ================= 不穩定的爆裂水晶簇 ================= */
  G.figure('p_trap_glass', {
    w: 580, h: 440, gy: 412, top: 34, rig: 'static', crop: [160, 90, 260, 260],
    idle: { core: { sx: .02, sy: .03, sp: 4.6 }, bits: { dy: 9, r: 2, sp: 1.5 }, sparks: { sx: .05, sy: .05, sp: 7 }, root: { sq: .001, sp: 1 } },
    parts: [
      { id: 'back', pv: [290, 400], par: 'root', draw(g) {
        halo(g, 290, 214, 262, '#ff5ad8', 1, .76); g.s(STONE2, '60,412! 84,378 140,360 220,350 360,350 440,360 496,380 520,412!', M({ cut: 'x44', lead: 4.6, t: .5 }, lit(STONE2, '#ff9af0', 290, 350, 230, .7))); for (const p of ['250,372 190,384 140,380 90,398', '330,374 390,388 430,382 486,400', '290,372 284,392 296,412']) { g.ink(p, 9, { a: 1, taper: 'end' }); g.ink(p, 5, { c: '#ff7ae8', a: 1, glow: 1, taper: 'end' }); }
        for (const [x, y, a, L, w, c] of [[232, 378, -46, 190, 25, 1], [352, 378, 44, 196, 26, 0], [262, 372, -22, 252, 29, 0], [322, 372, 21, 246, 29, 1]]) crystal(g, x, y, a, L, w, c);
      } },
      { id: 'core', pv: [290, 390], par: 'root', draw(g) { crystal(g, 290, 386, -3, 330, 40, 2); /* 裂紋透出的白熱光 */ for (const p of ['284,150 298,196 278,232 300,270 284,316 292,350', '298,196 318,214 316,236', '278,232 262,246 264,268', '300,270 316,284 314,306']) { g.ink(p, 11, { c: '#4a1468', a: .95 }); g.ink(p, 5.4, { c: '#ffc8f8', a: 1, glow: .7 }); } } },
      { id: 'front', pv: [290, 410], par: 'root', draw(g) {
        for (const [x, y, a, L, w, c] of [[176, 398, -62, 128, 19, 0], [404, 398, 60, 134, 20, 1], [216, 400, -32, 150, 23, 1], [366, 400, 31, 156, 23, 0], [258, 404, -13, 128, 21, 0], [322, 404, 12, 140, 22, 1], [290, 410, 2, 88, 18, 0]]) crystal(g, x, y, a, L, w, c); for (const [x, r] of [[128, 22], [176, 18], [250, 17], [336, 18], [408, 20], [456, 20]]) g.s(STONE, [[x - r, 412, 1], [x - r * .7, 412 - r * .75, 1], [x + r * .1, 412 - r * 1.05, 1], [x + r * .8, 412 - r * .6, 1], [x + r, 412, 1]], M({ cut: 'x20', lead: 3.4, t: .52 }, lit(STONE, '#ff9af0', 290, 340, 210, .7)));
      } },
      { id: 'bits', pv: [290, 200], par: 'root', draw(g) { for (const [x, y, s, r, c] of [[118, 188, 1.1, 20, '#ff7ae8'], [470, 176, 1.2, -16, '#6ae8ff'], [84, 288, .8, -30, '#6ae8ff'], [500, 290, .85, 34, '#ff7ae8'], [178, 88, .85, 44, '#6ae8ff'], [412, 78, .9, -40, '#ff7ae8'], [350, 36, .6, 12, '#ffffff'], [232, 40, .55, -20, '#ffffff']]) g.at(x, y, { s, r }, g => { g.s(c, '#0,-26 12,-4 0,0 -9,-6', { lead: 2.4, glow: .8, t: .62 }); g.s(c, '#12,-4 5,24 0,0', { lead: 2.4, glow: .7, t: .5 }); g.s(c, '#-9,-6 0,0 5,24', { lead: 2.4, glow: .7, t: .42 }); }); } },
      { id: 'sparks', pv: [290, 260], par: 'root', draw(g) { for (const p of ['236,250 206,232 212,214 176,196', '346,244 376,222 368,206 408,186', '280,120 262,92 274,80 256,52', '306,128 330,104 322,88 344,66', '196,320 162,312 158,296 126,292', '388,318 420,306 424,292 456,284']) { g.ink('#' + p, 6, { c: '#ff8af0', a: .9, glow: 1 }); g.ink('#' + p, 3, { c: '#ffffff', a: 1, glow: 1 }); } for (const [x, y, r] of [[290, 62, 13], [204, 150, 9], [384, 142, 10], [156, 250, 8], [438, 236, 8]]) star(g, x, y, r * 1.5, '#ffffff'); } },
    ]
  });
  /* 六角水晶柱：左右兩面＋中央亮面＋尖頂 */
  function crystal(g, x, y, ang, L, w, k) { const C = [['#f046c4', '#cc2ea4', '#ff74dc', '#9c2084'], ['#36bdea', '#1f9cd0', '#66d6f6', '#1676aa'], ['#a84ef0', '#8238d8', '#c47cff', '#6428b0']][k]; g.at(x, y, { r: ang }, g => { const s = -L * .78, o = { lead: 2.8, glow: .2, vol: .4, jit: .1 }; g.s(C[3], [[-w, 0, 1], [-w * .4, 6, 1], [-w * .34, s + 8, 1], [-w, s, 1]], M({ cut: 'h3', t: .5 }, o)); g.s(C[2], [[-w * .4, 6, 1], [w * .5, 5, 1], [w * .44, s + 6, 1], [-w * .34, s + 8, 1]], M({ cut: 'h4', t: .54 }, o)); g.s(C[1], [[w * .5, 5, 1], [w, 0, 1], [w, s - 3, 1], [w * .44, s + 6, 1]], M({ cut: 'h3', t: .48 }, o)); g.s(C[0], [[-w, s, 1], [-w * .34, s + 8, 1], [w * .1, -L, 1]], M({ t: .5 }, o)); g.s(C[2], [[-w * .34, s + 8, 1], [w * .44, s + 6, 1], [w * .1, -L, 1]], M({ t: .64 }, o)); g.s(C[1], [[w * .44, s + 6, 1], [w, s - 3, 1], [w * .1, -L, 1]], M({ t: .54 }, o)); g.ink([[-w * .16, s + 14, 0], [-w * .14, -L * .3, 0]], 3.4, { c: '#ffffff', a: .6, glow: .25 }); }); }
})(globalThis.G);
