/* 菁英詞綴：同一隻怪配上不同詞綴，就是完全不同的對手 */
(function (G) {
  'use strict';
  const A = (id, d) => G.def('affix', id, d);
  const T = C => C.tier;
  /* 菁英身上的詞綴比一般怪物重 */
  const E = (o, n) => o.elite ? Math.round(n * 1.5) : n;
  /* 每打中一下附加的狀態寫在 adds，意圖上的圖示讀同一份 */
  const ADD = f => ({ adds: f, hooks: { foeHit(C, e, o) { if (e.u !== o) return; const a = f(C, o); for (const k in a) C.stack(e.t, k, a[k]); } } });
  A('swift', { name: '迅捷', c: '#8affe0', desc: '骰子 +3，更容易打中你們。', hooks: { q_die(C, e, o) { if (e.u === o) e.v += 3; } } });
  A('plated', { name: '鐵壁', c: '#a8b8c8', desc: '每回合開始獲得護盾。', hooks: { roundStart(C, e, o) { C.block(o, E(o, 4 + 4 * T(C))); } } });
  A('thorny', { name: '荊刺', c: '#8ab85a', desc: '近戰打中牠的人會受傷。', hooks: { battleStart(C, e, o) { C.stack(o, 'thorns', E(o, 1 + 2 * T(C))); } } });
  A('vampire', { name: '嗜血', c: '#d02040', desc: '恢復造成傷害的六成。', hooks: { foeHit(C, e, o) { if (e.u === o && e.n > 0) C.heal(o, e.n * .6, o); } } });
  A('venom', { name: '劇毒', c: '#7ed04a', desc: '每打中一下，附加中毒。', ...ADD((C, o) => ({ poison: E(o, 1 + T(C)) })) });
  A('volatile', { name: '爆裂', c: '#ff8a3a', desc: '死亡時爆炸，傷害全隊。', hooks: { whenDown: 1, death(C, e, o) { if (e.t === o) { C.ev('fx', { u: o.uid, fx: 'fireball' }); for (const h of C.up()) C.damage(null, h, E(o, 3 + 4 * T(C)), 'fire', { dot: 1 }); } } } });
  A('hexing', { name: '咒縛', c: '#b46bff', desc: '每打中一下，附加反噬。', ...ADD(() => ({ jinx: 2 })) });
  A('mending', { name: '不息', c: '#7ae08a', desc: '每回合恢復 7% 生命，燃燒或中毒時停止。', hooks: { roundEnd(C, e, o) { if (!o.dead && !o.st.burn && !o.st.poison) C.heal(o, o.max * .07, o); } } });
  A('blazing', { name: '熾燃', c: '#ff6a2a', desc: '每打中一下，附加燃燒。', ...ADD((C, o) => ({ burn: E(o, 1 + T(C)) })) });
  A('gelid', { name: '凜寒', c: '#8fd8ff', desc: '每打中一下，附加冰寒。', ...ADD(() => ({ chill: 2 })) });
  A('dimming', { name: '噬光', c: '#5a5070', desc: '每次行動吞食 3 點燈火。燈火越暗，牠越強。', hooks: { foeActed(C, e, o) { if (e.u === o) { C.lightLoss = (C.lightLoss || 0) + 3; C.lit(); C.ev('light', { n: -3 }); } }, dmg(C, e, o) { if (e.u === o && !e.o.dot) e.add += Math.max(0, C.dark - 1) * 2; } } });
  A('fated', { name: '天命', c: '#ffd35a', desc: '牠的骰子不會低於 10 點。', hooks: { foePlan(C, e, o) { if (e.u === o && e.it.face < 10) e.it.face = 10; } } });
  A('commander', { name: '統帥', c: '#ff9a5a', desc: '存活時，其他敵人傷害 +25%。', hooks: { dmg(C, e, o) { if (e.u && e.u !== o && e.u.side === 'foe' && !e.o.dot) e.mul *= 1.25; } } });
  A('elusive', { name: '縹緲', c: '#c8e8ff', desc: '每隔一回合，閃避一次攻擊。', hooks: { roundStart(C, e, o) { if (C.round % 2) C.stack(o, 'evade', 1); } } });
})(globalThis.G);
