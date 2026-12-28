/* 聖堂、標題與更新日誌的檢查，由 tests/run.py 的 hub 項目呼叫（用模擬時鐘，不畫圖），每換一個螢幕大小各呼叫一次：
   HUB(名稱)   有沒有存檔（多一扇「繼續冒險」、多一格刻度）、標準與大字：上面那一列、測試版的小字、守窗人的對白、選單都不能互相蓋到，窗名要完整、每扇窗都按得到
   TITLE(名稱) 標題的小字不碰到別的字，點它只打開更新日誌、不會開始遊戲；日誌放得進畫面，每一行都捲得到，關掉之後遊戲照常開始 */
window.HUB = async name => {
  const A = G.app, out = [], box = e => e.getBoundingClientRect(), cross = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
  /* 窗名真正看得到的範圍：太窄時前半段會被收起來 */
  const seen = b => { const L = [...b.childNodes].map(x => { if (x.nodeType === 1) return box(x); const t = document.createRange(); t.selectNodeContents(x); return t.getBoundingClientRect(); }).filter(r => r.width > 1); return { left: Math.min(...L.map(r => r.left)), right: Math.max(...L.map(r => r.right)), top: Math.min(...L.map(r => r.top)), bottom: Math.max(...L.map(r => r.bottom)), f: parseFloat(getComputedStyle(b).fontSize) }; };
  /* 所有台詞裡最長的一句 */
  const lines = G.KEEPER.flatMap(k => k.t).concat(G.KEEPER_IDLE.map(f => String(f(G.Meta.d)))), long = lines.sort((a, b) => b.length - a.length)[0];
  const asc0 = G.Meta.d.asc; for (const save of [0, 1]) {
    G.Meta.d.asc = save ? 12 : 0; G.Meta.d.shards = save ? 1234 : 35;
    if (save) { const run = T.run({ party: 'fighter,rogue,wizard', seed: 's5' }); G.Dungeon.enterFloor(run, 'crypt'); A.save(run); } else G.Meta.dropRun(); await A.go('hub', {}, { cut: 1 }); await T.wait(700); if (document.querySelectorAll('.menu .hm').length !== (save ? 5 : 4)) out.push(`NG ${name} 選單有 ${document.querySelectorAll('.menu .hm').length} 扇窗`);
    for (const [ts, big] of [[1, ''], [1.12, '・大字']]) {
      G.Meta.d.set.text = ts; A.apply(); await T.wait(300); const bad = [], bub = document.querySelector('.bubble'), say = bub.querySelector('.say'), W = [...document.querySelectorAll('.menu .hm')], old = say.textContent; say.textContent = long; const b = box(bub);
      if (bub.scrollHeight > bub.clientHeight + 1) bad.push('對白的字超出框');
      const top = [['名稱', '.brand'], ['刻度', '.asc'], ['碎片', '.cur:not(.asc)'], ['說明', '.ib'], ['設定', '.ib~.ib'], ['小字', '.beta']].map(([n, q]) => [document.querySelector('.hub ' + q), n]).filter(x => x[0]); if (top.length !== (save ? 6 : 5)) bad.push(`上面那一列只有 ${top.length} 樣`);
      top.forEach(([e, n], i) => { const r = box(e); for (const [o, m] of [...top.slice(i + 1), [bub, '對白'], ...W.map(e => [e, '選單'])]) if (cross(r, box(o))) bad.push(`${n}和${m}疊在一起`); }); const br = top[0][0]; if (box(br).height > parseFloat(getComputedStyle(br).fontSize) * 2) bad.push('名稱折成兩行');
      for (const [e, n] of [...top, [bub, '對白'], ...W.map(e => [e, e.innerText.trim()])]) { const r = box(e); if (r.left < -1 || r.right > innerWidth + 1 || r.top < -1 || r.bottom > innerHeight + 1) bad.push(`「${n}」超出畫面`); }
      W.forEach((e, i) => { const r = box(e), n = e.innerText.trim().split('\n')[0], z = document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2), q = seen(e.querySelector('b')); if (cross(b, r)) bad.push(`「${n}」蓋到對白`); if (q.left < r.left + 1 || q.right > r.right - 1 || q.bottom > r.bottom + 1) bad.push(`「${n}」的字超出那扇窗`); if (q.bottom - q.top > q.f * 1.8) bad.push(`「${n}」折成兩行`); if (!z || z.closest('.hm') !== e) bad.push(`「${n}」按不到`); for (const o of W.slice(i + 1)) if (cross(r, box(o))) bad.push(`「${n}」和「${o.innerText.trim()}」疊在一起`); });
      say.textContent = old; out.push(`${bad.length ? 'NG' : 'OK'} ${name} 聖堂${save ? '（有存檔' : '（沒有存檔'}${big}）${bad.length ? `：${bad.length} 處，例如 ${bad.slice(0, 4).join('、')}` : ''}`);
    }
    G.Meta.d.set.text = 1; A.apply();
  }
  G.Meta.d.asc = asc0; G.Meta.dropRun(); if (errs.length) out.push('NG ' + name + ' 錯誤 ' + errs[0]); return out.join('\n');
};
window.TITLE = async name => {
  const A = G.app, M = G.Meta, out = [], $ = q => document.querySelector(q), box = e => e.getBoundingClientRect(), cross = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1, runs = M.d.runs;
  /* 真的用滑鼠或手指的順序按：按下、放開、點擊 */
  const tap = e => { const r = box(e), o = { bubbles: true, cancelable: true, clientX: (r.left + r.right) / 2, clientY: (r.top + r.bottom) / 2, pointerId: 7, pointerType: matchMedia('(hover:none)').matches ? 'touch' : 'mouse' }, z = document.elementFromPoint(o.clientX, o.clientY); if (!z || !e.contains(z)) return false; for (const t of ['pointerdown', 'pointerup', 'click']) z.dispatchEvent(new (t === 'click' ? MouseEvent : PointerEvent)(t, o)); return true; };
  for (const [ts, big] of [[1, ''], [1.12, '・大字']]) {
    M.d.set.text = ts; A.apply(); M.d.runs = 3; delete M.d.news; await A.go('title', {}, { cut: 1 }); await T.wait(2200); const bad = [], beta = $('.title .beta');
    if (!beta.classList.contains('new')) bad.push('還沒看過這一版，卻沒有紅點'); const L = [['小字', beta], ['標題', $('.lgw')], ['副標題', $('.lsub')], ['開始', $('.press')], ['章名', $('.ver')]];
    /* 副標題量字本身：它的框為了置中，右邊多留了一格字距 */ const text = e => { const t = document.createRange(); t.selectNodeContents(e); return t.getBoundingClientRect(); };
    L.forEach(([n, e], i) => { const r = n === '副標題' ? text(e) : box(e); if (r.left < -1 || r.right > innerWidth + 1 || r.top < -1 || r.bottom > innerHeight + 1) bad.push(n + '超出畫面'); for (const [m, o] of L.slice(i + 1)) if ((!i || m === '章名') && cross(r, box(o))) bad.push(`${n}和${m}疊在一起`); });
    if (!tap(beta)) bad.push('小字按不到'); await T.wait(900); if (A.name !== 'title' || A.going || !$('.press')) { out.push(`NG ${name} 標題與更新日誌${big}：點小字卻開始了遊戲`); await T.wait(4000); continue; } const mo = $('.nwm .modal'), li = $('.nws');
    if (!mo) bad.push('更新日誌沒有打開'); else {
      const r = box(mo); if (r.left < -1 || r.right > innerWidth + 1 || r.top < -1 || r.bottom > innerHeight + 1) bad.push('日誌超出畫面'); if (li.scrollWidth > li.clientWidth + 1) bad.push('日誌有字超出右邊'); if (box(li).height < innerHeight * .3) bad.push('日誌看得到的部分太矮');
      for (const e of li.querySelectorAll('li,h3,.nwi')) { if (e.scrollWidth > e.clientWidth + 1) bad.push(`「${e.innerText.trim().slice(0, 8)}」超出自己的格子`); e.scrollIntoView({ block: 'nearest' }); const a = box(e), b = box(li); if (a.height <= b.height && (a.top < b.top - 2 || a.bottom > b.bottom + 2)) bad.push(`「${e.innerText.trim().slice(0, 8)}」捲不到`); }
      if (beta.classList.contains('new') || M.d.news !== G.version) bad.push('看過之後紅點還在'); if (!tap(mo.querySelector('.mf .btn'))) bad.push('關閉的按鈕按不到'); await T.wait(500); if ($('.nwm')) bad.push('日誌關不掉'); if (A.name !== 'title' || A.going || !$('.press')) { out.push(`NG ${name} 標題與更新日誌${big}：關掉日誌卻開始了遊戲`); await T.wait(4000); continue; }
    }
    if (!big) { if (!tap($('.press'))) bad.push('開始按不到'); await T.wait(4000); if (A.name !== 'hub') bad.push('關掉日誌之後不能開始'); else if ($('.hub .beta').classList.contains('new')) bad.push('聖堂又亮紅點'); }
    out.push(`${bad.length ? 'NG' : 'OK'} ${name} 標題與更新日誌${big}${bad.length ? `：${bad.length} 處，例如 ${bad.slice(0, 4).join('、')}` : ''}`);
  }
  M.d.runs = runs; M.d.set.text = 1; A.apply(); if (errs.length) out.push('NG ' + name + ' 錯誤 ' + errs[0]); return out.join('\n');
};
