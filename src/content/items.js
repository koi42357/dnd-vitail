/* 消耗品。battle(C,t) 戰鬥中使用；field(run,h) 探索中使用（回傳描述文字）；事件選項會用到的道具以 id 判斷 */
(function (G) {
  'use strict';
  const I = (id, d) => G.def('item', id, d), T = C => C.tier, R = () => G.Run;
  const src = C => C.up()[0];
  I('potion', { name: '治療藥水', icon: 'potion_red', c: '#ff5a6a', rar: 1, price: 26, target: 'ally', fx: 'heal', desc: '恢復 35% 最大生命＋8。戰鬥與探索皆可使用。', battle(C, t) { C.heal(t, t.max * .35 + 8); }, field(run, h) { const n = R().heal(run, h, G.heroMaxHp(run, h) * .35 + 8); return `${h.name}恢復 ${n} 點生命。`; }, fieldTarget: 1 });
  I('elixir', { name: '聖泉瓶', icon: 'potion_blue', c: '#7ad0ff', rar: 2, price: 48, target: 'allies', fx: 'heal', desc: '全隊恢復 28% 最大生命，並移除負面狀態。', battle(C) { for (const h of C.up()) { C.heal(h, h.max * .28); C.cleanse(h); } }, field(run) { const n = R().healAll(run, .28); return `全隊共恢復 ${n} 點生命。`; } });
  I('oil', { name: '暖身酒', icon: 'oil', c: '#ffb04a', rar: 1, price: 18, target: 'foe', fx: 'fire', desc: '探索：喝一口暖暖身子，燈火 +35。戰鬥：潑向敵人點火，依樓層附加 8／10／12 層燃燒。', battle(C, t) { C.stack(t, 'burn', 6 + 2 * T(C)); }, field(run) { return `燈火 +${R().light(run, 35)}。`; } });
  I('bomb', { name: '玻璃炸彈', icon: 'bomb', c: '#ff7a2a', rar: 1, price: 30, target: 'foes', fx: 'fireball', desc: '依樓層對所有敵人造成 9／15／21 點火焰傷害。也能炸開某些障礙。', battle(C) { for (const f of C.live()) C.damage(src(C), f, 3 + 6 * T(C), 'fire', { item: 1, dot: 1 }); } });
  I('rope', { name: '繩索', icon: 'rope', c: '#d8b880', rar: 1, price: 14, target: 'foe', fx: 'web', desc: '在事件與深坑中有大用處。戰鬥：絆住敵人，骰值 -7。', battle(C, t) { C.foeDie(t, -7); } });
  I('crowbar', { name: '撬棍', icon: 'crowbar', c: '#a8b0b8', rar: 1, price: 16, target: 'foe', fx: 'impact', desc: '直接撬開上鎖的寶箱。戰鬥：使敵人露出破綻兩回合。', battle(C, t) { C.stack(t, 'exposed', 2); } });
  I('holywater', { name: '聖水', icon: 'holywater', c: '#ffe9a0', rar: 1, price: 24, target: 'foe', fx: 'holy', desc: '依樓層造成 14／22／30 點神聖傷害。探索：解除一個詛咒。', battle(C, t) { C.damage(src(C), t, 6 + 8 * T(C), 'holy', { item: 1, dot: 1 }); }, fieldCan: run => run.curses.length > 0, field(run) { const c = run.curses.shift(); return `「${G.get('curse', c).name}」化成黑煙散去。`; } });
  I('herb', { name: '月桂草', icon: 'herb', c: '#7ed04a', rar: 1, price: 16, target: 'ally', fx: 'heal', desc: '移除所有負面狀態並恢復 14 點生命。', battle(C, t) { C.cleanse(t); C.heal(t, 14); }, field(run, h) { return `${h.name}恢復 ${R().heal(run, h, 14)} 點生命。`; }, fieldTarget: 1 });
  I('incense', { name: '醒神香', icon: 'censer', c: '#c090ff', rar: 1, price: 22, target: 'none', fx: 'bless', desc: '立刻獲得 2 點靈感。', battle(C) { C.run.insp = Math.min(C.run.inspMax || 9, C.run.insp + 2); C.ev('insp', { n: 2 }); }, field(run) { return `靈感 +${R().insp(run, 2)}。`; }, fieldCan: run => run.insp < run.inspMax });
  I('dust', { name: '命運骰粉', icon: 'crystal', c: '#ffd35a', rar: 1, price: 20, target: 'die', fx: 'dice', desc: '戰鬥：一顆骰子變成 20 點。', battle(C, d) { delete d.st.frozen; C.setFace(d, 20); } });
  I('shardmirror', { name: '翻面鏡', icon: 'mirror', c: '#c8d8f0', rar: 1, price: 24, target: 'foe', fx: 'dice', desc: '戰鬥：把一名敵人的骰子翻到背面（21－點數）。', battle(C, t) { if (t.intent) C.setFoeDie(t, 21 - t.intent.face); } });
  I('smoke', { name: '煙霧瓶', icon: 'gas', c: '#8a90a8', rar: 2, price: 34, target: 'foes', fx: 'smoke', desc: '戰鬥：所有敵人骰值 -5。', battle(C) { for (const f of C.live()) C.foeDie(f, -5); } });
  I('scrollward', { name: '護盾卷軸', icon: 'scroll', c: '#8fb8ff', rar: 2, price: 34, target: 'allies', fx: 'ward', desc: '全隊依樓層獲得 10／15／20 點護盾。', battle(C) { for (const h of C.up()) C.block(h, 5 + 5 * T(C)); } });
  I('tonic', { name: '獅心酒', icon: 'potion_green', c: '#ff9a3a', rar: 2, price: 36, target: 'ally', fx: 'buff', desc: '一名英雄多 2 個行動點，並產生 1 顆臨時骰。', battle(C, t) { t.acts += 2; C.addDie({}); } });
  I('phoenix', { name: '不滅羽', icon: 'feather', c: '#ff6a3a', rar: 3, price: 70, target: 'down', fx: 'revive', desc: '戰鬥：使倒下的英雄以 60% 生命復活。探索：治癒全隊所有傷痕。', can: C => C.heroes.some(h => h.down), canText: '沒有倒下的英雄', battle(C, t) { C.revive(t, t.max * .6); t.acts = 2; }, fieldCan: run => run.party.some(h => h.scars), field(run) { for (const h of run.party) h.scars = 0; return '所有傷痕都癒合了。'; } });
  I('ration', { name: '旅人乾糧', icon: 'bread', c: '#d8a860', rar: 1, price: 15, target: 'none', desc: '探索：全隊恢復 14% 最大生命。', field(run) { return `全隊共恢復 ${R().healAll(run, .14)} 點生命。`; } });
})(globalThis.G);
