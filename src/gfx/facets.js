/* 切面玻璃：護盾用的多面體。MESH 是形狀（一圈一圈的頂點，自動切成大小不一的切面），
   彩光沿著切面流動、輪流閃；打破時每一塊切面就是一片碎玻璃。盾面和罩子共用同一種彩光。
   at 把形狀上的點換成世界座標，lit 決定這一刻哪裡亮。 */
(function (G) {
  'use strict';
  const X = G.gfx, TAU = Math.PI * 2, clamp = G.clamp, rnd = (a, b) => a + Math.random() * (b - a), mix = (a, b, k) => a + (b - a) * k;
  /* 相鄰兩圈之間切成三角形和四邊形：兩邊輪流往前走，碰到一來一回就有機會併成一塊大的 */
  const zip = (A, B, R, out, zone) => {
    const an = L => L.map(p => Math.atan2(p.y, p.x)), a = an(A), b = an(B), un = L => { for (let i = 1; i < L.length; i++) while (L[i] < L[i - 1]) L[i] += TAU; return L; }; un(a); while (b[0] - a[0] > Math.PI) for (let i = 0; i < b.length; i++) b[i] -= TAU; while (b[0] - a[0] < -Math.PI) for (let i = 0; i < b.length; i++) b[i] += TAU; un(b);
    let i = 0, j = 0, last = null; const n = A.length, m = B.length; while (i < n || j < m) { const p = A[i % n], q = B[j % m], u = i < n ? (a[(i + 1) % n] + (i + 1 >= n ? TAU : 0)) : 1e9, v = j < m ? (b[(j + 1) % m] + (j + 1 >= m ? TAU : 0)) : 1e9; let t; if (u <= v) { t = { P: [p, A[(i + 1) % n], q], k: 0 }; i++; } else { t = { P: [p, B[(j + 1) % m], q], k: 1 }; j++; }
      if (last && last.k !== t.k && R.chance(.5)) { last.P = t.k ? [last.P[0], last.P[1], t.P[1], last.P[2]] : [last.P[0], t.P[1], last.P[1], last.P[2]]; last = null; } else { t.zone = zone; out.push(t); last = t; } }
  };
  const ring = (R, n, r, j, a0) => Array.from({ length: n }, (_, i) => { const a = a0 + (i + R.range(-j, j)) / n * TAU, q = r * (1 + R.range(-j, j) * .3); return { x: Math.cos(a) * q, y: Math.sin(a) * q }; });
  /* 收尾：算出每塊切面的中心、亂數、朝向，外圈的邊另外記著，畫粗一點 */
  const done = (F, R, rim) => { const O = new Set(rim); for (const f of F) { f.c = [0, 1].map(k => f.P.reduce((s, p) => s + (k ? p.y : p.x), 0) / f.P.length); f.r = R.next(); f.q = R.next(); f.d = Math.hypot(...f.c); const o = f.P.map((p, i) => { const q = f.P[(i + 1) % f.P.length]; return O.has(p) && O.has(q); }); f.rim = o; } return F; };
  const poly = s => s.split(' ').map(q => { const [x, y] = q.split(',').map(Number); return { x, y }; });
  const MESH = {
    /* 罩住全身：外框九個角，越往中間切面越大、越透明 */
    dome() { const R = new G.RNG('facet-dome'), O = ring(R, 10, 1, .24, .2), M = ring(R, 7, .74, .26, .5), I = ring(R, 4, .4, .3, .9), F = []; zip(O, M, R, F, 0); zip(M, I, R, F, 0); F.push({ P: I, zone: 0 }); for (const p of O.concat(M, I)) p.z = Math.sqrt(Math.max(0, 1 - p.x * p.x - p.y * p.y)); return done(F, R, O); },
    /* 附在盾上：裡面照盾的形狀，外面多一圈浮出來的稜角。座標以盾心為原點、盾高的一半為 1 */
    guard() { const R = new G.RNG('facet-guard'), S = poly('.42,-.64 .51,.06 .33,.7 0,1.26 -.32,.68 -.46,.06 -.41,-.57 -.03,-.75'), O = poly('.3,-1.02 .72,-.72 .74,.2 .5,.96 .04,1.6 -.44,1 -.7,.24 -.66,-.66 -.2,-1.06'), I = ring(R, 5, .22, .2, .3), F = []; zip(O, S, R, F, 1); zip(S, I, R, F, 0); F.push({ P: I, zone: 0 }); for (const p of O.concat(S, I)) p.z = 0; return done(F, R, O); }
  };
  const M = {}, mesh = k => M[k] || (M[k] = MESH[k]());
  let flat = null, soft = null; const texs = () => { if (flat && X.gl.isTexture(flat)) return; const mk = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); return X.tex(c); }; flat = mk(4, 4, x => { x.fillStyle = '#fff'; x.fillRect(0, 0, 4, 4); }); soft = mk(4, 32, x => { const g = x.createLinearGradient(0, 0, 0, 32); for (const [k, a] of [[0, 0], [.32, .25], [.5, 1], [.68, .25], [1, 0]]) g.addColorStop(k, `rgba(255,255,255,${a})`); x.fillStyle = g; x.fillRect(0, 0, 4, 32); }); };

  /* 某一塊切面上某一點的彩光：[r, g, b, 強度]。s：{t 時間, c 主色, pow 整體強弱, hit 0～1 被打的餘波, from 打在哪, glow 剛架好, calm 不閃} */
  const lit = (f, p, s) => {
    const t = s.calm ? 2.2 : s.t, h = p.x * .42 + p.y * .3 + f.r * .5 - t * .085, w = Math.sin((p.x * .55 + p.y * .8 + f.r * .3 - t * .2) * TAU), flow = w > 0 ? w * w * w : 0, tw = s.calm ? 0 : Math.pow(Math.max(0, Math.sin(t * 1.25 + f.q * TAU)), 18);
    let I = .13 + .5 * flow + .7 * tw + .5 * s.glow; if (s.hit > 0) { const d = Math.hypot(f.c[0] - s.from[0], f.c[1] - s.from[1]) - (1 - s.hit) * 2.4; I += 1.5 * s.hit * Math.exp(-d * d * 7); }
    const c = [0, 1, 2].map(i => mix(s.c[i], Math.pow(.5 + .5 * Math.cos((h + i / 3) * TAU), 1.7) * 1.25, .8)); return [c[0], c[1], c[2], Math.min(I * s.pow, s.hit > 0 ? 1.2 : .85) /* 太亮會蓋住臉和數字 */];
  };
  const V3 = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
  /* 畫一塊切面：中間淡，四邊是磨出來的斜面，朝左上的那幾邊比較亮；最後壓上細細的稜線 */
  const facet = (b, e, f, Q, L, s) => {
    const n = Q.length, c = [0, 1, 2].map(k => Q.reduce((v, q) => v + q[k], 0) / n), put = (B, p, u, v, l, k, a) => { const al = clamp(a, .02, .8), m = l[3] * k / al; B.push(p[0], p[1], p[2], u, v, l[0] * m, l[1] * m, l[2] * m, al); }, IN = Q.map(q => V3(q, c, .16)), dim = s.dim(f), a0 = s.body * (.5 + .5 * dim);
    for (let i = 1; i < n - 1; i++) for (const j of [0, i, i + 1]) put(b, IN[j], 0, 0, L[j], .62 * dim, a0 * (.5 + L[j][3]));
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, dx = Q[j][0] - Q[i][0], dy = Q[j][1] - Q[i][1], l = Math.hypot(dx, dy) || 1, ox = (Q[i][0] + Q[j][0]) / 2 - c[0], oy = (Q[i][1] + Q[j][1]) / 2 - c[1], up = clamp((oy * .8 - ox * .5) / (Math.hypot(ox, oy) || 1), -1, 1), k = (1.15 + up * .85) * dim, a = a0 * (.8 + L[i][3]);
      put(b, Q[i], 0, 0, L[i], k, a); put(b, Q[j], 0, 0, L[j], k, a); put(b, IN[j], 0, 0, L[j], k, a); put(b, Q[i], 0, 0, L[i], k, a); put(b, IN[j], 0, 0, L[j], k, a); put(b, IN[i], 0, 0, L[i], k, a);
      const rim = f.rim[i], w = s.line * (rim ? 2.3 : 1), nx = -dy / l * w, ny = dx / l * w, g = (rim ? 1.5 : .95) * (.4 + .6 * dim), A = [Q[i], Q[j]], z = .004, v = (q, sg, l2) => put(e, [q[0] + nx * sg, q[1] + ny * sg, q[2] + z], .5, sg < 0 ? 0 : 1, [mix(l2[0], 1, .4), mix(l2[1], 1, .4), mix(l2[2], 1, .4), (rim ? .3 : .16) + l2[3]], g, .5);
      v(A[0], -1, L[i]); v(A[1], -1, L[j]); v(A[1], 1, L[j]); v(A[0], -1, L[i]); v(A[1], 1, L[j]); v(A[0], 1, L[i]); }
  };
  const bat = () => G.Facets.b || (G.Facets.b = [X.batch([3, 2, 4], 6000), X.batch([3, 2, 4], 6000)]);
  const G2 = G.Facets = {
    mesh, b: null,
    /* 閃一下的星芒：隨便挑一個稜角 */
    spark(k, at) { const F = mesh(k), f = F[Math.floor(Math.random() * F.length)]; return at(f.P[Math.floor(Math.random() * f.P.length)]); },
    /* 整個畫出來。at(p) 給世界座標；s.o 是架起進度，切面從外圈往裡面一塊一塊拼上 */
    draw(k, at, s) {
      texs(); const [b, e] = bat(); for (const f of mesh(k)) { const o = clamp((s.o * 1.7 - (1 - Math.min(1, f.d)) * .5 - f.q * .2), 0, 1); if (o <= 0) continue; const m = 1 - Math.pow(1 - o, 3), c = at({ x: f.c[0], y: f.c[1], z: f.P.reduce((v, p) => v + p.z, 0) / f.P.length }), Q = f.P.map(p => { const q = at(p); return m < 1 ? V3([c[0] + (q[0] - c[0]) * .3, c[1] + (q[1] - c[1]) * .3 - .25, c[2] + .3], q, m) : q; }), L = f.P.map(p => lit(f, p, s)); if (o < 1) L.forEach(l => { l[3] = l[3] * o + (o > .5 ? (1 - o) * 1.2 : o * .6) * s.pow; }); facet(b, e, f, Q, L, s); }
      X.bind(0, flat); b.flush(); X.bind(0, soft); e.flush();
    },
    /* 打破：每塊切面原地鬆開，從被打的地方先飛 */
    shatter(k, at, s, dir) { return mesh(k).map(f => { const Q = f.P.map(at), c = [0, 1, 2].map(i => Q.reduce((v, q) => v + q[i], 0) / Q.length), d = Math.hypot(f.c[0] - s.from[0], f.c[1] - s.from[1]); return { f, s, p: c, Q: Q.map(q => [q[0] - c[0], q[1] - c[1], q[2] - c[2]]), L: f.P.map(p => lit(f, p, s)), v: [dir * rnd(.5, 2.6) + f.c[0] * 1.7, -f.c[1] * 1.7 + rnd(.6, 2.2), rnd(-.1, 1.3)], wait: d * .055, r: 0, vr: rnd(-4, 4), q: 0, vq: rnd(-6, 6), t: 0, life: rnd(.95, 1.4) }; }); },
    step(L, dt) { for (const s of L) { if ((s.wait -= dt) > 0) continue; s.t += dt; s.v[1] -= 9 * dt; for (let i = 0; i < 3; i++) s.p[i] += s.v[i] * dt; s.r += s.vr * dt; s.q += s.vq * dt; if (s.p[1] < .05) { s.p[1] = .05; s.v[1] *= -.28; s.v[0] *= .55; s.vr *= .4; s.vq *= .4; } } return L.filter(s => s.t < s.life); },
    bits(L) { if (!L.length) return; texs(); const [b, e] = bat(); for (const s of L) { const c = Math.cos(s.r), n = Math.sin(s.r), h = Math.cos(s.q), al = Math.min(1, (s.life - s.t) * 2.6), g = .75 + .9 * Math.max(0, 1 - s.t * 3) + .5 * Math.pow(Math.max(0, Math.sin(s.q)), 10), Q = s.Q.map(v => { const x = v[0] * h; return [s.p[0] + x * c - v[1] * n, s.p[1] + x * n + v[1] * c, s.p[2] + v[2] + v[0] * Math.sin(s.q) * .5]; }); facet(b, e, s.f, Q, s.L.map(l => [l[0], l[1], l[2], (Math.min(.55, l[3]) + .16) * g * al]), Object.assign({}, s.s, { dim: () => 1, body: s.s.body * 1.5 * al })); } X.bind(0, flat); b.flush(); X.bind(0, soft); e.flush(); }
  };
})(globalThis.G);
