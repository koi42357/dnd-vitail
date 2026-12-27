/* 可解鎖的內容包：骰子與聖物（在玫瑰花窗點亮對應玻璃後才會出現） */
(function (G) {
  'use strict';
  const D = (id, lock, d) => G.def('die', id, Object.assign({ lock }, d)); const T = C => C.tier, hero = e => e.u && e.u.side === 'hero';
  /* ---- 骰子包・窯變 ---- */
  D('twin', 'dice1', { name: '雙子骰', c: '#f0a0d0', rar: 2, desc: '擲兩次，取較高的點數。', roll: (C, r) => Math.max(r.die(20), r.die(20)) });
  D('lead', 'dice1', { name: '鉛心骰', c: '#9098a8', rar: 1, desc: '點數必定在 9 到 15 之間。', roll: (C, r) => r.int(9, 15) });
  D('bramble', 'dice1', { name: '荊棘骰', c: '#8ab85a', rar: 1, desc: '使用後，使用者獲得 2 層荊棘。', used(C, a) { C.stack(a.src, 'thorns', 2); } });
  D('mist', 'dice1', { name: '霧骰', c: '#a8b8d0', rar: 1, desc: '以 5 點以下使用後，使用者獲得 1 次閃避。', used(C, a, d) { if (d.face <= 5) C.stack(a.src, 'evade', 1); } });
  D('loan', 'dice1', { name: '借據骰', c: '#c08040', rar: 2, desc: '必定 16 點以上；但使用後，下回合少抽 1 顆骰子。', roll: (C, r) => r.int(16, 20), used(C) { C.flags.debt = (C.flags.debt || 0) + 1; } });
  D('choir', 'dice1', { name: '合唱骰', c: '#ffc0e8', rar: 2, desc: '若它是本回合第三顆（或更後面）使用的骰子，點數 +6。', late: 6 });
  /* ---- 骰子包・星落 ---- */
  D('nova', 'dice2', { name: '新星骰', c: '#fff0c0', rar: 3, desc: '用它重擊時，對所有敵人造成 12 點神聖傷害（隨樓層提高）。', hit(C, a, d, t, x) { if (x.r.crit) for (const f of C.live()) C.damage(a.src, f, 6 + 6 * T(C), 'holy', { dot: 1 }); } });
  D('comet', 'dice2', { name: '彗星骰', c: '#80c8ff', rar: 2, desc: '用它攻擊命中時，額外造成點數三分之一的傷害。', pure: 1, hit(C, a, d, t, x) { x.base += Math.ceil(d.face / 3); } });
  D('moon', 'dice2', { name: '月相骰', c: '#d0d8ff', rar: 1, desc: '奇數回合為 18 點，偶數回合為 6 點。', roll: C => C.round & 1 ? 18 : 6 });
  D('gate', 'dice2', { name: '星門骰', c: '#7a5ae0', rar: 2, desc: '使用後，重擲你所有 8 點以下的骰子（不消耗靈感）。', used(C, a, d) { for (const x of C.dice.slice()) if (x !== d && C.usable(x) && x.face <= 8) C.reroll(x, true); } });
  D('eclipse', 'dice2', { name: '蝕骰', c: '#403060', rar: 2, desc: '用它攻擊命中時，目標本回合的骰值 -4。', hit(C, a, d, t) { C.foeDie(t, -4); } });
  D('king', 'dice2', { name: '王者骰', c: '#ffc840', rar: 3, desc: '骰袋裡每有一種不同的特殊骰，點數 +1（最多 +8）。', king: 1 });
  const add = (n, f) => { const o = G.diceRules.hooks[n]; G.diceRules.hooks[n] = function (C, e) { if (o) o(C, e); f(C, e); }; }; const plus = (C, d, order) => { const x = G.get('die', d.type); let v = 0; if (x.late && order >= 3) v += x.late; if (x.king) v += Math.min(8, new Set(C.run.dice.map(q => q.type).filter(q => q !== 'plain' && q !== 'king')).size); return v; };
  add('dieUse', (C, e) => { e.a.val += plus(C, e.die, e.a.order); }); add('attack', (C, e) => { if (e.pre && e.a.die) e.plus += plus(C, e.a.die, e.a.order); }); add('q_draw', (C, e) => { if (C.flags.debt) { e.v = Math.max(2, e.v - C.flags.debt); C.flags.debt = 0; } });

  const R = (id, lock, rar, name, icon, c, desc, d) => G.def('relic', id, Object.assign({ lock, name, icon, c, rar, desc }, d));
  /* ---- 聖物包・盟約遺產 ---- */
  R('p1_whistle', 'relic1', 2, '狼族銀哨', 'horn', '#a8c0ff', '每回合第一次使用法術後，獲得 1 顆點數減半的臨時骰。', { hooks: { afterAct(C, a) { if (a.skill.kind === 'spell' && C.flags.whis !== C.round && a.die) { C.flags.whis = C.round; C.addDie({ face: Math.max(1, Math.ceil(a.die.face / 2)) }); } } } });
  R('p1_mane', 'relic1', 1, '獅族戰鼓', 'note', '#ff9a5a', '有英雄倒下時，其他英雄獲得 5 層激昂與 1 個行動點（在敵方回合倒下，則下回合獲得）。', { hooks: { heroDown(C) { const now = C.phase === 'player', r = C.round + 1; for (const h of C.up()) { C.stack(h, 'might', 5); if (now) h.acts++; else h.mem.mane = { r, n: (h.mem.mane && h.mem.mane.r === r ? h.mem.mane.n : 0) + 1 }; } }, q_acts(C, e) { const m = hero(e) && e.u.mem.mane; if (m && m.r === C.round && e.v > 0) e.v += m.n; } } });
  R('p1_antler', 'relic1', 2, '鹿角燭臺', 'candle', '#fff0b0', '燈火明亮時，每回合開始生命比例最低的英雄恢復 5 點生命（隨樓層提高）。', { hooks: { roundStart(C) { if (C.dark) return; const t = C.up().sort((a, b) => a.hp / a.max - b.hp / b.max)[0]; if (t && t.hp < t.max) C.heal(t, 3 + 2 * T(C)); } } });
  R('p1_tail', 'relic1', 2, '狐尾護符', 'charm', '#ff8a4a', '擦傷的傷害比例 +25%（沒打中時，一般只造成 30% 傷害）。', { icon: 'amulet', hooks: { q_graze(C, e) { if (hero(e)) e.v += .25; } } });
  R('p1_paw', 'relic1', 2, '熊掌拓印', 'claw', '#d08a5a', '生命低於一半的英雄，攻擊傷害 +5。', { hooks: { dmg(C, e) { if (hero(e) && !e.o.dot && e.u.hp < e.u.max * .5) e.add += 5; } } });
  R('p1_pact', 'relic1', 3, '山羊的契書', 'scroll', '#b46bff', '戰鬥開始時，全隊失去 6% 生命，獲得 4 層激昂。', { hooks: { battleStart(C) { for (const h of C.up()) { h.hp = Math.max(1, h.hp - Math.round(h.max * .06)); C.stack(h, 'might', 4); } } } });
  R('p1_scale', 'relic1', 3, '龍鱗甲片', 'shield', '#5a9aff', '全隊單次受到的攻擊傷害，不會超過最大生命的 35%。', { hooks: { damaged(C, e) { if (e.t.side === 'hero' && !e.o.dot) e.n = Math.min(e.n, Math.ceil(e.t.max * .35)); } } });
  R('p1_moon', 'relic1', 2, '玉兔藥杵', 'potion_green', '#b0f0d0', '每回合可多用一件道具；使用道具時，全隊獲得 6 點護盾（隨樓層提高）。', { hooks: { q_itemsPerRound(C, e) { e.v += 1; }, itemUsed(C) { for (const h of C.up()) C.block(h, 4 + 2 * T(C)); } } });
  R('p1_stripe', 'relic1', 1, '虎紋石', 'gem', '#ffa040', '每回合開始時，站在最前面的英雄獲得 5 點護盾（隨樓層提高）。', { hooks: { roundStart(C) { const h = C.up()[0]; if (h) C.block(h, 3 + 2 * T(C)); } } });
  R('p1_oath', 'relic1', 3, '十二族盟書', 'tome', '#ffe08a', '所有存活的英雄（至少兩位）都用過骰子後，該回合接下來的攻擊傷害 +7。', { hooks: { dmg(C, e) { if (hero(e) && !e.o.dot && C.phase === 'player' && C.up().every(h => h.usedTurn > 0) && C.up().length > 1) e.add += 7; } } });
  /* ---- 聖物包・無光遺物：強大，但黑暗會收取代價 ---- */
  R('p2_wick', 'relic2', 2, '黑色燈芯', 'candle', '#8a7ab0', '燈火上限減半；但敵人因黑暗獲得的骰值加成，你的攻擊檢定也同樣享有，且傷害 +3。', { gain(run) { run.lightMax = Math.round((run.lightMax || 100) / 2); run.light = Math.min(run.light, run.lightMax); }, hooks: { q_atk(C, e) { if (hero(e)) e.v += C.dark; }, dmg(C, e) { if (hero(e) && C.dark && !e.o.dot) e.add += 3; } } });
  R('p2_eye', 'relic2', 3, '無光者之眼', 'eye', '#c060ff', '每回合多抽 2 顆骰子，但會有隨機一顆變成 1 點（保留的骰子與定石骰除外）。', { hooks: { q_draw(C, e) { e.v += 2; }, roundStart(C) { const L = C.dice.filter(d => C.usable(d) && !d.wasHeld && !G.get('die', d.type).solid); if (L.length) C.setFace(C.rng.pick(L), 1); } } });
  R('p2_hollow', 'relic2', 3, '空心', 'heart', '#6a5a80', '全隊攻擊傷害 +7；但紮營無法恢復生命。', { on: { rest(run, e) { e.v = -9; } }, hooks: { dmg(C, e) { if (hero(e) && !e.o.dot) e.add += 7; } } });
  R('p2_nail', 'relic2', 3, '第十三根釘', 'needle', '#d0c8e0', '你擲出的 13 點，全部變成 20 點。', { hooks: { dieRoll(C, e) { if (e.die.face === 13) e.die.face = 20; } } });
  R('p2_debt', 'relic2', 2, '影之借據', 'scroll', '#a08a40', '立刻獲得 150 金幣；之後獲得的金幣 -50%。', { gain(run) { run.gold += 150; run.stats.maxGold = Math.max(run.stats.maxGold || 0, run.gold); }, on: { goldGain(run, e) { e.v *= .5; } } });
  R('p2_liar', 'relic2', 2, '說謊的鏡子', 'mirror', '#90a8c8', '敵人擲出的 20 點變成 1 點，1 點變成 20 點。', { hooks: { foePlan(C, e) { if (e.it.face === 20) e.it.face = 1; else if (e.it.face === 1) e.it.face = 20; } } });
  R('p2_skin', 'relic2', 2, '褪下的玻璃皮', 'cloak', '#b8d8e8', '全隊護甲 -2；每回合開始時，全隊獲得 5 點護盾（隨樓層提高）。', { hooks: { q_ac(C, e) { if (hero(e)) e.v -= 2; }, roundStart(C) { for (const h of C.up()) C.block(h, 3 + 2 * T(C)); } } });
  R('p2_tongue', 'relic2', 2, '無聲之舌', 'mask', '#c04a7a', '法術傷害 +6（多段法術每段 +2）；但每場戰鬥第一回合全隊沉默。', { hooks: { dmg(C, e) { const s = e.o.a && e.o.a.skill; if (hero(e) && s && s.kind === 'spell' && !e.o.dot) e.add += s.hits ? 2 : 6; }, roundStart(C) { if (C.round === 1) for (const h of C.up()) C.stack(h, 'silence', 1); } } });
  R('p2_step', 'relic2', 1, '倒走的靴子', 'boot', '#7a6a9a', '踏入新的格子時，全隊恢復 1 點生命；燈火消耗加倍。', { on: { lightLoss(run, e) { if (e.step) { e.v *= 2; for (const h of run.party) G.Run.heal(run, h, 1); } } } });
  R('p2_crown', 'relic2', 3, '碎玻璃王冠', 'crown', '#e8e0ff', '每有一位英雄倒下，每回合多抽 1 顆骰子，攻擊傷害 +8。', { hooks: { q_draw(C, e) { e.v += C.heroes.filter(h => h.down).length; }, dmg(C, e) { if (hero(e) && !e.o.dot) e.add += 8 * C.heroes.filter(h => h.down).length; } } });
})(globalThis.G);
