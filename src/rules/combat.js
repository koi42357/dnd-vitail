/* 戰鬥引擎（純邏輯、不碰畫面，所以能拿來大量模擬）
   核心玩法：回合開始擲出一把看得見的 d20，由玩家決定哪顆骰子給誰用；敵人的 d20 也攤在桌上，可以被干擾。
   所有內容（職業、天賦、聖物、骰子、狀態、怪物）都透過 hooks 掛進來，引擎本身不認識任何特定內容。 */
(function (G) {
  'use strict';
  const mod = v => Math.floor((v - 10) / 2);
  G.mod5e = mod;
  G.STATS = { str: '力量', dex: '敏捷', con: '體質', int: '智力', wis: '感知', cha: '魅力' };
  G.DEFS = { ac: '護甲', fort: '強韌', ref: '反射', will: '意志' };
  G.DTYPES = { slash: ['斬擊', '#ff9c92', 'sword'], pierce: ['穿刺', '#7fe6cc', 'dagger'], blunt: ['鈍擊', '#e6b074', 'hammer'], fire: ['火焰', '#ff8a3a', 'flame'], cold: ['寒冰', '#8fd8ff', 'snow'], bolt: ['雷電', '#ffe95a', 'bolt'], poison: ['劇毒', '#8fe04a', 'drop'], holy: ['神聖', '#ffe9a0', 'sun'], shadow: ['暗影', '#b46bff', 'skull'], arcane: ['奧術', '#9aa8ff', 'star'], mind: ['心靈', '#ff8ad0', 'eye'] };
  G.prof = lvl => 2 + Math.floor((lvl - 1) / 4);
  /* 平衡旋鈕（依樓層）：hp 生命、dmg 傷害、atk 命中；由 tools/sim.html 大量模擬校準 */
  /* 各層的平衡表：索引是樓層。第四層以後沒有填的話，會從最後一層往上推算 */
  G.bal = (k, f) => { const a = G.BAL[k]; return a[f] != null ? a[f] : a[a.length - 1] * Math.pow(1.12, f - a.length + 1); };
  G.BAL = { /* 種菇的怪物每拔走一層，傷害多多少 */ reap: .1, budget: [0, 2.2, 2.5, 2.85], ramp: .2, rampMax: 4, burst: [0, 3, 4, 5], elite: [0, 1.4, 1.45, 1.45], eliteDmg: [0, 1.5, 1.38, 1.42], hp: [0, 2.1, 2.2, 2.2], dmg: [0, 2.69, 3.2, 4.05], atk: [0, 4, 4, 4], bossHp: [0, 1.05, 1.66, 1.92], bossDmg: [0, 1.89, 2.75, 3.65],
    /* 燈火四段（Run.dark：0 旺盛 1 明亮 2 昏黃 3 將熄）：英雄傷害、敵人傷害、敵人骰值、獎勵、怪物撞上來時變成伏擊的機率 */
    lamp: { hero: [1.15, 1, .85, .75], foe: [1, 1, 1, 1.15], die: [0, 0, 0, 2], loot: [1, 1, 1.1, 1.35], ambush: [0, 0, .06, .35] },
    /* 異界刻度每一級的數字（名字後面的數字是第幾級）：light 進新樓層補多少燈火（平常 20）、gold 起始金幣剩幾成、price 商店多貴、cracked 幾顆裂紋骰、rest 營地恢復剩幾成、phase 首領提早多少血換階段 */
    asc: { light: 0, hp2: .07, dmg3: .1, atk: 1, affix: .1, gold: .5, price: .25, hp7: .07, cracked: 1, dmg9: .07, rest: .75, phase: .15 },
    /* 刻度 4 的麻煩：traps 幾個陷阱、trapDmg 這一層踩到多痛幾倍；keeper、jail 多打的那一戰給幾成經驗（不給聖物、骰子和道具） */
    woe: { traps: 6, trapDmg: 2, keeper: .5, jail: .3 } };
  let UID = 1;

  class Combat {
    constructor(run, group, o) {
      if (G.statusN !== G.all('status').length) G.indexStatuses(); o = o || {}; this.run = run; this.rng = o.rng || new G.RNG(run.seed + ':c' + (run.fights || 0)); this.o = o; this.round = 0; this.phase = 'start'; this.ev_ = []; this.silent = !!o.silent; this.heroes = []; this.foes = []; this.dice = []; this.src = []; this.flags = {}; this.kills = 0; this.gold = 0; this.stats = { dealt: 0, taken: 0, healed: 0, crits: 0, nat20: 0, falls: 0 };
      this.dark = o.dark == null ? 1 : o.dark; this.lvl = run.lvl; this.tier = o.tier || 1; this.pow = o.pow || 1;
      run.party.forEach((h, i) => { const c = G.get('class', h.cls); const u = { uid: 'h' + i, side: 'hero', i, ref: h, name: h.name, cls: h.cls, def: c, fig: h.cls, hp: h.hp, max: G.heroMaxHp(run, h), block: 0, st: {}, res: 0, resMax: 0, res2: 0, resMax2: 0, acts: 0, down: h.hp <= 0, stats: h.stats, skills: h.skills.map(s => ({ id: s.id, lv: s.lv, cd: 0, uses: 0, def: G.get('skill', s.id) })), mem: {}, used: 0 }; this.heroes.push(u); });
      this.addSrc(G.diceRules, null); this.addSrc(G.baseRules, null);
      for (const h of this.heroes) { const c = h.def; this.addSrc(c, h); if (h.ref.sub) this.addSrc(G.get('subclass', h.ref.sub), h); for (const t of h.ref.talents || []) this.addSrc(G.get('talent', t), h); for (const t of h.ref.items || []) this.addSrc(G.get('relic', t), h); if (h.ref.trait && G.has('trait', h.ref.trait)) this.addSrc(G.get('trait', h.ref.trait), h); }
      for (const r of run.relics) this.addSrc(G.get('relic', r.id || r), null, r); for (const m of run.mods || []) if (G.has('mod', m)) this.addSrc(G.get('mod', m), null); for (const m of o.extra || []) this.addSrc(G.get('mod', m), null); for (const c of run.curses || []) this.addSrc(G.get('curse', c), null);
      for (const h of this.heroes) { if (this.lampy(h)) { this.lit(); this.glow(this.q(h, 'resStart', 0), h); continue; } h.resMax = this.q(h, 'resMax', h.def.res.max); h.res = Math.min(h.resMax, this.q(h, 'resStart', h.def.res.start || 0)); /* 第二種資源：職業寫了 res2 才有 */ const R = h.def.res2; if (R) { h.resMax2 = this.q(h, 'res2Max', R.max); h.res2 = Math.min(h.resMax2, this.q(h, 'res2Start', R.start || 0)); } }
      group.forEach((g, i) => this.spawn(g, i)); this.bag = []; this.disc = run.dice.map((d, i) => ({ type: d.type || d, idx: i }));
      this.fire('battleStart', {});
    }
    /* ---------- 事件與 hooks ---------- */
    ev(t, d) { if (!this.silent) { d = d || {}; d.t = t; this.ev_.push(d); } }
    take() { const e = this.ev_; this.ev_ = []; return e; }
    addSrc(def, owner, data) { if (def && def.hooks) { this.src = this.src.concat({ def, owner, data: data || {} }); this.idx = null; } }
    list(name) { if (!this.idx) this.idx = {}; let I = this.idx[name]; if (!I) { I = this.idx[name] = []; this.src.forEach((s, i) => { if (s.def.hooks[name]) I.push(i); }); } return I; }
    fire(name, e) {
      const I = this.list(name), S = this.src; for (let k = 0; k < I.length; k++) { const s = S[I[k]], o = s.owner; if (o && (o.down || o.dead) && !s.def.hooks.whenDown) continue; s.def.hooks[name].call(s.def, this, e, o, s); }
      const H = G.statusHooks[name]; if (H) for (let k = 0; k < H.length; k++) { const id = H[k], S2 = G.reg.status[id]; for (const L of [this.heroes, this.foes]) for (let j = 0; j < L.length; j++) { const u = L[j], n = u.st[id]; if (n && !u.down && !u.dead) S2.hooks[name].call(S2, this, e, u, n); } }
      return e;
    }
    /* 同 fire，另外記下每個來源把數字改了多少，讓介面能說明「這個傷害是怎麼來的」。
       map：{ 欄位: 要記進哪個陣列 }；mul 記倍率，其他記差值。只有真的會被看到的那一擊才用，模擬時不走這裡 */
    trace(name, e, map) {
      const ks = Object.keys(map), run = (who, fn) => { const b = ks.map(k => e[k]); this.rlD = null; fn(); ks.forEach((k, i) => { if (e[k] !== b[i]) map[k].push(Object.assign({ v: k === 'mul' ? e[k] / (b[i] || 1) : e[k] - b[i], D: k === 'base' ? this.rlD : null, once: k === 'once', each: k === 'each' }, who())); }); };
      const I = this.list(name), S = this.src; for (let k = 0; k < I.length; k++) { const s = S[I[k]], o = s.owner; if (o && (o.down || o.dead) && !s.def.hooks.whenDown) continue; run(() => G.srcName(s, e), () => s.def.hooks[name].call(s.def, this, e, o, s)); }
      const H = G.statusHooks[name]; if (H) for (let k = 0; k < H.length; k++) { const id = H[k], S2 = G.reg.status[id]; for (const L of [this.heroes, this.foes]) for (let j = 0; j < L.length; j++) { const u = L[j], n = u.st[id]; if (n && !u.down && !u.dead) run(() => ({ n: S2.name, i: S2.icon, c: S2.c }), () => S2.hooks[name].call(S2, this, e, u, n)); } }
      return e;
    }
    /* 一次攻擊的帳本。hit：命中加值的來源；base：加進骰子裡（重擊會一起加倍）；mul：重擊、擦傷與招式倍率；add：固定加傷；fin：最後的倍率 */
    led(u, t, vs) { return { u: u.uid, t: t.uid, vs, hit: [], base: [], mul: [], add: [], fin: [], post: [] }; }
    /* 複製整場戰鬥（給 AI 試算用；不影響原本的戰鬥） */
    clone() {
      const c = Object.create(Combat.prototype), m = new Map(); Object.assign(c, this); c.silent = true; c.sim = true; c.ev_ = [];
      const flat = o => { const r = {}; for (const k in o) { const v = o[k]; r[k] = Array.isArray(v) ? v.slice() : v && typeof v === 'object' ? Object.assign({}, v) : v; } return r; };
      const cu = u => { const n = Object.assign({}, u); n.st = Object.assign({}, u.st); n.mem = flat(u.mem); if (u.skills) n.skills = u.skills.map(s => Object.assign({}, s)); if (u.cds) n.cds = Object.assign({}, u.cds); if (u.fresh) n.fresh = Object.assign({}, u.fresh); if (u.intent) n.intent = Object.assign({}, u.intent, { tg: u.intent.tg.slice() }); m.set(u, n); return n; };
      c.heroes = this.heroes.map(cu); c.foes = this.foes.map(cu); c.dice = this.dice.map(d => Object.assign({}, d, { st: Object.assign({}, d.st) })); c.src = this.src.map(s => ({ def: s.def, owner: s.owner ? m.get(s.owner) : null, data: flat(s.data) }));
      c.flags = flat(this.flags); c.flags.hitBy = flat(this.flags.hitBy || {}); c.stats = Object.assign({}, this.stats); c.bag = this.bag.slice(); c.disc = this.disc.slice(); c.rng = new G.RNG(1); c.rng.s = (this.rng.s ^ 0x5bd1e995) >>> 0; c.run = Object.assign({}, this.run, { items: (this.run.items || []).slice() }); return c;
    }
    q(u, key, v, log) { const e = { u, v, key }; if (log) this.trace('q_' + key, e, { v: log }); else this.fire('q_' + key, e); return e.v; }
    units() { return this.heroes.filter(h => !h.down).concat(this.foes.filter(f => !f.dead)); }
    live() { return this.foes.filter(f => !f.dead); }
    /* 真正的敵人。live() 還包含骨手這種「點得到、但不算一名敵人」的東西（怪物定義寫 prop: 1） */
    army() { return this.foes.filter(f => !f.dead && !f.def.prop); }
    up() { return this.heroes.filter(h => !h.down); }
    get(uid) { return this.heroes.find(h => h.uid === uid) || this.foes.find(f => f.uid === uid); }

    /* ---------- 怪物 ---------- */
    spawn(g, i) {
      const d = G.get('monster', g.id), t = this.tier, asc = this.run.asc || 0, A = G.BAL.asc; const pw = this.pow * (g.pow || 1), hpK = pw * (g.elite ? 1.55 : 1) * (1 + (asc >= 2 ? A.hp2 : 0) + (asc >= 7 ? A.hp7 : 0)); const max = d.prop ? 1 : Math.round(d.hp * hpK * G.bal(d.boss ? 'bossHp' : 'hp', t));
      const f = { uid: 'f' + (UID++), side: 'foe', def: d, fig: d.art || d.id, name: (g.elite && g.affix ? G.get('affix', g.affix).name + '・' : '') + d.name, hp: max, max, block: 0, st: {}, row: d.row || 0, elite: !!g.elite, boss: !!d.boss, atk: d.atk + Math.round(G.bal('atk', t)) + (asc >= 5 ? A.atk : 0), dk: G.bal(d.boss ? 'bossDmg' : 'dmg', t) * (1 + (pw - 1) * .75) * (g.elite ? G.bal('eliteDmg', t) : 1) * (1 + (asc >= 3 ? A.dmg3 : 0) + (asc >= 9 ? A.dmg9 : 0)), ac: d.ac, fort: d.fort, ref: d.ref, will: d.will, mem: {}, cds: {}, slot: i, phase: 0 };
      if (g.hp) f.hp = Math.round(max * g.hp); this.foes.push(f); this.addSrc(d, f); if (g.elite) { this.addSrc(G.eliteRules, f); f.st.shard = 1; } if (g.affix) { f.affix = g.affix; this.addSrc(G.get('affix', g.affix), f); } return f;
    }
    summon(id, o) { if (this.live().length >= 5) return null; const used = this.live().map(f => f.slot); let s = 0; while (used.includes(s)) s++; const f = this.spawn(Object.assign({ id }, o), s); f.summoned = true; this.ev('summon', { u: f.uid }); this.fire('summon', { u: f }); if (this.phase === 'player' && this.round) { this.plan(f); this.ev('intents', {}); } return f; }

    /* ---------- 數值 ---------- */
    mod(u, stat) { return u.side === 'hero' ? mod(u.stats[stat]) + this.q(u, 'mod_' + stat, 0) : 0; }
    atkBonus(u, stat, log) { const p = u.side === 'hero' ? G.prof(this.lvl) : u.atk, m = u.side === 'hero' ? this.mod(u, stat || u.def.main) : 0; if (log && u.side === 'hero') log.push({ n: '熟練', v: p }, { n: G.STATS[stat || u.def.main], v: m }); return this.q(u, 'atk', p + m, log); }
    defense(u, vs) {
      let v; if (u.side === 'hero') { const c = u.def, p = G.prof(this.lvl); v = vs === 'ac' ? c.ac + (c.acDex ? Math.min(c.acDex, this.mod(u, 'dex')) : 0) + Math.floor((p - 2)) : 8 + p + this.mod(u, vs === 'fort' ? 'con' : vs === 'ref' ? 'dex' : 'wis') + ((c.saves || []).includes(vs) ? 2 : 0); } else v = u[vs];
      return this.q(u, 'def', this.q(u, vs, v));
    }
    critAt(u, a) { return this.q(u, 'crit', 20 - ((a && a.skill && a.skill.critPlus) || 0)); }

    /* ---------- 回合流程 ---------- */
    start() { this.nextRound(); return this; }
    drawDice() {
      const n = this.q(null, 'draw', Math.max(3, 2 + this.up().length)) + (this.round === 1 ? (this.o.ambush === 'hero' ? 1 : this.o.ambush === 'foe' ? -1 : 0) : 0); const kept = this.dice.filter(d => (d.held && !d.used) || this.fresh(d) || (d.stolenBy && this.live().some(f => f.uid === d.stolenBy))); for (const d of this.dice) if (!d.held && !d.temp && !d.stolenBy) this.disc.push({ type: d.type, idx: d.idx }); this.dice = []; kept.forEach(d => { if (!d.held && this.fresh(d)) { /* 原本那顆已經回袋裡，手上這顆是多出來的，所以換一個編號：dieKeep { id 新編號, from 原本編號, face } */ const from = d.id; d = Object.assign({}, d, { id: 'd' + (UID++), temp: true, idx: undefined }); this.ev('dieKeep', { id: d.id, from, face: d.face }); } if (d.held) { d.held = false; d.wasHeld = true; } this.dice.push(d); });
      /* 整袋都抽完了還不夠，就用臨時素骰補足，這樣「多一顆骰子」對小骰袋也有效 */
      for (let k = n; k > 0; k--) { if (!this.bag.length && this.disc.length) { this.bag = this.rng.shuffle(this.disc); this.disc = []; } const b = this.bag.pop(); this.dice.push(b ? this.mkDie(b.type, { idx: b.idx }) : this.mkDie('plain', { temp: true })); }
      const ex = this.flags.nextDice || []; this.flags.nextDice = []; for (const e of ex) this.addDie(e);
    }
    mkDie(type, o) { const T = G.get('die', type || 'plain'), d = Object.assign({ id: 'd' + (UID++), type: T.id, face: 0, plus: 0, used: false, st: {} }, o); if (!d.face) this.tumble(d); this.fire('dieRoll', { die: d }); return d; }
    /* 擲出一顆我方骰子；天然 20 會計入冒險紀錄 */
    tumble(d) { const T = G.get('die', d.type); d.face = T.roll ? T.roll(this, this.rng) : this.rng.die(20); if (d.face === 20) this.stats.nat20++; return d.face; }
    addDie(o) { const d = this.mkDie((o && o.type) || 'plain', Object.assign({ temp: true }, o || {})); this.dice.push(d); this.ev('addDie', { id: d.id }); return d; }
    nextRound() {
      this.round++; this.mv = null; this.phase = 'player'; this.late = 0; this.acted = 0; this.flags.used = 0; this.flags.items = 0; this.flags.hitBy = {}; this.ev('round', { n: this.round });
      for (const h of this.up()) { h.block = this.q(h, 'keepBlock', 0) ? Math.floor(h.block * this.q(h, 'keepBlock', 0)) : 0; h.acts = this.q(h, 'acts', h.def.acts || 2); h.mem.turn = {}; h.usedTurn = 0; for (const s of h.skills) if (s.cd > 0) s.cd--; for (const s of h.skills) s.turn = 0; }
      this.drawDice(); for (const f of this.live()) this.plan(f); this.fire('roundStart', {}); for (const h of this.heroes) if (h.st.stun && !h.down) { h.acts = 0; } this.ev('dice', {}); this.ev('intents', {}); this.checkEnd();
    }
    plan(f) {
      const d = f.def; if (d.prop || f.st.doze) { f.intent = null; return; } for (const k in f.cds) if (f.cds[k] > 0) f.cds[k]--; let id = d.ai ? d.ai.call(d, this, f, this.rng) : null; if (!id) { const ks = Object.keys(d.moves).filter(k => !(f.cds[k] > 0) && (!d.moves[k].when || d.moves[k].when(this, f))); id = this.rng.weighted(ks.map(k => ({ k, w: (d.moves[k].w == null ? 3 : d.moves[k].w) * (f.last === k ? .35 : 1) }))).k; }
      const m = d.moves[id]; f.last = id; if (m.cd) f.cds[id] = m.cd + 1; let face = this.rng.die(20); f.intent = { id, m, face, plus: this.round === 1 ? (this.o.ambush === 'hero' ? -4 : this.o.ambush === 'foe' ? 2 : 0) : 0, tg: [] }; this.aim(f); this.fixDmg(f.intent); this.fire('foePlan', { u: f, it: f.intent });
    }
    /* 決定招式的當下就把傷害骰擲好，頭上寫的和打下來的才會是同一個數字。每一下各擲一次；打好幾個人的，每個人各有自己的骰子（用站位 i 找，有人倒下也不會對錯人） */
    fixDmg(it) { const m = it.m; if (m.d) it.rolls = Array.from({ length: m.hits || 1 }, () => (['all', 'two', 'spored'].includes(m.tg) ? this.heroes : [0]).map(() => this.roll(m.d))); }
    foeDmg(it, k, h) { const L = it.rolls && it.rolls[k]; return L ? L[L.length > 1 ? h.i : 0] : this.avg(it.m.d); }
    /* 決定意圖目標 */
    aim(f) {
      const m = f.intent.m, H = this.up(); if (!H.length) return; const vis = H.filter(h => !h.st.hidden), P = vis.length ? vis : H, tg = m.tg || 'one';
      if (tg === 'self' || tg === 'allies' || tg === 'ally') { f.intent.tg = []; return; } if (tg === 'all') { f.intent.tg = H.map(h => h.uid); return; } if (m.aim) { /* 自己有一套挑人的辦法 */ f.intent.tg = m.aim(this, f); return; } if (tg === 'spored') { f.intent.tg = this.ripe().map(h => h.uid); return; }
      const guard = P.filter(h => h.st.taunt); const w = h => { if (guard.length) return guard.includes(h) ? 1 : 0; if (tg === 'weak') return h === P.reduce((a, b) => a.hp < b.hp ? a : b) ? 1 : 0; if (tg === 'back') return h === P[P.length - 1] ? 1 : 0; return m.ranged ? 3 : /* 近戰打不到最後一個人，要前面剩不到兩個人站著才打得到 */ [5, 3, vis.length > 2 || !vis.length ? 0 : 1][Math.min(2, H.indexOf(h))]; };
      if (tg === 'two') { f.intent.tg = this.rng.shuffle(P).slice(0, 2).map(h => h.uid); if (guard.length && !f.intent.tg.includes(guard[0].uid)) f.intent.tg[0] = guard[0].uid; return; }
      f.intent.tg = [this.rng.weighted(P, w).uid];
    }
    retarget() { for (const f of this.live()) { if (!f.intent) continue; const m = f.intent.m; if (m.aim) { this.aim(f); continue; } if (['self', 'allies', 'ally', 'all', 'spored'].includes(m.tg)) { if (m.tg === 'all' || m.tg === 'spored') this.aim(f); continue; } const t = f.intent.tg.map(id => this.get(id)); const guard = this.up().find(h => h.st.taunt); if (t.some(h => !h || h.down || (h.st.hidden && this.up().some(x => !x.st.hidden))) || (guard && !t.includes(guard))) this.aim(f); } this.ev('intents', {}); }
    /* ---------- 換位置 ----------
       英雄的 i 就是站位，0 是最前面；C.heroes 一直照站位排。敵人瞄準的是位置：換了人，就改打站到那裡的人（盯著「最虛弱」「身上有孢子」「正在嘲諷」的例外，那是認人的）。
       花 1 個行動點走一格，敏捷 17 以上一次可以走兩格。還沒做別的事之前可以反悔：走回原本的位置就退點數，所以花多少是看離原本的位置多遠 */
    steps(u) { return this.q(u, 'steps', u.stats.dex >= 17 ? 2 : 1); }
    moveCost(u, to) { const v = this.mv && this.mv.u === u.uid ? this.mv : { at: u.i, paid: 0 }; return Math.ceil(Math.abs(to - v.at) / this.steps(u)) - v.paid; }
    moveWhy(u, to) { if (this.phase !== 'player') return '還沒輪到你'; if (!u || u.side !== 'hero' || !(to >= 0 && to < this.heroes.length) || to !== Math.floor(to)) return '不能站在那裡'; if (u.down) return '倒下了'; if (to === u.i) return '已經站在這裡了'; if (u.st.stun) return '暈眩中'; for (const k in u.st) { const L = G.get('status', k).lock; if (L) return L; } return this.moveCost(u, to) > u.acts ? '沒有行動點' : ''; }
    /* 不動 rng。事件 move { u, from, to, order 從前到後的 uid, back 是走回原位退了點數, acts 剩下的行動點 } */
    move(u, to) {
      if (this.moveWhy(u, to)) return false; const n = this.moveCost(u, to), from = u.i, old = this.heroes; if (!this.mv || this.mv.u !== u.uid) this.mv = { u: u.uid, at: from, paid: 0 }; u.acts -= n; this.mv = { u: u.uid, at: this.mv.at, paid: this.mv.paid + n };
      const L = old.filter(h => h !== u); L.splice(to, 0, u); this.heroes = L; L.forEach((h, i) => { h.i = i; });
      const hid = this.up().some(h => !h.st.hidden), ok = h => !h.down && !(hid && h.st.hidden);
      for (const f of this.live()) { const it = f.intent, k = it && (it.m.tg || 'one'); if (!['one', 'two', 'back'].includes(k)) continue; const T = []; for (const id of it.tg) { const p = old.findIndex(h => h.uid === id), o = old[p], h = L[p]; T.push(!o || o.st.taunt || !ok(h) || T.includes(h.uid) ? id : h.uid); } it.tg = T.filter((id, i) => T.indexOf(id) === i); }
      this.ev('move', { u: u.uid, from, to, order: L.map(h => h.uid), back: n < 0 ? 1 : 0, acts: u.acts }); this.ev('intents', {}); return true;
    }
    /* 攤開的敵方攻擊結果 */
    foeRoll(f) { const it = f.intent; return G.clamp(it.face + it.plus + this.q(f, 'die', 0), 1, 40); }
    /* 如果現在就結束回合，敵人每一下會打出多少：在複製的戰局裡真的走一遍敵方回合，前一個敵人造成的狀態、每回合只算一次的減傷都會算進去。
       rea 是 { 英雄 uid: 應對的 id }，想看換一種應對會怎樣時才給。回傳 [{ u 誰打的, o 本來瞄準誰, id 實際打到誰, n 傷害（還沒扣護盾）, hit, crit }]，交給 intentInfo 的第二個參數。畫面用這個；機器人要試算很多次，用不帶第二個參數的快速版 */
    foresee(rea) {
      return this.phase !== 'player' ? null : this.dry(c => { const T = c.tap = []; T.re = []; for (const id in rea) c.get(id).mem.rea = rea[id]; c.rng.s = this.rng.s; c.ev = (t, d) => { if (t === 'react') T.re.push(d); }; c.endTurn(); return T; });
    }
    /* h 擺這種應對的話，這回合會觸發幾次（n）、每個敵人各幾次（by）、挨多少（inc，沒扣護盾）。畫面用這個，和實際一樣；reactInfo 是機器人試算用的快速版 */
    reactSee(h, id) { const T = this.foresee({ [h.uid]: id }); if (!T) return this.reactInfo(h, id); const by = {}, L = T.re.filter(e => e.u === h.uid); for (const e of L) by[e.tg] = (by[e.tg] || 0) + 1; return { n: L.length, by, inc: G.sum(T.filter(x => x.id === h.uid).map(x => x.n)) }; }
    /* 在複製的戰局裡試一次，不留下任何痕跡（連編號都還回去） */
    dry(fn) { const id = UID; try { return fn(this.clone()); } finally { UID = id; } }
    /* tg 每一項的 list 是每一下的傷害，dmg 是加總。idle：輪不到牠出手（先被流血、反擊打倒，或受魅惑去打自己人） */
    intentInfo(f, tap) {
      const it = f.intent; if (!it) return null; const m = it.m, r = { name: m.name, kind: m.kind || (m.d ? 'attack' : 'buff'), face: it.face, roll: this.foeRoll(f), atk: this.atkBonus(f), vs: m.vs || (m.d ? 'ac' : null), stunned: !!f.st.stun, adds: this.addsOf(m, f), tg: [] };
      const mine = tap && tap.filter(x => x.u === f.uid), go = mine && mine.length ? [...new Set(mine.map(x => x.o))] /* 前一個敵人打倒了原本的目標，牠就會改打別人 */ : it.tg; if (m.d && mine && !mine.length) r.idle = true;
      if (m.d) for (const id of go) {
        const h0 = this.get(id); if (!h0 || h0.down) continue; const L = (mine || []).filter(x => x.o === id); let h = L.length ? this.get(L[0].id) : this.fire('foeTarget', { u: f, t: h0, m }).t; const o = this.outcome(f, h, m, r.roll, it.face); let list;
        if (L.length) { list = L.map(x => x.n); o.hit = L.some(x => x.hit); o.crit = L.some(x => x.crit); } else { const k = o.hit ? (o.crit ? 1.5 : 1) : m.half && !h.st.evade ? .5 : 0; list = Array.from({ length: m.hits || 1 }, (_, i) => k ? Math.round(this.dmgCalc(f, h, this.foeDmg(it, i, h0) * f.dk * k, m.type || 'blunt', { move: m, again: i > 0 })) : 0); }
        r.tg.push({ id: h.uid, def: o.def, hit: o.hit, crit: o.crit, dmg: G.sum(list), hits: list.length, list });
      } else for (const id of it.tg) { const h = this.get(id); if (!h || h.down) continue; const o = this.outcome(f, h, m, r.roll, it.face); r.tg.push({ id, def: o.def, hit: m.vs ? o.hit : true, dmg: 0 }); }
      /* shut：這個人現在擋得住附加的狀態（例如有護盾就種不進孢子）。reap：照現在的樣子會拔走幾層菇 */
      if (m.addIf) for (const t of r.tg) { const h = this.get(t.id); if (!m.addIf(this, h, Math.max(0, t.dmg - h.block))) t.shut = 1; } if (m.tg === 'spored') r.reap = G.sum(r.tg.map(t => t.shut ? 0 : this.get(t.id).st.spore || 0));
      /* chase：認人，換位置甩不掉。near：近戰，打不到站最後面的人 */
      const one = !m.tg || m.tg === 'one'; if (m.tg === 'weak' || m.tg === 'spored' || m.aim || r.tg.some(t => this.get(t.id).st.taunt)) r.chase = 1; if (one && !m.ranged && m.d) r.near = 1;
      return r;
    }
    outcome(f, h, m, roll, face) { const def = this.defense(h, m.vs || 'ac'), crit = face >= this.q(f, 'crit', 20), tot = roll + this.atkBonus(f); /* sure：不擲命中，一定打到，也不會重擊 */ if (m.sure) return { def, crit: false, hit: !h.st.evade }; return { def, crit: crit && !h.st.evade, hit: !h.st.evade && (crit || (face > 1 && tot >= def)) }; }

    /* ---------- 骰子操作 ---------- */
    val(d, u) { return G.clamp(d.face + d.plus + (u ? this.q(u, 'val', 0) : 0), 1, 40); }
    free() { return this.dice.filter(d => !d.used && !d.stolenBy); }
    usable(d) { return !d.used && !d.stolenBy && !d.st.web && !d.st.stone; }
    setFace(d, v, flip) { const o = d.face; if (!flip) delete d.st.veil; /* 改成一個講明的點數，就等於翻開了 */ d.face = G.clamp(Math.round(v), 1, 20); this.ev('dieFace', { id: d.id, face: d.face, from: o, flip }); this.fire('dieChanged', { die: d, from: o }); return d; }
    flip(d) { if (d.st.frozen) { this.ev('text', { die: d.id, s: '凍結' }); return d; } return this.setFace(d, 21 - d.face, 1); }
    boost(d, n) { if (!n) return; if (d.st.frozen) return void this.ev('text', { die: d.id, s: '凍結' }); d.plus += n; this.ev('dieFace', { id: d.id, face: d.face, plus: d.plus }); }
    /* 重擲這顆骰子要花多少靈感；pre 表示只是詢問，不消耗免費次數 */
    rerollCost(d, pre) { if (G.get('die', d.type).free && this.flags.lucky !== this.round) { if (!pre) this.flags.lucky = this.round; return 0; } return this.fire('rerollCost', { n: 1, die: d, pre: !!pre }).n; }
    reroll(d, free) { if (!d || !this.usable(d) || d.st.frozen) return false; this.mv = null; if (!free) { if (this.run.insp < this.rerollCost(d, true)) return false; this.run.insp -= this.rerollCost(d); } const o = d.face; this.tumble(d); this.fire('dieRoll', { die: d, re: true }); this.fire('reroll', { die: d, from: o }); this.ev('reroll', { id: d.id, face: d.face }); return true; }
    /* 敵人對我方骰子的干擾：web 沾黏、stone 石化、frozen 凍結（定石骰免疫） */
    dieSt(d, id, v) { if (!d || d.used || G.get('die', d.type).solid) return false; const e = this.fire('dieHex', { die: d, id, v: v == null ? 1 : v, stop: false }); if (e.stop) return false; d.st[id] = e.v; this.ev('dieSt', { id: d.id, st: id }); return true; }
    fresh(d) { return !!d.back && d.back === this.round && !d.used && !d.stolenBy; }
    steal(f, d) { if (!d || d.used || d.stolenBy || this.fresh(d) || G.get('die', d.type).solid) return false; d.stolenBy = f.uid; this.ev('dieSteal', { id: d.id, u: f.uid }); return true; }
    /* 手一鬆，搶走的骰子全部還回來：偷的人倒下、骨手碎掉時。
       玩家已經結束回合才還回來的（dieBack 帶 next:1），帶著原本的點數留到下一回合，算多出來的一顆臨時骰，那一回合也不會再被搶 */
    unhand(f) { for (const d of this.dice) if (d.stolenBy === f.uid) { d.stolenBy = null; if (this.late) d.back = this.round + 1; this.ev('dieBack', { id: d.id, u: f.uid, next: this.late ? 1 : 0 }); this.fire('dieBack', { die: d, u: f }); } }
    /* 守過夜的這一層，骨兵倒下就安靜躺好（die 事件會帶 laid:1） */
    laid(f) { return f.def.reform && G.Run.vigil(this.run) ? 1 : 0; }
    foeDie(f, n) { if (!f || !f.intent || f.dead) return; if (f.boss && n < 0) n = Math.ceil(n * .7); f.intent.plus += n; this.ev('foeDie', { u: f.uid, n }); this.ev('intents', {}); }
    setFoeDie(f, face) { if (!f || !f.intent || f.dead) return; if (f.boss && face < f.intent.face) face = Math.round((face + f.intent.face) / 2); f.intent.face = G.clamp(face, 1, 20); this.ev('foeDie', { u: f.uid, set: face }); this.ev('intents', {}); }

    /* ---------- 使用技能 ---------- */
    skillP(s) { const L = s.def.lv || [{}]; return Object.assign({}, L[0], ...L.slice(1, s.lv)); }
    /* 花費與次數：lv 裡寫了同名欄位（acts、res、cd、uses、perTurn、hpCost）就以該級為準 */
    lf(s, k, z) { const v = this.skillP(s)[k]; return v != null ? v : s.def[k] != null ? s.def[k] : z; }
    /* res2 是第二種資源；應對（react）的 res2 是每次觸發花幾點 */
    cost(h, s) { return this.fire('skillCost', { u: h, s, res: this.lf(s, 'res', 0), res2: this.lf(s, 'res2', 0), acts: this.lf(s, 'acts', 1), hp: this.lf(s, 'hpCost', 0), dice: s.def.die == null ? 1 : s.def.die }); }
    /* 還有沒有招式能用。換應對不算，它隨時都能換 */
    ready(h) { return h.skills.some(s => !s.def.react && !this.why(h, s)); }
    /* 照敵人現在的預告，h 選了這種應對（id，不一定是現在選的）會怎麼樣：n 觸發幾次、by 每個敵人各幾次、inc 他大約會掉多少血（沒扣護盾）、left 不屈剩幾點、out 打出去或存起來的傷害。不動 rng */
    reactInfo(h, id) {
      const s = h.skills.find(k => k.id === id && k.def.react), r = { n: 0, by: {}, inc: 0, left: h.res2, out: 0 }, q = s && this.cost(h, s), p = s && this.skillP(s), L = this.blows(h); let c = s ? q.res2 : 0;
      L.forEach((x, i) => { r.left = Math.min(h.resMax2, r.left + 1); let d = x.dmg; if (s && r.left >= c && (d > 0 || s.def.miss) && !this.saves(h, s, c, r.left, d, L.slice(i + 1))) { r.left -= c; if (q.shell) c = this.lf(s, 'res2', 0); r.n++; r.by[x.f.uid] = (r.by[x.f.uid] || 0) + 1; r.out += s.def.worth(this, h, d, p); if (s.def.take) d *= s.def.take(p); } r.inc += d; });
      r.inc = Math.round(r.inc); return r;
    }
    /* 這回合會打到 h 的每一下，照出手順序。after 給了敵人，就只算排在牠後面的 */
    blows(h, after) { const L = [], F = this.live(); for (const f of after ? F.slice(F.indexOf(after) + 1) : F) { const m = f.intent && f.intent.m; if (!m || !m.d || f.st.stun || f.st.charm) continue; for (const t of this.intentInfo(f).tg) if (t.id === h.uid) for (const dmg of t.list) L.push({ f, dmg }); } return L; }
    /* 這一下先不應對：現在花掉的話，後面更重的那一下就不夠花（招式寫 heavy: 1 才會這樣挑） */
    saves(h, s, c, left, dmg, later) { if (!s.def.heavy) return false; let a = left - c, b = left; for (const x of later) { a = Math.min(h.resMax2, a + 1); b = Math.min(h.resMax2, b + 1); if (x.dmg > dmg * 1.15 && b >= c && a < c) return true; } return false; }
    /* 應對：點一下選好，再點一次取消，不花行動點也不用骰子。敵人打過來時由職業自己觸發。事件 stance { u, id }，id 空的就是取消 */
    stance(h, s) { h.mem.rea = h.mem.rea === s.id ? '' : s.id; this.ev('stance', { u: h.uid, id: h.mem.rea }); return true; }
    why(h, s) { if (h.down) return '倒下了'; if (s.def.react) return null; if (h.st.stun) return '暈眩中'; for (const k in h.st) { const L = G.get('status', k).lock; if (L) return L; } const c = this.cost(h, s), d = s.def, us = this.lf(s, 'uses', 0), pt = this.lf(s, 'perTurn', 0); if (s.cd > 0) return '冷卻 ' + s.cd + ' 回合'; if (us && s.uses >= this.q(h, 'uses', us)) return '本場已用盡'; if (pt && s.turn >= this.q(h, 'perTurn_' + d.id, pt)) return '本回合已用過'; if (c.acts > h.acts) return '沒有行動點'; if (this.lampy(h) ? c.res && c.res >= this.light() : c.res > h.res) return h.def.res.name + '不足'; if (c.res2 > h.res2) return h.def.res2.name + '不足'; if (c.hp && h.hp <= c.hp) return '生命不足'; if (d.can && !d.can(this, h, s)) return d.canText || '條件不足'; if (h.st.silence && d.kind === 'spell') return '被沉默'; if ((d.die !== 0 || d.target === 'die') && !this.dice.some(x => this.dieOk(h, s, x))) return '沒有合適的骰子'; return null; }
    dieOk(h, s, d) { if (!this.usable(d)) return false; const n = s.def.need, v = this.val(d, h); if (s.def.target === 'die' && d.st.frozen && s.def.changesDie) return false; if (d.st.veil && (n || s.def.dieOk)) return false; /* 蓋著的不知道點數，挑點數的招式用不了 */ if (n) { if (n.min && v < n.min) return false; if (n.max && d.face > n.max) return false; if (n.odd && !(d.face & 1)) return false; if (n.even && d.face & 1) return false; } return !(s.def.dieOk && !s.def.dieOk(this, h, d)); }
    targets(h, s) {
      const t = s.def.target || 'foe'; if (t === 'foe') { const L = this.live(); const front = L.some(f => f.row === 0 && !f.st.phased); const taunt = L.filter(f => f.st.taunt); let R = L.filter(f => !(this.melee(s) && f.row === 1 && front && !this.q(h, 'reach', 0))); const tt = R.filter(f => taunt.includes(f)); return tt.length ? tt : R; }
      if (t === 'ally') return s.def.dead ? this.heroes.filter(x => x.down) : this.up(); if (t === 'other') return this.up().filter(x => x !== h); if (t === 'foes') { const L = this.live(), F = this.melee(s) ? L.filter(f => f.row === 0) : []; return F.length ? F : L; } if (t === 'die') return this.dice.filter(d => this.dieOk(h, s, d)); return [h];
    }
    melee(s) { return s.def.reach === 'melee'; }
    act(h, si, dieId, tid, x) {
      const s = h.skills[si], d = s.def; if (this.phase !== 'player' || this.why(h, s)) return false; if (d.react) return this.stance(h, s); const die = d.die === 0 && d.target !== 'die' ? null : this.dice.find(q => q.id === dieId); if (d.die !== 0 || d.target === 'die') { if (!die || !this.dieOk(h, s, die)) return false; }
      let tg = null; if (d.target === 'foe' || d.target === 'ally' || d.target === 'other') { tg = this.get(tid); if (!tg || !this.targets(h, s).includes(tg)) return false; }
      this.mv = null; const c = this.cost(h, s); h.acts -= c.acts; if (c.res) this.gain(h, -c.res); if (c.res2) this.gain(h, -c.res2, 2); const cd = this.lf(s, 'cd', 0); if (cd) s.cd = Math.max(0, this.q(h, 'cd', cd)) + 1; s.uses++; s.turn = (s.turn || 0) + 1; const p = this.skillP(s);
      const a = { src: h, u: h, s, skill: d, p, die, face: die ? die.face : 0, tgt: tg, x, cost: c, paid: c.res, paid2: c.res2 }; a.val = die ? this.val(die, h) : 0; if (die && d.invert) { a.face = 21 - die.face; a.val = a.face + die.plus + this.q(h, 'val', 0); }
      const uses = die && d.die !== 0 && !d.keepDie; if (uses) { this.flags.used++; h.usedTurn++; a.order = this.flags.used; this.fire('dieUse', { u: h, die, a }); die.used = true; }
      this.ev('act', { src: h.uid, skill: d.id, anim: d.anim || 'attack', fx: d.fx, tg: tg ? [tg.uid] : d.target === 'foes' ? this.targets(h, s).map(f => f.uid) : d.target === 'allies' ? this.up().map(f => f.uid) : [h.uid], die: die && die.id, uses, val: a.val, name: d.name, paid: { acts: c.acts, res: c.res, res2: c.res2 }, acts: h.acts }); if (c.hp) this.lose(h, c.hp, '代價');
      d.use(this, a, p); if (uses) { const T = G.get('die', die.type); if (T.used) T.used(this, a, die); this.fire('dieUsed', { u: h, die, a }); } this.fire('afterAct', a); if (h.st.hidden && (d.vs || d.offense) && !d.keepHidden) this.clear(h, 'hidden'); this.acted++; this.cleanup(); this.checkEnd(); return true;
    }
    /* 戰鬥中使用消耗品：每回合一次，不花行動點 */
    itemWhy(id) { const d = G.get('item', id); if (!d.battle) return '戰鬥中無法使用'; if (this.phase !== 'player') return '還沒輪到你'; if ((this.flags.items || 0) >= this.q(null, 'itemsPerRound', 1)) return '本回合已用過道具'; if (d.can && !d.can(this)) return d.canText || '現在用不到'; return null; }
    itemTargets(id) { const t = G.get('item', id).target; return t === 'foe' ? this.live() : t === 'ally' ? this.up() : t === 'down' ? this.heroes.filter(h => h.down) : t === 'die' ? this.dice.filter(d => this.usable(d)) : []; }
    useItem(i, tid) {
      const id = this.run.items[i]; if (!id || this.itemWhy(id)) return false; const d = G.get('item', id); let t = null; if (['foe', 'ally', 'down', 'die'].includes(d.target)) { t = this.itemTargets(id).find(x => (x.uid || x.id) === tid); if (!t) return false; } this.mv = null; this.run.items.splice(i, 1); this.flags.items = (this.flags.items || 0) + 1; this.ev('item', { id, tg: d.target === 'foes' ? this.live().map(f => f.uid) : d.target === 'allies' ? this.up().map(h => h.uid) : t && t.uid ? [t.uid] : [], die: d.target === 'die' ? tid : null, fx: d.fx });
      d.battle(this, t); this.fire('itemUsed', { id, t }); this.cleanup(); this.checkEnd(); return true;
    }
    /* 攻擊檢定＋傷害。o:{d,type,vs,stat,mul,noGraze} */
    strike(a, t, o) {
      o = o || {}; if (!t || t.dead || t.down) return { hit: false, dmg: 0 }; const s = a.skill, u = a.src, p = a.p || {}, vs = o.vs || s.vs || 'ac', stat = o.stat || s.stat || u.def.main, type = o.type || p.type || s.type || 'slash', D = o.d || p.d || s.d; const r = { t, vs, crit: false, hit: false, dmg: 0, a }; const K = this.silent ? null : this.led(u, t, vs);
      const A = { u, t, a, plus: 0, crit: this.critAt(u, a), force: null }, e = K ? this.trace('attack', A, { plus: K.hit }) : this.fire('attack', A); const tot = a.val + e.plus + this.atkBonus(u, stat, K && K.hit); r.total = tot; r.def = this.defense(t, vs); const auto = s.auto || o.auto;
      if (t.st.evade && !auto) { this.stack(t, 'evade', -1); r.dodge = true; } else { r.crit = !auto && !e.noCrit && (a.face >= e.crit || e.force === 'crit'); r.hit = auto || r.crit || (a.face > 1 && tot >= r.def) || e.force === 'hit'; }
      this.flags.hitBy[t.uid] = this.flags.hitBy[t.uid] || []; r.first = !this.flags.hitBy[t.uid].length; r.ally = this.flags.hitBy[t.uid].some(x => x !== u.uid); if (!this.flags.hitBy[t.uid].includes(u.uid)) this.flags.hitBy[t.uid].push(u.uid);
      let base = 0, dr = 0, dm = 0; if (D) { dr = this.roll(D); dm = s.noMod || o.noMod ? 0 : Math.max(0, this.mod(u, stat)); base = dr + (o.flat || 0) + dm; } const T = a.die && G.get('die', a.die.type), pm = s.pmul ? s.pmul(this, a, t) : 1; const again = (a.got || []).includes(t.uid); const X = { u, t, a, r, base, once: 0, mul: (o.mul || 1) * pm, type }, x = K ? this.trace('strike', X, { base: K.base, once: again ? [] : K.base, mul: K.mul }) : this.fire('strike', X); r.type = x.type; const sum = () => x.base + (again ? 0 : x.once), b0 = sum(); if (T && T.hit && r.hit) T.hit(this, a, a.die, t, x); let mul = x.mul; base = sum(); if (K && base !== b0) K.base.push({ n: T.name, v: base - b0, c: T.c });
      const miss = r.hit ? 0 : this.missK(u, s.half || o.half); if (r.crit) { mul *= this.q(u, 'critMul', 2); this.stats.crits++; } else if (r.dodge) mul = 0; else if (miss) mul *= miss; const edge = r.hit && !r.crit ? this.edge(a, auto) : 1; mul *= edge; r.kind = r.crit ? 'crit' : r.hit ? 'hit' : r.dodge ? 'miss' : (s.half || o.half) ? 'half' : 'graze'; this.ev('atk', { src: u.uid, tg: t.uid, res: r.kind, dodge: !!r.dodge, total: tot, def: r.def, vs, K });
      if (K) { if (pm !== 1) K.mul.unshift({ n: s.name, i: s.icon, v: pm }); if (o.mul && o.mul !== 1) K.mul.unshift({ n: '餘波', v: o.mul }); if (r.crit) K.mul.push({ n: '重擊', i: 'star', c: '#ffd35a', v: this.q(u, 'critMul', 2) }); else if (miss) K.mul.push({ n: s.half || o.half ? '半傷' : '擦傷', c: '#b8b0a8', v: miss }); else if (edge !== 1) K.mul.push({ n: `骰子 ${G.clamp(a.val, 1, 20)} 點`, i: 'dice', v: edge }); Object.assign(K, { D, roll: dr, mod: dm, stat, type: r.type, face: a.face, val: a.val, bon: tot - a.val, total: tot, def: r.def, res: r.kind, dodge: !!r.dodge, auto: !!auto, half: !!(s.half || o.half), need: e.force === 'hit' ? 1 : null, crit: e.noCrit ? 99 : e.crit }); }
      if (D && mul > 0) { const out = this.tap ? { t: t.uid } : null; r.dmg = this.damage(u, t, base * mul, r.type, { a, r, crit: r.crit, graze: miss, K, out }); if (out) this.tap.push(out); } if (r.crit) this.fire('crit', { u, t, a, r }); this.fire(r.hit ? 'hit' : 'missed', { u, t, a, r }); return r;
    }
    /* 打中以後，點數越高越痛：每高 1 點，傷害多 EDGE；PIVOT 點剛好是寫在招式上的傷害。【逆勢】的招式 1 點當 20 點，所以是越低越痛。
       重擊另有倍率，必定命中和不用骰子的招式不看點數，都不算在內 */
    edge(a, auto) { return a.die && !auto ? 1 + Combat.EDGE * (G.clamp(a.val, 1, 20) - Combat.PIVOT) : 1; }
    /* 沒命中時仍造成的傷害比例：一般是擦傷 30%，「成功者減半」的招式是 50% */
    missK(u, half) { return half ? this.q(u, 'half', .5) : this.q(u, 'graze', .3); }
    roll(D) { let n = D[2] || 0; for (let i = 0; i < D[0]; i++) n += this.rng.die(D[1]); return n; }
    avg(D) { return D[0] * (D[1] + 1) / 2 + (D[2] || 0); }
    /* 碎光共鳴：第 8 回合起，雙方造成的傷害每回合 +15%。讓拖太久的戰鬥自然收尾 */
    reso() { return Math.max(0, this.round - 7) * .15; }
    /* 傷害修正（預覽與實際共用，hook 不可有副作用）。
       加傷害全遊戲一條規則：「傷害 +N」一招對每個敵人只加一次，寫進 add（要跟著重擊加倍的，在 strike 裡寫進 once）；說明寫「每一擊」的才每一下都加，寫進 each（strike 裡是 base）。o.again＝這一招已經打中過這個目標 */
    dmgCalc(u, t, n, type, o, K) { const E = { u, t, n, type, o: o || {}, add: 0, each: 0, mul: 1 }, again = o && o.again, e = K ? this.trace('dmg', E, { add: again ? [] : K.add, each: K.add, mul: K.fin }) : this.fire('dmg', E); let k = e.mul; const d = t.def, w = t.side === 'foe' && (d.weak || []).includes(type), z = t.side === 'foe' && (d.resist || []).includes(type); if (u) k *= 1 + this.reso(); if (w) k *= 1.5; if (z) k *= .5; if (K) { if (u && this.reso()) K.fin.push({ n: '碎光共鳴', v: 1 + this.reso() }); if (w) K.fin.push({ n: '弱點', i: 'target', c: '#ffb04a', v: 1.5 }); if (z) K.fin.push({ n: '抗性', i: 'shield', c: '#9aa8b8', v: .5 }); } return Math.max(0, (e.n + ((again ? 0 : e.add) + e.each) * (o && o.graze || 1)) * k); }
    damage(u, t, n, type, o) {
      o = o || {}; if (t.dead || t.down) return 0; const K = o.K; if (o.a && !o.dot) { const got = o.a.got = o.a.got || []; o.again = got.includes(t.uid); if (!o.again) got.push(t.uid); } n = Math.round(/* exact：數字已經定了，不再加減（如數奉還） */ o.exact ? n : this.dmgCalc(u, t, n, type, o, K)); const W = { u, t, n, type, o, pierce: !!o.pierce }, e = K ? this.trace('damaged', W, { n: K.post }) : this.fire('damaged', W); n = Math.max(t.def.prop ? 1 : 0, Math.round(e.n)); if (o.out) o.out.n = n; let bl = 0; if (t.block > 0 && !e.pierce) { bl = Math.min(t.block, n); t.block -= bl; } const hpBefore = t.hp; t.hp = Math.max(this.keep === t.uid ? 1 : 0, t.hp - (n - bl)); const real = hpBefore - t.hp;
      if (t.side === 'foe') { this.stats.dealt += real; if (n - bl > (this.stats.best || 0)) { this.stats.best = n - bl; this.stats.bestBy = u && u.uid; } } else this.stats.taken += real; const d = t.def; this.ev('dmg', { src: u && u.uid, tg: t.uid, n: n - bl, bl, type, hp: t.hp, block: t.block, crit: o.crit, dot: o.dot, weak: t.side === 'foe' && (d.weak || []).includes(type), resist: t.side === 'foe' && (d.resist || []).includes(type), K });
      if (real > 0) this.fire('hurt', { u, t, n: real, type, o }); if (t.hp <= 0) { this.lastType = type; this.kill(t, u); } return n - bl;
    }
    lose(t, n, why) { n = Math.round(n); t.hp = Math.max(1, t.hp - n); this.ev('dmg', { tg: t.uid, n, bl: 0, type: 'shadow', hp: t.hp, block: t.block, cost: true }); this.fire('hurt', { u: null, t, n, type: 'cost', o: { cost: true } }); }
    kill(t, u) {
      if (t.dead || t.down) return; if (t.def.prop) return this.drop(t, 'handBreak'); const e = this.fire('lethal', { t, u, save: false }); if (e.save) return; t.hp = 0;
      if (t.side === 'foe') { t.dead = true; this.kills++; this.unhand(t); this.ev('die', { u: t.uid, laid: this.laid(t) }); this.fire('death', { t, u }); this.src = this.src.filter(s => s.owner !== t); this.idx = null; if (t.boss) this.fall(t); } else { t.down = true; t.st = {}; t.block = 0; t.acts = 0; this.stats.falls++; this.ev('down', { u: t.uid }); this.fire('heroDown', { t, u }); }
    }
    /* 首領倒下時，在場的僕從一起碎裂：決戰就結束在最後一擊，不必再花一回合收拾 */
    fall(t) { this.sweep(t); for (const f of this.live()) if (!f.boss) { f.hp = 0; f.dead = true; this.src = this.src.filter(s => s.owner !== f); this.ev('die', { u: f.uid, by: t.uid, laid: this.laid(f) }); } this.idx = null; }
    /* 骨手：by 從地上伸出一隻手，抓住 d。它就是搶骰子的人（stolenBy），所以沒打碎時骰子會留到下一回合。
       事件：summon { u, hand } → dieSteal { id, u } → handRise { u, by, id, first }；
       打碎 handBreak { u, id, next } → dieBack → die { u, hand }；自己鬆開是 handOpen，抓它的人倒下是 handFall */
    grab(by, d) { const f = this.spawn({ id: 'bonehand' }, [0, 1, 2, 3, 4, 5].find(s => !this.live().some(x => x.slot === s))); f.summoned = true; f.mem.by = by.uid; this.ev('summon', { u: f.uid, hand: 1 }); this.steal(f, d); this.ev('handRise', { u: f.uid, by: by.uid, id: d.id, first: by.mem.hands ? 0 : 1 }); by.mem.hands = (by.mem.hands || 0) + 1; return f; }
    /* 戰鬥中吃掉燈火：當場變暗，跨過 85、60 時傷害加成馬上跟著變。一場最多 20，也不會讓燈火低於 11，所以不會一場就熄。
       事件 light { n 扣多少（負數）, left 剩多少, dark 現在第幾段, was 原本第幾段, u 從誰身上燒掉的 } */
    dim(n, u) {
      const now = this.run.light - (this.lightLoss || 0); n = Math.min(Math.round(n), 20 - (this.dimmed || 0), now - 11); if (!(n > 0)) return 0;
      this.dimmed = (this.dimmed || 0) + n; this.lightLoss = (this.lightLoss || 0) + n; const was = this.dark; this.dark = Math.max(was, G.Run.darkAt(now - n)); this.lit(); this.ev('light', { n: -n, left: now - n, dark: this.dark, was, u: u && u.uid }); if (this.dark !== was) this.ev('intents', {}); return n;
    }
    /* 拿燈火當職業資源的人（class 的 res 寫 lamp: 1）。他沒有自己的一條資源，h.res 只是照抄現在的燈火，介面和機器人才讀得到 */
    lampy(h) { return !!(h.def.res && h.def.res.lamp); }
    light() { return this.run.light - (this.lightLoss || 0); }
    lit() { for (const h of this.heroes) if (this.lampy(h)) { h.res = Math.max(0, this.light()); h.resMax = this.run.lightMax || 100; } }
    /* 他自己燒掉或收回來的燈火。和 dim 分開算：不佔敵人一場最多吹掉 20 的額度，但至少留 1，燈不會被他燒熄。
       收回來的不會超過燈籠的上限。跨過 85、60、10 時，全隊的傷害馬上跟著變，變亮也算。
       事件 light：n 是負的時候 u 是燒燈的人；n 是正的時候 by 是收的人、soul 是被收走靈魂的怪物（沒有就是空的） */
    glow(n, h, soul) {
      const now = this.light(), was = this.dark, max = Math.max(now, this.run.lightMax || 100); n = Math.round(G.clamp(n, Math.min(0, 1 - now), max - now)); if (!n) return 0;
      this.lightLoss = (this.lightLoss || 0) - n; this.dark = G.Run.darkAt(now + n); this.lit(); this.ev('light', n < 0 ? { n, left: now + n, dark: this.dark, was, u: h.uid } : { n, left: now + n, dark: this.dark, was, by: h.uid, soul: soul && soul.uid });
      if (this.dark !== was) this.ev('intents', {}); if (n > 0) this.fire('gainRes', { u: h, n }); return n;
    }
    /* 手沒了：不算擊殺，不觸發倒下的效果 */
    drop(f, why, by) { f.dead = true; f.hp = 0; const d = this.dice.find(x => x.stolenBy === f.uid); this.ev(why, { u: f.uid, id: d && d.id, next: this.late ? 1 : 0, by: by && by.uid }); this.unhand(f); this.ev('die', { u: f.uid, hand: 1 }); this.src = this.src.filter(s => s.owner !== f); this.idx = null; }
    /* 守過夜：打瞌睡的衛兵自己躺下去睡，不算擊殺 */
    nap(f, by) { f.dead = true; f.hp = 0; f.st = {}; this.src = this.src.filter(s => s.owner !== f); this.idx = null; this.ev('die', { u: f.uid, by: by.uid, laid: 1 }); }
    sweep(by) { for (const f of this.live()) if (f.def.prop) this.drop(f, 'handFall', by); }
    cleanup() { if (this.live().some(f => f.intent && f.intent.tg.some(id => { const h = this.get(id); return !h || h.down; }))) this.retarget(); }
    heal(t, n, u) { if (!t || t.down) return 0; const e = this.fire('heal', { t, u, n }); n = Math.round(e.n); const o = t.hp; t.hp = Math.min(t.max, t.hp + n); const r = t.hp - o; if (t.side === 'hero') this.stats.healed += r; this.ev('heal', { tg: t.uid, n: r, hp: t.hp, src: u && u.uid }); this.fire('healed', { t, u, n: r, over: n - r }); return r; }
    revive(t, n) { if (!t.down) return; t.down = false; t.hp = Math.max(1, Math.round(n)); t.st = {}; t.acts = 0; t.mem.turn = {}; for (const s of t.skills) s.turn = 0; this.ev('revive', { u: t.uid, hp: t.hp }); }
    block(t, n, u) { if (!t || t.down || t.dead || t.def.prop) return; const e = this.fire('gainBlock', { t, u, n }); n = Math.round(e.n); if (n <= 0) return; t.block += n; this.ev('block', { tg: t.uid, n, block: t.block }); }
    /* k 是 2 就是第二種資源，事件也會帶 k: 2 */
    gain(u, n, k) { if (k === 2) { if (!u.def.res2) return; const o = u.res2; u.res2 = G.clamp(o + n, 0, u.resMax2); if (u.res2 !== o) this.ev('res', { u: u.uid, k: 2, n: u.res2 - o, v: u.res2 }); return; } if (!u.def.res) return; if (this.lampy(u)) return this.glow(n, u); const o = u.res; u.res = G.clamp(u.res + n, 0, u.resMax); if (u.res !== o) { this.ev('res', { u: u.uid, n: u.res - o, v: u.res }); if (n > 0) this.fire('gainRes', { u, n: u.res - o }); } }
    /* ---------- 狀態 ---------- */
    stack(t, id, n, u) {
      if (!t || t.dead || t.down || t.def.prop) return false; const S = G.get('status', id); if (n > 0) { const e = this.fire('applyStatus', { t, id, n, u, S }); n = e.n; if (n <= 0) return false; if (S.bad && t.def.immune && t.def.immune.includes(id)) { this.ev('text', { u: t.uid, s: '免疫' }); return false; } if (t.boss && S.boss != null) { if (S.boss === 0) { if (id === 'stun') { this.foeDie(t, -8); } return false; } n = Math.max(1, Math.round(n * S.boss)); } }
      const o = t.st[id] || 0; let v = S.max ? Math.min(S.max, o + n) : o + n; if (S.dur && n > 0) v = Math.max(o, n); if (v <= 0) delete t.st[id]; else { t.st[id] = v; if (n > 0 && this.phase === 'enemy') (t.fresh = t.fresh || {})[id] = 1; } if ((t.st[id] || 0) !== o) { this.ev('status', { tg: t.uid, id, n: (t.st[id] || 0) - o, v: t.st[id] || 0 }); if (id === 'taunt' || id === 'hidden' || id === 'spore') this.retarget(); if (S.on && n > 0) S.on(this, t, v, n); if (['taunt', 'hidden', 'fear', 'chill', 'weak', 'shielded'].includes(id)) this.ev('intents', {}); } return true;
    }
    clear(t, id) { const n = t.st[id]; if (n) { delete t.st[id]; this.ev('status', { tg: t.uid, id, n: 0, v: 0 }); if (id === 'taunt' || id === 'hidden' || id === 'spore') this.retarget(); const S = G.get('status', id); if (S.off) S.off(this, t, n); } }
    cleanse(t, k) { const L = Object.keys(t.st).filter(s => G.get('status', s).bad); for (const s of L.slice(0, k || 99)) this.clear(t, s); return L.length; }

    /* ---------- 敵方回合 ---------- */
    endTurn() {
      if (this.phase !== 'player') return; this.late = 1; this.fire('turnEnd', {}); this.checkEnd(); if (this.phase === 'over') return; this.phase = 'enemy'; this.ev('enemyTurn', {}); for (const f of this.live()) f.block = f.st.fortify ? f.block : 0;
      for (const f of this.live()) { if (f.dead || this.phase === 'over') continue; this.foeAct(f); this.cleanup(); this.checkEnd(); if (this.phase === 'over') return; }
      if (!this.tap) this.endRound();
    }
    foeAct(f) {
      const it = f.intent; if (!it) return; if (f.st.stun) { this.ev('skip', { u: f.uid, why: '暈眩' }); this.stack(f, 'stun', -1); return; } if (f.st.bleed) { this.damage(null, f, f.st.bleed, 'slash', { dot: true, pierce: true }); this.stack(f, 'bleed', -Math.ceil(f.st.bleed / 3)); if (f.dead) return; }
      const m = it.m, roll = this.foeRoll(f), a = { src: f, u: f, skill: m, p: m, face: it.face, val: roll, foe: true, move: it.id }; a.tg = it.tg.map(id => this.get(id)).filter(h => h && !h.down); this.ev('foeAct', { src: f.uid, move: it.id, name: m.name, anim: m.anim || 'attack', fx: m.fx, tg: a.tg.map(h => h.uid), kind: m.kind || (m.d ? 'attack' : 'buff'), roll, type: m.type });
      if (f.st.charm && this.live().length > 1) { this.stack(f, 'charm', -1); const o = this.rng.pick(this.live().filter(x => x !== f)); this.ev('text', { u: f.uid, s: '受魅惑' }); if (m.d) { this.damage(f, o, this.foeDmg(it, 0, this.heroes[0]) * f.dk, m.type || 'blunt', { a }); } return; }
      this.fire('foeAct', { u: f, a }); if (m.d) { for (let k = 0; k < (m.hits || 1); k++) for (const h of a.tg) { if (f.dead) break; if (!h.down) this.foeHit(a, h, m, k); } } else if (m.adds) for (const h of a.tg) if (!m.vs || this.outcome(f, h, m, a.val, a.face).hit) this.afflict(f, h, m); if (m.use && !f.dead) m.use(this, f, a, m); this.fire('foeActed', { u: f, a });
    }
    /* 招式附加在英雄身上的狀態一律寫在 adds，由這裡套用，意圖上的圖示也讀同一份，所以不會標錯。值可以是數字，或依樓層算的 t => 1 + t；addIf(C, h, d) 回傳 false 就不附加，d 是這一下掉了多少血。
       有傷害的招式命中時附加；沒有傷害的，有寫 vs 就要過得了防禦，沒寫就一定中。不要在 on、use 裡另外對英雄 C.stack（rules3 會檢查） */
    addsOf(m, f) { const r = {}; for (const k in m.adds) { const v = m.adds[k]; r[k] = typeof v === 'function' ? v(this.tier) : v; } /* 傳入 f 就連詞綴每一下附加的一起算 */ const x = f && m.d && f.affix && G.get('affix', f.affix); if (x && x.adds) { const a = x.adds(this, f); for (const k in a) r[k] = (r[k] || 0) + a[k]; } return r; }
    afflict(f, h, m, d) { if (!m.adds || (m.addIf && !m.addIf(this, h, d))) return; const A = this.addsOf(m); for (const k in A) this.stack(h, k, A[k], f); }
    foeHit(a, h, m, k) {
      const f = a.src, h0 = h, out = this.tap ? {} : null, h1 = this.fire('foeTarget', { u: f, t: h, m }).t; if (h1 !== h) { this.ev('text', { u: h1.uid, s: '代受！', c: '#ffd35a' }); h = h1; } const o = this.outcome(f, h, m, a.val, a.face), pre = this.fire('foeStrike', { u: f, t: h, a, m, hit: o.hit, crit: o.crit }), ev = h.st.evade; let hit = pre.hit, crit = pre.crit && hit; if (ev) { this.stack(h, 'evade', -1); hit = crit = false; } const half = m.half && !ev; const K = this.silent ? null : this.led(f, h, m.vs || 'ac'), bon = this.atkBonus(f), res = crit ? 'crit' : hit ? 'hit' : half ? 'half' : 'miss'; if (K) { K.foe = 1; if (crit) K.mul.push({ n: '重擊', i: 'star', c: '#ffd35a', v: 1.5 }); if (!hit && half) K.mul.push({ n: '半傷', c: '#b8b0a8', v: .5 }); Object.assign(K, { D: m.d, type: m.type || 'blunt', face: a.face, val: a.val, bon, total: a.val + bon, def: o.def, res, dodge: !!ev, half, crit: 20 }); } this.ev('atk', { src: f.uid, tg: h.uid, res, dodge: !!ev, total: a.val + bon, def: o.def, vs: m.vs || 'ac', foe: true, K });
      if (hit || half) { const rv = this.foeDmg(f.intent, k, h0) * f.dk, n = rv * (crit ? 1.5 : 1) * (hit ? 1 : .5); if (K) K.roll = Math.round(rv * 10) / 10; const d = this.damage(f, h, n, m.type || 'blunt', { a, crit, move: m, K, out }); if (out) this.tap.push({ u: f.uid, o: h0.uid, id: h.uid, n: out.n || 0, hit, crit }); if (hit) { if (m.on && !h.down) m.on(this, f, h, d, m); this.afflict(f, h, m, d); this.fire('foeHit', { u: f, t: h, n: d, a, m, crit }); } } else if (out) this.tap.push({ u: f.uid, o: h0.uid, id: h.uid, n: 0, hit, crit }); if (!hit) this.fire('foeMiss', { u: f, t: h, a, m });
    }
    endRound() {
      for (const u of this.units()) { for (const id of Object.keys(u.st)) { const S = G.get('status', id); if (S.tick && u.st[id]) /* 前一種傷害可能引發治療，把後面這種清掉了 */ S.tick(this, u, u.st[id]); if (u.dead || u.down) break; } } if (this.checkEnd()) return; for (const u of this.units()) for (const id of Object.keys(u.st)) { const S = G.get('status', id); if (u.fresh && u.fresh[id]) { delete u.fresh[id]; if (S.dur) continue; } if (id === 'stun' && u.side === 'foe') continue; if (S.dur) this.stack(u, id, -1); else if (S.decay) this.stack(u, id, -Math.max(1, Math.ceil(u.st[id] * S.decay))); }
      this.fire('roundEnd', {}); if (this.checkEnd()) return; this.nextRound();
    }
    checkEnd() { if (this.phase === 'over') return true; if (!this.up().length) return this.finish(false); if (!this.army().length) { this.sweep(); return this.finish(true); } return false; }
    finish(win) { this.phase = 'over'; this.win = win; if (this.sim) return true; if (win) this.fire('victory', {}); for (const h of this.heroes) { h.ref.hp = h.down ? 0 : h.hp; h.ref.fell = h.down; } this.ev('end', { win }); return true; }

    /* ---------- 介面用預覽 ---------- */
    /* 這一招打在 t 身上最少、最多多少：在複製的戰局裡真的用一次，骰子全擲最小和全擲最大。所以額外的骰子、連打時狀態的變化都和實際一樣。用不出來時回傳 null */
    span(h, si, die, t, face) {
      if (die && die.st.veil && !face) { let r = null; for (let f = 1; f <= 20; f++) { const q = this.span(h, si, die, t, f); if (q) r = r ? { min: Math.min(r.min, q.min), max: Math.max(r.max, q.max), hits: Math.max(r.hits, q.hits) } : q; } return r; }
      const d = h.skills[si].def; if (!die && d.die !== 0) return null; const go = top => this.dry(c => { c.tap = []; c.keep = t.uid; /* 目標打不死，才量得到每一下 */ c.roll = D => D[0] * (top ? D[1] : 1) + (D[2] || 0); if (face) { const q = c.dice.find(x => x.id === die.id); q.face = face; delete q.st.veil; } return c.act(c.get(h.uid), si, die && die.id, t.uid) ? c.tap.filter(x => x.t === t.uid) : null; });
      const a = go(0), b = a && go(1); return b && { min: G.sum(a.map(x => x.n)), max: G.sum(b.map(x => x.n)), hits: b.length };
    }
    /* 蓋著的骰子：二十面都試過一遍，只說得出「幾點以上打得中」（反著用的招式是「幾點以下」，under）和傷害範圍，絕不看它真正的點數 */
    blind(h, si, die, t, K, quick) {
      const r = this.preview(h, si, null, t, K, 1), st = Object.assign({}, die.st); delete st.veil; const L = []; for (let f = 1; f <= 20; f++) L.push(this.preview(h, si, Object.assign({}, die, { face: f, st }), t, null, 1));
      const hit = L.map(x => !!x.hit), n = hit.filter(Boolean).length; r.veil = true; r.odds = n / 20; r.under = !!h.skills[si].def.invert; r.need = !n ? 21 : r.under ? hit.lastIndexOf(true) + 1 : hit.indexOf(true) + 1; r.dodge = L.every(x => x.dodge);
      const sp = quick || r.dodge ? null : this.span(h, si, die, t); if (sp) { r.min = sp.min; r.max = sp.max; } if (K) { K.need = r.need; K.under = r.under; K.res = null; if (sp) { K.min = r.min; K.max = r.max; K.veil = 1; } } return r;
    }
    /* 傳入 K（this.led 的帳本）時，順便填好每一項數字的來源。quick：只想知道打不打得中，傷害用估的 */
    preview(h, si, die, t, K, quick) {
      const s = h.skills[si], d = s.def, p = this.skillP(s), r = {}; if (!d.vs && !d.auto) return r; if (die && die.st.veil) return this.blind(h, si, die, t, K, quick); const face = die ? (d.invert ? 21 - die.face : die.face) : 0, a = { src: h, u: h, s, skill: d, p, die, face, tgt: t, val: die ? face + die.plus + this.q(h, 'val', 0) : 0, pre: true, order: this.flags.used + 1 }; const A = { u: h, t, a, plus: 0, crit: this.critAt(h, a), pre: true }, e = K ? this.trace('attack', A, { plus: K.hit }) : this.fire('attack', A); const bon = this.atkBonus(h, d.stat, K && K.hit) + e.plus, def = this.defense(t, d.vs || 'ac'); r.def = def; r.need = d.auto ? 1 : G.clamp(def - bon, 2, 20); r.critAt = d.auto || e.noCrit ? 99 : e.force === 'crit' ? 1 : e.crit; if (die) { r.crit = !d.auto && !e.noCrit && (face >= e.crit || e.force === 'crit'); r.hit = d.auto || r.crit || e.force === 'hit' || (face > 1 && a.val + bon >= def); r.total = a.val + bon; } const ev = d.auto ? 0 : t.st.evade || 0; if (ev && die && (p.d || d.d)) r.dodge = true;
      const D = p.d || d.d; if (D) { const sp = quick ? null : this.span(h, si, die, t), all = (typeof d.hits === 'function' ? d.hits(this, a, p) : p.hits || d.hits) || 1, hits = sp && sp.hits || Math.max(0, all - ev), m = d.noMod ? 0 : Math.max(0, this.mod(h, d.stat || h.def.main)); const pm = d.pmul ? d.pmul(this, a, t) : 1, X = { u: h, t, a, r: { hit: r.hit, crit: r.crit, ally: (this.flags.hitBy[t.uid] || []).some(q => q !== h.uid) }, base: 0, once: 0, mul: pm, type: p.type || d.type || 'slash', pre: true }, x = K ? this.trace('strike', X, { base: K.base, once: K.base, mul: K.mul }) : this.fire('strike', X); const T = die && G.get('die', die.type), b0 = x.base, o0 = x.once; if (T && T.hit && r.hit && T.pure) T.hit(this, a, die, t, x); if (K) { if (x.base !== b0) K.base.push({ n: T.name, v: x.base - b0, c: T.c }); if (x.once !== o0) K.base.push({ n: T.name, v: x.once - o0, c: T.c, once: true }); } const edge = r.hit && !r.crit ? this.edge(a, d.auto) : 1, k = x.mul * (r.crit ? this.q(h, 'critMul', 2) : r.hit === false ? this.missK(h, d.half) : edge); const O = { a, graze: r.hit === false ? this.missK(h, d.half) : 0 }, f = n => { const g = again => Math.round(this.dmgCalc(h, t, (n + m + x.base + (again ? 0 : x.once)) * k, x.type, Object.assign({ again }, O))); return hits ? g(false) + (hits > 1 ? g(true) * (hits - 1) : 0) : 0; }; if (K) { if (pm !== 1) K.mul.unshift({ n: d.name, i: d.icon, v: pm }); if (r.crit) K.mul.push({ n: '重擊', i: 'star', c: '#ffd35a', v: this.q(h, 'critMul', 2) }); else if (r.hit === false) K.mul.push({ n: d.half ? '半傷' : '擦傷', c: '#b8b0a8', v: this.missK(h, d.half) }); else if (edge !== 1) K.mul.push({ n: `骰子 ${G.clamp(a.val, 1, 20)} 點`, i: 'dice', v: edge }); this.dmgCalc(h, t, 0, x.type, O, K); if (hits > 1) for (const q of K.add) if (q.each) { q.v *= hits; q.n += ` ×${hits}`; } Object.assign(K, { D, mod: m, stat: d.stat || h.def.main, type: x.type, hits, k }); } r.min = f(D[0] + (D[2] || 0)); r.max = f(D[0] * D[1] + (D[2] || 0)); if (sp) { r.min = sp.min; r.max = sp.max; } r.hits = hits; if (hits) r.dodge = false; } if (r.dodge) r.hit = r.crit = false;
      if (K) Object.assign(K, { pre: true, auto: !!d.auto, half: !!d.half, face, val: a.val, bon, total: r.total, def, need: e.force === 'hit' ? 1 : r.need, crit: r.critAt, res: !die && d.die !== 0 ? null : r.dodge ? 'miss' : r.crit ? 'crit' : r.hit ? 'hit' : d.half ? 'half' : 'graze', dodge: !!r.dodge, min: r.min, max: r.max });
      return r;
    }
  }
  Combat.EDGE = .03; Combat.PIVOT = 13.5; G.Combat = Combat; G.statusHooks = {};
  /* 帳本上要寫的名字：職業寫被動的名稱、怪物寫特性的名稱，其餘寫自己的名稱 */
  G.srcName = (s, e) => { const d = s.def, o = s.owner; if (d === G.baseRules && e.a && e.a.die && G.dieHeat(e.a.die)) { const S = G.DIE_ST[e.a.die.st.molten ? 'molten' : 'hot']; return { n: S[0], i: 'flame', c: S[1] }; } if (d === G.diceRules) { const T = e.a && e.a.die && G.get('die', e.a.die.type); return { n: T ? T.name : '骰子', c: T && T.c }; } if (o && o.def === d) return o.side === 'hero' ? { n: d.passive[0], i: d.res.icon, c: d.res.c } : { n: d.trait ? d.trait[0] : d.name, i: 'skull', c: '#ff9a80' }; return { n: d.name || '其他', i: d.icon, c: d.c }; };
  /* 每場戰鬥開始前會檢查狀態數量，新增狀態時不必自己呼叫 */
  G.indexStatuses = function () { G.statusHooks = {}; G.statusN = G.all('status').length; for (const s of G.all('status')) for (const k in s.hooks || {}) (G.statusHooks[k] = G.statusHooks[k] || []).push(s.id); };
})(globalThis.G);
