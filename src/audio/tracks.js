/* 萬獸聖窗 — 曲譜
   「聖窗動機」（上跳四度，再像碎片一樣級進飄落：5 1' | b7 b6 5 | 4 b6 | 5）貫穿全作：
   標題是小調原形；據點是大調；地窖拆成片段；溶洞換成全音階；熔窯是弗里吉亞低音銅管；冰霜是多利亞平行五度聖歌；
   聖堂放進管風琴踏板；花園是帶裝飾音的圓舞曲；戰鬥是濃縮一倍的四四拍；精英是 7/8；最終首領是黑暗的大調。
   parts：g 音量、wet 殘響、lv 強度門檻（低於門檻不出聲）、hi 超過就退場、pr 發聲優先權、lp 低通、echo 回聲送出。
   sec：n 小節數、ch 和弦、dyn 力度漸變；form：每一輪的段落順序（輪流使用，配合種子亂數換織體）。
   新增曲目＝加一筆 D('名稱', {…})；gain 用來把整首響度調到和其他曲子一致。 */
(function (G) {
  'use strict';
  const M = G.audioMusic, T = M.theme, D = M.def;
  /* 樂器名稱 x 開頭＝錄音（對照表 samples.js，沒載到時自動用合成的替身），其他是 dsp.js 合成的：只剩碎玻璃沒有合適的錄音。曲子裡不用人聲 */
  const FD = { D: ['xDum', 1], d: ['xDum', .62], T: ['xTak', .8], t: ['xTak', .42], K: ['xKah', .8], k: ['xKah', .42] };                   // 框鼓
  const TK = { O: ['xTai', 1], o: ['xTai', .62], u: ['xTai', .36], R: ['xStk', .7], r: ['xStk', .35] };                     // 大鼓
  const BN = { R: ['xStk', .8], r: ['xStk', .4], W: ['xWood', .6, -5], w: ['xWood', .32, -5] };                             // 骨頭
  const SH = { x: ['xShk', .9], s: ['xShk', .42], T: ['xTam', .85], t: ['xTam', .42] };                                     // 沙鈴、鈴鼓
  const AN = { A: ['xAnv', .9], a: ['xAnv', .45], b: ['xAnv', .6, -5], c: ['xAnv', .4, 7], W: ['xWood', .9], w: ['xWood', .45] };        // 鐵砧、木魚
  /* 墊在底下的長音：弦樂在上、法國號在中低音，慢慢漲起來（原本是合成的合唱） */
  const choir = (st, hn, o, lp = 2200, hl) => ({ cho: { i: 'xPad', g: st, wet: .8, dry: .55, a: .4, r: .8, lp, pan: .12, ...o }, chn: { i: 'xHn', g: hn, wet: .8, dry: .55, a: .3, r: .7, lp: hl, pan: -.18, ...o } });   // lp、hl＝弦樂、法國號的高音收到哪裡：鼓少的曲子要收低，不然會蓋掉鼓皮那一下
  const quire = (b, o) => { b.pad('cho', { ...o, n: 3, lo: o.lo + 6, hi: o.hi + 4 }); b.pad('chn', { ...o, n: 2, lo: o.lo, hi: o.hi - 7 }); };
  /* 哪個地方用哪一首戰鬥曲；沒列到的照樓層用 battle1～3 */
  M.fight = { crypt: 'cryptBattle', fungal: 'fungalBattle' };
  /* 打贏的音樂：小怪三種輪流，首領自己一段。go＝真的要播，下一次換下一種 */
  const WIN = ['victory', 'victory2', 'victory3']; let won = Date.now() % 3; M.win = (boss, go) => { if (boss) return 'victoryBoss'; const w = WIN[won]; if (go) won = (won + 1) % 3; return w; };
  M.lord = { tombking: 'king', sporemother: 'mother' };   // 有自己首領曲的首領；其他首領用 boss
  const solo = { viol: 'xVln', low: 'xVc', flute: 'xFl', glass: 'xGls' };   // 主旋律：小提琴低八度時換大提琴
  /* 鼓組：平常輪播 g，段落最後一小節用 f（過門） */
  const groove = (b, p, S, o) => b.hit(p, b.last && S.f ? b.pick('f' + p, S.f) : S.g[b.i % S.g.length], o);

  /* ==================== 標題：莊嚴的 3/4 薩拉邦德 ==================== */
  D('title', {
    bpm: 58, m: 3, key: 62, sc: 'minor', gain: .622,
    parts: {
      lead: { i: 'xGls', g: .90, wet: .5, pr: 2 }, ping: { i: 'xGlk', g: .2, wet: .6, pan: .1 },
      org: { i: 'xOrgS', g: .23, wet: .45, pr: 2 }, ped: { i: 'xOrgS', g: .42, wet: .35, pr: 2 }, ...choir(.25, .33, { pr: 2 }),
      cel: { i: 'xGlk', g: .26, wet: .6, pan: .4, lv: .12, damp: 1, r: 1 }, harp: { i: 'xHarp', g: .42, wet: .4, pan: -.35, lv: .2, damp: 1, r: .8 }, ctr: { i: 'xVc', g: .36, wet: .45, pan: -.2, lv: .28 },
      cello: { i: 'xLow', g: .3, wet: .35, lv: .3, lp: 2400 }, str: { i: 'xPad', g: .16, wet: .5, lv: .42, pan: .15, lp: 3800 },
      bell: { i: 'xBell', g: .34, dry: .6, wet: .8, pr: 2 }, drum: { i: 'xDum', g: .6, wet: .35, lv: .62, kit: FD }, shim: { i: 'xRise', g: .13, wet: .7 }
    },
    sec: {
      I: { n: 4, ch: 'Dm|Dm|Bb/D|A/D', dyn: [.62, .85], cho: .7, ld: '_:3|_:3|10:2 8|9:3' },
      A: { ch: 'Dm|F|Gm|A|Dm|Bb|A7|Dm', dyn: [.85, .95], cel: 1, ld: T('a') },
      B: { ch: 'Dm|F/C|Gm/Bb|A|Dm/F|Bb|A7|Dm', dyn: [.9, 1], cho: .8, cel: 2, harp: 1, ld: T('a'), ct: '3:3|5:1.5 4:.5 3|1:2 4|2:3|3:2 5|8:1.5 7:.5 6|5:2 4|3:3' },
      C: { ch: 'F|C/E|Bb/D|F/C|Gm/Bb|Dm/A|Eh7/G|A', dyn: [.85, 1], cel: 1, harp: 2, str: 1, ld: T('b'), ct: '5:3|4:3|3:2 4|5:3|4:3|3:3|2:3|L,:3' },
      E: { ch: 'Dm|A/C#|Bb|C|F/A|Bb|Gm:1 A7:2|Dm', dyn: [.95, 1.1], cho: 1, str: 1, harp: 1, cel: 2, dr: 1, ld: T('c'), ct: '3:3|2:3|3:2 4|4:3|5:3|6:2 5|4 5:2|3:3' },
      V: { ch: 'Dm|Bbm/Db|Dm|Bbm|Gm|Eb|Asus4|A7', dyn: [.6, .85], q: 1, cho: .6, cel: 3, ld: '5:2 8|10:2 L|8:3|6:2 3|4 6 8|b9:2 6|5 8 9|L:3' },
      F: { ch: 'Dm|F/C|Gm/Bb|A|Dm/F|Bb|A7|D', dyn: [1, 1.12], cho: 1, str: 1, harp: 1, cel: 2, dr: 1, ld: T('a'), ct: '3:3|5:1.5 4:.5 3|1:2 4|2:3|3:2 5|8:1.5 7:.5 6|5:2 4|#3:3' },
      O: { n: 4, ch: 'Dm|Gm/D|Bb/D|Asus4/D', dyn: [.8, .55], cho: .6, cel: 1, ld: '_ 5:2|_ 6:2|_ 5 3|5:3' }
    },
    form: ['I A B C V E F O', 'A C B V F E O', 'I B V C A E F O'],
    bar(b) {
      const S = b.S, vi = b.pass && b.pick('who', [0, 1, 0]);                                                              // 第二輪起，主旋律偶爾交給提琴
      if (b.first) b.note('bell', 0, 50, 3, S.q ? .55 : .8); if (b.i === 4 && !S.q) b.note('bell', 0, 57, 3, .4); if (b.last && (!b.pass || b.pick('sh', [1, 0]))) b.rise('shim', .8);
      b.pad('org', { n: 4, lo: 55, hi: 75, v: S.q ? .75 : .9 }).low('ped', { lo: 38 }).low('cello', { lo: 38 });
      if (S.cho) quire(b, { n: 4, lo: 45, hi: 67, sw: 1, v: S.cho });
      if (S.str) b.pad('str', { n: 4, lo: 62, hi: 84, sw: 1, v: .9 });
      b.mel('lead', S.ld, vi ? { i: 'xVc', o: -1, orn: .2, v: .8 } : { orn: b.pass ? .22 : 0 }); if (!vi) b.mel('ping', S.ld, { v: .85 });
      if (S.ct) b.mel('ctr', S.ct, { o: vi ? 0 : -1, v: .9, i: vi ? 'xGls' : null });
      if (S.cel === 1 && b.i % 4 === 3) b.arp('cel', b.pick('cf', ['. . . . 2 3 4 5 6 7 8 9', '. . . . 9 8 7 6 5 4 3 2', '. . 3 5 4 6 5 7 6 8 7 9']), { st: .25, lo: 69, v: .6, ln: 1 });
      if (S.cel === 2) b.arp('cel', b.pick('cp', ['7 5 4 2 4 5', '3 5 7 8 7 5', '8 7 5 . 4 5', '2 4 5 7 5 4']), { lo: 62, v: .58, ln: 1 });
      if (S.cel === 3 && b.i % 2) b.arp('cel', '. . 5 7 8 10', { lo: 62, v: .5, ln: 1.5 });
      if (S.harp) b.arp('harp', S.harp === 2 ? '0 2 4 5 4 2' : b.pick('hp', ['0 . 2 3 4 .', '0 2 3 . 4 5', '0 . 3 . 5 4']), { bass: 38, v: .85, ln: 2 });
      if (S.dr) b.hit('drum', b.last ? 'D...d.d.D.d.' : 'D.......d...', { v: .8 });
    }
  });

  /* ==================== 據點：豎琴與提琴的大調版主題 ==================== */
  D('sanctum', {
    bpm: 72, m: 4, key: 65, sc: 'major', gain: .823,
    parts: {
      viol: { i: 'xVln', g: .66, wet: .32, pr: 2, pan: .08 }, flute: { i: 'xFl', g: .59, wet: .4, pr: 2, pan: .15 }, harp: { i: 'xHarp', g: .56, wet: .28, pan: -.25, pr: 2, damp: 1, r: .7 },
      str: { i: 'xPad', g: .17, wet: .4, pr: 2, lp: 2600 }, cho: { i: 'xHn', g: .2, wet: .7, dry: .5, lv: .38 }, lute: { i: 'xLut', g: .5, wet: .22, pan: .32, lv: .2 },
      bass: { i: 'xBass', g: .5, wet: .1, lv: .28 }, cel: { i: 'xGlk', g: .22, wet: .55, pan: .45, lv: .3 }, drum: { i: 'xDum', g: .5, wet: .2, lv: .68, kit: FD }, bell: { i: 'xBell', g: .13, dry: .5, wet: .8 }
    },
    sec: {
      I: { n: 4, ch: 'F|C/E|Bb/D|Csus4:2 C:2', dyn: [.7, .85], hp: 1 },
      A: { ch: 'F|C/E|Bb/D|Csus4:2 C:2|F/A|Dm|C7/G:2 C7:2|F', dyn: [.85, 1], ld: T('a', '4/4'), ct: '_:2 5:.5 6:.5 5|_:2 3:.5 4:.5 5|_:1 6 5 4|_:1 5:.5 4:.5 5 2|_:2 3:.5 4:.5 5|_:2 6:.5 5:.5 3|_:1 5 4 2|3:4' },
      B: { ch: 'Dm|Am|Bb|F/A|Gm|Bbm|F/C|C7', dyn: [.85, 1.05], cho: 1, ld: '8:1.5 7:.5 6:2|7:1.5 6:.5 5:2|6 5 4 6|5:3 3|4:1.5 3:.5 2 4|b6:1.5 5:.5 4:2|3 5 8:2|7:3 5', ct: '_:2 3 5|_:2 3 5|4:2 8:2|_ 3 5:2|_:2 4 6|_:2 b6:2|5:2 3:2|2:2 4:2' },
      C: { ch: 'Bb|F/A|Gm7|F|Bb|C|Dm:2 C/E:2|F', dyn: [.8, .95], lu: '4 5:.5 6:.5 8:2|5 6:.5 5:.5 3:2|2 3:.5 4:.5 6:2|5:4|4 5:.5 6:.5 8:2|9 8:.5 7:.5 9:2|10 8 7 9|8:4', q: 1 },
      E: { ch: 'F|C/E|Dm|C|F/A|Dm|Gm7:2 C7:2|F', dyn: [.95, 1.1], cho: 1, dr: 1, ld: T('c', '4/4'), ct: '_:2 5 3|5:4|_:2 3 1|2:4|_:2 3 5|6:4|4:2 4:2|3:4' },
      H: { ch: 'Dm|Am/C|Gm/Bb|A|Dm/F|Bb|A7|Dm', dyn: [.75, .92], q: 1, ld: '3:3 6|5:1.5 4:.5 3:2|2:3 4|3:4|3:3 6|8:1.5 7:.5 6:2|#5:3 7|6:4', ct: '_:4|_:4|_:4|_:2 #5 7|_:4|_:4|_:4|_:2 3 6' },
      O: { n: 4, ch: 'Bb|F/A|C7/G:2 C7:2|F', dyn: [.8, .65], hp: 1, ld: '_:4|5:3 8|7:1.5 6:.5 5:2|3:4' }
    },
    form: ['I A B C E H A O', 'A C B E C H A O', 'B A C H E B A O'],
    bar(b) {
      const S = b.S, fl = b.pick('who', [0, 1]), L = fl ? 'flute' : 'viol', O = fl ? 0 : -1;
      b.arp('harp', b.pick('hp', ['0 2 4 5 7 5 4 2', '0 2 3 4 5 4 3 2', '0 3 2 4 3 5 4 2', '0 2 4 3 5 4 6 4']), { bass: 41, v: S.q ? .7 : .82, ln: 2, acc: 4 });
      if (b.last && b.n > 4) b.arp('harp', '6 7 8 9 10 11', { st: .25, from: 2.5, bass: 41, v: .6, ln: 2 });
      b.pad('str', { n: 4, lo: 53, hi: 74, sw: 1, v: .9 });
      if (S.cho) b.pad('cho', { n: 4, lo: 53, hi: 74, sw: 1, v: .9 });
      if (S.ld) b.mel(L, S.ld, { o: O, orn: b.pass || b.occ ? .25 : 0, v: S.q ? .8 : 1 });
      if (S.lu) { b.mel('lute', S.lu, { v: 1, leg: 1.6 }); b.mel(L, S.lu, { o: O, v: .55, leg: 1 }); }
      if (S.ct) b.mel('lute', S.ct, { o: fl ? -1 : 0, v: .75, leg: 1.6 });
      b.bass('bass', b.pick('bs', ['r---f-r-', 'r---o-f-', 'r-----f-']), { lo: 29, v: .8 });
      if (b.i % 4 === 3) b.arp('cel', b.pick('ce', ['. 5 7 8 10 . . .', '. . 9 8 7 5 . .', '. 7 . 9 . 11 . .']), { lo: 65, v: .6, ln: 1.5 });
      if (S.dr || b.pass) b.hit('drum', b.pick('dr', ['d.....k.d..k..k.', 'd...k...d.k.k...', 'd..k..k.d...k.k.']), { v: .7 });
      if (b.first) b.note('bell', 0, 53, 4, .6);
    }
  });

  /* ==================== 地窖：低沉、鐘聲、稀疏的動機碎片 ==================== */
  D('crypt', {
    bpm: 54, m: 4, key: 60, sc: 'minor', gain: .647, echo: [.833, .42, 2200],
    parts: {
      dron: { i: 'xLow', g: .43, wet: .3, pr: 2, lp: 1100, a: 1.2, r: 1.8 }, ...choir(.25, .36, { lv: .2, pr: 2 }, 1000, 1100), viol: { i: 'xVln', g: .73, wet: .42, pr: 2, pan: -.1 },
      glass: { i: 'xGls', g: .50, dry: .6, wet: .9, pr: 2, pan: .2 }, bell: { i: 'xBell', g: .33, dry: .55, wet: .9, pr: 2 }, harp: { i: 'xHarp', g: .46, wet: .4, pan: .35, echo: .4, lv: .12 },
      drum: { i: 'xDum', g: .74, wet: .35, lv: .38, kit: FD }, ost: { i: 'xPiz', g: .5, wet: .25, lv: .46, pan: -.2 }, tick: { i: 'xStk', g: .3, wet: .5, lv: .42, pan: .5, kit: TK }, low: { i: 'xTrem', g: .22, wet: .3, lv: .62, lp: 1500 }, shim: { i: 'xRise', g: .05, wet: .8, lv: .1 }
    },
    sec: {
      I: { n: 4, ch: 'Cm|Cm|Db/C|Cm', dyn: [.95, 1], bl: 1 },
      A: { ch: 'Cm|Eb/Bb|Ab|Ab|Cm|Ab|G7|Cm', dyn: [.85, 1], bl: 1, vl: '5,:3 1|7,:1.5 6,:.5 5,:2|_:4|_:4|5,:3 1|3:1.5 2:.5 1:2|L,:2 2:2|1:4', gl: '_:4|_:4|_ 10:2 8|_ 12:2 _|_:4|_:4|_:4|_:2 5:2' },
      B: { ch: 'Ab|Eb/G|Fm|Cm/Eb|Db|Ab/C|G7sus4|G7', dyn: [.8, 1], cho: 1, gl: '8:3 10|7:3 5|8:2 6:2|5:4|6:2 4:2|5 6 3:2|4:2 5:2|L:4', hp: 1 },
      C: { ch: 'Cm|G/B|Gm/Bb|F/A|Ab|Cm/G|Fm|G', dyn: [.85, 1.05], cho: 1, bl: 2, vl: '5:2 8 9|9:3 L|9:2 7 8|8:3 #6|8:2 7 6|5:4|6:2 5 4|5:2 L,:2', hp: 2 },
      V: { ch: 'Cm|Fm/C|Cm|Cm|Db/C|Db/C|Cm|Cm', dyn: [.6, .8], bl: 1, gl: '5:4|6 4:3|5 6 7:2|8:3 5|b9:4|6:4|5:4|_:4', q: 1 },
      E: { ch: 'Cm|Ab|Fm|G|Cm|Bbm/Db|G7/D|Cm', dyn: [.9, 1.05], cho: 1, bl: 2, hp: 2, vl: '5,:2 1 2|3:2 1:2|4:1.5 3:.5 1:2|2:4|3:2 5 4|b2:3 4|4:2 2 L,|1:4', gl: '_:4|_:2 10 8|_:4|_:2 9 L|_:4|_:4|_:4|_:2 12 8' }
    },
    form: ['I A B V C E', 'A C V B E', 'I B E V A C'],
    bar(b) {
      const S = b.S;
      b.low('dron', { lo: 36, fif: S.q || b.ch[0].c.s === 'Cm', v: 1, sw: 1 }).low('low', { lo: 48, v: 1, sw: 1 });
      if (S.bl && b.i % 4 === 0) b.note('bell', 0, S.bl === 2 ? 48 : 43, 4, b.first ? .95 : .6); if (S.bl === 1 && b.i % 4 === 2 && b.r.chance(.5)) b.note('bell', 2, 55, 4, .3);
      if (S.cho) quire(b, { n: 4, lo: 43, hi: 65, sw: 1, v: .95 });
      if (S.vl) b.mel('viol', S.vl, { orn: b.pass || b.occ ? .2 : 0 });
      if (S.gl) b.mel('glass', S.gl, { orn: b.pass ? .15 : 0, v: .95 });
      if (S.hp === 1 || !S.hp && b.r.chance(.4)) b.arp('harp', b.pick('hh', ['. . 4 . . . 6 .', '. 5 . . 3 . . .', '. . . 7 . . 5 .']), { lo: 60, v: .65, ln: 2 });
      if (S.hp === 2) b.arp('harp', b.pick('h2', ['0 . 2 . 4 . 3 .', '0 . 3 . 2 . 5 .', '0 . . 2 . 4 . .']), { bass: 48, v: .7, ln: 2 });
      b.hit('drum', b.pick('dr', ['D.....d.......k.', 'D.....d.....k...', 'D..d......k.....']), { v: .85 });
      b.hit('tick', b.pick('tk', ['......r.....r.r.', '....r.......rr..', '..........r...r.'])); b.arp('ost', b.pick('os', ['0 . 0 2 . 0 1 .', '0 . 2 . 0 . 1 2', '0 0 . 2 . 1 . 0']), { bass: 36, v: .75, ln: .5 });
      if (b.last) b.rise('shim', .7);
    }
  });

  /* ==================== 蕈菇溶洞：全音階、水泡撥弦、3+3+2 ==================== */
  D('fungal', {
    bpm: 88, m: 4, key: 60, sc: 'whole', gain: .830, echo: [.511, .45, 3000], swing: .04,
    parts: {
      bub: { i: 'xMar', g: .42, wet: .25, echo: .4, pan: -.25, pr: 2 }, kal: { i: 'xKal', g: .58, wet: .3, echo: .25, pan: .3, lv: .16 }, pad: { i: 'xGls', g: .25, wet: .55, pr: 2 }, flute: { i: 'xFl', g: .69, wet: .45, pr: 2, pan: .08, echo: .12 },
      ...choir(.145, .2, { lv: .38 }, 1500), bass: { i: 'xPiz', g: .62, wet: .16, lv: .28 }, drum: { i: 'xDum', g: .47, wet: .25, lv: .38, kit: FD }, wood: { i: 'xWood', g: .26, wet: .35, lv: .44, pan: .45, kit: AN }, shk: { i: 'xShk', g: .22, wet: .2, lv: .55, pan: -.4, kit: SH }, cel: { i: 'xGlk', g: .22, wet: .5, echo: .4, pan: .5, lv: .34 }
    },
    sec: {
      I: { n: 4, ch: 'Cwt|Cwt|Bbwt|Dwt', dyn: [.65, .85], sp: 1 },
      A: { ch: 'Cwt|Cwt|Ewt|Dwt|Cwt|Cwt|Bbwt|Cwt', dyn: [.85, 1], fl: '4:3 7|6:1.5 5:.5 4:2|3:3 5|4:4|4:3 7|9:1.5 8:.5 7:2|6:3 8|7:4' },
      B: { ch: 'Dbwt|Ebwt|Dbwt|Bwt|Dbwt|Ebwt|Fwt|Gwt', key: 61, dyn: [.85, 1.05], kl: '1:.75 3:.75 5:.5 4:1 _|3:.75 5:.75 7:.5 6:1 _|5:.75 4:.75 3:.5 1:1 _|6,:.75 1:.75 2:.5 4:1 _|1:.75 3:.75 5:.5 7:1 _|8:.75 7:.75 5:.5 6:1 _|7:.75 6:.75 4:.5 5:1 _|3:.75 5:.75 4:.5 2:1 _', cho: 1 },
      C: { ch: 'CM7|D/C|CM7|D/C|Bm7|Em7|Am7|D', sc: 'lydian', dyn: [.8, 1], lyd: 1, cho: 1, fl: '5:2 7 8|6:3 4|5:2 3:2|4:4|7:2 9:2|8 7 5:2|6:2 8:2|9:4' },
      V: { ch: 'F#wt|F#wt|Ewt|Ewt|Dwt|Dwt|Cwt|Abwt', dyn: [.6, .85], sp: 1, fl: '_:4|7:1.5 4:.5 _:2|_:4|6:1.5 3:.5 _:2|_:4|5:1.5 2:.5 _:2|_:2 3 4|5:4' },
      E: { ch: 'Cwt|Dwt|Ewt|F#wt|Abwt|Ewt|Dwt|Cwt', dyn: [.95, 1.1], cho: 1, fl: '1:.75 2:.75 3:.5 4:2|2:.75 3:.75 4:.5 5:2|3:.75 4:.75 5:.5 6:2|4:.75 5:.75 6:.5 7:2|8:3 7|6:1.5 5:.5 4:2|3:1.5 5:.5 4:2|1:4', kl: '7:.75 6:.75 5:.5 4 _|8:.75 7:.75 6:.5 5 _|9:.75 8:.75 7:.5 6 _|10:.75 9:.75 8:.5 7 _|_:4|9:.75 8:.75 7:.5 5 _|_:4|7:.75 5:.75 3:.5 1 _' }
    },
    form: ['I A B C V E A C', 'A C B V E B C A', 'V A E C B A V C'],
    bar(b) {
      const S = b.S;
      b.pad('pad', { n: 3, lo: 58, hi: 78, v: .9, sw: 1 });
      if (S.sp) b.arp('bub', b.pick('b0', ['0 . . 3 . . 5 .', '. 2 . . 6 . . 4', '0 . . . 5 . . 7']), { lo: 60, v: .8, ln: .5 });
      else b.arp('bub', b.pick('b1', ['0 . 2 3 . 1 . 4', '0 2 . 4 1 . 3 .', '0 . 3 1 . 4 2 .', '0 3 . 2 . 5 . 3']), { lo: 60, v: .8, ln: .5, acc: 3 });
      if (S.kl) b.mel('kal', S.kl, { o: 1, v: .9 }); else b.arp('kal', b.pick('ka', ['. . 4 . . 6 . 5', '. 3 . 5 . . 7 .', '. . 5 . 7 . 6 .']), { lo: 67, v: .6, ln: 1, drop: .15 });
      if (S.fl) b.mel('flute', S.fl, { o: S.lyd ? 0 : 1, orn: b.pass ? .2 : 0, v: .9 });
      if (S.cho) quire(b, { n: 4, lo: 55, hi: 76, sw: 1 });
      b.bass('bass', S.sp ? 'r-----..' : b.pick('ba', ['r-.r-.t.', 'r..r..o.', 'r-.t-.r.']), { lo: 36, v: .9 });
      groove(b, 'drum', { g: b.pick('dg', [['D..k..t.k.D..k..', 'D..k..t.k.D.t...'], ['D.....t..kD...k.', 'D..k..t...D..kt.']]), f: ['D..k..t.D.t.ktkt', 'D.k.t.k.D.kkt.t.'] }, { v: .85 });
      b.hit('wood', b.pick('wd', ['..w...w...w..w..', 'w.....w..w......', '...w..w.....w.w.'])); b.hit('shk', 'x.s.x.s.x.s.x.ss');
      if (b.i % 2) b.arp('cel', b.pick('ce', ['. . . 7 . 9 . .', '. . 10 . 8 . . .', '. 6 . . . . 9 .']), { lo: 67, v: .55, ln: 1 });
    }
  });

  /* ==================== 餘燼鑄所：機械節奏、鐵砧、低音銅管 ==================== */
  D('foundry', {
    bpm: 100, m: 4, key: 52, sc: 'phryg', gain: .681,
    parts: {
      low: { i: 'xLow', g: .38, wet: .2, pr: 2, lp: 1000 }, br: { i: 'xBra', g: .67, wet: .32, pr: 2, cut: [420, 1900, 700], pan: -.08 }, anv: { i: 'xAnv', g: .3, wet: .4, pan: .38, lv: .08, pr: 2, kit: AN }, anf: { i: 'xAnv', g: .16, dry: .3, wet: .9, pan: -.5, hi: .5, kit: AN },
      ost: { i: 'xOst', g: .5, wet: .16, lv: .34, pan: -.18 }, bass: { i: 'xBass', g: .6, wet: .08, lv: .28 }, mach: { i: 'xTai', g: .55, wet: .2, lv: .36, pr: 2, kit: TK }, stm: { i: 'xShk', g: .2, wet: .2, lv: .32, pan: -.42, kit: SH }, cho: { i: 'xBrs', g: .37, wet: .5, lv: .5 }, cel: { i: 'xGlk', g: .2, wet: .5, pan: .5, lv: .18 }, str: { i: 'xTrem', g: .17, wet: .4, lv: .44, lp: 3000 }, bell: { i: 'xBell', g: .20, dry: .6, wet: .7 }
    },
    sec: {
      I: { n: 4, ch: 'Em|Em|F/E|Em', dyn: [.92, 1], sp: 1 },
      A: { ch: 'Em|G|Am|Em/B|Em|C|Dm|Em', dyn: [.9, 1], br: '5,:3 1|7,:1.5 6,:.5 5,:2|4,:3 6,|5,:4|5,:3 1|3:1.5 2:.5 1:2|7,:2 2:2|1:4' },
      B: { ch: 'F|Em|F|G|Am|F|Dm|Em', dyn: [.9, 1.05], str: 1, br: '4,:2 6,:2|5,:4|6,:2 2:2|7,:3 1|4:2 3 1|2:1.5 1:.5 6,:2|4,:2 2:2|1:4' },
      C: { ch: 'Em|Em|Em|Em|G|G|F|F', dyn: [.85, 1], sp: 2, br: '_:4|_:2 1:.5 1:.5 2|_:4|_:2 3:.5 2:.5 1|_:4|_:2 3:.5 3:.5 5|_:4|4:1.5 3:.5 2:2' },
      E: { ch: 'Em|F|G|Am|Bb|Am|F|Em', dyn: [.85, 1.12], str: 1, cho: 1, br: '1:1.5 1:.5 1:2|2:1.5 2:.5 2:2|3:1.5 3:.5 3:2|4:1.5 4:.5 4:2|b5:3 4|4:1.5 3:.5 1:2|2:2 4:2|1:4' }
    },
    form: ['I A B C E A B', 'A C B E C A', 'I C A E B A'],
    bar(b) {
      const S = b.S;
      b.low('low', { lo: 28, oct: 1.7, v: .55 });
      if (S.br) b.mel('br', S.br, { v: 1, par: b.pick('pf', [[], [-12], [7]]), dv: .55, leg: .92 }); else if (b.i === 2) b.note('br', 0, 40, 6, .6);
      if (b.first) b.toll('bell', 40, 0, .7);
      b.hit('anv', b.pick('an', ['A..a..a...b...a.', 'A..a..b.a..a..b.', 'A.....a..b..a...', 'A..b..a.A..b....'])); b.hit('anf', b.i % 2 ? '....c.......a...' : 'a.......c.......');
      if (S.sp !== 1) {
        const o = b.pick('os', ['0 0 1 0 0 2 0 0 1 0 0 2 0 1 0 2', '0 . 0 1 0 . 2 0 . 0 1 0 2 . 1 .', '0 0 2 0 0 3 0 0 2 0 0 3 0 2 3 2']);
        b.arp('ost', o, { st: .25, bass: 40, v: .85, ln: .2, acc: 3 }); b.bass('bass', b.pick('bs', ['r.r.r.f.', 'r..r..r.', 'r.rr..f.']), { lo: 28 });
      }
      groove(b, 'mach', { g: b.pick('mg', [['O.....o.O.o.....', 'O.....o.O.o...r.'], ['O..o..o.O..o..r.', 'O..o..o.O.o.o...'], ['O...R...o.O.R...', 'O...R..oo.O.R.r.']]), f: ['O..o..O.o.O.oooo', 'O.R.O.R.O.o.o.o.'] });
      b.hit('stm', b.pick('st', ['s.x.s.x.s.x.s.xs', '..x...x...x...x.', 'x.ssx.ssx.ssx.ss'])); if (S.str) b.pad('str', { n: 3, lo: 59, hi: 79, sw: 1 });
      if (S.cho) for (const t of [0, 1.5]) b.note('cho', t, b.rung(b.ch[0].c, 47, 1), .5, .9), b.note('cho', t, b.rung(b.ch[0].c, 47, 0), .5, .8);
      if (b.i % 2) b.arp('cel', b.pick('ce', ['. . . 6 . . 7 .', '. 8 . . 6 . . .', '. . 7 8 . . . 9']), { lo: 64, v: .5, ln: 1 });
    }
  });

  /* ==================== 霜封迴廊：多利亞聖歌、平行五度、高音玻璃 ==================== */
  D('frost', {
    bpm: 54, m: 4, key: 57, sc: 'dorian', gain: .638, echo: [.555, .5, 5000],
    parts: {
      chant: { i: 'xPad', g: .53, dry: .7, wet: .75, pr: 2, a: .16, r: .5 }, hi: { i: 'xGls', g: .34, dry: .6, wet: .9, pr: 2, pan: .2 }, sop: { i: 'xVln', g: .175, dry: .5, wet: 1, lv: .34, pan: -.15, a: .25, r: .7, lp: 2400 }, soh: { i: 'xHn', g: .165, dry: .5, wet: 1, lv: .34, pan: .2, a: .2, r: .6 }, cel: { i: 'xGlk', g: .3, wet: .5, echo: .45, pan: .4, lv: .1 }, harp: { i: 'xHarp', g: .4, wet: .45, pan: -.35, lv: .26, damp: 1, r: .9 },
      org: { i: 'xOrgS', g: .20, wet: .5, pr: 2 }, ped: { i: 'xOrgS', g: .34, wet: .3, lv: .22 }, str: { i: 'xPad', g: .16, wet: .5, lv: .4, lp: 4500, pan: .1 }, drum: { i: 'xDum', g: .51, wet: .5, lv: .45, kit: FD }, bell: { i: 'xBell', g: .17, dry: .5, wet: .9, pan: -.3, pr: 2 }, shim: { i: 'xRise', g: .06, wet: .9 }
    },
    sec: {
      I: { n: 4, ch: 'A5|A5|G5|A5', dyn: [.85, .95], hi: '12:4|12:2 11:2|9:4|8:4' },
      A: { ch: 'A5|Em/G|D5|A5|A5|Am/C|Em|A5', dyn: [.85, 1], ct: '5:1.5 4:.5 5 8|7 6 5:2|4 5 6 4|5:4|5 8 9 8|10:1.5 9:.5 8:2|7 8 9 7|8:4', hi: '_:4|_:4|_:4|12 11 9:2|_:4|_:4|_:4|_ 12 15:2' },
      B: { ch: 'Am|Em|D|G|Am|C|G/B|Am', dyn: [.85, 1.05], cel: 1, ct: '1:2 3 4|5:3 4|6 5 4:2|2:4|3:2 5 4|3:1.5 4:.5 5:2|2 4 3 2|1:4', hi: '8:4|7:4|6:4|9:4|8:4|10:4|9:4|8:4' },
      C: { ch: 'F|G|Am|Am|F|G|A5|A5', dyn: [.85, 1.1], cel: 1, hp: 1, ct: '8:2 10:2|9:2 7:2|8:1.5 9:.5 10:2|8:4|10:2 8:2|11:2 9:2|12:3 11|8:4', hi: '_:4|_:4|_:2 15:2|12:4|_:4|_:4|_:4|15:2 12:2' },
      V: { ch: 'A5|A5|Bm/A|A5|G/A|G/A|A5|A5', dyn: [.55, .75], q: 1, hi: '12:3 11|9:4|13:3 11|12:4|11:3 9|7:4|8:4|_:4' },
      E: { ch: 'Am|Em/G|F|G|C/E|Am/C|Bm:2 Em:2|Am', dyn: [.95, 1.12], cel: 1, hp: 1, par: [-5, -12], ct: T('c', '4/4').replace('L', '7'), hi: '12:4|9:4|10:4|11:4|_:4|_:4|_:4|15:4' }
    },
    form: ['I A B V C E A', 'A V C B E', 'I B C V A E B'],
    bar(b) {
      const S = b.S, c = b.ch[0].c;
      if (S.ct) { b.mel('chant', S.ct, { par: S.par || [7, -12], dv: .62, leg: 1.04, ph: 4 }); if (b.S.name !== 'A' || b.occ) b.mel('sop', S.ct, { o: 1, leg: 1.04, v: .9 }).mel('soh', S.ct, { leg: 1.04, v: .9 }); }
      b.mel('hi', S.hi, { o: 1, v: .85, orn: b.pass ? .15 : 0 }); b.pad('org', { n: 3, lo: 57, hi: 76, v: .8 }).low('ped', { lo: 33, fif: 1 });
      if (S.cel) b.arp('cel', b.pick('ce', ['4 . 7 . 5 . . 8', '. 5 . 8 . 7 . 4', '7 . 5 4 . . 8 .']), { lo: 69, v: .6, ln: 1.5 }); else if (b.i % 2) b.arp('cel', '. . . 7 . 9 . .', { lo: 69, v: .5, ln: 2 });
      b.arp('harp', b.pick('hp', ['0 . 2 . 3 . 2 .', '0 2 3 5 . . . .', '0 . 3 . 5 . 4 .']), { bass: 45, v: .72, ln: 2 }); if (!S.q) b.pad('str', { n: 4, lo: 64, hi: 86, sw: 1 });
      b.hit('drum', b.pick('dr', ['D.......d.......', 'D.....k.d.......', 'D.......d...d...']), { v: .8 }); if (b.first || b.i === 4) b.note('bell', 0, b.first ? 57 : 64, 4, b.first ? .8 : .45); if (S.q && b.i % 2) b.note('bell', 2, 69 + c.r % 5, 4, .3); if (b.last) b.rise('shim', .7);
    }
  });

  /* ==================== 倒懸聖堂：管風琴、三度關係的不協和聖詠、托卡塔 ==================== */
  D('cathedral', {
    bpm: 66, m: 4, key: 60, sc: 'minor', gain: .697,
    parts: {
      ped: { i: 'xOrgF', g: .5, wet: .35, pr: 2, lp: 2600 }, man: { i: 'xOrgS', g: .16, wet: .5, pr: 2 }, full: { i: 'xOrgF', g: .11, wet: .5, lv: .34, pr: 2, lp: 5000 }, toc: { i: 'xOrgS', g: .35, wet: .35, lv: .38, a: .012, r: .1, pan: .15 }, ...choir(.15, .2, { lv: .16, pr: 2 }), glass: { i: 'xGls', g: .81, dry: .65, wet: .75, pr: 2, pan: .15 },
      str: { i: 'xTrem', g: .14, wet: .4, lv: .42, lp: 3500 }, timp: { i: 'xTimp', g: .55, wet: .35, lv: .46, pr: 2 }, bell: { i: 'xBell', g: .39, dry: .6, wet: .9, pr: 2 }, brs: { i: 'xBra', g: .34, wet: .45, lv: .6, cut: [350, 1700, 700] }, shim: { i: 'xRise', g: .12, wet: .8 }
    },
    sec: {
      I: { n: 4, ch: 'Cm|Abm/B|Cm|G7b9', dyn: [.7, .9], gl: '_:4|10:4|8:4|6:2 5:2' },
      A: { ch: 'Cm/G:3 Cm:1|Eb/Bb:2 Cm/G:2|Fm:3 Dh7/Ab:1|Gsus4:2 G:2|Eb/G:3 Ab/C:1|Abm/Eb:2 F#dim7/C:2|G/B:3 G7/D:1|Cm', dyn: [.9, 1], cant: '5,:3 1|7,:1.5 6,:.5 5,:2|4,:3 6,|5,:4|5,:3 1|3:1.5 2:.5 1:2|L,:3 2|1:4', gl: '_:4|_:2 10 8|_:4|9:2 L:2|_:4|b8:2 #11:2|_:4|12:4' },
      B: { ch: 'Cm|Abm/B|Em|Cm/Eb|Abm|Em/G|Cm/G|G7b9', dyn: [.8, 1.1], cho: 1, gl: '5:4|6:4|L:4|8:4|10:4|L:4|8:4|6:2 5:2' },
      C: { ch: 'Cm|Cm|Fm/C|Cm|Db/C|Cm|G7/C|Cm', dyn: [.9, 1.05], toc: 1, cant: '1:4|1:4|1:4|1:4|1:4|1:4|1:4|1:4' },
      V: { ch: 'Eb|Bb/D|Ab/C|Eb/Bb|Fm/Ab|Cm/G|Dh7/F|G', dyn: [.6, .85], q: 1, cho: 1, gl: T('b', '4/4') },
      E: { ch: 'Cm|G/B|Ab|Bb|Eb/G|Ab|Fm:1 G7:3|Cm', dyn: [1, 1.12], cho: 1, toc: 2, gl: T('c', '4/4'), br: 1 },
      F: { ch: 'Cm|F#dim7|Cm/G|F#dim7|Fm|Db|Dh7|G7', dyn: [.8, 1.1], cho: 1, toc: 2, gl: '8:3 5|10:4|10:3 8|#11:4|11:2 10 8|b9:3 8|6:2 4 6|5:4' }
    },
    form: ['I A B V C E F', 'A V F C B E', 'I B C V A F E'],
    bar(b) {
      const S = b.S;
      if (S.cant) b.mel('ped', S.cant, { o: -1, v: .95, leg: 1 }); else b.low('ped', { lo: 36, v: S.q ? .6 : .85 });
      b.pad('man', { n: 4, lo: 55, hi: 76, v: S.q ? .8 : 1 }); if (!S.q) b.pad('full', { n: 4, lo: 55, hi: 79, v: .9 });
      if (S.cho) quire(b, { n: 4, lo: 48, hi: 70, sw: 1 }); if (S.gl) b.mel('glass', S.gl, { v: S.q ? 1 : .85, orn: b.pass ? .15 : 0 });
      if (S.toc) b.arp('toc', b.pick('tc', ['4 3 2 3 4 3 5 4 6 5 4 5 4 3 2 1', '3 4 5 6 5 4 3 4 5 6 7 6 5 4 3 2', '2 5 3 6 4 7 5 8 6 7 5 6 4 5 3 4', '6 5 4 6 5 4 3 5 4 3 2 4 3 2 1 3']), { st: .25, lo: 60, v: .85, ln: .24, acc: 4 });
      if (!S.q) { b.pad('str', { n: 3, lo: 63, hi: 84, sw: 1 }); const c = b.ch[0].c, t = 36 + (c.b + 12 - 0) % 12; b.note('timp', 0, t < 38 ? t + 12 : t, 1, .9); if (b.last) for (let k = 0; k < 8; k++) b.note('timp', 2 + k * .25, 43, .3, .35 + k * .07); else if (b.i % 2) b.note('timp', 3, t < 38 ? t + 12 : t, 1, .55); }
      if (S.br) b.mel('brs', T('c', '4/4'), { o: -1, v: .9 }); if (b.first) b.note('bell', 0, 48, 4, .9); if (S.q && b.i % 2 === 0) b.note('bell', 0, 60, 4, .35); if (b.last && b.pick('sh', [1, 0])) b.rise('shim', .8);
    }
  });

  /* ==================== 血玫瑰庭園：華麗帶毒的大鍵琴圓舞曲 ==================== */
  D('garden', {
    bpm: 138, m: 3, key: 67, sc: 'minor', gain: .772,
    parts: {
      hR: { i: 'xHps', g: .63, wet: .2, pan: .16, pr: 2, damp: 1, r: .16 }, hL: { i: 'xHps', g: .34, wet: .16, pan: -.2, lv: .12, damp: 1, r: .1 }, pad: { i: 'xPad', g: .17, wet: .42, pr: 2, lp: 2800 }, bass: { i: 'xPiz', g: .62, wet: .15, lv: .26 }, viol: { i: 'xVc', g: .48, wet: .3, lv: .34, pan: .3 },
      cel: { i: 'xGlk', g: .22, wet: .5, lv: .3, pan: .5 }, tamb: { i: 'xTam', g: .2, wet: .2, lv: .4, pan: .42, kit: SH }, drum: { i: 'xDum', g: .45, wet: .2, lv: .38, kit: FD }, cho: { i: 'xHn', g: .17, dry: .6, wet: .8, lv: .5 }, str: { i: 'xOst', g: .34, wet: .2, lv: .44, pan: -.3 }, glass: { i: 'xGls', g: .3, wet: .7, hi: .42, pan: -.1 }, bell: { i: 'xBell', g: .14, wet: .8, dry: .5 }
    },
    sec: {
      A: { n: 16, ch: 'Gm|Bb|Cm|D|Gm|Eb|D7|Gm|Gm|Bb/F|Cm/Eb|D|Gm/Bb|Eb|D7|Gm', dyn: [.9, 1], ld: '5m:2 8|7:1.5 6:.5 5|4m:2 6|5t:3|5m:2 8|10:1.5 9:.5 8|L:2 9|8:3|5:.5 4:.5 5:.5 6:.5 7:.5 8:.5|7:.5 6:.5 5:.5 4:.5 3:.5 5:.5|4:.5 5:.5 6:.5 8:.5 6:.5 4:.5|5:.5 #4:.5 5:2|5:.5 6:.5 7:.5 8:.5 9:.5 10:.5|10:.5 9:.5 8:.5 7:.5 6:.5 8:.5|L:.5 8:.5 9:.5 L:.5 5:.5 L:.5|8:3', ct: '3:3|5:2 3|1:3|L,:3|3:3|3:2 1|2:3|3:3|3:3|5:3|4:3|2:3|3:3|3:3|2:3|1:3' },
      B: { n: 16, ch: 'Gm|Cm|F7|Bb|Eb|Ah7|D7|Gm|Gm|Cm|F7|Bb|Eb|Ah7|D7|Gm', dyn: [.9, 1.05], ld: '12:2 10|11:1.5 10:.5 8|11:2 9|10:1.5 9:.5 7|10:2 8|9:1.5 8:.5 6|9:2 L|8:3|12:.5 11:.5 10:.5 9:.5 8:.5 10:.5|11:.5 10:.5 9:.5 8:.5 6:.5 8:.5|11:.5 10:.5 9:.5 8:.5 7:.5 9:.5|10:.5 9:.5 8:.5 7:.5 5:.5 7:.5|10:.5 9:.5 8:.5 7:.5 6:.5 8:.5|9:.5 8:.5 7:.5 6:.5 4:.5 6:.5|5:.5 L:.5 9:.5 11:.5 9:.5 L:.5|8:3', ct: '5:3|4:3|4:3|3:3|3:3|2:3|2:3|1:3|3:2 5|6:2 4|4:2 2|3:3|1:2 3|2:3|L,:2 2|1:3' },
      C: { n: 16, ch: 'Gm|D/F#|F|C/E|Eb|Gm/D|C#dim7|D7|Gm|D/F#|F|C/E|Eb|Gm/D|C#dim7|D7', dyn: [.8, 1.05], ld: '8 L 8|9:2 5|9 8 9|8:2 4|8 L 8|10:2 8|#11:2 10|9 L 5|10 9 10|12:2 9|11 10 9|8:2 #6|8:.5 7:.5 6 8|5:.5 6:.5 7 10|#11:1.5 10:.5 9|L:1 9 11', ct: '_:3|5:3|_:3|4:3|_:3|3:3|_:3|2:3|5:3|5:3|4:3|4:3|3:3|3:3|b5:3|4:2 2', poi: 1 },
      E: { n: 16, ch: 'G|D/F#|C/E|G/D|G/B|Em|D7|G|Eb|Bb/D|Cm|G/B|Am|Cm/Eb|G/D|D7', sc: 'major', dyn: [.85, 1], ld: '5:2 8|7:1.5 6:.5 5|4:2 6|5t:3|5:2 8|10:1.5 9:.5 8|7:2 9|8:3|8:2 b10|b7:1.5 8:.5 9|11:2 b10|12:2 10|11:2 9|b13:1.5 12:.5 11|10:2 8|9t:3', ct: '3:3|2:3|1:3|1:3|5:3|3:3|4:3|3:3|b3:3|b3:3|4:3|5:3|4:3|4:3|3:3|2:3', mus: 1 },
      K: { n: 8, ch: 'Gm|Gm|D7|D7|Eb|Cm|D7sus4|D7', dyn: [.7, 1], ld: '_:3|_ 8:.5 9:.5 10:.5 8:.5|_:3|_ 9:.5 8:.5 L:.5 9:.5|_:3|_ 10:.5 9:.5 8:.5 6:.5|5:3|5t:3', ct: '5:3|5:3|4:3|4:3|3:3|4:3|5:3|L,:3' }
    },
    form: ['A B C E K A B C', 'B A E C K B A E', 'A C B K E A C B'],
    bar(b) {
      const S = b.S, lo = b.occ && b.pick('oc', [0, 1]);
      b.mel('hR', S.ld, { o: lo ? -1 : 0, orn: b.pass || b.occ ? .16 : 0, dbl: S.mus ? [-2] : null, dv: .55 });
      const c = b.ch[0].c, w = b.pick('lh', [0, 1, 2]), B0 = 43 + ((c.b - 43) % 12 + 12) % 12, r = k => b.rung(c, 55, k);
      b.note('hL', 0, B0, .9, .95); if (w === 0) for (const t of [1, 2]) for (const k of [0, 1, 2]) b.note('hL', t, r(k), .5, .55); else if (w === 1) b.arp('hL', '. 0 1 2 1 0', { lo: 55, v: .6, ln: .5 }); else { for (const k of [0, 1, 2]) b.note('hL', 1, r(k), .5, .55); b.note('hL', 2, r(1), .4, .5); b.note('hL', 2.5, r(2), .4, .5); }
      b.bass('bass', b.pick('bs', ['r---..', 'r---f-', 'r-..o.']), { lo: 31, v: .9 }); b.pad('pad', { n: 4, lo: 55, hi: 76, v: .9, tie: true });
      if (S.ct) b.mel('viol', S.ct, { o: -1, v: 1 }); if (b.pass % 2 || b.occ) b.pad('cho', { n: 4, lo: 55, hi: 76, sw: 1 });
      b.arp('str', S.poi ? '0 . 1 . 2 .' : '. . 1 . 2 .', { lo: 55, ln: .3, v: .8 }); if (b.i % 4 === 3) b.arp('cel', b.pick('ce', ['. 6 7 8 9 10', '. 10 9 8 7 6', '. . 7 . 9 .']), { lo: 67, v: .55, ln: 1 });
      b.hit('drum', b.last ? 'D..kt.t.D.t.' : b.i % 2 ? 'D...k...k.t.' : 'D...k...k...', { v: .8 }); b.hit('tamb', b.i % 4 === 3 ? '....T...t.t.' : '....T...t...');
      b.pad('glass', { n: 1, lo: 69, hi: 81 }); if (b.first) b.toll('bell', 55, 0, .8);
    }
  });

  /* ==================== 戰鬥一：96 BPM，框鼓舞曲與濃縮主題 ==================== */
  D('battle1', {
    bpm: 96, m: 4, key: 62, sc: 'minor', gain: .72, fresh: 1,
    parts: {
      pad: { i: 'xPad', g: .17, wet: .34, pr: 2, lp: 5200 }, lead: { i: 'xVln', g: .74, wet: .3, pan: .1, pr: 2 }, gls: { i: 'xGlk', g: .2, wet: .42, pan: .32, pr: 1, ring: 1.4 }, hook: { i: 'xHarp', g: .43, wet: .22, pan: -.28, lv: .1, ring: 1 }, bass: { i: 'xBass', g: .62, wet: .1, lv: .2, pr: 2, damp: 1 },
      fd: { i: 'xDum', g: .72, wet: .2, lv: .26, pr: 2, kit: FD }, ost: { i: 'xOst', g: .42, wet: .22, lv: .38, pan: -.12 }, shk: { i: 'xShk', g: .2, wet: .14, lv: .46, pan: .4, kit: SH }, cho: { i: 'xHn', g: .24, wet: .5, lv: .42, pan: -.2 }, tai: { i: 'xTai', g: .56, wet: .3, lv: .42, kit: TK }, brs: { i: 'xBrs', g: .42, wet: .34, lv: .44, pan: .12 }, shim: { i: 'xRise', g: .17, wet: .4 }, bell: { i: 'xBell', g: .26, wet: .5 }
    },
    sec: {
      I: { n: 2, ch: 'Dm|Dm', dyn: [.8, 1], hk: 1 },
      A: { ch: 'Dm:2 F:2|Gm:2 A:2|Dm:2 Bb:2|A7:2 Dm:2|Dm:2 C:2|Bb:2 F/A:2|Gm:2 Dm/F:2|Eh7:2 A7:2', dyn: [.9, 1], ld: T('a', 'half') + '|10:1.5 9:.5 9:.75 8:.25 7|8:1.5 7:.5 7:.75 6:.25 5|6:1.5 5:.5 5:.75 4:.25 3|4 6 5 L' },
      B: { ch: 'Bb|F|Gm|Dm|Bb|C|A|A7', dyn: [.85, 1.05], cho: 1, lg: 1, ld: '8:3 10|7:3 5|6:2 8 11|10:3 9|8:2 10:2|9:2 11:2|12:3 11|9:2 L:2' },
      C: { ch: 'Dm|Dm|Bb|C|Dm|Dm|Bb:2 C:2|Dm', dyn: [.9, 1], hl: '8:.5 7:.5 8:.5 5 4:.5 3:.5 4:.5|5:1.5 3:.5 1:2|8:.5 7:.5 8:.5 10 9:.5 8:.5 7:.5|9:1.5 7:.5 4:2|8:.5 7:.5 8:.5 5 4:.5 3:.5 4:.5|5:1.5 3:.5 1:2|6:.5 8:.5 10:.5 8:.5 7:.5 9:.5 11:.5 9:.5|8:4', st: 1 },
      V: { ch: 'Dm|Dm|Eb/D|Dm|Dm|Dm|Gm/D|A/D', dyn: [.65, .98], q: 1, gl: '5:3 8|_:4|6:3 b9|8:4|5:3 8|10:4|11:2 8:2|L:4' },
      E: { ch: 'Dm|A/C#|Bb|C|F/A|Bb|Gm:1 A7:3|Dm', dyn: [1, 1.1], cho: 1, st: 1, ld: T('c', '4/4'), gl: T('c', '4/4') },
      F: { ch: 'Gm|Dm/F|Eb|Dm|Gm|Bb/F|Eh7|A7', dyn: [.85, 1], lg: 1, ld: '_:2 4 6|5:3 3|_:2 6 b9|5:4|_:2 8 11|10:2 8:2|6:2 4 2|5:2 L:2', hk: 1 }
    },
    form: ['I A B C V E A F C', 'I C A F V B E C A', 'I F A E V C B A E', 'I B C A F V E A C'],
    bar(b) {
      const S = b.S, who = b.pick('who', ['viol', 'flute', 'viol', 'glass']), O = who === 'viol' ? -(b.pick('lo', [0, 1])) : 0, od = b.pass || b.occ ? .2 : 0;
      b.pad('pad', { n: 4, lo: 53, hi: 74, v: .95, sw: S.lg });
      if (S.ld) { b.mel('lead', S.ld, { i: solo[O ? 'low' : who], o: O, orn: od }); if (b.pick('db', [0, 1, 1]) || S.name === 'E') b.mel('gls', S.ld, { o: who === 'viol' && O < 0 ? 0 : 1, v: .62 }); }
      if (S.gl && !S.ld) { b.mel('gls', S.gl, { v: 1.1 }); b.mel('lead', S.gl, { i: 'xGls', v: .7 }); }
      if (S.hl) { b.mel('hook', S.hl, { leg: 1.2, v: 1.05 }); b.mel(b.occ || b.pass ? 'lead' : 'gls', S.hl, { i: b.occ || b.pass ? 'xFl' : null, v: .55 }); }
      else b.arp('hook', b.pick('hk', ['0 . 2 3 . 2 4 .', '0 2 3 . 4 3 . 2', '0 . 3 2 4 . 3 .', '0 3 . 2 3 . 4 2']), { bass: 50, v: S.q ? .6 : .78, ln: 1 });
      b.bass('bass', S.q ? 'r-------' : b.pick('bs', ['r-.rr-o.', 'r-.r.-fo', 'r-r.o-f.', 'r-.or-.f']), { lo: 33 });
      if (!S.q) b.arp('ost', S.st ? b.pick('o2', ['0 0 2 0 0 0 1 0 0 0 2 0 1 0 2 1', '0 0 0 2 0 0 0 2 0 0 0 2 0 2 1 2']) : b.pick('o1', ['0 . 0 0 2 . 0 . 0 . 0 0 1 . 2 .', '0 . . 0 . . 0 . 0 . . 0 2 . 1 .']), { st: .25, bass: 38, ln: .2, v: .8, acc: 4 });
      groove(b, 'fd', { g: S.q ? ['D.......k.......', 'D.......k...t.t.'] : b.pick('fg', [['D..kt.k.D.k.t.kk', 'D..kt.kkD.D.t.tk'], ['D..k..t.k.D.t...', 'D..k..t.k.D.t.kt'], ['D.k.T.k.d.k.T.kk', 'D.kdT.k.D.k.T.tk']]), f: ['D.t.D.tkD.tktktk', 'D..t..D..tD.tktt', 'DktkDktkD.t.TTTT'] });
      b.hit('shk', b.pick('sk', ['s.x.s.x.s.x.s.x.', 'ssx.ssx.ssx.ssxs', '..x...x...x..sx.'])); if (S.cho) b.pad('cho', { n: 4, lo: 50, hi: 72, sw: 1 });
      if (!S.q) groove(b, 'tai', { g: ['O.........o.....', 'O.....o...o.....'], f: ['O.....O.o.o.oooo'] }); if (!S.q && b.i % 4 === 0) for (const k of [0, 1, 2]) b.note('brs', 0, b.rung(b.ch[0].c, 50, k), 1, .85);
      if (b.last && !S.q && b.pick('sh', [0, 1])) b.rise('shim', .8); if (S.q && b.last) b.rise('shim', 1); if (b.first) b.note('bell', 0, 50, 4, .8);
    }
  });

  /* ==================== 戰鬥二：112 BPM，大鍵琴與 3+3+2 金屬律動 ==================== */
  D('battle2', {
    bpm: 112, m: 4, key: 64, sc: 'minor', gain: .675, fresh: 1,
    parts: {
      pad: { i: 'xPad', g: .165, wet: .32, pr: 2, lp: 5200 }, lead: { i: 'xVln', g: .72, wet: .28, pr: 2, pan: .12 }, hps: { i: 'xHps', g: .36, wet: .18, pan: -.26, lv: .12, damp: 1, r: .16 }, gls: { i: 'xGlk', g: .19, wet: .4, pan: .36, ring: 1.2 }, bass: { i: 'xBass', g: .62, wet: .09, lv: .2, pr: 2, damp: 1 }, ost: { i: 'xOst', g: .44, wet: .2, lv: .36, pan: -.1 },
      fd: { i: 'xDum', g: .7, wet: .18, lv: .26, pr: 2, kit: FD }, anv: { i: 'xAnv', g: .16, wet: .3, lv: .48, pan: .45, kit: AN }, shk: { i: 'xShk', g: .2, wet: .12, lv: .44, pan: -.42, kit: SH }, cho: { i: 'xHn', g: .19, wet: .45, lv: .42, pan: -.2 }, chs: { i: 'xBrs', g: .42, wet: .4, lv: .42, pan: -.16 }, tai: { i: 'xTai', g: .56, wet: .28, lv: .42, kit: TK }, brs: { i: 'xBrs', g: .42, wet: .32, lv: .46, pan: .14 }, shim: { i: 'xRise', g: .17, wet: .4 }, bell: { i: 'xBell', g: .24, wet: .5 }
    },
    sec: {
      I: { n: 2, ch: 'Em|Em', dyn: [.85, 1] },
      A: { ch: 'Em|G/D|Am/C|B|Em/G|C|B7|Em', dyn: [.9, 1], ld: T('a', '4/4') },
      B: { ch: 'C|D|Em|Em/D|C|D|G|B7', dyn: [.9, 1.1], cho: 1, ld: '3:1.5 6:.5 8:2|4:1.5 7:.5 9:2|10:2 9 8|7:2 5:2|6:1.5 8:.5 10:2|7:1.5 9:.5 11:2|12:2 10:2|11 9 L:2' },
      C: { ch: 'Em|F|Em|F|Em|G|F#h7|B', dyn: [.95, 1], rf: 1, hit: 1, ld: '_:4|_:4|_:4|_:4|_:2 5:.5 7:.5 8|_:2 7:.5 9:.5 10|9:1.5 8:.5 6:2|5:2 L:2' },
      V: { ch: 'Am|Em/G|F|Em|Am|Em/G|F#h7|B7', dyn: [.68, .98], q: 1, ld: '4:2 6 8|5:3 3|6:2 4:2|5:4|8:2 6 4|10:2 9 8|6:2 4 2|L,:2 2:2' },
      E: { ch: 'Em|B/D#|C|D|G/B|C|Am:1 B7:3|Em', dyn: [1, 1.1], cho: 1, hit: 1, ld: T('c', '4/4') },
      F: { ch: 'Em:2 D:2|C:2 B:2|Em:2 D:2|C:2 B7:2|Am:2 G:2|F:2 Em:2|Am:2 F#h7:2|B7', dyn: [.9, 1.05], ld: '5:.75 5:.25 8:.5 10:.5 9:.5 7:.5 4|6:.75 6:.25 8:.5 6:.5 5:.5 L:.5 9|12:.75 12:.25 10:.5 8:.5 11:.5 9:.5 7|10:.75 10:.25 8:.5 6:.5 5:.5 L:.5 9|8:.75 8:.25 11:.5 8:.5 7:.5 10:.5 7|6:.75 6:.25 4:.5 6:.5 5:2|4:.5 6:.5 8:.5 11:.5 9:.5 8:.5 6|5:1.5 L:.5 9:2', rf: 0 }
    },
    form: ['I A F B C V E A B', 'I C A V F B E C A', 'I F E A V B C E F', 'I B A C E V F A C'],
    bar(b) {
      const S = b.S, who = b.pick('who', ['viol', 'viol', 'flute', 'glass']), O = who === 'viol' && b.pick('lo', [0, 1, 0]) ? -1 : 0;
      b.pad('pad', { n: 4, lo: 52, hi: 74, v: .95 });
      if (S.ld) { b.mel('lead', S.ld, { i: solo[O ? 'low' : who], o: O, orn: b.pass || b.occ ? .18 : 0 }); if (b.pick('db', [1, 0, 1])) b.mel('gls', S.ld, { o: O < 0 ? 0 : 1, v: .6 }); }
      const hp = S.q ? b.pick('hq', ['0 . 2 . 3 . 2 .', '0 . 3 . 4 . 3 .']) : b.pick('hp', ['0 2 3 0 2 3 0 2', '0 3 2 0 3 2 4 3', '0 2 4 3 2 4 3 2', '0 . 3 0 . 3 0 4']); b.arp('hps', hp, { bass: 52, v: .72, ln: .6, acc: 3 });
      b.bass('bass', S.q ? 'r---r---' : b.pick('bs', ['r--r--r-', 'r-.r-.o.', 'r--f--o-', 'r.rr.rf.']), { lo: 28 });
      if (S.rf) b.mel('ost', b.i % 2 ? '1:.5 1:.25 1:.25 b2:.5 1:.5 4:.5 1:.5 3:.5 b2:.5' : '1:.5 1:.25 1:.25 3:.5 1:.5 4:.5 1:.5 b5:.5 4:.5', { o: -2, tr: b.ch[0].c.r === 5 ? 1 : 0, par: [12], dv: .7, leg: .5 });
      else if (!S.q) b.arp('ost', b.pick('o1', ['0 0 . 0 0 . 0 0 2 . 0 0 1 . 0 .', '0 . 0 0 . 0 0 . 0 0 . 0 2 . 1 .', '0 0 0 2 0 0 2 0 0 0 2 0 0 1 2 1']), { st: .25, bass: 40, ln: .2, v: .8, acc: 3 });
      groove(b, 'fd', { g: S.q ? ['D.......k..k....', 'D.......k..k..t.'] : b.pick('fg', [['D..kt.k.D..kt.t.', 'D..kt.kkD..kt.tk'], ['D..D..t.D..D..tk', 'D..D..t.D.kDt.tk'], ['D.kkT..kD.k.T.k.', 'D.kkT..kD.kdT.tk']]), f: ['D..t..t.DttkDttk', 'DtktDtktTTT.TTT.', 'D.D.D.tkTkTkTTTT'] });
      b.hit('anv', b.pick('av', ['a.....a.....b...', '....a.......a..b', '......a...b...a.'])); b.hit('shk', b.pick('sk', ['xssxssxsxssxssxs', 's.x.s.x.s.x.s.xs', 'x..x..x.x..x..x.']));
      if (S.cho) b.pad('cho', { n: 4, lo: 52, hi: 74, sw: 1 }); if (S.hit) for (const t of b.i % 2 ? [0, 1.5, 3] : [0, 1.5]) for (const k of [0, 1, 2]) b.note('chs', t, b.rung(b.ch[0].c, 52, k), .5, t ? .75 : .95);
      if (!S.q) groove(b, 'tai', { g: ['O..o..o.........', 'O..o..o...o.....'], f: ['O..O..O.o.o.oooo'] }); if (!S.q && b.i % 2 === 0) for (const k of [0, 1, 2]) b.note('brs', 0, b.rung(b.ch[0].c, 47, k), .8, .8);
      if (b.last && (S.q || b.pick('sh', [0, 1]))) b.rise('shim', .9, { d: 2.2 }); if (b.first) b.note('bell', 0, 52, 4, .8);
    }
  });

  /* ==================== 戰鬥三：126 BPM，管風琴、法國號與急促弦樂 ==================== */
  D('battle3', {
    bpm: 126, m: 4, key: 60, sc: 'minor', gain: .6, fresh: 1,
    parts: {
      pad: { i: 'xOrgS', g: .15, wet: .34, pr: 2 }, lead: { i: 'xVln', g: .82, wet: .28, pr: 2, pan: .12 }, gls: { i: 'xGlk', g: .22, wet: .4, pan: .38, ring: .8 }, org: { i: 'xOrgF', g: .1, r: .18, wet: .32, lv: .4, lp: 4800, pan: -.1 }, hps: { i: 'xHps', g: .32, wet: .18, pan: -.3, lv: .14, damp: 1, r: .14 }, bass: { i: 'xBass', g: .62, wet: .08, lv: .2, pr: 2, damp: 1 }, ost: { i: 'xOst', g: .44, wet: .2, lv: .34, pan: -.08 },
      fd: { i: 'xDum', g: .68, wet: .18, lv: .26, pr: 2, kit: FD }, shk: { i: 'xShk', g: .19, wet: .12, lv: .44, pan: .44, kit: SH }, cho: { i: 'xHn', g: .22, wet: .45, lv: .42, pan: -.2 }, chs: { i: 'xBrs', g: .3, wet: .4, lv: .42, pan: -.16 }, tai: { i: 'xTai', g: .56, wet: .28, lv: .42, kit: TK }, timp: { i: 'xTimp', g: .5, wet: .28, lv: .42 }, brs: { i: 'xBrs', g: .42, wet: .32, lv: .46, pan: .14 }, shim: { i: 'xRise', g: .17, wet: .4 }, bell: { i: 'xBell', g: .28, wet: .5 }
    },
    sec: {
      I: { n: 2, ch: 'Cm|Ab:2 G:2', dyn: [.9, 1] },
      A: { ch: 'Cm|Ab|Fm|G|Cm|Eb|Ddim:2 G:2|Cm', dyn: [.95, 1.05], ld: '8:.75 8:.25 10:.5 9:.5 8:.5 7:.5 5|6:1.5 8:.5 10:2|11:.75 11:.25 10:.5 9:.5 8:.5 6:.5 4|5:1.5 L:.5 9:2|12:.75 12:.25 11:.5 10:.5 9:.5 10:.5 8|10:1.5 12:.5 14:2|13:.5 11:.5 9 L 9|8:4' },
      B: { ch: 'Cm|Eb|Fm|G|Cm/Eb|Ab|G7|Cm', dyn: [.9, 1.1], cho: 1, ld: T('a', '4/4'), arp: 1 },
      C: { ch: 'Cm|Fm|Bb|Eb|Ab|Dh7|G7|Cm', dyn: [.9, 1.05], arp: 1, ld: '12:3 10|11:1.5 10:.5 8:2|11:3 9|10:1.5 9:.5 7:2|10:3 8|9:1.5 8:.5 6:2|9:3 L|8:4' },
      V: { ch: 'Cm|Db/C|Cm|Db/C|Ab|Fm|G7sus4|G7', dyn: [.68, 1], q: 1, cho: 1, ld: '5:3 8|6:3 b9|8:4|_:4|10:2 9 8|8:2 6:2|5:4|9:2 L:2' },
      E: { ch: 'Cm|G/B|Ab|Bb|Eb/G|Ab|Fm:1 G7:3|Cm', dyn: [1.02, 1.12], cho: 1, hit: 1, ld: T('c', '4/4') },
      F: { ch: 'Cm|Cm|Ab|G|Cm|Cm|Fm|G', dyn: [.95, 1.05], rf: 1, hit: 1, ld: '_:4|_:4|_:2 8:.5 9:.5 10|9:1.5 L:.5 5:2|_:4|_:4|_:2 11:.5 10:.5 8|L:2 9:2' },
      H: { ch: 'Ab|Bb|Cm|Cm/Bb|Ab|Bb|Eb|G', dyn: [.9, 1.08], cho: 1, ld: '3:1.5 6:.5 8:2|4:1.5 7:.5 9:2|10:2 9 8|7:2 5:2|6:1.5 8:.5 10:2|7:1.5 9:.5 11:2|12:2 10:2|9 8 L:2' }
    },
    form: ['I A B F V C E A H', 'I F A C V H E B A', 'I C B A V F H E A', 'I H F E A V C B F'],
    bar(b) {
      const S = b.S, who = b.pick('who', ['viol', 'viol', 'flute']), O = who === 'viol' && b.pick('lo', [0, 0, 1]) ? -1 : 0;
      b.pad('pad', { n: 4, lo: 55, hi: 75, v: .95 }); if (!S.q) b.pad('org', { n: 4, lo: 55, hi: 79, v: .9, leg: .92, tie: false });
      if (S.ld) { b.mel('lead', S.ld, { i: solo[S.q ? 'glass' : O ? 'low' : who], o: S.q ? 0 : O, orn: b.pass || b.occ ? .16 : 0 }); if (S.q || b.pick('db', [1, 0, 1])) b.mel('gls', S.ld, { o: O < 0 ? 0 : 1, v: .6 }); }
      if (S.arp) b.arp('hps', b.pick('h1', ['4 3 2 3 4 3 5 4 6 5 4 5 4 3 2 1', '0 2 3 4 5 4 3 2 3 4 5 6 5 4 3 2', '5 4 3 5 4 3 2 4 3 2 1 3 2 1 0 2']), { st: .25, lo: 60, v: .68, ln: .4, acc: 4 }); else b.arp('hps', b.pick('hp', ['0 2 3 0 2 3 4 2', '0 3 4 3 2 3 4 3', '0 . 3 4 . 3 2 .']), { bass: 48, v: S.q ? .55 : .7, ln: .6 });
      b.bass('bass', S.q ? 'r---r-r-' : b.pick('bs', ['r.rr.rf.', 'r-r-o-r-', 'rrr.rrf.', 'r--r--o-']), { lo: 29 });
      if (S.rf) b.mel('ost', b.i % 2 ? '1:.5 1:.25 1:.25 3:.5 1:.5 4:.5 1:.5 #4:.5 5:.5' : '1:.5 1:.25 1:.25 3:.5 1:.5 5:.5 1:.5 6:.5 5:.5', { o: -2, tr: b.ch[0].c.r === 8 ? -4 : b.ch[0].c.r === 7 ? -5 : b.ch[0].c.r === 5 ? 5 : 0, par: [12], dv: .7, leg: .5 });
      else if (!S.q) b.arp('ost', b.pick('o1', ['0 0 0 0 2 0 0 0 1 0 0 0 2 0 1 2', '0 0 2 0 0 2 0 0 2 0 0 2 0 2 1 2', '0 . 0 0 0 . 0 0 0 . 0 0 2 1 0 1']), { st: .25, bass: 36, ln: .18, v: .78, acc: 4 });
      groove(b, 'fd', { g: S.q ? ['D.....k.d.....k.', 'D.....k.d...k.t.'] : b.pick('fg', [['D.k.T.k.D.D.T.kk', 'D.k.T.kdD.D.T.tk'], ['D..kT.k.k.D.T.k.', 'D..kT.kkk.D.T.tk'], ['D.D.T..kD.D.T.k.', 'D.D.T..kDkD.T.tt']]), f: ['D.t.D.t.DtktTTTT', 'DDt.DDt.D.t.TkTk', 'D..t..D.t.D.tktk'] });
      b.hit('shk', b.pick('sk', ['s.x.s.x.s.x.s.x.', 'xsssxsssxsssxsss', '..x...x...x...xs'])); if (S.cho) b.pad('cho', { n: 4, lo: 50, hi: 72, sw: 1 });
      if (S.hit) for (const t of b.i % 2 ? [0, 2.5] : [0]) for (const k of [0, 1, 2]) b.note('chs', t, b.rung(b.ch[0].c, 55, k), .5, t ? .75 : .95);
      if (!S.q) { groove(b, 'tai', { g: ['O.....o...O.....', 'O.....o.o.O.....'], f: ['O...O...O.O.oooo'] }); const r = 36 + b.ch[0].c.b % 12, t = r < 38 ? r + 12 : r; b.note('timp', 0, t, 1, .9); b.note('timp', 2.5, t, 1, .5); if (b.last) for (let k = 0; k < 8; k++) b.note('timp', 2 + k * .25, 43, .2, .4 + k * .07); if (b.i % 2 === 0) for (const k of [0, 1, 2]) b.note('brs', 0, b.rung(b.ch[0].c, 48, k), .8, .8); }
      if (b.last && (S.q || b.pick('sh', [0, 1]))) b.rise('shim', .9); if (b.first) b.note('bell', 0, 48, 4, .85);
    }
  });

  /* ==================== 沉眠地窖的戰鬥：搖籃曲。玻璃和鐵琴唱的那一段每次都差最後一個音沒唱完，低音弦樂就從空隙（hole）衝上來 ====================
     鐵琴濾掉泛音、弦樂收掉高頻：原本的版本高音刺耳 */
  D('cryptBattle', {
    bpm: 160, m: 3, key: 60, sc: 'minor', gain: .64, fresh: 1,
    parts: {
      box: { i: 'xGlk', g: .7, wet: .5, pan: .2, pr: 2, ring: 1.6, lp: 1100 }, gls: { i: 'xGls', g: .62, dry: .7, wet: .8, pr: 2, pan: .1 }, viol: { i: 'xVln', g: .54, wet: .4, pr: 2, pan: -.12, lp: 2500 }, vc: { i: 'xVc', g: .34, wet: .36, pr: 2, pan: -.2 }, harp: { i: 'xHarp', g: .4, wet: .34, pan: -.35, ring: 1 },
      run: { i: 'xOst', g: .52, wet: .15, pan: -.08, pr: 2 }, bass: { i: 'xBass', g: .56, wet: .1, lv: .24, damp: 1 }, dron: { i: 'xLow', g: .27, wet: .25, pr: 2, lp: 1100 }, trem: { i: 'xTrem', g: .3, wet: .38, lp: 2400, pr: 2 },
      brs: { i: 'xBrs', g: .46, wet: .36, lv: .3 }, br: { i: 'xBra', g: .54, wet: .34, lv: .28, cut: [350, 1500, 650] }, timp: { i: 'xTimp', g: .6, wet: .26, pr: 2 }, tai: { i: 'xTai', g: .56, wet: .28, lv: .46, kit: TK }, bone: { i: 'xStk', g: .22, wet: .5, pan: .45, lv: .24, kit: BN },
      bell: { i: 'xBell', g: .34, dry: .6, wet: .85, pr: 2 }, shim: { i: 'xRise', g: .16, wet: .6 }
    },
    sec: {
      I: { n: 4, ch: 'Cm|Cm|Cm|Cm', dyn: [1.1, 1.1] },
      A: { n: 16, ch: 'Cm|Cm|Cm|Cm|Fm|Fm|Cm|Cm|Ab|Ab|Fm|Fm|G|G|G7b9|G7b9', dyn: [.88, 1.02], hole: 13, tn: '5:3|5 8:2|7:3|6 5:2|4:3|4 6:2|5:3|_:3|3:3|3 6:2|4:3|3 2:2|L,:3|_:3|_:3|_:3' },
      B: { n: 16, ch: 'Ab|Ab|Cm/G|Cm/G|Fm|Fm|Cm|Cm|Db|Db|Ab/C|Ab/C|G|G|G7b9|G7b9', dyn: [.92, 1.06], hole: 13, vl: 1, tn: '8:3|8 10:2|12:3|10 8:2|11:3|11 13:2|12:3|_:3|11:3|b9 11:2|10:3|8 6:2|9 L:2|_:3|_:3|_:3' },
      C: { n: 16, ch: 'Cm|Cm|Bb|Bb|Ab|Ab|G|G|Cm|Cm|Db|Db|Fm|Fm|G|G', dyn: [.95, 1.1], hunt: 1, br: '1:3|1 5,:2|7,:3|7, 4,:2|6,:3|6, 3,:2|5,:3|_:3|1:3|3 1:2|b2:3|4 b2:2|4:3|6 4:2|5:3|_:3' },
      V: { n: 8, bpm: 120, ch: 'Cm|Cm|Fm|Cm|Ab|Fm|G|G', dyn: [.72, .72], q: 1, tn: '5:2 8|7:1.5 6:.5 5|4:2 6|5:3|3:2 5|4:1.5 3:.5 2|L,:3|_:3' },
      E: { n: 16, ch: 'Cm|Cm|Ab|Ab|Fm|Fm|Cm|Cm|Ab|Ab|Db|Db|G|G|G7b9|G7b9', dyn: [1, 1.12], hole: 13, vl: 2, tn: '5:3|5 8:2|10:3|9 8:2|11:3|11 13:2|12:3|_:3|10:3|12 10:2|11:3|b9 11:2|L:3|_:3|_:3|_:3', br: '1:3|5,:3|6,:3|1:3|4,:3|1:3|1:3|5,:3|6,:3|1:3|b2:3|4:3|5,:3|_:3|_:3|_:3' }
    },
    form: ['I A B C V E', 'I A C B V E', 'I B A C V E'],
    bar(b) {
      const S = b.S, c = b.ch[0].c, i = b.i, h = S.hole && i >= S.hole, root = 36 + (c.b % 12 < 5 ? c.b % 12 + 12 : c.b % 12);
      if (S.tn) { b.mel('box', S.tn, { v: S.vl === 1 ? .6 : 1, leg: 1.6 }); if (S.vl) { b.mel('viol', S.tn, { orn: 0 }); b.mel('vc', S.tn, { o: -1 }); } if (S.vl !== 1) b.mel('gls', S.tn, { o: S.vl ? 0 : 1 }); }
      if (S.q) { b.arp('harp', '0 3 4', { st: 1, bass: 48, v: .6, ln: 1.5 }); b.low('dron', { lo: 36, v: .6 }); if (b.first) b.note('bell', 0, 48, 6, .5); if (b.last) b.rise('shim', 1); return; }
      if (S.name === 'I' && b.first) for (const q of [0, 1, 2]) b.note('brs', 0, b.rung(c, 43, q), .6, 1);
      b.low('dron', { lo: 36, v: .9 }); if (!h && !S.hunt) b.arp('harp', b.pick('hp', ['. 3 4', '. 4 3']), { st: 1, bass: 48, v: .6, ln: 1 });
      b.arp('run', h ? ['0 0 1 0 0 1', '0 1 2 0 1 2', '1 2 3 2 3 4'][i - S.hole] : S.hunt ? b.pick('r2', ['0 1 2 1 2 1', '0 2 1 0 2 1']) : b.pick('r1', ['0 0 0 0 1 0', '0 0 0 1 0 1', '0 . 0 0 0 1']), { st: .5, bass: h ? 43 : 36, ln: .28, v: h ? 1.15 : .85, acc: 6 }); if (S.hunt) b.arp('run', '3 4 5 4 5 4', { st: .5, bass: 48, ln: .28, v: .95, acc: 6 });
      b.bass('bass', b.i % 2 ? 'r---r-' : 'r-----', { lo: 33, st: .5 }); b.note('timp', 0, root, 1, h ? 1.05 : i % 2 ? .55 : 1); if (h) for (let q = 1; q < 6; q++) b.note('timp', q * .5, root, .4, .35 + (i - S.hole) * .15 + q * .03);
      if (h) { for (const m of [55, 56, 62 + (i - S.hole) * 3]) b.note('trem', 0, m, 3.05, .7 + (i - S.hole) * .22); for (const t of i % 2 ? [0] : [0, 1.5]) for (const q of [0, 1, 2]) b.note('brs', t, b.rung(c, 43, q), .5, 1); }
      else if (S.hunt || S.vl) b.pad('trem', { n: 3, lo: 60, hi: 79, sw: 1, v: .55 }); if (S.br) b.mel('br', S.br, { o: -1, par: [12], dv: .6 });
      b.hit('tai', h ? 'O...o.O...o.' : i % 2 ? '........o...' : 'O...........'); b.hit('bone', b.pick('bn', ['....r.......', '........r.r.', '......r...r.']));
      if (b.first) b.note('bell', 0, 48, 6, .9); if (b.last) b.rise('shim', 1);
    }
  });

  /* ==================== 沉眠地窖的首領・墓王「改寫結局」：低音銅管把搖籃曲當命令唱 ====================
     快到一半血時先鋪路（hint）：底下輕輕走起後半的步子。喊「起來」時變身（turn）：敲一聲鐘，低音的步子不停，骨頭一節一節接回來，再一個聲部接一個聲部站起來唱同一段，速度從 132 慢慢到 148。守過夜就不變身 */
  {
    const TK = { O: ['xTai', 1], o: ['xTai', .6], u: ['xTai', .34] }, root = c => 36 + (c.b % 12 < 5 ? c.b % 12 + 12 : c.b % 12);
    const KP = {
      br: { i: 'xBra', g: .74, wet: .32, pr: 2, pan: .06, cut: [450, 2200, 950] }, hn: { i: 'xHn', g: .34, wet: .5, pr: 2, pan: -.2 }, vc: { i: 'xVc', g: .5, wet: .32, pr: 2, pan: -.16 }, viol: { i: 'xVln', g: .56, wet: .42, pr: 2, pan: .16, lp: 2700 },
      org: { i: 'xOrgF', g: .12, wet: .45, pr: 2, lp: 2600 }, low: { i: 'xLow', g: .32, wet: .22, pr: 2, lp: 1500 }, ost: { i: 'xOst', g: .5, wet: .16, pan: -.08, pr: 2 }, osh: { i: 'xOst', g: .3, wet: .2, pan: .26 }, trem: { i: 'xTrem', g: .26, wet: .38, lp: 2400, pr: 2 },
      timp: { i: 'xTimp', g: .66, wet: .28, pr: 2 }, tai: { i: 'xTai', g: .6, wet: .28, kit: TK, pr: 2 }, bone: { i: 'xStk', g: .28, wet: .5, pan: .42, kit: BN }, brs: { i: 'xBrs', g: .54, wet: .36, pr: 2 }, bell: { i: 'xBell', g: .4, dry: .6, wet: .85, pr: 2 },
      gls: { i: 'xGls', g: .6, dry: .7, wet: .85, pr: 2, pan: .1 }, harp: { i: 'xHarp', g: .4, wet: .36, pan: -.35 }, cym: { i: 'xCym', g: .24, wet: .4 }, shim: { i: 'xRise', g: .16, wet: .6 }
    };
    const stab = (b, c, t, v, lo = 43) => { for (const q of [0, 1, 2]) b.note('brs', t, b.rung(c, lo, q), .5, v); };
    /* 後半的走步先在底下輕輕走 */
    const march = (b, v) => b.arp('osh', '3 3 3 3 4 3', { st: .5, bass: 36, ln: .24, v, acc: 6 });
    /* 起來：敲一聲鐘，銅管退開，低音的走步不停，法國號把搖籃曲的頭再唱一次，骨頭一節一節接回來 */
    const wake = b => {
      const i = b.i, c = b.ch[0].c, u = i * .08;
      if (b.first) { stab(b, c, 0, 1, 36); b.note('timp', 0, 36, 1, 1.1); b.hit('tai', 'O...........'); b.note('bell', 0, 36, 8, 1.1); b.note('cym', 0, 0, 4, .8); } else b.hit('bone', ['', '..r.....r.w.', 'r.W.r.r.W.rr', 'RrWrRrWrRRWW'][i]);
      b.arp('ost', '0 . 0 0 . 0', { st: .5, bass: 36, ln: .28, v: 1.05 + u, acc: 6 }); march(b, .9 + u); b.low('low', { lo: 34, v: 1.1 }); for (const p of ['hn', 'vc']) b.mel(p, '5:2.5 5:.5|8:3|7:2.5 7:.5|9:2 L', { o: -1, v: 1.35, leg: .95 });
      if (i > 1) { for (let q = 0; q < 12; q++) b.note('timp', q * .25, i > 2 ? 43 : 36, .3, .2 + ((i - 2) * 12 + q) * .025); b.pad('trem', { n: 3, lo: 48, hi: 67, sw: 1, v: .7 + (i - 2) * .3 }); } else b.note('timp', 1.5, 36, 1, .6); if (b.last) b.rise('shim', 1.1);
    };
    /* 搖籃曲每次停在沒唱完的地方，他用「B、B、降D、C」四個音硬把它唱完；一開場就敲，每一段都用它收尾 */
    const V1 = '5:2.5 5:.5|8:3|7:2.5 7:.5|b9:3|8:1.5 6:.5 4|6:3|5:1.5 3:.5 5|4:3|3:2.5 3:.5|6:3|4:1.5 6:.5 8|b9:3|L:1.5 L:.5 b9|8:3|L,:1.5 L,:.5 b2|1:3', C1 = 'Cm|Cm|Gm/Bb|Db|Fm|Ab|Cm/G|Db|Ab|Ab|Fm|Db|G7b5/Db|Cm|G7b5/Db|Cm';
    const seal = (b, v = 1) => { const c = b.ch[0].c, L = b.i % 2 ? [0] : [0, 1.5, 2]; for (const t of L) { stab(b, c, t, t === 1.5 ? .75 * v : v); b.note('timp', t, t === 2 ? 37 : b.i % 2 ? 36 : 47, .6, v); } b.note('tai', 0, 0, 1, v, { i: 'xTai' }); if (b.i % 2) b.note('bell', 0, 36, 5, .9 * v); };
    const risen = (b, S, c, i, h, r) => {   // 起來之後
      if (S.rise) return wake(b);
      const k = S.can ? i >> 2 : 4; b.low('low', { lo: 34, v: .95 }); if (k > 2) b.pad('org', { n: 4, lo: 48, hi: 68, sw: 1 });
      if (k < 2) march(b, .95);
      if (S.can) {
        const E = '|L:1.5 L:.5 b9|8:3', X = ['5:2.5 5:.5|8:3|7:2.5 7:.5|b9:2 8', '8:2.5 8:.5|10:3|9:2.5 9:.5|11:2 10', '3:2.5 3:.5|5:3|5:2.5 5:.5|6:2 5', '12:2.5 12:.5|12:3|12:2.5 12:.5|13:2 12'], P = (p, n, o) => { if (k < n) return; b.mel(p, h ? '_:3|_:3' + E : X[n], o); };
        P('br', 0, { o: -1, par: [-12], dv: .75, v: k ? .9 : 1, leg: .9 }); P('hn', 1, { o: -1, v: 1.3, leg: .9 }); P('vc', 2, { o: 0, v: 1.05, leg: .9 }); P('viol', 3, { o: 0, v: 1.05, leg: .9 }); if (i % 4 === 0) { stab(b, c, 0, .8 + k * .07); b.note('bell', 0, 48, 5, .6 + k * .1); }
      } else { b.mel('br', S.br, { o: -1, par: [-12], dv: .7, leg: .92 }); b.mel('vc', S.br, { o: -1 }); b.mel('hn', S.br, { o: 0, leg: .92 }); if (S.vi) b.mel('viol', S.vi, { orn: 0, leg: .92 }); else b.mel('viol', S.br, { o: 0, leg: .92 }); }
      if (h) { seal(b, 1.05); b.arp('ost', i % 2 ? '0 0 0 1 1 2' : '0 0 0 0 0 0', { st: .5, bass: 36, ln: .28, v: 1, acc: 6 }); b.hit('tai', i % 2 ? 'O...o.o.ooOO' : 'O.....O.O...'); b.hit('bone', '..r...r...r.'); if (i % 2 === 0) b.pad('trem', { n: 3, lo: 55, hi: 74, sw: 1, v: .7 }); if (b.last) b.rise('shim', 1); return; }
      b.arp('ost', S.hit ? b.pick('r2', ['0 1 2 1 2 1', '0 2 1 0 2 1']) : k < 1 ? '0 . 0 0 . 0' : b.pick('r1', ['0 0 0 0 1 0', '0 0 0 1 0 1']), { st: .5, bass: 36, ln: .28, v: .95, acc: 6 }); if (k > 1) b.arp('osh', S.hit ? '3 4 5 4 5 4' : '3 4 3 5 4 3', { st: .5, bass: 48, ln: .28, v: .8, acc: 6 }); if (k > 2) b.pad('trem', { n: 3, lo: 55, hi: 74, sw: 1, v: .5 });
      if (S.hit) { stab(b, c, 0, i % 2 ? .7 : 1); if (i % 2 === 0) stab(b, c, 1.5, .7); }
      b.note('timp', 0, r, 1, i % 2 ? .65 : 1); b.hit('tai', k < 1 ? 'O...........' : k < 2 ? 'O.......o...' : i % 2 ? 'O...o...o.o.' : 'O...o...o...'); b.hit('bone', k < 2 ? '......r...r.' : b.pick('bn', ['..r...r...r.', '..r.r...r.r.'])); if (b.first && !S.can) { b.note('cym', 0, 0, 4, .85); b.note('bell', 0, 36, 6, 1); }
    };
    D('king', {
      bpm: 132, m: 3, key: 60, sc: 'minor', gain: .58, fresh: 1, parts: KP,
      sec: {
        I: { n: 4, ch: 'G7b5/Db|Cm|G7b5/Db|Cm', dyn: [1.1, 1.1], br: 'L,:1.5 L,:.5 b2|1:3|L,:1.5 L,:.5 b2|1:3', seal: 0 },
        A: { n: 16, ch: C1, dyn: [.95, 1.08], br: V1, seal: 12 },
        B: { n: 16, ch: 'Ab|Fm/Ab|Db|Db/F|Gm7b|Cm|Ab|G|Ab|Fm/Ab|Db|Db/F|G7b5/Db|Cm|G7b5/Db|Cm'.replace('Gm7b', 'Gm'), dyn: [.88, 1.08], vi: '8:2.5 8:.5|11:3|10:2.5 8:.5|b9:3|7:2.5 9:.5|8:3|6:1.5 8:.5 10|9:2 L|8:2.5 8:.5|11:3|13:2.5 11:.5|b9:3|L:1.5 L:.5 b9|8:3|L:1.5 L:.5 b9|8:3', br: '_:3|_ 4:1.5 4:.5|b2:3|_ b2:1.5 4:.5|5:3|_ 5:1.5 5:.5|6:3|5:3|_:3|_ 4:1.5 4:.5|b2:3|_ b2:1.5 4:.5|L,:1.5 L,:.5 b2|1:3|L,:1.5 L,:.5 b2|1:3', seal: 12 },
        V: { n: 8, ch: 'Cm|Cm|Fm|Cm|Ab|Fm|G7b5/Db|Cm', dyn: [.75, .95], q: 1, seal: 6, gl: '5:2 8|7:1.5 6:.5 5|4:2 6|5:3|3:2 5|4:1.5 3:.5 2|_:3|_:3', br: '_:3|_:3|_:3|_:3|_:3|_:3|L,:1.5 L,:.5 b2|1:3' },
        R: { up: 1, bp: j => 135 + j * 4, n: 4, ch: 'Cm|Cm|Cm|G', dyn: [1.05, 1.05], rise: 1 },
        N: { up: 1, bpm: 148, n: 16, ch: 'Cm|Cm|Gm/Bb|Db:2 Cm:1|Cm|Cm|Gm/Bb|Db:2 Cm:1|Cm|Cm|Gm/Bb|Db:2 Cm:1|Cm|Cm|G7b5/Db|Cm', dyn: [1.12, .97], can: 1, seal: 14 },
        T: { up: 1, bpm: 148, n: 16, ch: C1, dyn: [.862, .966], full: 1, seal: 12, br: V1, vi: '8:2.5 8:.5|10:3|9:2.5 9:.5|11:3|11:1.5 11:.5 11|10:3|10:1.5 10:.5 8|b9:3|10:2.5 10:.5|10:3|11:1.5 11:.5 11|11:3|L:1.5 L:.5 b9|8:3|L:1.5 L:.5 b9|8:3' },
        H: { up: 1, bpm: 148, n: 16, ch: 'Cm|Cm|Db|Db|Cm|Cm|Abm|Abm|Fm|Fm|Db|Db|G7b5/Db|Cm|G7b5/Db|Cm', dyn: [.931, 1.034], hit: 1, seal: 12, br: '5:1.5 5:.5 8|5:3|b2:1.5 4:.5 b9|6:3|5:1.5 5:.5 8|10:3|b8:1.5 6:.5 3|b8:3|4:1.5 6:.5 8|4:3|b2:1.5 4:.5 6|b9:3|L:1.5 L:.5 b9|8:3|L,:1.5 L,:.5 b2|1:3' }
      },
      form: ['I A B V A', 'I A V B A', 'I B A V B'],
      turn: { form: ['N T H T', 'N H T T', 'N T H H'], enter: () => ['R', 'N', 'T', 'H', 'T'], lift(b, from) { const n = (b.m - from) * 4; for (let q = 0; q < n; q++) b.note('timp', from + q * .25, 43, .3, .3 + q / n * .4); } },
      bar(b) {
        const S = b.S, c = b.ch[0].c, i = b.i, h = i >= S.seal, r = root(c); if (S.up) return risen(b, S, c, i, h, r); if (S.hint && !(S.vi && !h)) march(b, .75 + Math.min(.2, i * .03));
        if (S.gl) b.mel('gls', S.gl, { o: 1 }); if (S.br) { b.mel('br', S.br, { o: -1, par: [-12], dv: .7, leg: .9 }); b.mel('vc', S.br, { o: -1, leg: .9 }); if (h || !S.vi) b.mel('hn', S.br, { o: 0, leg: .9 }); } if (S.vi) { b.mel('viol', S.vi, { orn: 0 }); if (!h) b.mel('hn', S.vi, { o: -1 }); }
        if (h) { seal(b, S.q ? .9 : 1); b.low('low', { lo: 34, v: 1 }); if (i % 2) { b.arp('ost', '. . . . 0 . 0 0 0 0 0 0', { st: .25, bass: 36, ln: .2, v: .9 }); b.hit('bone', '....r.r.rrrr'); } else for (const t of [0, 1.5, 2]) b.note('ost', t, r, .3, 1); if (b.last) for (let q = 0; q < 6; q++) b.note('timp', 1.5 + q * .25, 36, .3, .3 + q * .1); return; }
        if (S.q) { b.arp('harp', '0 3 4', { st: 1, bass: 48, v: .6, ln: 1.5 }); b.low('low', { lo: 36, v: .6 }); b.note('timp', 0, r, 1, .45); b.hit('bone', b.pick('bq', ['......r.....', '....r.....r.'])); if (b.first) b.note('bell', 0, 48, 6, .5); return; }
        b.low('low', { lo: 34, v: 1, tie: false }); b.pad('org', { n: 4, lo: 48, hi: 68, sw: 1, v: .9 });
        b.arp('ost', i % 2 ? '0 . . 0 1 . . 0 0 . . 0' : '0 . . 0 0 . . 0 1 . . 1', { st: .25, bass: 36, ln: .2, v: .85, acc: 4 }); if (S.vi) b.arp('osh', b.pick('oh', ['3 4 5 4 3 4', '3 5 4 3 5 4']), { st: .5, bass: 48, ln: .3, v: .7 });
        if (!S.vi && i % 4 === 3) { stab(b, c, 0, .9); stab(b, c, 2, .7); }
        b.note('timp', 0, r, 1, 1); if (i % 2) { b.note('timp', 1.75, r, .3, .5); b.note('timp', 2, r, 1, .8); } b.hit('tai', i % 2 ? 'O......oO...' : 'O.......o...'); b.hit('bone', b.pick('bn', ['....r.......', '........r.r.', '......r...r.'])); if (i % 8 === 0) b.note('bell', 0, 48, 6, b.first ? 1 : .6);
      }
    });
  }

  /* ==================== 螢光溶洞的戰鬥：染上。一把拇指琴自己在跳 3+3+2，旁邊的樂器一個一個被傳染，晚一點點跟著跳同一段；最後連低音和銅管都停不下來 ====================
     用溶洞走路曲的全音階和旋律；沒有手鼓、框鼓、沙鈴和笛子，免得像部落 */
  {
    const TK = { O: ['xTai', 1], o: ['xTai', .6], u: ['xTai', .34] };
    const root = (c, o = 0) => 36 + (c.b % 12 < 5 ? c.b % 12 + 12 : c.b % 12) + o;
    const stab = (b, c, t, v, lo = 43) => { for (const q of [0, 1, 2]) b.note('brs', t, b.rung(c, lo, q), .5, v); };
    const P = {
      mar: { i: 'xMar', g: .62, wet: .24, echo: .2, pan: -.25, pr: 2, ring: .7 }, kal: { i: 'xKal', g: .56, wet: .32, echo: .25, pan: .3, pr: 2, lp: 3200, ring: .8 }, piz: { i: 'xPiz', g: .66, wet: .2, pan: .12, pr: 2, ring: .5 }, harp: { i: 'xHarp', g: .46, wet: .36, pan: -.36, ring: .8 },
      gls: { i: 'xGls', g: .56, dry: .7, wet: .85, pan: .1, pr: 2 }, viol: { i: 'xVln', g: .58, wet: .42, pan: .16, lp: 2700, pr: 2 }, vc: { i: 'xVc', g: .5, wet: .34, pan: -.16, pr: 2 }, hn: { i: 'xHn', g: .34, wet: .5, pan: -.2, pr: 2 }, br: { i: 'xBra', g: .66, wet: .34, pan: .06, cut: [400, 1900, 800], pr: 2 },
      ost: { i: 'xOst', g: .5, wet: .16, pan: -.08, pr: 2 }, osh: { i: 'xOst', g: .28, wet: .2, pan: .28 }, low: { i: 'xLow', g: .34, wet: .24, lp: 1400, pr: 2 }, trem: { i: 'xTrem', g: .28, wet: .4, lp: 2300, pr: 2 }, brs: { i: 'xBrs', g: .5, wet: .38, pr: 2 },
      timp: { i: 'xTimp', g: .62, wet: .3, pr: 2 }, tai: { i: 'xTai', g: .56, wet: .32, kit: TK, pr: 2 }, bell: { i: 'xBell', g: .34, dry: .6, wet: .85 }, cym: { i: 'xCym', g: .22, wet: .45 }, shim: { i: 'xRise', g: .17, wet: .6 }
    };
    const HOOK = '4:.75 7:.75 6:.5 5:.75 4:.75 3:.5|5:.75 4:.75 3:.5 1:1 _:1', HK2 = '7:.75 9:.75 8:.5 7:.75 6:.75 5:.5|6:.75 5:.75 4:.5 4:1 _:1';
    const infect = (b, p, s, gap, o, v) => { const L = M.line(s), put = (n, at) => { const m = M.pitch(n, b.key, b.sc) + o * 12; b.note(p, at, m, n.d * .9, v); }; for (const n of L[b.i % L.length]) if (n.b + gap < b.m) put(n, n.b + gap); if (b.i) for (const n of L[(b.i - 1) % L.length]) if (n.b + gap >= b.m) put(n, n.b + gap - b.m); };
    D('fungalBattle', {
      bpm: 152, m: 4, key: 60, sc: 'whole', gain: .45, fresh: 1, parts: P,
      sec: {
        A: { n: 16, ch: 'Cwt|Cwt|Cwt|Cwt|Bbwt|Bbwt|Cwt|Cwt|Dwt|Dwt|Cwt|Cwt|Bbwt|Bbwt|G#wt|Bbwt', dyn: [1.45, 1.08], hk: HOOK, from: 1 },
        B: { n: 16, ch: 'Cwt|Cwt|Ewt|Dwt|Cwt|Ewt|Bbwt|Cwt|Dwt|Dwt|F#wt|Ewt|Dwt|F#wt|Cwt|Dwt', dyn: [1, 1.12], hk: HOOK, from: 5, ld: '4:3 7|7:4|6:1.5 5:.5 4:2|4:4|3:3 5|5:4|4:4|_:4|4:3 7|7:4|9:1.5 8:.5 7:2|7:4|6:3 8|8:4|7:4|_:4' },
        C: { n: 8, key: 62, ch: 'Dwt|Dwt|Cwt|Cwt|Dwt|Dwt|Ewt|F#wt', dyn: [1.05, 1.16], hk: HK2, from: 6, all: 1 },
        V: { n: 4, ch: 'Cwt|Cwt|Cwt|Cwt', dyn: [.85, 1], hk: HOOK, from: 0 }
      },
      form: ['A B C V B C', 'A C B V C B', 'A B V C B C'],
      bar(b) {
        const S = b.S, c = b.ch[0].c, i = b.i, r = root(c), k = S.from + (S.name === 'A' ? i >> 2 : 0);   // 幾個樂器被傳染了
        if (!k) { if (b.first) { stab(b, c, 0, 1); b.note('timp', 0, r, 2, 1); b.note('tai', 0, 0, 1, 1, { i: 'xTai' }); b.note('bell', 0, 48, 6, .9); } infect(b, i < 2 ? 'gls' : 'kal', S.hk, 0, 1, .85); b.arp('ost', '0 . . . 0 . . .', { st: .5, bass: 36, ln: .3, v: .6 }); b.note('timp', 0, r, 1, .5); b.note('timp', 2, r, 1, .4); b.low('low', { lo: 34, v: .6 }); if (b.last) b.rise('shim', 1); return; }
        infect(b, 'kal', S.hk, 0, 1, .85); infect(b, 'piz', S.hk, 0, 0, .8); if (k > 1) infect(b, 'mar', S.hk, 1, 0, .85); if (k > 2) infect(b, 'harp', S.hk, 2, 0, .8); if (k > 3) infect(b, 'vc', S.hk, .5, -1, .8); if (k > 5) infect(b, 'osh', S.hk, 1.5, 0, .9);
        if (S.ld) { b.mel('viol', S.ld, { o: 0, v: 1.1 }); b.mel('hn', S.ld, { o: -1, v: 1.2 }); b.mel('gls', S.ld, { o: 1, v: .6 }); if (i > 7) b.mel('br', S.ld, { o: -1, par: [-12], dv: .7 }); } if (S.all) { b.mel('br', S.hk, { o: -1, par: [-12], dv: .7, leg: .8 }); b.mel('viol', S.hk, { o: 0, leg: .85 }); b.mel('hn', S.hk, { o: -1, leg: .85, v: 1.1 }); }
        /* 低音一開始走正拍，後來也跟著跳 3+3+2 */
        const sick = k > 3; b.arp('ost', sick ? '0 0 0 1 0 0 2 0' : '0 0 0 0 0 0 0 0', { st: .5, bass: 36, ln: .26, v: .85, acc: sick ? 3 : 4 }); for (const t of sick ? [0, 1.5, 3] : [0, 2]) b.note('timp', t, r, .8, t ? .72 : 1); if (k > 1) b.hit('tai', sick ? 'O.....O.....o...' : 'O.......o.......'); if (k > 2) for (const t of i % 2 ? [0, 1.5, 3] : [0]) stab(b, c, t, t ? .65 : .9);
        b.low('low', { lo: 34, v: .8 }); if (k > 4) b.pad('trem', { n: 3, lo: 55, hi: 74, sw: 1, v: .6 });
        if (b.first) { b.note('bell', 0, 36 + b.key % 12 + 12, 6, 1); stab(b, c, 0, 1); b.note('cym', 0, 0, 4, .7); } if (b.last) b.rise('shim', 1);
      }
    });

    /* ==================== 孢子聖母「越收越大」：照她打、種、收的順序走 ====================
       打三小節、種三小節、收兩小節；收的時候一路往上拔，敲一下，全空，下一輪整個高一階、多一層。
       快到一半血時先鋪路（hint）：底下輕輕放進後半的快節奏。她喊「別哭，孩子」時變身（turn）：旋律照唱一小節，往上收一小節，落到高一階的後半 */
    const UP = '4:.75 7:.75 6:.5 7:.75 8:.75 9:.5|10:1.5 9:1.5 8:1|4:.75 7:.75 6:.5 8:.75 9:.75 10:.5', FALL = '4:.75 7:.75 6:.5 7:.75 8:.75 9:.5|10:1.5 9:1.5 8:1|7:.75 10:.75 9:.5 8:.75 7:.75 6:.5|8:.75 7:.75 6:.5 4:2';
    const W6 = ['C', 'D', 'E', 'F#', 'G#', 'Bb'], way = (k, L) => L.map(d => W6[(k + d + 6) % 6] + 'wt').join('|'), deg = (key, g) => key + (g - 1) * 2, low1 = b => 48 + b.key % 12;
    const run = (b, c, k) => { b.arp('ost', k > 1 ? '0 0 0 1 0 0 2 0' : '0 . 0 0 . 0 0 .', { st: .5, bass: 36, ln: .26, v: .95, acc: 3 }); for (const t of [0, 1.5, 3]) b.note('timp', t, root(c), .8, t ? .7 : 1); b.hit('tai', k > 1 ? 'O.....O.....o.o.' : 'O.....o.....o...'); b.low('low', { lo: 34, v: .9 }); if (k > 2 && !(b.S.fast || b.S.hint)) b.arp('osh', '3 4 5 3 4 5 4 6', { st: .5, bass: 48, ln: .26, v: .85, acc: 3 }); };
    const open = (b, v = 1) => { b.note('bell', 0, low1(b), 6, v); b.note('cym', 0, 0, 4, .7); };
    const reap = (b, c, j, n, v) => {   // 收：第 j 小節，共 n 小節
      const N = b.m * 2, T = N * n, end = j === n - 1;
      for (let q = 0; q < (end ? N - 2 : N); q++) { const k = j * N + q, m = deg(b.key - 12, 1 + Math.round(k * 12 / (T - 1))), u = k / T; b.note('ost', q * .5, m - 12, .45, .8 + u * .35); b.note('viol', q * .5, m, .5, .7 + u * .5); b.note('br', q * .5, m - 12, .45, .7 + u * .4); b.note('piz', q * .5, m, .4, .9); if (u > .5) b.note('gls', q * .5, m + 12, .5, .7); }
      for (let q = 0; q < b.m * 4 - (end ? 4 : 0); q++) b.note('timp', q * .25, root(c), .3, .2 + (j * b.m * 4 + q) / (n * b.m * 4) * .8); if (j === 0) b.rise('shim', 1);
      if (end) { const t = b.m - 1; stab(b, c, t, v); b.note('timp', t, root(c), 1.5, v); b.note('tai', t, 0, 1, v, { i: 'xTai' }); b.note('cym', t, 0, 3, .8); b.note('bell', t, low1(b), 4, .9); }
    };
    const beat = (b, c, s, k) => { b.mel('br', s, { o: -1, par: [-12], dv: .75, leg: .85 }); b.mel('hn', s, { o: -1, v: 1.1, leg: .85 }); b.mel('vc', s, { o: -1, leg: .85 }); if (k > 0) b.mel('viol', s, { o: 0, leg: .85 }); if (k > 1) b.mel('kal', s, { o: 1, v: .7 }); b.mel('piz', s, { v: .8 }); for (const t of [0, 1.5, 3]) stab(b, c, t, t ? .65 : 1); run(b, c, Math.min(3, 1 + k)); };
    const sow = (b, c, k) => { infect(b, 'kal', HOOK, 0, 1, .8); infect(b, 'piz', HOOK, .5, 0, .85); if (k > 0) infect(b, 'mar', HOOK, 1.25, 0, .85); if (k > 1) infect(b, 'harp', HOOK, 2, 0, .8); b.pad('trem', { n: 3, lo: 55, hi: 74, sw: 1, v: .7 }); };
    const calm = k => ({ n: 8, k, key: 60 + k * 2, ch: way(k, [0, 0, 1, 0, -1, 2, 0, 0]), dyn: [1 + k * .03, 1.06 + k * .04] }), fast = k => ({ n: 8, k, bpm: 152, fast: 1, key: 60 + k * 2, ch: way(k, [0, 0, 1, 0, -1, 1, 0, 0]), dyn: [1, 1.04] });
    D('mother', {
      bpm: 146, m: 4, key: 60, sc: 'whole', gain: .5, fresh: 1, parts: P,
      sec: { I: { n: 1, k: 0, ch: 'Cwt', dyn: [1.1, 1.1], open: 1 }, A: calm(0), B: calm(1), C: calm(2), E: calm(3), z: fast(0), a: fast(1), b: fast(2), c: fast(3), e: fast(4) },
      form: ['I A B C E', 'I B A C E', 'I A C B E'],
      turn: {   // 後半只在高一階和原來的高度之間來回，不一路往上爬；速度從 146 到 152 就停
        form: ['a b a', 'b a c', 'a c b'],
        enter: S => { const k = S.k, L = ['z', 'a', 'b', 'c', 'e']; return [{ n: 2, k, key: 60 + k * 2, ch: way(k, [0, 0]), dyn: [1.08, 1.08], cross: 1, bp: j => 148 + j * 2 }, L[k + 1], L[k], L[k + 1]]; },
        lift(b, from) { const c = b.ch[0].c, n = (b.m - from) * 4; for (let q = 0; q < n; q++) b.note('timp', from + q * .25, root(c), .3, .3 + q / n * .4); }
      },
      bar(b) {
        const S = b.S, c = b.ch[0].c, i = b.i, k = S.k, drive = v => b.arp('osh', '0 0 0 1 0 0 2 0 0 1 0 0 2 0 1 0', { st: .25, bass: 48, ln: .16, v, acc: 3 });   // 後半的新節奏：同一個 3+3+2，密一倍
        if (S.open) return reap(b, c, 0, 1, 1.05);
        if (S.cross) {   // 過門：旋律照唱一小節，再往上收一小節
          drive(1); if (i) return reap(b, c, 0, 1, 1.05); b.note('cym', 0, 0, 3, .55); beat(b, c, HOOK, 2); return;
        }
        if (S.fast) {   // 後半：唱四小節（後兩小節往下落）、種三小節、只收一小節
          drive(.8); if (i === 7) return reap(b, c, 0, 1, 1.05); if (i < 4) beat(b, c, FALL, 3); else { sow(b, c, 1); run(b, c, 2); if (i === 4) stab(b, c, 0, .9); } if (b.first) open(b, .9); return;
        }
        if (S.hint) { drive(.72 + Math.min(.2, i * .03)); if (i % 2 === 0) b.hit('tai', '..o.o...o.o.....', { v: .7 }); }
        if (i < 3) beat(b, c, UP, k); else if (i < 6) { sow(b, c, k); run(b, c, 1); } else return reap(b, c, i - 6, 2, 1.05); if (b.first) open(b);
      }
    });
  }

  /* ==================== 精英：7/8（2+2+3）壓迫 ==================== */
  D('elite', {
    bpm: 128, m: 3.5, key: 54, sc: 'phryg', gain: .617, fresh: 1,
    parts: {
      low: { i: 'xLow', g: .3, wet: .2, pr: 2, lp: 1500 }, cho: { i: 'xHn', g: .18, wet: .6, dry: .6, pr: 2 }, br: { i: 'xBra', g: .76, wet: .3, pr: 2, cut: [450, 2300, 900] }, ost: { i: 'xOst', g: .44, wet: .12, lv: .2, pan: -.12, pr: 2 }, bass: { i: 'xBass', g: .6, wet: .05, lv: .28, damp: 1 }, tai: { i: 'xTai', g: .49, wet: .2, lv: .32, pr: 2, kit: TK }, fd: { i: 'xTak', g: .5, wet: .16, lv: .44, kit: FD, pan: .12 },
      anv: { i: 'xAnv', g: .16, wet: .35, lv: .48, pan: .42, kit: AN }, str: { i: 'xTrem', g: .24, wet: .3, lv: .4, lp: 4000, pan: .1 }, chs: { i: 'xBrs', g: .38, wet: .4, lv: .5 }, gls: { i: 'xGlk', g: .39, wet: .5, pan: .36, lv: .08, ring: 1.2 }, hps: { i: 'xHps', g: .31, wet: .14, pan: -.35, lv: .58, damp: 1, r: .1 }, bell: { i: 'xBell', g: .26, wet: .7, dry: .6 }, shim: { i: 'xRise', g: .13, wet: .5 }
    },
    sec: {
      I: { n: 4, ch: 'F#m|F#m|G/F#|F#m', dyn: [.8, 1] },
      A: { ch: 'F#m|A/E|Bm|F#m/C#|F#m|D|Em|F#m', dyn: [.95, 1.05], br: '5:2 8:1.5|7 6 5:1.5|4:2 6:1.5|5:3.5|5:2 8:1.5|10 9 8:1.5|7:2 9:1.5|8:3.5' },
      B: { ch: 'F#m|G|F#m|Em|D|Em|G|F#m', dyn: [.9, 1.08], tr: '8:3.5|9:3.5|10:2 8:1.5|7:3.5|6:2 8:1.5|7:2 9:1.5|11:2 9:1.5|8:3.5', st: 1 },
      C: { ch: 'F#m|G|F#m|G|Bm|G|C#dim|G', dyn: [.95, 1.1], hit: 1, br: '_:3.5|_:2 2:.5 3:.5 4:.5|_:3.5|_:2 2:.5 3:.5 5:.5|4:2 6:1.5|4:2 2:1.5|5:2 7:1.5|9:3.5' },
      V: { ch: 'F#m|F#m|G/F#|G/F#|F#m|F#m|C/G|C#dim', dyn: [.65, 1], q: 1, gl: '5:2 8:1.5|_:3.5|6:2 9:1.5|_:3.5|8:2 12:1.5|11 10 8:1.5|9:3.5|7:3.5' },
      E: { ch: 'F#m|Em|D|Em|Bm|D|G:2 Em:1.5|F#m', dyn: [1, 1.12], hit: 1, st: 1, br: '8:1 7:1 8:1.5|9 8 7:1.5|10 9 8:1.5|9:3.5|11:2 8:1.5|10 9 8:1.5|9:2 7:1.5|8:3.5', tr: '1:3.5|2:3.5|3:3.5|2:3.5|4:3.5|3:3.5|4:3.5|5:3.5' }
    },
    form: ['I A B C V E A C', 'I C A V B E C A', 'I B A E V C E B'],
    bar(b) {
      const S = b.S, c = b.ch[0].c;
      b.low('low', { lo: 30, oct: 1 }).pad('cho', { n: 3, lo: 49, hi: 69, sw: 1, v: S.q ? .8 : 1 });
      if (S.br) b.mel('br', S.br, { o: b.occ || b.pass ? b.pick('bo', [0, -1]) : 0, v: 1, leg: .9 }); if (S.tr) b.mel('str', S.tr, { o: 1, par: [-12], dv: .7, leg: 1.02, v: 1.6 }); else if (!S.q) b.pad('str', { n: 3, lo: 61, hi: 81, sw: 1, v: .8 });
      if (S.gl) b.mel('gls', S.gl, { o: 1, v: 1 }); else if (b.i % 4 === 3) b.arp('gls', '. . 5 . 6 7 8', { lo: 66, v: .7, ln: 1 });
      const R = S.q ? ['0 . . . 0 . .'] : S.st ? ['0 0 0 0 0 0 2 2 0 0 1 0 1 2', '0 0 2 2 0 0 2 2 0 0 3 0 2 1'] : ['0 0 2 0 0 2 1', '0 0 1 0 0 3 2', '0 2 0 2 0 1 2', '0 0 2 0 3 2 1']; b.arp('ost', b.pick('os', R), { st: S.st && !S.q ? .25 : .5, bass: 42, v: .9, ln: .25, acc: S.st ? 4 : 2 }); if (!S.q && b.pick('ob', [1, 0])) b.arp('ost', '0 . . . 0 . .', { bass: 30, v: .8, ln: .3 });
      b.bass('bass', S.q ? 'r---r--' : b.pick('bs', ['r.r.r.f', 'rr.rr.o', 'r-r-r-f']), { lo: 30 });
      groove(b, 'tai', { g: S.q ? ['O.......o.....', 'O.......o...u.'] : b.pick('tg', [['O...o...O..o..', 'O...o...O.oo..'], ['O.o.O.o.O...o.', 'O.o.O.o.O.o.o.']]), f: ['O.o.O.o.Oooooo', 'O...O...O.O.OO'] }); b.hit('fd', b.pick('fd', ['..T.k.T.k.T.tk', 'T...T...T.k.t.', '..t...t.T..t.t'])); b.hit('anv', b.pick('an', ['A.......b.....', 'a...a...A.....', '....b.......a.']));
      if (S.hit) for (const t of [0, 1, 2]) if (t !== 1 || b.i % 2) for (const k of [0, 1]) b.note('chs', t, b.rung(c, 49, k), .5, t ? .75 : 1); b.arp('hps', '4 3 2 4 3 2 1', { bass: 54, v: .7, ln: .4 });
      if (b.first) b.note('bell', 0, 42, 4, .9); if (b.last) b.rise('shim', .9);
    }
  });

  /* ==================== 首領：長音銅管、定音鼓、弦樂疾馳 ==================== */
  D('boss', {
    bpm: 138, m: 4, key: 65, sc: 'minor', gain: .596, fresh: 1,
    parts: {
      ...choir(.155, .19, { wet: .55, dry: .75, pr: 2 }), low: { i: 'xLow', g: .3, wet: .2, pr: 2, lp: 1800 }, bell: { i: 'xBell', g: .29, wet: .7, dry: .7, pr: 2 }, mel: { i: 'xPad', g: .84, wet: .5, dry: .8, pr: 2, a: .07, r: .25 }, org: { i: 'xOrgF', g: .08, wet: .35, lv: .3, lp: 5000 }, timp: { i: 'xTimp', g: .63, wet: .28, lv: .2, pr: 2, ring: .32, r: .4 }, ost: { i: 'xOst', g: .40, wet: .12, lv: .26, pan: -.14, pr: 2 }, osh: { i: 'xOst', g: .23, wet: .16, lv: .5, pan: .28 },
      br: { i: 'xBra', g: .64, wet: .3, lv: .4, cut: [500, 2900, 1300], pan: .1, pr: 2 }, brs: { i: 'xBrs', g: .57, wet: .3, lv: .56 }, tai: { i: 'xTai', g: .48, wet: .22, lv: .44, kit: TK, pr: 2 }, fd: { i: 'xTak', g: .4, wet: .14, lv: .6, kit: FD, pan: .15 }, cym: { i: 'xCym', g: .3, wet: .4, lv: .5 }, chs: { i: 'xBrs', g: .34, wet: .4, lv: .5 }, gls: { i: 'xGlk', g: .31, wet: .5, pan: .36, ring: 1.2 }, shim: { i: 'xRise', g: .17, wet: .5 }
    },
    sec: {
      I: { n: 4, ch: 'Fm|Gb/F|Fm|C7b9', dyn: [.75, 1.05], roll: 1, ml: '_:4|_:4|_:4|_:4' },
      A: { ch: 'Fm|Ab|Bbm|C|Fm|Db|C7|Fm', dyn: [1, 1.08], ml: '5:2 8:2|7 6 5:2|4:2 6:2|5:4|5:2 8:2|10 9 8:2|L:2 9:2|8:4' },
      B: { ch: 'Fm|Fm|Db|Db|Bbm|Bbm|C|C7', dyn: [.95, 1.1], hit: 1, br: '1:.5 1:.5 1 5,:1.5 1:.5|3:1.5 2:.5 1:2|1:.5 1:.5 1 6,:1.5 1:.5|3:1.5 2:.5 1:2|4:.5 4:.5 4 1:1.5 4:.5|6:1.5 5:.5 4:2|5:.5 5:.5 5 2:1.5 5:.5|4:1.5 2:.5 L,:2' },
      C: { ch: 'Fm|C/E|Db|Eb|Ab/C|Db|Bbm:1 C7:3|Fm', dyn: [1.02, 1.14], ml: T('c', '4/4'), br: T('c', '4/4'), grand: 1 },
      R: { ch: 'Fm|Gb|G5|Ab|A5|Bb|Bdim|C', dyn: [.85, 1.12], hit: 1, ml: '8:2 5:2|b9:2 4:2|9:2 #6:2|10:2 7:2|#10:2 L:2|11:2 8:2|#11:2 8:2|12:4' },
      V: { ch: 'Fm|Ab/Eb|Db|Fm/C|Bbm|Fm/Ab|Gh7|C7', dyn: [.6, 1.02], q: 1, gl: '5:3 8|7:1.5 6:.5 5:2|_:4|8:3 10|11:2 10 8|8:2 5:2|6:2 4:2|5:2 L:2' },
      E: { ch: 'Db|Eb|Fm|Fm/Eb|Db|Eb|Ab|C7', dyn: [1, 1.12], ml: '3:1.5 6:.5 8:2|4:1.5 7:.5 9:2|10:2 9 8|7:2 5:2|6:1.5 8:.5 10:2|7:1.5 9:.5 11:2|12:2 10:2|9 8 L:2', br: '6,:4|7,:4|1:4|7,:4|6,:4|7,:4|3:4|2:2 L,:2', grand: 1 }
    },
    form: ['I A B E V C R A C', 'I B A R V E C B A', 'I E B A V R C A E'],
    bar(b) {
      const S = b.S, c = b.ch[0].c, tr = 36 + (c.b % 12), t0 = tr < 38 ? tr + 12 : tr;
      quire(b, { n: 4, lo: 48, hi: 70, sw: 1, v: S.q ? .7 : 1 }); b.low('low', { lo: 29, oct: 1 }); if (S.ml) b.mel('mel', S.ml, { o: 0, par: [-12], dv: .75, leg: 1 }); if (S.br) b.mel('br', S.br, { o: S.grand ? -1 : -1, par: S.grand ? [] : [-12], dv: .7, leg: .9 });
      if (S.gl) { b.mel('gls', S.gl, { v: 1.2 }); b.mel('mel', S.gl, { i: 'xGls', v: .8 }); } if (!S.q) b.pad('org', { n: 4, lo: 56, hi: 78 });
      const w = S.q ? '0 . . . 0 . . .' : b.pick('os', ['0 0 0 2 0 0 0 2 0 0 0 2 0 2 1 2', '0 0 2 0 0 2 0 0 2 0 0 2 0 0 2 1', '0 . 0 0 0 . 0 0 2 . 0 0 1 0 2 1']); b.arp('ost', w, { st: S.q ? .5 : .25, bass: 41, v: .85, ln: .2, acc: 4 }); if (!S.q) b.arp('osh', b.pick('oh', ['3 4 5 4 3 4 5 6', '5 4 3 5 4 3 5 4', '3 5 4 6 5 7 6 5']), { bass: 53, v: .8, ln: .3 });
      if (S.roll || b.last) for (let k = 0; k < 16; k++) b.note('timp', k * .25, 41, .2, (S.roll ? .25 + (b.i * 16 + k) / 90 : .3 + k * .04)); else { b.note('timp', 0, t0, 1, 1); if (!S.q) { b.note('timp', 1.5, t0, .5, .6); b.note('timp', 2, t0, 1, .8); if (b.i % 2) { b.note('timp', 3, t0, .5, .6); b.note('timp', 3.5, t0, .5, .7); } } }
      if (S.hit) for (const t of b.i % 2 ? [0, .5, 1.5, 2.5] : [0, 1.5]) for (const k of [0, 1, 2]) b.note('chs', t, b.rung(c, 53, k), .5, t ? .75 : 1); if (!S.q && !S.roll) { groove(b, 'tai', { g: b.pick('tg', [['O..o..O.o.O.o...', 'O..o..O.o.O.o.oo'], ['O.....o.O.o...o.', 'O.....o.O.o.o.oo']]), f: ['O.O.O.O.OoOoOOOO', 'O..O..O.O.O.oooo'] }); b.hit('fd', '....T..k....T.tk'); if (b.i % 4 === 0) for (const k of [0, 1, 2]) b.note('brs', 0, b.rung(c, 48, k), 1, .95); }
      if (b.first && !S.q) b.note('cym', 0, 0, 4, .8); if (b.first || S.roll && b.i === 2 || S.grand && b.i === 4) b.note('bell', 0, 41, 4, 1); if (b.last) b.rise('shim', 1);
    }
  });

  /* ==================== 最終首領：主題的黑暗大調變形；前段 4/4、後段回到 3/4 原拍 ==================== */
  const FIN = { m: 3, bpm: 174 };
  D('finalboss', {
    bpm: 148, m: 4, key: 62, sc: 'dharm', gain: .560, fresh: 1,
    parts: {
      ...choir(.125, .16, { wet: .55, dry: .75, pr: 2 }), low: { i: 'xOrgF', g: .3, wet: .25, pr: 2, lp: 2000 }, bell: { i: 'xBell', g: .29, wet: .7, dry: .7, pr: 2 }, mel: { i: 'xPad', g: .93, wet: .5, dry: .8, pr: 2, a: .06, r: .22 }, gls: { i: 'xGlk', g: .55, wet: .45, pan: .3, pr: 2, ring: .8 }, org: { i: 'xOrgF', g: .08, wet: .35, lv: .26, lp: 5200 }, timp: { i: 'xTimp', g: .57, wet: .28, lv: .22, pr: 2, ring: .32, r: .4 }, ost: { i: 'xOst', g: .40, wet: .12, lv: .24, pan: -.14, pr: 2 }, osh: { i: 'xOst', g: .24, wet: .16, lv: .48, pan: .28 },
      br: { i: 'xBra', g: .68, wet: .3, lv: .36, cut: [500, 3100, 1300], pan: .1, pr: 2 }, brs: { i: 'xBrs', g: .53, wet: .3, lv: .54 }, tai: { i: 'xTai', g: .45, wet: .22, lv: .42, kit: TK, pr: 2 }, fd: { i: 'xTak', g: .4, wet: .14, lv: .58, kit: FD, pan: .15 }, cym: { i: 'xCym', g: .32, wet: .4, lv: .46 }, chs: { i: 'xBrs', g: .32, wet: .4, lv: .48 }, hps: { i: 'xHps', g: .3, wet: .16, pan: -.36, lv: .6, damp: 1, r: .1 }, shim: { i: 'xRise', g: .17, wet: .5 }, shat: { i: 'crash', g: .3, wet: .6, lv: .3 }
    },
    sec: {
      /* 前段：四四拍，主題被扭成帶 b2、b6 的大調 */
      I: { n: 4, ch: 'D|Eb/D|D|A7b5', dyn: [.8, 1.05], roll: 1 },
      A: { ch: 'D|D7/C|Gm/Bb|A7b5|D/F#|Bbaug|A7b5|D', dyn: [1, 1.08], sc: 'phdom', ml: T('a', '4/4') },
      B: { ch: 'D|D|Eb|Eb|D|D|Cm|Eb', dyn: [.95, 1.1], sc: 'phdom', hit: 1, br: '1:.5 1:.5 1 2:.5 1:.5 5,|3:1.5 2:.5 1:2|2:.5 2:.5 2 4:.5 2:.5 6,|4:1.5 3:.5 2:2|1:.5 1:.5 1 2:.5 1:.5 5,|3:1.5 4:.5 5:2|7:1.5 6:.5 4:2|2:2 4 6' },
      C: { ch: 'D|A/E|Bbaug|A|D/F#|Bbaug|Gm:1 A7:3|D', dyn: [1.02, 1.12], sc: 'hmaj', ml: T('c', '4/4'), br: T('c', '4/4'), grand: 1 },
      R: { ch: 'D|Eb|E5|F|F#m|G|Abdim|A7', dyn: [.85, 1.14], hit: 1, run: 1, ml: '8:2 5:2|9:2 6:2|#9:2 #6:2|b10:2 b7:2|10:2 7:2|11:2 8:2|#11:2 8:2|12:4' },
      V: { ch: 'D|F#m/C#|Gm/Bb|D/A|Eb/D|Eb/D|A7b5|A7b5', dyn: [.6, 1.05], q: 1, gl: '5:3 8|L:1.5 6:.5 5:2|4:3 6|5:4|_:4|9:2 6:2|5:3 L|9:4' },
      /* 後段：回到標題的 3/4，速度翻倍、和聲大調小調拉扯，管風琴與弦樂全開 */
      X: { n: 4, ch: 'D|D|Gm/D|A/D', dyn: [.95, 1.1], sc: 'hmaj', roll: 1, ...FIN },
      P: { n: 16, ch: 'D|F#m/A|Gm|A|D/F#|Bbaug|A7|D|D|F#m/A|Gm/Bb|A|D/F#|Bbaug|A7|D', dyn: [1, 1.1], sc: 'hmaj', ml: T('a'), run: 2, ...FIN },
      Q: { n: 16, ch: 'F#m|A/E|Gm/Bb|F#m/A|Gm|D/F#|Eh7|A|F#m|A/E|Gm/Bb|F#m/A|Gm|D/F#|Eh7|A7', dyn: [.95, 1.12], sc: 'hmaj', ml: T('b'), br: '3:3|2:3|1:3|7,:3|4:3|3:3|2:3|5,:3', ...FIN },
      Z: { n: 16, ch: 'D|A/E|Bbaug|A|D/F#|Bbaug|Gm:1 A7:2|D|D|A/E|Bbaug|A|D/F#|Bbaug|Gm:1 A7:2|D', dyn: [1.05, 1.16], sc: 'hmaj', ml: T('c'), br: T('c'), run: 2, hit: 1, grand: 1, ...FIN }
    },
    form: ['I A B C V R X P Q Z', 'I B A R V C X Q P Z', 'I A R B V C X P Z Q'],
    bar(b) {
      const S = b.S, c = b.ch[0].c, w3 = b.m === 3, tr = 36 + (c.b % 12), t0 = tr < 38 ? tr + 12 : tr, e = b.i % 8 === 7;
      quire(b, { n: 4, lo: 50, hi: 72, sw: 1, v: S.q ? .7 : 1, tie: !w3 }); b.low('low', { lo: 26, oct: 1, v: S.q ? .6 : 1 });
      if (S.ml) { const hi = w3 && b.i >= 8; b.mel('mel', S.ml, { par: hi ? [-12, 12] : [-12], dv: .7, leg: 1 }); b.mel('gls', S.ml, { o: 1, v: .8 }); } if (S.gl) { b.mel('gls', S.gl, { v: 1.2 }); b.mel('mel', S.gl, { i: 'xGls', v: .85 }); }
      if (S.br) b.mel('br', S.br, { o: -1, par: S.grand ? [] : [-12], dv: .7, leg: .9 }); if (!S.q) b.pad('org', { n: 4, lo: 57, hi: 79, tie: false, leg: .95 });
      if (S.q) b.arp('ost', '0 . . . 0 . . .', { bass: 38, ln: .4, v: .8 }); else if (w3) { b.arp('ost', b.pick('o3', ['0 0 2 0 1 0 2 0 1 2 1 0', '0 0 0 2 0 0 0 2 0 2 1 2', '0 2 1 2 0 2 1 2 0 2 1 2']), { st: .25, bass: 38, ln: .18, v: .8, acc: 4 }); b.arp('osh', b.pick('h3', ['3 4 5 4 5 6', '6 5 4 5 4 3', '3 5 4 6 5 7']), { bass: 50, ln: .3, v: .8 }); }
      else { b.arp('ost', b.pick('os', ['0 0 0 1 0 0 0 1 0 0 0 2 0 1 2 1', '0 0 2 0 0 2 0 0 2 0 0 2 0 0 1 2', '0 . 0 0 1 . 0 0 2 . 0 0 1 0 2 1']), { st: .25, bass: 38, ln: .2, v: .85, acc: 4 }); b.arp('osh', b.pick('oh', ['3 4 5 4 3 4 5 6', '5 4 3 5 4 3 5 4', '6 5 4 3 5 4 3 2']), { bass: 50, v: .8, ln: .3 }); }
      if (S.run) b.arp('hps', w3 ? '4 3 2 3 4 5 6 5 4 5 4 3' : '4 3 2 3 4 3 5 4 6 5 4 5 4 3 2 1', { st: .25, lo: 62, v: .7, ln: .35 });
      if (S.roll) for (let k = 0; k < b.m * 4; k++) b.note('timp', k * .25, 45, .2, .3 + (b.i * b.m * 4 + k) / (b.n * b.m * 4) * .7); else if (w3) { b.note('timp', 0, t0, 1, 1); b.note('timp', 1, t0, .5, .55); b.note('timp', 2, t0, 1, .7); if (e) for (let k = 0; k < 6; k++) b.note('timp', 1.5 + k * .25, 45, .2, .5 + k * .08); } else if (b.last) for (let k = 0; k < 16; k++) b.note('timp', k * .25, 45, .2, .35 + k * .04); else { b.note('timp', 0, t0, 1, 1); if (!S.q) { b.note('timp', 1.5, t0, .5, .65); b.note('timp', 2.5, t0, .5, .75); if (b.i % 2) b.note('timp', 3.5, t0, .5, .7); } }
      if (S.hit) for (const t of w3 ? (b.i % 2 ? [0, 1, 2] : [0]) : (b.i % 2 ? [0, .5, 1.5, 3] : [0, 1.5])) for (const k of [0, 1, 2]) b.note('chs', t, b.rung(c, 54, k), .5, t ? .72 : 1);
      if (!S.q && !S.roll) { if (w3) { b.hit('tai', e ? 'O.o.O.o.OoOo' : b.i % 2 ? 'O...o...o.o.' : 'O...o...o...'); b.hit('fd', '....T...T.tk'); } else { groove(b, 'tai', { g: b.pick('tg', [['O..o..O.o.O.o...', 'O..o..O.o.O.o.oo'], ['O.o.O..oO.o.O...', 'O.o.O..oO.o.O.oo']]), f: ['O.O.O.O.OoOoOOOO', 'O..O..O.O.O.oooo'] }); b.hit('fd', '....T..kk...T.tk'); } if (b.i % 4 === 0) for (const k of [0, 1, 2]) b.note('brs', 0, b.rung(c, 47, k), 1, .95); }
      if ((b.first || w3 && b.i % 8 === 0) && !S.q) { b.note('cym', 0, 0, 4, .85); b.note('shat', 0, 0, 2, .8); } if (b.first || w3 && b.i % 8 === 0) b.note('bell', 0, 38, 4, 1); if (b.last) b.rise('shim', 1);
    }
  });

  /* ==================== 營火：極簡溫暖 ==================== */
  D('camp', {
    bpm: 60, m: 4, key: 65, sc: 'major', gain: .980, swing: .03,
    parts: {
      lute: { i: 'xLut', g: .62, wet: .2, pan: -.12, pr: 2, damp: 1, r: .6 }, flute: { i: 'xFl', g: .5, wet: .36, pan: .18, pr: 2 }, str: { i: 'xPad', g: .15, wet: .35, lv: .24, lp: 1700 }, bass: { i: 'xBass', g: .4, wet: .1, lv: .38 }, cel: { i: 'xGlk', g: .2, wet: .5, pan: .42, lv: .16 }, viol: { i: 'xVc', g: .36, wet: .3, pan: -.2, lv: .44 }, drum: { i: 'xKah', g: .4, wet: .2, lv: .66, kit: FD }
    },
    sec: {
      A: { ch: 'F|C/E|Dm7|Bb|F/A|Gm7|Csus4|C', dyn: [.8, .95], fl: '5:3 8|7 6 5:2|_:4|_:2 4 6|5:4|2:1.5 3:.5 4:2|5:2 4:2|2:4' },
      B: { ch: 'Bb|F/A|Gm7|F|Bb|Am7|Gm7|C', dyn: [.85, 1], fl: '6:1.5 5:.5 4:2|5:3 3|2:1.5 3:.5 4 2|1:4|6:1.5 8:.5 9 8|10:3 8|9:1.5 8:.5 6:2|5:4' },
      C: { ch: 'Dm|Am|Bb|F|Gm|F/A|Bb|C', dyn: [.75, .9], lt: '_ 6:.5 8:.5 10:2|_ 5:.5 7:.5 10:2|_ 4:.5 6:.5 8:2|_ 3:.5 5:.5 8:2|_ 4:.5 6:.5 9:2|_ 5:.5 8:.5 10:2|_ 6:.5 8:.5 11 10|9:4' },
      E: { ch: 'F|C/E|Bb/D|F/C|Bb|F/A|C7/G:2 C7:2|F', dyn: [.9, .75], fl: '5:3 8|7:1.5 6:.5 5:2|4:3 6|5:4|_:4|10:1.5 9:.5 8:2|7:2 9:2|8:4', ct: '3:4|2:4|1:4|1:4|4:4|3:4|2:2 2:2|3:4' }
    },
    form: ['A B C E', 'C A B E', 'B C A E'],
    bar(b) {
      const S = b.S; b.arp('lute', b.pick('lt', ['0 2 3 4 3 2 3 2', '0 . 2 3 4 . 3 2', '0 3 2 4 3 2 . 3', '0 2 4 3 2 3 4 .']), { bass: 41, v: S.lt ? .55 : .72, ln: 2, acc: 4 }); if (S.lt) b.mel('lute', S.lt, { v: .95, leg: 1.8 });
      if (S.fl) b.mel('flute', S.fl, { orn: b.pass ? .2 : 0, v: .9 }); if (S.ct) b.mel('viol', S.ct, { o: -1 }); b.pad('str', { n: 3, lo: 53, hi: 72, sw: 1 }); b.bass('bass', 'r-----f-', { lo: 29, v: .8 });
      if (b.i % 4 === 2) b.arp('cel', b.pick('ce', ['. . . 7 . 9 . .', '. . 8 . . 7 . .', '. . . . 9 . 8 7']), { lo: 65, v: .6, ln: 2 }); b.hit('drum', 'k.....k.k...k...', { v: .7 });
    }
  });

  /* ==================== 商人：5/8 跛行、撥弦、俏皮 ==================== */
  D('merchant', {
    bpm: 116, m: 2.5, key: 69, sc: 'minor', gain: .797,
    parts: {
      lute: { i: 'xLut', g: .65, wet: .16, pan: .14, pr: 2, ring: .9 }, piz: { i: 'xPiz', g: .5, wet: .14, pan: -.24, lv: .16 }, bass: { i: 'xPiz', g: .68, wet: .1, pr: 2 }, kal: { i: 'xKal', g: .50, wet: .25, pan: .4, lv: .26 }, pad: { i: 'xPad', g: .13, wet: .4, pr: 2, lp: 2200 }, wood: { i: 'xWood', g: .29, wet: .2, lv: .3, pan: .3, kit: AN }, tamb: { i: 'xTam', g: .22, wet: .15, lv: .42, pan: -.4, kit: SH }, fd: { i: 'xKah', g: .47, wet: .14, lv: .36, kit: FD }, fl: { i: 'xFl', g: .46, wet: .3, pan: .22, lv: .46 }, cel: { i: 'xGlk', g: .2, wet: .4, pan: .5, lv: .2 }, viol: { i: 'xVln', g: .34, wet: .24, lv: .64, pan: -.3 }
    },
    sec: {
      I: { n: 4, ch: 'Am|Am|E7|Am', dyn: [.8, .95] },
      A: { ch: 'Am|C|Dm|E|Am|F|E7|Am', dyn: [.95, 1], ld: '5g:1.5 8|7:1 6:.5 5|4g:1.5 6|5:2.5|5g:1.5 8|10:1 9:.5 8|L:1.5 9|8:1.5 _' },
      B: { ch: 'C|G|Am|E7|F|C|D7|E7', dyn: [.95, 1.05], ld: '10:.5 9:.5 10:.5 12|11:.5 10:.5 9:.5 7|8:.5 9:.5 10:.5 8|9:1.5 5|6:.5 8:.5 10:.5 8|7:.5 8:.5 10:.5 5|#6:.5 8:.5 10:.5 8|L:1.5 9' },
      C: { ch: 'Am|Bb|Am|Bb|Am|Bb|E7|E7', dyn: [.75, 1], sn: 1, ld: '5:.5 #4:.5 5:.5 1|6:.5 5:.5 6:.5 b2|5:.5 #4:.5 5:.5 3|6:.5 5:.5 6:.5 4|8:.5 L:.5 8:.5 5|b9:.5 8:.5 b9:.5 6|L:.5 9:.5 11:.5 9|L:1 #6:.5 L' },
      E: { ch: 'F|C/E|Dm|Am/C|Bb|Am|E7|A', dyn: [.9, 1], ld: '8:1 7:.5 6|7:1 8:.5 5|6:1 5:.5 4|5:1.5 3|4:1 3:.5 b2|3:1 2:.5 1|2:.5 L,:.5 2:.5 5|#3:1.5 _' }
    },
    form: ['I A B C A E B A', 'B A C E A B I E', 'I C A E B A C B'],
    bar(b) {
      const S = b.S, sw = b.occ && b.pick('w', [0, 1]);
      if (S.ld) { b.mel('lute', S.ld, { orn: b.pass || b.occ ? .15 : 0, leg: 1.1 }); if (sw || S.sn) b.mel('piz', S.ld, { o: S.sn ? -1 : -1, v: .8 }); if (b.occ) b.mel('fl', S.ld, { v: .7 }); }
      b.bass('bass', S.sn ? 'r..r.' : b.pick('bs', ['r..f.', 'r..o.', 'r.fo.']), { lo: 40, gate: .6 }); if (!S.sn) b.arp('piz', b.pick('pz', ['. 2 3 . 3', '. 3 2 . 4', '. . 3 . 2']), { bass: 52, v: .7, ln: .3 });
      b.pad('pad', { n: 3, lo: 57, hi: 76, v: .8 }); b.hit('wood', b.last ? 'w.w.W.W.w.' : 'W.....w...'); b.hit('tamb', b.i % 2 ? '..t...T.t.' : '..t...T...'); b.hit('fd', b.i % 4 === 3 ? 'd.k.k.d.kk' : 'd...k.d...');
      if (b.i % 4 === 3) b.arp('kal', b.pick('kl', ['. 5 6 7 8', '8 7 6 5 .', '. 6 . 8 .']), { lo: 69, v: .8, ln: 1 }); if (b.i % 4 === 1) b.arp('cel', '. . 7 . 9', { lo: 69, v: .6, ln: 1 }); b.pad('viol', { n: 1, lo: 57, hi: 69, v: .9 });
    }
  });

  /* ==================== 勝利短曲：動機的四度上跳收束在大調 ==================== */
  D('victory', {
    bpm: 114, m: 4, key: 62, sc: 'major', gain: .718, loop: false, tail: 1,
    parts: { gls: { i: 'xGlk', g: .60, wet: .4, pan: .2, pr: 2 }, lead: { i: 'xGls', g: .61, wet: .4, pr: 2 }, br: { i: 'xBra', g: .47, wet: .3, cut: [600, 3000, 1400], pr: 2 }, cho: { i: 'xHn', g: .21, wet: .5, pr: 2 }, org: { i: 'xOrgF', g: .13, wet: .35 }, harp: { i: 'xHarp', g: .44, wet: .3, pan: -.3 }, bass: { i: 'xBass', g: .55, wet: .1 }, timp: { i: 'xTimp', g: .53, wet: .3, pr: 2 }, bell: { i: 'xBell', g: .52, wet: .7 }, cym: { i: 'xCym', g: .26, wet: .4 } },
    sec: { W: { n: 3, ch: 'D:2 Bm:2|G:2 A:2|D', rit: .12, ld: '5:.5 8 9:.5 10:2|11 10:.5 9:.5 9 12|15:4' } },
    form: ['W'],
    bar(b) {
      const S = b.S; b.mel('gls', S.ld, { v: 1 }).mel('lead', S.ld, { o: b.last ? -1 : 0 }).mel('br', S.ld, { o: -1, par: [-5], dv: .6 }); b.pad('cho', { n: 4, lo: 54, hi: 74, sw: b.last ? 0 : 1 }).pad('org', { n: 4, lo: 54, hi: 76 }); b.bass('bass', b.last ? 'r-------' : 'r---r---', { lo: 33 });
      b.arp('harp', b.last ? '0 1 2 3 4 5 6 7 8 9 10 11 . . . .' : '0 2 4 5 0 2 4 5', { st: b.last ? .125 : .5, to: b.last ? 1.5 : 4, bass: 38, v: .85, ln: 2 }); for (const [t, m, v] of b.last ? [[0, 38, 1]] : b.i ? [[0, 43, .8], [2, 45, .8], [3, 45, .5], [3.25, 45, .6], [3.5, 45, .7], [3.75, 45, .85]] : [[0, 50, .9], [2, 47, .7]]) b.note('timp', t, m, 1, v); if (b.last) { b.note('bell', 0, 50, 4, 1); b.note('cym', 0, 0, 4, .9); }
    }
  });

  /* 第二種：小提琴帶著豎琴，三拍，聖窗動機的大調 */
  D('victory2', {
    bpm: 138, m: 3, key: 62, sc: 'major', gain: .8, loop: false, tail: 1.2,
    parts: { lead: { i: 'xVln', g: .62, wet: .45, pan: .12, lp: 3200, pr: 2 }, vc: { i: 'xVc', g: .42, wet: .4, pan: -.15, pr: 2 }, gls: { i: 'xGls', g: .4, wet: .6, pr: 2 }, harp: { i: 'xHarp', g: .56, wet: .35, pan: -.3 }, piz: { i: 'xPiz', g: .6, wet: .25 }, str: { i: 'xPad', g: .2, wet: .5, lp: 2600 }, bell: { i: 'xBell', g: .34, wet: .7 } },
    sec: { W: { n: 6, ch: 'D|A/C#|Em|A7|D|D', rit: .1, dyn: [.95, 1.1], ld: '5:2 8|7:1.5 6:.5 5|6:2 9|11 10 9|8:3|_:3', ct: '3:3|2:3|4:3|5:2 7,|8,:3|_:3' } },
    form: ['W'],
    bar(b) {
      const S = b.S, i = b.i; if (b.last) return; b.mel('lead', S.ld, { v: 1.05 }).mel('vc', S.ct, { o: 0 }).mel('gls', S.ld, { o: 1, v: .7 }); b.pad('str', { n: 3, lo: 57, hi: 76, sw: 1 });
      if (i === 4) { b.arp('harp', '0 1 2 3 4 5 6 7 8 9 10 11', { st: .125, to: 1.5, bass: 38, v: .85, ln: 3 }); b.note('bell', 0, 62, 5, .8); b.note('piz', 0, 38, 1, 1); } else { b.arp('harp', '0 2 3 4 3 2', { st: .5, bass: 45, v: .8, ln: 2 }); b.bass('piz', 'r-f-f-', { lo: 38 }); }
    }
  });
  /* 第三種：法國號慢慢唱，弦樂墊在底下，像聖歌的最後一句 */
  D('victory3', {
    bpm: 98, m: 4, key: 62, sc: 'major', gain: .8, loop: false, tail: 1.2,
    parts: { lead: { i: 'xHn', g: .62, wet: .5, pan: -.1, pr: 2 }, viol: { i: 'xVln', g: .34, wet: .5, pan: .15, lp: 2600, pr: 2 }, str: { i: 'xPad', g: .3, wet: .5, lp: 2600, pr: 2 }, low: { i: 'xLow', g: .34, wet: .3, lp: 1400, pr: 2 }, ping: { i: 'xGlk', g: .3, wet: .6, pan: .3, lp: 3600 }, timp: { i: 'xTimp', g: .46, wet: .35, pr: 2 }, bell: { i: 'xBell', g: .4, wet: .75 } },
    sec: { W: { n: 3, ch: 'G:2 D/F#:2|Em:2 A:2|D', rit: .12, dyn: [1.15, 1.05], ld: '8:1.5 7:.5 5:2|6 8 9:2|10:4' } },
    form: ['W'],
    bar(b) {
      const S = b.S; b.mel('lead', S.ld, { o: -1, par: b.last ? [-4, -9] : [], v: 1.1 }).mel('viol', S.ld, { o: 0, v: .9 }); b.pad('str', { n: 4, lo: 54, hi: 74, sw: b.last ? 0 : 1 }).low('low', { lo: 33 });
      if (b.last) { b.note('bell', 0, 50, 5, 1); b.note('timp', 0, 38, 2, .8); for (const [t, m] of [[.5, 86], [.75, 90], [1, 93], [1.5, 98]]) b.note('ping', t, m, 2, .7); } else if (b.i) for (let q = 0; q < 8; q++) b.note('timp', 2 + q * .25, 45, .3, .2 + q * .06);
    }
  });
  /* 打贏首領：敲定音鼓、銅管起頭，整段聖窗動機用大調唱完，再往上走三步收在最高的地方 */
  D('victoryBoss', {
    bpm: 132, m: 3, key: 62, sc: 'major', gain: .66, loop: false, tail: 1.6,
    parts: { br: { i: 'xBra', g: .62, wet: .36, cut: [600, 3000, 1400], pr: 2 }, hn: { i: 'xHn', g: .42, wet: .5, pan: -.2, pr: 2 }, viol: { i: 'xVln', g: .5, wet: .45, pan: .16, lp: 3000, pr: 2 }, gls: { i: 'xGls', g: .5, wet: .6, pr: 2 }, str: { i: 'xPad', g: .26, wet: .5, lp: 2800, pr: 2 }, org: { i: 'xOrgF', g: .12, wet: .4 }, harp: { i: 'xHarp', g: .46, wet: .35, pan: -.32 }, low: { i: 'xLow', g: .36, wet: .25, pr: 2 }, brs: { i: 'xBrs', g: .5, wet: .4, pr: 2 }, timp: { i: 'xTimp', g: .6, wet: .32, pr: 2 }, tai: { i: 'xTai', g: .5, wet: .35 }, bell: { i: 'xBell', g: .46, wet: .75, pr: 2 }, cym: { i: 'xCym', g: .3, wet: .45 }, shim: { i: 'xRise', g: .2, wet: .5 } },
    sec: {
      I: { n: 2, ch: 'D|A', dyn: [1.45, 1.35], fan: '1:.5 1:.5 1 5,|3:.5 3:.5 5:2' },
      W: { n: 7, ch: 'D|A/C#|G|D/F#|G|D/A|A7', dyn: [1.12, 1.1], ld: '5:2 8|7:1.5 6:.5 5|4:2 6|5:3|5:2 8|10:1.5 9:.5 8|7:2 9' },
      F: { n: 4, ch: 'Bb|C|D|D', dyn: [1.02, 1], rit: .1, top: 1, ld: '8:3|9:3|10:3|_:3' }
    },
    form: ['I W F'],
    bar(b) {
      const S = b.S, i = b.i, c = b.ch[0].c, r = 36 + (c.b % 12 < 2 ? c.b % 12 + 12 : c.b % 12), end = S.top && i === 2; if (S.top && b.last) return;
      if (S.fan) { b.mel('br', S.fan, { o: -1, par: [12] }).mel('hn', S.fan, { o: 0 }); b.low('low', { lo: 33 }); if (b.first) { b.note('cym', 0, 0, 4, 1); b.note('bell', 0, 50, 5, 1); b.note('tai', 0, 0, 1, 1); b.note('timp', 0, 38, 1.5, 1); } else for (let q = 0; q < 12; q++) b.note('timp', q * .25, 45, .3, .3 + q * .055); if (b.last) b.rise('shim', 1); return; }
      b.mel('viol', S.ld, { o: 0, v: 1.1 }).mel('hn', S.ld, { o: -1, v: 1.2 }).mel('gls', S.ld, { o: 1, v: .9 }); if (S.top || i > 3) b.mel('br', S.ld, { o: -1, par: [-12], dv: .75 });
      b.pad('str', { n: 4, lo: 54, hi: 76, sw: end ? 0 : 1 }).low('low', { lo: 33, oct: end ? 1 : 0 }); if (S.top || i > 3) b.pad('org', { n: 4, lo: 54, hi: 78 });
      b.arp('harp', end ? '0 1 2 3 4 5 6 7 8 9 10 11' : '0 2 3 4 3 2', { st: end ? .125 : .5, to: end ? 1.5 : 3, bass: 38, v: .85, ln: 2 });
      if (S.top) for (const q of [0, 1, 2]) b.note('brs', 0, b.rung(c, 48, q), 1, 1); if (end) { b.note('bell', 0, 50, 6, 1); b.note('cym', 0, 0, 4, 1); b.note('tai', 0, 0, 1, 1); b.note('timp', 0, 38, 2, 1); } else { b.note('timp', 0, r, 1, .85); if (i % 2 || S.top) b.note('timp', 2, r, 1, .6); if (S.top && i === 1) for (let q = 4; q < 12; q++) b.note('timp', q * .25, r, .3, .35 + q * .05); }
      if (S.name === 'W' && b.last) b.rise('shim', 1);
    }
  });

  /* ==================== 失敗短曲：玻璃琴獨奏動機，唱到一半碎掉 ==================== */
  D('defeat', {
    bpm: 73, m: 3, key: 62, sc: 'minor', gain: .753, loop: false, tail: 1.3,
    parts: { lead: { i: 'xGls', g: .8, wet: .6, pr: 2 }, ping: { i: 'xGlk', g: .26, wet: .6 }, org: { i: 'xOrgS', g: .16, wet: .5, pr: 2 }, low: { i: 'xLow', g: .3, wet: .3, lp: 1200 }, cr: { i: 'crash', g: .5, wet: .7, pr: 2 }, bell: { i: 'xBell', g: .32, wet: .8 }, dr: { i: 'xTai', g: .6, wet: .4 }, ...choir(.11, .155) },
    sec: { W: { n: 3, ch: 'Dm|F/C|Bb', rit: .35, ld: '5:2 8|7:1.5 6:.5 5|4:1.1 _:1.9' } },
    form: ['W'],
    bar(b) {
      const S = b.S; b.mel('lead', S.ld, { leg: 1 }).mel('ping', S.ld, { v: .9 }); if (!b.last) { quire(b, { lo: 45, hi: 62, sw: 1 }); b.pad('org', { n: 3, lo: 57, hi: 74 }).low('low', { lo: 38 }); }
      if (b.last) { b.note('cr', 1.1, 0, 2, 1); b.note('cr', 1.16, -4, 2, .6); b.note('dr', 1.1, -3, 1, .9); b.note('bell', 1.1, 37, 4, .55); for (const [t, m, v] of [[1.5, 86, .5], [1.8, 81, .4], [2.2, 77, .32], [2.75, 73, .24]]) b.note('ping', t, m, 2, v); }
    }
  });
})(globalThis.G);
