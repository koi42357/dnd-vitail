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
    name: '萬骨墓王', title: '奧斯維恩', tier: 1, hp: 240, ac: 15, fort: 15, ref: 11, will: 14, atk: 6, weak: ['holy', 'blunt'], resist: ['shadow', 'pierce'], immune: ['poison', 'bleed', 'fear', 'charm'], tags: ['undead'], voice: 'boss_bonelord',
    desc: '他下令一整座城陪葬。如今他們都站起來了。', trait: ['不朽王權', '生命低於一半後，有僕從存活時受到的傷害 -30%；每回合由一名僕從搶走你最高的骰子獻給他，他就用那個點數出手。打倒那名僕從，骰子立刻回到你手上。'], tip: '第二階段先打拿著骰子的骨兵；鎚子能阻止骨兵重組。', say: { phase: ['「起來。誰准你們躺下？」'], down: '「又一位臣民。退下。」', win: '「退朝。」', death: '「……終於，准我退位了。」' },
    intro: '王座上的骨頭坐直了。「終於有人來朝見了。」',
    moves: {
      cleave: { name: '王者巨劍', w: 4, d: [2, 8, 4], type: 'slash', anim: 'heavy', fx: 'heavy' },
      harvest: { name: '收割', w: 2, cd: 2, tg: 'weak', d: [2, 7, 2], type: 'shadow', vs: 'fort', anim: 'stab', fx: 'drain', on: (C, f, h, d) => C.heal(f, d, f), text: '恢復等量生命' },
      decree: { name: '死者敕令', big: 1, w: 2.5, cd: 3, tg: 'all', d: [1, 8, 1], vs: 'will', half: 1, type: 'shadow', anim: 'cast', fx: 'dark', on: (C, f, h) => C.stack(h, 'fear', 1), text: '附加恐懼' },
      legion: { name: '喚起亡者', w: 5, cd: 4, tg: 'self', kind: 'summon', anim: 'cast', fx: 'summon', when: few(3), use(C, f) { called(f); const n = f.phase ? 2 : 1; for (let i = 0; i < n; i++) if (C.live().length < 4) C.summon('skeleton', { pow: .55 }); }, text: '召喚骸骨僕從' }
    },
    hooks: { hurt: phase(.5, 1, (C, o) => { C.stack(o, 'shielded', 1); while (C.live().length < 3) if (!C.summon('skeleton', { pow: .55 })) break; }),
      /* 納貢：第二階段每回合開始，一名僕從搶走最高的骰子，國王改用那個點數（原本更高就不換）。至少留兩顆給玩家 */
      roundStart(C, e, o) {
        const it = o.intent, D = C.dice.filter(d => C.usable(d) && !G.get('die', d.type).solid).sort((a, b) => b.face - a.face), by = C.live().find(f => f !== o && !f.st.stun) || C.live().find(f => f !== o); o.mem.tax = null; if (!o.phase || !it || !by || !D.length || C.dice.filter(d => C.usable(d)).length < 3 || !C.steal(by, D[0])) return;
        o.mem.tax = by.uid; o.mem.own = it.face; if (D[0].face > it.face) { it.face = D[0].face; C.ev('foeDie', { u: o.uid, set: it.face }); }
      },
      death(C, e, o) { if (!o.mem.tax || e.t.uid !== o.mem.tax) return; o.mem.tax = null; if (o.intent && o.mem.own < o.intent.face) { o.intent.face = o.mem.own; C.ev('foeDie', { u: o.uid, set: o.intent.face }); C.ev('intents', {}); } },
      /* 沒奪回的骰子這回合就用掉了，下回合回到骰袋 */
      roundEnd(C, e, o) { for (const d of C.dice) if (o.mem.tax && d.stolenBy === o.mem.tax) { d.stolenBy = null; d.used = true; } o.mem.tax = null; }
    }
  });

  boss('sporemother', {
    name: '孢子聖母', title: '萬蕈之夢', tier: 1, hp: 215, ac: 12, fort: 16, ref: 8, will: 14, atk: 6, weak: ['fire', 'slash'], resist: ['blunt', 'poison'], immune: ['poison', 'bleed', 'charm'], tags: ['plant'], voice: 'boss_mother',
    desc: '她不覺得在吃人，只是把大家接回同一個夢。', trait: ['共生', '吸收英雄身上所有的中毒來治療自己。第二階段會用菌絲黏住骰子。'], tip: '淨化中毒，或在她「共生」前壓低血量。', say: { phase: ['「別哭，孩子。媽媽抱著你。」'], down: '「睡著了？真乖。」', win: '「都回家了。真好。」', death: '「天亮了嗎……原來是這個顏色。」' },
    intro: '傘蓋下睜開一雙溫柔得過分的眼睛。',
    moves: {
      root: { name: '巨根鞭笞', w: 4, d: [2, 7, 1], type: 'blunt', fx: 'whip' },
      bloom: { name: '萬孢綻放', big: 1, w: 3, cd: 2, tg: 'all', d: [1, 5], vs: 'fort', half: 1, type: 'poison', anim: 'cast', fx: 'poison', on: (C, f, h) => C.stack(h, 'poison', 3), text: '附加中毒' },
      feast: { name: '共生', w: 3, cd: 3, tg: 'self', kind: 'heal', anim: 'cast', fx: 'heal', when: C => C.up().some(h => h.st.poison), use(C, f) { let n = 0; for (const h of C.up()) { n += h.st.poison || 0; C.clear(h, 'poison'); } C.heal(f, Math.min(28, n * 2), f); C.block(f, 6); }, text: '吸收全隊中毒，每層恢復 2 點生命（最多 28），並獲得護盾' },
      seed: { name: '播種', w: 4, cd: 5, tg: 'self', kind: 'summon', anim: 'cast', fx: 'summon', when: few(3), use(C, f) { called(f); C.summon(C.rng.pick(['myconid', 'moth']), { pow: .6 }); }, text: '召喚菌靈或食燈蛾' },
      crush: { name: '傘蓋壓頂', w: 2, cd: 3, d: [2, 8, 2], vs: 'ref', half: 1, type: 'blunt', anim: 'heavy', fx: 'quake', tg: 'two' }
    },
    hooks: { hurt: phase(.5, 1, (C, o) => { C.summon('myconid', { pow: .6 }); o.mem.silk = 1; }), roundStart(C, e, o) { if (o.mem.silk) C.hexDice(1, 'web'); } }
  });

  boss('glasssmith', {
    name: '熔窯匠主', title: '最後的吹玻璃人', tier: 2, hp: 320, ac: 15, fort: 17, ref: 11, will: 14, atk: 8, weak: ['cold'], resist: ['fire', 'blunt'], immune: ['burn', 'fear', 'charm'], tags: ['construct'], voice: 'boss_smith',
    desc: '聖窗是他吹的。它碎掉那天，他也跳進了爐子。', trait: ['澆鑄', '把你最高的骰子變成熔融：點數 +4，但會燙傷使用者。第二階段每回合灼傷全隊。'], tip: '多用寒冰；熔融骰交給生命多的人。', say: { phase: ['「溫度不夠。連我一起燒。」'], down: '「裂了就再熔一次。」', win: '「也不是這一片。」', death: '「啊……就是這個顏色。」' },
    intro: '巨人把手伸進熔爐。「別動，只差最後一片。」',
    moves: {
      hammer: { name: '鍛鎚', w: 4, d: [2, 10, 3], type: 'blunt', anim: 'heavy', fx: 'smash', on: (C, f, h) => C.stack(h, 'burn', 3), text: '附加燃燒' },
      pour: { name: '澆鑄', w: 3, cd: 3, tg: 'all', kind: 'curse', d: [1, 6, 2], vs: 'ref', half: 1, type: 'fire', anim: 'cast', fx: 'fire', use(C, f) { f.mem.pour = 2; }, text: '下回合你最高的 2 顆骰子變成熔融' },
      forge: { name: '鍛甲', w: 2, cd: 3, tg: 'self', kind: 'guard', anim: 'buff', fx: 'guard', use(C, f) { C.block(f, 24); C.stack(f, 'might', 2); }, text: '護盾與傷害提升' },
      furnace: { name: '爐門大開', big: 1, w: 3, cd: 2, tg: 'all', d: [2, 6, 2], vs: 'ref', half: 1, type: 'fire', anim: 'cast', fx: 'breath', on: (C, f, h) => C.stack(h, 'burn', 3), text: '附加燃燒' },
      spark: { name: '飛濺', w: 3, cd: 5, tg: 'self', kind: 'summon', anim: 'cast', fx: 'summon', when: (C, f) => f.phase > 0 && few(2)(C, f), use(C, f) { called(f); C.summon('imp', { pow: .6 }); C.summon('imp', { pow: .6 }); }, text: '召喚爐火小鬼' }
    },
    hooks: { hurt: phase(.5, 1, (C, o) => { C.stack(o, 'might', 2); o.mem.heat = 1; }), roundStart(C, e, o) { if (o.mem.pour) { C.hexDice(o.mem.pour, 'molten', (a, b) => b.face - a.face); o.mem.pour = 0; } }, roundEnd(C, e, o) { if (o.mem.heat) for (const h of C.up()) C.damage(null, h, 3, 'fire', { dot: 1 }); } }
  });

  boss('abbot', {
    name: '凜冬院長', title: '賽拉芬', tier: 2, hp: 325, ac: 14, fort: 14, ref: 13, will: 18, atk: 8, weak: ['fire'], resist: ['cold', 'holy'], immune: ['chill', 'charm', 'silence'], tags: ['undead'], voice: 'boss_abbot',
    desc: '他祈求一個沒有人死去的冬天，卻忘了說「活著」。', trait: ['凍結時刻', '凍住你全部的骰子，並讓下回合少一顆。凍結的骰子誰用誰冰寒，留著不用就會在下回合解凍、點數增加。生命低於一半時獲得護盾，並召來修士。'], tip: '多用火焰；凍結時先用急需的，把好骰子留到解凍。', say: { phase: ['「彌撒還沒結束，不可以離席。」'], down: '「安靜了。很好。」', win: '「願冬天與你們同在。」', death: '「春天來了嗎……好久。」' },
    intro: '老人合上經書，書頁碎成雪。「安靜。」',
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
    name: '血薔薇女王', title: '羅莎蒙德', tier: 3, hp: 430, ac: 15, fort: 15, ref: 15, will: 17, atk: 11, weak: ['fire', 'cold'], resist: ['slash', 'mind'], immune: ['bleed', 'charm', 'poison'], tags: ['fey', 'plant'], voice: 'boss_queen',
    desc: '她喝到的第一口雨是紅的，以為世界本來就這樣。', trait: ['血之花園', '吸收流血來治療自己。第二階段荊棘會纏住你的骰子。'], tip: '流血時少用骰子；多用火與冰。', say: { phase: ['「裙子髒了。那就再染紅一點。」'], down: '「別怕。你會開得很漂亮。」', win: '「今年的花，開得真好。」', death: '「原來白色……是這個樣子。」' },
    intro: '花園全都轉過頭。王座上的女人微笑著。',
    moves: {
      lash: { name: '王鞭', w: 4, tg: 'two', d: [2, 7, 3], type: 'slash', anim: 'heavy', fx: 'whip', on: (C, f, h) => C.stack(h, 'bleed', 4), text: '附加流血' },
      kiss: { name: '薔薇之吻', w: 3, cd: 2, d: [2, 10, 4], vs: 'will', ranged: 1, type: 'shadow', anim: 'cast', fx: 'drain', show: { fx: 'kiss' }, on(C, f, h, d) { C.heal(f, d, f); C.stack(h, 'jinx', 2); }, text: '恢復等量生命，附加反噬' },
      court: { name: '召見廷臣', w: 3.4, cd: 5, tg: 'self', kind: 'summon', anim: 'cast', fx: 'summon', when: few(3), use(C, f) { called(f); C.summon(C.rng.pick(['thorndancer', 'maneater']), { pow: .5 }); }, text: '召喚荊棘舞者或食人妖花' },
      garden: { name: '血薔薇盛開', big: 1, w: 3, cd: 3, tg: 'all', d: [2, 7, 2], vs: 'fort', half: 1, type: 'pierce', anim: 'cast', fx: 'petal', use(C, f) { let n = 0; for (const h of C.up()) n += h.st.bleed || 0; if (n) C.heal(f, n * 2, f); }, text: '並依全隊流血恢復生命' },
      bow: { name: '屈膝禮', w: 2, cd: 4, tg: 'self', kind: 'buff', anim: 'buff', fx: 'petal', use(C, f) { C.block(f, 26); C.stack(f, 'thorns', 4); }, text: '護盾與荊棘' }
    },
    hooks: { hurt: phase(.5, 1, (C, o) => { C.stack(o, 'thorns', 5); C.stack(o, 'might', 3); o.mem.brier = 1; }), roundStart(C, e, o) { if (o.mem.brier) C.hexDice(2, 'web'); } }
  });

  /* 維特拉爾的「色之律法」：每回合一條。守律的骰子一顆亮一片龍鱗（C.flags.kept），亮滿 G.BAL.scales 片就當場露出破綻（C.flags.open），之後這回合怎麼用都行；
     還沒亮滿就觸犯會受罰，龍鱗歸零（C.flags.broke 記次數）。考驗的是出手順序。ban 是手機橫拿時的短版 */
  G.LAWS = {
    red: { name: '赤之律', c: '#ff5a4a', type: 'fire', ban: '8 點以下', text: '用 8 點以下的骰子，會受火焰傷害', bad: f => f <= 8 },
    azure: { name: '蒼之律', c: '#6ab8ff', type: 'cold', ban: '14 點以上', text: '用 14 點以上的骰子，會受寒冰傷害', bad: f => f >= 14 },
    gold: { name: '金之律', c: '#ffd35a', type: 'holy', ban: '奇數', text: '用奇數骰，會受神聖傷害', bad: f => !!(f & 1) },
    violet: { name: '紫之律', c: '#b46bff', type: 'shadow', ban: '偶數', text: '用偶數骰，會受暗影傷害', bad: f => !(f & 1) }
  };
  boss('vitrail', {
    name: '碎光之龍', title: '維特拉爾', tier: 3, hp: 500, ac: 16, fort: 17, ref: 14, will: 17, atk: 11, weak: ['blunt'], resist: ['arcane'], immune: ['poison', 'bleed', 'charm', 'fear'], tags: ['dragon', 'construct'], voice: 'boss_dragon',
    desc: '聖窗最憤怒的碎片，拼成了一條龍。牠只想知道自己原本是哪幅畫。', trait: ['色之律法', '每回合公布一條骰子律法，觸犯者受罰。每顆守律的骰子亮起一片龍鱗，亮滿三片，龍當場露出破綻直到下回合結束，這回合也不再受律法束縛。還沒亮滿就觸犯，龍鱗全部熄滅。生命低於三分之一後，每回合結束灼傷全隊。'], tip: '先用三顆守律的骰子打開龍鱗，再放手出招。', say: { phase: ['「紅的不是我，藍的也不是。我是誰？」', '「別再把我拼回去了！」'], down: '「你也碎了。明白了嗎？」', win: '「你們，也拼不起來。」', death: '「我想起來了。我是……清晨。」' },
    sway: (C, f) => (C.flags.open ? 0 : [0, 4, 9][C.flags.kept] || 0) + (f.st.exposed || 0) * 10,
    marks: [.66, .33], intro: '碎光拼成翅膀與利爪，最後拼出一隻眼睛。',
    moves: {
      claw: { name: '稜角之爪', w: 4, d: [3, 7, 5], type: 'slash', anim: 'heavy', fx: 'claw' },
      breath: { name: '碎光吐息', big: 1, w: 3, cd: 2, tg: 'all', d: [3, 6, 3], vs: 'ref', half: 1, type: 'arcane', anim: 'cast', fx: 'prism' },
      tail: { name: '玻璃尾刃', w: 3, cd: 1, tg: 'two', d: [2, 8, 4], type: 'pierce', fx: 'sweep', show: { fx: 'tail', anim: 'tail' }, on: (C, f, h) => C.stack(h, 'bleed', 3), text: '附加流血' },
      refract: { name: '折射', w: 2.4, cd: 4, tg: 'self', kind: 'guard', anim: 'buff', fx: 'mirror', use(C, f) { C.stack(f, 'reflect', 1); C.block(f, 28); f.mem.refract = 1; }, text: '獲得護盾並反彈一半法術傷害；下回合你的骰子全部翻面' },
      molt: { name: '剝落', w: 3, cd: 6, tg: 'self', kind: 'summon', anim: 'cast', fx: 'glass', when: (C, f) => f.phase > 0 && few(2)(C, f), use(C, f) { called(f); C.summon('mirror', { pow: .62 }); }, text: '剝落的鱗片化為鏡中客' }
    },
    hooks: {
      hurt(C, e, o) { phase(.66, 1, (C, o) => { C.summon('mirror', { pow: .62 }); }).call(this, C, e, o); if (o.phase >= 1) phase(.33, 2, (C, o) => { C.stack(o, 'might', 4); o.mem.storm = 1; }).call(this, C, e, o); },
      roundStart(C, e, o) { if (o.mem.refract) { o.mem.refract = 0; for (const d of C.dice) if (C.usable(d) && !G.get('die', d.type).solid) C.setFace(d, 21 - d.face); C.ev('text', { u: o.uid, s: '折射！', c: '#c8d8f0' }); } const ks = Object.keys(G.LAWS).filter(k => k !== C.flags.law); C.flags.law = C.rng.pick(ks); C.flags.broke = C.flags.kept = C.flags.open = 0; C.ev('law', { id: C.flags.law }); },
      dieUsed(C, e, o) {
        const L = G.LAWS[C.flags.law], f = C.flags; if (!L || f.open || o.dead) return;
        if (L.bad(e.die.face)) { f.broke++; if (f.kept) C.ev('text', { u: o.uid, s: '龍鱗熄滅', c: '#a8a0b8' }); f.kept = 0; C.ev('scale', { u: o.uid, n: 0 }); if (!e.u.down) C.damage(o, e.u, 6, L.type, { dot: 1, law: 1 }); return; }
        f.kept++; C.ev('scale', { u: o.uid, n: f.kept }); if (f.kept < G.BAL.scales) return void C.ev('text', { u: o.uid, s: `龍鱗 ${f.kept}／${G.BAL.scales}`, c: L.c });
        f.open = 1; C.ev('text', { u: o.uid, s: '龍鱗鬆動！', c: '#ffe9a0' }); C.stack(o, 'exposed', 2); C.foeDie(o, -4);
      },
      roundEnd(C, e, o) { if (o.mem.storm) for (const h of C.up()) C.damage(o, h, 4, 'arcane', { dot: 1 }); }
    }
  });
})(globalThis.G);
