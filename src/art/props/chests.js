/* 寶箱五態：上鎖橡木箱、開啟（滿）、開啟（已拿空）、鎏金聖物箱、詛咒箱
   箱體用斜投影算出每個面，木板、箍條、箱蓋弧面都會跟著透視走。 */
(function (G) {
  'use strict';
  /* ---------- 共用小工具 ---------- */
  const rad = d => d * Math.PI / 180, lerp = G.lerp, M = Object.assign;
  const hx = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16));
  const mix = (a, b, t) => { const p = hx(a), q = hx(b); t = Math.round(G.clamp(t, 0, 1) * 8) / 8; return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  /* 受光：離 (x0,y0) 越近越染上光色、越亮 */
  const lit = (cols, lc, x0, y0, r, k) => ({ hexFn: (x, y, R) => mix(Array.isArray(cols) ? R.pick(cols) : cols, lc, Math.max(0, 1 - Math.hypot(x - x0, y - y0) / r) * (k || .7)), shade: (x, y) => Math.max(0, 1 - Math.hypot(x - x0, y - y0) / r) * .2 });
  const arc = (cx, cy, rx, ry, a0, a1, n, s) => Array.from({ length: n + 1 }, (_, i) => { const a = rad(a0 + (a1 - a0) * i / n); return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, s ? 1 : 0]; });
  /* 曲面上的一塊：f(u,v) 為曲面，n 為曲線邊的取樣數 */
  const cell = (f, u0, v0, u1, v1, n) => { n = n || 1; const p = [], a = (u, v) => p.push([...f(u, v), 1]); a(u0, v0); a(u1, v0); for (let i = 1; i < n; i++) a(u1, lerp(v0, v1, i / n)); a(u1, v1); a(u0, v1); for (let i = 1; i < n; i++) a(u0, lerp(v1, v0, i / n)); return p; };
  /* 光芒：由根部往外疊幾層變淡的玻璃光束 */
  /* 柔光面：平塗、沒有稜鏡反光，也不會碎成玻璃片 */
  const wash = (g, path, c, a, glow) => { const q = G.art.geo.flatten(g.pts(path), true); g.ops.push({ k: 'i', poly: q, bb: G.art.geo.bbox(q), col: c, a, glow: glow == null ? .3 : glow, clip: g.clipTo }); };
  const ray = (g, x, y, ang, w0, w1, len, c, a) => { c = mix(c, '#5a2c08', .375); a = Math.min(1, a * 1.8); const s = Math.sin(rad(ang)), k = -Math.cos(rad(ang)), q = (d, t) => [x + s * d - k * t, y + k * d + s * t, 1], N = 11, F = i => i > N ? 0 : Math.pow(1 - i / N, 1.7); for (let i = N; i > 0; i--) { const f = i / N, h = lerp(w0, w1, f) / 2; wash(g, [q(0, -w0 / 2), q(0, w0 / 2), q(len * f, h), q(len * f, -h)], c, a * (F(i - .5) - (i < N ? F(i + .5) : 0))); } };
  /* 光暈：一圈圈疊上，外圈趨近黑色，邊界才不會露出圓盤 */
  const halo = (g, x, y, r, c, a, ky) => { const N = Math.max(10, Math.min(24, Math.round(r / 9))), p = hx(c), q = a * 10 / N; for (let i = N; i > 0; i--) { const k = Math.pow(1 - i / (N + .6), .85); wash(g, arc(x, y, r * i / N, r * i / N * (ky || 1), 0, 348, 29), '#' + p.map(v => Math.round(v * k).toString(16).padStart(2, '0')).join(''), Math.min(.9, q * (.17 - .1 * i / N))); } };
  /* 沿路徑放鍊環：先畫側立環再畫正面環 */
  const chain = (g, path, s, c, o) => { o = o || {}; const q = G.art.geo.flatten(path, false, 4), acc = [0]; for (let i = 1; i < q.length; i++) acc.push(acc[i - 1] + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1])); const L = acc[acc.length - 1], n = Math.round(L / s); for (const odd of [0, 1]) for (let k = 0; k <= n; k++) { if ((k & 1) !== odd) continue; const d = L * k / n; let i = 0; while (i < q.length - 2 && acc[i + 1] < d) i++; const t = (d - acc[i]) / ((acc[i + 1] - acc[i]) || 1), x = lerp(q[i][0], q[i + 1][0], t), y = lerp(q[i][1], q[i + 1][1], t), r = Math.atan2(q[i + 1][1] - q[i][1], q[i + 1][0] - q[i][0]) * 180 / Math.PI; g.at(x, y, { r }, g => { if (odd) g.s(c, [[-s * .72, 0, 0], [-s * .5, -s * .17, 0], [s * .5, -s * .17, 0], [s * .72, 0, 0], [s * .5, s * .17, 0], [-s * .5, s * .17, 0]], { lead: 2, t: .68, vol: .3 }); else { g.s(c, [[-s * .98, 0, 0], [-s * .62, -s * .52, 0], [s * .62, -s * .52, 0], [s * .98, 0, 0], [s * .62, s * .52, 0], [-s * .62, s * .52, 0]], { cut: 'v2', lead: 2.6, inner: 1, t: .54 }); g.s('#0b0a12', [[-s * .6, 0, 0], [-s * .4, -s * .2, 0], [s * .4, -s * .2, 0], [s * .6, 0, 0], [s * .4, s * .2, 0], [-s * .4, s * .2, 0]], { lead: 0, vol: 0, t: .3 }); } }); } };
  const coin = (g, x, y, r, ky, rot, t) => g.at(x, y, { r: rot || 0 }, g => { g.circle('#b9781c', 0, r * .22, r, { ry: ky, n: 10, lead: 2.2, t: .45 }); g.circle('#f8c53e', 0, 0, r, { ry: ky, n: 10, lead: 2, t: t || .58, glow: .3 }); g.circle('#ffe9a0', -r * .08, -r * .04, r * .56, { ry: ky, n: 8, lead: 1.1, t: .6, glow: .4 }); });
  const stud = (g, c, x, y, r) => g.circle(c, x, y, r, { lead: 1.8, n: 7, t: .66, glow: .1 });
  const jewel = (g, c, x, y, r, o) => g.s(c, [[x - r, y - r * .3, 1], [x - r * .55, y - r, 1], [x + r * .55, y - r, 1], [x + r, y - r * .3, 1], [x, y + r, 1]], M({ cut: `r6@${x},${y - r * .2}`, lead: 2.4, inner: 1, glow: .85, vol: .7, jit: .2 }, o));
  const mid = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
  const petal = (cx, cy, a, r0, r1, w) => { const c = Math.cos(a), s = Math.sin(a), q = (r, t, k) => [cx + c * r - s * t, cy + s * r + c * t, k]; return [q(r0, 0, 1), q(lerp(r0, r1, .45), w, 0), q(lerp(r0, r1, .85), w * .75, 0), q(r1, 0, 1), q(lerp(r0, r1, .85), -w * .75, 0), q(lerp(r0, r1, .45), -w, 0)]; };

  /* ---------- 箱體投影：x 左→右、z 前→後、y 高度 ---------- */
  function box(o) {
    const pr = (x, y, z) => [o.ox + x * o.lx + z * o.dx, o.oy + x * o.ly + z * o.dy - y], H = o.H, base = H + 10;
    /* 桶形箱蓋：th 為弧面角度（0 前緣 → 180 後緣），k 為半徑倍率；open 為掀開角度 */
    const lid = (k, open) => (u, th) => { const a = rad(th); let z = .5 - .5 * k * Math.cos(a), y = o.hl * k * Math.sin(a); if (open) { const Z = o.Z, dz = (z - 1) * Z, c = Math.cos(rad(open)), s = Math.sin(rad(open)); return pr(u, H + 4 + (-dz * s + y * c), 1 + (dz * c + y * s) / Z); } return pr(u, base + y, z); };
    const capPts = (k, open) => { const f = lid(k, open), p = []; for (let i = 0; i <= 12; i++) p.push([...f(1, 180 * i / 12), 1]); return p; };
    return { pr, H, base, front: (u, v) => pr(u, v, 0), side: (u, v) => pr(1, v, u), lid, cap: capPts, capRing: (k1, k0, open) => capPts(k1, open).concat(capPts(k0, open).reverse()) };
  }
  const VIS = 104, OAK = ['#8d5628', '#7a4722', '#9c6430'], OAK2 = ['#5f3819', '#6d4220'], IRON = ['#5f6b87', '#6f7c9b'];

  /* 橡木箱身：不等長的木板＋木紋 */
  function oakBody(g, B, L) {
    [[4, 2, 1], [3, 1, 2], [2, 2, 1]].forEach(([k, a, b], i) => { const v0 = B.H * i / 3, v1 = B.H * (i + 1) / 3; g.s(OAK, cell(B.front, 0, v0, 1, v1), M({ cut: `v${k}`, lead: 2.8, t: .5, jit: .16 }, L)); g.s(OAK2, cell(B.side, 0, v0, 1, v1), { cut: `v${b + 1}`, lead: 2.8, t: .46 }); });
    for (const [a, b, y] of [[.2, .5, 12], [.5, .8, 24], [.2, .36, 27], [.22, .48, 50], [.58, .81, 60], [.2, .42, 86], [.56, .8, 80], [.62, .8, 100]]) g.ink([[...B.front(a, y), 0], [...B.front((a + b) / 2, y + 4), 0], [...B.front(b, y - 1), 0]], 2.2, { a: .5 });
    for (const [a, b, y] of [[.1, .6, 18], [.2, .74, 92], [.08, .4, 58]]) g.ink([[...B.side(a, y), 0], [...B.side((a + b) / 2, y + 4), 0], [...B.side(b, y), 0]], 2, { a: .5 });
  }
  function ironBody(g, B, L) {
    for (const u of [.07, .82]) { g.s(IRON, cell(B.front, u, -2, u + .115, B.H + 1), M({ cut: 'h3', lead: 3.4, t: .54 }, L)); for (const y of [20, 58, 96]) stud(g, '#e6c37a', ...B.front(u + .057, y), 4.6); }
    g.s(IRON, cell(B.front, -.01, -3, 1.0, 13), M({ cut: 'v6', lead: 3.2, t: .44 }, L)); g.s(IRON, cell(B.side, 0, -3, 1.01, 13), { cut: 'v3', lead: 3.2, t: .34 }); g.s(IRON, cell(B.side, .8, 0, 1.01, B.H), { cut: 'h3', lead: 3, t: .38 });
    for (const [u, s] of [[0, 1], [1, -1]]) g.s('#7d8bab', [[...B.front(u, -2), 1], [...B.front(u + .17 * s, -2), 1], [...B.front(u + .05 * s, 28), 0], [...B.front(u, 48), 1]], { lead: 3, t: .62, cut: 'x24' });
  }
  const scratch = (g, B, c) => { for (const k of [0, 1, 2]) { const p = B.front(.27 + k * .055, 74 - k * 5), q = B.front(.335 + k * .055, 24 - k * 4); g.s(c, [[p[0], p[1], 1], [p[0] + 5, p[1] + 1, 1], [lerp(p[0], q[0], .5) + 6, lerp(p[1], q[1], .5), 0], [q[0], q[1], 1], [lerp(p[0], q[0], .5), lerp(p[1], q[1], .5), 0]], { lead: 1.5, t: .56 }); } };
  /* 黃銅大鎖 */
  function brassLock(g, x, y, r) {
    g.at(x, y, { r }, g => {
      g.s('#d99a2e', '#-30,-26 30,-26 34,-4 27,28 0,46 -27,28 -34,-4', { cut: 'r9@0,4', t: .52, lead: 4 }); g.s('#f7c95a', '#-21,-18 21,-18 24,-3 19,22 0,35 -19,22 -24,-3', { cut: 'r8@0,2', t: .54, lead: 2.2 });
      g.circle('#fff3c4', 0, -1, 9.5, { glow: 1, lead: 3, n: 9, t: .7 }); g.s('#fff3c4', '#-4.5,5 4.5,5 8,24 -8,24', { glow: 1, lead: 3, t: .7 }); g.circle('#fff9e2', 0, 1, 6, { glow: 1, lead: 0, n: 8, t: .8 }); g.s('#fff9e2', '#-3,3 3,3 5,21 -5,21', { glow: 1, lead: 0, t: .8 });
      for (const [a, b] of [[-24, -19], [24, -19], [0, 40]]) stud(g, '#fff0bd', a, b, 3.4);
    });
  }

  /* ================= 上鎖的橡木寶箱 ================= */
  const BX = box({ ox: 44, oy: 286, lx: 210, ly: 14, dx: 80, dy: -28, H: 112, hl: 66, Z: 118 });
  G.figure('p_chest', {
    w: 372, h: 316, gy: 300, top: 78, rig: 'static', crop: [28, 72, 236, 236],
    idle: { light: { sy: .05, sx: .012, sp: 2.4 }, root: { sq: .004, sp: 1.6 } },
    parts: [
      { id: 'light', pv: [186, 176], par: 'root', draw(g) {
        halo(g, 188, 176, 182, '#ffc24a', .5, .82);
        for (const [x, y, a, l, w] of [[92, 178, -64, 92, 30], [100, 170, -42, 138, 34], [140, 150, -20, 134, 28], [214, 150, 8, 130, 28], [262, 160, 32, 140, 36], [286, 168, 60, 92, 34]]) ray(g, x, y, a, 8, w * 1.4, l, '#ffd766', .7);
      } },
      { id: 'body', pv: [186, 300], par: 'root', draw(g) {
        const L = lit(OAK, '#ffc858', 150, 176, 128, .62), Li = lit(IRON, '#ffd37a', 150, 176, 110, .5), { front, side, H, base } = BX;
        oakBody(g, BX, null); ironBody(g, BX, Li); scratch(g, BX, '#e2a864');
        /* 亮縫 */
        g.s('#ffe388', cell(front, 0, H - 2, 1, base), { cut: 'v9', lead: 2.6, inner: 1.1, glow: 1, vol: 0, t: .62, jit: .2 }); g.s('#ffcf5a', cell(side, 0, H - 2, 1, base), { cut: 'v4', lead: 2.6, inner: 1.1, glow: 1, vol: 0, t: .56, jit: .2 });
        /* 箱蓋 */
        const f = BX.lid(1), f2 = BX.lid(1.05), N = 5;
        g.s('#5b3517', BX.cap(1), { cut: 'h4', t: .46 }); g.s(IRON, BX.capRing(1.03, .8), { cut: `r9@${side(.5, base + 6).join()}`, lead: 3, t: .42 });
        [3, 2, 4, 2, 3].forEach((k, i) => g.s(OAK, cell(f, 0, VIS * i / N, 1, VIS * (i + 1) / N, 2), M({ cut: `v${k}`, lead: 2.6, t: .42 + i * .035, jit: .16 }, i < 2 ? L : null)));
        for (const [a, b, th] of [[.22, .5, 14], [.55, .8, 30], [.22, .4, 52], [.48, .78, 56], [.3, .6, 74], [.25, .5, 93]]) g.ink([[...f(a, th), 0], [...f((a + b) / 2, th + 3), 0], [...f(b, th), 0]], 2.2, { a: .5 });
        for (const u of [.07, .82]) { g.s(IRON, cell(f2, u, -2, u + .115, VIS + 2, 6), M({ cut: 'h4', lead: 3.4, t: .56 }, Li)); for (const th of [18, 50, 84]) stud(g, '#e6c37a', ...f2(u + .057, th), 4.6); }
        g.s(IRON, cell(f2, -.005, 0, 1, 13), M({ cut: 'v7', lead: 3, t: .6 }, Li)); g.s(IRON, cell(side, 0, base, 1, base + 12), { cut: 'v3', lead: 3, t: .42 });
        brassLock(g, ...front(.505, H + 8), 3.7);
        /* 折斷在側板上的箭：有人來過 */
        const a = side(.42, 62); g.ink([[a[0], a[1], 0], [a[0] + 40, a[1] - 22, 0]], 5.5, { c: '#d9a868', taper: 'none', a: 1 }); g.s('#c8324a', [[a[0] + 27, a[1] - 14, 1], [a[0] + 34, a[1] - 34, 1], [a[0] + 54, a[1] - 42, 1], [a[0] + 43, a[1] - 24, 1]], { cut: 'v2', lead: 2.2 }); g.s('#8f1f3c', [[a[0] + 29, a[1] - 14, 1], [a[0] + 43, a[1] - 24, 1], [a[0] + 58, a[1] - 28, 1], [a[0] + 42, a[1] - 10, 1]], { lead: 2.2 });
        coin(g, 306, 294, 13, .5, -4); coin(g, 329, 300, 12, .46, 6); coin(g, 26, 299, 12, .5, 0);
      } },
    ]
  });

  /* ================= 打開的寶箱：full＝滿出來的財寶與金光；否則是已經拿空的箱子 ================= */
  const BO = box({ ox: 50, oy: 366, lx: 210, ly: 14, dx: 86, dy: -40, H: 106, hl: 60, Z: 116 });
  const OPEN = full => ({
    w: 420, h: 400, gy: 384, top: 96, rig: 'static', crop: [62, 96, 280, 280],
    idle: full ? { rays: { sy: .05, sx: .03, r: .8, sp: 1.8 }, spark: { dy: 7, sp: 1.6 }, root: { sq: .003, sp: 1.6 } } : { root: { sq: .002, sp: 1.4 } },
    parts: [
      { id: 'lid', pv: [230, 250], par: 'root', draw(g) {
        const A = 104, f = BO.lid(1, A), f2 = BO.lid(1.04, A), fi = BO.lid(.86, A), L = full ? lit(['#8a4f22', '#a3642c'], '#ffd35e', 214, 250, 150, .85) : null;
        g.s(OAK2, BO.cap(1, A), { cut: 'x34', t: .46 }); g.s(IRON, BO.capRing(1.04, .8, A), { cut: 'x26', lead: 3, t: .46 });
        /* 箱蓋內側：被金光照亮的木板 */
        const o = f(0, 0), p = f(1, 0), q = f(1, 180), r = f(0, 180), S = (u, v) => mid(mid(r, q, u), mid(o, p, u), v);
        g.s('#5b3517', [[...o, 1], [...p, 1], [...q, 1], [...r, 1]], { lead: 4.6 });
        for (let i = 0; i < 4; i++) g.s(['#8a4f22', '#a3642c'], cell(S, .06, .02 + i * .225, .94, .02 + (i + 1) * .225), M({ cut: `v${[3, 2, 4, 2][i]}`, lead: 2.4, t: .5, jit: .15 }, L));
        for (const u of [0, .47, .93]) g.s(IRON, cell(S, u, 0, u + .07, .95), M({ cut: 'h3', lead: 2.8, t: .52 }, full ? lit(IRON, '#ffd98a', 214, 250, 130, .6) : null));
        g.s(IRON, cell(S, -.012, .9, 1.012, 1.02), { cut: 'v7', lead: 3.4, t: .6 }); for (const u of [.06, .28, .5, .72, .94]) stud(g, '#e6c37a', ...S(u, .96), 3.8);
        const k = S(.5, .97); g.s('#e0a434', [[k[0] - 13, k[1] - 5, 1], [k[0] + 13, k[1] - 4, 1], [k[0] + 10, k[1] + 24, 0], [k[0], k[1] + 31, 0], [k[0] - 10, k[1] + 23, 0]], { lead: 3, t: .6 }); g.circle('#1a1220', k[0], k[1] + 15, 5, { lead: 0, n: 7 });
      } },
      full && { id: 'rays', pv: [210, 262], par: 'root', draw(g) {
        halo(g, 208, 226, 170, '#ffcf52', .5, .95);
        for (const [x, a, l, w] of [[118, -52, 122, 40], [140, -36, 190, 34], [168, -20, 218, 46], [200, -5, 232, 32], [232, 10, 226, 48], [262, 26, 204, 34], [290, 44, 168, 44]]) ray(g, x, 262, a, 14, w * 1.5, l * 1.12, '#ffe07a', .7);
      } },
      { id: 'body', pv: [210, 384], par: 'root', draw(g) {
        const { front, side, pr, H } = BO, T = 'x';
        if (!full) { /* 空箱：看得見內壁，越往下越暗 */
          const I = (u, v) => pr(u, H, v); g.s('#1d0f16', cell(I, 0, 0, 1, 1), { cut: 'v3', vol: 0, t: .16, lead: 4 }); g.s(['#5a371f', '#4b2c18'], cell(I, 0, .5, 1, 1), { cut: 'v4', vol: 0, t: .3, lead: 2.4 });
        } else {
        /* 開口內的光 */
        g.s('#fff0b0', [[...pr(0, H, 0), 1], [...pr(1, H, 0), 1], [...pr(1, H, 1), 1], [...pr(0, H, 1), 1]], { cut: `r14@214,256`, glow: 1, vol: 0, t: .66, lead: 4 });
        /* 後排財寶：皇冠、權杖、聖杯 */
        g.at(154, 216, { r: -11 }, g => { const c = g.s('#f2b430', '#-37,22 -45,-16 -24,3 -15,-25 0,-1 15,-25 24,3 45,-16 37,22', { cut: 'v7', t: .58, lead: 3.4, glow: .22 }); for (const [x, y, k] of [[-45, -18, '#ff5a6e'], [-15, -27, '#6fd3ff'], [15, -27, '#6fd3ff'], [45, -18, '#ff5a6e']]) g.circle(k, x, y, 5.4, { lead: 2.2, n: 7, glow: .8 }); g.s('#ffdc78', '#-37,12 37,12 36,24 -36,24', { cut: 'v6', lead: 2.4, t: .62, glow: .3 }); });
        g.at(286, 206, { r: 12 }, g => { g.s('#f7c54a', '-26,-34! 26,-34! 22,-8 6,8! 6,30! 20,38! -20,38! -6,30! -6,8! -22,-8', { cut: 'v3+x24', lead: 3.4, t: .58, glow: .22 }); g.circle('#ffdc78', 0, -34, 27, { ry: .3, n: 12, lead: 2.6, t: .64 }); g.circle('#a31c3e', 0, -34, 20, { ry: .24, n: 10, lead: 1.6, glow: .5, t: .55 }); jewel(g, '#63e0a0', 0, -12, 7); });
        g.ink([[232, 246, 0], [262, 150, 0]], 9, { c: '#e9b13c', taper: 'none', a: 1 }); g.gem('#ff8ad8', 266, 136, 17, { lead: 3 }); g.s('#f7c54a', '#252,158 256,142 276,148 270,164', { lead: 2.6, t: .6, glow: .2 });
        /* 金幣山 */
        const R = g.R, heap = []; for (let i = 0; i < 46; i++) { const u = R.range(-1, 1), h = (1 - u * u) * R.range(0, 34); heap.push([212 + u * 112, 262 + u * 6 - h, R.range(10.5, 14)]); } heap.sort((a, b) => a[1] - b[1]);
        for (const [x, y, r] of heap) coin(g, x, y, r, R.range(.42, .66), R.range(-22, 22), R.range(.5, .68));
        jewel(g, '#ff3f5e', 176, 250, 13); jewel(g, '#48b8ff', 246, 258, 14); jewel(g, '#58e08a', 116, 258, 11); jewel(g, '#c07cff', 300, 256, 11); }
        /* 箱身前板 */
        oakBody(g, BO, null); const Li = full ? lit(IRON, '#ffd37a', 156, 268, 96, .6) : null; ironBody(g, BO, Li);
        g.s(OAK, cell(front, 0, H * .66, 1, H), M({ cut: 'v4', lead: 2.8, t: .56 }, full ? lit(OAK, '#ffc858', 156, 262, 120, .7) : null)); for (const u of [.07, .82]) g.s(IRON, cell(front, u, H * .64, u + .115, H + 1), M({ lead: 3, t: .6 }, Li));
        g.s(IRON, cell(front, -.01, H - 8, 1.0, H + 4), M({ cut: 'v8', lead: 3, t: .64 }, Li)); g.s(IRON, cell(side, 0, H - 8, 1.01, H + 4), { cut: 'v4', lead: 3, t: .5 }); scratch(g, BO, '#e2a864');
        const p = front(.505, H - 24); g.at(p[0], p[1], { r: 3.7 }, g => { g.s('#d99a2e', '#-26,-20 26,-20 28,0 18,22 0,30 -18,22 -28,0', { cut: 'r8@0,2', t: .54, lead: 3.6 }); g.s('#1a1220', '-9,-5 0,-13 9,-5 5,5 8,17! -8,17! -5,5', { lead: 2 }); });
        /* 溢出的金幣 */
        if (full) for (const [x, y, r, k, a] of [[92, 268, 13, .6, 16], [132, 274, 12, .5, -8], [196, 275, 14, .62, 12], [258, 281, 13, .5, -14], [312, 262, 12, .55, 30], [286, 292, 12, .9, 20], [104, 296, 12, .92, -12]]) coin(g, x, y, r, k, a, .62);
        if (full) { for (const [x, y, r] of [[30, 376, 14], [58, 388, 13], [318, 382, 14], [350, 372, 13], [342, 391, 12], [384, 384, 13]]) coin(g, x, y, r, .48, g.R.range(-6, 6)); jewel(g, '#ff3f5e', 22, 384, 10); jewel(g, '#48b8ff', 372, 366, 10); }
      } },
      full && { id: 'spark', pv: [210, 170], par: 'root', draw(g) {
        const star = (x, y, r, c) => g.s(c, [[x, y - r, 1], [x + r * .17, y - r * .17, 1], [x + r, y, 1], [x + r * .17, y + r * .17, 1], [x, y + r, 1], [x - r * .17, y + r * .17, 1], [x - r, y, 1], [x - r * .17, y - r * .17, 1]], { lead: 0, glow: 1, t: .8, vol: 0 });
        for (const [x, y, r] of [[96, 170, 13], [128, 112, 9], [196, 132, 15], [228, 74, 10], [318, 126, 12], [342, 188, 9], [70, 224, 8]]) star(x, y, r, '#fff4c0');
      } },
    ].filter(Boolean)
  });
  G.figure('p_chest_open', OPEN(1)); G.figure('p_chest_empty', OPEN(0));

  /* ================= 鎏金聖物箱 ================= */
  const BG = box({ ox: 52, oy: 332, lx: 216, ly: 12, dx: 78, dy: -26, H: 118, hl: 60, Z: 110 });
  const GOLD = ['#e8a92e', '#f6c148', '#d9962a'], GOLD2 = ['#a86a1c', '#bd7a22'], ROY = ['#27469c', '#1f3a86', '#3558b8'];
  G.figure('p_chest_gold', {
    w: 400, h: 378, gy: 364, top: 58, rig: 'static', crop: [38, 66, 280, 280],
    idle: { light: { sy: .03, sx: .03, sp: 1.7 }, root: { sq: .003, sp: 1.6 } },
    parts: [
      { id: 'light', pv: [200, 200], par: 'root', draw(g) {
        halo(g, 200, 190, 198, '#ffc24a', .6, .95); for (let i = 0; i < 9; i++) ray(g, 200 + (i - 4) * 14, 178, -72 + i * 18, 12, 38 + (i & 1) * 14, [150, 158, 172, 162, 178, 162, 172, 158, 150][i], '#ffdb70', .55);
      } },
      { id: 'body', pv: [200, 364], par: 'root', draw(g) {
        const { front, side, pr, H, base } = BG;
        /* 獅爪箱腳 */
        const paw = (x, y) => g.at(x, y, {}, g => { g.s(GOLD, '-20,-24! 20,-24! 22,-4 24,10! -26,10! -22,-4', { cut: 'v3', lead: 3.4, t: .52 }); g.s('#ffd873', '#-24,-24 24,-24 21,-15 -21,-15', { lead: 2.6, t: .64 }); for (const [k, w] of [[-19, 12], [22, 12], [-6, 13], [9, 13]]) { g.s(['#f6c148', '#ffd873'], [[k - w, 26, 1], [k - w * .9, 10, 0], [k, 3, 0], [k + w * .9, 10, 0], [k + w, 26, 1]], { cut: 'h2', lead: 3, t: .6 }); g.s('#fff4cf', [[k - 4, 18, 1], [k + 4, 18, 1], [k, 28, 1]], { lead: 1.8, t: .7 }); } });
        paw(...pr(1, 0, 1).map((v, i) => i ? v + 6 : v - 12), 1);
        /* 側面 */
        g.s(GOLD2, cell(side, 0, 0, 1, H), { cut: 'x40', t: .46 }); { const n = [[...side(.2, 14), 1], [...side(.8, 14), 1], [...side(.8, 66), 1], [...side(.5, 98), 0], [...side(.2, 66), 1]]; g.s(ROY, n, { cut: 'x26', lead: 3.2, t: .46 }); g.gem('#ff5a6e', ...side(.5, 52), 14); }
        /* 正面：三道尖拱龕，藍琺瑯底，中央為日輪 */
        g.s(GOLD, cell(front, 0, 0, 1, H), { cut: 'x46', t: .5 });
        const arch = (u0, u1, y0, ys, yt) => [[...front(u0, y0), 1], [...front(u1, y0), 1], [...front(u1, ys), 1], [...front(lerp(u0, u1, .82), lerp(ys, yt, .62)), 0], [...front((u0 + u1) / 2, yt), 1], [...front(lerp(u0, u1, .18), lerp(ys, yt, .62)), 0], [...front(u0, ys), 1]];
        for (const [a, b] of [[.05, .31], [.69, .95]]) { g.s('#ffd873', arch(a - .012, b + .012, 13, 60, 106), { cut: 'x30', lead: 3, t: .6 }); const n = g.s(ROY, arch(a + .02, b - .02, 19, 60, 96), { cut: `r9@${front((a + b) / 2, 50).join()}`, lead: 2.6, t: .52, glow: .22 }); const c = front((a + b) / 2, 52); g.on(n, g => { for (let i = 0; i < 8; i++) g.s('#ffd873', petal(c[0], c[1], rad(i * 45), 5, 22, 6), { lead: 1.8, glow: .12, t: .56 }); }); g.circle('#8ff0ff', c[0], c[1], 7, { glow: .8, lead: 2.2, n: 8 }); }
        g.s('#f6c148', cell(front, -.015, -5, 1.015, 12), { cut: 'v10', lead: 3.2, t: .54 }); g.s(GOLD2, cell(side, 0, -5, 1.02, 12), { cut: 'v4', lead: 3.2, t: .52 });
        /* 四坡箱蓋 */
        const lx = (u, v) => { const k = v; return pr(lerp(u, lerp(.13, .87, u), k), base + 62 * k, .42 * k); }, rs = (u, v) => pr(lerp(1, .87, v), base + 62 * v, lerp(u, lerp(.42, .58, u), v));
        g.s(GOLD2, [[...rs(0, 0), 1], [...rs(1, 0), 1], [...rs(1, 1), 1], [...rs(0, 1), 1]], { cut: 'x30', t: .5 });
        g.s(GOLD, [[...lx(0, 0), 1], [...lx(1, 0), 1], [...lx(1, 1), 1], [...lx(0, 1), 1]], { cut: 'x40', t: .6 });
        for (const [a, b] of [[.05, .3], [.36, .64], [.7, .95]]) g.s(ROY, cell(lx, a, .14, b, .84), { cut: 'd22', lead: 2.8, t: .56, glow: .2 });
        for (const u of [.115, .235, .765, .885]) jewel(g, u < .5 ? '#ff4f68' : '#5ee39a', ...lx(u, .46), 8.5);
        /* 亮縫與框條 */
        g.s('#ffe388', cell(front, 0, H - 1, 1, base), { cut: 'v9', lead: 2.4, inner: 1, glow: .75, vol: 0, t: .62 }); g.s('#ffdf88', cell(side, 0, H - 1, 1, base), { cut: 'v3', lead: 2.4, inner: 1, glow: 1, vol: 0, t: .62 });
        g.s('#f6c148', cell(front, -.02, H - 14, 1.02, H), { cut: 'v12', lead: 3, t: .54 }); g.s(GOLD2, cell(side, -.02, H - 14, 1.02, H), { cut: 'v4', lead: 3, t: .56 }); g.s('#f6c148', cell(front, -.02, base, 1.02, base + 13), { cut: 'v11', lead: 3, t: .58 }); g.s(GOLD2, cell(side, -.02, base, 1.02, base + 13), { cut: 'v4', lead: 3, t: .58 });
        /* 脊飾與王冠 */
        const ridge = (u, v) => pr(lerp(.11, .89, u), base + 60 + 13 * v, .46); g.s('#f6c148', cell(ridge, 0, 0, 1, 1), { cut: 'v9', lead: 3, t: .56 }); for (let i = 0; i < 9; i++) { if (i === 4) continue; const p = ridge(.06 + i * .11, 1); g.s(GOLD, [[p[0] - 7, p[1] + 2, 1], [p[0] - 8, p[1] - 9, 0], [p[0], p[1] - 19, 1], [p[0] + 8, p[1] - 9, 0], [p[0] + 7, p[1] + 2, 1]], { lead: 2.4, t: .62 }); }
        { const p = ridge(.5, .6); g.at(p[0], p[1] - 24, {}, g => { for (let i = 0; i < 9; i++) { const a = rad(-180 + i * 22.5), r1 = i & 1 ? 34 : 46; g.s(i & 1 ? '#fff0b0' : '#f6c148', [[Math.cos(a - .27) * 14, Math.sin(a - .27) * 14, 1], [Math.cos(a) * r1, Math.sin(a) * r1, 1], [Math.cos(a + .27) * 14, Math.sin(a + .27) * 14, 1]], { lead: 1.8, t: .66, glow: .4 }); } g.circle('#ffd873', 0, 0, 19, { n: 12, lead: 3, cut: 'r8@0,0' }); g.circle('#ff4f68', 0, 0, 12, { n: 9, lead: 2.6, glow: 1, cut: 'r6@0,0', jit: .2 }); }); }
        /* 角柱小尖塔 */
        const spire = (x, y, h) => { g.s(GOLD, [[x - 9, y, 1], [x + 9, y, 1], [x + 9, y - h, 1], [x - 9, y - h, 1]], { cut: 'h5', lead: 3, t: .6 }); g.s('#ffd873', [[x - 12, y - h, 1], [x + 12, y - h, 1], [x, y - h - 36, 1]], { cut: 'h2', lead: 3, t: .62 }); g.circle('#fff0b0', x, y - h - 38, 5, { lead: 2.2, n: 7, glow: .7 }); };
        { const p = pr(1, -4, 1); spire(p[0], p[1], H + 10); } paw(...pr(0, 0, 0).map((v, i) => i ? v + 6 : v + 12), 1); paw(...pr(1, 0, 0).map((v, i) => i ? v + 6 : v - 6), 1); { const a = pr(0, -4, 0), b = pr(1, -4, 0); spire(a[0], a[1], H + 14); spire(b[0], b[1], H + 14); }
        /* 鎖鍊與心形大鎖 */
        const c = front(.5, 62); chain(g, [[...front(-.05, H + 2), 0], [...front(.25, 74), 0], [c[0] - 26, c[1] - 14, 0]], 15, ['#9fb0cc', '#8494b4']); chain(g, [[c[0] + 26, c[1] - 14, 0], [...front(.75, 76), 0], [...front(1.03, H + 2), 0], [...side(.6, H - 22), 0], [...side(1.0, H - 4), 0]], 15, ['#9fb0cc', '#8494b4']); chain(g, [[...front(-.04, 22), 0], [...front(.24, 34), 0], [c[0] - 24, c[1] + 16, 0]], 15, ['#9fb0cc', '#8494b4']); chain(g, [[c[0] + 24, c[1] + 16, 0], [...front(.76, 34), 0], [...front(1.03, 24), 0]], 15, ['#9fb0cc', '#8494b4']);
        g.at(c[0], c[1], { r: 3 }, g => {
          g.s('#8494b4', [...arc(0, -30, 21, 26, 180, 360, 8, 1), ...arc(0, -30, 12, 17, 360, 180, 8, 1)], { cut: 'r6@0,-28', lead: 3.2, t: .6 });
          g.s('#d9962a', '#-38,-30 38,-30 42,-6 34,24 0,48 -34,24 -42,-6', { cut: 'r11@0,4', lead: 4.4, t: .5 }); g.s('#ffd873', '#-28,-21 28,-21 31,-4 24,17 0,35 -24,17 -31,-4', { cut: 'r9@0,2', lead: 2.6, t: .6 }); g.circle('#8e1c34', 0, 2, 17, { n: 12, lead: 3 }); jewel(g, '#ff4f68', 0, 3, 13, { glow: 1 }); for (const [x, y] of [[-31, -23], [31, -23], [0, 41]]) stud(g, '#fff0bd', x, y, 3.6);
        });
      } },
    ]
  });

  /* ================= 詛咒寶箱 ================= */
  const BC = box({ ox: 58, oy: 340, lx: 210, ly: 14, dx: 80, dy: -28, H: 116, hl: 64, Z: 112 });
  const BLK = ['#2c2a3c', '#363348', '#232132'], BLK2 = ['#1c1a28', '#242234'];
  G.figure('p_chest_cursed', {
    w: 404, h: 372, gy: 354, top: 92, rig: 'static', crop: [44, 112, 246, 246],
    idle: { smoke: { sy: .07, dx: 6, sp: 1.1 }, eye: { sx: .03, sy: .06, sp: 2.2 }, root: { sq: .005, sp: 1.2 } },
    parts: [
      { id: 'smoke', pv: [200, 220], par: 'root', draw(g) {
        halo(g, 200, 214, 196, '#7a2ad0', .6, .85);
        const S = (c, p, a, gl) => g.s(c, p, { lead: 0, inner: 0, vol: .5, jit: .06, a, glow: gl || 0, cut: 'x60' });
        /* 黑煙：往上捲成鉤 */
        S('#2a1440', '70,236! 26,206 34,160 12,128 22,86 58,78! 40,102 44,128 66,152 64,184 96,206!', .74); S('#3c1c5e', '92,196! 74,150 98,112 76,72 92,28 134,18! 112,44 114,76 134,108 124,146 148,184!', .7); S('#2a1440', '176,156! 162,118 188,88 170,54 188,16 226,4! 208,32 212,58 230,90 216,120 232,152!', .76); S('#3c1c5e', '258,158! 262,118 292,96 280,58 304,24 346,24! 322,46 324,76 334,108 312,136 318,170!', .7); S('#2a1440', '322,206! 350,180 336,146 356,112 394,112! 376,134 380,160 392,186 366,208 344,236!', .74);
        for (const p of ['58,214 38,180 44,150 28,118 36,96', '108,176 96,140 114,106 98,68 112,38', '196,144 184,112 204,82 190,48 206,22', '286,150 284,114 308,86 302,52 322,34', '352,206 366,178 356,146 374,122']) g.ink(p, 5.5, { c: '#a14cf0', a: .8, glow: .8, taper: 'end' });
      } },
      { id: 'body', pv: [200, 354], par: 'root', draw(g) {
        const { front, side, pr, H, base } = BC, V = lit(BLK, '#8a3ae0', ...front(.5, 60), 124, .55), Vb = lit(['#4a4760', '#565270'], '#b06aff', ...front(.5, 60), 130, .5);
        /* 地面滲出的裂紋 */
        for (const p of ['56,350 34,342 20,352 4,346', '120,358 110,366 86,364 70,370', '262,362 284,368 312,362 336,370', '352,322 372,330 384,322 400,330']) g.ink(p, 5, { c: '#c06bff', glow: 1, a: 1, taper: 'end' });
        g.s(BLK, cell(front, 0, 0, 1, H), M({ cut: 'x44', t: .52 }, V)); g.s(BLK2, cell(side, 0, 0, 1, H), { cut: 'x38', t: .56 });
        /* 尖牙箍條 */
        const fang = (f, u, w, y, d) => { const a = f(u - w, y), b = f(u + w, y), c = f(u, y + d); g.s('#5d5876', [[...a, 1], [...b, 1], [...c, 1]], { lead: 2.4, t: .6 }); };
        for (const u of [.06, .83]) { g.s(['#4a4760', '#565270'], cell(front, u, -3, u + .11, H), M({ cut: 'h3', lead: 3.4, t: .54 }, Vb)); for (const y of [22, 60, 96]) { const p = front(u + .055, y); g.s('#6d678a', [[p[0], p[1] - 9, 1], [p[0] + 8, p[1], 1], [p[0], p[1] + 9, 1], [p[0] - 8, p[1], 1]], { lead: 2.2, t: .4 }); g.s('#b9b2d8', [[p[0], p[1] - 9, 1], [p[0], p[1], 1], [p[0] - 8, p[1], 1]], { lead: 0, t: .62 }); } }
        g.s(['#4a4760', '#565270'], cell(front, -.01, -4, 1, 11), M({ cut: 'v6', lead: 3.2, t: .5 }, Vb)); g.s(['#3a3750', '#454160'], cell(side, 0, -4, 1.01, 11), { cut: 'v3', lead: 3.2, t: .5 }); g.s(['#3a3750', '#454160'], cell(side, .78, 0, 1.01, H), { cut: 'h3', lead: 3, t: .5 });
        /* 紫焰縫隙 */
        g.s('#d08cff', cell(front, 0, H - 2, 1, base), { cut: 'v9', lead: 2.4, inner: 1, glow: 1, vol: 0, t: .6, jit: .2 }); g.s('#a14cf0', cell(side, 0, H - 2, 1, base), { cut: 'v4', lead: 2.4, inner: 1, glow: 1, vol: 0, t: .56, jit: .2 });
        const f = BC.lid(1), f2 = BC.lid(1.06), Vl = lit(BLK, '#8a3ae0', ...front(.5, 116), 100, .5);
        g.s(BLK2, BC.cap(1), { cut: 'x34', t: .52 }); g.s(['#3a3750', '#454160'], BC.capRing(1.04, .8), { cut: `r9@${side(.5, base).join()}`, lead: 3, t: .52 });
        for (let i = 0; i < 3; i++) g.s(BLK, cell(f, 0, VIS * i / 3, 1, VIS * (i + 1) / 3, 3), M({ cut: 'v4+x44', lead: 2.8, t: .5 + i * .05 }, Vl));
        for (const u of [.06, .83]) { g.s(['#4a4760', '#565270'], cell(f2, u, -2, u + .11, VIS + 3, 6), M({ cut: 'h4', lead: 3.4, t: .58 }, Vb)); for (const th of [22, 58, 92]) { const p = f2(u + .055, th), q = BC.lid(1.5)(u + .055, th); g.s('#8a84a8', [[p[0] - 8, p[1] + 2, 1], [p[0] + 8, p[1] + 3, 1], [q[0], q[1], 1]], { cut: 'v2', lead: 2.4, t: .6 }); } }
        g.s(['#4a4760', '#565270'], cell(f2, -.005, 0, 1, 14), M({ cut: 'v7', lead: 3, t: .6 }, Vb)); g.s(['#3a3750', '#454160'], cell(side, 0, base, 1, base + 13), { cut: 'v3', lead: 3, t: .52 });
        for (let i = 0; i < 9; i++) { fang(front, .06 + i * .11, .042, base - 1, -17); }
        /* 交叉鎖鍊 */
        const K = ['#6c6788', '#7d779a'], c = front(.5, 62); for (const [p, q, r] of [[front(-.03, H + 28), front(.2, 100), front(.33, 86)], [front(.67, 84), front(.82, 98), front(1.02, H + 30)], [front(-.03, 8), front(.2, 24), front(.34, 36)], [front(.66, 36), front(.8, 24), front(1.02, 6)]]) chain(g, [[...p, 0], [...q, 0], [...r, 0]], 15, K); chain(g, [[...side(.02, H + 30), 0], [...side(.5, 70), 0], [...side(1.02, 24), 0]], 14, K);
        /* 眼印的鐵框 */
        g.at(c[0], c[1], { r: 3.7 }, g => { for (let i = 0; i < 12; i++) { const a = rad(i * 30 + 15), r = 62; g.s(['#4a4760', '#5d5876'], [[Math.cos(a - .15) * 46, Math.sin(a - .15) * 42, 1], [Math.cos(a) * r, Math.sin(a) * r * .88, 1], [Math.cos(a + .15) * 46, Math.sin(a + .15) * 42, 1]], { lead: 2.4, t: .58 }); } g.circle(['#4a4760', '#565270'], 0, 0, 51, { ry: .88, n: 18, cut: 'r14@0,0', lead: 4, t: .56 }); g.circle('#12081e', 0, 0, 41, { ry: .86, n: 16, lead: 2.6 }); });
      } },
      { id: 'eye', pv: [163, 285], par: 'body', draw(g) {
        const c = BC.front(.5, 62); g.at(c[0], c[1], { r: 3.7 }, g => {
          g.s(['#7a2ad0', '#9a48f0', '#5a1aa8'], '-39,2! -20,-21 6,-25 28,-13 39,1! 24,17 0,23 -24,15', { cut: 'r14@0,0', glow: .8, lead: 3, t: .5, vol: .3 }); const i = g.circle('#d9a0ff', 0, -1, 18, { n: 14, cut: 'r10@0,-1', glow: 1, lead: 2.4, t: .6, jit: .2 }); g.circle('#fff0ff', 0, -1, 9.5, { n: 10, lead: 0, glow: 1, t: .8 }); g.s('#0a0412', '0,-21! 5.5,-2 0,19! -5.5,-2', { lead: 0, vol: 0, t: .2 }); g.ink('-41,1 -20,-24 6,-29 30,-16 41,0', 8); g.ink('-38,4 -22,18 0,26 26,19 38,3', 5);
          g.s('#ffd0ff', '-10,-13 -4,-14 -6,-8', { lead: 0, glow: 1, t: .9 });
        });
      } },
    ]
  });
})(globalThis.G);
