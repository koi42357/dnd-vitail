/* 新手圖鑑：書櫃裡和戰鬥右上角的問號開的是同一頁。詞和解釋在 content/glossary.js，這裡只管每個詞的小動畫。
   一格一個詞，看得到的時候演一次，點一下再演一次（擲骰的會重擲）。
   加新詞：沒有替它寫動畫也沒關係，會用那個詞的圖示。
   說明文字裡的 1d8+4 和常用的詞，滑鼠停上去也讀這裡（U.glossTip） */
(function (G) {
  'use strict';
  const U = G.ui, h = U.h, A = G.app, R = (a, b) => a + Math.floor(Math.random() * (b - a + 1)), sum = L => L.reduce((a, b) => a + b, 0);
  /* ---- 零件：at(秒, 東西, 秒) 是幾秒後出現、幾秒後離開 ---- */
  const at = (d, x, out, cls) => h('span.gk' + (out != null ? '.bye' : '') + (cls ? '.' + cls : ''), { style: { '--d': d, '--e': out } }, x);
  const on = (cls, d, x) => h('span.gx.' + cls, { style: { '--d': d } }, x), over = (...L) => h('span.gov', L), ic = (n, c) => U.icon(n, c, 'gi'), num = (t, c) => h('b.gn', { style: c ? { color: c } : null }, t), eq = d => at(d, num('＝', '#9a90a8'));
  const die = (n, v, o) => { const d = U.poly(n, { c: (o || {}).c || '#9fc4ff', v }); d.roll(v, o); return d; }, small = (id, v) => U.die(id, v), dq = (v, t, big) => h('span.dq' + (big ? '.big' : ''), { 'data-t': t, style: { '--c': G.DTYPES[t][1], '--d': 1 } }, U.icon(G.DTYPES[t][2], G.DTYPES[t][1]), h('b', String(v)));
  const row = (...L) => h('div.gr', L), face = id => U.face(id), foe = id => U.fig(id, 200), pip = x => h('i.pip' + (x ? '.on' : '')), many = (n, f) => Array.from({ length: n }, (_, i) => f(i)), GO = '#8ff0a0', NO = '#ff8a78';
  const guard = (n, i, c) => h('span.gsh', ic(i || 'shield', c || '#9fc4ff'), n == null ? null : h('b', String(n)));
  /* 被打的人：身上掛著要比的防禦；t 秒時打到，ok 是有沒有打中，後面跳出傷害（from 會先出現，再變成 to） */
  const aim = (id, def, t, ok, ty, from, to) => h('span.gaim', on(ok ? 'hurt' : 'hop', t, foe(id)), def ? on(ok ? 'crack' : 'clang', t, guard(...def)) : null, from == null ? null : h('span.gdm', to == null ? at(t + .15, dq(from, ty)) : over(at(t + .15, dq(from, ty), t + .75), at(t + .85, dq(to, ty, to > from)))));
  const test = (v, b, def, c) => [die(20, v, { c }), at(.8, num('+' + b)), eq(.95), at(1.05, num(String(v + b), v + b >= def ? GO : '#b8b0c4'))];
  const shot = (i, c, id, d) => row(on('fly', .3, ic(i, c)), on('clang', .75, ic(...d)), foe(id));
  const line = far => row(on(far ? 'thru' : 'stab', .3, ic(far ? 'arrow' : 'sword', far ? '#ffe08a' : '#ff9a7a')), h('span.gln', ['goblin', 'skeleton', 'imp', 'goblin'].map((id, i) => on(far || i < 2 ? 'lit' : 'dark', .3 + i * .1, foe(id)))));
  const bar = (k, c, marks) => h('span.gbar', { style: { '--c': c } }, h('i', { style: { '--k': k } }), (marks || []).map(m => h('u', { style: { left: m + '%' } })));

  const SHOW = {
    '1d8+4': () => { const v = R(1, 8); return row(die(8, v, { c: '#ff9c92' }), at(.85, num('+4')), eq(1), at(1.15, h('b.gn.gsum', String(v + 4)))); },
    '3d6': () => { const L = many(3, () => R(1, 6)); return row(L.map((v, i) => die(6, v, { c: '#ff9c92', wait: i * 110 })), eq(1.1), at(1.25, h('b.gn.gsum', String(sum(L))))); },
    '命中': () => row(test(R(8, 19), 5, 13), aim('goblin', [13], 1.45, 1, 'slash', 10)),
    '擦傷': () => row(test(R(2, 7), 5, 13), aim('goblin', [13], 1.45, 0, 'slash', 10, 3)),
    '重擊': () => row(die(20, 20, { c: '#ffd35a' }), aim('goblin', [13], 1, 1, 'slash', 10, 20)),
    '失手': () => row(die(20, 1, { c: '#8a8496' }), aim('goblin', [13], 1, 0, 'slash', 10, 3)),
    '半傷': () => row(test(R(2, 7), 5, 14), aim('goblin', [14, 'stat_dex', '#ff9a5a'], 1.45, 0, 'fire', 10, 5)),
    '加值': () => row(at(.1, [ic('stat_wis'), num('+3')]), at(.45, [ic('up', GO), num('+2')]), eq(.8), at(.95, h('b.gn.gsum', '+5'))),
    '熟練': () => h('div.gr.gst3', [2, 3, 4].map((n, i) => at(.15 + i * .3, [h('i', { style: { '--k': i } }), num('+' + n, GO)]))),
    '對抗': () => row(at(.1, ic('flame', '#ff8a3a')), [['shield', '#9fc4ff'], ['stat_con'], ['stat_dex'], ['stat_wis']].map((q, i) => on(i === 2 ? 'lit' : 'dark', .5, ic(...q)))),
    '護甲': () => shot('sword', '#ff9a7a', 'armor', ['shield', '#9fc4ff']), '強韌': () => shot('orb', '#9aa8ff', 'golem', ['stat_con']), '反射': () => shot('flame', '#ff8a3a', 'goblin', ['stat_dex']), '意志': () => shot('horn', '#ffe9a0', 'wraith', ['stat_wis']),
    '弱點': () => row(aim('wraith', null, .35, 1, 'holy', 10, 15)), '抗性': () => row(aim('wraith', null, .35, 0, 'slash', 10, 5)),
    '近戰': () => line(0), '遠程': () => line(1),
    '行動點': () => row(face('fighter'), h('span.gps', pip(1), over(pip(0), on('off', .8, pip(1)))), on('fly', .8, ic('sword', '#ff9a7a'))),
    '換位置': () => row(face('cleric'), on('swr', .6, face('rogue')), on('swl', .6, face('fighter')), at(.6, h('span.gps', pip(1)), 1.3)),
    '瞄準位置': () => row(on('swr', .7, face('rogue')), h('span.gaim', h('span.gring'), on('swl', .7, face('fighter'))), foe('goblin')),
    '護盾': () => row(face('cleric'), over(at(0, guard(6, 'shield', '#8fe0a8'), 1.05), at(1.15, ic('broken', '#5f9a78'))), on('ram', .55, dq(10, 'blunt')), at(1.35, [ic('heart', '#ff6a7a'), num('−4', NO)])),
    '職業資源': () => row(face('fighter'), on('stab', .2, ic('sword', '#ff9a7a')), many(5, i => at(.45 + i * .22, U.icon('fist', '#ff9a5a', 'gs')))),
    '應對': () => row(face('fighter'), on('clang', .6, ic('riposte', '#8fb8ff')), h('span.gaim', on('hurt', 1.05, foe('goblin')), h('span.gdm', at(1.2, dq(8, 'slash'))))),
    '不屈': () => row(many(5, i => i < 2 ? at(.1 + i * .16, U.icon('grit', '#7cc4e8', 'gs')) : at(.1 + i * .16, on('dark', 1.3, U.icon('grit', '#7cc4e8', 'gs')))), at(1.6, h('span.gps', pip(1))), at(1.75, small('plain'))),
    '靈感': () => { const d = U.poly(20, { c: '#ffe08a', v: R(2, 5) }), v = R(12, 19); setTimeout(() => d.isConnected && d.roll(v), 750); return row(on('dark', .6, ic('refresh', '#ffd98a')), d); },
    '冷卻': () => row(on('cool', 1.8, ic('orb', '#9aa8ff')), over(at(.1, num('2'), .8), at(.9, num('1'), 1.6), at(1.8, ic('check', GO)))),
    '敵人的預告': () => row(at(.5, face('rogue')), at(.75, dq(9, 'pierce')), foe('goblin')),
    '首領': () => row(h('span.gbs', on('morph', 1.2, foe('tombking')), h('span.gbar', { style: { '--c': '#ff5a5a' } }, h('i', { style: { '--k': .5 } }), h('u', { style: { left: '50%' } })))),
    '碎光共鳴': () => row(at(0, ic('hourglass', '#ffd35a')), [15, 30, 45].map((n, i) => at(.4 + i * .4, h('b.gn', { style: { color: NO, fontSize: 1.15 + i * .35 + 'rem' } }, '+' + n + '%')))),
    '逆勢': () => row(die(20, 1, { c: '#ff9a5a' }), on('fly', .9, ic('axe', '#ff9a7a')), at(1.25, h('b.gn.gsum', '20'))),
    '翻面': () => { const a = R(1, 9), d = U.poly(20, { v: a }); setTimeout(() => d.isConnected && (d.classList.add('flip'), setTimeout(() => d.show(21 - a), 170)), 700); return row(d, at(1.2, [num(String(a), '#b8b0c4'), num('＋', '#9a90a8'), num(String(21 - a), GO), num('＝21', '#9a90a8')])); },
    '上鎖': () => row(h('span.gov', on('free', 1.1, U.poly(20, { v: 17 })), on('drop', 1.1, ic('lock', '#e8eef4'))), h('span.gps', over(pip(0), on('back', .6, pip(1)))), at(1.2, ic('unlock', GO))),
    '骰袋': () => row(ic('bag', '#c98a4a'), many(5, i => at(.3 + i * .14, small('plain', R(1, 20))))),
    '素骰': () => row(over(at(0, small('plain', 7), .85), at(.9, ic('broken', '#b8c4d8'), 1.4)), on('stab', .45, ic('hammer', '#e6b074')), at(1.3, small('ember', 14)), at(1.45, small('frost', 11))),
    '特殊骰': () => row(['ember', 'frost', 'venom', 'gilded', 'prism', 'rose'].map((k, i) => at(.1 + i * .12, small(k, R(1, 20))))),
    '燈火': () => row(on('gut', 1, ic('lantern', '#ffb04a')), bar(.12, '#ffb04a', [10, 60, 85])),
    '檢定': () => { const v = R(8, 19); return row(test(v, 5, 13), at(1.4, ic('unlock', GO))); },
    '大成功': () => row(die(20, 20, { c: '#ffd35a' }), at(.95, ic('check', GO))), '大失敗': () => row(die(20, 1, { c: '#8a8496' }), at(.95, ic('close', NO))),
    '先發制人': () => row(on('hurt', .6, h('span.gzz', foe('goblin'))), h('span.gdc', many(5, () => small('plain')), at(.9, small('gilded'), null, 'plus'))),
    '伏擊': () => row(on('ram', .3, foe('ghoul')), h('span.gdc', many(5, i => i < 4 ? small('plain') : at(0, small('plain'), .9)))),
    '陷阱': () => row(over(at(0, ic('trap', '#ff8a6a'), 1.1), at(1.2, ic('bag', '#c98a4a'))), at(.4, ic('eye', '#8fd8ff'))),
    '密室': () => row(h('span.gwl', h('i'), h('span.gov', at(.9, ic('chest', '#ffb04a')), on('slide', .7, h('i.x'))), h('i'))),
    '營火': () => row(h('span.gfl', ic('campfire', '#ff9a4a')), ['heart', 'anvil', 'book'].map((n, i) => on(i ? 'dark' : 'lit', .8, ic(n)))),
    '碎光聖印': () => row(many(3, i => on('lit', .2 + i * .3, ic('seal', '#ffe08a'))), at(1.3, ic('gate', '#ffe08a'))),
    '完全探索': () => row(h('span.gmp', many(12, i => at(.1 + i * .09, h('i')))), at(1.4, ic('chest', '#ffb04a'))),
    '傷痕': () => row(face('fighter'), at(.4, ic('broken', '#ff8a7a')), h('span.gbar.cut', { style: { '--c': '#d8344a' } }, h('i', { style: { '--k': .9 } }))),
    '子職業': () => row(['fighter', 'wizard', 'cleric'].map((c, i) => h('span.gup', face(c), at(.25 + i * .35, h('b.gn', String(3 + i * 3)))))),
    '聖物': () => row(at(0, ic('chalice', '#ffb04a')), ['fighter', 'wizard', 'cleric'].map((c, i) => on('lit', .5, face(c)))),
    '裝備': () => row(['cloak', 'ring', 'helm'].map((n, i) => at(.1 + i * .25, U.icon(n, null, 'gs'))), ['fighter', 'wizard', 'cleric'].map((c, i) => on(i ? 'dark' : 'lit', .8, face(c)))),
    '聖窗碎片': () => row(many(4, i => on('fall', .1 + i * .18, U.icon('shard', '#8fe0ff', 'gs'))), at(1, ic('rose', '#ff8ad0')))
  };
  const FOES = ['goblin', 'skeleton', 'ghoul', 'myconid', 'spider', 'imp', 'golem', 'hound', 'wraith', 'moth', 'armor'], FOLK = ['fighter', 'rogue', 'barbarian', 'wizard', 'cleric', 'bard'];
  const scene = (g, w) => { if (SHOW[w.w]) return SHOW[w.w](); if (g.id === 'type') return row(dq(R(8, 24), w.id, 1)); if (g.id === 'st') { const s = G.get('status', w.id); const i = g.words.findIndex(q => q.id === w.id); return row(s.bad ? foe(FOES[i % FOES.length]) : face(FOLK[i % FOLK.length]), at(.2, ic(w.icon, w.c), null, 'big')); } return row(at(0, ic(w.icon || g.icon, w.c || g.c))); };
  const ROLLS = new Set(['1d8+4', '3d6', '命中', '檢定', '擦傷', '半傷', '靈感', '翻面']);

  /* 算式那一格放真的算式列 */
  const LED = { type: 'blunt', vs: 'ac', D: [1, 8, 0], roll: 7, stat: 'wis', mod: 3, base: [], add: [], mul: [], fin: [{ n: '弱點', v: 1.5, c: '#ffb04a' }], post: [], hit: [{ n: '感知', v: 3 }, { n: '熟練', v: 2 }], bon: 5, face: 12, val: 12, total: 17, def: 13, need: 8, crit: 20, res: 'hit', n: 15 };
  const cell = (g, w, eye) => {
    const st = h('div.gst'), led = w.w === '算式', roll = ROLLS.has(w.w), c = w.c || g.c; let t = 0;
    const el = h(led ? 'div.gc.wide' : 'button.gc', { style: { '--c': c }, 'data-w': w.w }, st, h('b', w.w), h('p', w.t)); el.play = () => { t = performance.now(); if (led) U.fitLedger(st, room => U.ledger(LED, { live: 1, max: 60, room }), 7); else U.put(U.clear(st), scene(g, w)); };
    if (!led) { el.addEventListener('click', () => { U.sfx(roll ? 'die_roll' : 'click', { vol: .6 }); el.play(); }); if (!roll) el.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse' && performance.now() - t > 1800) el.play(); }); }
    eye.observe(el); return el;
  };

  /* ---- 操作：詞表沒有的，怎麼選骰子、怎麼走路和快捷鍵 ---- */
  const kb = s => s.split(' ').map(k => `<kbd>${k}</kbd>`).join(''), kg = L => `<div class="kgr">${L.map(([k, t]) => `<span>${/^[^a-zA-Z0-9←空]/.test(k) ? `<u>${k}</u>` : kb(k)}<em>${t}</em></span>`).join('')}</div>`, li = (i, c, t) => `<li>${U.iconHTML(i, c)}${t}</li>`;
  const keys = () => h('div.hlp', { html: `<ul>${li('dice20', '#ffe08a', '選技能，再點敵人出手。骰子會自動配好，想換就點另一顆。')}${li('up', '#ffe9c0', '在迷宮裡點畫面就會往前走，點小地圖會自動走過去。')}</ul><h5>戰鬥</h5>${kg([['Q E', '往左、往右換英雄'], ...(G.Combat.prototype.move ? [['Shift＋Q E', '英雄往左、往右走一格']] : []), ['1 ~ 7', '選技能，再按施放'], ['A D', '換骰子（或滾輪）'], ['滑鼠左鍵', '對敵人出手'], ['滑鼠右鍵', '取消選取'], ['空白', '結束回合'], ['R', '花靈感重擲'], ['F', '解開上鎖的骰子'], ['← →', '切換目標'], ['Enter', '出手'], ['Z ~ M', '選道具，再按使用']])}<h5>探索</h5>${kg([['W A S D', '移動'], ['Q E', '轉向'], ['Shift＋Q E', '換隊伍的前後位置'], ['空白', '互動'], ['M', '地圖'], ['P', '隊伍'], ['B', '行囊'], ['1 ~ 5', '使用道具']])}<h5>事件</h5>${kg([['1 ~ 4', '選一扇窗'], ['Q E', '換人'], ['Enter', '動手'], ['Esc', '離開']])}<h5>共通</h5>${kg([['1 ~ 9', '選卡片或選項'], ['Enter', '確認'], ['Esc', '取消、開啟設定']])}` });

  U.gloss = function (first) {
    const body = h('div.gbd.scroll'), tabs = h('nav.gtb'), q = h('input', { type: 'search', placeholder: '找一個詞', 'aria-label': '找一個詞', spellcheck: 'false' }), L = G.GLOSS, eye = new IntersectionObserver(E => E.forEach(e => { if (e.isIntersecting) { eye.unobserve(e.target); e.target.play(); } }), { root: body, threshold: .35 });
    let cur = first; const put = f => { eye.disconnect(); U.put(U.clear(body), f()); body.scrollTop = 0; }, mark = k => U.$$('button', tabs).forEach(b => b.classList.toggle('on', b.dataset.k === k));
    const show = k => { cur = k; q.value = ''; mark(k); const g = L.find(g => g.id === k); put(() => g ? h('div.ggr', g.words.map(w => cell(g, w, eye))) : keys()); };
    const find = () => { const s = q.value.trim().toLowerCase(); if (!s) return show(cur); mark(''); const hit = L.flatMap(g => g.words.map(w => ({ g, w, k: w.w.toLowerCase().includes(s) ? 0 : w.t.toLowerCase().includes(s) ? 1 : 2 }))).filter(x => x.k < 2).sort((a, b) => a.k - b.k); put(() => hit.length ? h('div.ggr', hit.map(x => cell(x.g, x.w, eye))) : h('p.dim', '沒有這個詞。')); };
    q.addEventListener('input', find); q.addEventListener('keydown', e => { if (e.key === 'Escape' && q.value) { e.stopPropagation(); show(cur); } });
    for (const g of L.concat({ id: 'key', name: '操作', icon: 'gear' })) tabs.append(h('button.tab', { 'data-k': g.id, onclick: () => { U.sfx('page'); show(g.id); } }, U.icon(g.icon, g.c || '#e8c47a'), h('span', g.name)));
    const el = h('div.gls', h('header', tabs, h('label', U.icon('eye', '#e8c47a'), q)), body); show(first && (first === 'key' || L.some(g => g.id === first)) ? first : 'hit'); return el;
  };

  /* ---- 說明文字裡的詞：底下有點線，停上去就看得到意思 ---- */
  const CN = ['零', '一', '兩', '三', '四', '五', '六', '七', '八', '九', '十'], SIDE = { 4: '四', 6: '六', 8: '八', 10: '十', 12: '十二', 20: '二十' };
  U.GWORDS = ['護盾', '行動點', '靈感', '命中', '擦傷', '重擊', '半傷', '弱點', '抗性', '逆勢', '翻面', '護甲', '強韌', '反射', '意志', '冷卻', '燈火', '傷痕', '素骰'];
  /* 照著 1d8+4 真的擲一次 */
  const NOTE = /^(\d+)d(\d+)([+-]\d+)?$/; U.rollRow = function (s) { const m = NOTE.exec(s); if (!m || !SIDE[m[2]]) return null; const n = +m[1], f = +m[2], b = +(m[3] || 0), k = Math.min(n, 4), V = many(k, () => R(1, f)); return row(V.map((v, i) => die(f, v, { c: '#ff9c92', wait: i * 90 })), n > k ? num('×' + n) : [b ? at(.85, num((b > 0 ? '+' : '−') + Math.abs(b))) : null, n > 1 || b ? [eq(1), at(1.1, h('b.gn.gsum', String(sum(V) + b)))] : null]); };
  U.glossTip = function (s) {
    const m = NOTE.exec(s);
    if (m && SIDE[m[2]]) { const n = +m[1], f = +m[2], b = +(m[3] || 0); return h('div.tt.gtp', U.rollRow(s), h('p', `擲${CN[n] || ' ' + n + ' '}顆${SIDE[f]}面骰${n > 1 ? '，把點數加起來' : ''}${b ? `再${b > 0 ? '加' : '減'} ${Math.abs(b)}` : ''}，所以會是 ${n + b} 到 ${n * f + b} 點。`)); }
    for (const g of G.GLOSS) for (const w of g.words) if (w.w === s) return h('div.tt.gtp', scene(g, w), h('h4', { style: { color: w.c || g.c } }, w.w), h('p', w.t)); return null;
  };

  const OLD = { goal: 'hit', battle: 'hit', dmg: 'hit', check: 'delve' };
  G.help = tab => U.modal({ title: '新手圖鑑', icon: 'question', wide: 1, cls: 'glm', body: U.gloss(OLD[tab] || tab || (A.name === 'delve' ? 'delve' : 'hit')), buttons: [{ t: '知道了', cls: 'gold' }] });
})(globalThis.G);
