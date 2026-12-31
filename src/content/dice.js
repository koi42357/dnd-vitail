/* 骰子。整支隊伍共用一個骰袋，每回合抽出數顆。
   roll(C,rng) 自訂擲法；hit(C,a,die,t,x) 用它攻擊命中時（x.base/x.mul/x.type 可改；pure 表示無副作用，可用於預覽）；used(C,a,die) 使用後 */
(function (G) {
  'use strict';
  const D = (id, d) => G.def('die', id, d);
  D('plain', { name: '素骰', c: '#b8c4d8', rar: 0, desc: '普通的二十面骰。' });
  D('gilded', { name: '鎏金骰', c: '#f0b840', rar: 2, desc: '不會低於 8 點。', roll: (C, r) => Math.max(8, r.die(20)) });
  D('ember', { name: '餘燼骰', c: '#ff7a2a', rar: 1, desc: '用它攻擊時，每打中一下附加 3 層燃燒。', hit(C, a, d, t) { C.stack(t, 'burn', 3, a.src); } });
  D('frost', { name: '霜骰', c: '#7ad0ff', rar: 1, desc: '用它攻擊時，每打中一下附加 3 層冰寒。', hit(C, a, d, t) { C.stack(t, 'chill', 3, a.src); } });
  D('venom', { name: '毒牙骰', c: '#7ed04a', rar: 1, desc: '用它攻擊時，每打中一下附加 4 層中毒。', hit(C, a, d, t) { C.stack(t, 'poison', 4, a.src); } });
  D('blood', { name: '血骰', c: '#d02040', rar: 1, desc: '用它攻擊時傷害 +7，沒命中就不加。每次使用失去 2 點生命。', pure: 1, hit(C, a, d, t, x) { x.once += 7; }, used(C, a) { if (!a.src.down) C.lose(a.src, 2); } });
  D('polar', { name: '兩極骰', c: '#e8e0ff', rar: 2, desc: '只會擲出 1 或 20。', roll: (C, r) => r.chance(.5) ? 20 : 1 });
  D('lucky', { name: '幸運骰', c: '#4ad08a', rar: 1, desc: '重擲它不消耗靈感（每回合一次）。', free: 1 });
  D('mirror', { name: '鏡骰', c: '#c8d8f0', rar: 2, desc: '每當你使用另一顆骰子，它就變成相同的點數（凍結時除外）。', mirror: 1 });
  D('radiant', { name: '聖光骰', c: '#ffe9a0', rar: 1, desc: '使用後，生命最低的隊友恢復 3 點生命。', used(C) { const t = C.up().sort((a, b) => a.hp / a.max - b.hp / b.max)[0]; if (t) C.heal(t, 3); } });
  D('steady', { name: '定石骰', c: '#8a94a0', rar: 1, desc: '永遠是 12 點，且無法被干擾。', roll: () => 12, solid: 1 });
  D('stair', { name: '階梯骰', c: '#5a8ae0', rar: 1, desc: '第一回合 8 點，之後每回合多 3 點，最高 20 點。', roll: C => Math.min(20, 5 + C.round * 3) });
  D('greed', { name: '貪婪骰', c: '#ffd040', rar: 1, desc: '使用後獲得金幣，點數越高越多，20 點能拿 5 金幣。', used(C, a, d) { const n = Math.ceil(d.face / 4); C.gold += n; C.ev('gold', { n }); } });
  D('echo', { name: '回音骰', c: '#b080ff', rar: 2, desc: '使用後，這回合多 1 顆骰子，點數是它的一半。', used(C, a, d) { if (d.face > 1) C.addDie({ face: Math.ceil(d.face / 2) }); } });
  D('shield', { name: '護符骰', c: '#6aa0d8', rar: 1, desc: '使用後，使用者獲得 4 點護盾。', used(C, a) { C.block(a.src, 4); } });
  D('bolt', { name: '雷鳴骰', c: '#ffe95a', rar: 2, desc: '用它攻擊時，每打中一下，對另一名敵人造成 6 點雷電傷害。', hit(C, a, d, t) { const o = C.live().filter(f => f !== t); if (o.length) C.damage(a.src, C.rng.pick(o), 6, 'bolt', { dot: 1 }); } });
  D('void', { name: '虛空骰', c: '#6a3aa0', rar: 2, desc: '用它攻擊必定命中，但不會重擊。', hit() { }, sure: 1 });
  D('prism', { name: '稜鏡骰', c: '#ff8ad0', rar: 3, desc: '從 1~25 點裡擲，超過 20 的都算 20 點。', roll: (C, r) => Math.max(1, Math.min(20, r.die(25))), });
  D('fate', { name: '命運骰', c: '#ffffff', rar: 3, desc: '每回合第一次出現時，必定與你最高的骰子同點。', fate: 1 });
  D('rose', { name: '玫瑰骰', c: '#e0405a', rar: 2, desc: '用它攻擊時，恢復造成傷害的 35%。', hit(C, a) { a.leech = .35; } });
  D('cracked', { name: '裂紋骰', c: '#5a5060', rar: -1, desc: '【詛咒】不會高於 10 點。', roll: (C, r) => r.die(10) });
  /* 需要引擎配合的骰子效果，統一寫在這裡 */
  G.diceRules = { hooks: {
    dieUsed(C, e) { for (const d of C.dice) if (!d.used && !d.st.frozen && G.get('die', d.type).mirror && d !== e.die && d.face !== e.die.face) { d.face = e.die.face; C.ev('dieFace', { id: d.id, face: d.face }); } },
    roundStart(C) { for (const d of C.dice) if (G.get('die', d.type).fate) { const m = Math.max(...C.dice.filter(x => x !== d).map(x => x.face), 1); d.face = m; } },
    attack(C, e) { if (e.a.die && G.get('die', e.a.die.type).sure) { e.force = 'hit'; e.noCrit = 1; } },
    hit(C, e) { if (e.a.leech && e.r.dmg > 0) C.heal(e.u, Math.ceil(e.r.dmg * e.a.leech)); }
  } };
})(globalThis.G);
