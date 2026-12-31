/* 首次引導：只在第一次出現，並且是一邊操作一邊說明。查詞的地方在 ui/gloss.js */
(function (G) {
  'use strict';
  const U = G.ui, h = U.h, A = G.app, M = G.Meta;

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
    hero: { stuck: 1, when: bt => { const x = bt.C.get(bt.sel.h); return x && !x.acts && bt.left(); }, el: bt => bt.el.querySelector('.ht.on,.pk'), t: '輪到誰', d: () => `金色光球是行動點，每人每回合 2 個。${touch() ? '點旁邊的英雄' : '點旁邊的英雄，或按 Q、E '}換人。` },
    end: { stuck: 1, when: bt => !bt.left(), el: bt => bt.bEnd, t: '結束回合', d: '行動完就換敵人動。' },
    led: { when: bt => bt.sel.s != null && bt.el.querySelector('.hint .led'), el: bt => bt.el.querySelector('.hint .led'), t: '這一擊怎麼算', d: () => (touch() ? '點一下' : '滑過去') + '就看得到整條算式。' },
    foe: { when: () => 1, el: bt => { const x = [...bt.u.values()].find(x => !x.hero && !x.off && x.top.firstChild); return x && x.top; }, t: '敵人也攤牌了', d: '頭上是牠要做的事。先處理最痛的。' },
    seat: { when: bt => { const C = bt.C, x = C.get(bt.sel.h), T = C.up().length > 2 && x && bt.steps(x.uid).length ? C.live().map(f => f.intent && C.intentInfo(f)).filter(I => I && I.near && !I.chase && I.tg.length) : []; return T.length; }, el: bt => bt.el.querySelector('.swp.show') || bt.el.querySelector('.ht.on,.pk'), t: '站位可以換', d: '把英雄拖到隊友那裡就能對調，花 1 個行動點。近戰的敵人打不到站最後面的人。' },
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
