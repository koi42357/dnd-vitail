/* 介面版本的共用底子：版本登記、事件一步完成的流程、戰鬥與標題的掛點。每一版自己的畫法放在同資料夾的其他檔案。
   事件：選項、人選、擲骰全在同一塊畫面。指著（或點第一下）是選取，再點一下才動手，和戰鬥的規則一樣。 */
(() => {
  const U = G.ui, h = U.h, A = G.app, SC = G.scene, CK = G.Check, D = document.documentElement, B = G.Battle3D.prototype, P = G.BattleUI.prototype, now = () => performance.now();
  const UI = window.UIV = { all: {}, list: [], add(id, name, v) { UI.all[id] = Object.assign(v, { id, name }); UI.list.push(v); } }, V = UI.now = () => UI.all[D.dataset.ui] || null;
  let nw = 0; const wide = UI.wide = () => !U.narrow() && innerHeight > 560; UI.flat = () => innerHeight <= 560 && !U.narrow(); UI.rem = () => { const f = parseFloat(getComputedStyle(D).fontSize), W = innerWidth, H = innerHeight; return UI.flat() ? Math.min(f * .68, H * .0222, W * .0122) : U.narrow() ? Math.min(f, W * .0355, H * .0175) : Math.min(f, W * .0122, H * .0212); }; UI.pc = p => Math.round(p * 100) + '%';

  /* ---------- 事件的資料：每個選項要用哪個屬性、誰去、幾成把握、骰面幾點以上 ---------- */
  const cost = o => { const u = o.use || {}, L = []; if (u.gold) L.push({ i: 'coin', n: u.gold }); if (u.item) { const d = G.get('item', u.item); L.push({ i: d.icon, c: d.c, n: d.name }); } if (u.insp) L.push({ i: 'star', n: u.insp }); if (u.key) L.push({ i: 'key', n: '' }); return L; };
  UI.model = (run, ops) => ops.map((x, i) => {
    const o = x.o, c = o.check, dc = c && CK.dc(run, c), m = { x, i, o, c, t: o.t, d: o.d, why: x.why, cost: cost(o), who: !c && !!o.who, only: o.req && o.req.cls, hi: null, hs: [] };
    if (c || m.who) m.hs = run.party.map((hr, k) => ({ k, hr, cls: hr.cls, c: G.get('class', hr.cls).color, off: hr.hp <= 0, p: c ? CK.chance(run, k, c) : null, need: c ? G.clamp(dc - CK.bonus(run, k, c), 2, 20) : null }));
    if (c) { m.best = m.hi = CK.best(run, c); m.stat = G.STATS[c.s] || '運氣'; m.si = G.STATS[c.s] ? 'stat_' + c.s : 'dice20'; } m.icon = o.icon || (m.cost.length ? m.cost[0].i : 'right'); return m;
  });
  UI.sides = (run, m) => { const c = m.c; if (!c) return null; const L = CK.mods(run, m.hi, c); return `<div class="tt"><h4>${m.stat}　${CK.dc(run, c)}</h4>${L.map(x => `<p>${x.n}　<b>${U.sign(x.v)}</b></p>`).join('')}</div>`; };
  const TAGI = { force: 'hammer', guard: 'shield', smith: 'anvil', lock: 'key', trap: 'gear', stealth: 'mask', endure: 'heart', wild: 'claw', arcane: 'orb', lore: 'book', puzzle: 'gear', holy: 'sun', heal: 'heart', insight: 'eye', charm: 'bell', music: 'lute', lie: 'mask', occult: 'eye', curse: 'curse', see: 'eye' }; UI.tagIcon = m => m.c && m.c.tag && TAGI[m.c.tag] || m.icon;

  /* 選項在做什麼 → 鑲進窗裡的圖樣（好處壞處另外畫，這裡只講動作） */
  const DEED = [[/迎戰|挑戰|踏進/, 'battle', '#ff8a70'], [/先發/, 'sword'], [/一拳|硬|敲碎/, 'fist'], [/鏡|倒影/, 'mirror', '#a8d8ff'], [/玻璃$|記憶/, 'window'], [/音管|笛|聽/, 'note', '#cfe0ff'], [/鐘/, 'bell', '#ffd35a'], [/骰|命運/, 'dice20', '#cfe0ff'], [/包裹|貨物|補給|打包|材料|寄放|三件|拿了就走|留下道具/, 'backpack'], [/遺物/, 'ring', '#ffd35a'], [/金幣|投幣|付錢|賣|許願|許一/, 'coin', '#ffd35a'], [/蠟燭|最短|幾根/, 'candle', '#ffd98a'], [/燈留/, 'lantern', '#ffb04a'], [/火|燒/, 'flame', '#ff8a3a'], [/敵人/, 'skull'], [/換/, 'swap', '#8fe0c0'], [/拒|左門|中門|右門|離開？/, 'door', '#c98a4a'], [/吵醒/, 'feather', '#cfe0ff'], [/視線|陪她找/, 'eye', '#8fd0ff'], [/樹枝/, 'leaf', '#8ad86a'], [/安葬/, 'rose', '#ff7a8a'], [/空格|第六/, 'statue', '#cfc4e0'], [/踢/, 'boot', '#c98a4a'], [/籠/, 'unlock', '#ffd35a'], [/鑰匙/, 'key', '#ffd35a'], [/空瓶/, 'potion_blue'], [/藥水/, 'potion_red'], [/繩/, 'rope'], [/靈感|長談/, 'star', '#ffe9a0'], [/撕/, 'tome'], [/鮮血|生命|餵它血|泡一泡|浸入/, 'drop', '#ff5a5a'], [/簽/, 'quill', '#e8e0ff'], [/取一件|乾一杯/, 'chalice', '#ffd98a'], [/手/, 'paw', '#ffc08a'], [/披風/, 'cloak'], [/頭盔/, 'helm', '#cfe0ff'], [/詛咒/, 'curse', '#e070d0'], [/那只/, 'chest', '#c98a4a'], [/站一班崗/, 'shield', '#a8c8ff'], [/湯|麵包/, 'bread', '#ffc08a'], [/休息|躺/, 'moon', '#cfe0ff'], [/族徽/, 'needle', '#cfe0ff'], [/信/, 'scroll'], [/碎片/, 'shard', '#8fe0ff'], [/回憶/, 'tear', '#8fd0ff'], [/技藝/, 'anvil', '#cfe0ff'], [/變強/, 'sword'], [/坐上/, 'crown', '#ffd35a'], [/收下/, 'chest_open', '#ffd35a']];
  UI.deed = m => { if (m.o.icon) return [m.o.icon]; const d = DEED.find(x => x[0].test(m.t)), g = UI.hints(m).ok[0]; return d ? d.slice(1) : g ? [g.i, g.c] : [m.who ? 'party' : UI.tagIcon(m)]; };

  /* 說明文字講的好處與壞處，換成圖示：看圖就知道會拿到什麼、會賠掉什麼；完整的字選取時才出現 */
  const HK = [[/金幣|值錢/, 'coin', '#ffd35a'], [/燈火/, 'torch', '#ffb04a'], [/生命|受傷|炸傷|更重/, 'heart', '#ff7a7a'], [/傷痕/, 'broken', '#ff7a7a', 1], [/詛咒|厄咒/, 'curse', '#e070d0', 1], [/中毒/, 'leaf', '#9ad84a', 1], [/流血/, 'drop', '#ff5a5a', 1], [/伏擊|戰鬥|打起來|打一場|菁英戰|決戰/, 'battle', '#ff8a70', 1], [/聖物/, 'chalice', '#ffd98a'], [/裝備/, 'gauntlet', '#cfe0ff'], [/骰/, 'dice20', '#cfe0ff'], [/藥水/, 'potion_red'], [/道具|乾糧/, 'bag'], [/靈感/, 'star', '#ffe9a0'], [/碎片/, 'shard', '#8fe0ff'], [/經驗|成長|屬性|技能|技藝/, 'up', '#a8f0b8'], [/標示|標記/, 'map']];
  UI.hints = m => { const R = { ok: [], bad: [] }; let fail = 0; for (let s of String(m.d || '').split(/[，。；但]|(?=失敗)/).filter(Boolean)) { if (/^失敗/.test(s)) fail = !/也拿|仍會/.test(s); else if (/^成功/.test(s)) fail = 0; if (/換/.test(s)) s = s.replace(/^.*換/, ''); else if (m.cost.length && /^\d+ 金幣/.test(s)) s = s.replace(/^\d+ 金幣[：:]?/, ''); const n = (/([+-]?\d+%?)/.exec(s.replace(/\d+ 選 \d+/, '')) || [])[1] || '', cut = /失去|-\d|罰|變暗|永久|受傷|炸傷|更重/.test(s), good = /癒合|解除|獲勝|先手|突襲/.test(s); for (const [r, i, c, b] of HK) { if (!r.test(s)) continue; const bad = !good && (fail || b || cut), L = bad ? R.bad : R.ok; if (L.some(x => x.i === i && x.n === n)) continue; /* 癒合傷痕、解除詛咒是好事：變綠色，並寫出少了幾個 */ if (b && /癒合|解除/.test(s)) { L.push({ i, c: '#9af0b8', n: /所有|全部/.test(s) ? '0' : '-1' }); continue; } L.push({ i, c, n: /^\d+%?$/.test(n) ? (/%/.test(n) || cut ? (bad ? '-' : '+') + n : '') : n }); } } return R; };
  UI.hint = (L, cls) => L.map(x => h('span.hn' + (cls || ''), U.icon(x.i, x.c || '#ffe6b0'), x.n ? h('i', x.n.replace('-', '–')) : null));

  /* 二十塊玻璃拼成的色條，一種結果一種顏色；放在 CSS 變數 --s-* 給各版取用 */
  const Art = G.art, TONE = { d: ['#1c1828', '#262036', '#312a44', '#211b30'], hi: ['#1f9a62', '#2cb574', '#52d898', '#8ff5c0'], mi: ['#c9811a', '#e8a22c', '#ffc650', '#ffe6a0'], lo: ['#a3243a', '#c93a4a', '#ee6a68', '#ffb09a'], hit: ['#c9541e', '#e8743a', '#ff9a5a', '#ffd0a0'], crit: ['#f0b020', '#ffd35a', '#fff0b0', '#ffc23a'], gr: ['#463d5c', '#5b5174', '#766a92', '#51476a'], use: ['#1e6a8a', '#2f8fb4', '#5ac0dc', '#a8ecff'] };
  UI.TONE = TONE; UI.tone = p => p >= .7 ? 'hi' : p >= .45 ? 'mi' : 'lo';
  UI.strip = (k, n) => Art.pane(`strip:${k}:${n}`, 60 * n, 72, 1, {}, g => { const c = TONE[k], cut = ['a20:2', 'v2', 'a-25:2', 'h2', 'a40:3', 'a-15:2', 'x26'], lit = k === 'd' ? 0 : .5; for (let i = 0; i < n; i++) g.s(c[1], [[i * 60, 0, 1], [i * 60 + 60, 0, 1], [i * 60 + 60, 72, 1], [i * 60, 72, 1]], { cut: cut[(i * 5 + n) % 7], lead: 5, inner: 2.2, jit: .24, glow: lit, hexFn: (x, y, R) => R.pick([c[0], c[1], c[1], c[2], c[3]]) }); });
  let glazed = 0; UI.glass = () => { if (glazed) return; glazed = 1; for (const k in TONE) D.style.setProperty('--s-' + k, `url(${UI.strip(k, 20).toDataURL()})`); };
  UI.css = (n, c) => D.style.setProperty('--' + n, `url(${c.toDataURL()})`);

  /* ---------- 事件的流程 ---------- */
  const REDO = {}; class Ask {
    constructor(p, run, sc, ops, o, res) { this.p = p; this.run = run; this.sc = sc; this.o = o || {}; this.M = UI.model(run, ops); this.f = null; this.v = V(); this.res = res; p._fin = v => this.end(v); this.v.ask(this); this.off = this.o.solo ? () => {} : U.keys(e => U.modals.length ? undefined : this.key(e)); if (this.v.tick) { const t = A.tick(() => { if (!p.isConnected) return t(); this.v.tick(this); }); this.offT = t; } }
    end(v) { if (this.over) return; this.over = 1; this.off(); if (this.offT) this.offT(); if (v !== null && v !== REDO) this.p.classList.add('picked'); this.res(v); }
    leave() { if (this.busy || !this.o.leave) return; U.sfx('back'); this.end(null); }
    focus(m) { if (this.busy || this.over || this.f === m) return; this.f = m; U.sfx('hover', { vol: .4 }); this.v.focus && this.v.focus(this, m); }
    tap(m) { if (this.busy || this.over) return; if (this.f !== m) { this.focus(m); return; } this.go(m); }
    /* 圈圈只負責選人；要出發得再點一次窗 */
    pick(m, k) { if (this.busy || this.over) return; const x = m.hs[k]; if (!x || x.off || m.why) return U.sfx('error'); if (this.f !== m) { this.f = m; this.v.focus && this.v.focus(this, m); } m.hi = k; U.sfx('die_pick', { vol: .7 }); this.v.hero && this.v.hero(this, m); }
    step(k) { const m = this.f; if (!m || !m.hs.length) return; const L = m.hs.filter(x => !x.off), i = L.findIndex(x => x.k === m.hi); if (L.length) this.pick(m, L[i < 0 ? (k > 0 ? 0 : L.length - 1) : (i + k + L.length) % L.length].k); }
    async go(m) {
      if (this.busy || this.over) return; if (m.why) { U.sfx('error'); return U.shake(m.el); } if (m.who && m.hi == null) { U.sfx('click'); return this.v.nudge && this.v.nudge(this, m); } U.sfx('click');
      if (m.c) { this.busy = 1; this.p.classList.add('rolling'); m.el && m.el.classList.add('roll'); const r = await this.roll(m); if (!r) return; SC._res = r; } else if (m.who) SC._who = m.hi; UI.last = m; this.end(m.x);
    }
    async roll(m) {
      const rng = A.rng(this.run), run = this.run; for (let used = 0; ;) {
        const r = CK.roll(run, m.hi, m.c, rng), dead = () => !this.p.isConnected || this.over; U.sfx('die_roll'); await this.v.throw(this, m, r); if (dead()) return null; U.sfx('die_land'); U.sfx(r.crit ? 'nat20' : r.fumble ? 'nat1' : r.ok ? 'success' : 'fail', { delay: .12 }); await this.v.land(this, m, r); if (dead()) return null;
        if (r.ok || used || !(run.insp > 0) || !await this.again()) return dead() ? null : { hi: m.hi, roll: r }; used = 1; run.insp--; run.stats.reroll = (run.stats.reroll || 0) + 1; this.v.reset && this.v.reset(this, m);
      }
    }
    /* 失敗時：花靈感再擲一次，或接受 */
    again() { return new Promise(res => { const n = this.run.insp, e = h('div.eok.again', U.btn('重擲', () => done(true), { cls: 'viol', icon: 'star', ic: '#ffe9a0' }), U.btn('接受', () => done(false), { cls: 'ash' })); e.firstChild.append(h('span.ins', U.pips(n, n, 1)), h('kbd.kbd', 'R')); const done = v => { this.ag = null; e.remove(); res(v); }; this.ag = done; (this.foot || this.p).append(e); e.lastChild.focus({ preventScroll: true }); }); }
    key(e) {
      const n = +e.key, k = e.key; if (this.ag) { if (k === 'Enter' || k === 'Escape' || k === ' ') this.ag(false); else if (/^r$/i.test(k) || n === 1) this.ag(true); return true; } if (this.v.key && this.v.key(this, e, n)) return true;
      if (n >= 1 && this.M[n - 1]) { this.tap(this.M[n - 1]); return true; } if (k === 'Enter' || k === ' ') { if (this.f) this.go(this.f); else if (this.M.length === 1) this.focus(this.M[0]); return true; } if (/^[qa]$|ArrowLeft/i.test(k)) { this.step(-1); return true; } if (/^[ed]$|ArrowRight/i.test(k)) { this.step(1); return true; }
      if (/^[ws]$|ArrowUp|ArrowDown/i.test(k)) { const L = this.M, i = L.indexOf(this.f), q = /w|Up/i.test(k) ? -1 : 1; if (L.length) this.focus(L[i < 0 ? 0 : (i + q + L.length) % L.length]); return true; } if (k === 'Escape') { this.leave(); return true; } return /^[a-z]$/i.test(k) ? true : undefined;
    }
    /* 選項按鈕共用的行為：指著＝選取，點＝選取或動手 */
    on(m, sel, ...kids) { const b = m.el = h('button.op' + sel + (m.why ? '.off' : '') + (m.c ? '.ck' : m.who ? '.wh' : '.nck'), { 'aria-label': m.t + (m.c ? `，${m.stat}檢定，成功率 ${UI.pc(m.hs[m.hi].p)}` : '') + (m.why ? '，' + m.why : ''), onclick: () => this.tap(m), onpointerenter: e => e.pointerType === 'mouse' && this.focus(m) }, ...kids); return b; }
    get exit() { return this.o.leave ? h('button.leave', { onclick: () => this.leave() }, this.o.leave) : null; }
    get story() { return h('div.etx.scroll', String(this.sc.text || '').split('\n').filter(Boolean).map(t => U.p(t)), this.o.extra || null); }
  }
  U.shake = el => { if (!el) return; el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); };
  /* 切換版本時，把正在問的問題用新的畫法重畫一次 */
  const loop = (p, one) => new Promise(async res => { for (; ;) { p.className = 'evp' + (p._cls || ''); p._redo = null; const r = await new Promise(q => one(q)); if (r !== REDO) return res(r); } });
  const ask = SC.ask, tell = SC.tell, check = SC.check, hero = G.tasks.hero;
  SC.ask = (p, run, sc, ops, o) => loop(p, q => { if (V()) new Ask(p, run, sc, ops, o, q); else { ask(p, run, sc, ops, o).then(q); } p._redo = () => p._fin(REDO); });
  SC.tell = (p, sc, E, o = {}) => loop(p, q => {
    const v = V(); if (!v || !v.tell) { let R = 0; tell(p, sc, E, o).then(() => q(R ? REDO : undefined)); p._redo = () => { R = 1; const b = p.querySelector('.eok .btn'); b && b.click(); }; return; }
    let done = 0; const fin = r => { if (done) return; done = 1; off(); if (r !== REDO) U.sfx('click'); q(r); }, go = U.btn(o.next || '繼續', () => fin(), { cls: o.cls || 'gold', sfx: 0 }), r = o.roll; U.clear(p); p.classList.add('told');
    v.tell({ p, sc, E, roll: r, title: r ? (r.crit ? '大成功' : r.fumble ? '大失敗' : r.ok ? '成功' : '失敗') : sc.name, ok: r ? r.ok : null, text: String(E.text || '').split('\n').filter(Boolean).map(t => U.p(t)), logs: h('div.lgs', E.log.map((l, i) => h('div.lg' + (l.good ? '.good' : '.badl'), { style: { animationDelay: .15 + i * .09 + 's' } }, U.icon(l.icon, l.good ? '#ffe08a' : '#ff9a88'), h('b', l.text)))), foot: h('div.eok', go) });
    go.focus({ preventScroll: true }); const off = U.keys(e => { if (U.modals.length) return; if (['Enter', ' ', 'Escape'].includes(e.key)) fin(); return true; }); p._redo = () => fin(REDO);
  });
  const panel = SC.panel; SC.panel = (dv, cls) => { const p = panel(dv, cls); p._cls = cls ? ' ' + cls : ''; return p; };
  /* 事件裡已經擲過（或選過人）就直接交出結果；單獨跳出來的檢定（商店殺價）用同一種畫法開一個小視窗 */
  SC.check = (run, c, o) => {
    if (SC._res) { const r = SC._res; SC._res = null; return Promise.resolve(r); } if (!V()) return check(run, c, o);
    return new Promise(res => { let k; const p = h('div.evp.solo'), M = U.modal({ cls: 'chk', x: false, dice: 1, body: p, key: e => k.key(e) === true, onclose: v => { G.Dice.drop('check'); const r = SC._res; SC._res = null; res(v ? r : null); } }); k = new Ask(p, run, { name: '', text: (o && o.t) || '' }, [{ o: { t: (G.STATS[c.s] || '運氣') + '檢定', check: c }, i: 0, why: null }], { leave: '先不要', solo: 1 }, v => setTimeout(() => M.close(v), v ? 500 : 0)); k.focus(k.M[0]); });
  };
  G.tasks.hero = (run, o) => { if (SC._who != null) { const k = SC._who; SC._who = null; return Promise.resolve(k); } return hero(run, o); };
  const open = SC.open; SC.open = async function (dv, e) { SC._res = SC._who = null; try { return await open.call(SC, dv, e); } finally { G.Dice.drop('check'); } };
  /* 每一版的事件畫面留給立牌的位置不同 */
  const D3 = G.Dungeon3D && G.Dungeon3D.prototype; if (D3) { const f = D3.focus; D3.focus = function (e, o) { const v = V(), q = v && !(o && o.sx) && v.prop || {}; if (q.top && !U.narrow()) nw = 1; /* 當成直的畫面取景：立牌放在上半部中央 */ try { return f.call(this, e, Object.assign({}, q, o)); } finally { nw = 0; } }; }
  /* 檢定用的大骰子 */
  UI.die = () => G.Dice.get('check', { type: 'gilded', face: 20 });

  /* ---------- 戰鬥的掛點 ---------- */
  const hook = (n, f) => { const o = P[n]; P[n] = function (...a) { const r = o.apply(this, a), v = V(); if (v) f.call(this, v, ...a); return r; }; };
  hook('dom', function (v) { this.vx = v.dom && v.dom(this) || []; }); for (const n of ['heroes', 'skills', 'slots', 'ctl', 'preview']) hook(n, function (v, ...a) { if (n === 'skills') for (const e of this.eSk.querySelectorAll('.nd')) e.textContent = e.textContent.replace(/^骰[值面]\s*/, ''); v[n] && v[n](this, ...a); });
  /* 花費：正在選（或滑鼠指著）的招式會用掉多少行動點與資源 */
  UI.cost = (bt, look) => { const C = bt.C, hr = C.get(bt.sel.h); if (!hr) return null; const i = look != null ? look : bt.sel.s, sk = i != null ? hr.skills[i] : null, c = sk ? C.cost(hr, sk) : { acts: 0, res: 0, hp: 0 }, pay = bt.ul && bt.ul.uid === hr.uid ? 1 : 0, acts = c.acts + pay; return { hr, sk, R: hr.def.res, acts, res: c.res, hp: c.hp, have: hr.acts, max: Math.max(hr.acts, hr.def.acts || 2, acts), n: hr.res, nm: Math.max(hr.resMax, c.res) }; };
  hook('actor', function (v, look) { const k = UI.cost(this, look); if (k && v.actor) v.actor(this, k, look); });
  const dp = P.dicePos; P.dicePos = function (n) { const v = V(); if (v && v.lay) v.lay(this, n); return dp.call(this, n); };
  /* 鏡頭：[往下移, 放大, 往左讓出幾成寬]，介面讓出來的空間交給戰場 */
  const cam = () => { const v = V(), c = v && !U.narrow() ? v.cam : null; return c && UI.flat() ? [c[0] - .055, c[1] * .93, c[2]] : c; }, tick = B.tick; B.tick = function (dt) { tick.call(this, dt); const c = cam(), k = this.st.cam; if (!c || !this.base) return; const s = c[1] * (1 - (c[2] || 0)); k.fov = 2 * Math.atan(Math.tan(k.fov / 2) / s); k.sy = k.sy * s + c[0]; k.sx = c[2] || 0; };
  const iw = Object.getOwnPropertyDescriptor(window, 'innerWidth'); Object.defineProperty(window, 'innerWidth', { configurable: true, get: () => nw || iw.get.call(window) });
  const scr = B.screen; B.screen = function (u, k) { const o = nw; nw = 0; const r = scr.call(this, u, k); nw = o; return r; };
  const place = P.place; P.place = function (f) { const c = cam(); nw = c && c[2] ? innerWidth * (1 - c[2]) : 0; try { return place.call(this, f); } finally { nw = 0; } };
  hook('hudTop', function (v) { if (v.top) this.hudY = v.top(this); });

  /* ---------- 標題與聖堂 ---------- */
  const go = A.go; A.go = function (n, a, o) { const v = V(); if (v && v.route) n = v.route(n) || n; return go.call(A, n, a, o); };
  for (const n of ['title', 'hub', 'select']) { const f = A.scr[n]; A.scr[n] = function (a) { UI.arg = a; const r = f.call(this, a), v = V(), k = v && v[n] && v[n](r, a); if (typeof k === 'function') { const l = r.leave; r.leave = () => { k(); l && l(); }; } return r; }; }

  /* ---------- 切換 ---------- */
  window.setUI = id => {
    if (!UI.all[id]) id = ''; const b = A.bt, live = A.name === 'battle' && b && !b.dead; if (live) { (b.vx || []).forEach(e => e.remove ? e.remove() : e()); b.vx = []; } if (id) D.dataset.ui = id; else delete D.dataset.ui; localStorage.setItem('ui', id);
    if (live) { const v = V(); b.vx = v && v.dom && v.dom(b) || []; b.el.classList.add('rsz'); for (const x of b.u.values()) x.ph = 0; b.heroes(); b.skills(); b.slots(); if (!b.busy) b.refresh(); requestAnimationFrame(() => { if (b.dead) return; b.place(true); b.dicePos(true); b.el.classList.remove('rsz'); }); }
    const p = document.querySelector('.evp'); if (p && p._redo) p._redo(); if (['title', 'hub', 'select'].includes(A.name) && !A.going) A.go(A.name, A.name === 'select' ? UI.arg : {}, { cut: 1 });
  };
})();
