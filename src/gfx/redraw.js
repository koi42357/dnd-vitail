/* 逐格重畫：把一個角色的插圖照每一格的姿勢整個重算一次（播放在 reel.js）。
   不是轉動剪好的部件：每一塊玻璃、每一條鉛線的每一個點，都跟著骨頭、脊椎、布料算出新的位置再畫。
   - 身體是一根會彎的脊椎，胸和骨盆各自能轉：表面的花紋往旁邊滑，輪廓跟著變窄
   - 手腳在 3D 裡解關節，手腕、腳跟各有角度，關節的地方平滑彎過去
   - 披風、尾巴、頭髮、飾帶是有慣性的布，晚一點跟上身體

   G.redraw(名稱, {
     fig 誰、skills 哪些招式
     neck 後頸、pel 骨盆中心（插圖座標，下同）、W [[高度 0 骨盆~1 後頸, 左半寬, 右半寬]…]、turn 平常胸口轉了幾度
     arm {F,B}：{ a 肩, b 肘, c 握拳中心, z:[肘,手 往鏡頭多遠] }；leg {F,B}：{ a 髖, b 膝, c 踝, ball 腳掌 }
     bind {部件: 'body'|'head'|'armF'|'handF'|'legB'|'skirt'|…  或 { at, up:[只跟上臂的形狀], fore:[只跟前臂], hand:[跟手腕] }}
     soft {部件: { at 掛在哪裡, ch [[點…]…] 布的骨線（第一點釘住）, k 硬度, d 阻力, turn 跟著轉多少 }}
     face { c 臉的中心, r 半徑, d 深度, up:[[x,y,半徑,深度]…] 比臉更凸的地方 }
     keys [{ f 第幾格（一秒 60 格）, … }]，沒寫的就是平常的樣子；br:1 到這裡速度中斷（撞擊）
     tip 武器尖端、base 往柄的一點、on 跟著哪隻手 })

   low: y 比這裡低的形狀當前襟。bind 也可以是 f => …（拔劍前後掛在不同地方）；o:{ 第幾個形狀: 跟著誰 }；extra(s, 姿勢) 加自己的綁法到 s.W

   姿勢欄位都是「和平常差多少」：
   pel [x,y,前傾,轉身]　ch [前傾,轉身,伸長]　hd [前傾,轉頭,抬低頭]　eye 瞇眼（負的是睜大）
   hF/hB 手 [x,y,z]（跟著後頸走）　eF/eB 手肘 [x,y,z] 往哪邊偏　wF/wB 手腕與武器 [角度, 縮短]
   lF/lB 腳 [x,y,腳跟抬起,整隻腳的角度]（跟著地面，不動就是踩住）　w 風 [x,y] */
(function (G) {
  'use strict';
  const Art = G.art, D = Math.PI / 180, { clamp, lerp, smooth } = G, TAU = Math.PI * 2;
  const rot = (x, y, a) => { const c = Math.cos(a), s = Math.sin(a); return [x * c - y * s, x * s + y * c]; };
  const CH = { pel: 4, ch: 3, hd: 3, eye: 1, hF: 3, hB: 3, eF: 3, eB: 3, wF: 2, wB: 2, lF: 4, lB: 4, w: 2, x: 4 };
  const segD = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t); };

  /* 保形三次曲線：經過每一張原畫、不會衝過頭 */
  function curve(keys) {
    const A = keys.map(k => Object.keys(CH).flatMap(c => { const v = k[c] == null ? [] : [].concat(k[c]); return Array.from({ length: CH[c] }, (_, i) => v[i] || 0); })), n = A.length, m = A[0].length, L = [], R = [];
    for (let i = 0; i < n; i++) { L.push([]); R.push([]); for (let c = 0; c < m; c++) { const d = (a, b) => (A[b][c] - A[a][c]) / (keys[b].f - keys[a].f); if (!i || i === n - 1) { L[i][c] = R[i][c] = 0; continue; } const p = d(i - 1, i), q = d(i, i + 1); if (keys[i].br) { L[i][c] = p * 1.25; R[i][c] = q; } else L[i][c] = R[i][c] = p * q <= 0 ? 0 : 2 * p * q / (p + q); } }
    return f => { let i = 0; while (i < n - 2 && f >= keys[i + 1].f) i++; const a = keys[i], h = keys[i + 1].f - a.f, t = clamp((f - a.f) / h, 0, 1), t2 = t * t, t3 = t2 * t, o = { f }; let c = 0; for (const k in CH) { o[k] = []; for (let j = 0; j < CH[k]; j++, c++) o[k].push((2 * t3 - 3 * t2 + 1) * A[i][c] + (t3 - 2 * t2 + t) * h * R[i][c] + (3 * t2 - 2 * t3) * A[i + 1][c] + (t3 - t2) * h * L[i + 1][c]); } return o; };
  }

  /* 骨頭：a→b 變成 a'→b'，沿骨頭照長度縮短，橫向的粗細不變 */
  const bone = (a, b, a2, b2) => { const x = b[0] - a[0], y = b[1] - a[1], L = Math.hypot(x, y) || 1, X = b2[0] - a2[0], Y = b2[1] - a2[1], M = Math.hypot(X, Y) || 1, ex = x / L, ey = y / L, fx = X / M, fy = Y / M, r = M / L; return p => { const dx = p[0] - a[0], dy = p[1] - a[1], u = (dx * ex + dy * ey) * r, v = dy * ex - dx * ey; return [a2[0] + fx * u - fy * v, a2[1] + fy * u + fx * v]; }; };
  /* 兩段骨頭的 3D 關節 */
  function ik(a, c, l1, l2, pole) {
    let d = c.map((v, i) => v - a[i]), L = Math.hypot(...d) || 1; const M = (l1 + l2) * .998; if (L > M) { c = a.map((v, i) => v + d[i] * M / L); d = d.map(v => v * M / L); L = M; } L = Math.max(L, Math.abs(l1 - l2) * 1.02 + .5);
    const x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), y = Math.sqrt(Math.max(0, l1 * l1 - x * x)), n = d.map(v => v / L), k = pole[0] * n[0] + pole[1] * n[1] + pole[2] * n[2], q = pole.map((v, i) => v - n[i] * k), l = Math.hypot(...q) || 1; return { b: a.map((v, i) => v + n[i] * x + q[i] / l * y), c };
  }

  /* ---------- 一格的姿勢 → 每一種綁法怎麼把插圖上的點搬過去 ---------- */
  function pose(d, p) {
    const s = { p, W: {} }, W = s.W, P0 = d.pel, N0 = d.neck, L = Math.hypot(N0[0] - P0[0], N0[1] - P0[1]), a0 = Math.atan2(N0[0] - P0[0], P0[1] - N0[1]), up = [Math.sin(a0), -Math.cos(a0)], sd = [-up[1], up[0]], T0 = (d.turn == null ? 25 : d.turn) * D;
    const lean = t => a0 + lerp(p.pel[2], p.ch[0], smooth(clamp(t, 0, 1))) * D, yaw = t => lerp(p.pel[3], p.ch[1], smooth(clamp(t, 0, 1))) * D, st = 1 + p.ch[2];
    const B0 = [P0[0] + p.pel[0], P0[1] + p.pel[1]], cv = [B0], n = 16; for (let i = 0; i < n; i++) { const a = lean((i + .5) / n), q = cv[i]; cv.push([q[0] + Math.sin(a) * L * st / n, q[1] - Math.cos(a) * L * st / n]); }
    const spine = t => { if (t <= 0) { const a = lean(0); return [B0[0] + Math.sin(a) * L * t, B0[1] - Math.cos(a) * L * t]; } if (t >= 1) { const a = lean(1), q = cv[n]; return [q[0] + Math.sin(a) * L * (t - 1), q[1] - Math.cos(a) * L * (t - 1)]; } const u = t * n, i = Math.min(n - 1, Math.floor(u)); return [lerp(cv[i][0], cv[i + 1][0], u - i), lerp(cv[i][1], cv[i + 1][1], u - i)]; };
    const half = t => { const H = d.W; let i = 0; while (i < H.length - 2 && t > H[i + 1][0]) i++; const a = H[i], b = H[i + 1], k = smooth(clamp((t - a[0]) / (b[0] - a[0]), 0, 1)); return [lerp(a[1], b[1], k), lerp(a[2], b[2], k)]; };
    const wide = q => Math.hypot(Math.cos(q), .72 * Math.sin(q)) / Math.hypot(Math.cos(T0), .72 * Math.sin(T0));
    const body = q => { const dx = q[0] - P0[0], dy = q[1] - P0[1], t = (dx * up[0] + dy * up[1]) / L, u = dx * sd[0] + dy * sd[1], [l, r] = half(t), c = (r - l) / 2, h = (l + r) / 2, y = yaw(t), k = clamp((u - c) / h, -1, 1), fi = Math.asin(k), e = clamp(y, -.72, .72), f = wide(T0 + y), v = c * f + h * f * Math.sin(fi + e * (1 - (fi / 1.5708) ** 2)) + (Math.abs(u - c) > h ? u - c - Math.sign(u - c) * h : 0), S = spine(t), a = lean(t); return [S[0] + Math.cos(a) * v, S[1] + Math.sin(a) * v]; };
    W.body = body; s.neck = spine(1); const nd = [s.neck[0] - N0[0], s.neck[1] - N0[1]];
    /* 肩膀：轉身時前後交錯，不只是往旁邊縮 */
    const joint = (q, y, z0) => { const dx = q[0] - P0[0], dy = q[1] - P0[1], t = (dx * up[0] + dy * up[1]) / L, u = dx * sd[0] + dy * sd[1], S = spine(t), a = lean(t), H = u / Math.cos(T0), v = H * Math.cos(T0 + y) + z0 * Math.sin(y); return [S[0] + Math.cos(a) * v, S[1] + Math.sin(a) * v, -H * Math.sin(T0 + y) + z0 * Math.cos(y)]; };
    /* 頭 */
    const hc = d.face.c, hr = p.hd[0] * D, hp = d.headPv || N0, hq = body(hp), hy = Math.sin(p.hd[1] * D), hn = Math.sin(p.hd[2] * D), eyes = d.face.eyes || [];
    const headR = q => { let x = q[0] - hc[0], y = q[1] - hc[1]; for (const [ex, ey, er] of eyes) { const k = Math.max(0, 1 - ((q[0] - ex) ** 2 + (q[1] - ey) ** 2) / (er * er)); if (k) y -= (q[1] - ey) * clamp(p.eye[0], -.6, .85) * Math.min(1, k * 2.2); } const r2 = (x * x + y * y) / d.face.r ** 2; let z = r2 < 1 ? d.face.d * (1 - r2) : -d.face.d * .35 * Math.min(1, r2 - 1); for (const [bx, by, br, bz] of d.face.up || []) { const k = 1 - ((q[0] - bx) ** 2 + (q[1] - by) ** 2) / (br * br); if (k > 0) z += bz * smooth(k); } x += z * hy; y += z * hn; const o = rot(x + hc[0] - hp[0], y + hc[1] - hp[1], hr); return [hq[0] + o[0], hq[1] + o[1]]; };
    W.head = q => { const k = smooth(clamp((q[1] - hp[1] + (d.neckUp || 6)) / (d.neckLen || 34), 0, 1)), a = k < 1 ? headR(q) : 0; if (!k) return a; const b = body(q); return k < 1 ? [lerp(a[0], b[0], k), lerp(a[1], b[1], k)] : b; };
    W.skull = headR; s.head = headR(hc);
    /* 手 */
    for (const S of ['F', 'B']) {
      const A = d.arm[S], za = joint([A.a[0], A.a[1]], 0, A.z0 || 0)[2], r0 = [A.a[0], A.a[1], za], rb = [A.b[0], A.b[1], za + A.z[0]], rc = [A.c[0], A.c[1], za + A.z[1]], l1 = Math.hypot(rb[0] - r0[0], rb[1] - r0[1], A.z[0]), l2 = Math.hypot(rc[0] - rb[0], rc[1] - rb[1], A.z[1] - A.z[0]);
      const ax = rc.map((v, i) => v - r0[i]), al = ax[0] ** 2 + ax[1] ** 2 + ax[2] ** 2, m = ((rb[0] - r0[0]) * ax[0] + (rb[1] - r0[1]) * ax[1] + (rb[2] - r0[2]) * ax[2]) / al, po = rb.map((v, i) => v - r0[i] - ax[i] * m), pl = Math.hypot(...po) || 1, h = p['h' + S], e = p['e' + S], w = p['w' + S];
      const a = joint(A.a, yaw(1), A.z0 || 0); let c = [A.c[0] + nd[0] + h[0], A.c[1] + nd[1] + h[1], rc[2] + h[2]];
      if (d.two && d.two.on !== S) { const q = s['h' + d.two.on], g = rot(...squash(d.two, d.two.at[0] - d.arm[d.two.on].c[0], d.two.at[1] - d.arm[d.two.on].c[1], q.t), q.w), k = clamp(1 - p.x[0], 0, 1); c = [lerp(c[0], q.c[0] + g[0], k), lerp(c[1], q.c[1] + g[1], k), lerp(c[2], q.z + (d.two.z || 0), k)]; }
      const r = ik(a, c, l1, l2, po.map((v, i) => v / pl + e[i])), U = bone(A.a, A.b, a, r.b), V = bone(A.b, A.c, r.b, r.c), F = Math.atan2(r.c[1] - r.b[1], r.c[0] - r.b[0]) - Math.atan2(A.c[1] - A.b[1], A.c[0] - A.b[0]), wa = w[0] * D + (A.free ? F : 0), g = A.soft || 26;
      const hand = q => { const o = squash(d.axis && d.axis[S], q[0] - A.c[0], q[1] - A.c[1], w[1]), t = rot(o[0], o[1], wa); return [r.c[0] + t[0], r.c[1] + t[1]]; };
      s['h' + S] = { c: r.c, w: wa, t: w[1], z: r.c[2], a, b: r.b }; W['up' + S] = U; W['fore' + S] = V; W['hand' + S] = hand; W['fist' + S] = q => { const t = rot(q[0] - A.c[0], q[1] - A.c[1], wa); return [r.c[0] + t[0], r.c[1] + t[1]]; };
      W['arm' + S] = q => { const k = smooth(clamp((segD(q, A.a, A.b) - segD(q, A.b, A.c)) / g + .5, 0, 1)), x = k < 1 ? U(q) : 0, y = k ? V(q) : 0; return !k ? x : k === 1 ? y : [lerp(x[0], y[0], k), lerp(x[1], y[1], k)]; };
    }
    /* 腳 */
    for (const S of ['F', 'B']) {
      const A = d.leg[S], l = p['l' + S], sl = 1.012, l1 = Math.hypot(A.b[0] - A.a[0], A.b[1] - A.a[1]) * sl, l2 = Math.hypot(A.c[0] - A.b[0], A.c[1] - A.b[1]) * sl, hx = A.a[0] - P0[0], pa = p.pel[2] * D, hy2 = Math.cos(T0 + p.pel[3] * D) / Math.cos(T0), ho = rot(hx * lerp(1, hy2, .8), A.a[1] - P0[1], pa), a = [B0[0] + ho[0], B0[1] + ho[1]];
      const wh = l[3] * D, he = l[2] * D, ba = [A.ball[0] + l[0], A.ball[1] + l[1]], o = rot(A.c[0] - A.ball[0], A.c[1] - A.ball[1], he + wh), c = [ba[0] + o[0], ba[1] + o[1]]; let dx = c[0] - a[0], dy = c[1] - a[1], q = Math.hypot(dx, dy), M = l1 + l2, b;
      const R = Math.hypot(A.c[0] - A.a[0], A.c[1] - A.a[1]), sg = Math.sign((A.b[0] - A.a[0]) * (A.c[1] - A.a[1]) - (A.b[1] - A.a[1]) * (A.c[0] - A.a[0])) || 1, kn = A.knee == null ? sg : A.knee;
      if (q >= M) b = [a[0] + dx * l1 / M, a[1] + dy * l1 / M]; else { const x = (l1 * l1 - l2 * l2 + q * q) / (2 * q), y = Math.sqrt(Math.max(0, l1 * l1 - x * x)) * kn; b = [a[0] + dx / q * x + dy / q * y, a[1] + dy / q * x - dx / q * y]; }
      const U = bone(A.a, A.b, a, b), V = bone(A.b, A.c, b, c), g = A.soft || 34;
      const foot = q => { const k = smooth(clamp((q[0] - A.ball[0] + 7) / 14, 0, 1)), t = rot(q[0] - A.ball[0], q[1] - A.ball[1], wh + he * (1 - k)); return [ba[0] + t[0], ba[1] + t[1]]; };
      s['l' + S] = { a, b, c, ball: ba }; W['thigh' + S] = U; W['shin' + S] = V; W['foot' + S] = foot; W['leg' + S] = q => { const f = smooth(clamp((q[1] - A.c[1] + 12) / 20, 0, 1)); if (f === 1) return foot(q); const k = smooth(clamp((segD(q, A.a, A.b) - segD(q, A.b, A.c)) / g + .5, 0, 1)), x = U(q), y = V(q), z = [lerp(x[0], y[0], k), lerp(x[1], y[1], k)]; if (!f) return z; const t = foot(q); return [lerp(z[0], t[0], f), lerp(z[1], t[1], f)]; };
    }
    /* 長袍：上面跟骨盆，越往下越跟著兩隻腳 */
    const hy0 = d.hem ? d.hem[0] : P0[1] + 10, hy1 = d.hem ? d.hem[1] : P0[1] + 160, kx = d.hem && d.hem[2] || 40; W.skirt = q => { const k = smooth(clamp((q[1] - hy0) / (hy1 - hy0), 0, 1)), b = body(q); if (!k) return b; const m = smooth(clamp((q[0] - P0[0]) / kx / 2 + .5, 0, 1)), knee = S => { const A = d.leg[S], l = s['l' + S], j = clamp((q[1] - A.b[1]) / (A.c[1] - A.b[1]), 0, 1), u = clamp((q[1] - A.a[1]) / (A.b[1] - A.a[1]), 0, 1), o = [lerp(l.a[0] - A.a[0], l.b[0] - A.b[0], u), lerp(l.a[1] - A.a[1], l.b[1] - A.b[1], u)]; return [q[0] + lerp(o[0], l.c[0] - A.c[0], j), q[1] + lerp(o[1], (l.c[1] - A.c[1]) * .5, j)]; }, f = knee('F'), g = knee('B'); return [lerp(b[0], lerp(f[0], g[0], m), k), lerp(b[1], lerp(f[1], g[1], m), k)]; };
    /* 前襟：從腰帶垂下來，長度不變，蹲低時才縮一點、不會插進地裡 */
    const mid = (s.lF.b[0] + s.lB.b[0] - d.leg.F.b[0] - d.leg.B.b[0]) / 2; W.apron = q => { if (q[1] <= hy0) return body(q); const b = body([q[0], hy0]), l = hy1 - hy0, k = clamp((d.gy - 16 - b[1]) / l, .55, 1), u = (q[1] - hy0) / l; return [b[0] + (mid - (b[0] - q[0])) * .7 * Math.min(1, u) - Math.sin(p.pel[2] * D) * (q[1] - hy0) * .3, b[1] + (q[1] - hy0) * k]; };
    if (d.extra) d.extra(s, p, { rot, squash, D });
    return s;
  }
  /* 武器往鏡頭轉時沿著自己的軸縮短 */
  const squash = (ax, x, y, t) => { if (!ax || !t) return [x, y]; const a = (ax.a == null ? ax : ax.a) * D, u = x * Math.cos(a) + y * Math.sin(a), v = y * Math.cos(a) - x * Math.sin(a), k = 1 - t; return [u * k * Math.cos(a) - v * Math.sin(a), u * k * Math.sin(a) + v * Math.cos(a)]; };

  /* ---------- 布：骨線上的點有慣性，拉回平常掛著的樣子 ---------- */
  function simulate(d, at) {
    const S = [], end = d.keys[d.keys.length - 1].f, C = {}; for (const id in d.soft || {}) { const o = d.soft[id], P = [], I = []; o.ch.forEach((c, i) => { I.push(c.map((q, j) => { P.push({ r: q, i, j, p: q.slice(), o: q.slice(), v: 1 }); return P.length - 1; })); }); const K = [], link = (a, b, k) => { if (a != null && b != null) K.push([a, b, Math.hypot(P[a].r[0] - P[b].r[0], P[a].r[1] - P[b].r[1]), k]); }; I.forEach((c, i) => c.forEach((n, j) => { link(n, c[j + 1], 1); link(n, c[j + 2], .5); link(n, c[j + 3], .25); if (I[i + 1]) link(n, I[i + 1][j], .6); })); C[id] = { o, P, K, I }; }
    let last = pose(d, at(0)); for (let f = 0; f <= end; f++) {
      const s = pose(d, at(f)); s.soft = {};
      for (const id in C) {
        const { o, P, K } = C[id], W = s.W[o.at], V = last.W[o.at], root = o.ch.map(c => [W(c[0]), V(c[0]), c[0]]), T = P.map(q => { const g = root[q.i], a = W(q.r), t = o.turn == null ? .5 : o.turn; return [lerp(g[0][0] + q.r[0] - g[2][0], a[0], t), lerp(g[0][1] + q.r[1] - g[2][1], a[1], t)]; }), pin = o.pin || 1, SUB = 3, low = Math.min(d.gy - 14, Math.max(...P.map(q => q.r[1])) + 4);
        for (let u = 1; u <= SUB; u++) {
          for (let i = 0; i < P.length; i++) { const q = P[i], g = root[q.i]; if (q.j < pin) { const a = W(q.r), b = V(q.r); q.p = [lerp(b[0], a[0], u / SUB), lerp(b[1], a[1], u / SUB)]; continue; } const k = (o.k || .02) * (o.soft === 0 ? 1 : lerp(1.6, .7, q.j / 6)), dr = o.d || .95; let vx = (q.p[0] - q.o[0]) * dr, vy = (q.p[1] - q.o[1]) * dr; const l = Math.hypot(vx, vy), m = l > 9 ? 9 / l : 1; q.o = q.p; q.p = [q.p[0] + vx * m + (T[i][0] - q.p[0]) * k + s.p.w[0] * .12 * (o.air || 1), q.p[1] + vy * m + (T[i][1] - q.p[1]) * k + s.p.w[1] * .12 * (o.air || 1)]; }
          for (let it = 0; it < 4; it++) for (const [a, b, L, k] of K) { const A = P[a], B = P[b], dx = B.p[0] - A.p[0], dy = B.p[1] - A.p[1], l = Math.hypot(dx, dy) || 1, e = (l - L) / l * k, fa = A.j < pin ? 0 : B.j < pin ? 1 : .5, fb = B.j < pin ? 0 : 1 - fa; A.p = [A.p[0] + dx * e * fa, A.p[1] + dy * e * fa]; B.p = [B.p[0] - dx * e * fb, B.p[1] - dy * e * fb]; }
          /* 披風貼著背：往前甩也不會穿過身體跑到前面 */
          if (o.wall) for (const q of P) { if (q.j < pin) continue; const g = root[q.i], up = g[0][0] - g[2][0], m = q.r[0] + o.wall + lerp(up, s.p.pel[0], Math.min(1, q.j / 4)); if (q.p[0] > m) q.p[0] = m; }
          if (!o.fly) for (const q of P) if (q.p[1] > low) q.p[1] = low;
        }
        s.soft[id] = P.map(q => [q.r[0], q.r[1], q.p[0], q.p[1]]);
      }
      S[f] = s; last = s;
    } return S;
  }
  /* 布上任何一點：照附近的骨線點平移加旋轉 */
  const mls = L => q => { let sw = 0, px = 0, py = 0, qx = 0, qy = 0; const w = []; for (const c of L) { const d = (q[0] - c[0]) ** 2 + (q[1] - c[1]) ** 2 + 4, k = 1 / (d * d); w.push(k); sw += k; px += k * c[0]; py += k * c[1]; qx += k * c[2]; qy += k * c[3]; } px /= sw; py /= sw; qx /= sw; qy /= sw; let a = 0, b = 0; for (let i = 0; i < L.length; i++) { const c = L[i], x = c[0] - px, y = c[1] - py, X = c[2] - qx, Y = c[3] - qy; a += w[i] * (x * X + y * Y); b += w[i] * (x * Y - y * X); } const l = Math.hypot(a, b) || 1, x = q[0] - px, y = q[1] - py; return [qx + (x * a - y * b) / l, qy + (x * b + y * a) / l]; };

  /* ---------- 插圖的形狀：長邊補上中間點，彎的時候才會順 ---------- */
  const dense = q => { const o = []; for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length], n = Math.min(12, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 13)); for (let j = 0; j < n; j++) o.push([lerp(a[0], b[0], j / n), lerp(a[1], b[1], j / n)]); } return o; };
  /* 鱗片原本照外框排，姿勢一變就會跳位置：先在平常的樣子排好，之後跟著皮膚走 */
  const scales = o => { const s = o.scale.s, R = new G.RNG(o.scale.seed), b = o.bb, w = s, h = s * .78, rows = [], L = []; for (let y = b[1] - h; y < b[3] + h * 2; y += h * .72) rows.push(y); if (!o.scale.dir) rows.reverse(); for (const y of rows) { const off = Math.round((y - b[1]) / (h * .72)) & 1 ? w / 2 : 0; for (let px = b[0] - w; px < b[2] + w; px += w) { const cx = px + off + w / 2, ny = (y - (b[1] + b[3]) / 2) / Math.max(8, (b[3] - b[1]) / 2), nx = (cx - (b[0] + b[2]) / 2) / Math.max(8, (b[2] - b[0]) / 2), t = clamp(o.scale.t + (-nx * .22 - ny * .3) * o.scale.vol + R.range(-.15, .15), .05, .95), q = [[cx - w / 2, y - h * .2], [cx + w / 2, y - h * .2], [cx + w * .43, y + h * .32], [cx + w * .24, y + h * .74], [cx, y + h], [cx - w * .24, y + h * .74], [cx - w * .43, y + h * .32]]; L.push({ q, t }); } } return L; };
  function source(d) {
    if (d.src) return d.src; const F = Art.figures[d.fig]; d.gy = F.gy || F.h;
    /* 玻璃的起伏壓小一點：形狀每一格都在變，起伏太大反光會一直跳 */
    return d.src = Art.record(F).filter(p => !p.id.startsWith('lantern')) /* 小燈籠由 reel.js 另外掛 */.sort((a, b) => a.z - b.z).map(p => { const seen = new Map(), dn = q => { if (!seen.has(q)) seen.set(q, dense(q)); return seen.get(q); }; return { id: p.id, ops: p.ops.map(o => Object.assign({}, o, { poly: dn(o.poly), clip: o.clip && dn(o.clip), cells: o.cells && o.cells.map(c => Object.assign({}, c, { q: dense(c.q), nx: c.nx * .4, ny: c.ny * .4 })), scale: null, sc: o.scale && scales(o) })) }; });
  }
  const bb = Art.geo.bbox;
  /* 這一格的所有形狀 */
  function shapes(d, f) {
    const s = d.S[f], O = [0, 0]; O[0] = d.o[0]; O[1] = d.gy; const Z = d.Z, out = [], mk = fn => q => { const r = fn(q); return [(r[0] - O[0]) * Z, (r[1] - O[1]) * Z]; }, W = {}, get = n => W[n] || (W[n] = mk(s.W[n]));
    let P = source(d); if (d.order) { const L = d.order(f, P.map(p => p.id)); P = L.map(id => P.find(p => p.id === id)).filter(Boolean); }
    for (const p of P) {
      const B0 = d.bind[p.id], B = typeof B0 === 'function' ? B0(f) : B0, sf = s.soft[p.id], at = sf ? mk(mls(sf)) : null, spec = B && typeof B === 'object' ? B : null, side = spec && spec.at.slice(-1), has = (L, i) => L && (Array.isArray(L) ? L.includes(i) : i >= L), clips = new Map(), L = [];
      p.ops.forEach((o, i) => {
        const fn = at || (spec ? get(spec.o && spec.o[i] ? spec.o[i] : spec.low && (o.bb[3] > spec.low || (o.bb[1] + o.bb[3]) / 2 > spec.low - 70 && Math.abs((o.bb[0] + o.bb[2]) / 2 - d.pel[0]) < 40) ? 'apron' : has(spec.hand, i) ? 'hand' + side : has(spec.fore, i) ? 'fore' + side : has(spec.up, i) ? 'up' + side : spec.at) : get(B || 'body')), poly = o.poly.map(fn); let clip = null; if (o.clip) { if (!clips.has(o.clip)) clips.set(o.clip, o.clip.map(fn)); clip = clips.get(o.clip); }
        const q = Object.assign({}, o, { poly, clip, bb: bb(poly), lead: o.lead && o.lead * Z, cells: o.cells && o.cells.map(c => { const q = c.q.map(fn); return Object.assign({}, c, { q, c: Art.geo.centroid(q) }); }) }); if (o.sc) q.sc = o.sc.map(c => ({ q: c.q.map(fn), t: c.t, hex: o.cells[0].hex })); L.push(q);
      });
      out.push({ id: p.id, ops: L });
    } return out;
  }
  const trace = (x, q) => { x.beginPath(); x.moveTo(q[0][0], q[0][1]); for (let i = 1; i < q.length; i++) x.lineTo(q[i][0], q[i][1]); x.closePath(); }, { ramp, css } = Art.color;
  function paint(d, x, f, data) {
    for (const p of d.shape(f)) {
      if (!data) for (const o of p.ops) if (o.k === 's' && o.cells.length > 1) { let i = 0; o.base = o.base || css(ramp(o.cells[i].hex, G.sum(o.cells.map(c => c.t)) / o.cells.length)); }
      let run = []; const flush = () => { if (run.length) Art.paint(x, run, 1, data); run = []; };
      for (const o of p.ops) { if (data) { run.push(o); continue; } if (o.base) { run.push({ k: 'i', poly: o.poly, col: o.base, a: o.a, clip: o.clip }); } run.push(o); if (o.sc) { flush(); x.save(); if (o.clip) { trace(x, o.clip); x.clip(); } trace(x, o.poly); x.clip(); for (const c of o.sc) { trace(x, c.q); const b = bb(c.q), g = x.createLinearGradient(b[0], b[1], b[0], b[3]); g.addColorStop(0, css(ramp(c.hex, Math.max(0, c.t - .22)))); g.addColorStop(1, css(ramp(c.hex, Math.min(1, c.t + .14)))); x.fillStyle = g; x.fill(); x.lineWidth = 1; x.strokeStyle = css(ramp(c.hex, Math.max(0, c.t - .3)), .8); x.stroke(); } trace(x, o.poly); x.restore(); x.lineJoin = 'round'; x.lineWidth = o.lead; x.strokeStyle = '#0a0910'; if (o.lead) x.stroke(); } }
      flush(); if (d.after) d.after(x, p.id, d.S[f], f, q => [(q[0] - d.o[0]) * d.Z, (q[1] - d.gy) * d.Z], data);
    }
  }
  /* 手上燒著的一團火：三層玻璃，每一格的火舌都不一樣。w 往後飄多少 */
  const FIRE = ['#e8431a', '#ff8a2a', '#ffe08a'];
  G.redrawFlame = (x, c, r, f, data, cols, w) => {
    /* 圓底、五條往上舔的火舌，每條各自搖；w 是被風帶歪多少 */
    const L = cols || FIRE; if (r < 2) return;
    for (let k = 0; k < 3; k++) {
      const R = r * [1, .68, .38][k], oy = c[1] + r * [0, .1, .2][k], X = [-1, -.62, -.12, .36, .74, 1], H = [.75, 1.3, 2.1, 1.45, .85], V = [.1, .42, .72, .62, .38, .1];
      const at = (u, h) => { const y = h * R, up = Math.max(0, h); return [c[0] + u * R * (1 - up * .12) - (w || 0) * up * up * R * .55 + Math.sin(f * .42 - up * 1.9 + k) * up * R * .1, oy - y]; };
      x.beginPath(); let v = at(X[0], V[0]); x.moveTo(v[0], v[1]);
      for (let i = 0; i < 5; i++) {
        const h = H[i] * (1 + Math.sin(f * .5 + i * 2.1 + k * 1.3) * .14 + Math.sin(f * .27 + i * 3.7) * .1), m = (X[i] + X[i + 1]) / 2, t = at(m - .1, h), n = at(X[i + 1], V[i + 1]), A = at(X[i] - .1, V[i] + (h - V[i]) * .5), B = at(m + .02, V[i] + (h - V[i]) * .62), C = at(m + .16, h * .72), D = at(X[i + 1] + .04, V[i + 1] + (h - V[i + 1]) * .32);
        x.bezierCurveTo(A[0], A[1], B[0], B[1], t[0], t[1]); x.bezierCurveTo(C[0], C[1], D[0], D[1], n[0], n[1]);
      }
      const z = at(0, -.8), g0 = at(-1, .1); x.bezierCurveTo(v[0] + (at(1, .1)[0] - g0[0]) * 1.03, oy + R * .42, z[0] + R * .58, z[1], z[0], z[1]); x.bezierCurveTo(z[0] - R * .58, z[1], g0[0] - R * .06, oy + R * .42, g0[0], g0[1]);
      x.closePath(); x.lineJoin = 'round'; if (data) { x.fillStyle = 'rgb(127,127,255)'; x.fill(); break; }
      x.lineWidth = k ? 2.2 : 5; x.strokeStyle = '#0a0910'; x.stroke();
      const g = x.createLinearGradient(c[0] - R, oy - R * 1.8, c[0] + R, oy + R * .7); g.addColorStop(0, css(ramp(L[k], .7))); g.addColorStop(1, css(ramp(L[k], .42))); x.fillStyle = g; x.fill();
    }
  };
  G.redraw = (id, d) => {
    const F = Art.figures[d.fig], at = curve(d.keys), Z = d.Z = d.Z || 1.15, gy = F.gy || F.h; d.gy = gy; d.o = [F.w / 2, gy]; const loc = q => [(q[0] - d.o[0]) * Z, (q[1] - gy) * Z], cache = new Map(), wrist = s => s.W[d.on || 'handF'];
    d.shape = f => { if (!cache.has(f)) { cache.clear(); cache.set(f, shapes(d, f)); } return cache.get(f); };
    const state = f => { const i = Math.round(f); return d.S ? d.S[clamp(i, 0, d.S.length - 1)] : pose(d, at(f)); };
    return G.reel(id, Object.assign(d, { tall: (gy - (F.top || 60)) * Z, prep() { d.S = d.S || simulate(d, at); }, paint: (x, f) => paint(d, x, f), data: (x, f) => paint(d, x, f, true),
      box(f) { let b = [1e9, 1e9, -1e9, -1e9]; for (const p of d.shape(f)) for (const o of p.ops) if (!o.clip) b = [Math.min(b[0], o.bb[0]), Math.min(b[1], o.bb[1]), Math.max(b[2], o.bb[2]), Math.max(b[3], o.bb[3])]; const e = d.more && d.more(d.S[f], f, loc); if (e) b = [Math.min(b[0], e[0]), Math.min(b[1], e[1]), Math.max(b[2], e[2]), Math.max(b[3], e[3])]; return [Math.floor(b[0] - 6), Math.floor(b[1] - 6), Math.ceil(b[2] + 6), Math.ceil(b[3] + 6)]; },
      blade(f) { const s = pose(d, at(f)), w = wrist(s); return [loc(w(d.tip)), loc(w(d.base))]; }, hand: d.palm && (f => { const s = pose(d, at(f)); return loc(s.W[d.palm[0]](d.palm[1])); }), state,
      lamp(f) { const L = F.parts.find(p => p.id === 'lantern'), s = pose(d, at(f)); return loc(s.W[L.par === 'armB' ? 'handB' : L.par](L.pv)); } }));
  };
})(globalThis.G);
