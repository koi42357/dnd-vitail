/* 探索互動：把地圖上每一種實體都轉成「插圖＋文字＋選項」，介面與模擬機器人共用同一套流程
   G.Explore.scene(run,e) 取得場景；play(run,e,o,hi,roll,rng) 執行選項；battleFor / settle 處理戰鬥前後；G.Shop、G.Camp 為商人與營地 */
(function (G) {
  'use strict';
  const R = G.Run, P = G.Ev.prototype, CK = G.Check;
  /* flat：純粹的 d20（不吃加值），用於賭局 */
  const dc0 = CK.dc, mods0 = CK.mods; CK.dc = (run, c) => c.flat ? c.flat : dc0(run, c); CK.mods = (run, hi, c) => c.flat ? [] : mods0(run, hi, c);
  P.state = function (v) { this.ent.st = v; this.keepOpen = 1; }; P.keep = function () { this.keepOpen = 1; };
  /* 觸發陷阱：每位英雄各自豁免，成功則傷害減半 */
  P.spring = function (k) {
    const t = G.get('trap', this.ent.kind), run = this.run, st = { dex: 'dex', con: 'con', str: 'str', will: 'wis' }[t.save] || 'dex', dc = 10 + 2 * this.f, L = []; let bad = 0;
    run.party.forEach((h, i) => { if (h.hp <= 0) return; const c = G.get('class', h.cls), key = { dex: 'ref', con: 'fort', str: 'fort', will: 'will' }[t.save]; const v = this.rng.die(20) + G.mod5e(h.stats[st]) + ((c.saves || []).includes(key) || c.main === st ? 2 : 0); const ok = v >= dc; if (!ok) bad++; const s = h.scars, n = R.hurt(run, h, G.heroMaxHp(run, h) * t.dmg * (k || 1) * (run.woe === 'traps' ? G.BAL.woe.trapDmg : 1) * (ok ? .5 : 1), 'trap'); L.push(`${h.name} -${n}${ok ? '（閃開）' : ''}${h.scars > s ? '＋傷痕' : ''}`); });
    this.sprung = 1; run.stats.traps++; this.out('trap', L.join('、'), false); if (t.after && bad) this.next1(t.after); return t.hit;
  };

  const X = G.Explore = {
    FULL: .4,
    ev(run, e, rng) { const E = new G.Ev(run, rng, e); E.ent = e; return E; },
    /* 把實體轉成場景 */
    scene(run, e) {
      const f = Math.min(3, run.floor || 1);
      if (e.k === 'event' || (e.k === 'seal' && e.guard === 'puzzle')) { const d = G.get('event', e.ev), n = G.Event.node(d, e.node); return { kind: e.k, name: d.name, art: n.art || d.art, text: G.Event.text(n, run), ops: n.ops, def: d }; }
      if (e.k === 'chest') return { kind: 'chest', name: G.CHEST.name(e.kind), art: e.st === 'mimic' ? 'mimic' : G.CHEST.art(e.kind), text: G.CHEST.text(e), ops: G.CHEST.ops(run, e) };
      if (e.k === 'trap') { const t = G.get('trap', e.kind); return { kind: 'trap', name: t.name, art: t.art, text: t.seen, ops: t.ops, def: t }; }
      if (e.k === 'secret') { const s = G.SECRET[e.kind]; return { kind: 'secret', name: '密室', art: s.art, text: s.text, ops: [{ t: '收下', go: E => { s.go(E); return '牆在你們身後悄悄合攏。'; } }] }; }
      if (e.k === 'elite' || (e.k === 'seal' && e.guard === 'fight')) {
        const g = G.get('group', e.g), el = e.k === 'elite'; return { kind: e.k, name: el ? '菁英鎮守者' : '聖印守衛', art: e.fig, text: (g.text || g.name) + (el ? '\n牠胸口嵌著一塊碎光聖印。' : '\n碎光聖印就在牠們身後。'), ops: [
          { t: '正面迎戰', d: el ? '強敵。勝利得聖印與豐厚獎勵' : '勝利得聖印', go: E => { E.fight({ gid: e.g, elite: el, then: 'seal' }); return '你們擺開陣形，走進光裡。'; } },
          { t: '尋找破綻', d: '成功：先手突襲。失敗：遭到伏擊', check: { s: 'wis', dc: 1, tag: 'see' }, ok: E => { E.fight({ gid: e.g, elite: el, then: 'seal', ambush: 'hero' }); return `${E.name}抬起手。三、二、一。`; }, bad: E => { E.fight({ gid: e.g, elite: el, then: 'seal', ambush: 'foe' }); return '牠早就聞到你們了。'; } },
          { t: '設下陷阱引誘', d: '成功：敵人以 85% 生命開戰', check: { s: 'dex', dc: 2, tag: 'trap' }, ok: E => { E.next1('n_weakfoe'); E.fight({ gid: e.g, elite: el, then: 'seal' }); return '轟！天花板砸在牠們頭上。'; }, bad: E => { E.fight({ gid: e.g, elite: el, then: 'seal' }); return '陷阱「喀」一聲……沒了。'; } }] };
      }
      if (e.k === 'gate') { const id = X.BOSS[run.biome], b = G.get('monster', id), ok = run.seals >= 3; return { kind: 'gate', name: ok ? b.name : '首領之門', sub: ok ? b.title : '', art: ok ? (b.art || id) : 'p_gate', text: ok ? R.intro(run, b) : `門上有三個凹槽，亮了 ${run.seals} 個。\n菁英、機關與守衛各有一塊碎光聖印。`, ops: ok ? [{ t: '推開大門', d: '與本層首領決戰', go: E => { E.fight({ boss: id }); return '門後的光，比黑暗還冷。'; } }] : [] }; }
      return { kind: e.k, name: '', art: null, text: '', ops: [] };
    },
    /* 由生態域資料推導：各層有哪些生態域、各自的首領 */
    get BOSS() { return Object.fromEntries(G.all('biome').map(b => [b.id, b.boss])); },
    get BIO() { const L = [null]; for (const b of G.all('biome')) (L[b.tier] = L[b.tier] || []).push(b.id); return L; },
    /* 執行一個選項；回傳 E（text 敘述、log 變化、after 後續、keepOpen 是否重新開啟同一場景） */
    play(run, e, o, hi, roll, rng) { const E = X.ev(run, e, rng); if (hi != null) E.hi = hi; G.Event.pay(run, o, E); E.text = G.Event.resolve(run, o, roll, E); if (E.next) { e.node = E.next; E.keepOpen = 1; } if (!E.keepOpen) { e.done = 1; if (e.k === 'event') { run.stats.events++; (run.seen.evDone = run.seen.evDone || []).push(e.ev); } if (e.k === 'trap' && !E.sprung) run.stats.disarm = (run.stats.disarm || 0) + 1; } return E; },
    /* 踩中沒發現的陷阱 */
    trip(run, e, rng) { const E = X.ev(run, e, rng); E.text = E.spring(); e.seen = 1; e.done = 1; return E; },
    candle(run, e) { e.done = 1; const n = R.light(run, 30), h = R.healAll(run, .03); return { light: n, heal: h }; },
    /* 產生戰鬥：t 為事件的 fight 任務，或地圖上的怪物 */
    battleFor(run, t, rng) {
      let b; if (t.boss) b = R.makeBattle(run, rng, { boss: t.boss }); else if (t.mimic) { b = R.makeBattle(run, rng, { g: { id: 'mimic', m: ['mimic'], name: '寶箱怪', text: '箱子舔了舔嘴唇。' } }); b.pow = 1.35 * (1 + .62 * ((run.floor || 1) - 1)); } else if (t.gid) b = R.makeBattle(run, rng, { g: G.get('group', t.gid) }); else b = R.makeBattle(run, rng, { elite: !!t.elite, biome: t.biome });
      if (t.elite && !b.elite) { b.elite = 1; b.pow *= 1.1; } b.ambush = t.ambush || null; b.then = t.then || null; b.reward = t.reward || null; if (t.note) b.name = t.note; return b; /* note：事件引發的戰鬥用自己的標題 */
    },
    mobBattle(run, e, by, rng) { const b = X.battleFor(run, { gid: e.g }, rng); b.ambush = G.Dungeon.contact(run, e, by, rng); b.mob = e.id; if (e.xp != null) b.xp = e.xp; return b; },
    /* 勝利後的戰利品與後續；回傳 {loot, after} */
    settle(run, b, rng) {
      const L = R.loot(run, rng, { boss: b.boss, elite: b.elite }), after = []; /* 麻煩多出來的那一戰：只有金幣和一部分經驗 */ if (b.xp != null) { L.xp = Math.round(L.xp * b.xp); L.items = []; L.dice = L.relics = null; } const E = X.ev(run, null, rng); if (b.then === 'seal') E.seal(); if (b.then === 'mimic') G.CHEST.loot.mimic(E); if (b.reward === 'escort') { E.relic(2, { luck: 1 }); run.flags.friend = 1; E.out('coin', '商店價格下降', true); } return { loot: L, log: E.log, after: E.after };
    },
    /* 100% 探索獎勵 */
    fullOps: run => [{ t: '聖物', d: '罕見以上的聖物 3 選 1', go: E => { E.relic(3, { min: 2 }); return '三隻石獸同時睜開眼睛。'; } }, { t: '骰子', d: '特殊骰 3 選 1', go: E => { E.dice(3, { luck: 2 }); return '石獸吐出三顆骰子。'; } }, { t: '恢復', d: '全隊恢復 45% 生命、燈火 +40', go: E => { E.heal(.45); E.light(40); return '石獸低下頭，暖光流過每個人。'; } }],
    /* 首領戰勝利後前往下一層 */
    nextBiomes(run) { const L = X.BIO[(run.floor || 0) + 1]; return !L ? null : L.length <= 2 ? L : new G.RNG(run.seed + ':path' + run.floor).sample(L, 2); },
    /* 下一層的兩種麻煩：磨掉的東西不同、輕重差不多。這一趟帶過的、擺出來沒選的、最近幾趟帶過的都排到後面。用自己的亂數 */
    nextWoes(run) {
      if (!(run.asc >= 4)) return null; const rng = new G.RNG(run.seed + ':woe' + (run.floor || 0)), L = G.all('woe'), rec = run.recent && run.recent.woes || {}, old = [1, 1e-3, .05, .4], w = d => ((run.woes || []).includes(d.id) ? 1e-5 : 1) * ((run.woeOff || []).includes(d.id) ? .2 : 1) * (old[rec[d.id] || 0] || 1);
      const a = rng.weighted(L, w), b = rng.weighted(L.filter(d => d.tag !== a.tag && Math.abs(d.w - a.w) <= 1), w); return [a.id, b.id];
    },
    afterBoss(run) { const n = R.healAll(run, .5); run.keys = run.keys; return n; }
  };

  /* ---------- 商人 ---------- */
  const SP = G.Shop = {
    RP: [0, 78, 118, 170, 180], DP: [0, 36, 60, 95],
    make(run, e, rng) { const rel = R.pickRelics(run, rng, 1, {}), gear = R.pickRelics(run, rng, 1, { slot: 'hero' }); const items = []; let g = 0; while (items.length < 4 && g++ < 40) { const i = R.pickItem(run, rng); if (!items.includes(i)) items.push(i); } if (!items.includes('potion')) items[0] = 'potion'; const v = () => rng.range(.9, 1.12); e.stock = { relics: rel.concat(gear.filter(x => !rel.includes(x))).map(id => ({ id, p: SP.RP[G.get('relic', id).rar] * v() })), dice: R.pickDice(run, rng, 3, { luck: .4 }).map(id => ({ id, p: SP.DP[G.get('die', id).rar] * v() })), items: items.map(id => ({ id, p: G.get('item', id).price * v() })), haggle: 0, healed: 0 }; return e.stock; },
    mul(run, e) { return R.num(run, 'price', 1) * (run.flags.friend ? .8 : 1) * (e.stock.haggle === 1 ? .8 : e.stock.haggle === -1 ? 1.1 : 1) * (run.asc >= 6 ? 1 + G.BAL.asc.price : 1) * (1 + .12 * ((run.floor || 1) - 1)); },
    price(run, e, p) { return Math.max(1, Math.round(p * SP.mul(run, e))); },
    services(run, e) { const S = e.stock; return [{ id: 'cut', name: '敲碎骰子', icon: 'broken', d: '永久移除一顆骰子', p: 30 + 18 * (run.flags.cuts || 0), off: run.dice.length <= 4 }, { id: 'heal', name: '熱湯與繃帶', icon: 'heart', d: '全隊恢復 30% 生命', p: 34, off: S.healed }, { id: 'uncurse', name: '驅咒', icon: 'sun', d: '解除一個詛咒', p: 34, off: !run.curses.length }, { id: 'key', name: '無主的鑰匙', icon: 'key', d: '打開上鎖的寶箱', p: 20, off: S.key }]; },
    /* 購買：kind relics/dice/items；回傳 null 成功或原因 */
    buy(run, e, kind, i, hi) { const s = e.stock[kind][i], p = SP.price(run, e, s.p); if (s.sold) return '已售出'; if (run.gold < p) return '金幣不足'; if (kind === 'items' && run.items.length >= run.itemMax) return '背包已滿'; if (kind === 'relics' && G.get('relic', s.id).slot === 'hero' && run.party[hi || 0].items.length >= R.gearMax(run)) return '裝備欄已滿'; run.gold -= p; s.sold = 1; run.stats.spent = (run.stats.spent || 0) + p; if (kind === 'items') R.addItem(run, s.id); else if (kind === 'dice') R.addDie(run, s.id); else R.addRelic(run, s.id, hi); return null; },
    serve(run, e, id) { const s = SP.services(run, e).find(x => x.id === id), p = SP.price(run, e, s.p); if (s.off) return '現在用不到'; if (run.gold < p) return '金幣不足'; run.gold -= p; run.stats.spent = (run.stats.spent || 0) + p; if (id === 'heal') { R.healAll(run, .3); e.stock.healed = 1; } if (id === 'uncurse') run.curses.shift(); if (id === 'key') { run.keys++; e.stock.key = 1; } if (id === 'cut') run.flags.cuts = (run.flags.cuts || 0) + 1; return null; },
    haggle: { t: '殺價', check: { s: 'cha', dc: 0, tag: 'charm' } }, setHaggle(e, ok) { e.stock.haggle = ok ? 1 : -1; }
  };

  /* ---------- 營地：每處營火可以做一件事 ---------- */
  G.Camp = {
    ops(run) {
      const k = Math.max(0, R.fire(run, 'rest', { v: .35 * (run.asc >= 10 ? G.BAL.asc.rest : 1) }).v), L = [
        { id: 'rest', t: '圍火休息', icon: 'heart', d: `全隊恢復 ${Math.round(k * 100)}% 生命，燈火 +30，每人癒合一道傷痕`, go: E => { E.heal(Math.min(1, k)); E.light(30); run.party.forEach((h, i) => { if (h.scars) E.scar(-1, i); }); return '難得地，沒有人作惡夢。'; } },
        { id: 'train', t: '磨練技藝', icon: 'anvil', d: '技能 3 選 1 強化', go: E => { E.card('up'); return '一遍又一遍，直到不需要思考。'; } },
        { id: 'dice', t: '打磨骰子', icon: 'dice', d: '把一顆素骰變成隨機特殊骰', req: { test: r => r.dice.some(d => d.type === 'plain'), text: '沒有素骰' }, go: E => { const i = run.dice.findIndex(d => d.type === 'plain'); run.dice.splice(i, 1); E.out('dice', '一顆素骰被重新打磨', true); E.dice(3, { luck: .5 }); return '渾濁的玻璃底下，藏著別的顏色。'; } },
        { id: 'talk', t: '徹夜長談', icon: 'star', d: '靈感 +3，燈火 +40' + (run.curses.length ? '，解除一個詛咒' : ''), go: E => { E.insp(3); E.light(40); if (run.curses.length) E.uncurse(); return '說了什麼誰也不記得，只記得大家都笑了。'; } }];
      /* 每個地方自己的選項。地窖：不睡、不回血，換這一層的骨兵躺好（墓王叫出來的也一樣） */
      if (run.biome === 'crypt') L.push({ id: 'vigil', t: '替他們守夜', icon: 'vigil', d: '不回血。燈火 +30，這層骨兵倒下不再站起來，得到道具', go: E => { run.flags.vigil = run.floor; E.light(30); E.out('skull_sleep', '這一層的骨兵不再重組', true); E.item(R.pickItem(run, E.rng, 1)); return '「你們去睡，這班我們來。」骨兵互相看了看，一個接一個躺了下來。天亮時，火邊擺著一樣東西，擦得很乾淨。'; } });
      /* 溶洞：血回得最多，但是醒來身上種著孢子，帶進下一場戰鬥 */
      if (run.biome === 'fungal') L.push({ id: 'bed', t: '睡菌床', icon: 'sporebed', d: `全隊恢復 ${Math.round(Math.min(1, k * 2) * 100)}% 生命，燈火 +30，但每個人身上長著孢子進下一戰`, go: E => { run.flags.bed = run.floor; /* 給營火的場景看：這一層睡過菌床 */ E.heal(Math.min(1, k * 2)); E.light(30); E.next1('n_spore'); return '床又軟又暖，大家睡得很沉。醒來一看，每個人身上都長了一朵小菇。' + (run.party.some(h => h.cls === 'barbarian' && h.hp > 0) ? '布倫還躺著：「五分鐘，再五分鐘就好。」' : ''); } });
      return L;
    },
    extra: run => R.fire(run, 'campExtra', { v: 0 }).v
  };
})(globalThis.G);
