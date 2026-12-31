/* 一趟冒險的狀態與規則（純資料，可直接 JSON 存檔） */
(function (G) {
  'use strict';
  const mod = G.mod5e;
  G.MAX_SKILLS = 6; G.MAX_LVL = 20;
  G.xpNeed = lvl => 16 + 3 * lvl;
  /* 英雄最大生命：職業＋等級＋體質成長＋天賦＋裝備－傷痕 */
  G.heroMaxHp = function (run, h) {
    const c = G.get('class', h.cls); let n = c.hp + (run.lvl - 1) * c.hpLv + (mod(h.stats.con) - mod(c.stats.con)) * (3 + run.lvl * .5) + (h.hpPlus || 0) + (run.hpPlus || 0);
    for (const t of h.talents) n += G.get('talent', t).maxHp || 0; for (const i of h.items) n += G.get('relic', i).maxHp || 0; if (h.trait && G.has('trait', h.trait)) n += G.get('trait', h.trait).maxHp || 0; for (const r of run.relics) n += G.get('relic', r.id).maxHp || 0;
    for (const c2 of run.curses || []) n *= G.get('curse', c2).hpMul || 1; n *= run.hpMul || 1; return Math.max(5, Math.round(n * (1 - .1 * Math.min(4, h.scars || 0))));
  };
  G.newHero = function (cls, rng, o) {
    o = o || {}; const c = G.get('class', cls), T = G.all('trait'); const tr = o.trait || (T.length ? rng.pick(T.filter(t => !t.only || t.only.includes(cls))).id : null); const h = { cls, name: c.hero, stats: Object.assign({}, c.stats), skills: c.start.map(id => ({ id, lv: 1 })), talents: [], items: [], sub: null, trait: tr, scars: 0, hp: 1, kills: 0, dmg: 0 };
    const t = tr && G.get('trait', tr); if (t && t.stats) for (const k in t.stats) h.stats[k] += t.stats[k]; return h;
  };
  /* o: {party:['fighter',..], seed, asc, daily, meta:已套用的局外加成 id 陣列, traits} */
  G.newRun = function (o) {
    const seed = o.seed || String(Math.floor(Math.random() * 1e9)), rng = new G.RNG(seed + ':run');
    const run = { v: 2, seed, asc: o.asc || 0, daily: o.daily || null, lvl: 1, xp: 0, gold: 40, light: 100, insp: 3, inspMax: 5, floor: 0, biome: null, path: [], fights: 0, steps: 0, turns: 0, party: [], dice: Array.from({ length: 5 }, () => ({ type: 'plain' })), relics: [], items: ['potion', 'oil'], itemMax: 5, curses: [], mods: [], keys: 0, shards: 0, map: null, pos: null, pending: [], tasks: [], packs: o.packs || [], flags: {}, seen: { events: [], groups: [], relics: [], evDone: [] }, stats: { kills: 0, elites: 0, bosses: 0, chests: 0, traps: 0, events: 0, nat20: 0, nat1: 0, dealt: 0, taken: 0, healed: 0, gold: 0, cells: 0, best: 0, falls: 0 }, log: [], started: 0, over: null };
    run.party = o.party.map((c, i) => G.newHero(c, rng, { trait: o.traits && o.traits[i] })); for (const id of o.meta || []) if (G.has('node', id)) { const n = G.get('node', id); if (n.apply) n.apply(run, rng); if (n.hooks || n.on || n.check) run.mods.push(id); }
    if (run.asc >= 6) run.gold = Math.round(run.gold * G.BAL.asc.gold); if (run.asc >= 8) for (let i = 0; i < G.BAL.asc.cracked; i++) run.dice.push({ type: 'cracked' }); for (const h of run.party) h.hp = G.heroMaxHp(run, h); return run;
  };
  /* 局外加成也能帶 hooks（戰鬥引擎從 run.mods 讀 'mod' 類別） */
  G.defNode = (id, d) => { G.def('node', id, d); if (d.hooks) G.def('mod', id, { name: d.name, hooks: d.hooks }); return d; };

  const R = G.Run = {
    /* 走訪所有會影響「探索」的來源：聖物、特質、天賦、詛咒、局外加成 */
    sources(run) { const L = []; for (const r of run.relics) L.push([G.get('relic', r.id), null, r]); run.party.forEach(h => { for (const i of h.items) L.push([G.get('relic', i), h, null]); for (const t of h.talents) L.push([G.get('talent', t), h, null]); if (h.trait && G.has('trait', h.trait)) L.push([G.get('trait', h.trait), h, null]); if (h.sub) L.push([G.get('subclass', h.sub), h, null]); }); for (const c of run.curses) L.push([G.get('curse', c), null, null]); for (const m of run.mods) if (G.has('node', m)) L.push([G.get('node', m), null, null]); return L; },
    /* 探索事件：on:{enter(run,e), light(run,e), chest, trap, rest, shop, floor, battleEnd …} */
    fire(run, name, e) { e = e || {}; for (const [d, h, r] of R.sources(run)) if (d.on && d.on[name]) d.on[name](run, e, h, r); return e; },
    num(run, name, v) { return R.fire(run, name, { v }).v; },
    alive: run => run.party.filter(h => h.hp > 0), max: G.heroMaxHp,
    /* 重排隊伍的前後位置（戰鬥外隨時可以，不花東西）。order 是新的順序，寫原本的編號，例如 [2, 0, 1] 是把第三位調到最前面。
       升級時抽到的卡存著「給第幾位」，這裡一起改，才不會給錯人。改完要自己 A.save */
    arrange(run, order) {
      if (order.slice().sort().join() !== run.party.map((h, i) => i).join()) return false; const P = run.party; run.party = order.map(i => P[i]);
      if (run.hand) for (const c of run.hand.L) if (typeof c.h === 'number') c.h = order.indexOf(c.h); return true;
    },
    heal(run, h, n) { if (h.hp <= 0) return 0; n = Math.round(R.fire(run, 'fieldHeal', { h, n }).n); const m = G.heroMaxHp(run, h), o = h.hp; h.hp = Math.min(m, h.hp + n); return h.hp - o; },
    /* 替他們守夜：只管這一層 */
    vigil: run => !!(run.flags && run.flags.vigil && run.flags.vigil === run.floor),
    bed: run => !!(run.flags && run.flags.bed && run.flags.bed === run.floor),
    intro: (run, m) => m.introVigil && R.vigil(run) ? m.introVigil : m.intro,
    healAll(run, k) { let n = 0; for (const h of run.party) n += R.heal(run, h, G.heroMaxHp(run, h) * k); return n; },
    /* 探索中受傷不會致死，最低剩 1（真正的死亡只發生在戰鬥中），但會累積「傷痕」 */
    hurt(run, h, n, why) { n = Math.max(0, Math.round(R.fire(run, 'fieldHurt', { h, n, why }).n)); if (h.hp <= 0) return 0; const o = h.hp; h.hp = Math.max(1, h.hp - n); if (n >= o) { h.scars = Math.min(4, h.scars + 1); h.hp = Math.min(h.hp, G.heroMaxHp(run, h)); } return o - h.hp; },
    gold(run, n) { if (n > 0) n = Math.round(R.num(run, 'goldGain', n)); n = Math.max(-run.gold, Math.round(n)); run.gold += n; if (n > 0) run.stats.gold += n; run.stats.maxGold = Math.max(run.stats.maxGold || 0, run.gold); return n; },
    light(run, n, step) { const o = run.light; if (n < 0) n = R.fire(run, 'lightLoss', { v: n, step: step ? 1 : 0 }).v; run.light = G.clamp(run.light + n, 0, run.lightMax || 100); /* 這一趟最暗的時候，守窗人會問起 */ if (!(run.dim <= run.light)) run.dim = run.light; return run.light - o; },
    /* 燈火四段：85 以上英雄變強，60 以下變弱，10 以下更弱而且怪物變強。各段多少在 G.BAL.lamp */
    darkAt: n => n >= 85 ? 0 : n > 60 ? 1 : n > 10 ? 2 : 3, dark: run => R.darkAt(run.light),
    DARK: [['旺盛', 0], ['明亮', 1], ['昏黃', 2], ['將熄', 3]].map(([name, i]) => ({ name, get desc() { const L = G.BAL.lamp, p = v => (v > 1 ? '+' : '-') + Math.round(Math.abs(v - 1) * 100) + '%', o = [L.hero[i] !== 1 && '英雄傷害 ' + p(L.hero[i]), L.die[i] && '敵人的骰子 +' + L.die[i], L.foe[i] !== 1 && '敵人傷害 ' + p(L.foe[i]), L.ambush[i] > .2 && '容易遭到伏擊', L.loot[i] !== 1 && '獎勵 ' + p(L.loot[i])].filter(Boolean); return o.length ? o.join('，') + '。' : '傷害沒有增減。'; } })),
    lootMul: run => R.num(run, 'loot', G.BAL.lamp.loot[R.dark(run)]),
    insp(run, n) { const o = run.insp; run.insp = G.clamp(run.insp + n, 0, run.inspMax); return run.insp - o; },
    addItem(run, id) { if (run.items.length >= run.itemMax) return false; run.items.push(id); return true; },
    addDie(run, type) { run.dice.push({ type }); }, dropDie(run, i) { return run.dice.splice(i, 1)[0]; },
    addCurse(run, id) { if (!run.curses.includes(id)) run.curses.push(id); R.clampHp(run); },
    clampHp(run) { for (const h of run.party) h.hp = Math.min(h.hp, G.heroMaxHp(run, h)); },
    addRelic(run, id, hi) { const d = G.get('relic', id); run.seen.relics.push(id); const before = run.party.map(h => G.heroMaxHp(run, h)); if (d.slot === 'hero') { const h = run.party[hi || 0]; h.items.push(id); if (d.stats) for (const k in d.stats) h.stats[k] += d.stats[k]; } else run.relics.push({ id }); if (d.gain) d.gain(run, hi != null ? run.party[hi] : null); run.party.forEach((h, i) => { const m = G.heroMaxHp(run, h); if (m > before[i] && h.hp > 0) h.hp += m - before[i]; h.hp = Math.min(h.hp, m); }); return d; },
    dropGear(run, hi, k) { const h = run.party[hi], id = h.items.splice(k, 1)[0], d = G.get('relic', id); if (d.stats) for (const s in d.stats) h.stats[s] -= d.stats[s]; R.clampHp(run); return id; },
    gearMax: () => 3,
    /* ---------- 經驗與升級 ---------- */
    gainXp(run, n) { n = Math.round(R.num(run, 'xp', n)); run.xp += n; let k = 0; while (run.lvl < G.MAX_LVL && run.xp >= G.xpNeed(run.lvl)) { run.xp -= G.xpNeed(run.lvl); const b = run.party.map(h => G.heroMaxHp(run, h)); run.lvl++; k++; run.party.forEach((h, i) => { if (h.hp > 0) h.hp = Math.min(G.heroMaxHp(run, h), h.hp + G.heroMaxHp(run, h) - b[i]); }); run.pending.push([3, 6, 9].includes(run.lvl) && run.party.some(h => !h.sub) ? 'sub' : 'level'); } return k; },
    /* 升級三選一：盡量分屬三位不同英雄，類型不重複 */
    rewardCards(run, rng, n, kind) {
      n = n || (run.flags.card4 ? 4 : 3); const all = []; run.party.forEach((h, i) => {
        const pool = G.all('skill').filter(s => s.cls === h.cls && s.rar != null && s.rar < 9 && !h.skills.some(k => k.id === s.id));
        for (const s of h.skills) if (s.lv < G.get('skill', s.id).lv.length && G.get('skill', s.id).rar !== 9) all.push({ t: 'up', h: i, id: s.id, w: s.lv === 1 ? 3 : 2.2 }); if (h.skills.length < G.MAX_SKILLS) for (const s of pool) all.push({ t: 'skill', h: i, id: s.id, w: [3, 2.2, 1.2][s.rar] || 1 }); for (const t of G.all('talent')) if (t.cls === h.cls && !h.talents.includes(t.id)) all.push({ t: 'talent', h: i, id: t.id, w: 2.4 });
        const c = G.get('class', h.cls); if (h.stats[c.main] < 24) all.push({ t: 'stat', h: i, id: c.main, w: 2.6 }); if (h.stats.con < 22) all.push({ t: 'stat', h: i, id: 'con', w: 1.1 });
      });
      if (kind && kind !== 'level') { const K = all.filter(x => x.t === kind); if (K.length) all.splice(0, all.length, ...K); } const out = []; let guard = 0; while (out.length < n && all.length && guard++ < 200) { const c = rng.weighted(all, x => x.w * (out.some(o => o.h === x.h) ? .08 : 1) * (out.some(o => o.t === x.t) ? .5 : 1) * (run.flags.lastCards && run.flags.lastCards.includes(x.t + x.h + x.id) ? .3 : 1)); all.splice(all.indexOf(c), 1); if (!out.some(o => o.t === c.t && o.h === c.h && o.id === c.id)) out.push(c); }
      run.flags.lastCards = out.map(x => x.t + x.h + x.id); return out;
    },
    subCards(run) { const L = []; run.party.forEach((h, i) => { if (!h.sub) for (const s of G.all('subclass')) if (s.cls === h.cls) L.push({ t: 'sub', h: i, id: s.id }); }); return L; },
    applyCard(run, c, replace) {
      const h = run.party[c.h], b = h && G.heroMaxHp(run, h); if (c.t === 'up') h.skills.find(s => s.id === c.id).lv++; else if (c.t === 'skill') { if (h.skills.length >= G.MAX_SKILLS) { if (replace == null) return false; h.skills.splice(replace, 1); } h.skills.push({ id: c.id, lv: c.lv || 1 }); } else if (c.t === 'talent') h.talents.push(c.id); else if (c.t === 'stat') h.stats[c.id] += c.n || 2; else if (c.t === 'sub') { h.sub = c.id; for (const g of G.get('subclass', c.id).grant || []) if (!h.skills.some(s => s.id === g)) h.skills.push({ id: g, lv: 1 }); } else if (c.t === 'die') R.addDie(run, c.id); else if (c.t === 'gold') R.gold(run, c.n);
      if (h && h.hp > 0) { const m = G.heroMaxHp(run, h); if (m > b) h.hp += m - b; h.hp = Math.min(m, h.hp); } return true;
    },
    /* ---------- 掉落 ---------- */
    pickRelic(run, rng, o) { o = o || {}; const own = new Set(run.relics.map(r => r.id).concat(...run.party.map(h => h.items))); let L = G.all('relic').filter(r => !own.has(r.id) && !r.nodrop && (o.slot == null || (r.slot === 'hero') === (o.slot === 'hero')) && (!r.only || run.party.some(h => r.only.includes(h.cls))) && (!r.lock || (run.packs || []).includes(r.lock)) && (o.boss ? r.rar === 4 : r.rar < 4) && (!o.min || r.rar >= o.min) && !run.seen.relics.includes(r.id)); if (!L.length) L = G.all('relic').filter(r => !own.has(r.id) && !r.nodrop && r.rar < 4); if (!L.length) return null; const w = [0, 6, 3.2, 1.2, 1]; return rng.weighted(L, r => (w[r.rar] || 1) * (o.luck && r.rar >= 2 ? 1 + o.luck : 1)).id; },
    pickRelics(run, rng, n, o) { const L = [], keep = run.seen.relics.slice(); for (let i = 0; i < n; i++) { const r = R.pickRelic(run, rng, o); if (!r) break; L.push(r); run.seen.relics.push(r); } run.seen.relics = keep; return L; },
    pickDie(run, rng, o) { o = o || {}; const L = G.all('die').filter(d => d.rar > 0 && (!o.not || !o.not.includes(d.id)) && (!d.lock || (run.packs || []).includes(d.lock))); return rng.weighted(L, d => [0, 5, 2.6, .9][d.rar] * (o.luck ? 1 + d.rar * o.luck : 1)).id; },
    pickDice(run, rng, n, o) { const L = []; for (let i = 0; i < n; i++) L.push(R.pickDie(run, rng, Object.assign({}, o, { not: L }))); return L; },
    /* max：最高到哪個稀有度，1 就是只要常見的 */
    pickItem(run, rng, max) { return rng.weighted(G.all('item').filter(d => d.rar > 0 && d.rar <= (max || 9) && !d.nodrop), d => [0, 5, 2.2, .8][d.rar]).id; },
    /* 戰鬥戰利品 */
    loot(run, rng, o) { const k = R.lootMul(run), t = Math.min(3, run.floor || 1), L = { gold: 0, xp: 0, items: [], dice: null, relics: null }; L.gold = Math.round((o.boss ? 45 : o.elite ? 42 : 16) * (1 + .3 * (t - 1)) * k * rng.range(.85, 1.2)); L.xp = Math.round((o.boss ? 26 : o.elite ? 28 : 12.5) * (1 + .22 * (t - 1))); if (o.boss) { L.relics = R.pickRelics(run, rng, 3, { boss: 1 }); if (L.relics.length < 3) L.relics = L.relics.concat(R.pickRelics(run, rng, 3 - L.relics.length, { min: 3 })); } else if (o.elite) { L.relics = R.pickRelics(run, rng, run.flags.elite3 ? 3 : 2, { luck: k - .75 }); L.dice = R.pickDice(run, rng, 3, { luck: k - .75 }); } else { if (rng.chance(.6 * k)) L.dice = R.pickDice(run, rng, 3, { luck: k - 1 }); if (rng.chance(.4 * k)) L.items.push(R.pickItem(run, rng)); } return L; },
    /* ---------- 戰鬥前後 ---------- */
    /* 難度曲線：隨樓層與該層第幾場戰鬥提高 */
    /* 走進新格子消耗的燈火 */
    STEP: 2,
    budget(run, o) { const f = run.floor || 1, k = run.floorFights || 0; return (o && o.boss ? 1 : G.bal('budget', f) * (1 + Math.min(G.BAL.rampMax, k) * G.BAL.ramp)) * (run.flags.easy ? .85 : 1); },
    pickGroup(run, rng, o) { o = o || {}; const L = G.all('group').filter(g => !g.event && g.biome === (o.biome || run.biome) && !!g.elite === !!o.elite && (!o.with || g.m.includes(o.with))); const rec = run.recent && run.recent.groups || {}, old = [1, 1e-4, 1e-3, .5]; return rng.weighted(L, g => (g.w || 1) * (run.seen.groups.includes(g.id) ? 1e-6 : 1) * (old[rec[g.id] || 0] || 1) * ((run.floorFights || 0) < 2 && g.m.length > 2 ? .5 : 1)); },
    makeBattle(run, rng, o) {
      o = o || {}; const t = run.floor || 1; if (o.boss) return { group: [{ id: o.boss }].concat((G.get('monster', o.boss).court || []).map(x => Object.assign({}, x))), tier: t, pow: 1, name: G.get('monster', o.boss).name, text: R.intro(run, G.get('monster', o.boss)), boss: 1 }; const g = o.g || R.pickGroup(run, rng, o); run.seen.groups.push(g.id); const cr = G.sum(g.m.map((id, i) => G.get('monster', id).cr * (g.elite && i === 0 ? 1.7 : 1))); const pow = G.clamp(R.budget(run) * (g.elite ? G.bal('elite', t) : 1) / cr, .7, 2.4); const grp = g.m.map(id => ({ id }));
      if (g.elite) { grp[0].elite = 1; const af = G.all('affix').filter(a => a.id !== 'commander' || g.m.length > 1); grp[0].affix = rng.pick(af).id; } else if (run.floor >= 2 && rng.chance(.12 + .1 * Math.max(0, R.dark(run) - 1) + (run.asc >= 5 ? G.BAL.asc.affix : 0))) grp[rng.int(0, grp.length - 1)].affix = rng.pick(G.all('affix').filter(a => a.id !== 'commander')).id; return { group: grp, tier: t, pow, name: g.name, text: g.text, gid: g.id, elite: g.elite ? 1 : 0 };
    },
    startBattle(run, b, o) { run.fights++; const F = run.flags, extra = F.next || []; F.next = []; if (F.nextAmbush && b.ambush !== 'hero') b.ambush = 'foe'; F.nextAmbush = 0; if (b.ambush === 'foe' && R.num(run, 'ambush', 1) <= 0) b.ambush = null; const C = new G.Combat(run, b.group, Object.assign({ rng: new G.RNG(run.seed + ':b' + run.fights), tier: b.tier, pow: b.pow, dark: R.dark(run), ambush: b.ambush, extra, silent: o && o.silent })); C.bt = b; return C.start(); },
    /* 結算：倒下的英雄以 25% 生命歸隊並留下傷痕 */
    endBattle(run, C) {
      const S = run.stats; S.dealt += C.stats.dealt; S.taken += C.stats.taken; S.healed += C.stats.healed; S.nat20 += C.stats.nat20; S.kills += C.kills; S.falls += C.stats.falls; S.best = Math.max(S.best || 0, C.stats.best || 0); run.floorFights = (run.floorFights || 0) + 1; if (C.lightLoss) R.light(run, -C.lightLoss); if (!C.win) return false; if (C.gold) R.gold(run, C.gold); const sc = run.party.map(h => h.scars || 0); for (const h of run.party) { if (h.hp <= 0 || h.fell) { h.scars = Math.min(4, (h.scars || 0) + 1); h.hp = Math.max(1, Math.round(G.heroMaxHp(run, h) * .25)); } h.fell = false; h.hp = Math.min(h.hp, G.heroMaxHp(run, h)); } if (C.bt && C.bt.elite) S.elites++; if (C.bt && C.bt.boss) S.bosses++; R.fire(run, 'battleEnd', { C }); C.scarred = run.party.filter((h, i) => h.scars > sc[i]).map(h => h.name); return true;
    },
    log(run, s) { run.log.push(s); if (run.log.length > 60) run.log.shift(); }
  };
})(globalThis.G);
