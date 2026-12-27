/* 首領。每位首領都有階段變化與一個「骰子層面」的考驗 */
(function (G) {
  'use strict';
  const boss = (id, d) => G.def('monster', id, Object.assign({ tags: [], weak: [], resist: [], immune: [], row: 0, cr: 5, boss: 1, nospawn: 1, marks: [.5] }, d)); /* marks：血條上標示的變身門檻，要與下面 phase() 的 k 一致；招式加 big:1 會在出手時出現招式特寫，每位首領留給一招就好 */
  /* 生命首次低於 k 時進入下一階段。跨過門檻的那一擊會停在門檻上，所以再強的爆發也看得到第二階段 */
  const phase = (k, n, fn) => function (C, e, o) { const line = o.max * (k + (C.run.asc >= 10 ? .15 : 0)); if (e.t !== o || o.phase >= n || o.hp > line) return; o.phase = n; o.hp = Math.max(1, Math.floor(line)); for (const s of ['stun', 'fear', 'weak', 'exposed', 'chill']) C.clear(o, s); C.ev('phase', { u: o.uid, n, hp: o.hp }); fn.call(this, C, o); };
  /* 召喚有次數上限，避免隊伍火力不足時陷入打不完的循環 */
  const few = n => (C, f) => C.live().length < 3 && (f.mem.sum || 0) < n;
  const called = f => { f.mem.sum = (f.mem.sum || 0) + 1; };

  boss('tombking', {
    name: '萬骨墓王', title: '奧斯維恩', tier: 1, hp: 240, ac: 15, fort: 15, ref: 11, will: 14, atk: 6, weak: ['holy', 'blunt'], resist: ['shadow', 'pierce'], immune: ['poison', 'bleed', 'fear', 'charm'], tags: ['undead'], voice: ['foe_growl', .7],
    desc: '他下令陪葬了一整座城。如今城裡的人都站起來了，而他終於不必再一個人統治。', trait: ['不朽王權', '生命低於一半後，只要還有僕從存活，受到的傷害 -30%。會多次喚起骸骨。'], tip: '第二階段先清掉骨兵；鎚子能讓骨兵不再重組。', say: { phase: ['「起來。你們的王還坐著，誰准你們躺下？」'], down: '「又一位臣民。退下，去領你的位子。」', win: '「退朝。」', death: '「……終於，有人准我退位了。」' },
    intro: '王座上的骨頭一根一根坐直。「……終於有人來朝見了。」',
    moves: {
      cleave: { name: '王者巨劍', w: 4, d: [2, 8, 4], type: 'slash', anim: 'heavy', fx: 'heavy' },
      harvest: { name: '收割', w: 2, cd: 2, tg: 'weak', d: [2, 7, 2], type: 'shadow', vs: 'fort', anim: 'stab', fx: 'drain', on: (C, f, h, d) => C.heal(f, d, f), text: '恢復等量生命' },
      decree: { name: '死者敕令', big: 1, w: 2.5, cd: 3, tg: 'all', d: [1, 8, 1], vs: 'will', half: 1, type: 'shadow', anim: 'cast', fx: 'dark', on: (C, f, h) => C.stack(h, 'fear', 1), text: '附加恐懼' },
      legion: { name: '喚起亡者', w: 5, cd: 4, tg: 'self', kind: 'summon', anim: 'cast', fx: 'summon', when: few(3), use(C, f) { called(f); const n = f.phase ? 2 : 1; for (let i = 0; i < n; i++) if (C.live().length < 4) C.summon('skeleton', { pow: .55 }); }, text: '召喚骸骨僕從' }
    },
    hooks: { hurt: phase(.5, 1, (C, o) => { C.stack(o, 'shielded', 1); while (C.live().length < 3) if (!C.summon('skeleton', { pow: .55 })) break; }) }
  });

  boss('sporemother', {
    name: '孢子聖母', title: '萬蕈之夢', tier: 1, hp: 215, ac: 12, fort: 16, ref: 8, will: 14, atk: 6, weak: ['fire', 'slash'], resist: ['blunt', 'poison'], immune: ['poison', 'bleed', 'charm'], tags: ['plant'], voice: ['foe_chant', .8],
    desc: '她不覺得自己在吃人。她覺得自己在把大家接回同一個夢裡。', trait: ['共生', '吸收英雄身上所有的中毒來治療自己。第二階段會用菌絲黏住骰子。'], tip: '淨化中毒，或搶在她「共生」之前壓低血量。', say: { phase: ['「別哭，孩子。把根伸出來，媽媽抱著你。」'], down: '「睡著了？真乖。夢裡沒有碎片會割手。」', win: '「都回家了。真好。」', death: '「天亮了嗎……原來外面，是這個顏色。」' },
    intro: '整座洞窟吸了一口氣。傘蓋底下睜開一雙溫柔得過分的眼睛。',
    moves: {
      root: { name: '巨根鞭笞', w: 4, d: [2, 7, 1], type: 'blunt', fx: 'whip' },
      bloom: { name: '萬孢綻放', big: 1, w: 3, cd: 2, tg: 'all', d: [1, 5], vs: 'fort', half: 1, type: 'poison', anim: 'cast', fx: 'poison', on: (C, f, h) => C.stack(h, 'poison', 3), text: '附加中毒' },
      feast: { name: '共生', w: 3, cd: 3, tg: 'self', kind: 'heal', anim: 'cast', fx: 'heal', when: C => C.up().some(h => h.st.poison), use(C, f) { let n = 0; for (const h of C.up()) { n += h.st.poison || 0; C.clear(h, 'poison'); } C.heal(f, Math.min(28, n * 2), f); C.block(f, 6); }, text: '吸收全隊的中毒，每層恢復 2 點生命（最多 28），並獲得護盾' },
      seed: { name: '播種', w: 4, cd: 5, tg: 'self', kind: 'summon', anim: 'cast', fx: 'summon', when: few(3), use(C, f) { called(f); C.summon(C.rng.pick(['myconid', 'moth']), { pow: .6 }); }, text: '召喚菌靈或食燈蛾' },
      crush: { name: '傘蓋壓頂', w: 2, cd: 3, d: [2, 8, 2], vs: 'ref', half: 1, type: 'blunt', anim: 'heavy', fx: 'quake', tg: 'two' }
    },
    hooks: { hurt: phase(.5, 1, (C, o) => { C.summon('myconid', { pow: .6 }); o.mem.silk = 1; }), roundStart(C, e, o) { if (o.mem.silk) C.hexDice(1, 'web'); } }
  });

  boss('glasssmith', {
    name: '熔窯匠主', title: '最後的吹玻璃人', tier: 2, hp: 320, ac: 15, fort: 17, ref: 11, will: 14, atk: 8, weak: ['cold'], resist: ['fire', 'blunt'], immune: ['burn', 'fear', 'charm'], tags: ['construct'], voice: ['foe_clank', .55],
    desc: '聖窗是他吹出來的。聽見它碎掉的那一天，他把自己也丟進了爐子，想從頭再來。', trait: ['澆鑄', '把你最高的骰子變成熔融：點數 +4，但會燙傷使用者。第二階段全場高溫。'], tip: '寒冰傷害是關鍵；熔融骰交給生命多的人。', say: { phase: ['「溫度不夠。再燒。連我一起燒。」'], down: '「裂了。沒關係，裂了就再熔一次。」', win: '「不是這一片。也不是這一片。」', death: '「啊……就是這個顏色。我找到了。」' },
    intro: '巨人把手伸進熔爐，像伸進一盆溫水。「別動。我只差最後一片。」',
    moves: {
      hammer: { name: '鍛鎚', w: 4, d: [2, 10, 3], type: 'blunt', anim: 'heavy', fx: 'heavy', on: (C, f, h) => C.stack(h, 'burn', 3), text: '附加燃燒' },
      pour: { name: '澆鑄', w: 3, cd: 3, tg: 'all', kind: 'curse', d: [1, 6, 2], vs: 'ref', half: 1, type: 'fire', anim: 'cast', fx: 'fire', use(C, f) { f.mem.pour = 2; }, text: '下回合你最高的 2 顆骰子變成熔融' },
      forge: { name: '鍛甲', w: 2, cd: 3, tg: 'self', kind: 'guard', anim: 'buff', fx: 'guard', use(C, f) { C.block(f, 24); C.stack(f, 'might', 2); }, text: '護盾與傷害提升' },
      furnace: { name: '爐門大開', big: 1, w: 3, cd: 2, tg: 'all', d: [2, 6, 2], vs: 'ref', half: 1, type: 'fire', anim: 'cast', fx: 'breath', on: (C, f, h) => C.stack(h, 'burn', 3), text: '附加燃燒' },
      spark: { name: '飛濺', w: 3, cd: 5, tg: 'self', kind: 'summon', anim: 'cast', fx: 'summon', when: (C, f) => f.phase > 0 && few(2)(C, f), use(C, f) { called(f); C.summon('imp', { pow: .6 }); C.summon('imp', { pow: .6 }); }, text: '召喚爐火小鬼' }
    },
    hooks: { hurt: phase(.5, 1, (C, o) => { C.stack(o, 'might', 2); o.mem.heat = 1; }), roundStart(C, e, o) { if (o.mem.pour) { C.hexDice(o.mem.pour, 'molten', (a, b) => b.face - a.face); o.mem.pour = 0; } }, roundEnd(C, e, o) { if (o.mem.heat) for (const h of C.up()) C.damage(null, h, 3, 'fire', { dot: 1 }); } }
  });

  boss('abbot', {
    name: '凜冬院長', title: '賽拉芬', tier: 2, hp: 325, ac: 14, fort: 14, ref: 13, will: 18, atk: 8, weak: ['fire'], resist: ['cold', 'holy'], immune: ['chill', 'charm', 'silence'], tags: ['undead'], voice: ['foe_chant', .75],
    desc: '他為全院祈禱了一場不會有人死去的冬天。祈禱應驗了，只是沒有人記得要說「活著」。', trait: ['凍結時刻', '凍住你全部的骰子，並讓下回合少一顆。生命低於一半時以冰霜護體，並召來修士。'], tip: '火焰傷害；凍結時照原點數分配，別硬改。', say: { phase: ['「彌撒進行到一半，不可以離席。」'], down: '「安靜了。這樣很好。」', win: '「願冬天，與你們同在。」', death: '「春天來了嗎……我替他們，等了好久。」' },
    intro: '燭火結了冰。老人合上經書，書頁碎成雪。「安靜。彌撒還沒結束。」',
    moves: {
      verdict: { name: '寒冰審判', w: 4, d: [2, 10, 4], type: 'cold', vs: 'will', ranged: 1, anim: 'heavy', fx: 'frost', on: (C, f, h) => C.stack(h, 'chill', 2), text: '附加冰寒' },
      blizzard: { name: '暴風雪', big: 1, w: 3, cd: 2, tg: 'all', d: [2, 6, 1], vs: 'fort', half: 1, type: 'cold', anim: 'cast', fx: 'nova', on: (C, f, h) => C.stack(h, 'chill', 1), text: '附加冰寒' },
      vow: { name: '沉默之誓', w: 2.4, cd: 3, tg: 'two', ranged: 1, d: [1, 8, 2], vs: 'will', type: 'mind', anim: 'attack', fx: 'curse', on: (C, f, h) => C.stack(h, 'silence', 1), text: '命中時沉默' },
      hour: { name: '凍結時刻', w: 2.6, cd: 3, tg: 'self', kind: 'curse', anim: 'cast', fx: 'frost', use(C, f) { f.mem.hour = 1; C.block(f, 15); }, text: '獲得護盾；下回合少 1 顆骰子，且全部凍結' },
      choir: { name: '晚禱', w: 4, cd: 5, tg: 'self', kind: 'summon', anim: 'cast', fx: 'summon', when: (C, f) => few(3)(C, f) && (f.phase > 0 || C.round > 2), use(C, f) { called(f); C.summon(C.rng.pick(['frostspirit', 'frostmonk']), { pow: .6 }); }, text: '召喚霜靈或修士' }
    },
    hooks: { hurt: phase(.5, 1, (C, o) => { C.block(o, 30); C.summon('frostmonk', { pow: .6 }); }), q_draw(C, e, o) { if (o.mem.hour) e.v -= 1; }, roundStart(C, e, o) { if (o.mem.hour) { o.mem.hour = 0; C.hexDice(9, 'frozen'); } } }
  });

  boss('rosequeen', {
    name: '血薔薇女王', title: '羅莎蒙德', tier: 3, hp: 430, ac: 15, fort: 15, ref: 15, will: 17, atk: 11, weak: ['fire', 'cold'], resist: ['slash', 'mind'], immune: ['bleed', 'charm', 'poison'], tags: ['fey', 'plant'], voice: ['foe_hiss', .8],
    desc: '她在聖窗碎裂的那夜誕生，喝到的第一口雨是紅的。她以為世界本來就是這個顏色。', trait: ['血之花園', '吸收流血來治療自己。第二階段荊棘會纏住你的骰子。'], tip: '流血時少用骰子；火與冰能讓花園枯萎。', say: { phase: ['「弄髒我的裙子了。那就，再染紅一點。」'], down: '「別怕。你會開得很漂亮。」', win: '「今年的花，開得特別好。」', death: '「原來白色……是這個樣子。」' },
    intro: '整座花園朝你們轉過頭。王座上的女人微笑，花瓣從她的裙擺滴下來。',
    moves: {
      lash: { name: '王鞭', w: 4, tg: 'two', d: [2, 7, 3], type: 'slash', anim: 'heavy', fx: 'whip', on: (C, f, h) => C.stack(h, 'bleed', 4), text: '附加流血' },
      kiss: { name: '薔薇之吻', w: 3, cd: 2, d: [2, 10, 4], vs: 'will', ranged: 1, type: 'shadow', anim: 'cast', fx: 'drain', on(C, f, h, d) { C.heal(f, d, f); C.stack(h, 'jinx', 2); }, text: '恢復等量生命，附加厄咒' },
      court: { name: '召見廷臣', w: 3.4, cd: 5, tg: 'self', kind: 'summon', anim: 'cast', fx: 'summon', when: few(3), use(C, f) { called(f); C.summon(C.rng.pick(['thorndancer', 'maneater']), { pow: .5 }); }, text: '召喚荊棘舞者或食人妖花' },
      garden: { name: '血薔薇盛開', big: 1, w: 3, cd: 3, tg: 'all', d: [2, 7, 2], vs: 'fort', half: 1, type: 'pierce', anim: 'cast', fx: 'petal', use(C, f) { let n = 0; for (const h of C.up()) n += h.st.bleed || 0; if (n) C.heal(f, n * 2, f); }, text: '並依全隊流血恢復生命' },
      bow: { name: '屈膝禮', w: 2, cd: 4, tg: 'self', kind: 'buff', anim: 'buff', fx: 'petal', use(C, f) { C.block(f, 26); C.stack(f, 'thorns', 4); }, text: '護盾與荊棘' }
    },
    hooks: { hurt: phase(.5, 1, (C, o) => { C.stack(o, 'thorns', 5); C.stack(o, 'might', 3); o.mem.brier = 1; }), roundStart(C, e, o) { if (o.mem.brier) C.hexDice(2, 'web'); } }
  });

  /* 維特拉爾的「色之律法」：每回合一條，觸犯就受罰；整回合守住，龍就會露出破綻 */
  G.LAWS = {
    red: { name: '赤之律', c: '#ff5a4a', type: 'fire', text: '使用 8 點以下的骰子，會受到火焰灼燒', bad: f => f <= 8 },
    azure: { name: '蒼之律', c: '#6ab8ff', type: 'cold', text: '使用 14 點以上的骰子，會受到寒冰反噬', bad: f => f >= 14 },
    gold: { name: '金之律', c: '#ffd35a', type: 'holy', text: '使用奇數骰，會受到聖光審判', bad: f => !!(f & 1) },
    violet: { name: '紫之律', c: '#b46bff', type: 'shadow', text: '使用偶數骰，會受到暗影侵蝕', bad: f => !(f & 1) }
  };
  boss('vitrail', {
    name: '碎光之龍', title: '維特拉爾', tier: 3, hp: 500, ac: 16, fort: 17, ref: 14, will: 17, atk: 11, weak: ['blunt'], resist: ['arcane'], immune: ['poison', 'bleed', 'charm', 'fear'], tags: ['dragon', 'construct'], voice: ['foe_growl', .6],
    desc: '聖窗碎成一萬片，其中最憤怒的那些湊在一起，拼成了一條龍。牠不是要毀滅什麼，牠只是想知道自己原本是哪一幅畫。', trait: ['色之律法', '每回合公布一條關於骰子的律法，觸犯者受罰；整回合用掉 3 顆以上的骰子又沒有觸犯，龍鱗就會鬆動、露出破綻。生命低於三分之一後，每回合結束都會灼傷全隊。'], tip: '先看律法再分配骰子。守住律法的回報非常大。', say: { phase: ['「紅的不是我。藍的也不是。那麼，我是誰？」', '「別再把我拼回去了！」'], down: '「你也碎了。現在，你明白了嗎？」', win: '「我拼不起來。你們，也拼不起來。」', death: '「我想起來了。我是……清晨。」' },
    marks: [.66, .33], intro: '破碎的光從四面八方飛來，拼成翅膀、拼成利爪，最後拼出一隻看著你的眼睛。',
    moves: {
      claw: { name: '稜角之爪', w: 4, d: [3, 7, 5], type: 'slash', anim: 'heavy', fx: 'claw' },
      breath: { name: '碎光吐息', big: 1, w: 3, cd: 2, tg: 'all', d: [3, 6, 3], vs: 'ref', half: 1, type: 'arcane', anim: 'cast', fx: 'prism' },
      tail: { name: '玻璃尾刃', w: 3, cd: 1, tg: 'two', d: [2, 8, 4], type: 'pierce', fx: 'sweep', on: (C, f, h) => C.stack(h, 'bleed', 3), text: '附加流血' },
      refract: { name: '折射', w: 2.4, cd: 4, tg: 'self', kind: 'guard', anim: 'buff', fx: 'mirror', use(C, f) { C.stack(f, 'reflect', 1); C.block(f, 28); f.mem.refract = 1; }, text: '獲得護盾並反彈一半法術傷害；下回合你的骰子全部翻面' },
      molt: { name: '剝落', w: 3, cd: 6, tg: 'self', kind: 'summon', anim: 'cast', fx: 'glass', when: (C, f) => f.phase > 0 && few(2)(C, f), use(C, f) { called(f); C.summon('mirror', { pow: .62 }); }, text: '剝落的鱗片化為鏡中客' }
    },
    hooks: {
      hurt(C, e, o) { phase(.66, 1, (C, o) => { C.summon('mirror', { pow: .62 }); }).call(this, C, e, o); if (o.phase >= 1) phase(.33, 2, (C, o) => { C.stack(o, 'might', 4); o.mem.storm = 1; }).call(this, C, e, o); },
      roundStart(C, e, o) { if (o.mem.refract) { o.mem.refract = 0; for (const d of C.dice) if (C.usable(d) && !G.get('die', d.type).solid) C.setFace(d, 21 - d.face); C.ev('text', { u: o.uid, s: '折射！', c: '#c8d8f0' }); } const ks = Object.keys(G.LAWS).filter(k => k !== C.flags.law); C.flags.law = C.rng.pick(ks); C.flags.broke = 0; C.ev('law', { id: C.flags.law }); },
      dieUsed(C, e, o) { const L = G.LAWS[C.flags.law]; if (!L || e.u.down) return; if (L.bad(e.die.face)) { C.flags.broke++; C.damage(o, e.u, 6, L.type, { dot: 1, law: 1 }); } },
      turnEnd(C, e, o) { if (C.flags.law && !C.flags.broke && C.flags.used >= 3) o.mem.awe = 1; },
      roundEnd(C, e, o) { if (o.mem.storm) for (const h of C.up()) C.damage(o, h, 4, 'arcane', { dot: 1 }); if (o.mem.awe) { o.mem.awe = 0; o.mem.open = 1; } },
      foePlan(C, e, o) { if (e.u === o && o.mem.open) { o.mem.open = 0; C.stack(o, 'exposed', 1); C.foeDie(o, -4); C.ev('text', { u: o.uid, s: '龍鱗鬆動！', c: '#ffe9a0' }); } }
    }
  });
})(globalThis.G);
