/* 生態域＝一種樓層。新增一種樓層只要再加一段 G.def('biome', …)，路線、地圖、首領、結局都會自動接上：
   tier 第幾層會出現；boss 首領的怪物 id；teach 先教首領招式的小怪 id（守聖印的菁英或守衛一定有一組是牠，可不寫）；step 腳步聲；line 進場旁白；hint 路線畫面的提示；ending 在這裡通關時的結局（最後一層才需要）
   pane 花窗多亮、mid 戰場正中間那扇大窗多亮（不寫就是 1）、cast 窗光照進房間多少、prop 擺設發的光、setK 擺設本身多亮（都是 1＝原本）；窗要比角色暗，畫面才看得出重點。lines 戰場地上的線
   fog/amb/lamp… 光線；glass/win 彩繪玻璃的配色與圖樣；layers 六種表面材質（牆、地、頂、飾邊、房間牆、房間地） */
(function (G) {
  'use strict';
  const L = (wall, floor, vault, trim, alt, falt) => [wall, floor, vault, trim, alt, falt];
  G.def('biome', 'crypt', {
    name: '沉眠地窖', en: 'The Mossbound Crypt', tier: 1, boss: 'tombking', step: 'step_stone',
    line: '很多人睡在這裡，睡得並不安穩。',
    hint: '骸骨與幽魂。護甲厚，但怕鈍擊與聖光。',
    desc: '聖窗正下方的古墓。骨骸在綠光中低語。',
    fog: { c: [.010, .017, .015], d: .085 }, pane: .55, cast: .5, prop: .55, setK: .75, amb: { u: [.022, .034, .032], d: [.014, .020, .018] }, lamp: [2.3, 1.45, .75], back: [1.12, 1.1, 1.02], wet: .9, tintS: [.9, 1.0, 1.02], tintH: [1.03, 1.0, .93],
    glass: ['#1f7a5a', '#4fb06a', '#c9a83a', '#f2e29a', '#17465a'], win: 'diaper', flame: [1.0, .62, .22], accent: '#6fd08a', light: [.55, 1.15, .62],
    layers: L({ pat: 'ashlar', a: '#6c7468', b: '#8a8d7c', joint: '#12150f', grime: '#2f4a24', gr: .75, bev: .03, crack: .6, seed: 3 }, { pat: 'flag', a: '#5f665e', b: '#7c7d70', joint: '#0e110c', grime: '#2b4a26', gr: .8, bev: .03, rough: .5, seed: 5 }, { pat: 'brick', a: '#5a6058', b: '#6f7266', grime: '#26381f', gr: .7, bev: .02, seed: 7 }, { pat: 'trim', a: '#8d9184', b: '#a3a493', grime: '#3a5230', gr: .5, bev: .02, seed: 9 }, { pat: 'panel', a: '#747b6e', b: '#8f907f', grime: '#2f4a24', gr: .7, bev: .03, seed: 4 }, { pat: 'tile', a: '#4e5a50', b: '#8a8b78', grime: '#2b4a26', gr: .6, rough: .4, bev: .015, seed: 6 })
  });
  G.def('biome', 'fungal', {
    name: '螢光溶洞', en: 'The Lumen Grotto', tier: 1, boss: 'sporemother', step: 'step_dirt',
    line: '花會滴蜜，果子垂到手邊，連床都鋪好了。',
    hint: '會發光的菇林。小心中毒，多用火焰。',
    desc: '巨菇吐著螢光，哥布林把它們當路燈。', rough: .34,
    fog: { c: [.034, .015, .026], d: .06 }, pane: .4, mid: .68, cast: 1.35, prop: 1.2, amb: { u: [.125, .070, .078], d: [.170, .092, .050] }, lamp: [2.4, 1.7, 1.1], back: [1.08, 1.06, 1.14], wet: 1.3, tintS: [1.06, .94, 1.04], tintH: [1.0, 1.0, 1.0],
    glass: ['#b84a86', '#f09a48', '#ffd07a', '#fff0cc', '#5a2a78'], win: 'spore', flame: [1.0, .66, .38], accent: '#59d8d8', light: [1.5, .8, .62],
    layers: L({ pat: 'rough', a: '#5a5f7a', b: '#7a7391', joint: '#141226', grime: '#1f5a5c', gr: .8, bev: .07, warp: .16, seed: 13, bump: 1.4 }, { pat: 'rubble', a: '#4e5168', b: '#6a647c', joint: '#0f0e1c', grime: '#1d5a58', gr: .9, bev: .05, rough: .3, warp: .1, seed: 15 }, { pat: 'rough', a: '#474a63', b: '#5f5975', joint: '#100f1e', grime: '#3a2a66', gr: .6, bev: .08, warp: .2, seed: 17, bump: 1.4 }, { pat: 'rough', a: '#787a98', b: '#8f86a8', grime: '#27706c', gr: .7, bev: .09, warp: .2, seed: 19 }, { pat: 'rough', a: '#50617c', b: '#6f7f96', grime: '#2b8a80', gr: 1, bev: .07, warp: .16, seed: 14, bump: 1.4 }, { pat: 'rubble', a: '#42536a', b: '#5d6f80', grime: '#23807a', gr: 1, bev: .05, rough: .2, warp: .1, seed: 16 })
  });
  G.def('biome', 'foundry', {
    name: '熔晶窯爐', en: 'The Ember Foundry', tier: 2, boss: 'glasssmith', teach: 'golem', step: 'step_metal',
    line: '很久沒人添柴了，爐火還在等誰回家。',
    hint: '爐火與玻璃傀儡。出手很重，但怕寒冰。',
    desc: '聖窗的玻璃在此誕生。爐火從未熄滅。',
    fog: { c: [.026, .010, .007], d: .058 }, pane: .5, mid: .72, cast: .75, amb: { u: [.085, .045, .034], d: [.115, .044, .020] }, lamp: [2.5, 1.55, .85], back: [1.16, 1.05, .96], wet: .7, tintS: [1.05, .93, .96], tintH: [1.06, .99, .9],
    glass: ['#b8321c', '#e8741e', '#f2b632', '#ffe9a0', '#5a1420'], win: 'rays', flame: [1.0, .48, .12], accent: '#ff8a3a', light: [1.5, .62, .2],
    layers: L({ pat: 'brick', a: '#6a4a42', b: '#86584a', joint: '#170b09', grime: '#1c1210', gr: .7, bev: .02, seed: 23, crack: .5 }, { pat: 'tile', a: '#4a3c3c', b: '#665250', joint: '#2a0d06', grime: '#1a100e', gr: .6, bev: .02, rough: .45, seed: 25 }, { pat: 'brick', a: '#54403c', b: '#684a42', grime: '#170f0d', gr: .8, bev: .02, seed: 27 }, { pat: 'trim', a: '#7f6a62', b: '#9a7a68', grime: '#241512', gr: .5, seed: 29 }, { pat: 'panel', a: '#5f5550', b: '#7d6a5c', grime: '#1c1210', gr: .5, bev: .03, rough: .4, seed: 24 }, { pat: 'panel', a: '#54484a', b: '#7a5a4a', grime: '#2a120a', gr: .5, bev: .03, rough: .35, seed: 26 })
  });
  G.def('biome', 'frost', {
    name: '霜寂修道院', en: 'The Frozen Cloister', tier: 2, boss: 'abbot', step: 'step_ice',
    line: '這裡的鐘聲結了冰，掉在地上會碎。',
    hint: '寂靜的修道院。骰子會被凍住，要算準一點。',
    desc: '修士們在祈禱中凍結，嘴唇仍在移動。',
    fog: { c: [.016, .024, .038], d: .055 }, pane: .42, cast: .65, amb: { u: [.072, .100, .140], d: [.062, .080, .110] }, lamp: [2.2, 1.8, 1.35], back: [1.05, 1.08, 1.18], wet: 1.9, tintS: [.9, .98, 1.12], tintH: [.98, 1.0, 1.05],
    glass: ['#2a62b8', '#5ab4e8', '#a8dcf4', '#f4fcff', '#233a86'], win: 'medal', flame: [.5, .8, 1.0], accent: '#8fd8ff', light: [.6, 1.0, 1.55],
    layers: L({ pat: 'ashlar', a: '#7c8ca0', b: '#9fb0c0', joint: '#1a2433', grime: '#cfe6f4', gr: .55, bev: .03, rough: .4, seed: 33 }, { pat: 'flag', a: '#7288a0', b: '#9ab4c8', joint: '#1c2b40', grime: '#d8f0fa', gr: .7, bev: .025, rough: .15, seed: 35 }, { pat: 'ashlar', a: '#66778e', b: '#8496aa', grime: '#c0dcf0', gr: .6, bev: .03, seed: 37 }, { pat: 'trim', a: '#a4b6c8', b: '#c0d0dc', grime: '#e4f6ff', gr: .6, rough: .3, seed: 39 }, { pat: 'rough', a: '#8cb0cc', b: '#b8d8ea', joint: '#2a4a70', grime: '#e4f8ff', gr: .6, bev: .08, rough: .1, seed: 34 }, { pat: 'tile', a: '#5f7690', b: '#a8c0d2', grime: '#d8f0fa', gr: .6, rough: .12, bev: .015, seed: 36 })
  });
  G.def('biome', 'cathedral', {
    name: '無光聖堂', en: 'The Inverted Cathedral', tier: 3, boss: 'vitrail', teach: 'seraph', step: 'step_marble',
    line: '曙光大教堂的倒影，連禱告都是反的。',
    hint: '倒懸的聖堂。碎光之龍每回合公布一條律法。',
    desc: '光往下照，祈禱往上墜落。',
    ending: { name: '結局一・聖窗重光', t: ['碎光之龍的翅膀一片一片落下來，在空中變回了光。', '牠看著你們，眼神很平靜。「終於……可以休息了。」', '晨光穿過彩窗照了進來，每個人的燈籠也跟著亮了，每一盞的顏色都不一樣。', '大家都沒有說話，只是站在那裡看了很久。'] },
    fog: { c: [.017, .012, .028], d: .075 }, pane: .035, mid: .42, cast: .05, prop: .25, setK: .4, lines: '#e8b03c', amb: { u: [.020, .017, .032], d: [.040, .030, .030] }, lamp: [2.2, 1.6, 1.0], back: [1.14, 1.08, 1.1], wet: 1.7, tintS: [.98, .93, 1.12], tintH: [1.05, 1.0, .93],
    glass: ['#5b2aa0', '#a83ac0', '#f0b840', '#fff2c0', '#2a2a86'], win: 'rays', flame: [1.0, .78, .42], accent: '#f4c95a', light: [1.25, .95, 1.2],
    layers: L({ pat: 'panel', a: '#8a8094', b: '#a89cae', joint: '#1c1626', grime: '#4a3a5c', gr: .35, bev: .03, rough: .4, seed: 43 }, { pat: 'tile', a: '#3f3654', b: '#b0a4b4', joint: '#c9a040', grime: '#3a2c50', gr: .3, bev: .012, rough: .12, seed: 45 }, { pat: 'panel', a: '#6a6080', b: '#857a98', grime: '#3a2c50', gr: .4, bev: .03, seed: 47 }, { pat: 'trim', a: '#c4b28a', b: '#dcc898', grime: '#6a4a3a', gr: .35, rough: .35, seed: 49 }, { pat: 'ashlar', a: '#7a7088', b: '#988ca2', grime: '#4a3a5c', gr: .4, bev: .025, seed: 44 }, { pat: 'panel', a: '#55487a', b: '#c8b070', grime: '#3a2c50', gr: .25, bev: .03, rough: .1, seed: 46 })
  });
  G.def('biome', 'garden', {
    name: '血薔薇園', en: 'The Sanguine Garden', tier: 3, boss: 'rosequeen', step: 'step_grass',
    line: '每一朵都曾經有名字。別回答它們。',
    hint: '吸飽血的玫瑰。藤蔓會纏住骰子，別拖太久。',
    desc: '每一朵玫瑰，都是一位沒能回家的英雄。',
    ending: { name: '結局二・花期已盡', t: ['薔薇女王低下頭，像一朵終於開完的花。', '「我只想讓它們永遠都在。永遠，好累啊。」', '紅色從花瓣上慢慢褪去，整座花園只剩下白色的花。', '花叢後面就是出口。你們走出去的時候，外面天已經亮了。'] },
    fog: { c: [.024, .008, .015], d: .054 }, pane: .42, cast: .65, amb: { u: [.092, .046, .062], d: [.070, .040, .044] }, lamp: [2.4, 1.6, 1.1], back: [1.16, 1.02, 1.05], wet: 1.1, tintS: [1.04, .92, 1.0], tintH: [1.05, .98, .96],
    glass: ['#a01232', '#e0405a', '#3a7a4a', '#ffd0c8', '#4a0c2c'], win: 'briar', flame: [1.0, .3, .3], accent: '#ff6a80', light: [1.5, .45, .55],
    layers: L({ pat: 'brick', a: '#5c4a50', b: '#7a5c60', joint: '#160a0e', grime: '#24401f', gr: .95, bev: .02, seed: 53, crack: .5 }, { pat: 'rubble', a: '#4c3e40', b: '#665054', joint: '#12080a', grime: '#2a441f', gr: .95, bev: .05, seed: 55 }, { pat: 'rough', a: '#443a40', b: '#5a4a50', grime: '#2a441f', gr: .9, bev: .07, warp: .2, seed: 57 }, { pat: 'trim', a: '#8a7274', b: '#a48484', grime: '#34502a', gr: .8, seed: 59 }, { pat: 'panel', a: '#6a4a54', b: '#8a606a', grime: '#24401f', gr: .8, bev: .03, seed: 54 }, { pat: 'flag', a: '#5a3a42', b: '#7a505a', grime: '#7a1a2c', gr: .7, bev: .03, rough: .3, seed: 56 })
  });
})(globalThis.G);
