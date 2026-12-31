/* 第二層怪物：熔晶窯爐、霜寂修道院 */
(function (G) {
  'use strict';
  const { monster } = G.M;
  monster('imp', {
    name: '爐火小鬼', tier: 2, cr: .85, hp: 34, ac: 15, fort: 11, ref: 16, will: 12, atk: 7, row: 1, weak: ['cold', 'holy'], resist: ['fire'], immune: ['burn'], tags: ['fiend'], voice: ['foe_cackle', 1.35],
    desc: '會說話的火星。第一句就是謊話。', trait: ['惡作劇', '把你下回合的一顆骰子變成 1 點。'], tip: '讓狐狸把那顆 1 翻回 20。',
    moves: { bolt: { name: '火焰彈', w: 3, d: [2, 5, 1], type: 'fire', vs: 'ref', half: 1, ranged: 1, anim: 'cast', fx: 'fire' }, prank: { name: '掉包', w: 2.4, cd: 2, tg: 'one', kind: 'curse', anim: 'cast', fx: 'dark', use(C, f) { f.mem.prank = 1; }, text: '下回合把 1 顆骰子變成 1 點' }, blink: { name: '竄逃', w: 1.2, cd: 3, tg: 'self', kind: 'buff', anim: 'buff', fx: 'smoke', use(C, f) { C.stack(f, 'evade', 1); }, text: '避開下一次攻擊' } },
    hooks: { roundStart(C, e, o) { if (o.mem.prank) { o.mem.prank = 0; const L = C.dice.filter(d => C.usable(d) && !G.get('die', d.type).solid && d.face > 1); if (L.length) { const d = C.rng.pick(L); C.setFace(d, 1); C.ev('text', { u: o.uid, s: '嘻嘻！', c: '#ff8a3a' }); } } } }
  });
  monster('golem', {
    name: '熔渣魔像', tier: 2, cr: 1.5, hp: 64, ac: 13, fort: 17, ref: 8, will: 11, atk: 7, weak: ['cold', 'bolt'], resist: ['fire', 'slash', 'pierce'], immune: ['poison', 'bleed', 'fear', 'burn'], tags: ['construct'], voice: ['foe_rock', .72],
    desc: '工匠倒廢玻璃的坑，幾百年後站了起來。', trait: ['過熱', '一回合蓄力、一回合重擊。蓄力時會把你最高的骰子烤到發燙：點數 +2，但會燙到用的人。蓄力時被寒冰傷害命中，重擊只剩四成力道；被暈眩則整個打斷。兩種都會讓骰子涼掉。'], tip: '發燙的骰子給生命多的人用。重擊前留好護盾，或用寒冰澆熄牠。',
    ai: (C, f) => f.st.charge ? 'slam' : f.last === 'heat' ? 'fist' : 'heat', /* 蓄力被打斷時先揮一拳，下回合再重新蓄力 */
    moves: { heat: { name: '過熱蓄力', tg: 'self', kind: 'charge', anim: 'buff', fx: 'fire', use(C, f) { C.stack(f, 'charge', 1); C.block(f, 6 + 3 * C.tier); f.mem.hot = 1; }, text: '獲得護盾，下回合重擊，並讓你最高的骰子發燙' }, slam: { name: '熔岩重擊', d: [3, 8, 6], type: 'fire', vs: 'ac', anim: 'heavy', fx: 'quake', tg: 'one', use(C, f) { C.clear(f, 'charge'); }, text: '蓄力後的一擊' }, fist: { name: '渣塊揮擊', d: [1, 10, 2], type: 'blunt', fx: 'impact' } },
    /* 蓄力被打斷後，重擊只剩四成力道（頭上的預告數字會跟著變小） */
    hooks: { dmg(C, e, o) { if (e.u === o && !o.st.charge && e.o.move === o.def.moves.slam) e.mul *= .4; }, roundStart(C, e, o) { const on = o.mem.hot; o.mem.hot = 0; if (!on || !o.st.charge) return; const d = C.top(0, d => !G.dieHeat(d) && !G.get('die', d.type).solid); if (d) C.dieSt(d, 'hot', o.uid); } }
  });
  monster('hound', {
    name: '燼火獵犬', tier: 2, cr: 1.5, hp: 40, ac: 14, fort: 13, ref: 15, will: 10, atk: 8, weak: ['cold'], resist: ['fire'], immune: ['burn'], tags: ['beast'], voice: 'foe_bark',
    desc: '你看見第一雙眼睛時，其他的已繞到背後。', trait: ['獵群', '場上每有一隻其他獵犬，傷害 +2。總是撲向最虛弱的獵物。'], tip: '先減少數量；保護受傷的人。',
    moves: { bite: { name: '咬喉', w: 3, d: [1, 10, 2], tg: 'weak', type: 'pierce', fx: 'bite' }, breath: { name: '火焰吐息', w: 2, cd: 3, tg: 'all', vs: 'ref', half: 1, d: [1, 8, 1], type: 'fire', anim: 'cast', fx: 'breath', adds: { burn: t => 1 + t }, text: '附加燃燒' }, maul: { name: '撲倒', w: 1.5, cd: 2, tg: 'weak', d: [1, 8, 1], vs: 'fort', type: 'blunt', fx: 'claw', adds: { exposed: 1 }, text: '命中時露出破綻' } },
    hooks: { dmg(C, e, o) { if (e.u === o && !e.o.dot) e.add += 2 * C.live().filter(x => x !== o && x.def.id === 'hound').length; } }
  });
  monster('armor', {
    name: '空心甲冑', tier: 2, cr: 1.1, hp: 48, ac: 17, fort: 15, ref: 11, will: 10, atk: 8, weak: ['bolt', 'blunt'], resist: ['slash', 'pierce'], immune: ['poison', 'bleed', 'fear'], tags: ['construct'], voice: 'foe_clank',
    desc: '裡面沒有人，但它記得主人的每一招。', trait: ['見招拆招', '近戰沒打中牠時，會立刻遭到反擊。'], tip: '用高點數打，或從遠處攻擊。',
    moves: { cleave: { name: '制式斬擊', w: 3, d: [1, 12, 2], type: 'slash', fx: 'slash' }, thrust: { name: '突刺', w: 2, cd: 1, d: [1, 10, 2], tg: 'back', type: 'pierce', anim: 'stab', fx: 'stab' }, wall: { name: '結陣', w: 1.5, cd: 3, tg: 'allies', kind: 'guard', anim: 'block', fx: 'guard', use(C) { for (const x of C.live()) C.block(x, 5 + 3 * C.tier); }, text: '全體獲得護盾' } },
    hooks: { missed(C, e, o) { if (e.t === o && e.a.skill && e.a.skill.reach === 'melee' && !o.st.stun && !e.u.down) { C.ev('counter', { src: o.uid, tg: e.u.uid, name: '拆招' }); C.damage(o, e.u, C.roll([1, 6, 1]) * o.dk, 'slash', { counter: 1 }); } } }
  });
  monster('frostmonk', {
    name: '凍誓修士', tier: 2, cr: 1.15, hp: 42, ac: 13, fort: 13, ref: 12, will: 15, atk: 7, row: 1, weak: ['fire'], resist: ['cold'], immune: ['chill'], tags: ['undead'], voice: 'foe_chant',
    desc: '他們發誓等神回答才開口，誓言卻凍住了。', trait: ['沉默戒律', '使人沉默、無法施法。死亡時爆出冰霜，全隊受傷並冰寒。'], tip: '打倒牠前，先顧好全隊的生命。',
    moves: { psalm: { name: '冰霜詩篇', w: 3, d: [1, 10, 1], type: 'cold', vs: 'will', ranged: 1, anim: 'cast', fx: 'frost', adds: { chill: 2 }, text: '附加冰寒' }, silence: { name: '緘口', w: 2, cd: 3, tg: 'one', ranged: 1, vs: 'will', kind: 'curse', anim: 'cast', fx: 'curse', d: [1, 4], type: 'mind', adds: { silence: 1 }, text: '命中時沉默（無法施法）' }, pray: { name: '寒禱', w: 1.6, cd: 3, tg: 'allies', kind: 'guard', anim: 'buff', fx: 'frost', use(C, f) { for (const x of C.live()) { C.block(x, 4 + 2 * C.tier); C.heal(x, 3 * C.tier, f); } }, text: '全體護盾與治療' } },
    hooks: { whenDown: 1, death(C, e, o) { if (e.t === o) { C.ev('fx', { u: o.uid, fx: 'frost' }); for (const h of C.up()) { C.damage(o, h, 2 * C.tier, 'cold', { dot: 1 }); C.stack(h, 'chill', 1); } } } }
  });
  monster('gargoyle', {
    name: '石像鬼', tier: 2, cr: 1.2, hp: 50, ac: 15, fort: 16, ref: 11, will: 12, atk: 8, weak: ['blunt', 'bolt'], resist: ['slash', 'pierce', 'fire'], immune: ['poison', 'bleed'], tags: ['construct'], voice: ['foe_rock', 1.12],
    desc: '牠是屋簷上少掉的那一塊。', trait: ['石化姿態', '縮成石像時護盾不會消失、傷害減半並恢復生命。'], tip: '牠縮起來時，先打別隻。',
    moves: { dive: { name: '俯衝', w: 3, d: [2, 7, 1], type: 'blunt', anim: 'heavy', fx: 'dive' }, talon: { name: '石爪', w: 2, d: [1, 8, 1], hits: 1, tg: 'two', type: 'slash', fx: 'claw' }, stone: { name: '石化姿態', w: 2.2, cd: 3, tg: 'self', kind: 'guard', anim: 'block', fx: 'guard', use(C, f) { C.stack(f, 'fortify', 1); C.block(f, 6 + 3 * C.tier); C.heal(f, f.max * .15, f); }, text: '大幅減傷並恢復生命' } }
  });
  monster('frostspirit', {
    name: '霜靈', tier: 2, cr: 1.1, hp: 35, ac: 14, fort: 11, ref: 16, will: 14, atk: 7, row: 1, weak: ['fire'], resist: ['cold', 'pierce'], immune: ['chill', 'poison', 'bleed'], tags: ['spirit'], voice: ['foe_shriek', 1.15],
    desc: '修道院最後一個冬天，學會了走路。', trait: ['凍結命運', '凍住你下回合的骰子：點數無法改變，使用時會受寒冰傷害。'], tip: '照原點數用掉就好。',
    moves: { spike: { name: '冰錐', w: 3, d: [2, 5, 1], type: 'cold', vs: 'ref', ranged: 1, anim: 'cast', fx: 'frost', adds: { chill: 2 }, text: '附加冰寒' }, freeze: { name: '凍結命運', w: 2, cd: 2, tg: 'all', kind: 'curse', anim: 'cast', fx: 'frost', show: { fx: 'freeze' }, use(C, f) { f.mem.fr = 3; }, text: '下回合凍結 3 顆骰子' }, nova: { name: '霜爆', w: 1.6, cd: 3, tg: 'all', d: [1, 6, 1], vs: 'fort', half: 1, type: 'cold', anim: 'cast', fx: 'nova', adds: { chill: 1 }, text: '附加冰寒' } },
    hooks: { roundStart(C, e, o) { if (o.mem.fr) { C.hexDice(o.mem.fr, 'frozen'); o.mem.fr = 0; } } }
  });
  monster('mirror', {
    name: '鏡中客', tier: 2, cr: 1.35, hp: 42, ac: 14, fort: 12, ref: 14, will: 14, atk: 8, weak: ['blunt', 'bolt'], resist: ['arcane', 'holy', 'shadow'], immune: ['bleed', 'charm'], tags: ['construct', 'spirit'], voice: ['glass_crack', .8],
    desc: '牠和你一模一樣，只是笑得早一點。', trait: ['交換倒影', '每隔一回合，把自己的骰子和你最高的骰子對調。鏡面時反彈法術。'], tip: '壓低牠換到的骰子；鏡面時用武器打。',
    moves: { slash: { name: '倒影斬', w: 3, d: [1, 10, 2], type: 'slash', fx: 'slash' }, reflect: { name: '鏡面', w: 2, cd: 3, tg: 'self', kind: 'guard', anim: 'buff', fx: 'mirror', use(C, f) { C.stack(f, 'reflect', 1); C.block(f, 5 + 2 * C.tier); }, text: '獲得護盾，並反彈一半法術傷害' }, shards: { name: '碎鏡', w: 1.8, cd: 2, tg: 'all', d: [1, 6, 1], vs: 'ref', half: 1, type: 'pierce', anim: 'cast', fx: 'glass', adds: { bleed: 2 }, text: '附加流血' } },
    hooks: { roundStart(C, e, o) { if (C.round % 2 === 0 && o.intent) { const d = C.top(); if (d && G.seen(d) > o.intent.face && !d.st.frozen && !G.get('die', d.type).solid) { const x = d.face; C.setFace(d, o.intent.face); o.intent.face = x; C.ev('text', { u: o.uid, s: '交換倒影', c: '#c8d8f0' }); } } } }
  });
})(globalThis.G);
