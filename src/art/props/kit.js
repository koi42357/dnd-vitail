/* 事件圖與大擺設共用的小工具。這一批圖的規矩：大色塊、少切割，靠剪影和明暗認出東西 */
(function (G) {
  'use strict';
  const K = G.art.kit = {}, rad = d => d * Math.PI / 180, hx = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16));
  K.rad = rad;
  K.rect = (x0, y0, x1, y1) => [[x0, y0, 1], [x1, y0, 1], [x1, y1, 1], [x0, y1, 1]];
  /* 上窄下寬的塊；x 為中線 */
  K.trap = (x, y0, w0, y1, w1) => [[x - w0 / 2, y0, 1], [x + w0 / 2, y0, 1], [x + w1 / 2, y1, 1], [x - w1 / 2, y1, 1]];
  K.arc = (cx, cy, rx, ry, a0, a1, n, sharp) => Array.from({ length: (n || 8) + 1 }, (_, i) => { const a = rad(a0 + (a1 - a0) * i / (n || 8)); return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, sharp ? 1 : 0]; });
  /* 從 (cx,cy) 往角度 a 伸出的花瓣或葉片；tip＝1 為尖頭 */
  K.petal = (cx, cy, a, r0, r1, w, tip) => { const c = Math.cos(rad(a)), s = Math.sin(rad(a)), q = (r, t, k) => [cx + c * r - s * t, cy + s * r + c * t, k], m = r0 + (r1 - r0) * .5, e = r0 + (r1 - r0) * .86; return tip ? [q(r0, 0, 1), q(m, w, 0), q(r1, 0, 1), q(m, -w, 0)] : [q(r0, -w * .3, 0), q(m, -w, 0), q(e, -w * .8, 0), q(r1, 0, 0), q(e, w * .8, 0), q(m, w, 0), q(r0, w * .3, 0)]; };
  /* 平塗的光，不會碎成玻璃片 */
  K.wash = (g, path, c, a, glow) => { const q = G.art.geo.flatten(g.pts(path), true); g.ops.push({ k: 'i', poly: q, bb: G.art.geo.bbox(q), col: c, a, glow: glow == null ? .3 : glow, clip: g.clipTo }); };
  K.halo = (g, x, y, r, c, a, ky) => { const N = Math.max(8, Math.min(20, Math.round(r / 12))), p = hx(c), q = a * 10 / N; for (let i = N; i > 0; i--) { const k = Math.pow(1 - i / (N + .6), .85); K.wash(g, K.arc(x, y, r * i / N, r * i / N * (ky || 1), 0, 348, 29), '#' + p.map(v => Math.round(v * k).toString(16).padStart(2, '0')).join(''), Math.min(.9, q * (.17 - .1 * i / N))); } };
  /* 帶粗細變化的管子：藤、樹根、手臂 */
  K.tube = (g, c, path, w0, w1, o) => { const q = G.art.geo.flatten(path, false, 9), n = q.length, L = [], R = []; for (let i = 0; i < n; i++) { const a = q[Math.max(0, i - 1)], b = q[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, w = G.lerp(w0, w1, i / (n - 1)) / 2; L.push([q[i][0] - dy / l * w, q[i][1] + dx / l * w, 1]); R.push([q[i][0] + dy / l * w, q[i][1] - dx / l * w, 1]); } return g.s(c, L.concat(R.reverse()), o); };
  /* 正面的玫瑰：外圈、內圈、花心三層 */
  K.rose = (g, x, y, r, c, o) => { o = o || {}; const [d, m, l] = c, a0 = o.r || 0, L = o.lead || Math.max(2, r * .05); for (let i = 0; i < 5; i++) g.s(i % 2 ? d : m, K.petal(x, y, a0 + i * 72 - 90, 0, r, r * .56), { lead: L, vol: .5, t: .46 }); for (let i = 0; i < 4; i++) g.s(i % 2 ? m : l, K.petal(x, y, a0 + i * 90 - 40, 0, r * .62, r * .36), { lead: L * .8, vol: .5, t: .52 }); g.circle(o.core || l, x, y, r * .24, { n: 7, lead: L * .8, glow: o.glow || 0, t: .6 }); };
  /* 立體感：左上受光、右下進影子。b＝[左, 上, 右, 下] */
  K.lit = (g, s, b, o) => { o = o || {}; const [x0, y0, x1, y1] = b, w = x1 - x0, h = y1 - y0; g.on(s, g => {
    K.wash(g, [[x0 + w * .62, y0 - 9, 0], [x1 + 9, y0 - 9, 0], [x1 + 9, y1 + 9, 0], [x0 + w * .3, y1 + 9, 0], [x0 + w * .66, y0 + h * .66, 0]], o.dk || '#0a0c18', o.d == null ? .36 : o.d, 0);
    K.wash(g, [[x0 + w * .84, y0 - 9, 0], [x1 + 9, y0 - 9, 0], [x1 + 9, y1 + 9, 0], [x0 + w * .6, y1 + 9, 0], [x0 + w * .86, y0 + h * .6, 0]], o.dk || '#0a0c18', o.d == null ? .3 : o.d * .8, 0);
    K.wash(g, [[x0 + w * .1, y0 + h * .12, 0], [x0 + w * .32, y0 + h * .05, 0], [x0 + w * .24, y0 + h * .42, 0], [x0 + w * .13, y0 + h * .72, 0]], o.lt || '#f0ead0', o.l == null ? .26 : o.l, 0); if (o.fn) o.fn(g); }); return s; };
  /* 二十面骰：六角輪廓，中央三角面。cols＝[亮面, 中間, 暗面, 正面] */
  K.d20 = (g, x, y, r, cols, r0) => g.at(x, y, { r: r0 || 0 }, g => { const P = (a, k) => [Math.cos(rad(a)) * r * k, Math.sin(rad(a)) * r * k, 1], H = i => P(-90 + i * 60, 1), T = i => P(-90 + i * 120, .58); const o = { lead: 1.8, glow: .9, vol: .2, jit: .06 }; g.s(cols[1], [0, 1, 2, 3, 4, 5].map(H), { lead: 4, glow: .8, t: .5 }); for (let i = 0; i < 3; i++) { g.s(cols[i === 2 ? 2 : 1], [T(i), H(i * 2 + 1), T((i + 1) % 3)], Object.assign({ t: .5 }, o)); g.s(cols[0], [T(i), H(i * 2), H(i * 2 + 1)], Object.assign({ t: .56 }, o)); g.s(cols[2], [T(i), H(i * 2), H((i * 2 + 5) % 6)], Object.assign({ t: .5 }, o)); } g.s(cols[3] || '#ffffff', [T(0), T(1), T(2)], Object.assign({}, o, { t: .66, glow: 1 })); });
  /* 往下淡掉：同一片玻璃疊很多層，每一層短一點。鉛條不會跟著變淡，所以裡面用 lead: 0，線條用 ink 畫 */
  K.fade = (g, y0, y1, fn, n = 14) => { const k = g.ops.length; fn(g); for (const o of g.ops.splice(k)) { g.ops.push(Object.assign({}, o, { a: 0 })) /* 有裁切的不算進部件大小，墊一片看不見的 */; for (let i = 0; i < n; i++) { const y = y0 + (y1 - y0) * i / (n - 1), c = [[-300, -300], [1000, -300]]; for (let x = 1000; x >= -300; x -= 20) c.push([x, y + Math.sin(x * .045) * 15 + Math.sin(x * .021 + 1) * 13]); g.ops.push(Object.assign({}, o, { a: 1 - Math.pow(1 - o.a, 1 / n), clip: c })); } } };
  /* 整張圖連同姿勢一起縮放：圖先照順手的大小畫，再縮到和其他人站在一起合適的身高 */
  K.fit = (k, d) => { const P = o => { const r = {}; for (const id in o) { const v = r[id] = o[id].slice(); const i = id === 'root' ? 0 : 1; if (v[i]) v[i] *= k; if (v[i + 1]) v[i + 1] *= k; } return r; }; for (const f of ['w', 'h', 'gy', 'top']) d[f] *= k; d.crop = d.crop.map(v => v * k); for (const p of d.parts) { const f = p.draw; p.pv = [p.pv[0] * k, p.pv[1] * k]; p.draw = g => g.at(0, 0, { s: k }, f); } for (const n in d.poses || {}) d.poses[n] = P(d.poses[n]); for (const n in d.acts || {}) d.acts[n].keys = d.acts[n].keys.map(([t, o]) => [t, P(o)]); return d; };
})(globalThis.G);
