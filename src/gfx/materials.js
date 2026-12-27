/* 程序化石材：每個生態域一組 512² 反照率 + 法線/粗糙度貼圖陣列
   圖層：0 牆 1 地 2 穹頂 3 肋拱與柱 4 牆變化 5 地面變化 */
(function (G) {
  'use strict';
  const N = 512, hsh = (x, y, s) => { let h = Math.imul(x * 374761393 + y * 668265263 + s * 2147483647 | 0, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  /* 可拼接的雜訊 */
  function noise(P, seed) { const g = new Float32Array(P * P); for (let i = 0; i < P * P; i++) g[i] = hsh(i % P, i / P | 0, seed); const o = new Float32Array(N * N), k = P / N; for (let y = 0; y < N; y++) { const v = y * k, j = v | 0, b = v - j, bb = b * b * (3 - 2 * b), j1 = (j + 1) % P; for (let x = 0; x < N; x++) { const u = x * k, i = u | 0, a = u - i, aa = a * a * (3 - 2 * a), i1 = (i + 1) % P; const p = g[j * P + i], q = g[j * P + i1], r = g[j1 * P + i], s = g[j1 * P + i1]; o[y * N + x] = p + (q - p) * aa + (r - p) * bb + (p - q - r + s) * aa * bb; } } return o; }
  let F = null;
  function base() { if (F) return F; const n = [4, 8, 16, 32, 64, 128].map((p, i) => noise(p, 11 + i)); const f = new Float32Array(N * N), f2 = new Float32Array(N * N), fine = new Float32Array(N * N); for (let i = 0; i < N * N; i++) { f[i] = n[0][i] * .42 + n[1][i] * .26 + n[2][i] * .16 + n[3][i] * .1 + n[4][i] * .06; f2[i] = n[1][i] * .4 + n[2][i] * .3 + n[3][i] * .2 + n[5][i] * .1; fine[i] = n[4][i] * .5 + n[5][i] * .5; } return F = { f, f2, fine, n }; }
  /* 花樣：回傳 [高度, 區塊亂數, 邊緣距離] */
  const PAT = {
    ashlar(u, v, s) { const R = 4, r = v * R | 0, c = 2, off = hsh(r, 3, s) * .5 + (r & 1) * .25; let x = (u + off) % 1 * c; const i = x | 0; const e = Math.min(Math.min(x - i, 1 - x + i) * (1 / c), Math.min(v * R - r, 1 - v * R + r) * (1 / R)); return [e, hsh(i, r, s), e]; },
    brick(u, v, s) { const R = 10, r = v * R | 0, c = 5; const x = (u + (r & 1) * .1) % 1 * c, i = x | 0; const e = Math.min(Math.min(x - i, 1 - x + i) / c, Math.min(v * R - r, 1 - v * R + r) / R) * 1.6; return [e, hsh(i, r, s), e]; },
    tile(u, v, s) { const R = 4, i = u * R | 0, r = v * R | 0; const e = Math.min(Math.min(u * R - i, 1 - u * R + i), Math.min(v * R - r, 1 - v * R + r)) / R; return [e * 1.4, ((i + r) & 1) * .8 + hsh(i, r, s) * .2, e]; },
    panel(u, v, s) { const R = 2, i = u * R | 0, r = v * R | 0, a = Math.abs(u * R - i - .5), b = Math.abs(v * R - r - .5), d = .5 - Math.max(a, b), ring = Math.abs(d - .13); return [Math.min(d * .5, ring * .6 + .02), hsh(i, r, s), Math.min(d, ring) / R]; },
    trim(u, v, s) { const R = 4, r = v * R | 0, e = Math.min(v * R - r, 1 - v * R + r) / R; return [e * 1.5, hsh(0, r, s), e]; },
    plank(u, v, s) { const R = 6, i = u * R | 0, e = Math.min(u * R - i, 1 - u * R + i) / R, c = hsh(i, 1, s), w = Math.abs(((v + c) % 1) - .5); return [Math.min(e * 1.6, w * .5), c, Math.min(e, w * .3)]; },
    worley(k) { return function (u, v, s) { const x = u * k, y = v * k, i = x | 0, j = y | 0; let d1 = 9, d2 = 9, id = 0; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const ci = (i + a + k) % k, cj = (j + b + k) % k, px = i + a + .15 + .7 * hsh(ci, cj, s), py = j + b + .15 + .7 * hsh(ci, cj, s + 7), d = Math.hypot(px - x, py - y); if (d < d1) { d2 = d1; d1 = d; id = hsh(ci, cj, s + 13); } else if (d < d2) d2 = d; } const e = (d2 - d1) / k * .5; return [e * 1.5, id, e]; }; }
  };
  PAT.flag = PAT.worley(4); PAT.rubble = PAT.worley(7); PAT.rough = PAT.worley(5); PAT.shard = PAT.worley(6);
  const rgb = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16) / 255);
  /* 單一圖層；d: {pat, seed, a, b 兩種石色, joint 縫色, grime 汙漬色, gr 汙漬量, bev 倒角, bump, crack, rough, glow} */
  function layer(d) {
    const B = base(), al = new Uint8Array(N * N * 4), nr = new Uint8Array(N * N * 4), h = new Float32Array(N * N), pat = PAT[d.pat] || PAT.ashlar, A = rgb(d.a), C = rgb(d.b), J = rgb(d.joint || '#0c0b10'), M = rgb(d.grime || '#20301c'), bev = d.bev || .02, gr = d.gr == null ? .4 : d.gr, bump = d.bump == null ? 1 : d.bump, s = d.seed || 1, crk = d.crack || 0;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = y * N + x, wx = d.warp ? (B.f2[i] - .5) * d.warp : 0, wy = d.warp ? (B.f2[(i + 9000) % (N * N)] - .5) * d.warp : 0; const p = pat(G.mod(x / N + wx, 1), G.mod(y / N + wy, 1), s), e = Math.min(1, p[2] / bev), k = e * e * (3 - 2 * e), n = B.f[i], f = B.fine[i];
      let hh = k * .55 + p[1] * .12 * k + n * .3 + f * .07; const cr = crk ? Math.max(0, 1 - Math.abs(B.f2[(i * 3 + 777) % (N * N)] - .5) * 60) * crk * (n > .5 ? 1 : 0) : 0; hh -= cr * .3; h[i] = hh * bump;
      const t = G.clamp(p[1] * .75 + (n - .5) * .8, 0, 1), sh = .62 + .5 * n + (f - .5) * .22, g = G.clamp((B.f2[(i + 5000) % (N * N)] - .48) * 3.2, 0, 1) * gr * (1.15 - k * .45), o = i * 4;
      for (let c = 0; c < 3; c++) { let q = (A[c] + (C[c] - A[c]) * t) * sh; q += (J[c] - q) * (1 - k) * .85; q += (M[c] * (.7 + n * .6) - q) * g; q *= 1 - cr * .7; al[o + c] = G.clamp(q * 255, 0, 255); } al[o + 3] = 255;
      nr[o + 2] = G.clamp(((d.rough == null ? .75 : d.rough) + (f - .5) * .3 - g * .1) * 255, 0, 255); nr[o + 3] = G.clamp((.45 + .55 * k) * 255, 0, 255);
    }
    const q = N / 90; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const o = (y * N + x) * 4, dx = h[y * N + (x + 1) % N] - h[y * N + (x + N - 1) % N], dy = h[((y + 1) % N) * N + x] - h[((y + N - 1) % N) * N + x]; const nx = -dx * q, ny = -dy * q, l = 1 / Math.hypot(nx, ny, 1); nr[o] = (nx * l * .5 + .5) * 255; nr[o + 1] = (ny * l * .5 + .5) * 255; }
    return { al, nr };
  }
  const cache = new Map();
  G.materials = function (id, theme) { if (cache.has(id)) return cache.get(id); const L = theme.layers.map(layer), X = G.gfx, m = { al: X.texArray(L.map(l => l.al), N), nr: X.texArray(L.map(l => l.nr), N) }; cache.set(id, m); return m; };
})(globalThis.G);
