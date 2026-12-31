/* 選擇英雄：九扇聖像窗，選三扇點亮。也負責異界刻度、異變、自訂種子與每日試煉 */
(function (G) {
  'use strict';
  const U = G.ui, h = U.h, A = G.app, M = G.Meta, Lit = G.lit, Art = G.art;
  const BASE = ['fighter', 'rogue', 'barbarian', 'wizard', 'cleric', 'bard', 'warlock', 'paladin', 'monk']; /* 顯示順序；擴充包新增的職業會自動排在後面 */

  /* ---------- 聖像窗：背後是安靜的玻璃，整個人站在窗裡；指過去或選上了，頭、角、武器就跨到窗框外面。會碰到隔壁的部位收在窗框後面 ---------- */
  /* 前後兩個形狀的點數相同，才能平順地變過去。QX、QY：窗框外左右和上面多留的空間 */
  const W = 300, H = 560, QX = 84, QY = 70, CX = W / 2, form = [0, 1].map(o => Art.lancetPts(W, H, 15).map(([x, y]) => [(o ? CX + (x - CX) * 1.5 : x) + QX, o && y < H - 60 ? y : y + QY])), step = form.map(L => Lit.clip(L, W + QX * 2, H + QY)), memo = {};
  const niche = cls => {
    const c = G.get('class', cls).color, mix = Lit.mix, q = ['#8d929e', '#a3a8b3', '#7d828f', '#b6bac3'].map(v => mix(v, c, .2)), k = [.62, .45, .4, .35].map(t => mix(c, '#14101e', t)), by = H - 62; return Lit.bake('niche' + cls, W, H, 1, g => {
      const clip = g.s('#14111c', Art.lancetPts(W, H, 15), { cut: '0', lead: 0 }); g.on(clip, g => {
        g.s(q[0], [[0, 0, 1], [W, 0, 1], [W, by, 1], [0, by, 1]], { cut: 'a62:5+a-62:5', lead: 0, inner: 2, jit: .05, vol: .25, hexFn: (x, y, R) => R.pick(q) }).m = 2;
        for (let i = 0; i < 9; i++) g.s(i % 2 ? k[3] : k[0], [[W * i / 9, by, 1], [W * (i + 1) / 9, by, 1], [W * (i + 1) / 9, H, 1], [W * i / 9, H, 1]], { cut: 'v1', lead: 2.6, jit: .12 }).m = 4;
        for (let i = 0; i < 12; i++) g.s(i % 2 ? '#c9973f' : k[1], [[W * i / 12, by - 7, 1], [W * (i + 1) / 12, by - 7, 1], [W * (i + 1) / 12, by + 7, 1], [W * i / 12, by + 7, 1]], { cut: '0', lead: 2.4, jit: .1 }).m = 3; });
      const n = g.ops.length; Art.border(g, W, H, 2, 13, ['#c9973f', k[0], k[2], k[0]]); for (const e of g.ops.slice(n)) e.m = 5;
    }, (e, m) => { if (m.m === 2) e.hex = Lit.dull(e.hex, .8, .42); }, (e, m) => { if (m.m === 2) { e.hex = mix(e.hex, c, .3); e.t = Math.min(.95, e.t + .2); } }, { edge: Art.lancetPts(W, H, 1), glow: 0 });
  };
  const SPLIT = { wizard: [QX + 118, QY + 43] }; /* 月環跨出來，連著的長髮留在窗框後面 */
  const body = cls => memo[cls] || (memo[cls] = (() => { const f = Art.figures[cls], r = f.crop, k = Math.min(1.02, (H - 70) / (f.gy - (f.top || 60)) * .93), X = QX + CX - (r[0] + r[2] / 2) * k * .55 - f.w / 2 * k * .45, Y = QY + H - 34 - f.gy * k, [e, x] = Lit.blank(W + QX * 2, H + QY); x.imageSmoothingQuality = 'high'; x.drawImage(Art.still(cls, { scale: k }), X, Y); return Lit.stand(e, form[0], [QX - 20, QX + W + 20], SPLIT[cls]); })());
  const saint = cls => { const put = (c, n) => { const e = U.copy(c); e.className = n; return e; }, [a, b] = niche(cls); return h('div.nch', { 'aria-hidden': 'true' }, put(a, 'na'), put(b, 'nb'), put(body(cls), 'hro')); };

  /* 站在一起的全身像，每個人的腳踩在同一條線上，高矮照原本的比例 */
  const tall = {}, stand = cls => {
    if (!tall[cls]) { const f = Art.figures[cls], k = .5, c = document.createElement('canvas'); c.width = Math.round(f.w * k); c.height = 800 * k; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(Art.still(cls, { scale: k }), 0, (790 - f.gy) * k); tall[cls] = c; }
    const e = U.copy(tall[cls]); e.className = 'fig'; return e;
  };

  A.scr.select = function (o) {
    const S = G.sanctum(), d = M.d, daily = o.daily ? M.daily() : null; S.rose('cur'); S.cast([]); S.to({ x: 4, y: 2.2, z: 12.6, pitch: .02, yaw: 0, fov: 46, sx: 0, sy: 0 });
    const ORDER = BASE.concat(G.all('class').map(c => c.id).filter(c => !BASE.includes(c))), open = ORDER.filter(c => M.unlocked(c));
    /* party 就是站位，第一個站最前面。新加入的人先照生命多寡找位置，血多的站前面，之後玩家可以自己換；came 記得先後，選第四位時最早選的離開 */
    const front = c => G.get('class', c).hp, join = c => { const i = party.findIndex(q => front(q) < front(c)); party.splice(i < 0 ? party.length : i, 0, c); };
    let party = daily ? daily.party.slice() : (d.lastParty || ['fighter', 'rogue', 'wizard']).filter(c => open.includes(c)).slice(0, 3), came = party.slice();
    let look = party[0] || open[0], asc = daily ? 0 : Math.min(d.asc, d.lastAsc == null ? d.asc : d.lastAsc), muts = daily ? daily.muts.slice() : [], seed = '';
    const arc = h('div.arc' + (ORDER.length > 9 ? '.many.scroll' : '')), det = h('div.sdet.scroll'), side = h('div.sside'); const W = new Map();
    for (const c of ORDER) { const D = G.get('class', c), lock = !daily && !open.includes(c), b = h('button.sw' + (lock ? '.lock' : ''), { style: { '--hc': D.color }, 'aria-label': `${D.hero}，${D.beast}${D.name}`, onclick: () => tap(c), onpointermove: e => { if (e.pointerType === 'mouse' && look !== c && (e.movementX !== 0 || e.movementY !== 0)) { U.sfx('hover', { vol: .35 }); look = c; detail(); } } }, saint(c), h('span.sn1', lock ? U.icon('lock', '#cbb') : null, h('b', D.hero)), h('i.num')); W.set(c, b); arc.append(b); }
    const tap = c => { look = c; if (daily) { U.sfx('click'); return draw(); } if (!open.includes(c)) { U.sfx('error'); const n = M.nodes().find(x => x.unlock === c); U.toast(`在玫瑰花窗點亮「${n.name}」就能邀請這位英雄。`, { icon: 'lock' }); return detail(); } const i = party.indexOf(c); if (i >= 0) { party.splice(i, 1); came.splice(came.indexOf(c), 1); U.sfx('back'); } else { if (party.length >= 3) party.splice(party.indexOf(came.shift()), 1); join(c); came.push(c); U.sfx('ok'); } draw(); };
    const detail = () => {
      const D = G.get('class', look), fake = { cls: look, stats: D.stats, skills: D.start.map(id => ({ id, lv: 1 })) }; U.put(U.clear(det), [h('div.sdh', { style: { '--hc': D.color } }, h('h2', D.hero), h('span', `${D.beast}・${D.name}`)), h('div.sdg', h('div', U.statGrid(fake, D.main), h('div.sdb', h('span', U.icon('heart', '#ff6a7a'), `生命 ${D.hp}`), h('span', U.icon('shield', '#8fb8ff'), `護甲 ${D.ac}`), U.pools(D).map(q => h('span', U.icon(q.R.icon, q.R.c), q.R.name)), h('span', U.icon('dice20', '#ffe08a'), D.likes)), h('p.trait', { html: `<b>${D.passive[0]}</b>　${U.rich(D.passive[1])}` })), h('div.slist', D.start.map(id => { const k = G.get('skill', id); return h('div.sk', U.icon(k.icon), h('div', h('b', k.name), h('small', { html: U.rich(U.skillDesc(null, fake, id, 1)) }))); })))]);
    };
    const draw = () => { for (const [c, b] of W) { const i = party.indexOf(c); b.classList.toggle('on', i >= 0); b.classList.toggle('look', c === look); b.lastChild.textContent = i >= 0 ? i + 1 : ''; } detail(); sideDraw(); };
    const sideDraw = () => {
      const slots = h('div.sps', [2, 1, 0].map(i => { const c = party[i], D = c && G.get('class', c); return c ? h('button.spt', { 'data-c': c, 'aria-label': D.hero, style: { '--hc': D.color }, onclick: () => { look = c; if (daily) draw(); else tap(c); } }, stand(c), h('b', D.hero)) : h('div.spt.emp', { 'aria-label': '空位' }); }));
      const line = () => U.lineup(slots.isConnected ? slots : side.querySelector('.sps'), () => U.$$('.spt[data-c]', side).map(e => [e.dataset.c, e]), (a, b) => { U.reseat(party, a, b); sideDraw(); });
      /* 選好的規則排成一小片，點了就回去改。四條以內寫名字，再多就只放圖示，最多兩排 */
      const rules = daily || !muts.length ? null : h('div.muts' + (muts.length > 4 ? '.ico' : ''), muts.map(m => { const n = G.get('node', m); return h('button.mch', { 'aria-label': n.name, onclick: custom, tip: () => `<div class="tt"><h4>${n.name}</h4><p>${n.desc}</p></div>` }, U.icon(n.icon, n.c), h('b', n.name)); })); side.classList.toggle('ruled', !!rules);
      const mu = !daily ? [] : muts.map(m => { const n = G.get('node', m); return h('div.ln', U.icon(n.icon, n.c), h('div', h('b', n.name), h('small', n.desc))); });
      U.put(U.clear(side), [daily ? null : slots, daily ? [h('h5', '今日規則・' + daily.day), h('div.chips.big', mu), U.narrow() ? null : h('p.dim', '所有人今天面對的都是同一個異界。分數由探索、戰鬥與通關決定。')] : [d.asc ? h('div.ascs', h('button.ib', { 'aria-label': '降低刻度', onclick: () => { if (asc > 0) { asc--; U.sfx('click'); sideDraw(); } else U.sfx('error'); } }, U.icon('left')), h('div', { tip: () => `<div class="tt"><h4>異界刻度 ${asc}</h4>${asc ? '<p>' + G.ASC.slice(1, asc + 1).map((t, i) => `${i + 1}. ${t}`).join('<br>') + '</p>' : '<p>標準難度。</p>'}${M.whole() ? '' : '<p class="next">每一級刻度，帶回的碎片 +8%。</p>'}</div>` }, h('small', '異界刻度'), h('b.num', String(asc)), h('small', asc ? G.ASC[asc] : '標準難度')), h('button.ib', { 'aria-label': '提高刻度', onclick: () => { if (asc < d.asc) { asc++; U.sfx('click'); sideDraw(); } else U.sfx('error'); } }, U.icon('right'))) : null, rules, h('div.srow', U.btn('隨機隊伍', () => { party = G.shuffle ? G.shuffle(open.slice()).slice(0, 3) : open.slice().sort(() => Math.random() - .5).slice(0, 3); came = party.slice(); party.sort((a, b) => front(b) - front(a)); look = party[0]; U.sfx('die_roll', { vol: .6 }); draw(); }, { cls: 'ash.sm', icon: 'refresh' }), d.wins ? U.btn('自訂規則', custom, { cls: 'ash.sm', icon: 'gear' }) : null)], U.btn(daily ? '挑戰今日試煉' : '踏入異界', start, { cls: 'ruby.big.go' + (party.length === 3 ? '' : '.off'), icon: 'gate', sfx: 0 })]); if (!daily) line();
    };
    /* 通關後開放：選擇異變、輸入種子 */
    const custom = () => { const inp = h('input.seed', { type: 'text', maxlength: 24, value: seed, placeholder: '留空＝隨機', 'aria-label': '種子' }); const pick = new Set(muts); const L = G.all('node').filter(n => n.mut).map(n => h('button.iline' + (pick.has(n.id) ? '.on' : ''), { onclick: e => { const b = e.currentTarget; if (pick.has(n.id)) pick.delete(n.id); else pick.add(n.id); b.classList.toggle('on', pick.has(n.id)); U.sfx('click'); } }, U.icon(n.icon, n.c), h('div', h('b', n.name), h('small', n.desc)))); U.modal({ title: '自訂規則', icon: 'gear', wide: 1, body: [h('div.ilist.scroll.g2', L), h('label.seedl', '種子碼（同一組種子會得到同一個異界）', inp)], buttons: [{ t: '清除', v: 'x', cls: 'ash' }, { t: '套用', v: 'ok', cls: 'gold' }] }).done.then(v => { if (v === 'x') { muts = []; seed = ''; } else if (v === 'ok') { muts = [...pick]; seed = inp.value.trim(); } sideDraw(); }); };
    const start = async () => { if (party.length < 3) { U.sfx('error'); U.toast('需要三位英雄才能出發'); return; } if (A.going) return; U.sfx('gate_open'); const P = party.slice(); if (!daily) { d.lastParty = party.slice(); d.lastAsc = asc; } const run = M.start({ party: P, asc, muts, daily: daily ? daily.day : null, seed: daily ? daily.seed : seed || undefined, custom: seed ? 1 : 0 }); M.save(); A.save(run); await A.go('route', { run }, { by: 'dip', d: .7 }); };
    const el = h('div.sel', { style: { '--d0': step[0], '--d1': step[1] } }, h('header.top', h('button.ib', { 'aria-label': '返回', onclick: () => { U.sfx('back'); A.go('hub', {}); } }, U.icon('left')), h('div.brand', daily ? '每日試煉' : '選擇三位英雄')), arc, h('div.sbot', h('div.panel.sdp', det), side)); draw(); const off = U.keys(e => { if (U.modals.length) return; if (e.key === 'Escape') { U.sfx('back'); A.go('hub', {}); return true; } if (!daily && e.shiftKey && /^Key[QE]$/.test(e.code)) { const n = party.length - 1, i = n - party.indexOf(look), j = i + (e.code === 'KeyE' ? 1 : -1), b = i <= n && j >= 0 && j <= n && U.$$('.sps>.swp', side)[Math.min(i, j)]; if (b) b.click(); else U.sfx('error'); return true; } const n = +e.key; if (n >= 1 && n <= 9) { tap(ORDER[n - 1]); return true; } if (e.key === 'Enter' && document.activeElement === document.body) { start(); return true; } }); A.music('sanctum'); return { el, scene: S, leave: off };
  };
})(globalThis.G);
