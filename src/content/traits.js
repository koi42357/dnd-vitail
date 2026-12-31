/* 特質：每位英雄每趟隨機一個，讓同一個職業每次都有點不一樣。check 為檢定加值 */
(function (G) {
  'use strict';
  const T = (id, d) => G.def('trait', id, d), mine = G.H.mine;
  T('hardy', { name: '硬骨頭', desc: '最大生命 +9。', maxHp: 9 });
  T('nightowl', { name: '夜行者', desc: '燈火 60 以下時，更容易命中（+2），傷害 +1。', hooks: { q_atk: mine((C, e) => { if (C.dark > 1) e.v += 2; }), dmg: mine((C, e) => { if (C.dark > 1 && !e.o.dot) e.add += 1; }) } });
  T('lampboy', { name: '守燈童', desc: '每 5 步有 1 步不消耗燈火。', on: { lightLoss(run, e) { if (e.step && run.steps % 5 === 0) e.v = 0; } } });
  T('gambler', { name: '賭徒', desc: '使用 20 點的骰子時，獲得 6 金幣。', hooks: { dieUsed: mine((C, e) => { if (e.die.face === 20) { C.gold += 6; C.ev('gold', { n: 6 }); } }) } });
  T('sapper', { name: '拆線手', desc: '陷阱與開鎖檢定 +3。', check: { tag: { trap: 3, lock: 3 } } });
  T('pious', { name: '虔誠', desc: '意志防禦 +2，聖壇類檢定 +3。', check: { tag: { holy: 3 } }, hooks: { q_will: mine((C, e) => { e.v += 2; }) } });
  T('hothead', { name: '急性子', desc: '每場戰鬥第一回合傷害 +4；護甲 -1。', hooks: { dmg: mine((C, e) => { if (C.round === 1 && !e.o.dot) e.add += 4; }), q_ac: mine((C, e) => { e.v -= 1; }) } });
  T('calm', { name: '沉穩', desc: '每場戰鬥第一回合，若有 1 點的骰子，自動重擲其中一顆。', hooks: { roundStart(C) { if (C.round === 1) { const d = C.dice.find(x => x.face === 1 && C.usable(x)); if (d) C.reroll(d, true); } } } });
  T('grudge_u', { name: '宿怨：亡者', desc: '對不死生物傷害 +3。', hooks: { dmg: mine((C, e) => { if (!e.o.dot && e.t.def.tags && e.t.def.tags.includes('undead')) e.add += 3; }) } });
  T('grudge_c', { name: '宿怨：造物', desc: '對構裝體傷害 +3。', hooks: { dmg: mine((C, e) => { if (!e.o.dot && e.t.def.tags && e.t.def.tags.includes('construct')) e.add += 3; }) } });
  T('cook', { name: '營地廚師', desc: '每場戰鬥後，全隊恢復 2 點生命；紮營恢復量 +5%。', on: { battleEnd(run) { for (const h of run.party) G.Run.heal(run, h, 2); }, rest(run, e) { e.v += .05; } } });
  T('listener', { name: '聽風者', desc: '隊伍不會遭到伏擊；感知檢定 +1。', check: { wis: 1 }, on: { ambush(run, e) { e.v = -9; } } });
  T('haggler', { name: '生意頭腦', desc: '商店價格 -8%；魅力檢定 +1。', check: { cha: 1 }, on: { price(run, e) { e.v *= .92; } } });
  T('bloodthirst', { name: '血性', desc: '親手擊殺敵人時，恢復 5 點生命。', hooks: { death(C, e, o) { if (e.u === o) C.heal(o, 5, o); } } });
  T('eager', { name: '蓄勢', desc: '戰鬥開始時，職業資源多 1 點（莫倫是燈火 +1）。', hooks: { q_resStart: mine((C, e) => { e.v += 1; }), q_res2Start: mine((C, e) => { e.v += 1; }) } });
  T('odd', { name: '左撇子', desc: '使用奇數骰時，傷害 +2。', hooks: { dmg: mine((C, e) => { if (!e.o.dot && e.o.a && e.o.a.die && e.o.a.die.face & 1) e.add += 2; }) } });
  T('even', { name: '強迫症', desc: '使用偶數骰時，傷害 +2。', hooks: { dmg: mine((C, e) => { if (!e.o.dot && e.o.a && e.o.a.die && !(e.o.a.die.face & 1)) e.add += 2; }) } });
  T('giant', { name: '巨族血統', desc: '力量 +2、體質 +2、敏捷 -2。', stats: { str: 2, con: 2, dex: -2 } });
  T('nimble', { name: '輕骨', desc: '敏捷 +2、感知 +2、體質 -2。', stats: { dex: 2, wis: 2, con: -2 } });
  T('scholar', { name: '遺跡學者', desc: '智力 +2；智力檢定 +2。', stats: { int: 2 }, check: { int: 2 } });
  T('keen', { name: '銳眼', desc: '更容易發現陷阱與密牆；感知檢定 +2。', check: { wis: 2 }, on: { sense(run, e) { e.v += 4; } } });
  T('survivor', { name: '倖存者', desc: '生命低於 30% 時，所有防禦 +3。', hooks: { q_def: mine((C, e, o) => { if (o.hp < o.max * .3) e.v += 3; }) } });
  T('protector', { name: '護短', desc: '每場戰鬥開始時，其他隊友獲得 4 點護盾。', hooks: { roundStart(C, e, o) { if (C.round === 1) for (const h of C.up()) if (h !== o) C.block(h, 4); } } });
  T('unlucky', { name: '倒楣鬼', desc: '使用 5 點以下的骰子時，獲得 4 點護盾。', hooks: { dieUsed: mine((C, e, o) => { if (e.die.face <= 5) C.block(o, 4); }) } });
  /* 詛咒：來自詛咒寶箱、失敗的儀式。可用聖水、聖壇或商人解除 */
  const K = (id, d) => G.def('curse', id, d);
  K('frail', { name: '玻璃之骨', desc: '全隊最大生命 -8%。', hpMul: .92 });
  K('thirst', { name: '渴光', desc: '踏入新的格子時，約每 3 步多消耗 2 點燈火。', on: { lightLoss(run, e) { if (e.step && run.steps % 3 === 0) e.v -= 2; } } });
  K('omen', { name: '厄兆', desc: '每場戰鬥第一回合，你最高的骰子變成 7 點。', hooks: { roundStart(C) { if (C.round === 1) { const d = C.dice.filter(x => C.usable(x) && !G.get('die', x.type).solid).sort((a, b) => b.face - a.face)[0]; if (d && d.face > 7) C.setFace(d, 7); } } } });
  K('greedeye', { name: '貪婪之眼', desc: '獲得的金幣 -30%。', on: { goldGain(run, e) { e.v *= .7; } } });
  K('prey', { name: '獵物的氣味', desc: '每場戰鬥第一回合，敵人的骰子 +2，更容易打中你們；也更容易遭到伏擊。', hooks: { foePlan(C, e) { if (C.round === 1) e.it.plus += 2; } }, on: { ambush(run, e) { e.v += .15; } } });
  K('hush', { name: '失語', desc: '每場戰鬥開始時，全隊沉默一回合。', hooks: { roundStart(C) { if (C.round === 1) for (const h of C.up()) C.stack(h, 'silence', 1); } } });
  K('heavy', { name: '石化的手', desc: '每場戰鬥第一回合，1 顆骰子石化。', hooks: { roundStart(C) { if (C.round === 1) C.hexDice(1, 'stone'); } } });
})(globalThis.G);
