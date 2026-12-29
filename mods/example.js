/* 範例擴充包「借火的人」：不動任何既有檔案，示範每一種內容怎麼加。
   試玩：開 dev.html?mods=example
   正式加入：在 src/manifest.js 的 mods 清單加上 '../mods/example'，再執行 python tools/build.py
   檢查：開 tools/check.html?mods=example，沒有紅字就可以了 */
(function (G) {
  'use strict';
  const { skill, talent, mine } = G.H, { monster } = G.M;

  /* ---------- 特殊骰 ----------
     hit＝用它攻擊命中時；x.once 是一招對每個敵人只加一次的傷害（x.base 則是每一擊都加）。pure:1 表示沒有副作用，傷害預覽也會把它算進去 */
  G.def('die', 'ex_even', { name: '對稱骰', c: '#9ad8c8', rar: 1, desc: '以偶數點攻擊命中時，傷害 +6。', pure: 1, hit(C, a, d, t, x) { if (d.face % 2 === 0) x.once += 6; } });

  /* ---------- 聖物（全隊生效）與裝備（slot:'hero'，由一位英雄配戴） ----------
     hooks＝戰鬥中的效果；on＝探索時的效果。rar：1 常見、2 罕見、3 稀有、4 首領 */
  G.def('relic', 'ex_teapot', { name: '旅人的茶壺', icon: 'potion_red', c: '#e0a070', rar: 1, desc: '在營地休息時多恢復 10% 生命。每場戰鬥開始時，全隊恢復 3 點生命（隨樓層提高）。', on: { rest(run, e) { e.v += .1; } }, hooks: { roundStart(C) { if (C.round === 1) for (const h of C.up()) C.heal(h, 1 + 2 * C.tier); } } });
  G.def('relic', 'ex_collar', { name: '鈴鐺項圈', icon: 'bell', c: '#f0c060', rar: 1, slot: 'hero', desc: '配戴者每回合第一次使用 5 點以下的骰子時，獲得 8 點護盾（隨樓層提高）。', hooks: { dieUsed: mine((C, e, o) => { if (e.die.face <= 5 && !o.mem.turn.collar) { o.mem.turn.collar = 1; C.block(o, 5 + 3 * C.tier); } }) } });

  /* ---------- 道具 ---------- */
  G.def('item', 'ex_chestnut', { name: '烤栗子', icon: 'flame', c: '#d08040', rar: 1, price: 16, target: 'ally', fx: 'heal', desc: '恢復 20% 最大生命。戰鬥中另外獲得祝福 1 回合。', battle(C, t) { C.heal(t, t.max * .2); C.stack(t, 'bless', 1); }, field(run, h) { return `${h.name}恢復 ${G.Run.heal(run, h, G.heroMaxHp(run, h) * .2)} 點生命。`; }, fieldTarget: 1 });

  /* ---------- 既有職業的新技能與天賦 ----------
     lv 是 ★、★★、★★★ 三級的數值；desc 的 x.d 會自動換成含屬性加值的骰式；pmul 是傷害倍率（預覽也會套用） */
  skill('fighter', 'f_ex_return', { name: '回馬槍', icon: 'sword', kind: 'attack', reach: 'melee', vs: 'ac', type: 'pierce', anim: 'stab', fx: 'stab', cd: 1, rar: 1, lv: [{ d: [1, 10] }, { d: [2, 8] }, { d: [2, 10, 2] }], desc: (p, x) => `造成 ${x.d} 點穿刺傷害。若目標這回合打算攻擊赫崗，傷害 +60%。`, pmul: (C, a, t) => t.intent && t.intent.tg.some(q => q.id === a.src.uid) ? 1.6 : 1, use(C, a) { C.strike(a, a.tgt); } });
  talent('fighter', 'tf_ex_calm', { name: '沉著', icon: 'moon', desc: '回合結束時若還有行動點，獲得 1 點鬥志。', hooks: { turnEnd(C, e, o) { if (o.acts > 0) C.gain(o, 1); } } });

  /* ---------- 怪物 ----------
     先用 figureVariant 把哥布林換成夜行衣的配色（要畫全新的插圖請看 docs/ART.md） */
  G.figureVariant('ex_lampthief', 'goblin', { skin: '#6a7fb8', skin2: '#46558c', skinL: '#a8b8e8', red: '#2a3a6a', red2: '#1a2446', sack: '#3a3550', sack2: '#28243c', shirt: '#22304e', shirt2: '#141d34', eye: '#8ff0ff' });
  monster('ex_lampthief', {
    name: '借火人', tier: 1, cr: .95, hp: 20, ac: 13, fort: 9, ref: 14, will: 10, atk: 5, weak: ['holy'], resist: ['shadow'], tags: ['humanoid'],
    desc: '牠們相信，只要把所有的燈都借走，就不會有人發現牠們怕黑。', trait: ['吹燈', '攻擊命中時，戰場變暗一階：敵人骰值 +1、傷害 +6%（最多三階）。'], tip: '越早打倒越好。拖得越久，整個房間越暗。',
    moves: {
      snuff: { name: '掐滅', w: 3, d: [1, 6, 1], type: 'shadow', anim: 'attack', fx: 'dark', on(C, f, h) { if (C.dark < 3) { C.dark++; C.ev('text', { u: h.uid, s: '燈火一暗', c: '#8a80c0' }); } }, text: '命中時戰場變暗' },
      hide: { name: '躲進影子', w: 1.2, cd: 3, tg: 'self', kind: 'guard', anim: 'buff', fx: 'dark', use(C, f) { C.block(f, 6 + 3 * C.tier); C.stack(f, 'evade', 1); }, text: '獲得護盾與 1 次閃避' }
    }
  });
  /* 編隊：怪物要編進隊伍才會出現。elite:1 的編隊會由菁英守著，第一隻帶隨機詞綴 */
  G.def('group', 'ex_g1', { biome: 'crypt', name: '借火的人', m: ['ex_lampthief', 'ex_lampthief', 'skeleton'], text: '你的燈忽然暗了一下。有兩個矮小的影子，正踮著腳往你的燈罩吹氣。' });
  G.def('group', 'ex_g2', { biome: 'fungal', name: '不發光的角落', m: ['ex_lampthief', 'myconid', 'ex_lampthief'], text: '溶洞裡只有這一角是黑的。黑得很刻意，還帶著笑聲。' });

  /* ---------- 事件 ----------
     go 直接執行；check 會擲 d20，成功走 ok、失敗走 bad；E.goto('名稱') 可以接到 nodes 裡的下一頁。
     最後一個選項通常是 leave:1，讓玩家可以離開 */
  G.def('event', 'ex_lampstall', {
    name: '借火攤', art: 'p_lamp', text: '一個矮小的影子坐在成排的燈後面，每盞燈都貼著別人的名字。「借火嗎？」牠說，「利息很公道，大家都這麼說。說的人都還沒回來。」',
    ops: [
      { t: '借一盞燈', d: '燈火 +40，下一場戰鬥敵人先機較差', go: E => { E.light(40); E.next1('n_weakfoe'); return '燈比看起來輕。提把上寫著一個你不認識的名字，但筆跡很眼熟。'; } },
      { t: '找找有沒有自己的名字', check: { s: 'wis', dc: 0, tag: 'see' }, ok: E => { E.goto('mine'); return `${E.name}在最後一排找到了。`; }, bad: E => { E.light(-8); return '你找得太久，自己的燈油倒是少了一截。影子收了你的找零。'; } },
      { t: '全部帶走', d: '攤主不會同意', go: E => { E.fight({ g: 'ex_g1' }); return '影子吹了一聲口哨。貨架後面站起來的，不只一個。'; } },
      { t: '不用了，謝謝', leave: 1, go: () => '「下次吧。」影子說，「大家都會有下次的。」' }],
    nodes: { mine: { text: '那盞燈上貼著你們隊伍裡某個人的名字，墨水還沒乾。燈芯是冷的，等著被點亮。', ops: [
      { t: '點亮它', d: '全隊最大生命 +3', go: E => { E.maxHp(3); E.heal(.15); return '火苗一竄，胸口跟著暖了起來。原來一直以來，少的是這個。'; } },
      { t: '讓它繼續睡', d: '靈感 +2', go: E => { E.insp(2); return '你把名字撕下來收好。攤主第一次露出了佩服的表情。'; } }] } }
  });

  /* ---------- 夥伴台詞 ---------- */
  G.BARKS.fighter.idle.push('這條路，我替你們先走一遍。');
})(globalThis.G);
