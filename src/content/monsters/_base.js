/* 戰鬥共用規則、骰子異常、怪物專用狀態。所有怪物的 hooks 簽名與職業相同：(C, e, owner) */
(function (G) {
  'use strict';
  const P = G.Combat.prototype;
  /* 讓 n 顆骰子陷入異常；一定會留下至少兩顆能用的骰子，不會把玩家鎖死 */
  P.hexDice = function (n, id, sort) { let L = this.dice.filter(d => this.usable(d) && !d.st[id] && !G.get('die', d.type).solid); if (id === 'web' || id === 'stone') n = Math.min(n, this.dice.filter(d => this.usable(d)).length - 2); L = sort ? L.slice().sort(sort) : this.rng.shuffle(L); let k = 0; for (const d of L) { if (k >= n) break; if (this.dieSt(d, id)) k++; } return k; };
  P.top = function () { return this.dice.filter(d => this.usable(d)).sort((a, b) => b.face - a.face)[0]; };
  /* 扯開蛛網／敲碎石殼：花 1 個行動點。uid 指定由誰支付；沒指定就由剩餘行動點最多的英雄支付 */
  P.locked = d => !!d && !d.used && !d.stolenBy && !!(d.st.web || d.st.stone);
  P.freeDie = function (id, uid) { const d = this.dice.find(x => x.id === id); if (this.phase !== 'player' || !this.locked(d)) return false; const L = this.up().filter(x => x.acts > 0), h = uid ? L.find(x => x.uid === uid) : L.sort((a, b) => b.acts - a.acts)[0]; if (!h) return false; h.acts--; const st = d.st.stone ? 'stone' : 'web'; delete d.st.web; delete d.st.stone; this.ev('dieFree', { id, u: h.uid, st, acts: h.acts }); return true; };
  P.flee = function (f) { if (f.dead) return; f.dead = true; f.fled = true; for (const d of this.dice) if (d.stolenBy === f.uid) d.stolenBy = null; this.ev('flee', { u: f.uid }); this.src = this.src.filter(s => s.owner !== f); this.idx = null; };
  G.DIE_ST = { web: ['蛛網', '#d8e0e8', '不能用。選一位英雄花 1 行動點扯開。', '扯開蛛網'], stone: ['石化', '#c8bca0', '不能用。選一位英雄花 1 行動點敲開。', '敲開石殼'], frozen: ['凍結', '#8fd8ff', '點數無法改變。誰用誰累積 2 層冰寒；留著不用，下回合解凍並 +3。'], veil: ['遮蔽', '#8a80a0', '使用時才看得到點數。'], molten: ['熔融', '#ff7a2a', '點數 +4，但使用者受到 5 點火焰傷害。'] };
  /* 凍結的骰子：現在用就把寒氣傳給使用者，冰寒滿 6 層會凍住到下回合結束；留著不用就帶到下回合（combat.js 的 drawDice），解凍時加點數 */
  G.baseRules = { name: '黑暗', icon: 'torch', c: '#9a86c8', hooks: {
    dieUse(C, e) { if (e.die.st.molten) e.a.val += 4; if (e.die.st.veil) { delete e.die.st.veil; C.ev('dieFace', { id: e.die.id, face: e.die.face }); } },
    dieUsed(C, e) { const k = C.tier; if (e.die.st.molten && !e.u.down) C.damage(null, e.u, 3 + k, 'fire', { dot: 1 }); if (e.die.st.frozen && !e.u.down) { const was = e.u.st.stun; C.stack(e.u, 'chill', G.BAL.iceChill); if (!was && e.u.st.stun) C.stack(e.u, 'stun', 2); } },
    roundStart(C) { for (const d of C.dice) if (d.iced) { d.iced = false; delete d.st.frozen; C.boost(d, G.BAL.iceThaw); C.ev('text', { die: d.id, s: '解凍 +' + G.BAL.iceThaw, c: '#8fd8ff' }); } },
    /* 燈火越暗，敵人越強（獎勵也越好，見 run.js） */
    q_die(C, e) { if (e.u && e.u.side === 'foe') e.v += C.dark || 0; },
    dmg(C, e) { if (C.dark && e.u && e.u.side === 'foe' && !e.o.dot) e.mul *= 1 + C.dark * .06; }
  } };
  const S = (id, d) => G.def('status', id, d);
  S('numb', { name: '麻痺', icon: 'spiral', c: '#c8c060', bad: 1, dur: 1, ai: 6, text: () => '下回合少 1 個行動點。', hooks: { q_acts(C, e, u) { if (e.u === u) e.v = Math.max(0, e.v - 1); } } });
  S('charge', { name: '蓄力', icon: 'flame', c: '#ff7a2a', text: () => '下一擊傷害大增。寒冰傷害（護盾擋下也算）或暈眩會打斷。', hooks: { damaged(C, e, u) { if (e.t === u && e.type === 'cold' && e.n > 0) { C.clear(u, 'charge'); C.ev('text', { u: u.uid, s: '冷卻！', c: '#8fd8ff' }); C.ev('intents', {}); } }, applyStatus(C, e, u) { if (e.t === u && e.id === 'stun') { C.clear(u, 'charge'); C.ev('intents', {}); } } } });
  S('reflect', { name: '鏡面', icon: 'mirror', c: '#c8d8f0', dur: 1, text: () => '法術造成的生命損失，一半反彈給施法者。', hooks: { hurt(C, e, u) { if (e.t === u && e.u && e.u.side === 'hero' && e.o.a && e.o.a.skill && e.o.a.skill.kind === 'spell') C.damage(u, e.u, e.n * .5, e.type, { dot: 1 }); } } });
  S('doom', { name: '處刑點名', icon: 'axe', c: '#ff3a5a', bad: 1, text: () => '渡鴉的下一斧會落在這裡。嘲諷或隱匿可避開。' });
  S('shielded', { name: '王權', icon: 'crown', c: '#ffd35a', text: () => '有僕從存活時，受到的傷害 -30%。', hooks: { dmg(C, e, u) { if (e.t === u && C.live().length > 1 && !e.o.dot) e.mul *= .7; } } });
  G.M = { mine: G.H.mine, /* 渡鴉收回自己的點名（別隻渡鴉點的不動） */ unname(C, f) { const id = f.mem.name; f.mem.name = null; if (id && C.get(id) && !C.live().some(x => x !== f && x.mem.name === id)) C.clear(C.get(id), 'doom'); }, alive: C => C.live().length, hurtAlly: (C, f) => C.live().filter(x => x !== f && x.hp < x.max * .75).sort((a, b) => a.hp / a.max - b.hp / b.max)[0], monster: (id, d) => G.def('monster', id, Object.assign({ tags: [], weak: [], resist: [], immune: [], row: 0, cr: 1 }, d)) };
  G.indexStatuses();
})(globalThis.G);
