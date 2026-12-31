/* 遊戲說明與首次引導：引導只在第一次出現，並且是一邊操作一邊說明 */
(function (G) {
  'use strict';
  const U = G.ui, h = U.h, A = G.app, M = G.Meta; const I = (n, c) => U.iconHTML(n, c), kb = s => s.split(' ').map(k => `<kbd>${k}</kbd>`).join(''), ko = s => `<span class="kbo">${s}</span>` /* 只有用滑鼠鍵盤的裝置才看得到 */, to = s => `<span class="tco">${s}</span>` /* 只有觸控裝置才看得到 */, kg = L => `<div class="kgr">${L.map(([k, t]) => `<span>${/^[^a-zA-Z0-9←空]/.test(k) ? `<u>${k}</u>` : kb(k)}<em>${t}</em></span>`).join('')}</div>`;
  /* 傷害怎麼算：直接拿戰鬥裡的算式列來講解，再列出每種傷害的數字長什麼樣子 */
  const LOOK = { slash: '刀劍與斧頭', pierce: '匕首、細劍與箭', blunt: '錘子與拳腳', fire: '像火焰閃動', cold: '從霜裡結出來', bolt: '劈啪抖動', poison: '冒泡搖晃', holy: '帶金光上升', shadow: '從暗處收攏', arcane: '翻轉著現身', mind: '暈眩地搖擺' };
  const dmgPage = () => {
    const K = { type: 'blunt', vs: 'ac', D: [1, 8, 0], roll: 7, stat: 'wis', mod: 3, base: [], add: [], mul: [], fin: [{ n: '弱點', v: 1.5, c: '#ffb04a' }], post: [], hit: [{ n: '感知', v: 3 }, { n: '熟練', v: 2 }], bon: 5, face: 12, val: 12, total: 17, def: 13, need: 8, crit: 20, res: 'hit', n: 15 }, box = h('div.dmgs');
    const el = h('div', h('p', { html: `骰盤上方的<b>算式</b>，出手前是預估：` }), box, h('ul', h('li', { html: `${I('dice20', '#ffe08a')}<b>左邊是命中。</b>骰子加上加值，達到防禦就命中，不到就擦傷。` }), h('li', { html: `${I('sword', '#ff9a7a')}<b>右邊是傷害。</b>先加總，再乘重擊、弱點等倍率。` }), h('li', { html: `${I('heart', '#ff8a80')}<b>最後那格就是會打掉的生命</b>，護盾先扣。骷髏代表能打倒。` })),
      h('h5', '傷害種類'), h('div.dtl', Object.entries(G.DTYPES).map(([k, v], i) => h('div', { style: { '--c': v[1] }, onpointerenter: e => e.currentTarget.querySelector('.dq').getAnimations({ subtree: true }).forEach(a => { a.cancel(); a.play(); }) }, h('span.dq', { 'data-t': k, style: { '--d': 1 } }, U.icon(v[2], v[1]), h('b', String(9 + i * 5 % 16))), h('div', h('b', v[0]), h('small', LOOK[k] || ''))))), h('p', { html: `<b>弱點</b>傷害 ×1.5，<b>抗性</b> ×0.5。${ko('滑鼠移到敵人身上')}${to('點一下敵人')}就看得到。` }));
    el.fit = () => U.fitLedger(box, room => U.ledger(K, { live: 1, max: 60, room }), 7); return el;
  };
  const T = {
    goal: ['目標', 'gate', () => `<p>帶三位英雄，走完聖窗異界的三層。</p><ul><li>${I('seal', '#ffe08a')}每層集滿三塊<b>碎光聖印</b>，才能挑戰首領。</li><li>${I('skull', '#ff8a78')}英雄全倒或擊敗第三層首領，冒險就結束。</li><li>${I('shard', '#8fe0ff')}無論輸贏都有<b>聖窗碎片</b>，可解鎖新內容。</li><li>${I('map', '#8ff0a8')}完全探索一層樓，可多拿一份禮物。</li></ul>`],
    battle: ['戰鬥', 'battle', () => `<p><b>命運攤在桌上。</b>每回合先擲好 d20，由你決定誰用哪顆。</p><ul><li>${I('dice20', '#ffe08a')}選技能，再點敵人出手。骰子會自動配好；想換就點另一顆${ko('或按 ' + kb('A D'))}。</li><li>${I('sword', '#ff9a7a')}骰子＋加值 ≥ 防禦就命中，沒中也有擦傷（30% 傷害）；<b>20 必定重擊、1 必定失手</b>。</li><li>${I('star', '#ffd35a')}左下角<b>站上前</b>的是行動中的英雄，金色光球是行動點，每人每回合 2 個。</li><li>${I('shield', '#8fe0a8')}低點數拿來舉盾、治療、強化。<b>護盾</b>是燈籠的光聚成的玻璃，會先替人擋下傷害，擋不住就碎掉。</li><li>${I('eye', '#8fd8ff')}敵人頭上是牠的目標與傷害，先處理最痛的。</li><li>${I('refresh', '#ffd98a')}花 1 點<b>靈感</b>可重擲一顆骰子。</li><li>${I('lock', '#e8eef4')}被蛛網黏住或石化的骰子會<b>上鎖</b>。點它${ko('或按 ' + kb('F'))}，花 1 個行動點解開。</li><li>${I('target', '#ffd35a')}近戰只能打前排。首領不會暈眩。</li><li>${I('boss', '#ff8a78')}首領生命降到標記處會變身，大招留給變身後。</li><li>${I('hourglass', '#ffd35a')}第 8 回合起<b>碎光共鳴</b>：雙方傷害每回合 +15%。</li></ul>`],
    dmg: ['傷害', 'sword', dmgPage],
    delve: ['探索', 'map', () => `<ul><li>${I('up', '#ffe9c0')}${kb('W A S D')} 移動、${kb('Q E')} 轉向。也可以點畫面或小地圖。</li><li>${I('lantern', '#ffb04a')}走進新的一格會消耗<b>燈火</b>。燈亮時英雄更強，暗了會變弱，快熄時怪物也變強。暗處的戰利品比較好。</li><li>${I('battle', '#ff8a78')}從背後或趁怪物睡著時接近可先攻；被牠從背後撞上會遭伏擊。</li><li>${I('trap', '#ff8a6a')}感知高的英雄能發現陷阱，拆除可換補給。</li><li>${I('secret', '#d8a8ff')}石紋不一樣的牆，撞撞看。</li><li>${I('campfire', '#ff9a4a')}每層一處營火，只能做一件事。</li></ul>`],
    check: ['檢定', 'dice', () => `<p><b>屬性檢定</b>：d20＋加值 ≥ 難度就成功。</p><ul><li>${I('up', '#8ff0a0')}主屬性或專長有<b>熟練</b>加值。</li><li>${I('dice20', '#ffe08a')}20 是大成功，1 是大失敗。</li><li>${I('star', '#c8a8ff')}失敗得 1 點靈感；也可花 1 點靈感重擲。</li><li>${I('lock', '#c8d8e8')}有些選項要特定職業或道具才會出現。</li></ul>`],
    grow: ['成長', 'up', () => `<ul><li>${I('up', '#8ff0a0')}升級時，三張卡片選一張。</li><li>${I('star', '#ffb04a')}3、6、9 級時，各選一位英雄走上<b>子職業</b>。</li><li>${I('broken', '#ff8a7a')}倒下會留下<b>傷痕</b>：最大生命 -10%，休息可癒合。</li><li>${I('chalice', '#ffb04a')}聖物對全隊生效；裝備每人最多三件。</li><li>${I('dice20', '#ffe08a')}敲碎素骰，特殊骰就更常抽到。</li></ul>`],
    st: ['狀態', 'curse', () => h('div.stl', G.all('status').filter(s => s.name && s.text).map(s => h('div', U.icon(s.icon, s.c), h('div', h('b', { style: { color: s.c } }, s.name), h('small', s.text(1))))))],
    key: ['快捷鍵', 'gear', () => `<p class="tco">接上鍵盤滑鼠時才需要。</p><h5>戰鬥</h5><p>左手鍵盤，滑鼠停在敵人身上。</p>${kg([['Q E', '往左、往右換英雄'], ...(G.Combat.prototype.move ? [['Shift＋Q E', '英雄往左、往右走一格']] : []), ['1 ~ 7', '選技能，再按施放'], ['A D', '換骰子（或滾輪）'], ['滑鼠左鍵', '對敵人出手'], ['滑鼠右鍵', '取消選取'], ['空白', '結束回合'], ['R', '花靈感重擲'], ['F', '解開上鎖的骰子'], ['← →', '切換目標'], ['Enter', '出手'], ['Z ~ M', '選道具，再按使用']])}<h5>探索</h5>${kg([['W A S D', '移動'], ['Q E', '轉向'], ['Shift＋Q E', '換隊伍的前後位置'], ['空白', '互動'], ['M', '地圖'], ['P', '隊伍'], ['B', '行囊'], ['1 ~ 5', '使用道具']])}<h5>事件</h5>${kg([['1 ~ 4', '選一扇窗'], ['Q E', '換人'], ['Enter', '動手'], ['Esc', '離開']])}<h5>共通</h5>${kg([['1 ~ 9', '選卡片或選項'], ['Enter', '確認'], ['Esc', '取消、開啟設定']])}`]
  };
  G.help = function (tab) { const tabs = h('div.tabs.hlt'), body = h('div.tbody.scroll.hlp'); const show = k => { U.$$('button', tabs).forEach(b => b.classList.toggle('on', b.dataset.k === k)); const v = T[k][2](); U.clear(body); if (typeof v === 'string') body.innerHTML = v; else body.append(v); if (v.fit) v.fit(); body.scrollTop = 0; }; for (const k in T) tabs.append(h('button.tab', { 'data-k': k, onclick: () => { U.sfx('page'); show(k); } }, U.icon(T[k][1], '#e8c47a'), h('span', T[k][0]))); const MD = U.modal({ title: '遊戲說明', icon: 'question', wide: 1, body: [tabs, body], buttons: [{ t: '知道了', cls: 'gold' }] }); show(tab || (A.name === 'battle' ? 'battle' : A.name === 'delve' ? 'delve' : 'goal')); return MD; };

  /* ---------- 引導：在目標周圍打光，旁邊放說明。
     一般步驟會攔住操作（Enter＝下一步、Esc＝略過）；有 done() 的步驟讓玩家真的動手做，成立時自動前進；back() 成立時退回上一步。
     開著視窗、事件或 busy() 成立時先收起；換了場景就中斷，並以 cut(第幾步) 通知；看完或略過時呼叫 end(是不是略過)。
     keep：說明框不可以蓋住的東西 ---------- */
  const C = G.coach = { on: null, sees: () => false, block: () => !!(C.on && !C.on.classList.contains('pass')) };
  C.run = function (steps, o) {
    o = o || {}; const at = A.name; let i = -1, cur = null, born = 0; const hole = h('div.hole'), txt = h('div.ctx'), box = h('div.cbox', txt), root = h('div.coach', hole, box); document.body.append(root); C.on = root; const stop = () => { off(); offK(); root.remove(); C.on = null; }, fin = skip => { stop(); if (o.end) o.end(skip); }, quit = () => { U.sfx('back'); fin(true); };
    const nudge = () => { const b = txt.querySelector('.btn'); if (!b) return; b.classList.remove('nud'); void b.offsetWidth; b.classList.add('nud'); U.sfx('hover', { vol: .5 }); };
    root.addEventListener('pointerdown', e => { if (!box.contains(e.target)) nudge(); }); C.sees = e => { const t = cur && cur.done && cur.el(); return !!(t && t.contains && t.contains(e)); };
    const place = () => { if (!cur) return; const e = cur.el(); let r = e && (e.getBoundingClientRect ? e.getBoundingClientRect() : e); if (!r || !r.width) r = { left: innerWidth / 2 - 1, top: innerHeight * .3, width: 2, height: 2 }; const p = cur.pad == null ? 8 : cur.pad; Object.assign(hole.style, { left: r.left - p + 'px', top: r.top - p + 'px', width: r.width + p * 2 + 'px', height: r.height + p * 2 + 'px' }); const b = box.getBoundingClientRect(), cx = r.left + r.width / 2, up = r.top - b.height - 24, dn = r.top + r.height + 24, below = cur.side === 'down' || (up < 8 && cur.side !== 'up'); let at = [cx - b.width / 2, below ? dn : up]; const fit = ([x, y]) => [G.clamp(x, 10, Math.max(10, innerWidth - b.width - 10)), G.clamp(y, 8, Math.max(8, innerHeight - b.height - 8))]; at = fit(at);
      /* 上下左右各試一次，選蓋到最少的 */
      if (o.keep) { const K = [r].concat(o.keep().filter(Boolean).map(e => e.getBoundingClientRect())), over = ([x, y]) => K.reduce((a, q) => a + Math.max(0, Math.min(x + b.width, q.left + q.width) - Math.max(x, q.left)) * Math.max(0, Math.min(y + b.height, q.top + q.height) - Math.max(y, q.top)), 0), my = r.top + r.height / 2 - b.height / 2; let m = over(at); for (const c of [[cx - b.width / 2, up], [cx - b.width / 2, dn], [r.left - b.width - 24, my], [r.left + r.width + 24, my]].map(fit)) { const a = over(c); if (a < m - 40) { m = a; at = c; } } }
      box.style.left = at[0] + 'px'; box.style.top = at[1] + 'px'; };
    const next = () => { i++; cur = steps[i]; if (!cur) return fin(false); born = performance.now(); if (cur.skip && cur.skip()) return next(); if (cur.pre) cur.pre(); U.sfx('keeper', { vol: .5 }); U.put(U.clear(txt), [h('b', cur.t), h('p', { html: U.rich(cur.d) }), h('div.cft', h('small', steps.length > 1 ? `${i + 1}／${steps.length}` : ''), h('button.leave', { onclick: quit }, '略過教學'), cur.done ? h('em', cur.act || '試試看') : U.btn(steps.length < 2 ? '知道了' : i === steps.length - 1 ? '開始' : '下一步', () => next(), { cls: 'gold.sm' }))]); box.style.animation = 'none'; void box.offsetWidth; box.style.animation = ''; root.classList.toggle('pass', !!cur.done); place(); }; 
    const off = A.tick(() => { if (A.name !== at) { const n = i; stop(); return o.cut && o.cut(n); } const hid = U.modals.length > 0 || !!document.querySelector('.evp:not(.out)') || !!(o.busy && o.busy()); root.style.display = hid ? 'none' : ''; C.on = hid ? null : root; if (hid) return; place(); if (cur && cur.done && cur.done()) next(); else if (cur && cur.back && cur.back()) { i -= 2; next(); } });
    const offK = U.keys(e => { if (!C.on || !cur || cur.done || U.modals.length || e.ctrlKey || e.metaKey || e.altKey || e.key === 'Tab' || /^F\d/.test(e.key)) return; if (e.key === 'Enter' || e.key === ' ') { if (!e.repeat && (steps.length > 1 || performance.now() - born > 450 /* 連按空白跳過動畫的人，別把剛跳出來的也按掉 */)) { U.sfx('click'); next(); } } else if (e.key === 'Escape') quit(); else if (!e.repeat && e.key.length < 10 && e.key !== 'Shift') nudge(); return true; });
    next(); return { stop, next };
  };
  /* 第一場戰鬥只教兩件事：選技能、出手。其他的記在 tips.later，等第一次用得到才出現（舊玩家沒有這個欄位，就不會再被教一次） */
  C.battle = function (bt) {
    const { q, both, keep, busy } = seen(bt); let acts = ''; const now = () => bt.C.round + ':' + bt.C.heroes.map(x => x.acts).join(); bt.sel.h = bt.C.up()[0].uid; bt.refresh();
    C.run([{ el: () => both('.slots', '.sks'), side: 'up', t: '選一個技能', d: '點紅色的攻擊技能，骰子會自動配好。', act: touch() ? '點一個技能' : '點技能或按數字鍵', done: () => bt.sel.s != null || !!acts && acts !== now(), pre: () => { acts = now(); } },
      { el: () => { const t = [...bt.u.values()].find(x => x.body.classList.contains('tgt')); return t ? t.body : both('.slots', '.sks'); }, t: '點敵人出手', d: '花掉這顆骰子和 1 個行動點。', act: touch() ? '點亮起的敵人' : '點敵人或再按數字鍵', skip: () => acts !== now(), done: () => acts !== now(), back: () => bt.sel.s == null /* 又按掉了技能 */ }],
    { busy /* 出手的動畫要讓玩家好好看完 */, keep, end: skip => { M.d.tips.battle = 1; if (!skip) M.d.tips.later = Object.keys(LATER); M.save(); if (!skip) C.later(bt, 1); } });
  };
  const touch = () => matchMedia('(hover:none)').matches, seen = bt => {
    const q = n => bt.el.querySelector(n);
    return { q, busy: () => bt.busy, keep: () => ['.slots', '.sks', '.hint .led'].map(q), /* 兩樣東西一起打亮，說明框才不會蓋住其中一樣 */ both: (...L) => { const E = L.map(q), R = E.map(e => e.getBoundingClientRect()), left = Math.min(...R.map(r => r.left)), top = Math.min(...R.map(r => r.top)); return { left, top, width: Math.max(...R.map(r => r.right)) - left, height: Math.max(...R.map(r => r.bottom)) - top, contains: e => E.some(x => x.contains(e)) }; } };
  };
  /* when：現在用得到嗎；el：要照亮的東西。stuck：不知道就會卡住，第一回合也會出現；其他的一回合最多一則 */
  const LATER = {
    hero: { stuck: 1, when: bt => { const x = bt.C.get(bt.sel.h); return x && !x.acts && bt.left(); }, el: bt => bt.el.querySelector('.ht.on'), t: '輪到誰', d: () => `金色光球是行動點，每人每回合 2 個。${touch() ? '點旁邊的英雄' : '點旁邊的英雄，或按 Q、E '}換人。` },
    end: { stuck: 1, when: bt => !bt.left(), el: bt => bt.bEnd, t: '結束回合', d: '行動完就換敵人動。' },
    led: { when: bt => bt.sel.s != null && bt.el.querySelector('.hint .led'), el: bt => bt.el.querySelector('.hint .led'), t: '這一擊怎麼算', d: () => (touch() ? '點一下' : '滑過去') + '就看得到整條算式。' },
    foe: { when: () => 1, el: bt => { const x = [...bt.u.values()].find(x => !x.hero && !x.off && x.top.firstChild); return x && x.top; }, t: '敵人也攤牌了', d: '頭上是牠要做的事。先處理最痛的。' },
    dice: { when: bt => bt.C.dice.some(d => !d.used && !d.stolenBy && !d.st.veil && (d.face === 20 || d.face === 1)), el: bt => bt.el.querySelector('.slots'), t: '命運攤在桌上', d: '20 必定重擊，1 必定失手。' }
  };
  C.later = function (bt, first) {
    const { keep, busy } = seen(bt); let on = 0, last = 0;
    bt.offs.push(A.tick(() => {
      const L = M.d.tips.later, C1 = bt.C; if (!L || on || bt.dead || bt.fin || bt.busy || C1.phase !== 'player' || U.modals.length || performance.now() - bt.turnT < 600) return;
      const k = L.find(k => LATER[k] && (LATER[k].stuck || (C1.round !== last && !(first && C1.round < 2))) && LATER[k].when(bt) && LATER[k].el(bt)); if (!k) return; const s = LATER[k]; on = 1; if (!s.stuck) last = C1.round;
      C.run([{ el: () => s.el(bt), t: s.t, d: typeof s.d === 'function' ? s.d() : s.d }], { busy, keep, end: skip => { on = 0; if (skip) delete M.d.tips.later; else M.d.tips.later = L.filter(x => x !== k); M.save(); } });
    }));
  };
  C.delve = function (V) {
    const half = M.d.tips.delve === .5, run = V.run, s0 = run.steps, q = n => V.el.querySelector(n), pad = q('.pad'), touch = !!pad && getComputedStyle(pad).display !== 'none'; M.d.tips.delve = 1; M.save(); /* .5＝已經學會走路，被戰鬥打斷 */
    C.run([{ el: () => touch ? pad : q('.mm'), side: touch ? 'up' : 'down', t: touch ? '踏出第一步' : '走過的地方會亮起來', d: touch ? '用方向鍵移動，滑動畫面轉向。' + (U.narrow() ? '點小地圖打開地圖，選一格就會走過去。' : '點小地圖可自動行走。') : 'W A S D 移動、Q E 轉向，或點畫面。點小地圖會自動走過去。', act: '走一步看看', skip: () => half, done: () => run.steps > s0 && !V.lock }, { el: () => q('.lgt'), side: 'down', t: '看好你的燈火', d: '走進新的一格會消耗燈火。燈亮時英雄更強，暗了會變弱，快熄時怪物也變強。暗處的戰利品比較好。' }, { el: () => q('.seals'), side: 'down', t: '三塊碎光聖印', d: '菁英、機關與守衛各守一塊。集滿就能推開首領之門。' }], { cut: n => { M.d.tips.delve = n > 0 ? .5 : 0; M.save(); } });
  };
})(globalThis.G);
