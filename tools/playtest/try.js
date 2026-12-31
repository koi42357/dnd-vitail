/* 試玩用的規則開關。只有試玩版、tools/ui.html 和模擬會載入，正式遊戲沒有這個檔案；沒打開時全部走原本的規則。
   lamp：靈感併進燈火。重擲改燒燈火，原本給靈感的地方改給燈火。數字是重擲一次燒幾點，1 點靈感也換成這麼多燈火；寫 1 就用預設的 TRY.COST
   once：和 lamp 一起用，每場戰鬥最多花燈火重擲一次（不用花的不算，事件檢定的也不算）
   pool：0 各用各的；1 行動點全隊共用一條，不限一個人用幾點；3 共用，但每人一回合最多 3 點
   TRY.set({ lamp: 1, pool: 3 }) 之後新開的冒險都照這樣，寫在 run.try 裡，存檔再打開也還在。網址可以寫 ?try=lamp,once,pool3；要試別的數字寫 lamp3、lamp5
   採用哪一種之後，再把那一種好好寫進 src/，這個檔案就刪掉 */
(function () {
  'use strict';
  const TRY = window.TRY = { on: { lamp: 0, pool: 0 }, COST: 4, k: 4, cur: null };
  TRY.parse = s => { const L = String(s || '').split(','), p = L.find(x => /^pool/.test(x)), l = L.find(x => /^lamp/.test(x)); return { lamp: l ? +l.slice(4) || 1 : 0, pool: p ? +p.slice(4) || 1 : 0, once: L.includes('once') ? 1 : 0 }; };
  TRY.set = o => { o = typeof o === 'string' ? TRY.parse(o) : o || {}; TRY.on = { lamp: +o.lamp || 0, pool: +o.pool || 0, once: o.lamp && o.once ? 1 : 0 }; if (window.G && G.Combat) { TRY.install(); TRY.words(TRY.on.lamp); } return TRY.on; };
  TRY.install = function () {
    if (TRY.done || !window.G || !G.Combat) return; TRY.done = 1; const P = G.Combat.prototype, R = G.Run, K = () => TRY.k, lamp = r => !!(r && r.try && r.try.lamp), pool = r => r && r.try && r.try.pool || 0;
    const wrap = (o, k, f) => { const was = o[k]; o[k] = function (...a) { return f.call(this, (...b) => was.apply(this, b.length ? b : a), ...a); }; };

    /* ---------- 冒險 ---------- */
    /* run.insp 變成「還重擲得起幾次」，畫面原本拿它判斷能不能重擲的地方都不用改 */
    TRY.bind = function (run) {
      if (!run) return run; TRY.words(run.try && run.try.lamp); if (!lamp(run)) return run; const now = () => run.light - (TRY.cur && TRY.cur.run === run && TRY.cur.phase !== 'over' ? TRY.cur.lightLoss || 0 : 0);
      const def = (k, get, set) => Object.defineProperty(run, k, { get, set, enumerable: true, configurable: true }); def('insp', () => Math.floor(now() / K()), v => { R.light(run, (v - Math.floor(now() / K())) * K()); }); def('inspMax', () => Math.floor((run.lightMax || 100) / K()), v => { const d = v - Math.floor((run.lightMax || 100) / K()); run.lightMax = Math.max(20, (run.lightMax || 100) + d * K()); run.light = Math.min(run.light, run.lightMax); }); return run;
    };
    wrap(G, 'newRun', (go, o) => {
      const run = go(), t = o && o.try || TRY.on; if (!t.lamp && !t.pool) { TRY.words(0); return run; } run.try = { lamp: +t.lamp || 0, pool: t.pool || 0 }; if (t.lamp && t.once) run.try.once = 1; if (t.lamp) TRY.words(t.lamp);
      /* 一開始多給的靈感（花窗、變局）換成更大的燈；刻度少掉的 1 點換成少一點燈火 */
      if (t.lamp) { const up = Math.max(0, run.insp - 3, run.inspMax - 5) * K(), less = Math.min(0, run.insp - 3) * K(); if (up) { run.lightMax = (run.lightMax || 100) + up; run.light += up; } run.light = Math.max(0, run.light + less); } return TRY.bind(run);
    });
    if (G.Meta) wrap(G.Meta, 'loadRun', go => { const r = go(); return r ? TRY.bind(r) : r; });
    wrap(R, 'insp', (go, run, n) => lamp(run) ? R.light(run, n * K()) : go()); wrap(R, 'startBattle', function (go, run) { const C = go(); TRY.cur = C; return C; });
    wrap(G.Ev.prototype, 'insp', function (go, n) { return lamp(this.run) ? this.light(n * K()) : go(); });
    if (G.Camp) wrap(G.Camp, 'ops', (go, run) => { const L = go(); if (lamp(run)) for (const o of L) { o.t = say(o.t); o.d = say(o.d); } return L; });

    /* ---------- 靈感併進燈火 ---------- */
    P.lit = function () { return this.run.light - (this.lightLoss || 0); };
    /* 當場燒掉（n 是負數就是變亮）。跨過 85、60、10 時馬上算數；怪物吹燈不會低於 11，自己重擲可以燒到底 */
    P.burnLight = function (n) { const o = this.run.light; this.run.light = G.clamp(o - n, 0, this.run.lightMax || 100); if (!(this.run.dim <= this.run.light)) this.run.dim = this.run.light; const was = this.dark; this.dark = R.darkAt(this.lit()); this.ev('light', { n: this.run.light - o, left: this.lit(), dark: this.dark, was }); if (this.dark !== was) this.ev('intents', {}); };
    /* 這一場的那一次用掉了：當成怎樣都不夠，按鈕和選骰子就會自己變暗 */ wrap(P, 'rerollCost', function (go) { const n = go(); return n && lamp(this.run) && this.run.try.once && this.reN ? 99 : n; });
    wrap(P, 'reroll', function (go, d, free) { if (free || !lamp(this.run)) return go(); if (!d || !this.usable(d) || d.st.frozen || this.lit() < this.rerollCost(d, true) * K()) return false; const n = this.rerollCost(d) * K(); if (n) { this.reN = (this.reN || 0) + 1; this.burnLight(n); if (!this.sim) TRY.log.re++; } return go(d, true); });
    const inc = G.get('item', 'incense'); wrap(inc, 'battle', function (go, C) { if (!lamp(C.run)) return go(); C.burnLight(-2 * K()); }); wrap(inc, 'field', (go, run) => { const s = go(); return lamp(run) ? s.replace('靈感', '燈火') : s; });

    /* ---------- 行動點共用 ---------- */
    /* 每個人的 acts 讀起來是「他現在還能用幾點」，扣和加都算在同一條上。C.pool 整條剩幾點，h.lim 這個人這回合還能用幾點 */
    const left = (C, h) => h.down ? 0 : Math.min(C.pool, h.lim), link = C => { for (const h of C.heroes) { h.own = h.own || 0; Object.defineProperty(h, 'acts', { enumerable: true, configurable: true, get: () => C.fill ? h.own : C.share ? C.pool / Math.max(1, C.up().length) : left(C, h), set: v => { if (C.hush) return; if (C.fill) { h.own = v; return; } const d = v - left(C, h); C.pool += d; h.lim += d; } }); } };
    const quiet = (C, f) => { if (C.pool == null) return f(); C.hush = 1; try { return f(); } finally { C.hush = 0; } };
    wrap(P, 'nextRound', function (go) { const m = pool(this.run); if (!m) return go(); if (this.pool == null) { this.pool = 0; for (const h of this.heroes) h.lim = 0; link(this); } this.fill = 1; for (const h of this.heroes) h.own = 0; go(); this.fill = 0; this.pool = this.poolMax = G.sum(this.up().map(h => h.own)); for (const h of this.heroes) h.lim = m === 1 ? 99 : Math.max(m, h.own); });
    wrap(P, 'clone', function (go) { const c = go(); if (c.pool != null) link(c); return c; }); wrap(P, 'revive', function (go) { return quiet(this, go); });
    wrap(G.get('item', 'phoenix'), 'battle', function (go, C) { if (C.pool == null) return go(); quiet(C, go); C.pool += 2; });
    wrap(G.Bot, 'value', function (go, C) { let v; if (C.pool == null) v = go(); else { C.share = 1; try { v = go(); } finally { C.share = 0; } } if (lamp(C.run)) v += (C.lit() / K() - C.run.insp) * 2.2; return v; });

    /* ---------- 讓機器人也會重擲（模擬用，TRY.bot = 1 才開） ---------- */
    TRY.log = { re: 0 };
    /* 照人的習慣：會用到的骰子裡最小的那顆在 6 點以下才重擲。平常的戰鬥留 2 點靈感；燈火版平常不燒到掉一段，菁英和首領才捨得，但不燒進最暗那段 */
    TRY.again = C => {
      const L = C.dice.filter(d => C.usable(d) && !d.st.frozen && !d.st.veil).sort((a, b) => b.face + b.plus - a.face - a.plus), n = Math.min(L.length, C.pool != null ? C.pool : G.sum(C.up().map(h => h.acts))), d = L[n - 1], big = C.foes.some(f => f.boss || f.elite); if (!d || d.face + d.plus > 6) return false; const c = C.rerollCost(d, true);
      if (c) { if (lamp(C.run)) { const a = C.lit(), b = a - c * K(); if (b <= 10 || !big && R.darkAt(b) > R.darkAt(a)) return false; } else if (C.run.insp - c < (big ? 0 : 2)) return false; } if (!C.reroll(d)) return false; if (c && !lamp(C.run)) TRY.log.re++; return true;
    };
    wrap(G.Bot, 'turn', function (go, C, o) { if (!TRY.bot) return go(); let n = 0; while (C.phase === 'player' && n++ < 40) { if (TRY.again(C)) continue; const x = G.Bot.best(C, o); if (!x || !G.Bot.do(C, x)) break; } if (C.phase === 'player') C.endTurn(); });

    /* ---------- 文字 ---------- */
    const say = s => { if (typeof s !== 'string' || !s.includes('靈感')) return s; const k = K(); return s.replace('靈感上限 +2，立刻獲得 2 點', `燈火上限 +${2 * k}，立刻獲得 ${2 * k} 點`).replace('靈感上限 8 並全滿；每場戰鬥後靈感 +1', `燈火上限 +${5 * k}；每場戰鬥後燈火 +${k}`).replace('靈感上限 +1，起始靈感 +1', `燈火上限 +${k}`).replace(/起始靈感 \+1/g, `燈火上限 +${k}`).replace(/靈感(上限)? ?([+-])(\d+)/g, (m, a, b, n) => `燈火${a || ''} ${b}${n * k}`).replace(/(\d+) 點靈感/g, (m, n) => n * k + ' 點燈火').replace(/靈感/g, '燈火').replace(/燈火 \+(\d+)，燈火 \+(\d+)/, (m, a, b) => `燈火 +${+a + +b}`); };
    TRY.say = say; let kept = null; const walk = (o, d, seen) => { if (!o || typeof o !== 'object' || d > 5 || seen.has(o)) return; seen.add(o); for (const k of Object.keys(o)) { const v = o[k]; if (typeof v === 'string') { if (v.includes('靈感') && ['t', 'd', 'desc', 'text'].includes(k)) { kept.push([o, k, v]); o[k] = say(v); } } else if (typeof v === 'object') walk(v, d + 1, seen); } };
    TRY.words = function (on) { const k = on > 1 ? on : TRY.COST; if (!!on === !!kept && (!on || k === TRY.k)) return; if (on && kept) TRY.words(0); if (on) TRY.k = k; if (kept) { for (const [o, k, v] of kept) o[k] = v; kept = null; } else { kept = []; const s = new Set(); for (const k of ['relic', 'item', 'node', 'talent', 'subclass', 'die', 'event']) for (const d of G.all(k)) walk(d, 0, s); } if (document.documentElement) document.documentElement.classList.toggle('trylamp', !!kept); };
    if (TRY.on.lamp) TRY.words(TRY.on.lamp); if (G.BattleUI) TRY.ui(wrap, lamp);
  };

  /* ---------- 畫面 ---------- */
  TRY.ui = function (wrap, lamp) {
    const B = G.BattleUI.prototype, U = G.ui, h = U.h, R = G.Run, css = document.createElement('style'); document.head.append(css);
    css.textContent = `
.hasp .ht .oap{display:none}.orbs{position:absolute;left:calc(10.8*var(--q));bottom:calc(.4*var(--q));translate:-50% 0;display:flex;z-index:5;--o:min(2.3*var(--q),((11*var(--q))/var(--m,6)))}.orbs .pip{width:var(--o);height:var(--o)}.orbs .far{filter:brightness(.55) saturate(.6)}
.trylamp .dcur>span:nth-child(2){display:none}
.insp .lc4{display:flex;align-items:center;gap:.12em;font:900 calc(1.25*var(--q))/1 var(--num);color:#ffd98a;text-shadow:0 0 .3em #000,0 0 .15em #000}.lc4 .ic{width:1.1em;height:1.1em}.lc4.drop{color:#ff8a6a}.again .lc4{display:inline-flex;align-items:center;gap:.15em}
.lgt .try{position:absolute;top:0;bottom:0;background:#fff3c0;animation:tryb .9s ease-in-out infinite}.lgt .try.drop{background:#ff6a4a}@keyframes tryb{50%{opacity:.25}}`;
    /* 下一次重擲要燒多少、會不會掉到下一段 */
    const next = S => { const C = S.C, s = S.sel, id = s.d || S.cd, L = S.tray.map(i => S.die(i)).filter(d => d && C.usable(d) && !d.st.frozen), d = L.find(x => x.id === id) || L.slice().sort((a, b) => C.rerollCost(b, true) - C.rerollCost(a, true))[0], c = d ? C.rerollCost(d, true) : 1, n = (c > 9 ? 1 : c) * TRY.k, a = C.lit(), b = Math.max(0, a - n); return { n, a, b, z: R.darkAt(b), drop: R.darkAt(b) !== R.darkAt(a) }; };
    const tag = (n, drop) => h('b.lc4' + (drop ? '.drop' : ''), U.icon('lantern', drop ? '#ff8a6a' : '#ffc46a'), String(n));
    wrap(B, 'ctl', function (go) {
      const r = go(), C = this.C; if (lamp(this.run) && C) { const q = next(this); U.put(U.clear(this.eInsp), tag(q.n, q.drop)); const bar = this.eLit && this.eLit.querySelector('.lb'); if (bar) { let e = bar.querySelector('.try'); if (this.sel.rr && q.n && q.a >= q.n) { if (!e) bar.append(e = h('i.try')); e.className = 'try' + (q.drop ? ' drop' : ''); e.style.left = q.b / this.litM * 100 + '%'; e.style.width = (q.a - q.b) / this.litM * 100 + '%'; } else if (e) e.remove(); } }
      if (C && C.pool != null) orbs(this); return r;
    });
    wrap(B, 'info', function (go) { if (!lamp(this.run) || !this.sel.rr || this.busy) return go(); const q = next(this); return U.plainLed(q.n ? `重擲一顆骰子，燈火 ${q.a} → ${q.b}` + (q.drop ? `，變成「${R.DARK[q.z].name}」：${q.z === 1 ? '英雄的傷害加成沒了。' : R.DARK[q.z].desc}` : '。') : '這顆骰子重擲不用燒燈火。'); });
    wrap(B, 'no', function (go, s, el) { const t = typeof s === 'string' && lamp(this.run) ? s : ''; if (this.run.try && this.run.try.once && this.C.reN && (t.includes('靈感') || t === '沒有能重擲的骰子')) return go('這場已經重擲過了', el); return t.includes('靈感') ? go('燈火不夠重擲了', el) : go(); });
    wrap(U, 'showTip', (go, el, c) => document.documentElement.classList.contains('trylamp') ? go(el, typeof c === 'function' ? (...a) => TRY.say(c(...a)) : TRY.say(c)) : go());
    wrap(B, 'dom', function (go) { const r = go(); if (this.run.try && this.run.try.pool) { this.el.classList.add('hasp'); this.eTabs.append(this.eOrb = h('div.orbs')); } return r; });
    /* 全隊共用的行動點：只有這一排。亮的是現在選的這個人還能用的，暗的是要留給別人的 */
    const orbs = (S, hr, use) => { const C = S.C, e = S.eOrb; if (!e) return; hr = hr || C.get(S.sel.h); const n = C.pool, m = Math.max(C.poolMax || 0, n), can = hr ? hr.acts : n; e.style.setProperty('--m', m); if (e.children.length !== m) U.put(U.clear(e), Array.from({ length: m }, () => h('i'))); use = use || 0; [...e.children].forEach((x, i) => { x.className = 'pip' + (i < n ? ' on' : '') + (i < n && i < n - can ? ' far' : '') + (use && i < n && i >= n - use ? ' use' : '') + (i >= n && i < use ? ' lack' : ''); }); };
    wrap(B, 'mine', function (go, hr, look) { const r = go(); if (this.C.pool != null && hr.uid === this.sel.h) { const i = look != null ? look : this.sel.s, sk = i != null ? hr.skills[i] : null; orbs(this, hr, this.swU ? this.swU.u === hr.uid ? this.swU.n : 0 : (sk && !sk.def.react ? this.C.cost(hr, sk).acts : 0) + (this.ul && this.ul.uid === hr.uid ? 1 : 0)); } return r; });
    wrap(B, 'left', function (go) { const C = this.C; return C.pool == null ? go() : Math.min(C.pool, G.sum(C.up().filter(x => C.ready(x)).map(x => x.acts)), C.dice.filter(d => C.usable(d)).length); });
    if (G.choice) wrap(G.choice.Ask.prototype, 'again', function (go) { const p = go(), run = this.run; if (lamp(run)) { const q = this.foot.querySelector('.again .ins'); if (q) U.put(U.clear(q), tag(TRY.k, R.darkAt(run.light - TRY.k) !== R.darkAt(run.light))); } return p; });
  };
  const q = /[?&]try=([\w,]+)/.exec(location.search); if (q) TRY.on = TRY.parse(q[1]); if (window.G && G.Combat) TRY.install();
})();
