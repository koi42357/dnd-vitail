/* 會滾的玻璃骰子：四、六、八、十、十二、二十面都有，畫在自己的小畫布上，放在文字旁邊或說明裡都行。
   戰鬥裡那五顆二十面骰是另一套（gfx/dice3d.js）。
   用法：const d = U.poly(8, { c: '#8fb8ff' }); d.show(5); await d.roll(5); */
(function (G) {
  'use strict';
  const U = G.ui, P = (1 + Math.sqrt(5)) / 2, Q = 1 / P, S = [-1, 1];
  const sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], nrm = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
  const all = f => S.flatMap(a => S.flatMap(b => S.map(c => f(a, b, c)))), cyc = L => L.flatMap(([a, b, c]) => [[a, b, c], [b, c, a], [c, a, b]]), two = (x, y) => cyc(S.flatMap(a => S.map(b => [0, a * x, b * y])));
  const cube = all((a, b, c) => [a, b, c]), axes = cyc(S.map(a => [a, 0, 0])), ico = two(1, P), dod = cube.concat(two(Q, P));
  /* [頂點, 每一面的方向]；十面骰是上下兩個尖頂、腰上一圈鋸齒 */
  const ten = () => { const h = 1.12, z = h * (1 - Math.cos(Math.PI / 5)) / (1 + Math.cos(Math.PI / 5)), r = i => [Math.cos(i * Math.PI / 5), Math.sin(i * Math.PI / 5), i % 2 ? z : -z], V = [[0, 0, h], [0, 0, -h]].concat(Array.from({ length: 10 }, (_, i) => r(i))); return [V, Array.from({ length: 10 }, (_, i) => { const t = V[i % 2 ? 1 : 0], n = nrm(cross(sub(r(i + 1), t), sub(r(i + 3), t))), m = r(i + 2); return dot(n, m) < 0 ? n.map(v => -v) : n; })]; };
  const RAW = { 4: () => [[[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]], [[-1, -1, -1], [-1, 1, 1], [1, -1, 1], [1, 1, -1]]], 6: () => [cube, axes], 8: () => [axes, cube], 10: ten, 12: () => [dod, two(1, P).map(([a, b, c]) => [a, c, b])], 20: () => [ico, cube.concat(two(P, Q))] };
  const MADE = {}, shape = n => MADE[n] || (MADE[n] = (() => {
    let [V, N] = RAW[n](); V = V.map(v => v.slice()); const R = Math.max(...V.map(v => Math.hypot(...v))); V = V.map(v => v.map(x => x / R)); N = N.map(nrm);
    const F = N.map(m => { const top = Math.max(...V.map(v => dot(v, m))), f = V.filter(v => dot(v, m) > top - .02), c = f.reduce((a, v) => a.map((x, i) => x + v[i] / f.length), [0, 0, 0]); let up = n === 6 ? sub(f[0].map((x, i) => (x + f.slice(1).sort((a, b) => Math.hypot(...sub(a, f[0])) - Math.hypot(...sub(b, f[0])))[0][i]) / 2), c) : sub(n === 10 ? f.slice().sort((a, b) => Math.abs(b[2]) - Math.abs(a[2]))[0] : f[0], c); up = nrm(up); const rt = cross(up, m), at = v => Math.atan2(dot(sub(v, c), up), dot(sub(v, c), rt)); f.sort((a, b) => at(a) - at(b)); return { n: m, c, up, rt, f, r: Math.min(...f.map((v, i) => { const w = f[(i + 1) % f.length], d = nrm(sub(w, v)), q = sub(c, v); return Math.hypot(...sub(q, d.map(x => x * dot(q, d)))); })) }; });
    /* 對面加起來是面數加一 */ const num = F.map(() => 0); let k = 0; F.forEach((a, i) => { if (num[i]) return; const o = F.findIndex((b, j) => j !== i && !num[j] && dot(a.n, b.n) < -.99), v = ++k; num[i] = v; if (o >= 0) num[o] = n + 1 - v; }); return { F, num };
  })());
  /* 3x3 旋轉，列在前 */
  const mul = (a, b) => [0, 1, 2].map(i => [0, 1, 2].map(j => a[i][0] * b[0][j] + a[i][1] * b[1][j] + a[i][2] * b[2][j])), ap = (m, v) => m.map(r => dot(r, v)), rot = ([x, y, z], a) => { const c = Math.cos(a), s = Math.sin(a), t = 1 - c; return [[t * x * x + c, t * x * y - s * z, t * x * z + s * y], [t * x * y + s * z, t * y * y + c, t * y * z - s * x], [t * x * z - s * y, t * y * z + s * x, t * z * z + c]]; };
  const TILT = { 4: [.2, .24], 6: [.42, -.5], 8: [.3, -.24], 10: [.24, -.2], 12: [.2, .18], 20: [.16, .13] }, LIT = nrm([-.45, .8, .75]);
  const css = (c, k, w) => `rgb(${c.map(v => Math.round(255 * Math.min(1, v * k + (w || 0)))).join()})`;
  U.poly = function (n, o) {
    o = o || {}; const sh = shape(n), T = TILT[n], X = 132, cv = U.h('canvas.pdie', { width: X, height: X, 'aria-hidden': 'true' }), x = cv.getContext('2d'), rgb = G.art.color.hex2rgb(o.c || '#9fc4ff'), ink = o.ink || '#fff6dc', tilt = mul(rot([1, 0, 0], T[0]), rot([0, 1, 0], T[1]));
    const rest = v => { const f = sh.F[sh.num.indexOf(v)]; return mul(tilt, [f.rt, f.up, f.n]); };
    const draw = M => {
      const K = X * (n === 4 ? .5 : .43), ox = X / 2, oy = X / 2 + (n === 4 ? X * .02 : 0); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, X, X); x.lineJoin = 'round';
      const vis = sh.F.map((f, i) => ({ f, i, m: ap(M, f.n) })).filter(q => q.m[2] > .02).sort((a, b) => a.m[2] - b.m[2]); const pt = v => { const q = ap(M, v); return [ox + q[0] * K, oy - q[1] * K]; };
      for (const { f, i, m } of vis) {
        const L = f.f.map(pt), c = pt(f.c), li = Math.max(0, dot(m, LIT)), path = k => { x.beginPath(); L.forEach((p, j) => { const q = [c[0] + (p[0] - c[0]) * k, c[1] + (p[1] - c[1]) * k]; if (j) x.lineTo(...q); else x.moveTo(...q); }); x.closePath(); };
        path(1); const y = L.map(p => p[1]), g = x.createLinearGradient(0, Math.min(...y), 0, Math.max(...y)); g.addColorStop(0, css(rgb, .42 + .62 * li, .05)); g.addColorStop(1, css(rgb, .24 + .42 * li)); x.fillStyle = g; x.fill(); x.strokeStyle = '#08060c'; x.lineWidth = X * .045; x.stroke();
        path(.86); x.strokeStyle = css(rgb, .6 + .6 * li, .22 * li); x.globalAlpha = .55; x.lineWidth = X * .012; x.stroke(); x.globalAlpha = 1;
        /* 數字照著那一面歪 */ const a = ap(M, f.rt), b = ap(M, f.up), t = String(sh.num[i]), s = f.r * (t.length > 1 ? 1.12 : 1.35) * (n === 6 ? .92 : 1); x.save(); x.setTransform(a[0] * K, -a[1] * K, -b[0] * K, b[1] * K, c[0], c[1]); x.scale(.01, .01); x.font = `900 ${s * 100}px "Cinzel","Noto Serif TC",Georgia,serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = s * 20; x.strokeStyle = '#0a0710'; x.strokeText(t, 0, s * 6); x.fillStyle = ink; x.fillText(t, 0, s * 6); if (n > 8 && (t === '6' || t === '9')) x.fillRect(-s * 24, s * 46, s * 48, s * 9); /* 六和九分得出來 */ x.restore();
      }
    };
    let job = 0; cv.val = 0; cv.show = v => { job++; cv.val = v; draw(rest(v)); return cv; };
    /* 從左上方丟進來，彈兩下，停在 v */
    cv.roll = (v, q) => { q = q || {}; const me = ++job, d = q.d || 780, wait = q.wait || 0, R = rest(v), ax = nrm([Math.random() - .5, Math.random() - .5, .4 * Math.random()]), turn = (Math.random() < .5 ? -1 : 1) * 15; cv.val = v; if (G.app.quiet()) { draw(R); return Promise.resolve(1); } if (wait) x.clearRect(0, 0, X, X);
      return new Promise(ok => { let t0 = 0; const f = now => { if (me !== job) return ok(0); if (!t0) t0 = now; const t = now - t0 - wait; if (t >= 0) { const u = Math.min(1, t / d), e = 1 - Math.pow(1 - u, 3), b = Math.abs(Math.cos(u * Math.PI * 2.5)) * (1 - u); draw(mul(rot(ax, turn * (1 - e)), R)); cv.style.translate = `${-70 * (1 - e)}% ${-62 * b}%`; if (u >= 1) { cv.style.translate = ''; return ok(1); } if (!cv.isConnected && t > 60) return ok(0); } requestAnimationFrame(f); }; requestAnimationFrame(f); }); };
    return cv.show(o.v || n);
  };
})(globalThis.G);
