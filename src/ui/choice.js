/* 事件的選項：每個選項是一扇花窗。要派人的，窗裡站著去的人，玻璃亮多高就有幾成把握；不用派人的，鑲著那件事的圖樣。
   指著（或點第一下）是選取，再點一下才動手，和戰鬥的規則一樣。擲骰就在選中的那扇窗上，人同時走進場景動手（演出在 acting.js） */
(function (G) {
  'use strict';
  const U = G.ui, h = U.h, A = G.app, CK = G.Check, Art = G.art, Lit = G.lit, Act = G.acting, CH = G.choice = {}, now = () => performance.now();

  /* ---------- 每個選項要用哪個屬性、誰去、幾成把握、要花什麼 ---------- */
  const cost = o => { const u = o.use || {}, L = []; if (u.gold) L.push({ i: 'coin', n: u.gold }); if (u.item) { const d = G.get('item', u.item); L.push({ i: d.icon, c: d.c, n: d.name }); } if (u.insp) L.push({ i: 'star', n: u.insp }); if (u.key) L.push({ i: 'key', n: '' }); return L; };
  const model = (run, ops) => ops.map((x, i) => {
    const o = x.o, c = o.check, m = { x, i, o, c, t: o.t, d: run.whole && o.d ? o.d.replace(/聖窗碎片 \+(\d+)/, (_, n) => `金幣 +${n * 2}`) : o.d, why: x.why, cost: cost(o), who: !c && !!o.who, only: o.req && o.req.cls, hi: null, hs: [] };
    if (c || m.who) m.hs = run.party.map((hr, k) => ({ k, hr, cls: hr.cls, c: G.get('class', hr.cls).color, off: hr.hp <= 0, p: c ? CK.chance(run, k, c) : null }));
    if (c) { m.hi = CK.best(run, c); m.stat = G.STATS[c.s] || '運氣'; m.si = G.STATS[c.s] ? 'stat_' + c.s : 'dice20'; } return m;
  });
  /* 選項在做什麼 → 鑲進窗裡的圖樣（好處壞處另外畫，這裡只講動作）。選項自己寫了 icon 就用它的 */
  const DEED = [[/迎戰|挑戰|踏進/, 'battle', '#ff8a70'], [/先發|先下手/, 'sword'], [/一拳|硬|敲碎/, 'fist'], [/鏡|倒影/, 'mirror', '#a8d8ff'], [/玻璃$|記憶/, 'window'], [/音管|笛|聽/, 'note', '#cfe0ff'], [/鐘/, 'bell', '#ffd35a'], [/骰|命運/, 'dice20', '#cfe0ff'], [/包裹|貨物|補給|打包|材料|寄放|三件|拿了就走|留下道具/, 'backpack'], [/遺物/, 'ring', '#ffd35a'], [/金幣|投幣|付錢|賣|許願|許一/, 'coin', '#ffd35a'], [/蠟燭|最短|幾根/, 'candle', '#ffd98a'], [/光分|點光|用光/, 'lantern', '#ffb04a'], [/火|燒/, 'flame', '#ff8a3a'], [/敵人/, 'skull'], [/換/, 'swap', '#8fe0c0'], [/拒|左門|中門|右門|離開？/, 'door', '#c98a4a'], [/吵醒/, 'feather', '#cfe0ff'], [/視線|陪她找/, 'eye', '#8fd0ff'], [/樹枝/, 'leaf', '#8ad86a'], [/安葬/, 'rose', '#ff7a8a'], [/空格|第六/, 'statue', '#cfc4e0'], [/踢/, 'boot', '#c98a4a'], [/籠/, 'unlock', '#ffd35a'], [/鑰匙/, 'key', '#ffd35a'], [/空瓶/, 'potion_blue'], [/藥水/, 'potion_red'], [/繩/, 'rope'], [/靈感|長談/, 'star', '#ffe9a0'], [/撕/, 'tome'], [/鮮血|生命|餵它血|泡一泡|浸入/, 'drop', '#ff5a5a'], [/簽/, 'quill', '#e8e0ff'], [/取一件|乾一杯/, 'chalice', '#ffd98a'], [/手/, 'paw', '#ffc08a'], [/披風/, 'cloak'], [/頭盔/, 'helm', '#cfe0ff'], [/詛咒/, 'curse', '#e070d0'], [/那只/, 'chest', '#c98a4a'], [/站一班崗/, 'shield', '#a8c8ff'], [/湯|麵包/, 'bread', '#ffc08a'], [/休息|躺/, 'moon', '#cfe0ff'], [/族徽/, 'needle', '#cfe0ff'], [/信/, 'scroll'], [/碎片/, 'shard', '#8fe0ff'], [/回憶/, 'tear', '#8fd0ff'], [/技藝/, 'anvil', '#cfe0ff'], [/變強/, 'sword'], [/坐上/, 'crown', '#ffd35a'], [/收下/, 'chest_open', '#ffd35a']];
  const deed = m => { if (m.o.icon) return [m.o.icon]; const d = DEED.find(x => x[0].test(m.t)), g = hints(m).ok[0]; return d ? d.slice(1) : m.o.use && m.o.use.item ? [m.cost[0].i, m.cost[0].c] : g ? [g.i, g.c] : [m.who ? 'party' : m.cost.length ? m.cost[0].i : 'right']; };
  /* 說明文字講的好處與壞處，換成圖示：看圖就知道會拿到什麼、會賠掉什麼；完整的字選取時才出現 */
  const HK = [[/骨兵.*不再/, 'skull_sleep', '#d8dce8', 0, '躺好'], [/金幣|值錢/, 'coin', '#ffd35a'], [/雙倍/, 'coin', '#ffd35a'], [/暖身酒/, 'oil', '#ffb04a'], [/燈火|燈油|火把|照亮/, 'torch', '#ffb04a'], [/敵人以 \d+% 生命/, 'skull', '#cfe0ff'], [/生命|受傷|炸傷|更重|更痛/, 'heart', '#ff7a7a'], [/體質/, 'stat_con', '#cfe0ff'], [/激昂/, 'fist', '#ffd35a'], [/傷痕/, 'broken', '#ff7a7a', 1], [/詛咒|反噬|仍會打開/, 'curse', '#e070d0', 1], [/孢子/, 'spore', '#c8a0ff', 1, '+1'], [/中毒/, 'leaf', '#9ad84a', 1], [/流血/, 'drop', '#ff5a5a', 1], [/有機關/, 'trap', '#ff9a6a', 1], [/會醒來/, 'horn', '#ff8a70', 1], [/突襲|伏擊|戰鬥|打起來|打一場|菁英戰|決戰|得罪|不一定|可能回來|很餓/, 'battle', '#ff8a70', 1], [/聖物/, 'chalice', '#ffd98a'], [/裝備/, 'gauntlet', '#cfe0ff'], [/骰|更好的/, 'dice20', '#cfe0ff'], [/藥水/, 'potion_red'], [/道具|乾糧|贈品/, 'bag'], [/弄壞|較少/, 'bag', '#c9a08a', 1], [/靈感/, 'star', '#ffe9a0'], [/聖窗碎片/, 'shard', '#8fe0ff'], [/經驗|成長|屬性|技能|技藝/, 'up', '#a8f0b8'], [/標示|標記|形狀/, 'map']];
  /* 旁邊的數字：寫明的「+20」「-8%」照寫；「三件道具」寫 ×3；賠掉的寫 –1 */
  const amount = (s, r, bad, cut) => {
    if (/雙倍/.test(s)) return '×2'; const foe = /敵人以 (\d+)%/.exec(s), q = new RegExp('([一兩三])[件顆個項道][^，和]{0,4}(?:' + r.source + ')').exec(s), n = (/([+-]?\d+%?)/.exec(s.replace(/\d+ 選 \d+|選 \d+ [項顆]/, '')) || [])[1] || ''; if (foe) return '-' + (100 - foe[1]) + '%';
    if (q) { const k = '一兩三'.indexOf(q[1]) + 1; return cut ? '-' + k : k > 1 ? '×' + k : ''; } if (/弄壞|較少/.test(s)) return '-'; return /^\d+%?$/.test(n) ? (/%/.test(n) || cut ? (bad ? '-' : '+') + n : '') : n;
  };
  const hints = CH.hints = m => {
    const R = { ok: [], bad: [] }; let fail = 0; const put = s => {
      const cut = /失去|移除|-\d|罰|變暗|永久|受傷|炸傷|更重|更痛|白燒|^付出/.test(s), good = /癒合|解除|獲勝|先手|突襲|敵人以/.test(s); let foe = 0; for (const [r, i, c, b, w] of HK) {
        if (!r.test(s) || (foe && i === 'heart')) continue; foe = foe || i === 'skull'; const bad = !good && !!(fail || b || cut), L = bad ? R.bad : R.ok, n = w || amount(s, r, bad, cut); if (L.some(x => x.i === i && x.n === n)) continue;
        /* 癒合傷痕、解除詛咒是好事：變綠色，並寫出少了幾個；我方突襲也是 */
        if (b && good) L.push({ i, c: '#9af0b8', n: /所有|全部/.test(s) ? '0' : /癒合|解除/.test(s) ? '-1' : '' }); else L.push({ i, c, n });
      }
    };
    /* 「一顆骰子換三件道具」：換字前面是代價，後面是得到的。付金幣的代價已經另外畫了 */
    for (let s of String(m.d || '').split(/[，。；但]|(?=失敗)/).filter(Boolean)) { if (/^失敗/.test(s)) fail = !/也拿|仍會/.test(s); else if (/^成功/.test(s)) fail = 0; const x = /^(.*?)換(.+)$/.exec(s); if (x) { if (/[一兩三][件顆]/.test(x[1])) put('付出' + x[1]); s = x[2]; } else if (m.cost.length) s = s.replace(/^(?:投入 )?\d+ 金幣[：:]?/, ''); put(s); } return R;
  };

  /* ---------- 畫窗 ---------- */
  /* 角色窗分兩層：後面是大塊、低彩度、偏亮的玻璃，亮多高就有幾成把握；前面是原色的角色，指過去會浮出窗外 */
  const W = 300, H = 470, BD = 130, PX = 96, PY = 120, CX = W / 2, FW = W + PX * 2, FH = H + PY, dark = '#14101e';
  const sill = cls => { const c = G.get('class', cls).color, q = ['#8d929e', '#a3a8b3', '#7d828f', '#b6bac3'].map(v => Lit.mix(v, c, .16)), edge = Art.lancetPts(W, H, 1), by = H - BD; return Lit.bake('sill' + cls, W, H, 1, g => {
    const clip = g.s('#14111c', Art.lancetPts(W, H, 15), { cut: '0', lead: 0 }); g.on(clip, g => {
      g.s(q[0], [[0, 0, 1], [W, 0, 1], [W, by, 1], [0, by, 1]], { cut: 'a62:4+a-62:4', lead: 0, inner: 2, jit: .05, vol: .25, hexFn: (x, y, R) => R.pick(q) }).m = 2; g.s('#17131f', [[0, by, 1], [W, by, 1], [W, H, 1], [0, H, 1]], { cut: '0', lead: 4.6, jit: .03, vol: .2, t: .3 }).m = 4;
      for (let i = 0; i < 12; i++) g.s(i % 2 ? '#c9973f' : Lit.mix(c, dark, .45), [[W * i / 12, by - 7, 1], [W * (i + 1) / 12, by - 7, 1], [W * (i + 1) / 12, by + 7, 1], [W * i / 12, by + 7, 1]], { cut: '0', lead: 2.4, jit: .1 }).m = 3; });
    const n = g.ops.length; Art.border(g, W, H, 2, 13, ['#c9973f', Lit.mix(c, dark, .62), Lit.mix(c, dark, .4), Lit.mix(c, dark, .62)]); for (const e of g.ops.slice(n)) e.m = 5;
  }, (c, e) => { if (e.m === 2) c.hex = Lit.dull(c.hex, .8, .26); }, (c, e) => { if (e.m === 2) c.t = Math.min(.95, c.t + .16); }, { edge, glow: 0 }); };
  /* 角色收在窗裡時的形狀，和浮出來時的形狀：點數相同才能平順地變過去 */
  const shapes = [0, 1].map(o => Art.lancetPts(W, H, 15).map(([x, y]) => { const b = Math.min(y, H - BD), a = o && b < H - BD - 1; return [(a ? CX + (x - CX) * 1.75 : x) + PX, (a ? b - PY * 1.05 : b) + PY]; })), cuts = shapes.map(L => Lit.clip(L, FW, FH));
  /* 立繪放大到頭部剛好在拱窗中間 */
  const memo = {}, stand = cls => memo[cls] || (memo[cls] = (() => { const f = Art.figures[cls], c = f.crop || [f.w * .3, 0, f.w * .4, f.w * .4], k = 128 / c[2], [e, x] = Lit.blank(FW, FH); x.imageSmoothingQuality = 'high'; x.drawImage(Art.still(cls, { scale: k }), PX + CX - (c[0] + c[2] / 2) * k, PY + 150 - (c[1] + c[3] / 2) * k); return Lit.trim(e, x, shapes[1], PX + CX, PY + 150); })());
  const EV = ['#8a5a1c', '#1c6a5a', '#5a2c8c', '#8a2a40'], evWin = m => { const i = deed(m); return Lit.lancet(`ev${i[0]}${m.i % 4}`, { H, cy: 188, z: 3.5, band: BD, R: 104, icon: i[0], ic: i[1], c: EV[m.i % 4] }); };
  const tone = p => p >= .7 ? 'hi' : p >= .45 ? 'mi' : 'lo', whose = m => m.hi != null ? m.hs[m.hi].cls : m.only || null, level = (e, p) => e.style.setProperty('--lv', p >= 1 ? 1.2 : p <= 0 ? -.2 : (BD + (H - BD) * (.02 + p * .9)) / H), icons = (L, n) => L.slice(0, n || 2).map(x => h('span.hn', U.icon(x.i, x.c || '#ffe6b0'), x.n ? h('i', x.n.replace('-', '–')) : null));
  /* 換人就換窗裡的人，後面的光跟著改變高度 */
  const paint = m => {
    const g = m.gl, w = whose(m), x = m.c ? m.hs[m.hi] : null; g.querySelectorAll('canvas').forEach(c => c.remove()); g.classList.toggle('gw', !w); g.classList.toggle('who', !!w); if (w) { const [a, b] = Lit.pair(sill(w)), f = U.copy(stand(w)); a.className = 'ga'; b.className = 'gb'; f.className = 'hro'; f.style.setProperty('--c0', cuts[0]); f.style.setProperty('--c1', cuts[1]); g.prepend(a, b, f); } else g.prepend(...Lit.pair(evWin(m)));
    level(g, x ? x.p : 1); g.style.setProperty('--hc', w ? G.get('class', w).color : '#ffd98a'); if (m.pc) { m.pc.className = 'pc ' + tone(x.p); m.pc.replaceChildren(String(Math.round(x.p * 100)), h('small', '%')); } if (m.fs) m.fs.forEach((f, j) => f.classList.toggle('on', j === m.hi));
  };

  /* 大骰子 */
  const die = () => G.Dice.get('check', { type: 'gilded', face: 20 });

  /* p 面板、run 這趟冒險、sc 這一幕（name、text）、ops 選項、o：{ leave 離開的字, extra 接在文字後面的東西, solo 單獨跳出來的檢定 }。
     選好了呼叫 res({ o, i, why, hi, roll })：hi 是去的人，roll 是擲骰結果；離開是 null */
  CH.Ask = class {
    constructor(p, run, sc, ops, o, res) {
      Object.assign(this, { p, run, sc, res, o: o || {}, M: model(run, ops), f: null }); o = this.o;
      const q = o.leave ? h('button.leave', { onclick: () => this.leave() }, o.leave, h('kbd.kbd', 'Esc')) : null, story = h('div.etx.scroll', String(sc.text || '').split('\n').filter(Boolean).map(t => U.p(t)), o.extra || null);
      U.put(U.clear(p), [h('header', h('h2', sc.name)), story, h('div.wins.n' + this.M.length, this.M.map(m => this.pane(m))), /* 每一段說明都先佔好位置，只顯示指著的那一段：換一扇窗時版面不會跳 */ this.foot = h('div.fot', h('div.dsc', this.M.map(m => m.ds = m.d ? h('span', { html: U.rich(m.d) }) : null)), q)]); this.off = o.solo ? () => { } : U.keys(e => U.modals.length ? undefined : this.key(e)); if (!o.solo) Act.open(this);
      const H = run.held, hm = H && o.ent != null && H.ent === o.ent && this.M.find(m => m.x.i === H.i && m.c && m.hs[H.hi]); if (hm) this.resume(hm, H); else if (H) delete run.held;
    }
    /* 一扇窗：圖樣（或人）、好處與壞處、成功率、底下的人選 */
    pane(m) {
      const Q = hints(m), off = m.why ? '.off' : ''; m.gl = h('div.gl', m.c ? h('span.stt', U.icon(m.si), m.stat) : null, h('div.bnd' + (m.c ? '' : '.fre'), h('span.ok', icons(Q.ok, m.c || m.cost.length || Q.bad.length ? 2 : 3 /* 只有好處的窗，放得下三個 */)), m.c ? m.pc = h('b.pc') : m.cost.length ? h('span.csts', m.cost.map(c => [U.icon(c.i, c.c || '#ffd35a'), typeof c.n === 'number' ? String(c.n) : null])) : null, h('span.no', icons(Q.bad))), m.why ? h('em', m.why) : null);
      m.el = h('button.op' + off + (m.who ? '.wh' : ''), { 'aria-label': m.t + (m.c ? `，${m.stat}檢定，成功率 ${Math.round(m.hs[m.hi].p * 100)}%` : '') + (m.why ? '，' + m.why : ''), onclick: () => this.tap(m), onpointerenter: e => e.pointerType === 'mouse' && this.focus(m) }, m.gl, h('b.t', this.o.solo ? null : h('kbd', String(m.i + 1)), h('span', m.t)));
      m.box = h('div.wn', m.el, m.hs.length ? m.hr = h('div.hs', h('kbd.kbd', 'Q'), m.fs = m.hs.map(x => h('button.hfc' + (x.off ? '.off' : off), { style: { '--hc': x.c }, 'aria-label': x.hr.name, onclick: () => this.pick(m, x.k) }, U.mini(x.cls), h('span', x.hr.name))), h('kbd.kbd', 'E')) : null); paint(m); return m.box;
    }
    end(v) { if (this.over) return; this.over = 1; this.off(); this.res(v); }
    leave() { if (this.busy || !this.o.leave) return; U.sfx('back'); this.end(null); }
    light(m) { this.f = m; for (const x of this.M) { x.box.classList.toggle('foc', x === m); if (x.ds) x.ds.classList.toggle('on', x === m); } }
    focus(m) { if (this.busy || this.over || this.f === m) return; U.sfx('hover', { vol: .4 }); this.light(m); }
    tap(m) { if (this.busy || this.over) return; if (this.f !== m) this.focus(m); else this.go(m); }
    /* 上次擲完骰子、結果還沒出來就離開了：接著顯示同一次擲骰，不能重選也不會重擲 */
    async resume(m, H) { this.busy = 1; m.hi = H.hi; this.light(m); paint(m); await U.wait(500); if (!this.p.isConnected || this.over) return; this.busy = 0; this.go(m, H); }
    /* 圈圈只負責選人；要出發得再點一次窗 */
    pick(m, k) { if (this.busy || this.over) return; const x = m.hs[k]; if (!x || x.off || m.why) return U.sfx('error'); if (this.f !== m) this.light(m); m.hi = k; U.sfx('die_pick', { vol: .7 }); paint(m); }
    step(k) { const m = this.f; if (!m || !m.hs.length) return; const L = m.hs.filter(x => !x.off), i = L.findIndex(x => x.k === m.hi); if (L.length) this.pick(m, L[i < 0 ? (k > 0 ? 0 : L.length - 1) : (i + k + L.length) % L.length].k); }
    async go(m, H) {
      if (this.busy || this.over) return; if (m.why) { U.sfx('error'); return U.shake(m.el); } U.sfx('click'); if (m.who && m.hi == null) return U.shake(m.hr); let roll = null; if (m.c) { this.busy = 1; roll = await this.roll(m, H); if (!roll) return; } Act.went = { cls: whose(m) }; this.end(Object.assign({}, m.x, { hi: m.hi, roll }));
    }
    /* 擲骰；失敗時可以花一點靈感再擲一次。中途離開畫面回傳 null */
    async roll(m, H) {
      const rng = A.rng(this.run), run = this.run, dead = () => !this.p.isConnected || this.over; for (let used = H ? H.used : 0; ;) {
        /* 擲出來就記進存檔，結算時才清掉（scene.js、places.js） */ const r = H ? H.r : CK.roll(run, m.hi, m.c, rng); H = null; if (this.o.ent != null) { run.held = { ent: this.o.ent, i: m.x.i, hi: m.hi, used, r }; A.save(run); } U.sfx('die_roll'); await this.throw(m, r); if (dead()) return null; U.sfx('die_land'); U.sfx(r.crit ? 'nat20' : r.fumble ? 'nat1' : r.ok ? 'success' : 'fail', { delay: .12 }); await this.land(m, r); if (dead()) return null;
        if (r.ok || used || !(run.insp > 0) || !await this.again()) return dead() ? null : r; used = 1; run.insp--; run.stats.reroll = (run.stats.reroll || 0) + 1; m.box.classList.remove('lose'); paint(m); Act.back();
      }
    }
    /* 骰子從窗頂沉下去，碰得到光就成功；同時窗裡的人已經走進場景動手 */
    async throw(m, r) {
      const d = die(), p = this.p, solo = this.o.solo, b = m.gl.getBoundingClientRect(), s = Math.min(b.width * .56, 6 * U.q()), y0 = b.top - s * .5, y1 = Math.min(b.bottom - b.height * ((BD + (H - BD) * (.02 + (20.5 - r.die) / 20 * .9)) / H), b.bottom - b.height * BD / H - s * .42), T = 1500 + r.die * 20; p.classList.add('dim', 'glide'); if (m.ds) m.ds.classList.remove('on'); this.foot = m.box; m.box.classList.add('go'); d.glow = 0;
      const at = now() + (solo ? 0 : 520); let x = b.left + b.width / 2; this.m = m; if (!solo) { Act.come(m.hs[m.hi].cls, 'go').then(a => Act.tries(a, m.c.s)); /* 其他窗退下，選中的那扇滑到人的旁邊：骰子和演出在同一個地方看 */ if (!U.narrow() && p.pl != null) { m.box.style.translate = m.box.parentNode.offsetLeft - m.box.offsetLeft + 'px 0'; x = p.pl + b.width / 2; } }
      d.at(x, y0, s * .2, true); await U.wait(solo ? 60 : 520); const rolling = d.roll(r.die, { dur: T / 1000, turns: 3.4, fx: 0, fy: 0 }); await new Promise(res => { const off = A.tick(() => { if (!p.isConnected) { off(); return res(); } const t = Math.min(1, Math.max(0, now() - at) / T), e = 1 - Math.pow(1 - t, 2.6); d.at(x, G.lerp(y0, y1, e), s * Math.min(1, .4 + t * 3), true); G.Dice.touch(); if (t >= 1) { off(); res(); } }); }); await rolling;
    }
    async land(m, r) { const solo = this.o.solo; die().glow = r.ok ? 1.2 : 0; if (!solo) (r.ok ? Act.won : Act.lost)(r.crit || r.fumble); await U.wait(140); if (r.ok) { m.box.classList.add('win'); level(m.gl, 1); } else { const c = m.gl.querySelector('.gb'); m.box.classList.add('lose'); if (c) U.burst(c, { n: 11, y: 40, power: .7, t: 1000 }); U.sfx('glass_crack'); } await U.wait(solo ? 500 : 820); }
    /* 失敗了，還有靈感：兩個按鈕對齊窗的中央，快碰到畫面邊緣時往內收 */
    again() { return new Promise(res => { const n = this.run.insp, fit = () => { e.style.marginLeft = 0; const r = e.getBoundingClientRect(), g = .8 * U.q(); e.style.marginLeft = (Math.min(0, innerWidth - g - r.right) || Math.max(0, g - r.left)) + 'px'; }, done = v => { removeEventListener('resize', fit); this.ag = null; e.remove(); res(v); }, yes = U.btn('重擲', () => done(true), { cls: 'viol', icon: 'star', ic: '#ffe9a0' }), e = h('div.eok.again', yes, U.btn('接受', () => done(false), { cls: 'ash' })); yes.append(h('span.ins', U.pips(n, n, 1)), h('kbd.kbd', 'R')); this.ag = done; this.foot.append(e); fit(); addEventListener('resize', fit); e.lastChild.focus({ preventScroll: true }); }); }
    key(e) {
      const n = +e.key, k = e.key, L = this.M; if (this.ag) { if (k === 'Enter' || k === 'Escape' || k === ' ') this.ag(false); else if (/^r$/i.test(k) || n === 1) this.ag(true); return true; }
      if (n >= 1 && L[n - 1]) { this.tap(L[n - 1]); return true; } if (k === 'Enter' || k === ' ') { if (this.f) this.go(this.f); else if (L.length === 1) this.focus(L[0]); return true; } if (/^[qa]$|ArrowLeft/i.test(k)) { this.step(-1); return true; } if (/^[ed]$|ArrowRight/i.test(k)) { this.step(1); return true; }
      if (/^[ws]$|ArrowUp|ArrowDown/i.test(k)) { const i = L.indexOf(this.f), q = /w|Up/i.test(k) ? -1 : 1; if (L.length) this.focus(L[i < 0 ? 0 : (i + q + L.length) % L.length]); return true; } if (k === 'Escape') { this.leave(); return true; } return /^[a-z]$/i.test(k) ? true : undefined;
    }
  };
})(globalThis.G);
