/* 首領。每位首領都有階段變化與一個「骰子層面」的考驗 */
(function (G) {
  'use strict';
  const { sow, reap, farm } = G.M;
  const boss = (id, d) => G.def('monster', id, Object.assign({ tags: [], weak: [], resist: [], immune: [], row: 0, cr: 5, boss: 1, nospawn: 1, marks: [.5] }, d)); /* marks：血條上標示的變身門檻，要與下面 phase() 的 k 一致；招式加 big:1 會在出手時出現招式特寫，每位首領留給一招就好 */
  /* 生命首次低於 k 時進入下一階段。跨過門檻的那一擊會停在門檻上，所以再強的爆發也看得到第二階段 */
  const phase = (k, n, fn) => function (C, e, o) { const line = o.max * (k + (C.run.asc >= 10 ? G.BAL.asc.phase : 0)); if (e.t !== o || C.keep === o.uid || o.phase >= n || o.hp > line) return; o.phase = n; o.hp = Math.max(1, Math.floor(line)); for (const s of ['stun', 'fear', 'weak', 'exposed', 'chill']) C.clear(o, s); C.ev('phase', { u: o.uid, n, hp: o.hp }); fn.call(this, C, o); };
  /* 召喚有次數上限，避免隊伍火力不足時陷入打不完的循環 */
  const few = n => (C, f) => C.army().length < 3 && (f.mem.sum || 0) < n;
  const called = f => { f.mem.sum = (f.mem.sum || 0) + 1; };

  /* 骨手：墓王伸出來抓骰子的手。點得到、一碰就碎，不出手，也不算一名敵人（規則在 combat.js 的 grab、drop） */
  G.def('monster', 'bonehand', { name: '骨手', prop: 1, nospawn: 1, get art() { return G.art && G.art.has('bonehand') ? 'bonehand' : 'skeleton'; }, /* 圖畫好之前先借骨兵的 */ tier: 1, cr: 0, hp: 1, ac: 5, fort: 5, ref: 5, will: 5, atk: 0, row: 0, weak: [], resist: [], immune: [], tags: ['undead'], voice: 'foe_bone', desc: '從石板底下伸出來的手。紫袖子、鑲金的護腕，王座上那位也是這一身。', trait: ['抓住', '抓著你的一顆骰子不放。任何一下打中，它就會碎，骰子馬上回來。'], tip: '用點數低的骰子打它。', moves: {} });

  boss('tombking', {
    court: [{ id: 'skeleton', pow: .55 }, { id: 'skeleton', pow: .55 }], /* 開場就站在首領身邊的隨從；直接在場上，不佔首領的出手 */
    name: '萬骨墓王', title: '奧斯維恩', tier: 1, hp: 290, ac: 15, fort: 15, ref: 11, will: 14, atk: 6, weak: ['holy', 'blunt'], resist: ['shadow', 'pierce'], immune: ['poison', 'bleed', 'fear', 'charm'], tags: ['undead'], voice: 'boss_bonelord',
    desc: '他下令一整座城陪葬。如今他們都站起來了。', trait: ['不朽王權', '他身邊站著兩名鏽骨衛兵。從第二回合開始，地上會伸出骨手，抓住你點數最高的骰子。打碎骨手，骰子就會回來。他的生命剩一半時，倒下的骨兵會全部站起來。之後只要還有骨兵，他受到的傷害就 -30%。'], tip: '骨手一碰就碎，用點數低的骰子去打它。', say: { phase: ['「起來。誰准你們躺下？」'], vigil: '「都給我起來。我還沒說可以睡！」', tax: '「最好的，都該獻給王。」', open: '「抓緊。誰准你放手的？」', down: '「又一位臣民。退下。」', win: '「退朝。」', death: '「……終於，准我退位了。」' },
    intro: '王座上的骨頭坐直了。「終於有人來朝見了。」', introVigil: '王座上的骨頭坐直了，看看左邊，又看看右邊。「……站著也能睡？是誰准的？」', /* 守過夜：進場換成 introVigil，第二階段台詞用 say.vigil */
    moves: {
      cleave: { name: '王者巨劍', w: 4, d: [2, 8, 3], type: 'slash', anim: 'heavy', fx: 'heavy', adds: { poison: 2 }, text: '命中時中毒 2 層' },
      harvest: { name: '收割', w: 2, cd: 2, tg: 'weak', d: [2, 7, 1], type: 'shadow', vs: 'fort', anim: 'stab', fx: 'drain', on: (C, f, h, d) => C.heal(f, d, f), text: '恢復等量生命' },
      decree: { name: '死者敕令', big: 1, w: 2.5, cd: 3, tg: 'all', d: [1, 8], vs: 'will', half: 1, type: 'shadow', anim: 'cast', fx: 'dark', adds: { fear: 1, soulfire: 2 }, text: '命中時附加恐懼，並點燃靈魂之火 2 層' },
      legion: { name: '喚起亡者', w: 5, cd: 4, tg: 'self', kind: 'summon', anim: 'cast', fx: 'summon', when: few(3), use(C, f) { called(f); const n = f.phase ? 2 : 1; for (let i = 0; i < n; i++) if (C.army().length < 4) C.summon('skeleton', { pow: .55 }); }, text: '召喚骸骨僕從' }
    },
    hooks: {
      /* 起來：這一戰倒下的骨兵以一半生命站起來，再倒就不會重組；不到兩名就從地下再叫。守過夜的話，坐起來又躺回去，一個都不加入；還站著打瞌睡的（doze）看一眼，也跟著躺下 */
      hurt: phase(.5, 1, (C, o) => {
        C.stack(o, 'shielded', 1); const D = C.foes.filter(f => f.dead && f.def.reform && !f.mem.up), laid = G.Run.vigil(C.run) ? 1 : 0, to = []; if (laid) { const Z = C.army().filter(f => f.st.doze); C.ev('riseAll', { u: o.uid, from: D.map(f => f.uid), to, laid, doze: Z.map(f => f.uid) }); for (const f of Z) C.nap(f, o); return; }
        const from = []; for (const f of D) { if (C.army().length > 3) break; const x = C.summon('skeleton', { pow: .55, hp: .5 }); if (!x) break; f.mem.up = 1; x.mem.re = x.mem.up = 1; from.push(f.uid); to.push(x.uid); }
        C.ev('riseAll', { u: o.uid, from, to, laid }); while (C.army().length < 3) if (!C.summon('skeleton', { pow: .55 })) break;
      }),
      /* 守過夜：開場的衛兵站著打瞌睡，不出手 */
      battleStart(C) { if (G.Run.vigil(C.run)) for (const f of C.army()) if (f.def.reform) C.stack(f, 'doze', 1); },
      /* 骨手：從第二回合起，場上沒有手的時候，回合一開始就伸出一隻，抓住最高的骰子。能用的骰子不到三顆就不抓。
         守過夜：這一戰只伸一次，抓到就認出你們，自己鬆開（handOpen） */
      roundStart(C, e, o) {
        if (C.round < 2 || C.live().some(f => f.def.prop) || (o.mem.hands && G.Run.vigil(C.run))) return;
        const d = C.top(1, x => !G.get('die', x.type).solid); if (!d || C.dice.filter(x => C.usable(x)).length < 3) return;
        const f = C.grab(o, d); if (G.Run.vigil(C.run)) C.drop(f, 'handOpen', o); /* 台詞用 say.open，文本寫好填進去就會說 */
      }
    }
  });

  /* 孢子聖母：打、種、收，一直輪。剩一半血時抱住沒有護盾的人種一輪，當場改成「收」，玩家手上剩下的骰子就是拿來舉盾和解毒的 */
  boss('sporemother', {
    name: '孢子聖母', title: '萬蕈之夢', tier: 1, hp: 250, ac: 12, fort: 16, ref: 8, will: 14, atk: 6, weak: ['fire', 'slash'], resist: ['blunt', 'poison'], immune: ['poison', 'bleed', 'charm'], tags: ['plant'], voice: 'boss_mother', sower: 1,
    desc: '整座洞的菇都是她種的，種在人身上。她叫每個人孩子。', trait: ['越收越大', '打傷人就種下孢子，下一回合把菇全部拔走。每拔走 1 層，她的傷害 +10%，整場戰鬥都不會退。有護盾的人，她拔不走。生命剩一半時，她會抱住沒有護盾的人種下孢子，馬上就要收。'], tip: '她要種和要收的時候舉盾，或先把孢子清掉。',
    say: { phase: ['「別哭，孩子。媽媽抱著你。」'], lie: '「躺下。站著長不大。」', sow: '「別抓。等它長出來，就不癢了。」', ward: '「把盾放下，媽媽抱不到。」', reap: '「長得真好。媽媽收走了。」', cut: '「拔掉了？那再種一次。」', down: '「睡著了？真乖。」', win: '「都回家了。真好。」', death: '「天亮了嗎……原來是這個顏色。」' },
    intro: '巨大的傘蓋抬起來，底下是一張臉。她把你們一個一個看過去。',
    ai(C, f) {
      const M = f.mem, ripe = C.ripe().length; if (ripe && (M.hug || f.last === 'sow' || !f.last)) { M.hug = 0; return 'reap'; }
      if (M.hit) { M.hit = 0; return 'sow'; } M.hit = 1; if (few(2)(C, f) && C.round > 3) return 'seed'; return f.last && (M.n = (M.n || 0) + 1) % 2 ? 'crush' : 'root';
    },
    moves: {
      root: { name: '巨根鞭笞', d: [2, 7, 1], type: 'blunt', fx: 'whip' },
      crush: { name: '傘蓋壓頂', d: [2, 8, 2], vs: 'ref', half: 1, type: 'blunt', anim: 'heavy', fx: 'quake', tg: 'two' },
      sow: sow({ name: '播種', tg: 'all', d: [1, 8] }),
      reap: reap({ name: '收成', big: 1, d: [2, 4] }),
      seed: { name: '叫菌靈來', tg: 'self', kind: 'summon', anim: 'cast', fx: 'summon', use(C, f) { called(f); C.summon('myconid', { pow: .6 }); }, text: '召喚一名菌靈' }
    },
    hooks: Object.assign({}, farm, { hurt: phase(.5, 1, (C, o) => { const L = C.up().filter(h => !h.block); /* 有護盾的人她抱不到 */ C.ev('hug', { u: o.uid, tg: L.map(h => h.uid) }); for (const h of L) C.stack(h, 'spore', 2, o); o.mem.hug = L.length ? 1 : 0; if (!L.length || C.phase !== 'player' || !o.intent || !C.ripe().length) return; o.mem.hug = 0; o.last = 'reap'; Object.assign(o.intent, { id: 'reap', m: o.def.moves.reap }); C.fixDmg(o.intent); C.aim(o); C.ev('intents', {}); }) })
  });

  boss('glasssmith', {
    name: '熔窯匠主', title: '最後的吹玻璃人', tier: 2, hp: 320, ac: 15, fort: 17, ref: 11, will: 14, atk: 8, weak: ['cold'], resist: ['fire', 'blunt'], immune: ['burn', 'fear', 'charm'], tags: ['construct'], voice: 'boss_smith',
    desc: '聖窗的玻璃都是他吹出來的。他似乎總覺得還差一片，最後連自己也走進了爐子。', trait: ['澆鑄', '把你最高的骰子變成熔融：點數 +4，但會燙傷使用者。第二階段每回合灼傷全隊。'], tip: '多用寒冰；熔融骰交給生命多的人。', say: { phase: ['「溫度不夠。連我一起燒。」'], down: '「裂了就再熔一次。」', win: '「也不是這一片。」', death: '「啊……就是這個顏色。」' },
    intro: '巨人把手伸進熔爐。「別動，只差最後一片。」',
    moves: {
      hammer: { name: '鍛鎚', w: 4, d: [2, 10, 3], type: 'blunt', anim: 'heavy', fx: 'smash', adds: { burn: 3 }, text: '附加燃燒' },
      pour: { name: '澆鑄', w: 3, cd: 3, tg: 'all', kind: 'curse', d: [1, 6, 2], vs: 'ref', half: 1, type: 'fire', anim: 'cast', fx: 'fire', use(C, f) { f.mem.pour = 2; }, text: '下回合你最高的 2 顆骰子變成熔融' },
      forge: { name: '鍛甲', w: 2, cd: 3, tg: 'self', kind: 'guard', anim: 'buff', fx: 'guard', use(C, f) { C.block(f, 24); C.stack(f, 'might', 2); }, text: '護盾與傷害提升' },
      furnace: { name: '爐門大開', big: 1, w: 3, cd: 2, tg: 'all', d: [2, 6, 2], vs: 'ref', half: 1, type: 'fire', anim: 'cast', fx: 'breath', adds: { burn: 3 }, text: '附加燃燒' },
      spark: { name: '飛濺', w: 3, cd: 5, tg: 'self', kind: 'summon', anim: 'cast', fx: 'summon', when: (C, f) => f.phase > 0 && few(2)(C, f), use(C, f) { called(f); C.summon('imp', { pow: .6 }); C.summon('imp', { pow: .6 }); }, text: '召喚爐火小鬼' }
    },
    hooks: { hurt: phase(.5, 1, (C, o) => { C.stack(o, 'might', 2); o.mem.heat = 1; }), roundStart(C, e, o) { if (o.mem.pour) { C.hexDice(o.mem.pour, 'molten', (a, b) => G.seen(b) - G.seen(a)); o.mem.pour = 0; } }, roundEnd(C, e, o) { if (o.mem.heat) for (const h of C.up()) C.damage(null, h, 3, 'fire', { dot: 1 }); } }
  });

  boss('abbot', {
    name: '凜冬院長', title: '賽拉芬', tier: 2, hp: 325, ac: 14, fort: 14, ref: 13, will: 18, atk: 8, weak: ['fire'], resist: ['cold', 'holy'], immune: ['chill', 'charm', 'silence'], tags: ['undead'], voice: 'boss_abbot',
    desc: '他祈求一個沒有人死去的冬天，卻忘了說「活著」。', trait: ['凍結時刻', '凍住你全部的骰子，並讓下回合少一顆。生命低於一半時獲得護盾，並召來修士。'], tip: '多用火焰；凍結時照原點數分配。', say: { phase: ['「彌撒還沒結束，不可以離席。」'], down: '「安靜了。很好。」', win: '「願冬天與你們同在。」', death: '「春天來了嗎……好久。」' },
    intro: '老人合上經書，書頁碎成雪。「安靜。」',
    moves: {
      verdict: { name: '寒冰審判', w: 4, d: [2, 10, 4], type: 'cold', vs: 'will', ranged: 1, anim: 'heavy', fx: 'frost', adds: { chill: 2 }, text: '附加冰寒' },
      blizzard: { name: '暴風雪', big: 1, w: 3, cd: 2, tg: 'all', d: [2, 6, 1], vs: 'fort', half: 1, type: 'cold', anim: 'cast', fx: 'nova', adds: { chill: 1 }, text: '附加冰寒' },
      vow: { name: '沉默之誓', w: 2.4, cd: 3, tg: 'two', ranged: 1, d: [1, 8, 2], vs: 'will', type: 'mind', anim: 'attack', fx: 'curse', adds: { silence: 1 }, text: '命中時沉默' },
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
      lash: { name: '王鞭', w: 4, tg: 'two', d: [2, 7, 3], type: 'slash', anim: 'heavy', fx: 'whip', adds: { bleed: 4 }, text: '附加流血' },
      kiss: { name: '薔薇之吻', w: 3, cd: 2, d: [2, 10, 4], vs: 'will', ranged: 1, type: 'shadow', anim: 'cast', fx: 'drain', show: { fx: 'kiss' }, adds: { jinx: 2 }, on(C, f, h, d) { C.heal(f, d, f); }, text: '恢復等量生命，附加反噬' },
      court: { name: '召見廷臣', w: 3.4, cd: 5, tg: 'self', kind: 'summon', anim: 'cast', fx: 'summon', when: few(3), use(C, f) { called(f); C.summon(C.rng.pick(['thorndancer', 'maneater']), { pow: .5 }); }, text: '召喚荊棘舞者或食人妖花' },
      garden: { name: '血薔薇盛開', big: 1, w: 3, cd: 3, tg: 'all', d: [2, 7, 2], vs: 'fort', half: 1, type: 'pierce', anim: 'cast', fx: 'petal', use(C, f) { let n = 0; for (const h of C.up()) n += h.st.bleed || 0; if (n) C.heal(f, n * 2, f); }, text: '並依全隊流血恢復生命' },
      bow: { name: '屈膝禮', w: 2, cd: 4, tg: 'self', kind: 'buff', anim: 'buff', fx: 'petal', use(C, f) { C.block(f, 26); C.stack(f, 'thorns', 4); }, text: '護盾與荊棘' }
    },
    hooks: { hurt: phase(.5, 1, (C, o) => { C.stack(o, 'thorns', 5); C.stack(o, 'might', 3); o.mem.brier = 1; }), roundStart(C, e, o) { if (o.mem.brier) C.hexDice(2, 'web'); } }
  });

  /* 維特拉爾的「色之律法」：每回合一條，觸犯就受罰；整回合守住，龍就會露出破綻。ban 是手機橫拿時的短版 */
  G.LAW_DMG = 6; /* 觸犯一次的傷害；折翼天使罰一半 */
  G.LAWS = {
    red: { name: '赤之律', c: '#ff5a4a', type: 'fire', ban: '8 點以下', text: '用 8 點以下的骰子，會受火焰傷害', bad: f => f <= 8 },
    azure: { name: '蒼之律', c: '#6ab8ff', type: 'cold', ban: '14 點以上', text: '用 14 點以上的骰子，會受寒冰傷害', bad: f => f >= 14 },
    gold: { name: '金之律', c: '#ffd35a', type: 'holy', ban: '奇數', text: '用奇數骰，會受神聖傷害', bad: f => !!(f & 1) },
    violet: { name: '紫之律', c: '#b46bff', type: 'shadow', ban: '偶數', text: '用偶數骰，會受暗影傷害', bad: f => !(f & 1) }
  };
  boss('vitrail', {
    name: '碎光之龍', title: '維特拉爾', tier: 3, hp: 500, ac: 16, fort: 17, ref: 14, will: 17, atk: 11, weak: ['blunt'], resist: ['arcane'], immune: ['poison', 'bleed', 'charm', 'fear'], tags: ['dragon', 'construct'], voice: 'boss_dragon',
    desc: '彩窗的碎光聚在一起，看起來就像一條龍。牠身上的顏色一直在變，似乎連牠也不知道自己是什麼顏色。', trait: ['色之律法', '每回合公布一條骰子律法，觸犯者受罰。整回合用掉 3 顆以上的骰子又沒觸犯，龍就露出破綻。生命低於三分之一後，每回合結束灼傷全隊。'], tip: '先看律法再分配骰子。', say: { phase: ['「紅的不是我，藍的也不是。我是誰？」', '「別看！我還沒想起來！」'], down: '「你的光也暗了。明白了嗎？」', win: '「你們的顏色，也不是我的。」', death: '「我想起來了。我是……清晨。」' },
    marks: [.66, .33], intro: '碎光聚成了翅膀與利爪，最後睜開一隻眼睛。',
    moves: {
      claw: { name: '稜角之爪', w: 4, d: [3, 7, 5], type: 'slash', anim: 'heavy', fx: 'claw' },
      breath: { name: '碎光吐息', big: 1, w: 3, cd: 2, tg: 'all', d: [3, 6, 3], vs: 'ref', half: 1, type: 'arcane', anim: 'cast', fx: 'prism' },
      tail: { name: '玻璃尾刃', w: 3, cd: 1, tg: 'two', d: [2, 8, 4], type: 'pierce', fx: 'sweep', show: { fx: 'tail', anim: 'tail' }, adds: { bleed: 3 }, text: '附加流血' },
      refract: { name: '折射', w: 2.4, cd: 4, tg: 'self', kind: 'guard', anim: 'buff', fx: 'mirror', use(C, f) { C.stack(f, 'reflect', 1); C.block(f, 28); f.mem.refract = 1; }, text: '獲得護盾並反彈一半法術傷害；下回合你的骰子全部翻面' },
      molt: { name: '剝落', w: 3, cd: 6, tg: 'self', kind: 'summon', anim: 'cast', fx: 'glass', when: (C, f) => f.phase > 0 && few(2)(C, f), use(C, f) { called(f); C.summon('mirror', { pow: .62 }); }, text: '剝落的鱗片化為鏡中客' }
    },
    hooks: {
      hurt(C, e, o) { phase(.66, 1, (C, o) => { C.summon('mirror', { pow: .62 }); }).call(this, C, e, o); if (o.phase >= 1) phase(.33, 2, (C, o) => { C.stack(o, 'might', 4); o.mem.storm = 1; }).call(this, C, e, o); },
      roundStart(C, e, o) { if (o.mem.refract) { o.mem.refract = 0; for (const d of C.dice) if (C.usable(d) && !G.get('die', d.type).solid) C.setFace(d, 21 - d.face, 1); C.ev('text', { u: o.uid, s: '折射！', c: '#c8d8f0' }); } const ks = Object.keys(G.LAWS).filter(k => k !== C.flags.law); C.flags.law = C.rng.pick(ks); C.flags.broke = 0; C.ev('law', { id: C.flags.law }); },
      dieUsed(C, e, o) { const L = G.LAWS[C.flags.law]; if (!L || e.u.down) return; if (L.bad(e.die.face)) { C.flags.broke++; C.damage(o, e.u, G.LAW_DMG, L.type, { dot: 1, law: 1 }); } },
      turnEnd(C, e, o) { if (C.flags.law && !C.flags.broke && C.flags.used >= 3) o.mem.awe = 1; },
      roundEnd(C, e, o) { if (o.mem.storm) for (const h of C.up()) C.damage(o, h, 4, 'arcane', { dot: 1 }); if (o.mem.awe) { o.mem.awe = 0; o.mem.open = 1; } },
      foePlan(C, e, o) { if (e.u === o && o.mem.open) { o.mem.open = 0; C.stack(o, 'exposed', 1); C.foeDie(o, -4); C.ev('text', { u: o.uid, s: '龍鱗鬆動！', c: '#ffe9a0' }); } }
    }
  });
})(globalThis.G);
