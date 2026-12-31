/* 戰鬥共用規則、骰子異常、怪物專用狀態。所有怪物的 hooks 簽名與職業相同：(C, e, owner) */
(function (G) {
  'use strict';
  const P = G.Combat.prototype;
  /* 讓 n 顆骰子陷入異常；一定會留下至少兩顆能用的骰子，不會把玩家鎖死 */
  P.hexDice = function (n, id, sort, v) { let L = this.dice.filter(d => this.usable(d) && !d.st[id] && !G.get('die', d.type).solid); if (id === 'web' || id === 'stone') n = Math.min(n, this.dice.filter(d => this.usable(d)).length - 2); L = sort ? L.slice().sort(sort) : this.rng.shuffle(L); let k = 0; for (const d of L) { if (k >= n) break; if (this.dieSt(d, id, v)) k++; } return k; };
  /* grab：要拿來偷的，剛搶回來的那顆不算 */
  P.top = function (grab, ok) { return this.dice.filter(d => this.usable(d) && !(grab && this.fresh(d)) && (!ok || ok(d))).sort((a, b) => G.seen(b) - G.seen(a))[0]; };
  /* 排骰子的大小一律用這個：蓋著的當作 10.5 點，免得從排的位置、被誰挑中看出它的點數 */
  G.seen = d => d.st.veil ? 10.5 : d.face;
  /* 扯開蛛網／敲碎石殼：花 1 個行動點。uid 指定由誰支付；沒指定就由剩餘行動點最多的英雄支付 */
  P.locked = d => !!d && !d.used && !d.stolenBy && !!(d.st.web || d.st.stone);
  P.freeDie = function (id, uid) { const d = this.dice.find(x => x.id === id); if (this.phase !== 'player' || !this.locked(d)) return false; const L = this.up().filter(x => x.acts > 0), h = uid ? L.find(x => x.uid === uid) : L.sort((a, b) => b.acts - a.acts)[0]; if (!h) return false; h.acts--; const st = d.st.stone ? 'stone' : 'web', by = this.get(d.st.web); delete d.st.web; delete d.st.stone; this.ev('dieFree', { id, u: h.uid, st, acts: h.acts }); if (by) this.lure(by, h, id); return true; };
  /* 骰子是餌：織影蛛黏的骰子（st.web 記著牠的 uid），誰伸手去扯，牠這一回合就改咬誰。別人在嘲諷的話，照樣咬嘲諷的人。事件 lure { u 蜘蛛, tg 改咬誰, id 那顆骰子 } */
  P.lure = function (f, h, id) { const it = f.intent, m = it && it.m; if (!m || f.dead || f.st.stun || this.up().some(x => x !== h && x.st.taunt)) return; if (!m.d || m.tg === 'all' || m.tg === 'two') { it.id = 'bite'; it.m = f.def.moves.bite; this.fixDmg(it); } it.tg = [h.uid]; this.ev('lure', { u: f.uid, tg: h.uid, id }); this.ev('intents', {}); };
  /* ---------- 種菇（螢光溶洞） ----------
     打到掉血才種得進去；有護盾就拔不走。招式是 sow、reap（見下面的 G.M），怪物定義寫 sower: 1 才算會種菇的。
     事件：種到人是 status { id: 'spore', n: 2 }；每回合長大是 status { id: 'spore', n: 1, grow: 1 }；
     拔菇是每個被拔的人 pluck { u, by, n }，再來 reap { u 怪物, n 這次共幾層, v 牠身上現在幾朵 }，n 是 0 代表全被擋下；怪物身上的朵數是狀態 grown；
     聖母剩一半血抱住全隊是 hug { u, tg }；玩家自己清掉是 sporeCut { u, n }；會種菇的全倒了是 wither { tg } */
  P.ripe = function () { return this.up().filter(h => h.st.spore); };
  P.unspore = function (h, by) { const n = h.st.spore; if (!n) return 0; if (by) this.ev('pluck', { u: h.uid, by: by.uid, n }); delete h.st.spore; h.mem.deep = 0; this.ev('status', { tg: h.uid, id: 'spore', n: -n, v: 0 }); return n; };
  /* 沒有人顧，菇就枯了；在菌床上睡過一晚的（mem.deep）種得比較深，要到打完才掉 */
  P.wither = function () { if (this.live().some(f => f.def.sower)) return; const L = this.ripe().filter(h => !h.mem.deep); if (!L.length) return; this.ev('wither', { tg: L.map(h => h.uid) }); for (const h of L) this.unspore(h); };
  P.flee = function (f) { if (f.dead) return; f.dead = true; f.fled = true; for (const d of this.dice) if (d.stolenBy === f.uid) d.stolenBy = null; this.ev('flee', { u: f.uid }); this.src = this.src.filter(s => s.owner !== f); this.idx = null; };
  G.DIE_ST = { web: ['蛛網', '#d8e0e8', '不能用。選一位英雄花 1 行動點扯開。', '扯開蛛網'], stone: ['石化', '#c8bca0', '不能用。選一位英雄花 1 行動點敲開。', '敲開石殼'], frozen: ['凍結', '#8fd8ff', '點數無法改變；使用者受到 3 點寒冰傷害。'], veil: ['遮蔽', '#8a80a0', '用下去才知道點數。挑點數的招式不能用它。'], molten: ['熔融', '#ff7a2a', '點數 +4，但使用者受到 5 點火焰傷害。'], hot: ['發燙', '#ff9a4a', '點數 +2，但使用者受到 2 點火焰傷害。'] };
  /* 燒熱的骰子多幾點：熔融 4、發燙 2。發燙是熔渣魔像先教一次的輕量版 */
  G.dieHeat = d => d.st.molten ? 4 : d.st.hot ? 2 : 0;
  G.baseRules = { name: '燈火', icon: 'lantern', c: '#ffc46a', hooks: {
    attack(C, e) { if (e.pre && e.a.die) e.plus += G.dieHeat(e.a.die); },
    dieUse(C, e) { e.a.val += G.dieHeat(e.die); if (e.die.st.veil) { delete e.die.st.veil; C.ev('dieFace', { id: e.die.id, face: e.die.face }); } },
    dieUsed(C, e) { const k = C.tier; if (e.die.st.molten && !e.u.down) C.damage(null, e.u, 3 + k, 'fire', { dot: 1 }); else if (e.die.st.hot && !e.u.down) C.damage(null, e.u, 2, 'fire', { dot: 1 }); if (e.die.st.frozen && !e.u.down) C.damage(null, e.u, 1 + k, 'cold', { dot: 1 }); },
    /* 燈亮時英雄變強，暗了變弱；快熄時敵人也變強（獎勵也越好，見 run.js） */
    q_die(C, e) { if (e.u && e.u.side === 'foe') e.v += G.BAL.lamp.die[C.dark]; },
    dmg(C, e) { if (e.u && !e.o.dot && !(e.u.side === 'hero' && C.dark > 1 && C.nodim)) e.mul *= G.BAL.lamp[e.u.side === 'foe' ? 'foe' : 'hero'][C.dark]; }
  } };
  const S = (id, d) => G.def('status', id, d);
  /* 異界刻度帶進戰鬥的規則。7：每回合蓋住一顆骰子，玩家已經看過點數的（保留、搶回來的）不蓋。
     9：有敵人倒下，剩下的每次傷害 +15%。召喚出來的、骨手這類東西倒下不算，同一隻也只算一次。事件 mourn { u 倒下的, tg 變強的 } */
  G.ascRules = { name: '異界刻度', icon: 'eye', c: '#b46bff', hooks: {
    roundStart(C) { if (C.run.asc < 7 || C.dice.some(d => d.st.veil && !d.used)) return; for (const d of C.rng.shuffle(C.dice.filter(d => C.usable(d) && !d.wasHeld && !C.fresh(d)))) if (C.dieSt(d, 'veil')) return; },
    death(C, e) { const t = e.t, m = t.mem; if (C.run.asc < 9 || t.side !== 'foe' || t.summoned || t.def.prop || m.wept) return; m.wept = 1; const L = C.army().filter(f => f !== t); if (!L.length) return; C.ev('mourn', { u: t.uid, tg: L.map(f => f.uid) }); for (const f of L) C.stack(f, 'wrath', 1); C.ev('intents', {}); }
  } };
  S('wrath', { name: '同仇', icon: 'skull', c: '#ff8a70', show: n => `傷害 +${n * 15}%`, text: n => `同伴倒下了，傷害 +${n * 15}%，整場戰鬥都不會退。`, hooks: { dmg(C, e, u, n) { if (e.u === u && !e.o.dot) e.mul *= 1 + n * .15; } } });
  /* 蓄力被打斷：烤熱的骰子跟著涼掉。事件 dieSt 帶 off: 1 */
  const cool = (C, u) => { C.clear(u, 'charge'); for (const d of C.dice) if (d.st.hot === u.uid && !d.used) { delete d.st.hot; C.ev('dieSt', { id: d.id, st: 'hot', off: 1 }); } };
  S('numb', { name: '麻痺', icon: 'spiral', c: '#c8c060', bad: 1, dur: 1, ai: 6, text: () => '下回合少 1 個行動點。', hooks: { q_acts(C, e, u) { if (e.u === u) e.v = Math.max(0, e.v - 1); } } });
  /* 靈魂之火：燒的是人，也是燈。治療那個人，火就熄了（滿血時治療也算） */
  S('soulfire', { name: '靈魂之火', icon: 'soulfire', c: '#7ff0d0', bad: 1, max: 5, decay: .01, ai: 1, text: n => `回合結束時受到 ${n} 點暗影傷害，燈火也減少 ${n}，之後減 1 層。只要受到治療，火就會熄滅。`, on(C, u, v, n) { C.dim(n, u); }, tick(C, u, n) { C.damage(null, u, n, 'shadow', { dot: 1 }); C.dim(n, u); }, hooks: { healed(C, e, u) { if (e.t === u) C.clear(u, 'soulfire'); } } });
  /* 孢子：吃人的血，越長越大。grown 是怪物拔走以後接在自己身上的 */
  S('spore', { name: '孢子', icon: 'spore', c: '#ffb45a', bad: 1, max: 5, ai: 1, text: n => `身上長了菇：回合結束時失去 ${n} 點生命（無視護盾），菇再長大 1 層，最多 5 層。被怪物拔走的話，怪物會變強。`, tick(C, u, n) { C.damage(null, u, n, 'poison', { dot: 1, pierce: 1 }); if (!u.down && u.st.spore === n && n < 5) { u.st.spore = n + 1; C.ev('status', { tg: u.uid, id: 'spore', n: 1, v: n + 1, grow: 1 }); } }, off(C, u, n) { u.mem.deep = 0; C.ev('sporeCut', { u: u.uid, n }); } });
  S('grown', { name: '收成', icon: 'harvest', c: '#ff7a5a', text: n => `拔走了 ${n} 層菇，傷害 +${Math.round(n * G.BAL.reap * 100)}%，整場戰鬥都不會退。`, hooks: { dmg(C, e, u, n) { if (e.u === u && !e.o.dot) e.mul *= 1 + n * G.BAL.reap; } } });
  S('doze', { name: '打瞌睡', icon: 'moon', c: '#b8ccff', text: () => '有人替他守過夜，他站著就睡著了。不會出手，倒下後也不會再站起來。' });
  S('charge', { name: '蓄力', icon: 'flame', c: '#ff7a2a', text: () => '下一擊傷害大增。寒冰傷害（護盾擋下也算）或暈眩會打斷。', hooks: { damaged(C, e, u) { if (e.t === u && e.type === 'cold' && e.n > 0) { cool(C, u); C.ev('text', { u: u.uid, s: '冷卻！', c: '#8fd8ff' }); C.ev('intents', {}); } }, applyStatus(C, e, u) { if (e.t === u && e.id === 'stun') { cool(C, u); C.ev('intents', {}); } } } });
  S('reflect', { name: '鏡面', icon: 'mirror', c: '#c8d8f0', dur: 1, text: () => '法術造成的生命損失，一半反彈給施法者。', hooks: { hurt(C, e, u) { if (e.t === u && e.u && e.u.side === 'hero' && e.o.a && e.o.a.skill && e.o.a.skill.kind === 'spell') C.damage(u, e.u, e.n * .5, e.type, { dot: 1 }); } } });
  S('doom', { name: '處刑點名', icon: 'axe', c: '#ff3a5a', bad: 1, text: () => '渡鴉的下一斧會落在這裡。嘲諷或隱匿可避開。' });
  S('shielded', { name: '王權', icon: 'crown', c: '#ffd35a', text: () => '有僕從存活時，受到的傷害 -30%。', hooks: { dmg(C, e, u) { if (e.t === u && C.army().length > 1 && !e.o.dot) e.mul *= .7; } } });
  S('shard', { name: '碎光', icon: 'gem', c: '#ffe08a', text: () => '生命低於一半時迸發：甩開所有負面狀態、獲得激昂，用過的招式立刻能再用。' });
  /* 菁英共通：胸口的聖印在生命過半時迸發，一場一次 */
  G.eliteRules = { name: '碎光', icon: 'gem', c: '#ffe08a', hooks: { hurt(C, e, o) { if (e.t !== o || !o.st.shard || o.hp <= 0 || o.hp >= o.max / 2) return; C.clear(o, 'shard'); C.cleanse(o); o.cds = {}; C.stack(o, 'might', G.bal('burst', C.tier)); C.ev('fx', { u: o.uid, fx: 'revive' }); C.ev('text', { u: o.uid, s: '碎光迸發！', c: '#ffe08a' }); C.ev('intents', {}); } } };
  /* 種孢子與拔菇的招式：打到掉血才種得進去；拔的那一刻有護盾就拔不走，盾被這一下打破也算有（mem.shut 記著出手前有沒有盾）。dread 給機器人估這一招有多可怕 */
  const open = (C, h) => h.mem.shut == null ? !h.block : !h.mem.shut;
  const sow = o => Object.assign({ kind: 'attack', anim: 'cast', fx: 'poison', type: 'poison', vs: 'fort', tg: 'weak', adds: { spore: 2 }, addIf: (C, h, d) => d > 0, dread: (C, f, I) => I.tg.reduce((a, t) => a + (t.hit && !t.shut ? 7 : 0), 0), text: '打到掉血就種下 2 層孢子' }, o);
  const reap = o => Object.assign({ kind: 'attack', anim: 'cast', fx: 'drain', type: 'blunt', vs: 'fort', half: 1, tg: 'spored', adds: { weak: 1 }, addIf: open, dread: (C, f, I) => I.reap * 3, use(C, f, a) { let n = 0; for (const x of a.reap) { const h = C.get(x.u); if (x.shut) continue; if (h.down) C.ev('pluck', { u: h.uid, by: f.uid, n: x.n }); n += h.down ? x.n : C.unspore(h, f); } C.ev('reap', { u: f.uid, n, v: (f.st.grown || 0) + n }); if (n) C.stack(f, 'grown', n, f); }, text: '拔走全隊身上的菇，每拔 1 層，傷害 +25%。有護盾的人拔不走' }, o);
  /* 出手前先記下誰有護盾、每個人有幾層 */
  const farm = { whenDown: 1, foeAct(C, e, o) { if (e.u !== o) return; for (const h of e.a.tg) h.mem.shut = h.block > 0 ? 1 : 0; if (e.a.skill.tg === 'spored') e.a.reap = e.a.tg.filter(h => h.st.spore).map(h => ({ u: h.uid, n: h.st.spore, shut: h.mem.shut })); }, foeActed(C, e, o) { if (e.u === o) for (const h of C.heroes) delete h.mem.shut; }, death(C, e, o) { if (e.t === o) C.wither(); } };
  G.M = { sow, reap, farm, mine: G.H.mine, /* 渡鴉收回自己的點名（別隻渡鴉點的不動） */ unname(C, f) { const id = f.mem.name; f.mem.name = null; if (id && C.get(id) && !C.live().some(x => x !== f && x.mem.name === id)) C.clear(C.get(id), 'doom'); }, alive: C => C.live().length, hurtAlly: (C, f) => C.live().filter(x => x !== f && x.hp < x.max * .75).sort((a, b) => a.hp / a.max - b.hp / b.max)[0], monster: (id, d) => G.def('monster', id, Object.assign({ tags: [], weak: [], resist: [], immune: [], row: 0, cr: 1 }, d)) };
  G.indexStatuses();
})(globalThis.G);
