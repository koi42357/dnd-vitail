/* 檢定與事件引擎
   事件：G.def('event', id, {name, art, text, ops:[選項…], nodes:{…}})
   選項：{t 標籤, d 說明, req:{item,gold,cls,insp,key,test,text}, use:{item,gold,insp,key}, check:{s 屬性（或 'luck'）, dc 難度修正, flat 固定難度, tag 專長}, ok(E), bad(E), crit(E), fumble(E), go(E)}
   結果函式回傳一段敘述文字；用 E.gold()/E.hurt()… 改變狀態，畫面會自動顯示對應的變化 */
(function (G) {
  'use strict';
  const R = () => G.Run; const has = (run, c) => run.party.findIndex(h => h.cls === c && h.hp > 0);
  G.TAGS = { force: '蠻力', guard: '護衛', smith: '鍛造', lock: '開鎖', trap: '機關', stealth: '潛行', endure: '耐力', wild: '野性', arcane: '奧術', lore: '學識', puzzle: '解謎', holy: '神聖', heal: '醫療', insight: '洞察', charm: '交涉', music: '音律', lie: '欺瞞', occult: '祕儀', curse: '咒術', see: '觀察' };
  const C = G.Check = {
    /* flat：固定難度（賭局用），不受樓層與異界刻度影響 */
    dc: (run, c) => c.flat || [0, 11, 13, 15][Math.min(3, run.floor || 1)] + (c.dc || 0) + (run.asc >= 4 ? 1 : 0),
    mods(run, hi, c) {
      const h = run.party[hi], d = G.get('class', h.cls), L = G.STATS[c.s] ? [{ n: G.STATS[c.s], v: G.mod5e(h.stats[c.s]) }] : []; /* s:'luck' 是純運氣，不看屬性 */ if (d.main === c.s || (c.tag && (d.expert || []).includes(c.tag))) L.push({ n: '熟練', v: G.prof(run.lvl) }); const add = (def, n) => { const k = def.check; if (!k) return; let v = (k.all || 0) + (k[c.s] || 0) + (k.tag && c.tag && k.tag[c.tag] || 0); if (v) L.push({ n: n || def.name, v }); };
      for (const t of h.talents) add(G.get('talent', t)); if (h.trait && G.has('trait', h.trait)) add(G.get('trait', h.trait)); for (const i of h.items) add(G.get('relic', i)); for (const r of run.relics) add(G.get('relic', r.id)); for (const m of run.mods) if (G.has('node', m)) add(G.get('node', m)); run.party.forEach((o, i) => { if (i !== hi && o.hp > 0 && o.talents.includes('td_jack')) L.push({ n: '萬事通', v: 1 }); }); if (c.tag === 'see' && run.light < 30) L.push({ n: '昏暗', v: -2 }); return L.filter(x => x.v);
    },
    bonus: (run, hi, c) => G.sum(C.mods(run, hi, c).map(x => x.v)), chance(run, hi, c) { const need = C.dc(run, c) - C.bonus(run, hi, c); return G.clamp((21 - need) / 20, .05, .95); },
    best(run, c) { let b = -1, v = -99; run.party.forEach((h, i) => { if (h.hp <= 0) return; const x = C.bonus(run, i, c); if (x > v) { v = x; b = i; } }); return b; },
    roll(run, hi, c, rng) { const die = rng.die(20), mods = C.mods(run, hi, c), sum = die + G.sum(mods.map(x => x.v)), dc = C.dc(run, c); const r = { die, mods, sum, dc, crit: die === 20, fumble: die === 1, hi }; r.ok = r.crit || (!r.fumble && sum >= dc); if (r.crit) run.stats.nat20++; if (r.fumble) run.stats.nat1++; return r; }
  };
  /* 結果函式拿到的操作介面 */
  class Ev {
    constructor(run, rng, src) { this.run = run; this.rng = rng; this.src = src; this.log = []; this.after = []; this.hi = null; this.roll = null; this.next = null; this.f = Math.min(3, run.floor || 1); }
    get h() { return this.run.party[this.hi == null ? 0 : this.hi]; } get name() { return this.h.name; }
    out(icon, text, good) { this.log.push({ icon, text, good }); return this; }
    cls(c) { return has(this.run, c) >= 0; } other() { const L = this.run.party.map((h, i) => i).filter(i => i !== this.hi && this.run.party[i].hp > 0); return L.length ? this.rng.pick(L) : 0; } any() { const L = this.run.party.map((h, i) => i).filter(i => this.run.party[i].hp > 0); return this.rng.pick(L); }
    /* exact：賭局等需要精確金額時使用 */
    gold(n, exact) { n = R().gold(this.run, n > 0 && !exact ? n * .8 * (1 + .25 * (this.f - 1)) : n); if (n) this.out('coin', `${n > 0 ? '+' : ''}${n} 金幣`, n > 0); return n; }
    heal(k, who) { const L = who == null ? this.run.party : [this.run.party[who]]; let n = 0; for (const h of L) n += R().heal(this.run, h, k < 1.01 ? G.heroMaxHp(this.run, h) * k : k); this.out('heart', `${who == null ? '全隊' : L[0].name}恢復 ${n} 生命`, true); return n; }
    hurt(k, who, why) { const L = who === 'all' ? this.run.party.filter(h => h.hp > 0) : [this.run.party[who == null ? (this.hi == null ? this.any() : this.hi) : who]]; for (const h of L) { const s = h.scars, n = R().hurt(this.run, h, k < 1.01 ? G.heroMaxHp(this.run, h) * k : k, why || 'event'); this.out('heart', `${h.name} -${n} 生命${h.scars > s ? '，留下傷痕' : ''}`, false); } }
    light(n) { n = R().light(this.run, n); if (n) this.out('lantern', `燈火 ${n > 0 ? '+' : ''}${n}`, n > 0); } insp(n) { n = R().insp(this.run, n); if (n) this.out('star', `靈感 ${n > 0 ? '+' : ''}${n}`, n > 0); }
    xp(n) { this.after.push({ t: 'xp', n }); this.out('book', `經驗 +${n}`, true); } key(n) { this.run.keys = Math.max(0, this.run.keys + n); this.out('key', `鑰匙 ${n > 0 ? '+' : ''}${n}`, n > 0); }
    item(id) { id = id || R().pickItem(this.run, this.rng); const d = G.get('item', id); if (R().addItem(this.run, id)) this.out(d.icon, `獲得 ${d.name}`, true); else { this.after.push({ t: 'item', id }); this.out(d.icon, `${d.name}（背包已滿）`, true); } return d.name; }
    lose(id) { const i = this.run.items.indexOf(id); if (i >= 0) { this.run.items.splice(i, 1); this.out(G.get('item', id).icon, `失去 ${G.get('item', id).name}`, false); } }
    /* 同一個事件分次給的聖物不會重複 */
    relic(n, o) { const S = this.run.seen, keep = S.relics; S.relics = keep.concat(this.given || []); const ids = R().pickRelics(this.run, this.rng, n || 1, o || {}); S.relics = keep; this.given = (this.given || []).concat(ids); if (ids.length) this.after.push({ t: 'relic', ids }); return ids; } relicId(id) { this.after.push({ t: 'relic', ids: [id] }); }
    dice(n, o) { this.after.push({ t: 'dice', ids: R().pickDice(this.run, this.rng, n || 1, o) }); } die(id) { R().addDie(this.run, id); const d = G.get('die', id); this.out('dice', `骰袋加入「${d.name}」`, d.rar >= 0); }
    /* 選一顆骰子交出去（keep：可以反悔）；選一件道具交出去 */
    cut(keep) { this.after.push({ t: 'cut', keep }); } give() { this.after.push({ t: 'give' }); } card(kind, n) { this.after.push({ t: 'card', kind: kind || 'level', n: n || 3 }); }
    curse(id) { const L = G.all('curse').filter(c => !this.run.curses.includes(c.id)); const c = id ? G.get('curse', id) : L.length ? this.rng.pick(L) : null; if (!c) return; R().addCurse(this.run, c.id); this.out('curse', `詛咒：${c.name}`, false); } uncurse() { const c = this.run.curses.shift(); if (c) { this.out('sun', `解除詛咒：${G.get('curse', c).name}`, true); return true; } return false; }
    stat(s, n, who) { const h = this.run.party[who == null ? this.hi || 0 : who], m = G.heroMaxHp(this.run, h); h.stats[s] += n; const d = G.heroMaxHp(this.run, h) - m; if (d > 0) h.hp += d; h.hp = Math.min(h.hp, G.heroMaxHp(this.run, h)); this.out('stat_' + s, `${h.name}的${G.STATS[s]} ${n > 0 ? '+' : ''}${n}`, n > 0); }
    maxHp(n, who) { const L = who == null ? this.run.party : [this.run.party[who]]; for (const h of L) { h.hpPlus = (h.hpPlus || 0) + n; if (h.hp > 0) h.hp = G.clamp(h.hp + n, 1, G.heroMaxHp(this.run, h)); } this.out('heart', `${who == null ? '全隊' : L[0].name}最大生命 ${n > 0 ? '+' : ''}${n}`, n > 0); }
    scar(n, who) { const h = this.run.party[who == null ? this.hi || 0 : who]; h.scars = G.clamp(h.scars + n, 0, 4); R().clampHp(this.run); this.out('broken', `${h.name}${n > 0 ? '留下傷痕' : '的傷痕癒合'}`, n < 0); }
    fight(o) { this.after.push(Object.assign({ t: 'fight' }, o || {})); } seal() { this.run.seals++; this.out('seal', `碎光聖印 ${this.run.seals}／3`, true); this.gotSeal = 1; } reveal(k) { G.Dungeon.reveal(this.run, k); this.out('map', '地圖上出現新的標記', true); }
    /* 下一場戰鬥的暫時效果 */
    next1(id) { (this.run.flags.next = this.run.flags.next || []).push(id); const d = G.get('mod', id); this.out(d.icon || 'horn', `下一場戰鬥：${d.desc}`, !d.bad); }
    shard(n) { if (this.run.whole) return this.gold(n * 2, 1); /* 花窗拼完了，改給金幣 */ this.run.shards += n; this.out('shard', `聖窗碎片 +${n}`, true); } goto(n) { this.next = n; }
  }
  G.Ev = Ev;
  const V = G.Event = {
    node: (ev, k) => k && ev.nodes ? ev.nodes[k] : ev, text: (n, run) => typeof n.text === 'function' ? n.text(run) : n.text,
    /* 選項是否可選；回傳 null 可選、字串為原因、false 為隱藏 */
    why(run, o) { const q = o.req; if (!q) return null; if (q.cls && has(run, q.cls) < 0) return false; if (q.hide && !q.hide(run)) return false; if (q.item && !run.items.includes(q.item)) return q.soft ? false : '需要' + G.get('item', q.item).name; if (q.gold && run.gold < q.gold) return `需要 ${q.gold} 金幣`; if (q.insp && run.insp < q.insp) return '需要靈感'; if (q.key && run.keys < 1) return '需要鑰匙'; if (q.test && !q.test(run)) return q.text || '條件不足'; return null; },
    ops: (run, n) => n.ops.map((o, i) => ({ o, i, why: V.why(run, o) })).filter(x => x.why !== false),
    pay(run, o, E) { const u = o.use; if (!u) return; if (u.item) E.lose(u.item); if (u.gold) E.gold(-u.gold); if (u.insp) E.insp(-u.insp); if (u.key) E.key(-1); },
    /* 執行選項。roll 為 null 時代表不需檢定 */
    resolve(run, o, roll, E) { let f = o.go; if (roll) { E.roll = roll; E.hi = roll.hi; f = roll.crit && o.crit ? o.crit : roll.fumble && o.fumble ? o.fumble : roll.ok ? o.ok : o.bad; if (!roll.ok) E.insp(1); } return (f ? f(E) : '') || ''; }
  };
})(globalThis.G);
