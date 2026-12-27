/* 選卡與選英雄對話框檢查：用說明最長的卡片當最壞情況，按鈕要在畫面裡、按得到，卡片放不下時要能捲動。
   由 tests/run.py 的 pick 項目呼叫，每換一個螢幕大小呼叫一次 PICK(名稱)。 */
window.PICK = async name => {
  const A = G.app, K = G.tasks, out = [], $$ = (s, r) => [...(r || document).querySelectorAll(s)], box = e => e.getBoundingClientRect();
  const ck = (n, bad) => out.push(`${bad.length ? 'NG' : 'OK'} ${name} ${n}${bad.length ? `：${bad.length} 處，例如 ${bad[0]}` : ''}`);
  const settle = () => { for (const a of document.getAnimations()) try { a.finish(); } catch (e) { /* 無限循環的動畫沒有終點 */ } };
  const run = T.run({ party: 'bard,paladin,warlock', lvl: 9, floor: 3, seed: 'p1' }), size = c => (c.desc + (c.extra || '')).replace(/<[^>]*>/g, '').length, top = (L, n) => L.sort((a, b) => size(b) - size(a)).slice(0, n);
  const ups = run.party.flatMap((h, i) => h.skills.filter(s => s.lv < 3).map(s => K.info(run, { t: 'up', h: i, id: s.id }))), subs = G.all('subclass').filter(d => d.cls === 'warlock').map(d => K.info(run, { t: 'sub', h: 2, id: d.id }));
  const relics = G.all('relic').filter(d => d.slot !== 'hero').sort((a, b) => b.desc.length - a.desc.length).slice(0, 3).map(d => d.id), gear = G.all('relic').filter(d => d.slot === 'hero').sort((a, b) => b.desc.length - a.desc.length)[0];
  const foot = { party: run, re: 2, skip: '放棄（+15 金幣）' }, up = { title: '磨練一項技能', sub: '等級提升！選一張卡，讓一位英雄變得更強。', icon: 'up', ic: '#ffd98a' };

  const see = async (what, open) => {
    const bad = [], tap = [], p = open(); await T.wait(80);
    for (const [t, tag] of [[1, ''], [1.12, '（大字）']]) {
      G.Meta.d.set.text = t; A.apply(); settle(); await T.wait(30); const m = $$('.modal').pop(), W = innerWidth, H = innerHeight, can = e => /auto|scroll/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 1;
      for (const b of $$('.pfoot .btn, .mf .btn, .mx', m)) { const r = box(b), q = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (r.left < -1 || r.right > W + 1 || r.top < -1 || r.bottom > H + 1 || !b.contains(q)) tap.push(`「${b.textContent}」${Math.round(r.top)}～${Math.round(r.bottom)}${tag}`); }
      for (const e of $$('.ptitle h2, .mh h2', m)) if (box(e).top < -1) bad.push('標題被切掉' + tag);
      const list = m.querySelector('.prow, .hpick'); for (const e of list.children) { const r = box(e); if (r.left < -1 || r.right > W + 1) bad.push(`「${e.textContent.slice(0, 8)}」左右超出${tag}`); if ((r.top < -1 || r.bottom > H + 1) && !can(list)) bad.push(`「${e.textContent.slice(0, 8)}」上下超出，也不能捲${tag}`); const b = e.querySelector('.pb'); if (b && b.scrollHeight > b.clientHeight + 1 && getComputedStyle(b).overflowY === 'hidden') bad.push(`「${e.textContent.slice(0, 8)}」的說明被切掉${tag}`); }
    }
    G.Meta.d.set.text = 1; A.apply(); G.ui.modals[G.ui.modals.length - 1].close(null); await p; await T.wait(220); ck(what + '的按鈕按得到', tap); ck(what + '看得完整', bad);
  };

  await see('強化技能', () => K.pick(Object.assign({ cards: top(ups, 3) }, up, foot)));
  await see('四張卡', () => K.pick(Object.assign({ cards: top(ups, 4) }, up, foot)));
  await see('子職業', () => K.pick({ title: '莫倫的子職業', sub: '這個選擇會一路跟著你到最後。', icon: 'star', ic: '#ffb04a', cards: subs, skip: '換一位英雄' }));
  await see('聖物', () => K.pick(Object.assign({}, foot, { title: '選擇一件聖物', icon: 'chalice', cards: relics.map(i => { const d = G.get('relic', i); return { icon: d.icon, c: '#ffd98a', rar: d.rar, tag: '傳說・聖物', name: d.name, desc: d.desc }; }) })));
  await see('選英雄', () => K.hero(run, { title: `誰來裝備「${gear.name}」？`, sub: gear.desc, icon: gear.icon, ic: gear.c, back: '返回', info: () => '力量 11　裝備 守護者徽章、不落羽' }));
  for (const e of errs.concat(A.errs)) out.push(`NG ${name} 錯誤 ${e}`); return out.join('\n');
};
