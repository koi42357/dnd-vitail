/* 生態域＝一種樓層。新增一種樓層只要再加一段 G.def('biome', …)，路線、地圖、首領、結局都會自動接上：
   tier 第幾層會出現；boss 首領的怪物 id；step 腳步聲；line 進場旁白；hint 路線畫面的提示；ending 在這裡通關時的結局（最後一層才需要）
   fog/amb/lamp… 光線；glass/win 彩繪玻璃的配色與圖樣；layers 六種表面材質（牆、地、頂、飾邊、房間牆、房間地） */
(function (G) {
  'use strict';
  const L = (wall, floor, vault, trim, alt, falt) => [wall, floor, vault, trim, alt, falt];
  G.def('biome', 'crypt', {
    name: '沉眠地窖', en: 'The Mossbound Crypt', tier: 1, boss: 'tombking', step: 'step_stone',
    line: '先祖睡在這裡，睡得並不安穩。',
    hint: '骸骨、幽魂與不肯安息的將士。護甲厚，但怕鈍擊與聖光。',
    desc: '聖窗正下方的古老墓室。苔蘚爬滿石棺，骨骸在綠光中低語。',
    fog: { c: [.010, .017, .015], d: .062 }, amb: { u: [.050, .072, .062], d: [.030, .040, .034] }, lamp: [2.5, 1.75, 1.0], back: [1.12, 1.1, 1.02], wet: .9, tintS: [.9, 1.0, 1.02], tintH: [1.03, 1.0, .93],
    glass: ['#1f7a5a', '#4fb06a', '#c9a83a', '#f2e29a', '#17465a'], win: 'diaper', flame: [1.0, .62, .22], accent: '#6fd08a', light: [.55, 1.15, .62],
    layers: L({ pat: 'ashlar', a: '#6c7468', b: '#8a8d7c', joint: '#12150f', grime: '#2f4a24', gr: .75, bev: .03, crack: .6, seed: 3 }, { pat: 'flag', a: '#5f665e', b: '#7c7d70', joint: '#0e110c', grime: '#2b4a26', gr: .8, bev: .03, rough: .5, seed: 5 }, { pat: 'brick', a: '#5a6058', b: '#6f7266', grime: '#26381f', gr: .7, bev: .02, seed: 7 }, { pat: 'trim', a: '#8d9184', b: '#a3a493', grime: '#3a5230', gr: .5, bev: .02, seed: 9 }, { pat: 'panel', a: '#747b6e', b: '#8f907f', grime: '#2f4a24', gr: .7, bev: .03, seed: 4 }, { pat: 'tile', a: '#4e5a50', b: '#8a8b78', grime: '#2b4a26', gr: .6, rough: .4, bev: .015, seed: 6 })
  });
  G.def('biome', 'fungal', {
    name: '螢光溶洞', en: 'The Lumen Grotto', tier: 1, boss: 'sporemother', step: 'step_dirt',
    line: '孢子是光，光是夢，夢會長出牙齒。',
    hint: '會發光的菇林。中毒與孢子慢慢磨掉你，火焰是最好的朋友。',
    desc: '地下水蝕穿了古牆。巨菇吐著螢光，哥布林把它們當成路燈。', rough: .34,
    fog: { c: [.012, .013, .028], d: .06 }, amb: { u: [.050, .060, .100], d: [.046, .034, .068] }, lamp: [2.2, 1.65, 1.15], back: [1.08, 1.06, 1.14], wet: 1.3, tintS: [.92, .94, 1.14], tintH: [1.0, 1.0, 1.0],
    glass: ['#2456a8', '#28a6a8', '#b05ad0', '#c8ffe6', '#1b2f6e'], win: 'spore', flame: [.25, .85, 1.0], accent: '#59d8d8', light: [.32, .85, 1.25],
    layers: L({ pat: 'rough', a: '#5a5f7a', b: '#7a7391', joint: '#141226', grime: '#1f5a5c', gr: .8, bev: .07, warp: .16, seed: 13, bump: 1.4 }, { pat: 'rubble', a: '#4e5168', b: '#6a647c', joint: '#0f0e1c', grime: '#1d5a58', gr: .9, bev: .05, rough: .3, warp: .1, seed: 15 }, { pat: 'rough', a: '#474a63', b: '#5f5975', joint: '#100f1e', grime: '#3a2a66', gr: .6, bev: .08, warp: .2, seed: 17, bump: 1.4 }, { pat: 'rough', a: '#787a98', b: '#8f86a8', grime: '#27706c', gr: .7, bev: .09, warp: .2, seed: 19 }, { pat: 'rough', a: '#50617c', b: '#6f7f96', grime: '#2b8a80', gr: 1, bev: .07, warp: .16, seed: 14, bump: 1.4 }, { pat: 'rubble', a: '#42536a', b: '#5d6f80', grime: '#23807a', gr: 1, bev: .05, rough: .2, warp: .1, seed: 16 })
  });
  G.def('biome', 'foundry', {
    name: '熔晶窯爐', en: 'The Ember Foundry', tier: 2, boss: 'glasssmith', step: 'step_metal',
    line: '三百年沒有人添柴，爐火卻還在等誰回家。',
    hint: '爐火與玻璃傀儡。敵人出手很重，寒冰能讓它們龜裂。',
    desc: '聖窗的玻璃誕生於此。爐火從未熄滅，只是不再聽從匠人。',
    fog: { c: [.026, .010, .007], d: .058 }, amb: { u: [.085, .045, .034], d: [.115, .044, .020] }, lamp: [2.5, 1.55, .85], back: [1.16, 1.05, .96], wet: .7, tintS: [1.05, .93, .96], tintH: [1.06, .99, .9],
    glass: ['#b8321c', '#e8741e', '#f2b632', '#ffe9a0', '#5a1420'], win: 'rays', flame: [1.0, .48, .12], accent: '#ff8a3a', light: [1.5, .62, .2],
    layers: L({ pat: 'brick', a: '#6a4a42', b: '#86584a', joint: '#170b09', grime: '#1c1210', gr: .7, bev: .02, seed: 23, crack: .5 }, { pat: 'tile', a: '#4a3c3c', b: '#665250', joint: '#2a0d06', grime: '#1a100e', gr: .6, bev: .02, rough: .45, seed: 25 }, { pat: 'brick', a: '#54403c', b: '#684a42', grime: '#170f0d', gr: .8, bev: .02, seed: 27 }, { pat: 'trim', a: '#7f6a62', b: '#9a7a68', grime: '#241512', gr: .5, seed: 29 }, { pat: 'panel', a: '#5f5550', b: '#7d6a5c', grime: '#1c1210', gr: .5, bev: .03, rough: .4, seed: 24 }, { pat: 'panel', a: '#54484a', b: '#7a5a4a', grime: '#2a120a', gr: .5, bev: .03, rough: .35, seed: 26 })
  });
  G.def('biome', 'frost', {
    name: '霜寂修道院', en: 'The Frozen Cloister', tier: 2, boss: 'abbot', step: 'step_ice',
    line: '這裡的鐘聲結了冰，掉在地上會碎。',
    hint: '寂靜的修道院。骰子會被凍住，行動要算得更準。',
    desc: '修士們在祈禱中凍結。冰層下的臉仍在移動嘴唇。',
    fog: { c: [.016, .024, .038], d: .055 }, amb: { u: [.072, .100, .140], d: [.062, .080, .110] }, lamp: [2.2, 1.8, 1.35], back: [1.05, 1.08, 1.18], wet: 1.9, tintS: [.9, .98, 1.12], tintH: [.98, 1.0, 1.05],
    glass: ['#2a62b8', '#5ab4e8', '#a8dcf4', '#f4fcff', '#233a86'], win: 'medal', flame: [.5, .8, 1.0], accent: '#8fd8ff', light: [.6, 1.0, 1.55],
    layers: L({ pat: 'ashlar', a: '#7c8ca0', b: '#9fb0c0', joint: '#1a2433', grime: '#cfe6f4', gr: .55, bev: .03, rough: .4, seed: 33 }, { pat: 'flag', a: '#7288a0', b: '#9ab4c8', joint: '#1c2b40', grime: '#d8f0fa', gr: .7, bev: .025, rough: .15, seed: 35 }, { pat: 'ashlar', a: '#66778e', b: '#8496aa', grime: '#c0dcf0', gr: .6, bev: .03, seed: 37 }, { pat: 'trim', a: '#a4b6c8', b: '#c0d0dc', grime: '#e4f6ff', gr: .6, rough: .3, seed: 39 }, { pat: 'rough', a: '#8cb0cc', b: '#b8d8ea', joint: '#2a4a70', grime: '#e4f8ff', gr: .6, bev: .08, rough: .1, seed: 34 }, { pat: 'tile', a: '#5f7690', b: '#a8c0d2', grime: '#d8f0fa', gr: .6, rough: .12, bev: .015, seed: 36 })
  });
  G.def('biome', 'cathedral', {
    name: '無光聖堂', en: 'The Inverted Cathedral', tier: 3, boss: 'vitrail', step: 'step_marble',
    line: '這是曙光大教堂的倒影。連禱告都是反過來的。',
    hint: '倒懸的聖堂。碎光之龍在每回合公布一條律法。',
    desc: '聖窗的倒影自成一座教堂。這裡的光往下照，祈禱往上墜落。',
    ending: { name: '結局一・聖窗重光', t: ['維特拉爾的翅膀一片一片落下，在空中就變回了光。', '牠碎裂前看著你們，沒有恨。牠說：「終於……可以不用再擋著了。」', '三百年來第一次，晨光穿過玫瑰花窗，落在曙光大教堂的地板上。十二片花瓣，十二種顏色。', '只有正中央，仍然是黑的。', '而在很深很深的地方，有人停下了鏟子，抬起頭。'] },
    fog: { c: [.017, .012, .028], d: .05 }, amb: { u: [.082, .066, .112], d: [.066, .050, .078] }, lamp: [2.4, 1.8, 1.2], back: [1.14, 1.08, 1.1], wet: 1.7, tintS: [.98, .93, 1.12], tintH: [1.05, 1.0, .93],
    glass: ['#5b2aa0', '#a83ac0', '#f0b840', '#fff2c0', '#2a2a86'], win: 'rays', flame: [1.0, .78, .42], accent: '#f4c95a', light: [1.25, .95, 1.2],
    layers: L({ pat: 'panel', a: '#8a8094', b: '#a89cae', joint: '#1c1626', grime: '#4a3a5c', gr: .35, bev: .03, rough: .4, seed: 43 }, { pat: 'tile', a: '#3f3654', b: '#b0a4b4', joint: '#c9a040', grime: '#3a2c50', gr: .3, bev: .012, rough: .12, seed: 45 }, { pat: 'panel', a: '#6a6080', b: '#857a98', grime: '#3a2c50', gr: .4, bev: .03, seed: 47 }, { pat: 'trim', a: '#c4b28a', b: '#dcc898', grime: '#6a4a3a', gr: .35, rough: .35, seed: 49 }, { pat: 'ashlar', a: '#7a7088', b: '#988ca2', grime: '#4a3a5c', gr: .4, bev: .025, seed: 44 }, { pat: 'panel', a: '#55487a', b: '#c8b070', grime: '#3a2c50', gr: .25, bev: .03, rough: .1, seed: 46 })
  });
  G.def('biome', 'garden', {
    name: '血薔薇園', en: 'The Sanguine Garden', tier: 3, boss: 'rosequeen', step: 'step_grass',
    line: '每一朵都曾經有名字。別回答它們。',
    hint: '吸飽血的玫瑰。藤蔓會纏住骰子，拖越久越危險。',
    desc: '破碎的紅玻璃在黑土裡生了根。每一朵玫瑰，都是一位沒能回家的英雄。',
    ending: { name: '結局二・花期已盡', t: ['薔薇女王低下頭，像一朵終於開完的花。', '「我只是想讓它們永遠都在，」她說，「永遠，好累啊。」', '整座花園在一次呼吸之間枯萎，土裡露出一條向下的階梯。階梯是新挖的，還留著鏟子的痕跡。', '階梯口放著一盞黑色的燈，燈下壓著一張字條：', '「路快挖好了。下次，帶多一點光來。──你們的兄弟」'] },
    fog: { c: [.024, .008, .015], d: .054 }, amb: { u: [.092, .046, .062], d: [.070, .040, .044] }, lamp: [2.4, 1.6, 1.1], back: [1.16, 1.02, 1.05], wet: 1.1, tintS: [1.04, .92, 1.0], tintH: [1.05, .98, .96],
    glass: ['#a01232', '#e0405a', '#3a7a4a', '#ffd0c8', '#4a0c2c'], win: 'briar', flame: [1.0, .3, .3], accent: '#ff6a80', light: [1.5, .45, .55],
    layers: L({ pat: 'brick', a: '#5c4a50', b: '#7a5c60', joint: '#160a0e', grime: '#24401f', gr: .95, bev: .02, seed: 53, crack: .5 }, { pat: 'rubble', a: '#4c3e40', b: '#665054', joint: '#12080a', grime: '#2a441f', gr: .95, bev: .05, seed: 55 }, { pat: 'rough', a: '#443a40', b: '#5a4a50', grime: '#2a441f', gr: .9, bev: .07, warp: .2, seed: 57 }, { pat: 'trim', a: '#8a7274', b: '#a48484', grime: '#34502a', gr: .8, seed: 59 }, { pat: 'panel', a: '#6a4a54', b: '#8a606a', grime: '#24401f', gr: .8, bev: .03, seed: 54 }, { pat: 'flag', a: '#5a3a42', b: '#7a505a', grime: '#7a1a2c', gr: .7, bev: .03, rough: .3, seed: 56 })
  });
})(globalThis.G);
