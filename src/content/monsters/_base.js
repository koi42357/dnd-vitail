/* 戰鬥共用規則、骰子異常、怪物專用狀態。所有怪物的 hooks 簽名與職業相同：(C, e, owner) */
(function (G) {
  'use strict';
  const P = G.Combat.prototype;
  /* 讓 n 顆骰子陷入異常；一定會留下至少兩顆能用的骰子，不會把玩家鎖死 */
  P.hexDice = function (n, id, sort) { let L = this.dice.filter(d => this.usable(d) && !d.st[id] && !G.get('die', d.type).solid); if (id === 'web' || id === 'stone') n = Math.min(n, this.dice.filter(d => this.usable(d)).length - 2); L = sort ? L.slice().sort(sort) : this.rng.shuffle(L); let k = 0; for (const d of L) { if (k >= n) break; if (this.dieSt(d, id)) k++; } return k; };
  /* grab：要拿來偷的，剛搶回來的那顆不算 */
  P.top = function (grab, ok) { return this.dice.filter(d => this.usable(d) && !(grab && this.fresh(d)) && (!ok || ok(d))).sort((a, b) => b.face - a.face)[0]; };
  /* 扯開蛛網／敲碎石殼：花 1 個行動點。uid 指定由誰支付；沒指定就由剩餘行動點最多的英雄支付 */
  P.locked = d => !!d && !d.used && !d.stolenBy && !!(d.st.web || d.st.stone);
  P.freeDie = function (id, uid) { const d = this.dice.find(x => x.id === id); if (this.phase !== 'player' || !this.locked(d)) return false; const L = this.up().filter(x => x.acts > 0), h = uid ? L.find(x => x.uid === uid) : L.sort((a, b) => b.acts - a.acts)[0]; if (!h) return false; h.acts--; const st = d.st.stone ? 'stone' : 'web'; delete d.st.web; delete d.st.stone; this.ev('dieFree', { id, u: h.uid, st, acts: h.acts }); return true; };
  P.flee = function (f) { if (f.dead) return; f.dead = true; f.fled = true; for (const d of this.dice) if (d.stolenBy === f.uid) d.stolenBy = null; this.ev('flee', { u: f.uid }); this.src = this.src.filter(s => s.owner !== f); this.idx = null; };
  G.DIE_ST = { web: ['蛛網', '#d8e0e8', '不能用。選一位英雄花 1 行動點扯開。', '扯開蛛網'], stone: ['石化', '#c8bca0', '不能用。選一位英雄花 1 行動點敲開。', '敲開石殼'], frozen: ['凍結', '#8fd8ff', '點數無法改變；使用者受到 3 點寒冰傷害。'], veil: ['遮蔽', '#8a80a0', '使用時才看得到點數。'], molten: ['熔融', '#ff7a2a', '點數 +4，但使用者受到 5 點火焰傷害。'], hot: ['發燙', '#ff9a4a', '點數 +2，但使用者受到 2 點火焰傷害。'] };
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
  /* 蓄力被打斷：烤熱的骰子跟著涼掉。事件 dieSt 帶 off: 1 */
  const cool = (C, u) => { C.clear(u, 'charge'); for (const d of C.dice) if (d.st.hot === u.uid && !d.used) { delete d.st.hot; C.ev('dieSt', { id: d.id, st: 'hot', off: 1 }); } };
  S('numb', { name: '麻痺', icon: 'spiral', c: '#c8c060', bad: 1, dur: 1, ai: 6, text: () => '下回合少 1 個行動點。', hooks: { q_acts(C, e, u) { if (e.u === u) e.v = Math.max(0, e.v - 1); } } });
  /* 靈魂之火：燒的是人，也是燈。治療那個人，火就熄了（滿血時治療也算） */
  S('soulfire', { name: '靈魂之火', icon: 'soulfire', c: '#7ff0d0', bad: 1, max: 5, decay: .01, ai: 1, text: n => `回合結束時受到 ${n} 點暗影傷害，燈火也減少 ${n}，之後減 1 層。只要受到治療，火就會熄滅。`, on(C, u, v, n) { C.dim(n, u); }, tick(C, u, n) { C.damage(null, u, n, 'shadow', { dot: 1 }); C.dim(n, u); }, hooks: { healed(C, e, u) { if (e.t === u) C.clear(u, 'soulfire'); } } });
  S('doze', { name: '打瞌睡', icon: 'moon', c: '#b8ccff', text: () => '有人替他守過夜，他站著就睡著了。不會出手，倒下後也不會再站起來。' });
  S('charge', { name: '蓄力', icon: 'flame', c: '#ff7a2a', text: () => '下一擊傷害大增。寒冰傷害（護盾擋下也算）或暈眩會打斷。', hooks: { damaged(C, e, u) { if (e.t === u && e.type === 'cold' && e.n > 0) { cool(C, u); C.ev('text', { u: u.uid, s: '冷卻！', c: '#8fd8ff' }); C.ev('intents', {}); } }, applyStatus(C, e, u) { if (e.t === u && e.id === 'stun') { cool(C, u); C.ev('intents', {}); } } } });
  S('reflect', { name: '鏡面', icon: 'mirror', c: '#c8d8f0', dur: 1, text: () => '法術造成的生命損失，一半反彈給施法者。', hooks: { hurt(C, e, u) { if (e.t === u && e.u && e.u.side === 'hero' && e.o.a && e.o.a.skill && e.o.a.skill.kind === 'spell') C.damage(u, e.u, e.n * .5, e.type, { dot: 1 }); } } });
  S('doom', { name: '處刑點名', icon: 'axe', c: '#ff3a5a', bad: 1, text: () => '渡鴉的下一斧會落在這裡。嘲諷或隱匿可避開。' });
  S('shielded', { name: '王權', icon: 'crown', c: '#ffd35a', text: () => '有僕從存活時，受到的傷害 -30%。', hooks: { dmg(C, e, u) { if (e.t === u && C.army().length > 1 && !e.o.dot) e.mul *= .7; } } });
  S('shard', { name: '碎光', icon: 'gem', c: '#ffe08a', text: () => '生命低於一半時迸發：甩開所有負面狀態、獲得激昂，用過的招式立刻能再用。' });
  /* 菁英共通：胸口的聖印在生命過半時迸發，一場一次 */
  G.eliteRules = { name: '碎光', icon: 'gem', c: '#ffe08a', hooks: { hurt(C, e, o) { if (e.t !== o || !o.st.shard || o.hp <= 0 || o.hp >= o.max / 2) return; C.clear(o, 'shard'); C.cleanse(o); o.cds = {}; C.stack(o, 'might', G.bal('burst', C.tier)); C.ev('fx', { u: o.uid, fx: 'revive' }); C.ev('text', { u: o.uid, s: '碎光迸發！', c: '#ffe08a' }); C.ev('intents', {}); } } };
  G.M = { mine: G.H.mine, /* 渡鴉收回自己的點名（別隻渡鴉點的不動） */ unname(C, f) { const id = f.mem.name; f.mem.name = null; if (id && C.get(id) && !C.live().some(x => x !== f && x.mem.name === id)) C.clear(C.get(id), 'doom'); }, alive: C => C.live().length, hurtAlly: (C, f) => C.live().filter(x => x !== f && x.hp < x.max * .75).sort((a, b) => a.hp / a.max - b.hp / b.max)[0], monster: (id, d) => G.def('monster', id, Object.assign({ tags: [], weak: [], resist: [], immune: [], row: 0, cr: 1 }, d)) };
  G.indexStatuses();
})(globalThis.G);
