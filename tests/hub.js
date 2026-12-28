/* 聖堂檢查：有沒有存檔（多一扇「繼續冒險」）、標準與大字，守窗人的對白和選單都不能互相蓋到，窗名要完整、每扇窗都按得到。
   由 tests/run.py 的 hub 項目呼叫（用模擬時鐘，不畫圖），每換一個螢幕大小呼叫一次 HUB(名稱)。 */
window.HUB = async name => {
  const A = G.app, out = [], box = e => e.getBoundingClientRect(), cross = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
  /* 窗名真正看得到的範圍：太窄時前半段會被收起來 */
  const seen = b => { const L = [...b.childNodes].map(x => { if (x.nodeType === 1) return box(x); const t = document.createRange(); t.selectNodeContents(x); return t.getBoundingClientRect(); }).filter(r => r.width > 1); return { left: Math.min(...L.map(r => r.left)), right: Math.max(...L.map(r => r.right)), top: Math.min(...L.map(r => r.top)), bottom: Math.max(...L.map(r => r.bottom)), f: parseFloat(getComputedStyle(b).fontSize) }; };
  /* 所有台詞裡最長的一句 */
  const lines = G.KEEPER.flatMap(k => k.t).concat(G.KEEPER_IDLE.map(f => String(f(G.Meta.d)))), long = lines.sort((a, b) => b.length - a.length)[0];
  for (const save of [0, 1]) {
    if (save) { const run = T.run({ party: 'fighter,rogue,wizard', seed: 's5' }); G.Dungeon.enterFloor(run, 'crypt'); A.save(run); } else G.Meta.dropRun(); await A.go('hub', {}, { cut: 1 }); await T.wait(700); if (document.querySelectorAll('.menu .hm').length !== (save ? 5 : 4)) out.push(`NG ${name} 選單有 ${document.querySelectorAll('.menu .hm').length} 扇窗`);
    for (const [ts, big] of [[1, ''], [1.12, '・大字']]) {
      G.Meta.d.set.text = ts; A.apply(); await T.wait(300); const bad = [], bub = document.querySelector('.bubble'), say = bub.querySelector('.say'), W = [...document.querySelectorAll('.menu .hm')], old = say.textContent; say.textContent = long; const b = box(bub);
      if (bub.scrollHeight > bub.clientHeight + 1) bad.push('對白的字超出框'); for (const [e, n] of [[bub, '對白'], ...W.map(e => [e, e.innerText.trim()])]) { const r = box(e); if (r.left < -1 || r.right > innerWidth + 1 || r.top < -1 || r.bottom > innerHeight + 1) bad.push(`「${n}」超出畫面`); }
      W.forEach((e, i) => { const r = box(e), n = e.innerText.trim().split('\n')[0], z = document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2), q = seen(e.querySelector('b')); if (cross(b, r)) bad.push(`「${n}」蓋到對白`); if (q.left < r.left + 1 || q.right > r.right - 1 || q.bottom > r.bottom + 1) bad.push(`「${n}」的字超出那扇窗`); if (q.bottom - q.top > q.f * 1.8) bad.push(`「${n}」折成兩行`); if (!z || z.closest('.hm') !== e) bad.push(`「${n}」按不到`); for (const o of W.slice(i + 1)) if (cross(r, box(o))) bad.push(`「${n}」和「${o.innerText.trim()}」疊在一起`); });
      say.textContent = old; out.push(`${bad.length ? 'NG' : 'OK'} ${name} 聖堂${save ? '（有存檔' : '（沒有存檔'}${big}）${bad.length ? `：${bad.length} 處，例如 ${bad.slice(0, 4).join('、')}` : ''}`);
    }
    G.Meta.d.set.text = 1; A.apply();
  }
  G.Meta.dropRun(); if (errs.length) out.push('NG ' + name + ' 錯誤 ' + errs[0]); return out.join('\n');
};
