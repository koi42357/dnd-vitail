/* 狀態效果。bad=負面；dur=以回合計、每回合結束 -1；decay=每回合結束衰減比例；boss=對首領的效果倍率（0＝免疫，暈眩改為壓低骰值）
   hooks 的參數為 (C, e, u, n)：u 是帶有狀態的單位，n 是層數 */
(function (G) {
  'use strict';
  const S = (id, d) => G.def('status', id, d);
  S('burn', { name: '燃燒', icon: 'flame', c: '#ff8a3a', bad: 1, decay: .5, text: n => `回合結束時受到 ${n} 點火焰傷害，之後層數減半。`, tick(C, u, n) { C.damage(null, u, n, 'fire', { dot: 1 }); } });
  S('poison', { name: '中毒', icon: 'drop', c: '#8fe04a', bad: 1, decay: .01, text: n => `回合結束時受到 ${n} 點毒素傷害（無視護盾），之後減 1 層。`, tick(C, u, n) { C.damage(null, u, n, 'poison', { dot: 1, pierce: 1 }); } });
  S('bleed', { name: '流血', icon: 'claw', c: '#ff5a5a', bad: 1, text: n => `每次行動（英雄則是每用一顆骰子）受到 ${n} 點傷害，無視護盾，之後減少三分之一。`, hooks: { dieUsed(C, e, u, n) { if (e.u !== u || u.side !== 'hero') return; C.damage(null, u, n, 'slash', { dot: 1, pierce: 1 }); if (!u.down) C.stack(u, 'bleed', -Math.ceil(n / 3)); } } });
  S('exposed', { name: '破綻', icon: 'target', c: '#ffb04a', bad: 1, dur: 1, text: n => `所有防禦 -3，受到的傷害 +25%。剩 ${n} 回合。`, hooks: { q_def(C, e, u) { if (e.u === u) e.v -= 3; }, dmg(C, e, u) { if (e.t === u && !e.o.dot) e.mul *= 1.25; } } });
  S('weak', { name: '虛弱', icon: 'broken', c: '#b0a0c8', bad: 1, dur: 1, text: n => `造成的傷害 -30%。剩 ${n} 回合。`, hooks: { dmg(C, e, u) { if (e.u === u && !e.o.dot) e.mul *= .7; } } });
  S('stun', { name: '暈眩', icon: 'spiral', c: '#ffe95a', bad: 1, dur: 1, boss: 0, text: () => '無法行動。首領不會被暈眩，改成骰子 -5。' });
  S('fear', { name: '恐懼', icon: 'skull', c: '#b46bff', bad: 1, dur: 1, text: n => `擲出的骰子 -4。剩 ${n} 回合。`, hooks: { q_die(C, e, u) { if (e.u === u) e.v -= 4; }, q_val(C, e, u) { if (e.u === u) e.v -= 4; } } });
  S('chill', { name: '冰寒', icon: 'snow', c: '#8fd8ff', bad: 1, decay: .34, max: 6, text: n => `擲出的骰子 -${n}，每回合消退約三分之一。累積到 6 層會凍結（暈眩一回合）。`, on(C, t, v) { if (v >= 6) { delete t.st.chill; C.ev('status', { tg: t.uid, id: 'chill', n: 0, v: 0 }); C.stack(t, 'stun', 1); } }, hooks: { q_die(C, e, u, n) { if (e.u === u) e.v -= n; }, q_val(C, e, u, n) { if (e.u === u) e.v -= n; } } });
  S('charm', { name: '魅惑', icon: 'heart', c: '#ff8ad0', bad: 1, boss: 0, text: () => '下一次行動改為攻擊自己的同伴；原本不打算攻擊的話，那次行動就白費了。沒有同伴時無效。' });
  S('silence', { name: '沉默', icon: 'mask', c: '#a0a0b8', bad: 1, dur: 1, text: n => `無法施展法術。剩 ${n} 回合。` });
  S('hex', { name: '蝕印', icon: 'eye', c: '#b46bff', bad: 1, dur: 1, text: n => `受到的每一擊傷害 +3。剩 ${n} 回合。`, hooks: { dmg(C, e, u) { if (e.t === u && !e.o.dot) e.each += 3; } } });
  S('marked', { name: '光痕', icon: 'sun', c: '#ffe9a0', bad: 1, text: () => '攻擊牠更容易命中（+5），傷害 +40%。被命中一次後消失。', hooks: { attack(C, e, u) { if (e.t === u) e.plus += 5; }, strike(C, e, u) { if (e.t === u) e.mul *= 1.4; }, hit(C, e, u) { if (e.t === u) C.clear(u, 'marked'); }, q_def(C, e, u) { if (e.u === u && u.side === 'hero') e.v -= 5; }, dmg(C, e, u) { if (e.t === u && u.side === 'hero' && e.u && !e.o.dot) e.mul *= 1.4; }, foeHit(C, e, u) { if (e.t === u) C.clear(u, 'marked'); } } });
  S('jinx', { name: '反噬', icon: 'curse', c: '#d060a0', bad: 1, dur: 1, text: n => `使用 6 點以下的骰子時受到 4 點傷害。剩 ${n} 回合。`, hooks: { dieUsed(C, e, u) { if (e.u === u && e.die.face <= 6) C.damage(null, u, 4, 'shadow', { dot: 1 }); } } });
  S('sunder', { name: '破甲', icon: 'broken', c: '#d8a070', bad: 1, max: 4, text: n => `護甲 -${n}（整場戰鬥）。`, hooks: { q_ac(C, e, u, n) { if (e.u === u) e.v -= n; } } });
  S('engulf', { name: '吞沒', icon: 'orb', c: '#5ad8b0', bad: 1, lock: '被吞沒了', on(C, t) { C.ev('text', { u: t.uid, s: '被吞沒！', c: '#5ad8b0' }); }, text: () => '被困在凝膠裡無法行動，每回合結束時受到毒素傷害。隊友對凝膠方塊造成足夠的傷害，就能救出來。', hooks: { q_acts(C, e, u) { if (e.u === u) e.v = 0; } } });
  S('regen', { name: '再生', icon: 'leaf', c: '#7ae08a', decay: .01, text: n => `回合結束時恢復 ${n} 點生命，之後減 1 層。`, tick(C, u, n) { C.heal(u, n, u); } });
  S('haste', { name: '加速', icon: 'wing', c: '#8affe0', dur: 1, text: n => `每回合多 1 個行動點。剩 ${n} 回合。`, hooks: { q_acts(C, e, u) { if (e.u === u) e.v += 1; } } });
  S('bless', { name: '祝福', icon: 'sun', c: '#ffe9a0', dur: 1, text: n => `更容易命中（+3），也更難被打中（+1）。剩 ${n} 回合。`, hooks: { q_atk(C, e, u) { if (e.u === u) e.v += 3; }, q_def(C, e, u) { if (e.u === u) e.v += 1; } } });
  S('might', { name: '激昂', icon: 'fist', c: '#ff9a5a', text: n => `傷害 +${n}（整場戰鬥）。`, hooks: { dmg(C, e, u, n) { if (e.u === u && !e.o.dot) e.add += n; } } });
  S('hidden', { name: '隱匿', icon: 'mask', c: '#7a8ab8', dur: 1, text: () => '敵人的單體招式無法鎖定你，出手攻擊後現身。盜賊從隱匿中出手必為偷襲。' });
  S('taunt', { name: '嘲諷', icon: 'shield', c: '#ffcf5a', dur: 1, text: () => '敵人的單體攻擊必須以你為目標。' });
  S('thorns', { name: '荊棘', icon: 'thorn', c: '#8ab85a', text: n => `每被打中一下，反彈 ${n} 點傷害（敵人的荊棘只反彈近戰）。`, hooks: { foeHit(C, e, u, n) { if (e.t === u) C.damage(u, e.u, n, 'pierce', { dot: 1 }); }, hit(C, e, u, n) { if (e.t === u && u.side === 'foe' && e.a.skill && e.a.skill.reach === 'melee') C.damage(u, e.u, n, 'pierce', { dot: 1 }); } } });
  S('evade', { name: '閃避', icon: 'feather', c: '#c8e8ff', text: n => `完全避開接下來 ${n} 次攻擊（必中的招式除外）。先用不重要的攻擊騙掉它。` });
  S('frenzy', { name: '狂暴', icon: 'fist', c: '#ff5a3a', dur: 1, text: n => `傷害 +4，受到的傷害 -25%。剩 ${n} 回合。`, hooks: { dmg(C, e, u) { if (e.u === u && !e.o.dot) e.add += 4; if (e.t === u && !e.o.dot) e.mul *= .75; } } });
  S('ward', { name: '結界', icon: 'orb', c: '#8fb8ff', dur: 1, text: n => `所有防禦 +4。剩 ${n} 回合。`, hooks: { q_def(C, e, u) { if (e.u === u) e.v += 4; } } });
  S('aura', { name: '守護光環', icon: 'sun', c: '#ffd35a', dur: 1, text: n => `所有防禦 +2。剩 ${n} 回合。`, hooks: { q_def(C, e, u) { if (e.u === u) e.v += 2; } } });
  S('riposte', { name: '反擊架勢', icon: 'sword', c: '#ffb04a', dur: 1, text: () => '敵人每打一下就會被反擊，沒打中也算。' });
  S('fortify', { name: '石化皮膚', icon: 'shield', c: '#a8b8c8', dur: 1, text: () => '護盾不會在回合開始時消失，受到的傷害 -50%。', hooks: { dmg(C, e, u) { if (e.t === u && !e.o.dot) e.mul *= .5; } } });
  S('phased', { name: '虛化', icon: 'mask', c: '#9ad8e8', dur: 1, text: () => '受到的非神聖、非奧術傷害 -60%。', hooks: { dmg(C, e, u) { if (e.t === u && !['holy', 'arcane'].includes(e.type)) e.mul *= .4; } } });
  G.indexStatuses();
})(globalThis.G);
