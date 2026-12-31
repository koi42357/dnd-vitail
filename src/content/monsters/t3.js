/* 第三層怪物：無光聖堂、血薔薇園 */
(function (G) {
  'use strict';
  const { monster } = G.M, judge = C => C.live().some(f => f.boss) ? null : C.live().find(f => f.def.id === 'seraph'), decree = (C, o) => { if (C.flags.law || judge(C) !== o) return; C.flags.law = C.rng.pick(Object.keys(G.LAWS)); C.ev('law', { id: C.flags.law }); };
  monster('seraph', {
    name: '折翼天使', tier: 3, cr: 1.6, hp: 72, ac: 16, fort: 15, ref: 16, will: 18, atk: 10, row: 1, weak: ['shadow'], resist: ['holy', 'fire'], immune: ['charm', 'fear'], tags: ['celestial'], voice: ['foe_chant', 1.3],
    desc: '翅膀斷了的天使，似乎還在執行一個早就沒有人記得的命令。', trait: ['律法', '一進場就公布一條骰子律法，整場不換，用了犯規的骰子會受傷。牠倒下，律法就失效。牠也會留下光痕，下一次打中那個人的攻擊更準、更痛。'], tip: '先看律法再選骰子。被標記的人上好護盾。',
    moves: { beam: { name: '聖光束', w: 3, d: [2, 9, 2], type: 'holy', vs: 'ref', ranged: 1, anim: 'cast', fx: 'beam' }, judge: { name: '宣判', w: 2.2, cd: 2, tg: 'one', ranged: 1, kind: 'curse', anim: 'cast', fx: 'mark', adds: { marked: 1, exposed: 2 }, text: '光痕與破綻' }, wings: { name: '羽翼屏障', w: 1.6, cd: 3, tg: 'allies', kind: 'guard', anim: 'buff', fx: 'holy', use(C, f) { for (const x of C.live()) { C.stack(x, 'aura', 1); C.block(x, 12); } }, text: '全體防禦提升與護盾' } },
    /* 碎光之龍「色之律法」的練習：一條用到底，罰一半，沒有守律的獎勵。同場有兩隻時由前面那隻執法，罰一次 */
    hooks: {
      whenDown: 1, battleStart(C, e, o) { decree(C, o); }, summon(C, e, o) { if (e.u === o) decree(C, o); },
      dieUsed(C, e, o) { const L = G.LAWS[C.flags.law]; if (L && judge(C) === o && !e.u.down && L.bad(e.die.face)) C.damage(o, e.u, G.LAW_DMG / 2, L.type, { dot: 1, law: 1 }); },
      death(C, e, o) { if (e.t === o && C.flags.law && !judge(C) && !C.live().some(f => f.boss)) { C.flags.law = null; C.ev('law', { id: null }); } }
    }
  });
  monster('chorister', {
    name: '無面唱詩者', tier: 3, cr: 1.25, hp: 50, ac: 13, fort: 12, ref: 13, will: 17, atk: 10, row: 1, weak: ['slash', 'bolt'], resist: ['mind', 'holy'], immune: ['silence', 'charm'], tags: ['humanoid'], voice: ['foe_chant', 1.1],
    desc: '沒有嘴，歌聲卻從兜帽裡湧出來。', trait: ['疊唱', '每次詠唱都讓所有同伴永久增加傷害並恢復生命。'], tip: '優先打倒，拖越久越危險。',
    moves: { hymn: { name: '疊唱', w: 3, tg: 'allies', kind: 'buff', anim: 'cast', fx: 'song', use(C, f) { for (const x of C.live()) { C.stack(x, 'might', 2); C.heal(x, 7, f); } }, text: '全體傷害 +2（可累積）並恢復生命' }, dirge: { name: '輓歌', w: 2, cd: 1, tg: 'all', d: [1, 9, 1], vs: 'will', half: 1, type: 'mind', anim: 'cast', fx: 'sound' }, hush: { name: '長休止符', w: 1.4, cd: 3, tg: 'two', kind: 'curse', vs: 'will', d: [1, 6], type: 'mind', anim: 'cast', fx: 'sound', adds: { silence: 1 }, text: '命中時沉默' } }
  });
  monster('roseeye', {
    name: '玫瑰之眼', tier: 3, cr: 1.7, hp: 62, ac: 15, fort: 13, ref: 14, will: 17, atk: 10, row: 1, weak: ['pierce'], resist: ['arcane'], immune: ['bleed', 'poison'], tags: ['aberration', 'construct'], voice: ['foe_hiss', .75],
    desc: '半扇玫瑰花窗長出眼皮，輪流眨眼。', trait: ['七彩凝視', '每回合換一種射線：赤色燃燒、紫色恐懼、灰色石化骰子、藍色催眠。不會連續用同一種。'], tip: '看意圖的顏色決定怎麼防。',
    ai: (C, f, r) => { const L = ['red', 'violet', 'grey', 'blue'].filter(k => k !== f.last && !(f.cds[k] > 0)); return r.pick(L); },
    moves: { red: { name: '赤色射線', d: [2, 8, 3], type: 'fire', vs: 'ref', half: 1, ranged: 1, anim: 'cast', fx: 'beam', adds: { burn: 5 }, text: '附加燃燒' }, violet: { name: '紫色射線', tg: 'two', d: [1, 10, 2], type: 'shadow', vs: 'will', ranged: 1, anim: 'cast', fx: 'curse', show: { fx: 'ray_curse' }, adds: { fear: 1 }, text: '附加恐懼' }, grey: { name: '灰色射線', tg: 'all', kind: 'curse', d: [1, 6, 1], half: 1, vs: 'fort', type: 'blunt', anim: 'cast', fx: 'stone', use(C, f) { f.mem.stone = 2; }, text: '下回合石化 2 顆骰子' }, blue: { name: '藍色射線', cd: 3, d: [1, 6], type: 'mind', vs: 'will', ranged: 1, anim: 'cast', fx: 'sleep', show: { fx: 'ray_sleep' }, adds: { stun: 1 }, text: '命中時暈眩一回合' } },
    hooks: { roundStart(C, e, o) { if (o.mem.stone) { C.hexDice(o.mem.stone, 'stone'); o.mem.stone = 0; } } }
  });
  monster('goldknight', {
    name: '鎏金處刑者', tier: 3, cr: 1.95, hp: 82, ac: 17, fort: 17, ref: 12, will: 13, atk: 10, weak: ['bolt', 'shadow'], resist: ['slash', 'pierce', 'holy'], immune: ['poison', 'bleed', 'fear'], tags: ['construct'], voice: ['foe_clank', .85],
    desc: '黃金鑄成的仁慈，只給站不穩的人。', trait: ['仁慈一擊', '「仁慈一擊」專挑生命最低的英雄；目標生命低於 40% 時傷害 +50%。'], tip: '讓每個人的生命保持在 40% 以上。',
    moves: { mercy: { name: '仁慈一擊', w: 3, cd: 1, tg: 'weak', d: [2, 9, 4], type: 'slash', fx: 'heavy', anim: 'heavy' }, sweep: { name: '鎏金橫掃', w: 2.4, tg: 'two', d: [1, 12, 3], type: 'slash', fx: 'sweep' }, wall: { name: '黃金壁壘', w: 1.4, cd: 3, tg: 'self', kind: 'guard', anim: 'block', fx: 'guard', use(C, f) { C.block(f, 18); C.stack(f, 'taunt', 1); }, text: '大量護盾並嘲諷' } },
    hooks: { dmg(C, e, o) { if (e.u === o && e.t.side === 'hero' && e.t.hp < e.t.max * .4 && !e.o.dot) e.mul *= 1.5; } }
  });
  monster('thorndancer', {
    name: '荊棘舞者', tier: 3, cr: 1.35, hp: 60, ac: 15, fort: 13, ref: 17, will: 14, atk: 10, weak: ['fire', 'cold'], immune: ['bleed'], tags: ['fey', 'plant'], voice: ['foe_hiss', 1.4],
    desc: '她邀你跳舞。拒絕失禮，答應失血。', trait: ['帶刺的擁抱', '近戰命中她會被荊棘反傷。攻擊造成流血，並以血恢復自己。'], tip: '多用遠程與法術；流血時少用骰子。',
    moves: { lash: { name: '荊棘長鞭', w: 3, d: [2, 7, 2], type: 'slash', anim: 'stab', fx: 'whip', adds: { bleed: 5 }, text: '附加流血' }, waltz: { name: '血色圓舞', w: 2.4, cd: 1, tg: 'two', d: [1, 10, 2], type: 'slash', fx: 'sweep', on: (C, f, h, d) => C.heal(f, d * .6, f), text: '恢復傷害的六成' }, bloom: { name: '綻放', w: 1.4, cd: 3, tg: 'self', kind: 'buff', anim: 'buff', fx: 'petal', use(C, f) { C.stack(f, 'thorns', 3); C.block(f, 10); }, text: '荊棘與護盾' } },
    hooks: { battleStart(C, e, o) { C.stack(o, 'thorns', 4); }, summon(C, e, o) { if (e.u === o) C.stack(o, 'thorns', 4); } }
  });
  monster('medusa', {
    name: '蛇髮女妖', tier: 3, cr: 1.4, hp: 66, ac: 15, fort: 14, ref: 14, will: 16, atk: 10, row: 1, weak: ['holy', 'pierce'], resist: ['poison'], immune: ['poison', 'charm'], tags: ['monstrous'], voice: ['foe_hiss', .9],
    desc: '雕像都是她的訪客。她每天替他們澆水。', trait: ['石化凝視', '把你下回合的骰子變成石頭，並使目標麻痺。'], tip: '強韌高的人不怕她；她的血量不厚。',
    moves: { gaze: { name: '石化凝視', w: 2.6, cd: 2, tg: 'one', ranged: 1, vs: 'fort', kind: 'curse', d: [1, 8, 1], type: 'blunt', anim: 'cast', fx: 'stone', adds: { numb: 1 }, use(C, f) { f.mem.stone = 2; }, text: '麻痺，下回合石化 2 顆骰子' }, arrow: { name: '毒蛇之箭', w: 3, d: [2, 8, 1], type: 'pierce', ranged: 1, anim: 'shoot', fx: 'arrow', adds: { poison: 4 }, text: '附加中毒' }, nest: { name: '蛇群', w: 1.8, cd: 3, tg: 'all', d: [1, 8, 1], vs: 'ref', half: 1, type: 'poison', anim: 'cast', fx: 'poison', adds: { poison: 3 }, text: '附加中毒' } },
    hooks: { roundStart(C, e, o) { if (o.mem.stone) { C.hexDice(o.mem.stone, 'stone'); o.mem.stone = 0; } } }
  });
  monster('maneater', {
    name: '食人妖花', tier: 3, cr: 1.5, hp: 82, ac: 13, fort: 17, ref: 9, will: 12, atk: 10, weak: ['fire', 'slash'], resist: ['blunt', 'poison'], immune: ['poison', 'fear', 'bleed'], tags: ['plant'], voice: ['foe_squish', .7], rooted: 1,
    desc: '開花時，會散發你最想念的味道。', trait: ['深根', '每回合恢復生命，燃燒時停止。藤蔓能抓到後排。'], tip: '點火！燃燒時牠無法再生。',
    moves: { chomp: { name: '囫圇', w: 3, d: [2, 9, 2], type: 'pierce', fx: 'bite', on: (C, f, h, d) => C.heal(f, d * .5, f), text: '恢復傷害的一半' }, vine: { name: '藤蔓纏捲', w: 2.4, cd: 2, tg: 'back', d: [1, 10, 2], vs: 'ref', type: 'blunt', anim: 'heavy', fx: 'whip', adds: { numb: 1, bleed: 3 }, text: '麻痺與流血' }, pollen: { name: '思念花粉', w: 1.6, cd: 3, tg: 'all', kind: 'curse', vs: 'fort', anim: 'cast', fx: 'petal', adds: { weak: 1 }, text: '強韌不足者虛弱' } },
    hooks: { roundEnd(C, e, o) { if (!o.st.burn && o.hp < o.max) C.heal(o, 6, o); } }
  });
  monster('raven', {
    name: '渡鴉處刑人', tier: 3, cr: 1.55, hp: 70, ac: 16, fort: 14, ref: 17, will: 14, atk: 11, weak: ['bolt', 'holy'], resist: ['shadow'], immune: ['fear'], tags: ['humanoid'], voice: ['foe_shriek', .92],
    desc: '他先念名字，停一拍，再落斧。', trait: ['點名', '先宣告目標，下回合揮出毀滅性的一斧。嘲諷、隱匿或壓低他的骰子都能化解。'], tip: '看到「點名」就準備護盾。',
    ai: (C, f, r) => f.mem.name ? 'axe' : f.last === 'axe' || !f.last ? (r.chance(.6) ? 'crows' : 'name') : 'name',
    moves: { name: { name: '點名', tg: 'one', ranged: 1, kind: 'charge', anim: 'shoot', fx: 'mark', adds: { doom: 1 }, use(C, f, a) { const h = a.tg[0]; if (h) f.mem.name = h.uid; }, text: '宣告下一斧的目標' }, axe: { name: '行刑斧', d: [3, 9, 6], type: 'slash', fx: 'heavy', anim: 'heavy', text: '毀滅性的一擊', use(C, f) { G.M.unname(C, f); } }, crows: { name: '鴉群', tg: 'all', d: [1, 8, 1], vs: 'ref', half: 1, type: 'pierce', anim: 'cast', fx: 'crow', use(C, f) { C.stack(f, 'evade', 1); }, text: '攻擊全體並閃避下一擊' } },
    hooks: { whenDown: 1, foePlan(C, e, o) { if (e.u === o && e.it.id === 'axe' && o.mem.name) { const h = C.get(o.mem.name); if (h && !h.down && !h.st.hidden && !C.up().some(x => x.st.taunt)) e.it.tg = [h.uid]; } }, death(C, e, o) { if (e.t === o) G.M.unname(C, o); } }
  });
})(globalThis.G);
