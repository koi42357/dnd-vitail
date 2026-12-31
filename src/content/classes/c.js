/* 可解鎖職業：邪術師（黑山羊）、聖騎士（龍裔）、武僧（野兔） */
(function (G) {
  'use strict';
  const { skill, talent, sub, mine } = G.H;

  /* ============ 邪術師 CHA ============ */
  /* 收靈魂：每隻怪物只有一個。叫出來的、骨手這類東西沒有靈魂，倒下又站起來的也只收一次，所以拖著不打完也不會多賺。
     只有莫倫用「噬魂」「萬魂齊發」親手打倒的才收得到：不燒燈的打法不會越打越亮，燒掉的要靠最後一擊賺回來 */
  const EAT = 15, GREED = 5, DIM = 60, MORE = 2, deep = C => C.light() <= DIM ? MORE : 0, /* 付完燈火才算：這一招把燈燒過 60 的那一下就開始多打 */ reap = (C, o, t) => { if (!o.mem.eat || t.side !== 'foe' || t.summoned || t.def.prop || t.mem.reaped) return; t.mem.reaped = 1; C.glow(EAT + (o.ref.talents.includes('tk_soul') ? GREED : 0), o, t); };
  G.def('class', 'warlock', {
    name: '邪術師', beast: '黑山羊', hero: '莫倫', main: 'cha', role: '後排・以命換力', ac: 12, acDex: 2, saves: ['will'], stats: { str: 9, dex: 13, con: 14, int: 13, wis: 10, cha: 18 }, hp: 34, hpLv: 3.2, color: '#a050d0', locked: 1,
    res: { name: '燈火', lamp: 1, max: 100, icon: 'lantern', c: '#ffc46a' } /* 用全隊的燈火出招，收了敵人的靈魂再補回來 */, likes: '壞運氣（丟給敵人）', expert: ['occult', 'curse', 'lie'],
    blurb: '莫倫簽下契約時只看了大字。小字寫著：「你的厄運歸我，我的也歸你。」', passive: ['厄運同行', '用「噬魂」或「萬魂齊發」打倒敵人，就把牠的靈魂收進燈籠，燈火 +15。使用 5 點以下的骰子時，再對目標造成 5 點暗影傷害。'], start: ['k_blast', 'k_drain', 'k_burst', 'k_misfortune'],
    hooks: { dieUsed: mine((C, e, o) => { if (e.die.face <= (o.ref.talents.includes('tk_fate') ? 8 : 5)) { if (e.a.tgt && e.a.tgt.side === 'foe' && !e.a.tgt.dead) C.damage(o, e.a.tgt, 5, 'shadow', { dot: 1 }); } }), death(C, e, o) { reap(C, o, e.t); } }
  });
  const K = (id, d) => skill('warlock', id, d);
  K('k_blast', { name: '深淵魔彈', icon: 'orb', kind: 'spell', reach: 'ranged', vs: 'ac', type: 'arcane', anim: 'cast', fx: 'eldritch', lv: [{ d: [1, 10], n: 16 }, { d: [1, 10, 2], n: 13 }, { d: [1, 12, 3], n: 10 }], desc: (p, x) => `造成 ${x.d} 點奧術傷害。骰子 ${p.n} 點以上時再射一道，優先打另一名敵人。`, use(C, a, p) { C.strike(a, a.tgt); if (a.val >= p.n) { const L = C.live(), o = L.filter(f => f !== a.tgt); const t = o.length ? C.rng.pick(o) : L[0]; if (t) C.strike(a, t); } } });
  K('k_drain', { name: '噬魂', icon: 'drop', kind: 'spell', reach: 'ranged', vs: 'fort', type: 'shadow', anim: 'cast', fx: 'drain', cd: 1, lv: [{ d: [1, 8], k: .6 }, { d: [2, 6, 1], k: .6 }, { d: [2, 8, 3], k: .7 }], desc: (p, x) => `造成 ${x.d} 點暗影傷害，其中的 ${Math.round(p.k * 100)}% 變成你的生命。打倒敵人就收走牠的靈魂，燈火 +${EAT}。`, use(C, a, p) { a.src.mem.eat = 1; const r = C.strike(a, a.tgt); a.src.mem.eat = 0; if (r.dmg > 0) C.heal(a.src, r.dmg * p.k, a.src); } });
  K('k_bargain', { name: '黑暗交易', icon: 'coin', kind: 'trick', target: 'die', die: 0, acts: 0, hpCost: 3, perTurn: 2, changesDie: 1, anim: 'buff', fx: 'dice', rar: 0, lv: [{ m: 0 }, { m: 2 }, { m: 4 }], desc: p => `失去 3 點生命，重擲一顆骰子${p.m ? `，擲完再多 ${p.m} 點` : ''}。`, use(C, a, p) { C.reroll(a.die, true); if (p.m) C.boost(a.die, p.m); } });
  K('k_misfortune', { name: '嫁禍', icon: 'curse', kind: 'spell', target: 'foe', reach: 'ranged', offense: 1, need: { max: 7 }, anim: 'cast', fx: 'curse', cd: 1, lv: [{ n: 4 }, { n: 8 }, { n: 8, h: 1 }], desc: p => `把爛骰子丟給敵人，牠的骰子變成一樣的點數，並受到 ${p.n} 點暗影傷害。${p.h ? '再留下蝕印一回合，每一擊傷害 +3。' : ''}`, use(C, a, p) { C.setFoeDie(a.tgt, a.die.face); a.tgt.intent && (a.tgt.intent.plus = Math.min(0, a.tgt.intent.plus)); C.damage(a.src, a.tgt, p.n, 'shadow', { a, dot: 1 }); if (p.h) C.stack(a.tgt, 'hex', 1, a.src); } });
  K('k_hex', { name: '蝕印術', icon: 'eye', kind: 'spell', target: 'foe', reach: 'ranged', die: 0, hpCost: 2, cd: 1, anim: 'cast', fx: 'curse', rar: 0, lv: [{ t: 1 }, { t: 1, w: 1 }, { t: 1, w: 1, hpCost: 0 }], desc: p => `${p.hpCost === 0 ? '' : '失去 2 點生命，'}在一名敵人身上留下蝕印 ${p.t} 回合，牠受到的每一擊傷害 +3${p.w ? '，並且虛弱一回合' : ''}。`, use(C, a, p) { C.stack(a.tgt, 'hex', p.t, a.src); if (p.w) C.stack(a.tgt, 'weak', 1, a.src); } });
  K('k_hadar', { name: '吞噬黑影', icon: 'claw', kind: 'spell', target: 'foes', vs: 'fort', half: 1, type: 'shadow', anim: 'cast', fx: 'dark', hpCost: 4, cd: 2, rar: 1, lv: [{ d: [2, 6] }, { d: [2, 8, 1] }, { d: [3, 8, 1] }], desc: (p, x) => `失去 4 點生命，對所有敵人造成 ${x.d} 點暗影傷害，沒命中也有一半傷害。`, use(C, a) { for (const t of C.live()) C.strike(a, t); } });
  K('k_pact', { name: '惡魔契約', icon: 'scroll', kind: 'trick', target: 'self', die: 0, acts: 0, hpCost: 8, uses: 1, anim: 'buff', fx: 'blood', rar: 2, lv: [{ n: 1 }, { n: 1, uses: 2 }, { n: 2, uses: 2 }], desc: p => `失去 8 點生命，這回合多 ${p.n} 顆 20 點的骰子。${p.uses ? '每場可用兩次。' : ''}`, use(C, a, p) { for (let i = 0; i < p.n; i++) C.addDie({ face: 20 }); } });
  K('k_fear', { name: '恐懼術', icon: 'skull', kind: 'spell', offense: 1, target: 'foes', vs: 'will', anim: 'cast', fx: 'dark', res: 8, cd: 2, rar: 1, lv: [{ t: 1, w: 1 }, { t: 2, w: 1 }, { t: 2, w: 2 }], desc: p => `使命中的敵人${p.w > 1 ? '恐懼並且虛弱兩回合' : p.t > 1 ? '恐懼兩回合，並且虛弱一回合' : '恐懼並且虛弱一回合'}：骰子 -4，造成的傷害 -30%。`, use(C, a, p) { for (const t of C.live()) if (C.contest(a, t, 'will')) { C.stack(t, 'fear', p.t, a.src); C.stack(t, 'weak', p.w, a.src); } } });
  K('k_burst', { name: '萬魂齊發', icon: 'skull', kind: 'spell', reach: 'ranged', auto: 1, type: 'shadow', anim: 'cast', fx: 'souls', noMod: 1, res: 10, cd: 1, hits: (C, a) => a.p.n + deep(C), lv: [{ n: 3, d: [2, 8, 1] }, { n: 4, d: [2, 8, 1] }, { n: 4, d: [2, 10, 3] }], desc: p => `打 ${p.n} 下，每下造成 ${G.dtext(p.d)} 點暗影傷害，必定命中。付完燈火後，剩 ${DIM} 以下就多打 ${MORE} 下。每打倒一名敵人就收走牠的靈魂，燈火 +${EAT}。`, use(C, a, p) { a.src.mem.eat = 1; for (let i = 0, n = p.n + deep(C); i < n; i++) { const t = a.tgt.dead ? C.live()[0] : a.tgt; if (t) C.strike(a, t); } a.src.mem.eat = 0; } });
  talent('warlock', 'tk_gift', { name: '吸取餘魂', icon: 'heart', desc: '任何敵人死亡時，莫倫恢復 6 點生命。', hooks: { death(C, e, o) { if (e.t.side === 'foe') C.heal(o, 6, o); } } });
  talent('warlock', 'tk_debt', { name: '血債', icon: 'drop', desc: '每次付出生命時，獲得 1 層激昂：每層整場戰鬥傷害 +1，最多 5 層。', hooks: { hurt(C, e, o) { if (e.t === o && e.o.cost && (o.st.might || 0) < 5) C.stack(o, 'might', 1); } } });
  talent('warlock', 'tk_fate', { name: '厄運纏身', icon: 'curse', desc: '使用 8 點以下的骰子就會觸發「厄運同行」（原本要 5 點以下）。' });
  talent('warlock', 'tk_agony', { name: '刺骨魔彈', icon: 'orb', desc: '「深淵魔彈」傷害 +2，每打中一下，目標這回合的骰子 -3。', hooks: { dmg: mine((C, e) => { if (e.o.a && e.o.a.skill && e.o.a.skill.id === 'k_blast') e.add += 2; }), hit: mine((C, e) => { if (e.a.skill && e.a.skill.id === 'k_blast') C.foeDie(e.t, -3); }) } });
  talent('warlock', 'tk_skin', { name: '幽影護甲', icon: 'shield', desc: '每回合開始時，莫倫獲得 5 點護盾。', hooks: { roundStart(C, e, o) { C.block(o, 5); } } });
  talent('warlock', 'tk_soul', { name: '貪魂', icon: 'skull', desc: '每收走一個敵人的靈魂，燈火再 +5。' });
  sub('warlock', 'fiend', { name: '魔鬼之約', icon: 'flame', desc: '法術每打中一下，依樓層附加 2／3／4 層燃燒。敵人死亡時，依樓層獲得 7／10／13 點護盾。', hooks: { hit: mine((C, e, o) => C.stack(e.t, 'burn', 1 + C.tier, o)), death(C, e, o) { if (e.t.side === 'foe') C.block(o, 4 + 3 * C.tier); } } });
  sub('warlock', 'oldone', { name: '古神之約', icon: 'eye', desc: '每回合開始時，在隨機一名敵人身上留下蝕印：牠受到的每一擊傷害 +3，這回合的骰子 -4。', hooks: { roundStart(C, e, o) { const L = C.live(); if (L.length) { const t = C.rng.pick(L); C.stack(t, 'hex', 1, o); C.foeDie(t, -4); } } } });

  /* ============ 聖騎士 STR/CHA ============ */
  G.def('class', 'paladin', {
    name: '聖騎士', beast: '蒼藍龍裔', hero: '瓦爾坦', main: 'str', role: '前排・守護隊友', ac: 18, saves: ['fort', 'will'], stats: { str: 17, dex: 9, con: 15, int: 10, wis: 12, cha: 16 }, hp: 43, hpLv: 4.1, color: '#4a86e0', locked: 1,
    res: { name: '誓言', max: 5, start: 1, icon: 'balance', c: '#ffd35a' }, likes: '15 點以上的高點', expert: ['holy', 'guard', 'force'],
    blurb: '瓦爾坦曾經答應守住一個地方，趕到的時候卻已經太晚了。從那天起，他答應過的事，每一件都會做到。', passive: ['天罰', '用 15 點以上的骰子命中時，消耗 1 點誓言，多造成 2d6 點傷害，這一擊也化為神聖傷害（龍息除外）。隊友被敵人打傷時，獲得 1 點誓言。'], start: ['p_hammer', 'p_lay', 'p_aura', 'p_challenge'],
    hooks: {
      hurt(C, e, o) { if (e.t !== o && e.t.side === 'hero' && e.u && e.u.side === 'foe') C.gain(o, 1); },
      strike: mine((C, e, o) => { const th = o.ref.talents.includes('tp_smite') ? 12 : 15; if (e.a.counter || !e.a.skill || e.a.skill.id === 'p_breath' || o.res < 1 || e.a.val < th || (e.pre ? e.r.hit === false : !e.r.hit)) return; e.base += C.rl(e, [2, 6]) + Math.floor(C.lvl / 4); e.type = 'holy'; if (!e.pre) { C.gain(o, -1); C.ev('smite', { tg: e.t.uid }); C.fire('smite', { u: o, t: e.t }); } })
    }
  });
  const P = (id, d) => skill('paladin', id, d);
  P('p_hammer', { name: '審判之鎚', icon: 'hammer', kind: 'attack', reach: 'melee', vs: 'ac', type: 'blunt', anim: 'heavy', fx: 'hammer', lv: [{ d: [1, 10] }, { d: [2, 8] }, { d: [2, 10, 2] }], desc: (p, x) => `造成 ${x.d} 點鈍擊傷害。`, use(C, a) { C.strike(a, a.tgt); } });
  P('p_lay', { name: '聖療', icon: 'heart', kind: 'support', target: 'ally', anim: 'cast', fx: 'heal', uses: 2, lv: [{ h: 8 }, { h: 12 }, { h: 17 }], desc: (p, x) => `恢復 ${p.h + x.m('cha') + 1}~${p.h + x.m('cha') + 5} 點生命，骰子越高越多。`, use(C, a, p) { C.heal(a.tgt, p.h + C.mod(a.src, 'cha') + Math.ceil(a.val / 4), a.src); } });
  P('p_aura', { name: '守護光環', icon: 'sun', kind: 'support', target: 'allies', anim: 'buff', fx: 'bless', cd: 1, lv: [{ b: 3 }, { b: 5 }, { b: 7 }], desc: p => `全隊所有防禦 +2，更難被打中，並獲得 ${p.b} 點護盾。`, use(C, a, p) { for (const h of C.up()) { C.stack(h, 'aura', 1); C.block(h, p.b, a.src); } } });
  P('p_challenge', { name: '上前叫陣', icon: 'target', kind: 'support', target: 'foe', reach: 'ranged', offense: 1, anim: 'buff', fx: 'mark', lv: [{ n: 4, b: 5 }, { n: 5, b: 8 }, { n: 7, b: 11 }], desc: p => `獲得 ${p.b} 點護盾並嘲諷敵人，牠們的單體攻擊只能打你。被叫陣的那名，這回合的骰子 -${p.n}。`, use(C, a, p) { C.stack(a.src, 'taunt', 1); C.block(a.src, p.b, a.src); C.foeDie(a.tgt, -p.n); } });
  P('p_breath', { name: '龍息', icon: 'flame', kind: 'attack', target: 'foes', vs: 'ref', half: 1, type: 'fire', stat: 'cha', anim: 'cast', fx: 'breath', cd: 3, rar: 1, lv: [{ d: [2, 6], b: 2 }, { d: [3, 6], b: 3 }, { d: [4, 6, 2], b: 4 }], desc: (p, x) => `噴吐烈焰，對所有敵人造成 ${x.d} 點火焰傷害，沒命中也有一半傷害。命中時附加 ${p.b} 層燃燒。`, use(C, a, p) { for (const t of C.live()) if (C.strike(a, t).hit) C.stack(t, 'burn', p.b, a.src); } });
  P('p_weapon', { name: '聖光加持', icon: 'hammer', kind: 'support', target: 'self', die: 0, res: 2, uses: 1, anim: 'buff', fx: 'bless', rar: 1, lv: [{ n: 3 }, { n: 5 }, { n: 5, acts: 0 }], desc: p => `整場戰鬥傷害 +${p.n}。${p.acts === 0 ? '不耗行動點。' : ''}`, use(C, a, p) { C.stack(a.src, 'might', p.n); } });
  P('p_martyr', { name: '代受苦難', icon: 'shield', kind: 'support', target: 'other', anim: 'buff', fx: 'ward', cd: 1, rar: 1, lv: [{ b: 6 }, { b: 9 }, { b: 13 }], desc: p => `獲得 ${p.b} 點護盾，本回合替一名隊友承受攻擊。`, use(C, a, p) { C.block(a.src, p.b, a.src); C.stack(a.tgt, 'guarded', 1); a.tgt.mem.guard = a.src.uid; } });
  G.def('status', 'guarded', { name: '受庇護', icon: 'shield', c: '#ffd35a', dur: 1, text: () => '攻擊會由守護者代為承受。', hooks: { foeTarget(C, e, u) { if (e.t === u) { const g = C.get(u.mem.guard); if (g && !g.down && g !== u) e.t = g; } } } });
  P('p_wrath', { name: '制裁', icon: 'hammer', kind: 'attack', reach: 'melee', vs: 'ac', type: 'holy', anim: 'heavy', fx: 'wrath', need: { min: 13 }, res: 1, cd: 2, rar: 2, lv: [{ d: [2, 8] }, { d: [3, 8] }, { d: [4, 8] }], desc: (p, x) => `造成 ${x.d} 點神聖傷害，命中時敵人暈眩，一回合不能動。`, use(C, a) { if (C.strike(a, a.tgt).hit) C.stack(a.tgt, 'stun', 1, a.src); } });
  P('p_prayer', { name: '晨禱', icon: 'candle', kind: 'support', target: 'allies', anim: 'buff', fx: 'bless', res: 2, cd: 3, rar: 1, lv: [{ h: 5 }, { h: 8 }, { h: 12 }], desc: p => `全隊恢復 ${p.h} 點生命，並移除 1 個負面狀態。`, use(C, a, p) { for (const h of C.up()) { C.heal(h, p.h, a.src); C.cleanse(h, 1); } } });
  talent('paladin', 'tp_smite', { name: '嚴懲不貸', icon: 'sun', desc: '用 12 點以上的骰子命中就會觸發「天罰」（原本要 15 點以上）。' });
  talent('paladin', 'tp_wall', { name: '壁壘', icon: 'shield', desc: '瓦爾坦每次獲得護盾時多 3 點。', hooks: { gainBlock(C, e, o) { if (e.t === o) e.n += 3; } } });
  talent('paladin', 'tp_oath', { name: '誓言不移', icon: 'candle', desc: '誓言上限 +2，戰鬥開始時多 2 點誓言。', hooks: { q_resMax: mine((C, e) => { e.v += 2; }), q_resStart: mine((C, e) => { e.v += 2; }) } });
  talent('paladin', 'tp_scale', { name: '龍鱗', icon: 'scale', desc: '受到的每一擊傷害 -2。', hooks: { dmg(C, e, o) { if (e.t === o && !e.o.dot) e.each -= 2; } } });
  talent('paladin', 'tp_zeal', { name: '滿腔熱血', icon: 'heart', desc: '觸發天罰時，恢復 5 點生命。', hooks: { smite: mine((C, e, o) => C.heal(o, 5, o)) } });
  talent('paladin', 'tp_pres', { name: '威儀', icon: 'crown', desc: '魅力檢定 +3。全隊意志防禦 +2。', check: { cha: 3 }, hooks: { q_will(C, e) { if (e.u.side === 'hero') e.v += 2; } } });
  sub('paladin', 'devotion', { name: '守護之誓', icon: 'sun', desc: '天罰也會恢復傷勢最重的隊友 4 點生命。戰鬥開始時，全隊獲得守護光環兩回合。', hooks: { smite: mine((C, e, o) => { const t = C.up().sort((a, b) => a.hp / a.max - b.hp / b.max)[0]; C.heal(t, 4, o); }), roundStart(C) { if (C.round === 1) for (const h of C.up()) C.stack(h, 'aura', 2); } } });
  sub('paladin', 'vengeance', { name: '復仇之誓', icon: 'sword', desc: '隊友每被敵人打傷一次，瓦爾坦下一次攻擊傷害 +5，最多 +15。', hooks: { hurt(C, e, o) { if (e.t !== o && e.t.side === 'hero' && e.u && e.u.side === 'foe') o.mem.veng = Math.min(15, (o.mem.veng || 0) + 5); }, strike: mine((C, e, o) => { if (o.mem.veng && !e.a.counter) { e.base += o.mem.veng; if (!e.pre) o.mem.veng = 0; } }) } });

  /* ============ 武僧 DEX/WIS ============ */
  G.def('class', 'monk', {
    name: '武僧', beast: '玉兔', hero: '白杵', main: 'dex', role: '前排・連擊', ac: 13, acDex: 4, saves: ['ref'], acts: 3, stats: { str: 12, dex: 17, con: 13, int: 10, wis: 15, cha: 9 }, hp: 39, hpLv: 3.7, color: '#4ac0a0', locked: 1,
    res: { name: '氣', max: 6, start: 2, icon: 'orb', c: '#7affd0' }, likes: '由小到大的順序', expert: ['stealth', 'insight', 'endure'],
    blurb: '月兔搗了一千年的藥，白杵只學會一件事：先輕，再重，最後那一下要連天空也聽得見。', passive: ['連環', '每回合有 3 個行動點，並多 1 顆 1~8 點的骰子。用的骰子比上一顆大，連環就 +1，否則歸零。每層連環使本回合每一擊傷害 +2。'], start: ['m_fist', 'm_kick', 'm_flow', 'm_dodge'],
    hooks: {
      roundStart(C, e, o) { o.mem.combo = 0; o.mem.lastDie = 0; if (!o.down) C.addDie({ face: C.rng.die(8) }); },
      dieUse: mine((C, e, o) => { const v = e.die.face; const ge = o.ref.talents.includes('tm_wind'); if (o.mem.lastDie && (ge ? v >= o.mem.lastDie : v > o.mem.lastDie)) { o.mem.combo = (o.mem.combo || 0) + 1; C.ev('text', { u: o.uid, s: '連環 ' + o.mem.combo, c: '#7affd0' }); } else if (o.mem.lastDie && !ge) o.mem.combo = 0; o.mem.lastDie = v; }),
      strike: mine((C, e, o) => { let c = o.mem.combo || 0; if (e.pre && e.a.die && o.mem.lastDie) { c = e.a.die.face > o.mem.lastDie || (o.ref.talents.includes('tm_wind') && e.a.die.face === o.mem.lastDie) ? c + 1 : o.ref.talents.includes('tm_wind') ? c : 0; } if (!e.a.counter) e.base += c * (o.ref.talents.includes('tm_tide') ? 4 : 2); })
    }
  });
  const M = (id, d) => skill('monk', id, d);
  M('m_fist', { name: '徒手連擊', icon: 'fist', kind: 'attack', reach: 'melee', vs: 'ac', type: 'blunt', anim: 'stab', fx: 'punch', lv: [{ d: [1, 6, 1] }, { d: [1, 8, 2] }, { d: [1, 10, 3] }], desc: (p, x) => `造成 ${x.d} 點鈍擊傷害，命中時獲得 1 點氣。`, use(C, a) { if (C.strike(a, a.tgt).hit) C.gain(a.src, 1); } });
  M('m_kick', { name: '迴旋踢', icon: 'boot', kind: 'attack', reach: 'melee', vs: 'ac', type: 'blunt', anim: 'kick', fx: 'kick', res: 1, lv: [{ d: [1, 10, 1], n: 4 }, { d: [1, 12, 2], n: 5 }, { d: [2, 10, 2], n: 6 }], desc: (p, x) => `造成 ${x.d} 點鈍擊傷害，命中時目標這回合的骰子 -${p.n}，更難打中你們。`, use(C, a, p) { if (C.strike(a, a.tgt).hit) C.foeDie(a.tgt, -p.n); } });
  M('m_flow', { name: '導氣', icon: 'spiral', kind: 'trick', target: 'die', die: 0, acts: 0, res: 1, perTurn: 2, changesDie: 1, anim: 'buff', fx: 'dice', lv: [{ n: 4 }, { n: 5 }, { n: 7 }], desc: p => `一顆骰子多 ${p.n} 點，最高 20 點。${20 - p.n} 點以上的骰子加上去就能重擊。`, use(C, a, p) { C.setFace(a.die, a.die.face + p.n); } });
  M('m_dodge', { name: '閃身', icon: 'feather', kind: 'support', target: 'self', res: 1, anim: 'block', fx: 'ward', lv: [{ b: 4 }, { b: 7 }, { b: 10 }], desc: p => `所有防禦 +4，更難被打中，並獲得 ${p.b} 點護盾。`, use(C, a, p) { C.stack(a.src, 'ward', 1); C.block(a.src, p.b, a.src); } });
  M('m_stun', { name: '震懾拳', icon: 'fist', kind: 'attack', reach: 'melee', vs: 'fort', type: 'blunt', anim: 'stab', fx: 'palm', res: 2, cd: 2, rar: 1, lv: [{ d: [1, 6] }, { d: [1, 10, 1] }, { d: [2, 8, 1] }], desc: (p, x) => `造成 ${x.d} 點鈍擊傷害，命中時敵人暈眩，一回合不能動。`, use(C, a) { if (C.strike(a, a.tgt).hit) C.stack(a.tgt, 'stun', 1, a.src); } });
  M('m_leap', { name: '飛踢', icon: 'wing', kind: 'attack', reach: 'leap', vs: 'ac', type: 'blunt', anim: 'kick', fx: 'kick', cd: 1, rar: 0, lv: [{ d: [1, 10] }, { d: [1, 12, 2] }, { d: [2, 10, 2] }], desc: (p, x) => `躍過前排造成 ${x.d} 點鈍擊傷害，對後排敵人 +50%。`, pmul: (C, a, t) => t.row === 1 ? 1.5 : 1, use(C, a) { C.strike(a, a.tgt); } });
  M('m_hundred', { name: '百裂拳', icon: 'fist', kind: 'attack', reach: 'melee', vs: 'ac', type: 'blunt', anim: 'stab', fx: 'flurry', noMod: 1, hits: (C, a, p) => p.k, res: 2, cd: 2, rar: 2, lv: [{ d: [1, 4, 1], k: 4 }, { d: [1, 6, 1], k: 4 }, { d: [1, 6, 2], k: 5 }], desc: p => `連續攻擊 ${p.k} 次，每次 ${G.dtext(p.d)} 點傷害，連環的加成每一次都算。`, use(C, a, p) { for (let i = 0; i < p.k; i++) { const t = a.tgt.dead ? C.live().find(f => f.row === 0) || C.live()[0] : a.tgt; if (t) C.strike(a, t); } } });
  M('m_calm', { name: '止水', icon: 'drop', kind: 'support', target: 'self', anim: 'buff', fx: 'heal', cd: 2, rar: 1, lv: [{ h: 7 }, { h: 11 }, { h: 15 }], desc: (p, x) => `恢復 ${p.h + x.m('wis')} 點生命，移除所有負面狀態，並獲得 1 點氣。`, use(C, a, p) { C.cleanse(a.src); C.heal(a.src, p.h + C.mod(a.src, 'wis'), a.src); C.gain(a.src, 1); } });
  M('m_wave', { name: '月輪氣勁', icon: 'moon', kind: 'attack', target: 'foes', vs: 'ref', half: 1, type: 'arcane', stat: 'wis', anim: 'cast', fx: 'wave', res: 3, cd: 2, rar: 1, lv: [{ d: [2, 6] }, { d: [2, 8, 2] }, { d: [3, 8, 2] }], desc: (p, x) => `對所有敵人造成 ${x.d} 點奧術傷害，沒命中也有一半傷害。`, use(C, a) { for (const t of C.live()) C.strike(a, t); } });
  talent('monk', 'tm_iron', { name: '鐵拳', icon: 'fist', desc: '「徒手連擊」與「百裂拳」的每一擊傷害 +2。', hooks: { dmg: mine((C, e) => { const s = e.o.a && e.o.a.skill; if (s && (s.id === 'm_fist' || s.id === 'm_hundred')) e.each += 2; }) } });
  talent('monk', 'tm_wind', { name: '疾風', icon: 'wing', desc: '骰子和上一顆一樣大，連環也會 +1；比上一顆小，連環不會歸零。' });
  talent('monk', 'tm_tide', { name: '驚濤', icon: 'spiral', desc: '每層連環使每一擊傷害 +4（原本是 +2）。' });
  talent('monk', 'tm_empty', { name: '空明', icon: 'feather', desc: '每場戰鬥開始時，閃避接下來 2 次攻擊。', hooks: { battleStart(C, e, o) { C.stack(o, 'evade', 2); } } });
  talent('monk', 'tm_breath', { name: '吐納', icon: 'orb', desc: '每回合開始時獲得 1 點氣。', hooks: { roundStart(C, e, o) { C.gain(o, 1); } } });
  talent('monk', 'tm_step', { name: '輕身', icon: 'boot', desc: '護甲 +2。敏捷與感知檢定 +1。', check: { dex: 1, wis: 1 }, hooks: { q_ac: mine((C, e) => { e.v += 2; }) } });
  sub('monk', 'openhand', { name: '連環掌宗', icon: 'fist', desc: '有連環時，每打中一下，目標露出破綻，這回合的骰子 -3。對有破綻的目標，傷害依樓層 +2／3／4。', hooks: { hit: mine((C, e, o) => { if (o.mem.combo) { C.stack(e.t, 'exposed', 1, o); C.foeDie(e.t, -3); } }), dmg: mine((C, e) => { if (!e.o.dot && e.t.st.exposed) e.add += 1 + C.tier; }) } });
  sub('monk', 'shadow', { name: '暗影宗', icon: 'mask', desc: '戰鬥開始時處於隱匿。從隱匿出手必定重擊，每一擊傷害 +12。', hooks: { battleStart(C, e, o) { C.stack(o, 'hidden', 1); }, attack: mine((C, e, o) => { if (o.st.hidden) e.crit = 1; }), strike: mine((C, e, o) => { if (o.st.hidden && !e.a.counter) e.base += 12; }) } });
  G.indexStatuses();
})(globalThis.G);
