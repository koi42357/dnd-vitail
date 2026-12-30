/* 地城幾何：把格子地圖變成哥德式交叉拱頂地窖，並把固定光源烘焙進頂點 */
(function (G) {
  'use strict';
  const S = 4, HS = S / 2, SPR = 2.15, RAD = 2.7, off = RAD - HS, base = Math.sqrt(RAD * RAD - RAD * RAD);
  const arch = t => { t = Math.min(1, Math.abs(t)); const x = t * HS + off; return Math.sqrt(Math.max(0, RAD * RAD - x * x)) - base; };
  G.W = { S, SPR, arch, APEX: SPR + arch(0) };
  class Builder {
    constructor() { this.p = []; this.n = []; this.uv = []; this.m = []; this.ix = []; this.c = 0; }
    v(p, n, u, v, l, ao) { this.p.push(p[0], p[1], p[2]); this.n.push(n[0], n[1], n[2]); this.uv.push(u, v); this.m.push(l, ao); return this.c++; }
    /* 細分矩形：原點 o，兩軸 a、b */
    grid(o, a, b, n, nu, nv, layer, uv, ao, warp) { const s = this.c; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const x = i / nu, y = j / nv; let p = [o[0] + a[0] * x + b[0] * y, o[1] + a[1] * x + b[1] * y, o[2] + a[2] * x + b[2] * y]; if (warp) p = warp(p); this.v(p, n, uv(x, y)[0], uv(x, y)[1], layer, ao ? ao(x, y) : 1); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const k = s + j * (nu + 1) + i; this.ix.push(k, k + 1, k + nu + 1, k + 1, k + nu + 2, k + nu + 1); } }
    /* 沿折線掃出方形斷面（肋拱） */
    sweep(pts, up, w, h, layer) { const s = this.c, n = pts.length; for (let i = 0; i < n; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)]; let t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...t) || 1; t = t.map(v => v / l); const sd = up, nr = [t[1] * sd[2] - t[2] * sd[1], t[2] * sd[0] - t[0] * sd[2], t[0] * sd[1] - t[1] * sd[0]], sgn = nr[1] > 0 ? -1 : 1, d = nr.map(v => v * sgn), P = pts[i], q = (x, y) => [P[0] + sd[0] * x + d[0] * y, P[1] + sd[1] * x + d[1] * y, P[2] + sd[2] * x + d[2] * y], L = i * .2; const e = [[-w, -.05, -1, 0], [-w, h * .55, -1, .2], [-w * .45, h, -.5, 1], [w * .45, h, .5, 1], [w, h * .55, 1, .2], [w, -.05, 1, 0]]; for (const [x, y, nx, ny] of e) { const N = [sd[0] * nx + d[0] * ny, sd[1] * nx + d[1] * ny, sd[2] * nx + d[2] * ny], k = Math.hypot(...N) || 1; this.v(q(x, y), N.map(v => v / k), (x + y) * .5 + .5, L, layer, .9); } } for (let i = 0; i < n - 1; i++) for (let j = 0; j < 5; j++) { const k = s + i * 6 + j; this.ix.push(k, k + 1, k + 6, k + 1, k + 7, k + 6); } }
    /* 柱：八角，附柱礎與柱頭 */
    pier(x, z, r, layer, H) { const prof = [[0, r * 1.75], [.16, r * 1.75], [.24, r * 1.35], [.42, r * 1.3], [.5, r], [H - .5, r * .94], [H - .4, r * 1.15], [H - .22, r * 1.25], [H - .06, r * 1.7], [H + .1, r * 1.75]], K = 8, s = this.c; prof.forEach(([y, R], i) => { for (let k = 0; k <= K; k++) { const a = (k + .5) / K * Math.PI * 2, c = Math.cos(a), d = Math.sin(a); this.v([x + c * R, y, z + d * R], [c, 0, d], k / K * 1.5, y * .5, layer, i < 3 ? .55 : i > 7 ? .7 : 1); } }); for (let i = 0; i < prof.length - 1; i++) for (let k = 0; k < K; k++) { const q = s + i * (K + 1) + k; this.ix.push(q, q + 1, q + K + 1, q + 1, q + K + 2, q + K + 1); } }
    box(x0, y0, z0, x1, y1, z1, layer, ao) { const u = (a, b) => (x, y) => [x * a / 2, y * b / 2], X = x1 - x0, Y = y1 - y0, Z = z1 - z0, A = () => ao == null ? 1 : ao; this.grid([x0, y0, z1], [X, 0, 0], [0, Y, 0], [0, 0, 1], 1, 1, layer, u(X, Y), A); this.grid([x1, y0, z0], [-X, 0, 0], [0, Y, 0], [0, 0, -1], 1, 1, layer, u(X, Y), A); this.grid([x1, y0, z1], [0, 0, -Z], [0, Y, 0], [1, 0, 0], 1, 1, layer, u(Z, Y), A); this.grid([x0, y0, z0], [0, 0, Z], [0, Y, 0], [-1, 0, 0], 1, 1, layer, u(Z, Y), A); this.grid([x0, y1, z1], [X, 0, 0], [0, 0, -Z], [0, 1, 0], 1, 1, layer, u(X, Z), A); }
    /* 光照烘焙：lights [{p:[x,y,z], c:[r,g,b], r}]，vis(cellA, x, z) 判斷是否被牆擋住 */
    finish(lights, vis) {
      const n = this.c, P = new Float32Array(this.p), Nn = new Float32Array(this.n), L = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], a = Nn[i * 3], b = Nn[i * 3 + 1], c = Nn[i * 3 + 2]; for (const l of lights) { const dx = l.p[0] - x, dy = l.p[1] - y, dz = l.p[2] - z, d2 = dx * dx + dy * dy + dz * dz; if (d2 > l.r * l.r) continue; const d = Math.sqrt(d2) || .01, nl = (dx * a + dy * b + dz * c) / d; if (nl < -.25) continue; if (vis && !vis(l, x + a * .08, z + c * .08)) continue; const f = 1 - d / l.r, k = f * f / (1 + d2 * .12) * Math.max(0, nl * .75 + .25); L[i * 3] += l.c[0] * k; L[i * 3 + 1] += l.c[1] * k; L[i * 3 + 2] += l.c[2] * k; } }
      return G.gfx.mesh([{ n: 3, d: P }, { n: 3, d: Nn }, { n: 2, d: new Float32Array(this.uv) }, { n: 2, d: new Float32Array(this.m) }, { n: 3, d: L }], new Uint32Array(this.ix));
    }
  }
  G.WorldBuilder = Builder;

  /* map: {w,h, open(x,y,dir) 是否相通, has(x,y)}；dir 0北 1東 2南 3西
     回傳 {mesh, lights, windows, flames}；opts: {lights, noPier(gx,gz), openFront} */
  const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0]; G.DX = DX; G.DY = DY;
  G.buildWorld = function (map, o) {
    o = o || {}; const b = new Builder(), R = new G.RNG(o.seed || 'w'), pierSet = new Set(), rough = o.rough || 0;
    const jig = rough ? p => { const h = Math.sin(p[0] * 2.1 + p[2] * 1.3) * Math.cos(p[1] * 2.3 + p[2] * 1.7) + Math.sin(p[2] * 3.1 + p[1] * 1.9) * .5; return [p[0] + h * rough * .5, p[1] + (p[1] > .02 ? h * rough * .35 : Math.max(0, h) * rough * .12), p[2] + Math.cos(p[0] * 1.7 + p[1] * 2.6) * rough * .5]; } : null;
    for (let y = 0; y < map.h; y++) for (let x = 0; x < map.w; x++) {
      if (!map.has(x, y)) continue; const cx = x * S, cz = y * S, x0 = cx - HS, z0 = cz - HS;
      const alt = o.floorAlt ? o.floorAlt(x, y) : 0;
      b.grid([x0, 0, z0 + S], [S, 0, 0], [0, 0, -S], [0, 1, 0], 8, 8, alt ? 5 : 1, (u, v) => [(x0 + u * S) / 2, (z0 + S - v * S) / 2], (u, v) => { const q = [map.open(x, y, 3) ? 1 : u, map.open(x, y, 1) ? 1 : 1 - u, map.open(x, y, 2) ? 1 : v, map.open(x, y, 0) ? 1 : 1 - v]; return .45 + .55 * Math.min(1, Math.min(...q) * 5); }, jig);
      /* 穹頂 */
      const nv = o.noVault && o.noVault(x, y); if (nv) { if (!o.noPiers) for (const [a, c] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const k = (x + a) + ',' + (y + c); if (pierSet.has(k) || (o.noPier && o.noPier(x + a, y + c))) continue; pierSet.add(k); b.pier(x0 + a * S, z0 + c * S, .24, 3, SPR); } continue; }
      const K = 10, s = b.c; for (let j = 0; j <= K; j++) for (let i = 0; i <= K; i++) { const u = i / K * 2 - 1, v = j / K * 2 - 1, a = arch(u), d = arch(v), h = Math.max(a, d), e = .02, gx = a > d ? (arch(u + e) - arch(u - e)) / (2 * e * HS) : 0, gz = a > d ? 0 : (arch(v + e) - arch(v - e)) / (2 * e * HS); const l = 1 / Math.hypot(gx, 1, gz); let p = [cx + u * HS, SPR + h, cz + v * HS]; if (jig) p = jig(p); b.v(p, [gx * l, -l, gz * l], (cx + u * HS) / 2, (cz + v * HS) / 2, 2, .5 + .3 * (h / arch(0))); } for (let j = 0; j < K; j++) for (let i = 0; i < K; i++) { const q = s + j * (K + 1) + i; b.ix.push(q, q + K + 1, q + 1, q + 1, q + K + 1, q + K + 2); }
      if (!o.noRibs) { const curve = (f) => { const a = []; for (let i = 0; i <= 14; i++) { const t = i / 14 * 2 - 1; a.push(f(t)); } return a; }, q = Math.SQRT1_2; b.sweep(curve(t => [cx + t * HS, SPR + arch(t) - .02, cz + t * HS]), [q, 0, -q], .09, .15, 3); b.sweep(curve(t => [cx + t * HS, SPR + arch(t) - .02, cz - t * HS]), [q, 0, q], .09, .15, 3); }
      for (let d = 0; d < 4; d++) {
        const nx = DX[d], nz = DY[d], op = map.open(x, y, d), ex = cx + nx * HS, ez = cz + nz * HS, tx = -nz, tz = nx;
        if (o.skipEdge && o.skipEdge(x, y, d)) continue;
        /* 牆拱 / 橫拱 */
        if (!o.noRibs && (!op || d === 1 || d === 2 || !map.has(x + nx, y + nz))) { const pts = []; for (let i = 0; i <= 14; i++) { const t = i / 14 * 2 - 1; pts.push([ex + tx * t * HS, SPR + arch(t) - .01, ez + tz * t * HS]); } b.sweep(pts, [nx, 0, nz], op ? .2 : .14, op ? .24 : .18, 3); }
        if (!op) {
          const L = o.wallAlt && o.wallAlt(x, y, d) ? 4 : 0, top = SPR + arch(0) + .05; /* 牆後還是走道時，兩邊的牆會疊在同一個面上搶著顯示，各往自己這側縮一點 */ const gap = map.has(x + nx, y + nz) ? .02 : 0, ox = ex - tx * HS - nx * gap, oz = ez - tz * HS - nz * gap;
          b.grid([ox, 0, oz], [tx * S, 0, tz * S], [0, top, 0], [-nx, 0, -nz], 8, 8, L, (u, v) => [u * S / 2 + (x + y) * .5, -v * top / 2], (u, v) => (.5 + .5 * Math.min(1, v * 6)) * (.6 + .4 * Math.min(1, Math.min(u, 1 - u) * 6)), o.flatWall && o.flatWall(x, y, d) ? null : jig);
          /* 牆腳線 */ if (!rough) { const w = .1, h = .34, p = [ex - nx * w, 0, ez - nz * w]; b.grid([p[0] - tx * HS, 0, p[2] - tz * HS], [tx * S, 0, tz * S], [0, h, 0], [-nx, 0, -nz], 4, 1, 3, (u, v) => [u * 2, v * .17], () => .7); b.grid([p[0] - tx * HS, h, p[2] - tz * HS], [tx * S, 0, tz * S], [nx * w, 0, nz * w], [0, 1, 0], 4, 1, 3, (u, v) => [u * 2, v * .05], () => .8); }
        }
      }
      if (!o.noPiers) for (const [a, c] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const k = (x + a) + ',' + (y + c); if (pierSet.has(k) || (o.noPier && o.noPier(x + a, y + c))) continue; pierSet.add(k); b.pier(x0 + a * S, z0 + c * S, .24, 3, SPR); }
    }
    if (o.extra) o.extra(b);
    const LS = o.lights || [];
    /* 遮蔽：沿格線走訪，碰到牆就擋住 */
    const vis = (l, x, z) => { let ax = l.p[0], az = l.p[2]; const n = Math.max(1, Math.ceil(Math.hypot(x - ax, z - az) / .5)); let gx = Math.round(ax / S), gz = Math.round(az / S); for (let i = 1; i <= n; i++) { const t = i / n, nx = Math.round((ax + (x - ax) * t) / S), nz = Math.round((az + (z - az) * t) / S); if (nx === gx && nz === gz) continue; const dx = nx - gx, dz = nz - gz; if (dx && dz) { const a = map.has(nx, gz) && map.open(gx, gz, dx > 0 ? 1 : 3) && map.open(nx, gz, dz > 0 ? 2 : 0), b2 = map.has(gx, nz) && map.open(gx, gz, dz > 0 ? 2 : 0) && map.open(gx, nz, dx > 0 ? 1 : 3); if (!a && !b2) return false; } else if (!map.has(nx, nz) || !map.open(gx, gz, dx > 0 ? 1 : dx < 0 ? 3 : dz > 0 ? 2 : 0)) return i >= n - 1 && !map.has(nx, nz) ? true : false; gx = nx; gz = nz; } return true; };
    return { mesh: b.finish(LS, vis), tris: b.ix.length / 3 };
  };
})(globalThis.G);
