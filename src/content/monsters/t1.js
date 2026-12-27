/* 第一層怪物：沉眠地窖、螢光溶洞 */
(function (G) {
  'use strict';
  const { monster, hurtAlly } = G.M;
  monster('skeleton', {
    name: '鏽骨衛兵', tier: 1, cr: 1, hp: 24, ac: 14, fort: 11, ref: 11, will: 10, atk: 4, weak: ['blunt', 'holy'], resist: ['pierce', 'shadow'], immune: ['bleed', 'poison', 'fear'], tags: ['undead'], voice: ['foe_clank', 1.15],
    desc: '守墓的骨骸，盔甲比骨頭先鏽光。碎光嵌進牠們的胸腔後，連「死」這件事都忘了。', trait: ['重組', '第一次被擊倒時會以 40% 生命重新站起。用鈍擊或神聖傷害擊殺可阻止重組。'], tip: '最後一擊留給鎚子或聖光。',
    moves: { slash: { name: '鏽劍斬', w: 4, d: [1, 8, 1], type: 'slash', fx: 'slash' }, bash: { name: '盾擊', w: 1.5, cd: 2, d: [1, 6], type: 'blunt', vs: 'fort', fx: 'impact', on: (C, f, h) => C.stack(h, 'weak', 1), text: '命中時附加虛弱' }, guard: { name: '舉盾', w: 1.2, cd: 2, tg: 'allies', kind: 'guard', anim: 'buff', fx: 'guard', use(C, f) { for (const x of C.live()) C.block(x, 5 + 2 * C.tier); }, text: '全體獲得護盾' } },
    hooks: { lethal(C, e, o) { if (e.t !== o || o.mem.re || ['blunt', 'holy'].includes(C.lastType)) return; o.mem.re = 1; o.hp = Math.round(o.max * .4); o.st = {}; e.save = true; C.ev('reform', { u: o.uid, hp: o.hp }); C.ev('text', { u: o.uid, s: '重組！', c: '#7ad0ff' }); } }
  });
  monster('ghoul', {
    name: '食屍鬼', tier: 1, cr: 1.1, hp: 28, ac: 12, fort: 12, ref: 12, will: 9, atk: 5, weak: ['fire', 'holy'], resist: ['shadow'], immune: ['poison'], tags: ['undead'], voice: 'foe_growl',
    desc: '牠曾是下來尋寶的人。餓了三百年之後，牠只記得「吃」這個字的寫法。', trait: ['嗜血', '對生命低於一半的英雄傷害 +40%。撕咬會使人麻痺，下回合少 1 個行動點。'], tip: '讓受傷的人躲進陰影，或讓熊去嘲笑牠。',
    moves: { claw: { name: '利爪', w: 3, d: [1, 6, 1], hits: 1, type: 'slash', fx: 'claw' }, bite: { name: '麻痺撕咬', w: 2, cd: 2, d: [1, 8], type: 'pierce', vs: 'fort', fx: 'bite', on: (C, f, h) => C.stack(h, 'numb', 1), text: '命中時麻痺' }, frenzy: { name: '亂爪', w: 1, cd: 3, d: [1, 4, 1], hits: 2, type: 'slash', fx: 'claw' } },
    hooks: { dmg(C, e, o) { if (e.u === o && e.t.side === 'hero' && e.t.hp < e.t.max / 2 && !e.o.dot) e.mul *= 1.4; } }
  });
  monster('cube', {
    name: '凝膠方塊', tier: 1, cr: 1.5, hp: 44, ac: 9, fort: 14, ref: 7, will: 14, atk: 5, weak: ['cold', 'bolt'], resist: ['slash', 'pierce'], immune: ['bleed', 'fear', 'exposed'], tags: ['ooze'], voice: ['foe_squish', .8],
    desc: '一整格走廊都是牠。裡頭漂著上一支隊伍的皮帶扣、半張地圖，和一顆還亮著的骰子。', trait: ['吞沒', '會把一名英雄吞進體內：無法行動，每回合結束時還會受到毒素傷害。對牠累積造成 14 點以上（隨樓層提高）的傷害就能救出。'], tip: '斬擊與穿刺沒什麼用，寒冰與雷電最有效。',
    moves: { slam: { name: '酸液拍擊', w: 3, d: [1, 6, 2], type: 'poison', fx: 'acid' }, engulf: { name: '吞沒', w: 3, cd: 4, d: [1, 4], type: 'poison', vs: 'ref', fx: 'engulf', when: (C, f) => !f.mem.eng && C.up().filter(h => !h.st.engulf).length > 1, on(C, f, h) { if (!C.up().some(x => x !== h && !x.st.engulf)) return; /* 不吞最後一個還能動的人 */ f.mem.eng = h.uid; f.mem.took = 0; C.stack(h, 'engulf', 1); C.ev('text', { u: h.uid, s: '被吞沒！', c: '#5ad8b0' }); }, text: '命中時吞沒：無法行動並持續受傷' }, ooze: { name: '腐蝕', w: 1, cd: 3, tg: 'two', vs: 'fort', kind: 'curse', type: 'poison', anim: 'cast', fx: 'poison', d: [1, 4], on: (C, f, h) => C.stack(h, 'poison', 2), text: '附加中毒' } },
    hooks: {
      whenDown: 1, hurt(C, e, o) { if (e.t !== o || !o.mem.eng) return; o.mem.took = (o.mem.took || 0) + e.n; if (o.mem.took >= 10 + 4 * C.tier) { const h = C.get(o.mem.eng); o.mem.eng = null; if (h) { C.clear(h, 'engulf'); C.ev('text', { u: h.uid, s: '脫困！', c: '#8affe0' }); } } },
      heroDown(C, e, o) { if (o.mem.eng && !C.up().some(h => !h.st.engulf)) { const h = C.get(o.mem.eng); o.mem.eng = null; if (h) { C.clear(h, 'engulf'); C.ev('text', { u: h.uid, s: '脫困！', c: '#8affe0' }); } } }, /* 只剩肚子裡的人：吐出來，不讓戰鬥變成死局 */
      death(C, e, o) { if (e.t === o && o.mem.eng) { const h = C.get(o.mem.eng); o.mem.eng = null; if (h) { C.clear(h, 'engulf'); C.ev('text', { u: h.uid, s: '脫困！', c: '#8affe0' }); } } },
      roundEnd(C, e, o) { if (o.dead || !o.mem.eng) return; const h = C.get(o.mem.eng); if (!h || h.down || !h.st.engulf) { o.mem.eng = null; return; } C.damage(o, h, 2 + C.tier, 'poison', { dot: 1, pierce: 1 }); }
    }
  });
  monster('wraith', {
    name: '泣聲怨靈', tier: 1, cr: 1.05, hp: 22, ac: 13, fort: 10, ref: 14, will: 12, atk: 5, row: 1, weak: ['holy'], resist: ['blunt', 'slash', 'pierce'], immune: ['bleed', 'poison', 'fear'], tags: ['undead', 'spirit'], voice: ['foe_shriek', .8],
    desc: '她在找一個名字。每問到一個人，就把那人的名字也一起帶走。', trait: ['無形', '物理傷害減半，虛化時更難傷害。攻擊會吸取生命。'], tip: '法術與神聖攻擊；她的哀號對抗意志。',
    moves: { drain: { name: '汲魂之觸', w: 3, d: [1, 8], type: 'shadow', vs: 'will', ranged: 1, anim: 'cast', fx: 'drain', on: (C, f, h, d) => C.heal(f, d * .6, f), text: '恢復傷害的六成' }, wail: { name: '哀號', w: 2, cd: 3, tg: 'all', kind: 'curse', vs: 'will', anim: 'cast', fx: 'sound', use(C, f, a, m) { for (const h of a.tg) if (C.outcome(f, h, m, a.val, a.face).hit) C.stack(h, 'fear', 1, f); }, text: '意志不足者恐懼（骰值 -4）' }, phase: { name: '虛化', w: 1.2, cd: 3, tg: 'self', kind: 'buff', anim: 'buff', fx: 'dark', use(C, f) { C.stack(f, 'phased', 1); C.block(f, 4 + C.tier * 2); }, text: '獲得護盾，受到的傷害大減' } }
  });
  monster('goblin', {
    name: '哥布林扒手', tier: 1, cr: .8, hp: 18, ac: 13, fort: 9, ref: 14, will: 9, atk: 5, tags: ['humanoid'], voice: ['foe_shriek', 1.35],
    desc: '在牠的語言裡，「借」和「偷」是同一個字，「還」則根本沒有這個字。', trait: ['順手牽骰', '會偷走你下回合點數最高的骰子。打倒牠就能立刻拿回來。'], tip: '優先擊倒拿著骰子的那隻。',
    moves: { stab: { name: '陰險短刀', w: 3, d: [1, 6, 1], type: 'pierce', anim: 'attack', fx: 'stab' }, steal: { name: '順手牽骰', w: 3, cd: 3, tg: 'one', kind: 'curse', fx: 'dark', when: (C, f) => !C.dice.some(d => d.stolenBy === f.uid) && C.live().filter(x => x.intent && x.intent.id === 'steal').length < 1, use(C, f) { f.mem.steal = 1; C.ev('text', { u: f.uid, s: '嘿嘿…', c: '#ffd35a' }); }, text: '下回合偷走你最高的骰子' }, sand: { name: '撒沙', w: 1.2, cd: 3, d: [1, 4], type: 'pierce', vs: 'ref', fx: 'dust', on: (C, f, h) => C.stack(h, 'weak', 1), text: '命中時虛弱' } },
    hooks: { roundStart(C, e, o) { if (o.mem.steal) { o.mem.steal = 0; if (C.dice.filter(d => C.usable(d)).length > 3) C.steal(o, C.top()); } } }
  });
  monster('myconid', {
    name: '菌靈', tier: 1, cr: 1.15, hp: 26, ac: 11, fort: 13, ref: 9, will: 12, atk: 4, row: 1, weak: ['fire', 'slash'], immune: ['poison', 'bleed'], tags: ['plant'], voice: ['foe_squish', 1.2],
    desc: '整座溶洞共用同一個夢。踩到牠的人，會在醒來前先長出傘蓋。', trait: ['孢子之身', '死亡時噴出毒孢子，全隊中毒。會治療同伴。'], tip: '先處理牠，或在最後才打倒牠。',
    moves: { spore: { name: '毒孢子', w: 3, tg: 'two', kind: 'curse', vs: 'fort', anim: 'cast', fx: 'poison', d: [1, 4], type: 'poison', on: (C, f, h) => C.stack(h, 'poison', 2 + C.tier), text: '附加中毒' }, mend: { name: '菌絲縫補', w: 4, cd: 2, tg: 'ally', kind: 'heal', anim: 'cast', fx: 'heal', when: (C, f) => !!hurtAlly(C, f), use(C, f) { const t = hurtAlly(C, f) || f; C.heal(t, t.max * .3, f); }, text: '治療受傷的同伴' }, slam: { name: '傘蓋衝撞', w: 1.5, d: [1, 6, 1], type: 'blunt', fx: 'impact' } },
    hooks: { whenDown: 1, death(C, e, o) { if (e.t === o) { C.ev('fx', { u: o.uid, fx: 'poison' }); for (const h of C.up()) C.stack(h, 'poison', 1 + C.tier); } } }
  });
  monster('moth', {
    name: '食燈蛾', tier: 1, cr: .8, hp: 20, ac: 14, fort: 9, ref: 15, will: 10, atk: 5, weak: ['fire'], tags: ['beast'], voice: ['foe_hiss', 1.3],
    desc: '翅膀上的眼睛不是花紋。牠們看著你的燈，像看著一盤菜。', trait: ['噬光', '吃掉你的燈火並恢復生命；鱗粉會遮住骰面，讓你看不見點數。'], tip: '燈油越多越禁得起牠；火焰能燒掉翅膀。',
    moves: { swoop: { name: '撲擊', w: 3, d: [1, 6, 1], type: 'pierce', fx: 'claw' }, dust: { name: '迷眼鱗粉', w: 2.5, cd: 2, tg: 'all', kind: 'curse', anim: 'cast', fx: 'dust', use(C, f) { f.mem.dust = 2; }, text: '下回合遮住 2 顆骰子的點數' }, eat: { name: '吞食燈火', w: 1.6, cd: 2, tg: 'self', kind: 'heal', anim: 'cast', fx: 'dark', use(C, f) { C.lightLoss = (C.lightLoss || 0) + 5; C.ev('light', { n: -5 }); C.heal(f, f.max * .35, f); }, text: '燈火 -5 並恢復生命' } },
    hooks: { roundStart(C, e, o) { if (o.mem.dust) { C.hexDice(o.mem.dust, 'veil'); o.mem.dust = 0; } } }
  });
  monster('spider', {
    name: '織影蛛', tier: 1, cr: 1, hp: 27, ac: 13, fort: 11, ref: 13, will: 9, atk: 5, weak: ['fire', 'blunt'], tags: ['beast'], voice: 'foe_hiss',
    desc: '牠不追獵物，牠只追「猶豫」。慢了一步的人，會發現自己已經在網子中央。', trait: ['縛命蛛絲', '蛛絲會黏住你下回合的骰子，要花 1 行動點扯開。毒牙使人中毒。'], tip: '黏住的若是爛骰子，就別理它。',
    moves: { bite: { name: '毒牙', w: 3, d: [1, 6], type: 'pierce', fx: 'bite', on: (C, f, h) => C.stack(h, 'poison', 1 + C.tier), text: '附加中毒' }, web: { name: '蛛網噴吐', w: 2.6, cd: 2, tg: 'one', ranged: 1, kind: 'curse', anim: 'cast', fx: 'web', use(C, f) { f.mem.web = 2; }, text: '下回合黏住 2 顆骰子' }, pounce: { name: '撲殺', w: 1.4, cd: 2, tg: 'weak', d: [1, 10], type: 'pierce', fx: 'bite' } },
    hooks: { roundStart(C, e, o) { if (o.mem.web) { C.hexDice(o.mem.web, 'web'); o.mem.web = 0; } } }
  });
  monster('mimic', {
    name: '寶箱怪', tier: 1, cr: 1.9, hp: 46, ac: 12, fort: 13, ref: 9, will: 11, atk: 5, weak: ['fire'], immune: ['fear'], tags: ['aberration'], voice: ['foe_growl', 1.25],
    desc: '牠模仿寶箱、模仿門，也模仿你臉上那種「我就知道」的表情。', trait: ['擬態', '每回合開始時，牠的骰子會變成你目前最高的點數。'], tip: '在牠出手前壓低、翻面或反制牠的骰子。', nospawn: 1,
    moves: { bite: { name: '貪婪大咬', w: 4, d: [2, 6], type: 'pierce', fx: 'bite' }, tongue: { name: '長舌纏捲', w: 2, cd: 2, d: [1, 6], tg: 'back', type: 'blunt', vs: 'ref', fx: 'whip', on: (C, f, h) => C.stack(h, 'numb', 1), text: '命中時麻痺' }, coins: { name: '金幣散射', w: 1.5, cd: 3, tg: 'all', d: [1, 4, 1], vs: 'ref', half: 1, type: 'pierce', anim: 'cast', fx: 'coins' } },
    hooks: { roundStart(C, e, o) { const d = C.top(); if (d && o.intent) { o.intent.face = d.face; C.ev('text', { u: o.uid, s: '擬態 ' + d.face, c: '#ffd35a' }); } } }
  });
})(globalThis.G);
