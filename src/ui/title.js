/* 標題與據點：同一座大教堂。按下開始時，完整的玫瑰窗在眼前碎裂 */
(function (G) {
  'use strict';
  const U = G.ui, h = U.h, A = G.app, M = G.Meta;
  const LINE = ['monk', 'cleric', 'barbarian', 'wizard', 'fighter', 'rogue', 'paladin', 'bard', 'warlock'];
  const T9 = ['#d8405a', '#ff9a4a', '#f2c84a', '#4fb08a', '#4f9ad8', '#8a5ad8'];
  const view = { title: p => p ? { x: 4, y: 2.2, z: 15.8, pitch: 0, yaw: 0, fov: 54, sx: 0, sy: .16 } : { x: 4, y: 2.2, z: 15.4, pitch: 0, yaw: 0, fov: 40, sx: 0, sy: .3 }, hub: p => p ? { x: 4, y: 2.0, z: 13.4, pitch: 0, yaw: 0, fov: 50, sx: 0, sy: -.12 } : { x: 4.2, y: 1.9, z: 13.4, pitch: 0, yaw: 0, fov: 40, sx: .17, sy: .2 } };
  const port = () => innerWidth / innerHeight < .95;
  A.view = view;
  A.scr.title = function () {
    const S = G.sanctum(); S.rose('full'); const place = () => { const p = port(), P = p ? [[-1.35, 5.4], [1.35, 5.4], [0, 6.6], [-1.5, 3.4], [0, 4.4], [1.5, 3.4], [.75, 2.6], [-.75, 2.6], [0, 1.6]] : null, order = p ? ['barbarian', 'paladin', 'fighter', 'wizard', 'rogue', 'cleric', 'bard', 'warlock', 'monk'] : LINE; S.cast(order.map((id, i) => p ? { id, x: P[i][0], z: P[i][1], flip: P[i][0] > 0 ? -1 : 1 } : { id, x: (i - 4) * 1.2, z: 5.5 - Math.abs(i - 4) * .22 - (i % 2 ? .5 : 0), flip: i < 5 ? 1 : -1 })); S.to(view.title(p)); }; place();
    const logo = () => { const c = G.skin.glyphs('萬獸聖窗', { size: 150, cols: T9, cell: 26, space: 14 }); c.className = 'logo'; c.setAttribute('role', 'img'); c.setAttribute('aria-label', '萬獸聖窗'); return c; }; let g1 = logo(); const sub = h('div.lsub', 'VITRAIL'), press = h('button.press', U.narrow() ? '輕觸任意處開始' : '點擊任意處開始'); const el = h('div.title', h('div.tlogo', g1, sub), press, h('small.ver', '第一章　碎光深淵'));
    let on = false; const go = async () => { if (on || A.going) return; on = true; G.audio.init(); A.mood(.6); A.music('title', { fade: 1.2 }); A.amb('sanctum'); U.sfx('glass_crack'); press.remove(); U.burst(g1, { n: 14, y: 50, power: 1.5, t: 1300 }); sub.remove(); setTimeout(() => U.sfx('glass_shatter_big'), 170); await A.go('hub', { first: 1 }, { by: 'shatter', pre: .34, at: [0, .32] }); };
    el.addEventListener('pointerdown', go); const off = U.keys(e => { if (!e.ctrlKey && !e.altKey && !e.metaKey && e.key.length <= 5) { go(); return true; } }); A.music('title', { fade: 1 });
    return { el, scene: S, resize: place, leave: off, font() { if (on) return; const c = logo(); g1.replaceWith(c); g1 = c; } };
  };

  /* ---------- 據點 ---------- */
  /* 守窗人的話：優先說還沒說過的劇情，否則隨機閒聊 */
  function keeperLine() { const d = M.d, K = G.KEEPER.find(k => !d.said[k.id] && M.safe(() => k.when(d))); if (K) { d.said[K.id] = 1; M.save(); return K.t.slice(); } const R = Math.random; return [G.KEEPER_IDLE[Math.floor(R() * G.KEEPER_IDLE.length)](d)]; }
  A.scr.hub = function (o) {
    const S = G.sanctum(), d = M.d; S.rose('cur'); const run = M.loadRun(); if (!run && M.peekRun()) setTimeout(() => U.toast('上次的冒險用到目前沒有載入的擴充內容，暫時無法繼續', { icon: 'save' }), 1200); const last = (run ? run.party.map(x => x.cls) : d.last && d.last.party.every(c => G.has('class', c)) && d.last.party) || ['fighter', 'rogue', 'wizard'];
    const place = () => { const p = port(); S.cast([{ id: 'p_keeper', x: p ? -1.0 : -2.55, z: p ? 6.2 : 6.6, flip: 1, scale: .92 }].concat(last.map((id, i) => ({ id, x: (p ? .35 : -1.12) + i * (p ? .85 : 1.17), z: (p ? 5.0 : 5.9) - (i === 1 ? .6 : 0), flip: -1 })))); S.to(view.hub(p)); }; place(); if (o.first && !A.quiet()) { const v = view.hub(port()); S.to(Object.assign({}, v, { z: v.z + 3 })); S.to(v, 2.6); }
    const shard = h('b.num', String(d.shards)), hints = M.nodes().filter(M.can).length, feats = Object.keys(d.feats).length; const say = h('div.say'), bub = h('button.bubble', { 'aria-live': 'polite' }, h('b', '守窗人'), say, h('i.nx', '▾'));
    const item = (t, s, icon, c, go, cls, badge) => h('button.hm' + (cls ? '.' + cls : ''), { onclick: () => { U.sfx('click'); go(); }, onpointerenter: e => e.pointerType === 'mouse' && U.sfx('hover', { vol: .4 }) }, U.icon(icon, c), h('div', h('b', t), h('small', s)), badge ? h('em', String(badge)) : null);
    const day = M.today(), dd = d.daily[day]; const menu = h('nav.menu', run ? item('繼續冒險', `${run.biome ? G.get('biome', run.biome).name : '出發前'}・等級 ${run.lvl}・刻度 ${run.asc}`, 'torch', '#ffb04a', () => G.places.resume(run), 'pri') : null, item(run ? '重新出發' : '踏入深淵', run ? '放棄目前的冒險，帶回已有的碎片' : '選擇三位英雄，走進每次都不同的深淵', 'gate', '#ff6a7a', async () => { if (run) { const y = await U.confirm('放棄這趟冒險？', '目前的進度會直接結算，仍可帶回途中累積的碎片。', '結算並返回', '繼續冒險'); if (y) A.go('end', { run, win: false, quit: 1 }, { by: 'shatter' }); } else A.go('select', {}); }, run ? '' : 'pri'), item('玫瑰花窗', `已點亮 ${d.nodes.length}／36 片`, 'rose', '#ff7ab0', () => A.go('rose', {}), '', hints || ''), item('每日試煉', dd ? `今日最佳 ${dd} 分` : '固定隊伍、兩種異變、全世界同一座深淵', 'hourglass', '#8fd8ff', () => A.go('select', { daily: 1 }), '', dd || !d.runs ? '' : '新'), item('守窗人的書櫃', `圖鑑・誓言 ${feats}／${G.all('feat').length}・信件`, 'book', '#d8b070', () => A.go('codex', {})));
    const el = h('div.hub', h('header.top', h('div.brand', '萬獸聖窗'), h('div.cur', { tip: '<div class="tt"><h4>聖窗碎片</h4><p>每趟冒險帶回來的玻璃碎片，用來修復玫瑰花窗。</p></div>' }, U.icon('shard', '#8fe0ff'), shard), h('button.ib', { 'aria-label': '遊戲說明', onclick: () => { U.sfx('click'); G.help(); } }, U.icon('question')), h('button.ib', { 'aria-label': '設定', onclick: () => { U.sfx('click'); G.settings(); } }, U.icon('settings'))), bub, menu, d.asc ? h('div.ascl', { tip: () => `<div class="tt"><h4>深淵刻度 ${d.asc}</h4><p>目前解鎖的最高難度。以最高刻度通關可解鎖下一級。</p></div>` }, U.icon('skull', '#c78aff'), '刻度 ' + d.asc) : null);
    /* 對白逐字顯示，點擊跳過或換下一句 */
    let Q = [], cur = '', n = 0, tm = 0; const type = () => { n++; say.textContent = cur.slice(0, n); if (n < cur.length) tm = setTimeout(type, 34); else bub.classList.toggle('more', Q.length > 0); }, next = () => { clearTimeout(tm); if (n < cur.length) { n = cur.length; say.textContent = cur; bub.classList.toggle('more', Q.length > 0); return; } if (!Q.length) { Q = keeperLine(); if (Q[0] === cur && Q.length === 1) Q = keeperLine(); } cur = Q.shift(); n = 0; bub.classList.remove('more'); U.sfx('keeper', { vol: .5 }); type(); }; bub.addEventListener('click', next); setTimeout(next, o.first ? 1500 : 500);
    /* 花窗補得越多，聖堂的音樂越豐滿；第一次進來先把標題曲聽完 */
    A.mood(.35 + .6 * d.nodes.length / 36); A.music(o.first ? 'title' : 'sanctum'); A.amb('sanctum'); const off = U.keys(e => { if (e.key === 'Enter' && document.activeElement === document.body) { U.$('.hm.pri', el).click(); return true; } });
    return { el, scene: S, resize: place, leave() { off(); clearTimeout(tm); } };
  };
})(globalThis.G);
