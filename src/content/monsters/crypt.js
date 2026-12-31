/* 沉眠地窖的事件怪物：踢開棺材、吹壞曲子、弄翻帳冊以後才會遇到，平常不會在走道上出現（編隊寫 event: 1）。
   畫面與聲音在 gfx/cryptfolk.js。這裡送出的事件：
   pose { u, id }  站姿換了：raise 棺蓋舉過頭、drop 棺蓋掉下來砸到自己、stuck 找不到笛孔、open 翻開帳冊、空字串是收回去
   say { u, key }  說怪物定義裡 say 的那一句 */
(function (G) {
  'use strict';
  const { monster } = G.M, S = (id, d) => G.def('status', id, d), pose = (C, f, id) => { if ((f.mem.pose || '') === id) return; f.mem.pose = id; C.ev('pose', { u: f.uid, id }); }, say = (C, f, key) => { if (f.def.say && f.def.say[key]) C.ev('say', { u: f.uid, key }); }, set = (C, f, id, on) => { if (!!f.st[id] !== !!on) on ? C.stack(f, id, 1) : C.clear(f, id); }, down = (C, e, o) => say(C, o, 'down');
  S('lid', { name: '棺蓋擋著', icon: 'shield', c: '#8ab8a8', text: () => '整片棺蓋擋在身前，受到的傷害 -35%。舉起來的那一回合就沒有了。', hooks: { dmg(C, e, u) { if (e.t === u && !e.o.dot) e.mul *= .65; } } });
  S('bare', { name: '沒有防備', icon: 'broken', c: '#ffb04a', text: () => '這一回合受到的傷害 +50%。', hooks: { dmg(C, e, u) { if (e.t === u && !e.o.dot) e.mul *= 1.5; } } });
  S('drowsy', { name: '犯睏', icon: 'moon', c: '#c0a8ff', bad: 1, dur: 1, ai: 6, text: () => '下回合少 1 個行動點。被打到就會醒。', hooks: { q_acts(C, e, u) { if (e.u === u) e.v = Math.max(0, e.v - 1); }, hurt(C, e, u) { if (e.t === u && e.u && e.n > 0 && !e.o.dot) { C.clear(u, 'drowsy'); C.ev('text', { u: u.uid, s: '醒了！', c: '#ffe08a' }); } } } });
  S('levy', { name: '下回合收稅', icon: 'coin', c: '#ffd35a', text: () => '下一回合，你們用掉的骰子每 3 點會變成他的 1 點傷害。' });

  /* 棺中騎士：敲一下、敲兩下、砸下來。舉著棺蓋的時候身前是空的，讓他暈眩或把他絆倒，棺蓋會砸到他自己 */
  monster('coffinknight', {
    name: '棺中騎士', nospawn: 1, tier: 1, cr: 2, hp: 66, ac: 13, fort: 12, ref: 9, will: 12, atk: 5, weak: ['holy', 'blunt'], resist: ['shadow', 'pierce'], immune: ['bleed', 'poison', 'fear'], tags: ['undead'], voice: ['foe_bone', .75],
    desc: '棺蓋上刻的那位獅子騎士就是他。整片棺蓋被他扛在手上，當成盾牌。', trait: ['數到三', '第一回合敲一下棺蓋，第二回合敲兩下，第三回合舉起棺蓋砸向一個人，再從頭數起。棺蓋擋在身前時，他受到的傷害 -35%。舉起來的那一回合，他受到的傷害 +50%。'], tip: '等他舉起棺蓋再放大招。那一回合讓他暈眩或把他絆倒，棺蓋會砸到他自己。',
    say: { knock: '「叩。」', knock2: '「叩，叩。」', slam: '「第三下，換你來聽。」', drop: '「……我的蓋子。」', down: '「躺好。蓋子我幫你蓋。」' },
    ai(C, f) { const n = f.mem.n || 0; f.mem.n = (n + 1) % 3; return ['knock', 'knock2', 'slam'][n]; },
    moves: {
      knock: { name: '敲一下', d: [1, 3], type: 'blunt', anim: 'knock', fx: 'impact', close: 1, text: '拿棺蓋輕輕撞一個人。再兩回合就砸下來' },
      knock2: { name: '敲兩下', d: [1, 3], hits: 2, type: 'blunt', anim: 'knock2', fx: 'impact', close: 1, text: '拿棺蓋輕輕撞一個人兩下。下一回合就砸下來' },
      slam: { name: '棺蓋砸落', big: 1, d: [2, 8, 4], type: 'blunt', anim: 'slam', fx: 'smash', close: 2, text: '朝一個人砸下整片棺蓋。身前沒有東西擋著' }
    },
    hooks: {
      foePlan(C, e, o) { if (e.u !== o) return; const up = e.it.id === 'slam'; set(C, o, 'lid', !up); set(C, o, 'bare', up); pose(C, o, up ? 'raise' : ''); },
      foeAct(C, e, o) { if (e.u === o) { say(C, o, e.a.move); if (e.a.move === 'slam') o.mem.pose = ''; } },
      applyStatus(C, e, o) { if (e.t !== o || e.id !== 'stun' || !(e.n > 0) || o.mem.pose !== 'raise' || C.phase !== 'player') return; const v = C.foeDmg(o.intent, 0) * o.dk; o.mem.pose = ''; C.ev('pose', { u: o.uid, id: 'drop' }); say(C, o, 'drop'); C.damage(null, o, v, 'blunt', {}); if (!o.dead) C.ev('intents', {}); },
      afterAct(C, a, o) { if (a.skill.trip && a.tgt === o && o.st.exposed && o.mem.pose === 'raise') C.stack(o, 'stun', 1, a.src); }, heroDown: down
    }
  });

  /* 吹笛骨骸：前半段讓人犯睏，後半段按不到笛孔，那一回合特別好打 */
  monster('fluter', {
    name: '吹笛骨骸', nospawn: 1, tier: 1, cr: 1.1, hp: 34, ac: 12, fort: 10, ref: 12, will: 12, atk: 5, weak: ['blunt', 'holy'], resist: ['pierce', 'shadow'], immune: ['bleed', 'poison', 'fear'], tags: ['undead'], voice: ['foe_bone', 1.2],
    desc: '他只剩一隻手。搖籃曲的前半段一隻手就能吹，後半段要兩隻手，所以他每次都停在同一個地方。', trait: ['只有半首', '這一回合吹前半段，命中的人會犯睏。下一回合輪到後半段，他按不到笛孔，不出手，受到的傷害 +50%。'], tip: '大招留到他吹不下去的那一回合。',
    say: { play: '「聽好了，這才叫吹笛子。」', stuck: '「噗。……後面的孔，按不到。」', down: '「總算睡著了一個。」' },
    ai(C, f) { const n = f.mem.n || 0; f.mem.n = (n + 1) % 2; return n ? 'stuck' : 'play'; },
    moves: {
      play: { name: '搖籃曲前半段', kind: 'attack', tg: 'all', d: [1, 4], type: 'mind', vs: 'will', ranged: 1, anim: 'play', fx: 'sound', adds: { drowsy: 1 }, text: '命中的人犯睏：下回合少 1 個行動點' },
      stuck: { name: '吹不下去', kind: 'buff', tg: 'self', anim: 'stuck', fx: 'dust', use() { }, text: '這回合不出手，受到的傷害 +50%' }
    },
    hooks: { foePlan(C, e, o) { if (e.u !== o) return; const s = e.it.id === 'stuck'; set(C, o, 'bare', s); pose(C, o, s ? 'stuck' : ''); if (s) say(C, o, 'stuck'); }, foeAct(C, e, o) { if (e.u === o && e.a.move === 'play') say(C, o, 'play'); }, heroDown: down }
  });

  /* 收稅官：每三回合收一次，傷害是你們這回合用掉的點數加起來除以三，打用掉最多點數的那個人。數字跟著玩家出手一直變 */
  const dues = (C, o, quiet) => { const it = o.intent; if (!it || it.id !== 'tax') return; const n = Math.floor(G.sum(Object.values(o.mem.paid || {})) / 3); it.rolls = [[n / o.dk]]; C.aim(o); if (!quiet) C.ev('intents', {}); };
  monster('taxman', {
    name: '收稅官', nospawn: 1, tier: 1, cr: 1.5, hp: 50, ac: 13, fort: 11, ref: 11, will: 14, atk: 5, weak: ['holy', 'blunt'], resist: ['shadow', 'pierce'], immune: ['bleed', 'poison', 'fear'], tags: ['undead'], voice: ['foe_bone', .9],
    desc: '官服穿得整整齊齊，羽毛筆插在耳朵的位置。人死了，稅還是照收。', trait: ['抽三分之一', '每三回合收一次稅。那一回合你們用掉的骰子，每 3 點變成他的 1 點傷害，打在用掉最多點數的那個人身上。例如一共用掉 42 點，他就打 14 點。'], tip: '收稅那一回合少用幾顆骰子，或挑小的用。大的讓有護盾的人用。',
    say: { bar: '「此路要收費。」', levy: '「下一回合，收稅時間。請各位先算清楚。」', rich: '「謝謝配合。」', poor: '「就這麼點？我會記得。」', down: '「人走了，帳還在。」' },
    ai(C, f) { const n = f.mem.n || 0; f.mem.n = (n + 1) % 3; return n === 2 ? 'tax' : 'bar'; },
    moves: {
      bar: { name: '柵欄攔路', d: [1, 8], type: 'blunt', anim: 'attack', fx: 'impact', text: '拿紅白柵欄打一個人' },
      tax: { name: '收稅時間', big: 1, tg: 'payer', sure: 1, ranged: 1, d: [1, 1], type: 'blunt', anim: 'tax', fx: 'coins', text: '你們這回合用掉的骰子，每 3 點變成 1 點傷害，打用掉最多點數的人',
        aim(C, f) { const P = f.mem.paid || {}, L = C.up(); return L.length ? [L.reduce((a, b) => (P[b.uid] || 0) > (P[a.uid] || 0) ? b : a).uid] : []; } }
    },
    hooks: {
      foePlan(C, e, o) { if (e.u !== o) return; o.mem.paid = {}; const tax = e.it.id === 'tax', next = o.mem.n === 2; set(C, o, 'levy', next); if (next) { say(C, o, 'levy'); C.ev('text', { u: o.uid, s: '下回合收稅', c: '#ffd35a' }); } pose(C, o, next || tax ? 'open' : ''); dues(C, o, 1); },
      dieUsed(C, e, o) { if (!o.mem.paid) o.mem.paid = {}; o.mem.paid[e.u.uid] = (o.mem.paid[e.u.uid] || 0) + Math.max(1, e.die.face + e.die.plus); dues(C, o); },
      foeAct(C, e, o) { if (e.u !== o) return; if (e.a.move === 'tax') { o.mem.pose = ''; say(C, o, G.sum(Object.values(o.mem.paid || {})) >= 30 ? 'rich' : 'poor'); } else if (!o.mem.said) { o.mem.said = 1; say(C, o, 'bar'); } }, heroDown: down
    }
  });

  /* 事件引來的戰鬥，平常抽編隊不會抽到 */
  const ev = (id, name, m, text, elite) => G.def('group', id, { biome: 'crypt', name, m: m.split(' '), text, event: 1, elite });
  ev('ev_coffin', '棺中之物', 'coffinknight', '獅子騎士跨出棺材，把整片棺蓋扛到手上。');
  ev('ev_flute', '走音的代價', 'fluter skeleton', '骨骸把笛子湊到嘴邊。旁邊的鏽骨衛兵也被吵醒了。');
  ev('ev_tax', '稅務糾紛', 'taxman', '收稅官從墓碑後面走出來，手上拖著紅白柵欄。', 1);
  G.indexStatuses();
})(globalThis.G);
