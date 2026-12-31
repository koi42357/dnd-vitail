/* 每個人身上都掛著的小燈籠。分成兩張：lantern 是熄掉的燈籠，lanternL 疊在上面、是亮起來的玻璃。
   亮多少由 Actor.partA.lanternL 決定（0 全暗～1 全亮，沒設就是全亮）；擺動在 gfx/anim.js */
(function (G) {
  'use strict';
  const GL = [['#16283e', '#3f8fd4'], ['#142c22', '#4fb866'], ['#3a2c18', '#f2bc48'], ['#3a1e14', '#ea7a34'], ['#361626', '#e0567e']], N = GL.length;
  /* 燈身：高度到半寬 */
  const W = y => 50 * Math.sin(Math.PI * (.17 + .70 * y / 116)), X = (i, y) => Math.sin((i / N - .5) * 2.5) / Math.sin(1.25) * W(y);
  const pane = i => { const Y = [0, 28, 58, 88, 116]; return Y.map((y, k) => [X(i, y), 34 + y, k % 4 ? 0 : 1]).concat(Y.slice().reverse().map((y, k) => [X(i + 1, y), 34 + y, k % 4 ? 0 : 1])); };
  const metal = (g, c, c2) => { g.s(c, '-15,14 0,7 15,14 22,24 42,36! 34,43 0,49 -34,43 -42,36! -22,24', { mat: 'metal', lead: 4, vol: .9, jit: 0 }); g.s(c, '-26,148! 0,154 26,148! 17,162 0,168 -17,162', { mat: 'metal', lead: 4, vol: .9, jit: 0 }); g.circle(c2, 0, 4, 8, { mat: 'metal', lead: 3.5, n: 10, jit: 0 }); g.s(c2, '0,166! 5,176 0,187! -5,176', { mat: 'metal', lead: 3, jit: 0 }); };
  const chain = (g, n) => { for (let i = 1; i <= n; i++) g.circle('#a87a34', 0, 4 - i * 12, 5, { mat: 'metal', rx: .62, lead: 3, n: 8, jit: 0 }); };
  const dark = (g, n) => { chain(g, n || 0); GL.forEach((c, i) => g.s(c[0], pane(i), { lead: 3.6, t: .36, vol: .3, jit: 0, cut: '0' })); metal(g, '#7c5e32', '#664c28'); };
  const lit = g => { G.art.kit.halo(g, 0, 92, 150, '#ffa03c', .6); GL.forEach((c, i) => g.s(c[1], pane(i), { lead: 3.6, t: .6, vol: .3, jit: 0, cut: '0', glow: .5 - Math.abs(i - 2) * .05 })); metal(g, '#dca94a', '#c08c3c'); };
  /* 掛在 (x, y)，s 大小，n 鍊子幾節；接在 par 上 */
  G.art.lamp = (x, y, s, n, par) => [
    { id: 'lantern', pv: [x, y], par: par || 'body', draw(g) { g.at(x, y, { s }, g => g.at(0, (n || 0) * 12, {}, g => dark(g, n))); } },
    { id: 'lanternL', pv: [x, y], par: 'lantern', draw(g) { g.at(x, y, { s }, g => g.at(0, (n || 0) * 12, {}, lit)); } }];
})(globalThis.G);
