/* 新手圖鑑：每個詞都有東西可看、都放得下，搜尋找得到，說明文字裡的 1d8+4 認得出來 */
window.GLOSS = async (size, g) => {
  const L = [], ok = (b, t) => L.push((b ? 'OK ' : 'NG ') + size + '・' + t), U = G.ui, G0 = G.GLOSS.find(q => q.id === g), $ = (s, e) => [...e.querySelectorAll(s)];
  const MD = G.help(), el = MD.el; await T.wait(200); const box = el.getBoundingClientRect(); ok(box.left >= 0 && box.right <= innerWidth + 1 && box.top >= 0 && box.bottom <= innerHeight + 1, '圖鑑沒有超出畫面');
  const list = $('.gli .tab', el), ls = el.querySelector('.gli'); ok(list.length === 10 && (innerWidth < 1000 || ls.scrollHeight <= ls.clientHeight + 1), `一打開列 ${list.length} 項，電腦上不用捲`);
  /* 每個詞各開一頁，疊在原本那一頁的位置一起演，量圖和字放不放得下 */
  const view = el.querySelector('.gvw'), P = G0.words.map(w => U.glossPage(G0, w)); view.style.position = 'relative'; view.replaceChildren(...P); for (const p of P) { p.style.position = 'absolute'; p.style.inset = '0'; p.play(); } await T.wait(2800);
  const bad = P.filter(p => { const s = p.querySelector('.gst'), r = s.getBoundingClientRect(), q = s.firstElementChild; return !q || [...q.children].some(e => { const k = e.getBoundingClientRect(); return k.width && (k.left < r.left - 1 || k.right > r.right + 1 || k.top < r.top - 1 || k.bottom > r.bottom + 1); }); }).map(p => p.dataset.w);
  ok(!bad.length, bad.length ? '圖放不下：' + bad.join('、') : `「${G0.name}」${P.length} 個詞的圖都放得下`);
  const cut = P.filter(p => { const t = p.querySelector('p'), k = t.getBoundingClientRect(), r = p.getBoundingClientRect(); return t.scrollWidth > p.clientWidth + 1 || k.bottom > r.bottom + 1 || p.querySelector('.gst').clientHeight < 60; }).map(p => p.dataset.w); ok(!cut.length, cut.length ? '文字太長：' + cut.join('、') : '文字都放得下');
  MD.close(); await T.wait(250); return L.join('\n');
};
window.GLOSSTIP = async () => {
  const L = [], ok = (b, t) => L.push((b ? 'OK ' : 'NG ') + t), U = G.ui, bd = document.createElement('div');
  bd.innerHTML = U.rich('造成 1d10+3 點傷害，再造成 2d6 點。獲得護盾，護盾不會疊加。「命中」'); const K = [...bd.querySelectorAll('.gw1')].map(e => e.dataset.g); ok(K.join() === '1d10+3,2d6,護盾', '說明裡的詞只標第一次：' + K.join('、'));
  const t = U.glossTip('1d10+3'); ok(/十面骰再加 3/.test(t.textContent) && /4 到 13/.test(t.textContent), '1d10+3：' + t.querySelector('p').textContent); ok(/兩顆六面骰/.test(U.glossTip('2d6').textContent), '2d6：' + U.glossTip('2d6').querySelector('p').textContent);
  const no = U.GWORDS.filter(w => !U.glossTip(w)); ok(!no.length, no.length ? '圖鑑裡查不到：' + no.join('、') : '會標起來的詞，圖鑑裡都有');
  for (const n of [4, 6, 8, 10, 12, 20]) { const d = U.poly(n), S = new Set(); for (let v = 1; v <= n; v++) { d.show(v); S.add(d.toDataURL()); } ok(S.size === n, `${n} 面骰每一面都不一樣`); }
  const MD = G.help(), q = MD.el.querySelector('input'); q.value = '護盾'; q.dispatchEvent(new Event('input')); await T.wait(100); ok((MD.el.querySelector('.gpg') || {}).dataset.w === '護盾', '搜尋護盾，打開的就是護盾'); MD.close(); return L.join('\n');
};
