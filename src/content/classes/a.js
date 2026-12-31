/* 戰士（虎）、盜賊（狐）、野蠻人（熊） */
(function (G) {
  'use strict';
  const { skill, talent, sub, mine } = G.H;

  /* 赫崗的應對：自己的回合先選好（mem.rea），敵人打他的那一刻才觸發，才花不屈。
     招式寫 react: 1；on(C, o, W, p) 回傳這一下的數字（W 是正要受的傷害，沒打中就沒有），put 在事件之後做，after 在這一下打完之後做；miss: 1 是沒打中也觸發 */
  const respond = (C, o, f, W) => {
    const s = o.skills.find(k => k.id === o.mem.rea); if (!s || !s.def.react || (W ? !(W.n > 0) : !s.def.miss)) return; const c = C.cost(o, s); if (c.res2 > o.res2 || W && C.phase === 'enemy' && C.saves(o, s, c.res2, o.res2, W.n, C.blows(o, f))) return;
    if (c.res2) C.gain(o, -c.res2, 2); if (c.shell) C.flags.shell = 1; const p = C.skillP(s), n = s.def.on ? s.def.on(C, o, W, p) : 0; o.mem.re = { s, n }; C.ev('react', { u: o.uid, id: s.id, tg: f.uid, name: s.def.name, n, cost: c.res2 }); if (s.def.put) s.def.put(C, o, n); C.fire('react', { u: o, t: f, s, n });
  };
  /* 敵人打他一下，有沒有打中都算：記住是誰、得不屈，再看要不要應對 */
  const struck = (C, o, f, W) => { const L = o.mem.by = o.mem.by || []; if (!L.includes(f.uid)) L.push(f.uid); o.mem.in = W ? 1 : 0; C.gain(o, 1, 2); respond(C, o, f, W); };
  const settle = (C, e, o) => { if (e.t !== o || o.down) return; if (!o.mem.in) struck(C, o, e.u, null); o.mem.in = 0; const r = o.mem.re; o.mem.re = null; if (r && r.s.def.after && !e.u.dead) r.s.def.after(C, o, e.u, C.skillP(r.s), r.n); };

  /* ============ 戰士 STR ============ */
  G.def('class', 'fighter', {
    name: '戰士', beast: '嶺虎', hero: '赫崗', main: 'str', role: '前排・穩定輸出', ac: 16, saves: ['fort'], stats: { str: 17, dex: 12, con: 15, int: 9, wis: 11, cha: 10 }, hp: 46, hpLv: 4.3, color: '#ea7f22',
    res: { name: '鬥志', max: 5, start: 1, icon: 'fist', c: '#ff9a5a' }, res2: { name: '不屈', max: 5, start: 1, icon: 'grit', c: '#7cc4e8' }, likes: '高點、低點都能發揮', expert: ['force', 'guard', 'smith'],
    blurb: '嶺虎一族世代鎮守山道。他相信勝利不靠運氣，靠的是把每一次揮劍都做對。', passive: ['有攻有守', '攻擊每打中一下，獲得 1 點鬥志，花鬥志的招式不算。攻擊沒命中時仍有 50% 傷害（其他人是 30%）。敵人每打他一下，獲得 1 點不屈，沒打中也算。回合開始時不屈滿了，就用掉 3 點，多 1 個行動點和 1 顆臨時骰。'], start: ['f_slash', 'f_wall', 'f_return', 'f_surge'],
    /* mem.by：上一個敵人回合打過他的敵人，斬擊砍他們會多得鬥志 */
    hooks: { hit: mine((C, e, o) => { if (!(e.a.paid > 0)) C.gain(o, 1); }), q_graze: mine((C, e) => { e.v = Math.max(e.v, .5); }), turnEnd(C, e, o) { o.mem.by = []; },
      /* 上一場選的應對會記著；第一場用他會的第一種 */
      battleStart(C, e, o) { const L = o.skills.filter(s => s.def.react).map(s => s.id), r = o.ref.rea; o.mem.rea = r === '' || L.includes(r) ? r : L[0] || ''; }, victory(C, e, o) { o.ref.rea = o.mem.rea; },
      roundStart(C, e, o) { if (o.res2 < o.resMax2) return; C.gain(o, -3, 2); o.acts++; C.ev('burst', { u: o.uid, n: 3 }); C.addDie({}); },
      strike: mine((C, e, o) => { if (e.a.skill && e.a.skill.id === 'f_slash') e.once += o.st.pent || 0; }),
      damaged(C, e, o) { if (e.t === o && e.o.move && e.u && e.u.side === 'foe') struck(C, o, e.u, e); }, foeHit: settle, foeMiss: settle },
    /* 這種應對值多少（給機器人）：out 是打出去或存起來的傷害 */
    foresee(C, h, R) { return R.out * .6 + (R.left - h.res2) * .9 + (R.left >= h.resMax2 ? 6 : 0); }
  });
  const F = (id, d) => skill('fighter', id, d);
  F('f_slash', { name: '斬擊', icon: 'sword', kind: 'attack', reach: 'melee', vs: 'ac', type: 'slash', fx: 'slash', lv: [{ d: [1, 10] }, { d: [2, 6, 1] }, { d: [2, 8, 2], cl: .5 }], desc: (p, x) => `造成 ${x.d} 點斬擊傷害。命中剛打過你的敵人，多得 1 點鬥志。${p.cl ? '命中時，另一名敵人也受到一半傷害。' : ''}`, use(C, a, p) { const r = C.strike(a, a.tgt); C.clear(a.src, 'pent'); if (r.hit && (a.src.mem.by || []).includes(a.tgt.uid)) C.gain(a.src, 1); if (p.cl && r.hit) { const o = C.live().find(f => f !== a.tgt); if (o) C.damage(a.src, o, r.dmg * p.cl, 'slash', { a, dot: 1 }); } } });
  F('f_wall', { name: '盾牆', icon: 'shield', kind: 'support', target: 'self', anim: 'block', fx: 'guard', lv: [{ b: 4 }, { b: 7 }, { b: 9, all: 1 }], desc: p => `獲得 ${p.b}＋點數三分之一的護盾，並嘲諷敵人。${p.all ? '隊友也獲得一半的護盾。' : ''}`, use(C, a, p) { const n = p.b + Math.ceil(a.val / 3); C.block(a.src, n, a.src); C.stack(a.src, 'taunt', 1); if (p.all) for (const h of C.up()) if (h !== a.src) C.block(h, n / 2, a.src); } });
  F('f_trip', { name: '絆摔', icon: 'boot', kind: 'attack', reach: 'melee', vs: 'fort', type: 'blunt', fx: 'trip', acts: 0, res: 1, perTurn: 1, rar: 1, lv: [{ d: [1, 8] }, { d: [1, 12, 1] }, { d: [2, 8, 2], t: 2 }], desc: (p, x) => `造成 ${x.d} 點鈍擊傷害，命中時目標露出破綻${p.t ? '兩回合' : ''}。`, use(C, a, p) { if (C.strike(a, a.tgt).hit) C.stack(a.tgt, 'exposed', p.t || 1, a.src); } });
  F('f_surge', { name: '一鼓作氣', icon: 'bolt', kind: 'trick', target: 'self', die: 0, acts: 0, res: 3, perTurn: 1, anim: 'buff', fx: 'buff', lv: [{ m: 1 }, { m: 8 }, { m: 12 }], desc: p => `多 1 個行動點和 1 顆臨時骰${p.m > 1 ? `，至少 ${p.m} 點` : ''}。`, use(C, a, p) { a.src.acts++; C.addDie({ face: Math.max(p.m, C.rng.die(20)) }); } });
  F('f_cleave', { name: '橫掃', icon: 'axe', kind: 'attack', target: 'foes', reach: 'melee', vs: 'ac', type: 'slash', fx: 'sweep', res: 2, rar: 1, lv: [{ d: [1, 10] }, { d: [2, 8] }, { d: [2, 10, 2] }], desc: (p, x) => `對前排所有敵人造成 ${x.d} 點斬擊傷害，命中的敵人虛弱。每打中一個敵人，拿回 1 點鬥志。`, use(C, a) { for (const t of C.targets(a.src, a.s)) if (C.strike(a, t).hit) { C.stack(t, 'weak', 1, a.src); C.gain(a.src, 1); } } });
  F('f_precise', { name: '精準打擊', icon: 'target', kind: 'trick', target: 'die', die: 0, acts: 0, res: 1, perTurn: 2, changesDie: 1, anim: 'buff', fx: 'dice', rar: 1, lv: [{ n: 5 }, { n: 7 }, { n: 9 }], desc: p => `一顆骰子 +${p.n}。`, use(C, a, p) { C.boost(a.die, p.n); } });
  F('f_return', { name: '如數奉還', icon: 'repay', kind: 'support', target: 'self', die: 0, acts: 0, react: 1, anim: 'block', fx: 'guard', res2: 2, lv: [{ k: 1 / 3, b: 1 }, { b: 1.5 }, { b: 2 }], desc: p => `敵人打中你時，傷害減少三分之一，再把整下${p.b > 1 ? `變成 ${p.b} 倍` : ''}打回那個敵人身上。不屈不夠每一下都還，就留給比較重的那一下。`, on(C, o, W, p) { const n = W.n; W.n -= n * p.k; return Math.max(1, Math.round(n * p.b)); }, after(C, o, f, p, n) { C.ev('counter', { src: o.uid, tg: f.uid, name: '奉還' }); C.damage(o, f, n, 'blunt', { exact: 1, a: { src: o, counter: true } }); }, heavy: 1, take: p => 1 - p.k, worth: (C, h, n, p) => n * p.b });
  F('f_riposte', { name: '反擊架勢', icon: 'riposte', kind: 'support', target: 'self', die: 0, acts: 0, react: 1, miss: 1, anim: 'block', fx: 'guard', res2: 1, rar: 1, lv: [{ r: [1, 10] }, { r: [2, 8] }, { r: [2, 10, 2] }], desc: p => `敵人每打你一下，你就反擊 ${G.dtext(p.r, 0)}＋力量，沒打中你也算。`, after(C, o, f, p) { C.counter(o, f, p.r, 'slash'); }, worth: (C, h, n, p) => C.avg(p.r) + C.mod(h, 'str') });
  F('f_execute', { name: '處決', icon: 'skull', kind: 'attack', reach: 'melee', vs: 'ac', type: 'slash', anim: 'heavy', fx: 'execute', res: 3, rar: 2, lv: [{ d: [2, 10] }, { d: [3, 10] }, { d: [4, 10] }], desc: (p, x) => `造成 ${x.d} 點斬擊傷害，目標生命低於一半時加倍。擊倒目標就多 1 個行動點和 1 顆臨時骰。`, pmul: (C, a, t) => t.hp / t.max < .5 ? 2 : 1, use(C, a) { C.strike(a, a.tgt); if (a.tgt.dead && C.army().length) { a.src.acts++; C.addDie({}); } } });
  F('f_rally', { name: '戰吼', icon: 'horn', kind: 'support', target: 'self', die: 0, acts: 0, react: 1, anim: 'buff', fx: 'roar', res2: 1, rar: 1, lv: [{ m: 1 }, { m: 1.5 }, { m: 2 }], desc: p => `敵人打中你時，把這一下的${p.m > 1 ? ` ${p.m} 倍` : ''}傷害存起來，被護盾擋掉的也算。下一次斬擊加上存起來的傷害。`, on: (C, o, W, p) => Math.max(1, Math.round(W.n * p.m)), put(C, o, n) { C.stack(o, 'pent', n, o); }, worth: (C, h, n, p) => n * p.m * .8 });
  talent('fighter', 'tf_crit', { name: '重擊專精', icon: 'star', desc: '赫崗的重擊範圍 +1（骰面 19 以上）。', hooks: { q_crit: mine((C, e) => { e.v -= 1; }) } });
  talent('fighter', 'tf_iron', { name: '鐵壁', icon: 'shield', desc: '回合開始時保留一半護盾。', hooks: { q_keepBlock: mine((C, e) => { e.v = Math.max(e.v, .5); }) } });
  talent('fighter', 'tf_wind', { name: '緩過氣來', icon: 'heart', desc: '每場戰鬥第一次生命低於一半時，恢復 25% 生命，並獲得 3 點不屈。', hooks: { hurt(C, e, o) { if (e.t === o && !o.mem.wind && o.hp > 0 && o.hp < o.max / 2) { o.mem.wind = 1; C.heal(o, o.max * .25, o); C.gain(o, 3, 2); } } } });
  talent('fighter', 'tf_flow', { name: '連擊之勢', icon: 'fist', desc: '鬥志在 3 點以上時，傷害 +3。', hooks: { dmg: mine((C, e, o) => { if (o.res >= 3 && !e.o.dot) e.add += 3; }) } });
  talent('fighter', 'tf_master', { name: '武器大師', icon: 'sword', desc: '攻擊沒命中時仍有 80% 傷害（原為 50%）。', hooks: { q_graze: mine((C, e) => { e.v = Math.max(e.v, .8); }) } });
  talent('fighter', 'tf_sunder', { name: '破甲擊', icon: 'broken', desc: '近戰每打中一下，目標護甲 -1，最多 -4。', hooks: { hit: mine((C, e, o) => { if (e.a.skill && e.a.skill.reach === 'melee') C.stack(e.t, 'sunder', 1, o); }) } });
  sub('fighter', 'champion', { name: '劍豪', icon: 'crown', desc: '重擊範圍再 +2。每回合第一次重擊時，立刻多 1 個行動點，下回合多 1 顆骰子。', hooks: { q_crit: mine((C, e) => { e.v -= 2; }), crit: mine((C, e, o) => { if (o.mem.turn.champ) return; o.mem.turn.champ = 1; o.acts++; (C.flags.nextDice = C.flags.nextDice || []).push({}); C.ev('text', { u: o.uid, s: '再來！', c: '#ffd35a' }); }) } });
  sub('fighter', 'battlemaster', { name: '沙場老將', icon: 'book', desc: '鬥志和不屈的上限 +2，每回合各獲得 1 點。花鬥志的招式少花 1 點。每次應對觸發時，依樓層獲得 4／6／8 點護盾。', hooks: { q_resMax: mine((C, e) => { e.v += 2; }), q_res2Max: mine((C, e) => { e.v += 2; }), roundStart(C, e, o) { C.gain(o, 1); C.gain(o, 1, 2); }, skillCost: mine((C, e) => { if (e.res > 0) e.res = Math.max(1, e.res - 1); }), react: mine((C, e, o) => C.block(o, 2 + 2 * C.tier, o)) } });

  /* ============ 盜賊 DEX ============ */
  const sneakOk = (C, e, o) => o.st.hidden || e.r.ally || e.t.st.exposed;
  G.def('class', 'rogue', {
    name: '盜賊', beast: '赤狐', hero: '芮因', main: 'dex', role: '爆發・操弄骰子', ac: 14, acDex: 4, saves: ['ref'], stats: { str: 10, dex: 17, con: 12, int: 13, wis: 10, cha: 14 }, hp: 45, hpLv: 4, color: '#e2622a',
    res: { name: '詭計', max: 5, start: 2, icon: 'mask', c: '#4fd0a0' }, likes: '極端點數（1 翻過來就是 20）', expert: ['lock', 'trap', 'stealth'],
    blurb: '赤狐芮因從不跟命運講道理。她只在命運眨眼的時候，把骰子翻個面。', passive: ['偷襲', '每回合一次，命中有破綻或隊友剛打過的敵人，或是從隱匿中命中時，多造成 4d6 傷害。等級越高，傷害越多。'], start: ['r_stab', 'r_throw', 'r_sleight', 'r_vanish'],
    hooks: {
      strike: mine((C, e, o) => { if (o.mem.turn && o.mem.turn.sneak) return; if (!sneakOk(C, e, o) || e.a.counter) return; if (e.pre ? e.r.hit === false : !e.r.hit) return; const n = 4 + Math.floor((C.lvl - 1) / 3) + (o.ref.sub === 'assassin' ? 2 : 0); e.base += C.rl(e, [n, 6]); if (!e.pre) { o.mem.turn.sneak = 1; e.r.sneak = 1; C.ev('text', { u: e.t.uid, s: '偷襲！', c: '#4fd0a0' }); C.fire('sneak', { u: o, t: e.t }); } }),
    }
  });
  const R = (id, d) => skill('rogue', id, d);
  R('r_stab', { name: '迅刺', icon: 'dagger', kind: 'attack', reach: 'melee', vs: 'ac', type: 'pierce', anim: 'stab', fx: 'stab', critPlus: 1, lv: [{ d: [1, 8, 1] }, { d: [1, 10, 2] }, { d: [2, 6, 4] }], desc: (p, x) => `造成 ${x.d} 點穿刺傷害，骰面 19 以上就會重擊。命中時獲得 1 點詭計。`, use(C, a) { if (C.strike(a, a.tgt).hit) C.gain(a.src, 1); } });
  R('r_throw', { name: '擲刃', icon: 'dagger', kind: 'attack', reach: 'ranged', vs: 'ac', type: 'pierce', anim: 'shoot', fx: 'knife', lv: [{ d: [1, 8, 1] }, { d: [1, 10, 2] }, { d: [1, 10, 3], two: 1 }], desc: (p, x) => `擲出飛刀造成 ${x.d} 點穿刺傷害，後排也打得到。${p.two ? '再擲向另一名敵人。' : ''}`, use(C, a, p) { C.strike(a, a.tgt); if (p.two) { const o = C.live().filter(f => f !== a.tgt); if (o.length) C.strike(a, C.rng.pick(o)); } } });
  R('r_sleight', { name: '千術', icon: 'dice', kind: 'trick', target: 'die', die: 0, acts: 0, res: 1, perTurn: 2, changesDie: 1, anim: 'buff', fx: 'dice', lv: [{ n: 0 }, { n: 2 }, { n: 4 }], desc: p => `把一顆骰子翻到背面。越低翻過來越高：1 點變 20 點，5 點變 16 點。${p.n ? `翻完再多 ${p.n} 點。` : ''}`, use(C, a, p) { C.flip(a.die); if (p.n) C.boost(a.die, p.n); C.fire('flip', { u: a.src, die: a.die }); } });
  R('r_vanish', { name: '遁入陰影', icon: 'mask', kind: 'support', target: 'self', need: { max: 10 }, anim: 'buff', fx: 'smoke', cd: 2, keepHidden: 1, lv: [{ b: 6 }, { b: 9 }, { b: 13 }], desc: p => `獲得 ${p.b} 點護盾，隱匿到下回合結束，下一次攻擊必為偷襲。`, use(C, a, p) { if (p.b) C.block(a.src, p.b, a.src); C.stack(a.src, 'hidden', 2); a.src.mem.turn.sneak = 0; } });
  R('r_swap', { name: '偷天換日', icon: 'swap', kind: 'trick', target: 'foe', reach: 'ranged', keepDie: 1, acts: 0, res: 2, cd: 1, anim: 'cast', fx: 'dice', rar: 2, lv: [{}, { r: 1 }, { r: 1, w: 1 }], desc: p => `把你的一顆骰子和敵人的對調，骰子不會消耗。${p.r ? `返還 1 點詭計${p.w ? '，並使敵人虛弱' : ''}。` : ''}`, dieOk: (C, h, d) => !d.st.frozen, use(C, a, p) { const f = a.tgt.intent; if (!f) return; const x = a.die.face, y = f.face; C.setFoeDie(a.tgt, x); C.setFace(a.die, y); if (p.r) C.gain(a.src, 1); if (p.w) C.stack(a.tgt, 'weak', 1, a.src); } });
  R('r_backstab', { name: '背刺', icon: 'dagger', kind: 'attack', reach: 'melee', vs: 'ac', type: 'pierce', anim: 'stab', fx: 'backstab', cd: 2, rar: 1, lv: [{ d: [2, 8] }, { d: [3, 8] }, { d: [4, 8] }], desc: (p, x) => `造成 ${x.d} 點穿刺傷害。目標有破綻或你在隱匿時，骰面 14 以上就會重擊。`, use(C, a) { C.strike(a, a.tgt); } });
  G.reg.class.rogue.hooks.attack = mine((C, e, o) => { if (e.a.skill && e.a.skill.id === 'r_backstab' && (o.st.hidden || e.t.st.exposed)) e.crit = Math.min(e.crit, 14); });
  R('r_envenom', { name: '淬毒之刃', icon: 'drop', kind: 'attack', reach: 'melee', vs: 'ac', type: 'pierce', anim: 'stab', fx: 'envenom', cd: 1, rar: 1, lv: [{ d: [1, 4], n: 6 }, { d: [1, 6], n: 8 }, { d: [1, 8], n: 11 }], desc: (p, x) => `造成 ${x.d} 點穿刺傷害，命中時附加 ${p.n} 層中毒。`, use(C, a, p) { if (C.strike(a, a.tgt).hit) C.stack(a.tgt, 'poison', p.n, a.src); } });
  R('r_fan', { name: '漫天飛刀', icon: 'fan', kind: 'attack', target: 'foes', reach: 'ranged', vs: 'ref', half: 1, type: 'pierce', anim: 'shoot', fx: 'fan', cd: 2, rar: 1, lv: [{ d: [1, 8] }, { d: [2, 6] }, { d: [2, 8, 1] }], desc: (p, x) => `對所有敵人造成 ${x.d} 點穿刺傷害，沒命中也有半傷。`, use(C, a) { for (const t of C.live()) C.strike(a, t); } });
  R('r_study', { name: '看穿破綻', icon: 'eye', kind: 'support', target: 'foe', reach: 'ranged', offense: 0, anim: 'cast', fx: 'mark', acts: 0, cd: 2, rar: 1, lv: [{ g: 1 }, { g: 2 }, { g: 3 }], desc: p => `使一名敵人露出破綻，並獲得 ${p.g} 點詭計。`, keepHidden: 1, use(C, a, p) { C.stack(a.tgt, 'exposed', 1, a.src); C.gain(a.src, p.g); } });
  talent('rogue', 'tr_double', { name: '雙刃流', icon: 'dagger', desc: '每回合第一次「迅刺」不耗行動點。', hooks: { skillCost: mine((C, e, o) => { if (e.s.def.id === 'r_stab' && !(e.s.turn > 0)) e.acts = 0; }) } });
  talent('rogue', 'tr_venom', { name: '毒囊', icon: 'drop', desc: '偷襲附加 5 層中毒。', hooks: { sneak: mine((C, e, o) => C.stack(e.t, 'poison', 5, o)) } });
  talent('rogue', 'tr_slip', { name: '滑溜', icon: 'feather', desc: '護甲 +2。敵人沒命中芮因時，獲得 1 點詭計。', hooks: { q_ac: mine((C, e) => { e.v += 2; }), foeMiss(C, e, o) { if (e.t === o) C.gain(o, 1); } } });
  talent('rogue', 'tr_vital', { name: '要害', icon: 'target', desc: '重擊傷害由 2 倍提高為 2.7 倍。', hooks: { q_critMul: mine((C, e) => { e.v += .7; }) } });
  talent('rogue', 'tr_luck', { name: '狐運', icon: 'dice', desc: '每回合開始時，自動把一顆 3 點以下的骰子翻面。', hooks: { roundStart(C) { const d = C.dice.filter(x => C.usable(x) && x.face <= 3).sort((a, b) => a.face - b.face)[0]; if (d) C.flip(d); } } });
  talent('rogue', 'tr_pick', { name: '順手牽羊', icon: 'coin', desc: '擊殺敵人時獲得 7 金幣。敏捷檢定 +2。', check: { dex: 2 }, hooks: { death(C, e, o) { if (e.u === o) { C.gold += 7; C.ev('gold', { n: 7 }); } } } });
  sub('rogue', 'assassin', { name: '刺客', icon: 'skull', desc: '偷襲多 2d6。第一回合，芮因的攻擊骰面 13 以上就會重擊。', hooks: { q_crit: mine((C, e) => { if (C.round === 1) e.v = Math.min(e.v, 13); }) } });
  sub('rogue', 'trickster', { name: '詭術師', icon: 'swap', desc: '「千術」不消耗詭計，翻過的骰子 +4。習得「命運倒轉」：把敵人的骰子翻面。', grant: ['r_fateflip'], hooks: { skillCost: mine((C, e) => { if (e.s.def.id === 'r_sleight') e.res = 0; }), flip: mine((C, e) => C.boost(e.die, 4)) } });
  R('r_fateflip', { name: '命運倒轉', icon: 'swap', kind: 'trick', target: 'foe', reach: 'ranged', die: 0, acts: 0, res: 1, cd: 1, anim: 'cast', fx: 'dice', rar: 9, lv: [{}, {}, {}], desc: () => `把一名敵人的骰子翻面，點數變成 21－點數。`, use(C, a) { if (a.tgt.intent) C.setFoeDie(a.tgt, 21 - a.tgt.intent.face); } });

  /* ============ 野蠻人 CON ============ */
  G.def('class', 'barbarian', {
    name: '野蠻人', beast: '霜棕熊', hero: '布倫', main: 'con', role: '前排・越低越強', ac: 14, saves: ['fort'], stats: { str: 15, dex: 11, con: 18, int: 8, wis: 12, cha: 9 }, hp: 54, hpLv: 5.3, color: '#8a5a34',
    res: { name: '怒氣', max: 10, start: 0, icon: 'flame', c: '#ff5a3a' }, likes: '低點（以骰子的背面攻擊）', expert: ['force', 'endure', 'wild'],
    blurb: '布倫的族人說：神把幸運分完了，剩下的全給了熊。於是他學會用最壞的運氣，打最重的一拳。', passive: ['逆境之力', '「逆勢」技能用骰子的背面計算，1 點就是 20 點。使用 7 點以下的骰子或受到傷害時，獲得 1 點怒氣。'], start: ['b_smash', 'b_hide', 'b_roar', 'b_frenzy'],
    hooks: { hurt(C, e, o) { if (e.t === o) C.gain(o, 1); }, dieUsed: mine((C, e, o) => { if (e.die.face <= 7) C.gain(o, 1); }) }
  });
  const B = (id, d) => skill('barbarian', id, d);
  B('b_smash', { name: '蠻力重擊', icon: 'axe', kind: 'attack', reach: 'melee', vs: 'ac', type: 'blunt', anim: 'heavy', fx: 'smash', invert: 1, lv: [{ d: [1, 12] }, { d: [1, 12, 4] }, { d: [2, 10, 3] }], desc: (p, x) => `【逆勢】造成 ${x.d} 點鈍擊傷害。骰子越低越容易命中。`, use(C, a) { C.strike(a, a.tgt); } });
  B('b_hide', { name: '銅皮鐵骨', icon: 'shield', kind: 'support', target: 'self', anim: 'block', fx: 'guard', invert: 1, lv: [{ b: 4 }, { b: 7 }, { b: 8, th: 3 }], desc: p => `【逆勢】獲得 ${p.b}＋背面點數三分之一的護盾${p.th ? `、${p.th} 層荊棘` : ''}和 1 點怒氣。`, use(C, a, p) { C.block(a.src, p.b + Math.ceil(a.val / 3), a.src); C.gain(a.src, 1); if (p.th) C.stack(a.src, 'thorns', p.th); } });
  B('b_roar', { name: '威嚇咆哮', icon: 'horn', kind: 'support', offense: 1, target: 'foes', vs: 'will', invert: 1, anim: 'buff', fx: 'roar', cd: 2, lv: [{ t: 1 }, { t: 1, e: 1 }, { t: 2, e: 1 }], desc: p => `【逆勢】使命中的敵人虛弱${p.t > 1 ? '兩回合' : ''}${p.e ? '，並露出破綻' : ''}。`, use(C, a, p) { for (const t of C.live()) if (C.contest(a, t, 'will')) { C.stack(t, 'weak', p.t, a.src); if (p.e) C.stack(t, 'exposed', 1, a.src); } } });
  B('b_frenzy', { name: '狂暴', icon: 'flame', kind: 'trick', target: 'self', die: 0, acts: 0, res: 5, anim: 'buff', fx: 'rage', lv: [{ t: 2 }, { t: 3 }, { t: 3, b: 12 }], desc: p => `狂暴 ${p.t} 回合，傷害 +4，受到的傷害 -25%。${p.b ? `並獲得 ${p.b} 點護盾。` : ''}`, use(C, a, p) { C.stack(a.src, 'frenzy', p.t); if (p.b) C.block(a.src, p.b); } });
  B('b_whirl', { name: '旋風斬', icon: 'spiral', kind: 'attack', target: 'foes', reach: 'melee', vs: 'ac', type: 'slash', anim: 'attack', fx: 'whirl', invert: 1, cd: 1, rar: 1, lv: [{ d: [1, 8] }, { d: [1, 12] }, { d: [2, 8, 2] }], desc: (p, x) => `【逆勢】對前排所有敵人造成 ${x.d} 點斬擊傷害。`, use(C, a) { for (const t of C.targets(a.src, a.s)) C.strike(a, t); } });
  B('b_lust', { name: '嗜血', icon: 'drop', kind: 'attack', reach: 'melee', vs: 'ac', type: 'slash', fx: 'lust', invert: 1, cd: 1, rar: 1, lv: [{ d: [1, 10], k: .5 }, { d: [1, 12, 2], k: .5 }, { d: [2, 10, 2], k: .6 }], desc: (p, x) => `【逆勢】造成 ${x.d} 點斬擊傷害，並恢復其中的 ${Math.round(p.k * 100)}%。`, use(C, a, p) { const r = C.strike(a, a.tgt); if (r.dmg > 0) C.heal(a.src, r.dmg * p.k, a.src); } });
  B('b_axe', { name: '擲斧', icon: 'axe', kind: 'attack', reach: 'ranged', vs: 'ac', type: 'slash', anim: 'shoot', fx: 'axe', invert: 1, rar: 0, lv: [{ d: [1, 10] }, { d: [1, 12, 2] }, { d: [2, 10, 2] }], desc: (p, x) => `【逆勢】擲出手斧造成 ${x.d} 點斬擊傷害，後排也打得到。`, use(C, a) { C.strike(a, a.tgt); } });
  B('b_blood', { name: '放血', icon: 'drop', kind: 'trick', target: 'self', die: 0, acts: 0, hpCost: 5, perTurn: 2, anim: 'buff', fx: 'blood', rar: 1, lv: [{ n: 8 }, { n: 6 }, { n: 4 }], desc: p => `失去 5 點生命，獲得一顆 1~${p.n} 點的臨時骰。`, use(C, a, p) { C.addDie({ face: C.rng.die(p.n) }); } });
  B('b_quake', { name: '裂地', icon: 'hammer', kind: 'attack', target: 'foes', vs: 'fort', half: 1, type: 'blunt', anim: 'heavy', fx: 'quake', invert: 1, cd: 3, rar: 2, lv: [{ d: [1, 10] }, { d: [2, 8] }, { d: [3, 8] }], desc: (p, x) => `【逆勢】對所有敵人造成 ${x.d} 點鈍擊傷害，沒命中也有半傷。命中的敵人露出破綻。`, use(C, a) { for (const t of C.live()) if (C.strike(a, t).hit) C.stack(t, 'exposed', 1, a.src); } });
  talent('barbarian', 'tb_hide', { name: '厚皮', icon: 'heart', desc: '最大生命 +16。', maxHp: 16 });
  talent('barbarian', 'tb_grit', { name: '越戰越勇', icon: 'fist', desc: '生命低於一半時，傷害 +5。', hooks: { dmg: mine((C, e, o) => { if (o.hp < o.max / 2 && !e.o.dot) e.add += 5; }) } });
  talent('barbarian', 'tb_fury', { name: '怒火中燒', icon: 'flame', desc: '受到傷害時多獲得 1 點怒氣；戰鬥開始時有 3 點怒氣。', hooks: { hurt(C, e, o) { if (e.t === o) C.gain(o, 1); }, q_resStart: mine((C, e) => { e.v += 3; }) } });
  talent('barbarian', 'tb_mane', { name: '荊棘鬃毛', icon: 'thorn', desc: '戰鬥開始時獲得 4 層荊棘。', hooks: { battleStart(C, e, o) { C.stack(o, 'thorns', 4); } } });
  talent('barbarian', 'tb_undying', { name: '硬撐', icon: 'skull', desc: '每場戰鬥一次，受到致命傷害時保留 1 點生命，並獲得 5 點怒氣。', hooks: { lethal(C, e, o) { if (e.t === o && !o.mem.undying) { o.mem.undying = 1; o.hp = 1; e.save = true; C.gain(o, 5); C.ev('text', { u: o.uid, s: '硬撐！', c: '#ff5a3a' }); } } } });
  talent('barbarian', 'tb_instinct', { name: '野性直覺', icon: 'dice', desc: '每場戰鬥第一回合，隊伍多 1 顆骰子。', hooks: { q_draw(C, e) { if (C.round === 1) e.v += 1; } } });
  sub('barbarian', 'berserker', { name: '狂戰士', icon: 'axe', desc: '「狂暴」只需 3 點怒氣。狂暴時，單體近戰每打中一下，就再追加 35% 傷害。', hooks: { skillCost: mine((C, e) => { if (e.s.def.id === 'b_frenzy') e.res = 3; }), hit: mine((C, e, o) => { if (o.st.frenzy && e.a.skill && e.a.skill.reach === 'melee' && e.a.skill.target !== 'foes' && !e.t.dead) { C.ev('counter', { src: o.uid, tg: e.t.uid, name: '追擊' }); C.damage(o, e.t, e.r.dmg * .35, e.r.type, { a: e.a, dot: 1 }); } }) } });
  sub('barbarian', 'totem', { name: '圖騰戰士', icon: 'paw', desc: '布倫狂暴時，全隊受到的傷害 -10%，且每回合恢復 2 點生命。', hooks: { dmg(C, e, o) { if (o.st.frenzy && e.t.side === 'hero' && !e.o.dot) e.mul *= .9; }, turnEnd(C, e, o) { if (o.st.frenzy) for (const h of C.up()) C.heal(h, 2, o); } } });
})(globalThis.G);
