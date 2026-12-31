/* 封測的小字（Alpha 加版本號）與更新日誌。小字放在標題與聖堂的角落，整塊都能點，點了就打開日誌；日誌的內容在 src/content/news.js */
(function (G) {
  'use strict';
  const U = G.ui, h = U.h, M = G.Meta, Lit = G.lit;

  /* 玩過舊版（打完過，或有一趟還沒打完）、還沒看過這一版的人才有紅點 */
  G.beta = () => { const b = h('button.beta' + ((M.d.runs || M.peekRun()) && M.d.news !== G.version ? '.new' : ''), { onclick: () => { G.audio.init(); b.classList.remove('new'); G.news(); } }, h('span', `${G.stage} ${G.version}　封測中`), h('b', '更新日誌'), h('span', '暫不提供登入　存檔可能會重置　請見諒')); return b; };

  /* 一個版本一扇窗：捲到哪一版，哪扇窗就亮起來 */
  G.news = function () {
    if (M.d.news !== G.version) { M.d.news = G.version; M.save(); }
    const box = h('div.nws.scroll', G.NEWS.map(n => h('section', { style: { '--wc': n.c } },
      h('div.nwi.gw', Lit.pair(Lit.lancet('news' + n.v, { H: 500, cy: 200, z: 4.1, band: 118, c: n.c, icon: n.icon, ic: n.ic, art: Lit[n.art] })), h('div', h('b', h('i', G.stage), n.v), h('small', n.d))),
      h('div', h('h3', n.t), h('ul', n.L.map(([icon, c, t], i) => h('li', { style: { '--i': i } }, U.icon(icon, c), t)))))));
    const eye = new IntersectionObserver(L => L.forEach(e => e.target.classList.toggle('on', e.isIntersecting)), { root: box, threshold: .4 }), MD = U.modal({ title: '更新日誌', icon: 'scroll', cls: 'nwm', body: box, buttons: [{ t: '知道了', cls: 'gold' }], onclose: () => eye.disconnect() }); U.$$('.nwi', box).forEach(e => eye.observe(e)); return MD;
  };
})(globalThis.G);
