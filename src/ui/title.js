/* 標題與據點。標題的四個大字自己就是一把尺：骰子滾到哪，玻璃亮到哪，底下的英雄跟著浮上來；按下去擲出 20，完整的玫瑰窗在眼前碎裂。
   據點（聖堂）的每個選項都是一扇花窗，指到哪扇，鏡頭就看向那樣東西（場景在 hall.js） */
(function (G) {
  'use strict';
  const U = G.ui, h = U.h, A = G.app, M = G.Meta, Lit = G.lit, now = () => performance.now(), port = () => innerWidth / innerHeight < .95;
  const LINE = ['monk', 'cleric', 'barbarian', 'wizard', 'fighter', 'rogue', 'paladin', 'bard', 'warlock'];
  const T9 = ['#d8405a', '#ff9a4a', '#f2c84a', '#4fb08a', '#4f9ad8', '#8a5ad8'];
  const view = p => p ? { x: 4, y: 2.2, z: 15.8, pitch: 0, yaw: 0, fov: 54, sx: 0, sy: .16 } : { x: 4, y: 2.2, z: 15.4, pitch: 0, yaw: 0, fov: 40, sx: 0, sy: .3 };

  /* ---------- 標題 ---------- */
  A.scr.title = function () {
    const S = G.sanctum(), quiet = A.quiet(); S.rose('full'); const place = () => { const p = port(), P = p ? [[-1.35, 5.4], [1.35, 5.4], [0, 6.6], [-1.5, 3.4], [0, 4.4], [1.5, 3.4], [.75, 2.6], [-.75, 2.6], [0, 1.6]] : null, order = p ? ['barbarian', 'paladin', 'fighter', 'wizard', 'rogue', 'cleric', 'bard', 'warlock', 'monk'] : LINE; S.cast(order.map((id, i) => p ? { id, x: P[i][0], z: P[i][1], flip: P[i][0] > 0 ? -1 : 1 } : { id, x: (i - 4) * 1.2, z: 5.5 - Math.abs(i - 4) * .22 - (i % 2 ? .5 : 0), flip: i < 5 ? 1 : -1 })); S.to(view(p)); }; place();
    /* 同樣的字疊兩張：下面是還沒亮的玻璃，上面亮著的只露出骰子走過的部分（--x） */
    const logo = () => { const c = G.skin.glyphs('萬獸聖窗', { size: 150, cols: T9, cell: 26, space: 14 }); c.className = 'logo'; c.setAttribute('role', 'img'); c.setAttribute('aria-label', '萬獸聖窗'); return c; }, box = h('div.lgw'); let dim, lit; const skin = () => { dim = logo(); lit = U.copy(dim); lit.className = 'logo lt'; lit.setAttribute('aria-hidden', 'true'); U.put(U.clear(box), [dim, lit]); }; skin();
    const sub = h('div.lsub', 'VITRAIL'), press = h('button.press', U.narrow() ? '輕觸任意處開始' : '點擊任意處開始'), el = h('div.title', h('div.tlogo', box, sub), press, G.beta(), h('small.ver', '第一章　聖窗異界')); A.music('title', { fade: 1 }); setTimeout(() => box.isConnected && G.hall.warm(), 3200);

    /* x：骰子走到哪（0~1），n：現在是幾點；at：0 等玩家、1 正在擲、2 擲出 20、3 玻璃碎開 */
    let x = quiet ? 1 : 0, n = quiet ? 20 : 1, at = 0, px = null, seen = 0, hold = 0, from = 0, t1 = 0, T1 = 1, amp = 0, wx = 0, ox = 0, last = now(); const t0 = last + 700, die = () => G.Dice.get('title', { type: 'gilded', face: n });
    const off = A.tick(() => {
      if (at === 3) return; const t = now(), dt = Math.min(.05, (t - last) / 1000), b = box.getBoundingClientRect(), s = G.clamp(b.width * (port() ? .135 : .1), 34, 92), on = px != null && (hold || t - seen < 6000); last = t;
      if (at) x = G.lerp(from, 1, G.smooth(Math.min(1, (t - t1) / T1))); else if (t > t0) { const d = (on ? G.clamp((px - b.left - s / 2) / (b.width - s), 0, 1) : 1) - x, v = Math.min(on ? 2.6 : .85, Math.abs(d) * 7 + .04) * dt; x += G.clamp(d, -v, v); }
      const k = 1 + Math.round(x * 19), D = die(); if (k !== n) { n = k; if (!at) D.set(k); } box.style.setProperty('--x', (x * 1.1 - .05).toFixed(4));
      /* 骰子在字的上緣走，像提著燈照下來；下面的副標題和英雄的臉都不會被擋到 */
      D.at(b.left + s / 2 + x * (b.width - s), b.top + b.height * .05 - s * .3, s); D.glow = at ? 1.3 : .28; G.Dice.touch();
      /* 一道浪跟著骰子走：離得越近，浮得越高 */
      const run = at || (!on && x < .985 && t > t0); amp += ((on || run ? 1 : 0) - amp) * Math.min(1, dt * 5); wx = on && !at ? wx + (px - wx) * Math.min(1, dt * 12) : run ? innerWidth * (port() ? x : -.02 + x * 1.04) : wx;
      for (const a of S.who) { const B = a.b0 || (a.b0 = [a.x, a.z]), p = S.st.project([B[0], 1, B[1]]), g = Math.max(20, S.st.project([B[0] + 1.15, 1, B[1]])[0] - p[0]), d = (p[0] - wx) / g, w = quiet ? 0 : at > 1 ? 1 : amp * Math.exp(-d * d), side = B[0] - G.Sanctum.CX; a.wv = (a.wv || 0) + (w - (a.wv || 0)) * Math.min(1, dt * 9); a.lift = .1 * a.wv; a.z = B[1] + .95 * a.wv; if (!port() && Math.abs(side) > 4.5) a.x = B[0] + Math.sign(side) * 1.2 * a.wv; a.back = 1 + .08 * a.wv; }
      /* 視線跟著手偏一點，前後景錯開，像在看一座立體的模型 */
      if (!quiet && !port()) { ox += ((on && !at ? px / innerWidth - .5 : 0) - ox) * Math.min(1, dt * 3); const v = view(false); S.view.x = v.x + ox * 1.1; S.view.yaw = v.yaw + ox * .1; }
    });
    const go = async () => {
      if (at || A.going) return; at = 1; hold = 0; G.audio.init(); from = x; t1 = now(); T1 = quiet ? 60 : 420 + (1 - x) * 620; n = 20; U.sfx('die_roll'); await die().roll(20, { dur: T1 / 1000 + .1, turns: 1.4 + (1 - x) * 1.4, fx: 0, fy: -52 }); if (!box.isConnected) return;
      at = 2; U.sfx('nat20'); box.classList.add('win'); for (const a of S.who) G.Anim.play(a, 'win'); S.st.addShake(.25); await U.wait(quiet ? 60 : 520); if (!box.isConnected) return;
      at = 3; G.Dice.drop('title'); lit.remove(); press.remove(); A.mood(.6); A.music('title', { fade: 1.2 }); A.amb('sanctum'); U.sfx('glass_crack'); U.burst(dim, { n: 14, y: 50, power: 1.5, t: 1300 }); sub.remove(); setTimeout(() => U.sfx('glass_shatter_big'), 170); await A.go('hub', { first: 1 }, { by: 'shatter', pre: .34, at: [0, .32] });
    };
    /* 滑鼠移到哪骰子就滾到哪；觸控按住可以拖著骰子玩，放開才開始 */
    const mouse = e => !e.pointerType || e.pointerType === 'mouse', drag = e => { px = e.clientX; seen = now(); };
    el.addEventListener('pointermove', e => { if (!at && (hold || mouse(e))) drag(e); }); el.addEventListener('pointerleave', e => { if (mouse(e)) px = null; }); el.addEventListener('pointerdown', e => { if (e.target.closest('.beta')) return; if (mouse(e)) return go(); if (!at && !A.going) { hold = 1; drag(e); } }); el.addEventListener('pointerup', () => { if (hold) go(); }); el.addEventListener('pointercancel', () => { hold = 0; px = null; });
    const keys = U.keys(e => { if (!e.ctrlKey && !e.altKey && !e.metaKey && e.key.length <= 5) { go(); return true; } });
    return { el, scene: S, resize: place, leave() { off(); keys(); G.Dice.drop('title'); }, font() { if (!at) skin(); } };
  };

  /* ---------- 據點 ---------- */
  /* 守窗人的話：優先說還沒說過的劇情，否則隨機閒聊 */
  function keeperLine() { const d = M.d, K = G.KEEPER.find(k => !d.said[k.id] && M.safe(() => k.when(d))); if (K) { d.said[K.id] = 1; M.save(); return K.t.slice(); } const R = Math.random; return [G.KEEPER_IDLE[Math.floor(R() * G.KEEPER_IDLE.length)](d)]; }
  /* 選單的窗：圖樣和玻璃的顏色 */
  const WIN = { go: { art: Lit.abyss, c: '#a8323e' }, on: { icon: 'torch', ic: '#ffb04a', c: '#8a4a1c' }, rose: { icon: 'rose', c: '#6a3a9a' }, day: { icon: 'hourglass', c: '#2a6a9a' }, book: { icon: 'book', c: '#8a5a24' } };
  A.scr.hub = function (o) {
    const S = G.hall(), d = M.d, run = M.loadRun(); S.save = !!run; S.rose('cur'); G.hall.warm(); if (!run && M.peekRun()) setTimeout(() => U.toast('上次的冒險用到目前沒有載入的擴充內容，暫時無法繼續', { icon: 'save' }), 1200);
    const last = (run ? run.party.map(x => x.cls) : d.last && d.last.party.every(c => G.has('class', c)) && d.last.party) || ['fighter', 'rogue', 'wizard'], place = () => S.cast(['p_keeper'].concat(last)); place();
    const shard = h('b.num', String(d.shards)), hints = M.nodes().filter(M.can).length, say = h('div.say'), bub = h('button.bubble', { 'aria-live': 'polite' }, h('b', '守窗人'), say, h('i.nx', '▾'));

    /* 指到哪扇窗，鏡頭就看向哪裡 */
    let cur = null, by = '', was = null; const see = (b, t) => { if (cur === b) return; cur = b; for (const x of menu.children) x.classList.toggle('foc', x === b); S.look(b.vn); S.to(S.eye(b.vn), t); };
    const item = (k, t, go, cls, badge) => {
      /* 觸控沒有「指過去」：點下去先讓鏡頭走到那裡，再進去 */
      const tap = () => { const walk = by && by !== 'mouse' && b !== was && !A.quiet(); by = ''; if (walk) { see(b, .75); setTimeout(() => { if (b.isConnected && !A.going) b.click(); }, 640); return; } U.sfx('click'); go(); };
      const b = h('button.hm.gw' + (cls ? '.' + cls : ''), { style: { '--wc': WIN[k].c }, onclick: tap, onpointerdown: e => { by = e.pointerType; was = cur; }, onpointerenter: e => { if (e.pointerType === 'mouse') { U.sfx('hover', { vol: .4 }); see(b, 1); } }, onfocus: () => see(b, 1) }, Lit.pair(Lit.lancet('hub' + k, Object.assign({ H: 500, cy: 206, z: 4.1, band: 104 }, WIN[k]))), h('div', h('b', t)), badge ? h('em', String(badge)) : null); b.vn = k; return b;
    };
    const anew = async () => { if (!run) return A.go('select', {}); const y = await U.confirm('放棄這趟冒險？', '目前的進度會直接結算' + (M.whole() ? '。' : '，仍可帶回途中累積的碎片。'), '結算並返回', '繼續冒險'); if (y) A.go('end', { run, win: false, quit: 1 }, { by: 'shatter' }); };
    const menu = h('nav.menu', run ? item('on', '繼續冒險', () => G.places.resume(run), 'pri') : null, item('go', run ? '重新出發' : '踏入異界', anew, run ? '' : 'pri'), item('rose', '玫瑰花窗', () => A.go('rose', {}), '', hints), item('day', '每日試煉', () => A.go('select', { daily: 1 }), '', d.daily[M.today()] || !d.runs ? '' : '新'), item('book', [h('span.lw', '守窗人的'), '書櫃'], () => A.go('codex', {}))), pri = U.$('.pri', menu); see(pri);
    /* 第一次進來：從玫瑰窗慢慢降到門前 */
    if (o.first && !A.quiet()) { const v = S.eye(pri.vn); S.to(Object.assign({}, v, { y: v.y + 4.6, z: v.z + 1.5, pitch: v.pitch + .06 })); S.to(v, 3); }
    const el = h('div.hub', h('header.top', h('div.brand', '萬獸聖窗'), d.asc ? h('div.cur.asc', { tip: () => `<div class="tt"><h4>異界刻度 ${d.asc}</h4><p>目前解鎖的最高難度。以最高刻度通關可解鎖下一級。</p></div>` }, U.icon('skull', '#c78aff'), h('b.num', String(d.asc))) : null, M.whole() ? null : h('div.cur', { tip: '<div class="tt"><h4>聖窗碎片</h4><p>每趟冒險帶回來的玻璃碎片，用來修復玫瑰花窗。</p></div>' }, U.icon('shard', '#8fe0ff'), shard), h('button.ib', { 'aria-label': '遊戲說明', onclick: () => { U.sfx('click'); G.help(); } }, U.icon('question')), h('button.ib', { 'aria-label': '設定', onclick: () => { U.sfx('click'); G.settings(); } }, U.icon('settings'))), G.beta(), bub, menu);

    /* 站在聖堂裡的人也會回應：指著誰，誰就往前站；點一下會擺個姿勢，點守窗人就聽他說話 */
    let hot = null, t0 = now(); const who = e => U.modals.length || (e.target.closest && e.target.closest('button,a,input')) ? null : S.at(e.clientX, e.clientY), move = e => { if (e.pointerType !== 'mouse') return; hot = who(e); document.body.style.cursor = hot ? 'pointer' : ''; }, poke = e => { const a = who(e); if (!a) return; if (a.cls === 'p_keeper') return next(); U.sfx('die_pick', { vol: .5 }); G.Anim.play(a, ['win', 'buff', 'attack'][Math.floor(Math.random() * 3)]); };
    addEventListener('pointermove', move); addEventListener('pointerdown', poke); const tick = A.tick(() => { const t = now(), k = Math.min(1, (t - t0) / 110); t0 = t; for (const a of S.folk()) { const c = a.ax || 'z' /* 往鏡頭的方向 */, z = a.b0 == null ? a.b0 = a[c] : a.b0; a.wv = (a.wv || 0) + ((a === hot ? 1 : 0) - (a.wv || 0)) * k; a[c] = z + .5 * a.wv; a.lift = .06 * a.wv; a.boost = .08 * a.wv; } });

    /* 對白逐字顯示，點擊跳過或換下一句 */
    let Q = [], line = '', n = 0, tm = 0; const type = () => { n++; say.textContent = line.slice(0, n); if (n < line.length) tm = setTimeout(type, 34); else bub.classList.toggle('more', Q.length > 0); }, next = () => { clearTimeout(tm); if (n < line.length) { n = line.length; say.textContent = line; bub.classList.toggle('more', Q.length > 0); return; } if (!Q.length) { Q = keeperLine(); if (Q[0] === line && Q.length === 1) Q = keeperLine(); } line = Q.shift(); n = 0; bub.classList.remove('more'); U.sfx('keeper', { vol: .5 }); type(); }; bub.addEventListener('click', next); setTimeout(next, o.first ? 1500 : 500);
    /* 花窗補得越多，聖堂的音樂越豐滿；第一次進來先把標題曲聽完 */
    A.mood(.35 + .6 * d.nodes.length / 36); A.music(o.first ? 'title' : 'sanctum'); A.amb('sanctum'); const off = U.keys(e => { if (e.key === 'Enter' && document.activeElement === document.body) { pri.click(); return true; } });
    return { el, scene: S, resize() { place(); S.to(S.eye(cur.vn)); }, leave() { off(); tick(); clearTimeout(tm); removeEventListener('pointermove', move); removeEventListener('pointerdown', poke); document.body.style.cursor = ''; } };
  };
})(globalThis.G);
