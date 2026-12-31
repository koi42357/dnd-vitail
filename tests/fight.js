/* 戰場上半部的字會不會互相蓋到：血條、狀態、律法、攻擊預告、傷害數字、命中預測、算式、名牌。
   由 tests/run.py 的 boss、crowd、ledger 項目呼叫（用模擬時鐘，不畫圖），每換一個螢幕大小呼叫一次。
   BOSS(名稱)：每個首領帶著一排狀態、每一條律法（標準與大字、骰子很多）、小怪都在場、正在瞄準的時候。
   CROWD(名稱)：每一組三隻敵人的編隊、有折翼天使（律法）的編隊，再加上召喚到五隻、每隻都帶狀態的時候。
   LEDGER(名稱)：從最短到最長的算式，一般戰鬥與首領戰、標準與大字，裡面的字有沒有互相蓋到或超出去。 */
(() => {
  const box = e => e.getBoundingClientRect(), seen = e => { const r = box(e), c = getComputedStyle(e); return r.width > 1 && r.height > 1 && c.visibility !== 'hidden' && +c.opacity > .05; };
  /* 只有文字的東西，上下多出來的行高不算；text 是 2 的時候，格子比字寬的部分也不算 */
  const words = e => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect(); }, shape = (e, text) => { const r = text === 2 ? words(e) : box(e), k = text ? Math.max(0, (r.height - parseFloat(getComputedStyle(e).fontSize) * .95) / 2) : 0; return { left: r.left, right: r.right, top: r.top + k, bottom: r.bottom - k }; };
  const cross = (a, b, m) => { const w = Math.min(a.right, b.right) - Math.max(a.left, b.left), h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top); return w > m && h > m ? [Math.round(w), Math.round(h)] : 0; };
  const start = async o => { await T.battle(Object.assign({ party: 'fighter,wizard,cleric', seed: 'n2', lvl: 6, floor: 2 }, o)); return G.app.bt; };
  const curse = (S, u, n) => { for (const d of G.all('status').filter(d => d.bad).slice(0, n)) u.st[d.id] = S.v(u.uid).st[d.id] = 3; S.stat(u.uid); };
  const call = async (S, ids) => { const C = S.C; for (const id of ids) C.summon(id, { pow: .6 }); for (const f of C.live()) if (!f.intent) C.plan(f); await S.flow(C.take()); S.intents(); };
  /* 用第一位英雄的第一招瞄準 aim，再量畫面上每一樣東西。soft：擠到極限時，外框可以碰到，字被蓋住才算 */
  const look = async (S, bad, tag, aim, soft) => {
    const C = S.C, q$ = s => [...S.el.querySelectorAll(s)]; S.reset(); S.refresh(); await T.wait(700); const hr = C.up()[0]; S.sel.h = hr.uid; S.refresh(); const i = hr.skills.findIndex(s => s.def.d && !s.def.need && (s.def.target || 'foe') === 'foe'); q$('.skb')[Math.max(0, i)].click(); await T.wait(80); S.over(aim); await T.wait(200); S.place(true); await T.wait(700); S.place(true);
    const L = [], add = (k, e, text) => { if (e && seen(e)) { const s = shape(e, text); L.push(Object.assign({ k, ink: s }, s)); } };
    add('回合', S.eRound, 2); add('首領的名字', q$('.bn b')[0], 1); add('首領的血條', q$('.bosshp')[0]); q$('.bbar .sts .s').forEach(e => add('首領的狀態', e)); q$('.br .ib').forEach(e => add('右上角的按鈕', e)); add('律法', S.eLaw);
    if (S.eHint.textContent.trim()) for (const e of S.eHint.querySelectorAll('.ldb>:first-child, .ldr>*')) add('算式', e);
    const led = S.eHint.querySelector('.led'); if (led) { const r = shape(led), w = (r.right - r.left) * .08; L.push({ k: '算式的底', left: r.left + w, right: r.right - w, top: r.top, bottom: r.bottom }); L[L.length - 1].ink = L[L.length - 1]; }
    for (const x of S.u.values()) {
      if (x.off) continue; const n = x.n.u.name + ' ' + x.uid; for (const e of x.top.children) add((x.hero ? '會受的傷 ' : '攻擊預告 ') + n, e, !e.matches('.id')); if (x.plate.offsetWidth) { add('血條 ' + n, x.plate.querySelector('.hp')); add('名字 ' + n, x.plate.querySelector('.unm'), 1); x.plate.querySelectorAll('.sts .s').forEach(e => add('狀態 ' + n, e)); }
      add('命中預測 ' + n, x.pre); if (seen(x.pre)) { const z = [...x.pre.children].filter(seen).map(e => shape(e, 1)); L[L.length - 1].ink = { left: Math.min(...z.map(r => r.left)), right: Math.max(...z.map(r => r.right)), top: Math.min(...z.map(r => r.top)), bottom: Math.max(...z.map(r => r.bottom)) }; }
    }
    /* 手機橫拿時，律法放在骰子那一排的右邊：不能碰到下半部的東西 */
    if (seen(S.eLaw)) { const r = box(S.eLaw), hit = q$('.slot,.tls .tb,.tls kbd,.skb,.btn.end,.btn.end kbd,.itm:not(.nul)').filter(e => seen(e) && cross(r, box(e), 1.5)); if (hit.length) bad.push(`${tag}：律法 和 下面的「${[...new Set(hit.map(e => (e.closest('button') || e).getAttribute('aria-label') || (e.closest('button') || e).innerText.trim().split(/\s+/)[0] || '骰子'))].join('、')}」疊了`); }
    for (const a of L) if (a.left < -1 || a.right > innerWidth + 1 || a.top < -1) bad.push(`${tag}：${a.k} 超出畫面`);
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j]; if (a.k === b.k || (/^算式/.test(a.k) && /^算式/.test(b.k))) continue; const c = soft ? cross(a.ink, b, 3) || cross(a, b.ink, 3) : cross(a, b, 2.5); if (c) bad.push(`${tag}：${a.k} 和 ${b.k} 疊了 ${c[0]}×${c[1]}`); }
  };
  /* 大招的名字：不能蓋到任何人的頭、首領的血條和右上角的按鈕，也不能超出畫面 */
  const caps = (S, bad, tag) => {
    const U = [...S.u.values()].filter(x => !x.off && x.bw), W = [S.bossHp, ...S.el.querySelectorAll('.br .ib')].filter(e => e && seen(e)); for (const x of U) { S.eF.querySelectorAll('.cap').forEach(e => e.remove()); S.cap(x.uid, '死者敕令', '#ff5a4a', 1); const e = S.eF.querySelector('.cap.big'); if (!e) { bad.push(tag + '：沒有大招的名字'); continue; } const a = { left: parseFloat(e.style.left) - e.offsetWidth / 2, top: parseFloat(e.style.top) - e.offsetHeight }; a.right = a.left + e.offsetWidth; a.bottom = a.top + e.offsetHeight; const n = x.n.u.name;
      if (a.left < 0 || a.right > innerWidth || a.top < 0) bad.push(`${tag}：${n} 的大招名字超出畫面`); for (const w of W) if (cross(a, box(w), 2)) bad.push(`${tag}：${n} 的大招名字蓋到上面那一排`);
      for (const y of U) { const k = y.bw * .2, c = cross(a, { left: y.px - k, right: y.px + k, top: y.qy, bottom: y.qy + y.bh * .8 }, 3); if (c) bad.push(`${tag}：${n} 的大招名字蓋到 ${y.n.u.name} ${c[0]}×${c[1]}`); } } S.eF.querySelectorAll('.cap').forEach(e => e.remove());
  };
  const line = (name, who, bad) => `${bad.length ? 'NG' : 'OK'} ${name} ${who}${bad.length ? `：${bad.length} 處，例如 ${[...new Set(bad)].slice(0, 6).join('、')}` : ''}`, end = (name, out) => { if (errs.length) out.push('NG ' + name + ' 錯誤 ' + errs[0]); return out.join('\n'); };

  window.BOSS = async name => {
    const out = []; for (const B of G.all('biome')) {
      const S = await start({ biome: B.id, boss: 1 }), C = S.C, boss = C.foes.find(f => f.boss), bad = []; curse(S, boss, 5);
      if (C.flags.law) { while (C.dice.length < 9) C.addDie(); await S.flow(C.take()); for (const big of [1, 0]) { G.Meta.d.set.text = big ? 1.12 : 1; G.app.apply(); for (const id of Object.keys(G.LAWS)) { C.flags.law = id; await look(S, bad, G.LAWS[id].name + (big ? '（大字）' : ''), boss.uid); } } } else await look(S, bad, '開場', boss.uid);
      if (C.flags.law) C.flags.law = 'azure'; /* 最長的那一條 */ await call(S, [0, 1].map(() => C.rng.pick(['skeleton', 'myconid', 'imp', 'mirror']))); await look(S, bad, '有小怪', boss.uid); caps(S, bad, '有小怪'); await look(S, bad, '打小怪', C.live().find(f => !f.boss).uid);
      /* 台詞：正在瞄準的時候開口，不能蓋到命中那一欄、骰子和血條。電腦上兩個在同一個位置，輪流出現 */
      if (innerWidth > 760 && innerHeight > 560 && innerWidth / innerHeight > .95) { const say = boss.def.say, L = Object.values(say).flat().sort((a, b) => b.length - a.length), key = Object.keys(say).find(k => [].concat(say[k]).includes(L[0])), vis = e => e && e.offsetWidth && +getComputedStyle(e.closest('.hint') || e).opacity > .3, box = e => { const r = document.createRange(); r.selectNodeContents(e); return e.matches('.bsay p, .bsay b') ? r.getBoundingClientRect() : e.getBoundingClientRect(); };
        S.ctl(); if (!document.querySelector('.hint .led')) bad.push('命中那一欄沒有出現，量不到'); G.say.boss(S, boss, key, 9); await T.wait(700); const Q = [...document.querySelectorAll('.bsay p, .bsay b')]; if (!Q.length) bad.push('沒有台詞'); if (vis(document.querySelector('.hint .led'))) bad.push('台詞和命中那一欄同時出現'); for (const e of document.querySelectorAll('.slot, .uplate .hp, .uplate .unm')) if (vis(e)) for (const q of Q) { const a = box(q), b = box(e), i = Math.min(a.right, b.right) - Math.max(a.left, b.left), j = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top); if (i > 1 && j > 1) bad.push(`台詞和 ${e.className} 疊了 ${Math.round(i)}×${Math.round(j)}`); } document.querySelectorAll('.bsay').forEach(e => e.remove()); }
      out.push(line(name, boss.name, bad));
    } return end(name, out);
  };
  /* 帳本的樣子見 rules/combat.js 的 C.led */
  const KS = (() => {
    const Z = { type: 'slash', vs: 'ac', D: [1, 12, 2], stat: 'str', mod: 3, base: [], add: [], mul: [], fin: [], post: [], hit: [{ n: '力量', v: 3 }], bon: 6, val: 10, total: 16, def: 13, need: 7, crit: 20, res: 'hit', min: 9, max: 23 }, k = o => Object.assign({}, Z, o), n = (n, v, x) => Object.assign({ n, v, c: '#ffb04a' }, x);
    const big = { vs: 'will', D: [3, 10, 0], mod: 5, face: 7, val: 19, bon: 11, total: 30, def: 18, res: 'crit', min: 68, max: 214, base: [n('專精', 2), n('聖物', 4), n('祝福', 0, { D: [1, 6, 0], v: 3.5 })], add: [n('獵人印記', 7, { D: [2, 6, 0] }), n('烈焰', 4, { D: [1, 8, 0] }), n('戰歌', 3)], mul: [n('重擊', 2)], fin: [n('弱點', 1.5), n('破綻', 1.25), n('易傷', 1.3)], post: [n('餘燼', 6)], hits: 2 };
    return [['還沒選骰子', k({ pre: 1, res: null })], ['最短', k({})], ['常見', k({ add: [n('精通', 3)], fin: [n('弱點', 1.5)] })], ['三段', k({ base: [n('專精', 2)], add: [n('精通', 3)], fin: [n('弱點', 1.5), n('破綻', 1.25)] })], ['改過點數', k({ face: 4, val: 17, total: 23, res: 'graze', fin: [n('擦傷', .5)] })], ['最長', k(big)], ['最長又打倒', k(Object.assign({}, big, { min: 912, max: 1888 }))], ['失手', k({ res: 'miss' })], ['必中', k({ auto: 1, D: [2, 8, 4], fin: [n('抗性', .5)] })], ['沒有傷害', k({ D: null, vs: 'fort' })]];
  })();
  window.LEDGER = async name => {
    const out = []; for (const boss of [0, 1]) for (const big of [0, 1]) {
      const S = await start({ biome: 'cathedral', boss }), bad = [], tag = (boss ? '首領戰' : '一般戰鬥') + (big ? '（大字）' : ''), info = S.info; G.Meta.d.set.text = big ? 1.12 : 1; G.app.apply(); await T.wait(300);
      for (const live of [0, 1]) for (const [id, K0] of KS) {
        const K = JSON.parse(JSON.stringify(K0)); if (live) Object.assign(K, { roll: 14, n: K.max, bl: K.res === 'crit' ? 18 : 0, kill: K.max > 900 }); S.info = () => G.ui.ledger(K, { live, hp: 925, max: 925, block: live ? 0 : 18, room: S.rm, plain: '不造成傷害', pick: '先選一顆骰子' }); S.ctl(); for (const a of S.eHint.getAnimations({ subtree: true })) if (a.effect.getComputedTiming().iterations !== Infinity) a.finish();
        const L = [...S.eHint.querySelectorAll('.eq>*,.ldm .tl b,.ldm .lop,.ldr>.lop,.sum')].filter(seen), me = `${id}${live ? '（打出去）' : ''}`, W = Math.min(...[...S.eHint.querySelectorAll('.ldm .tl b')].map(e => parseFloat(getComputedStyle(e).fontSize))); if (!L.length) bad.push(me + '：沒有畫出來');
        const B = L.map(e => [e, shape(e, !e.matches('.sum,.ed,.lrs'))]); for (const [e, a] of B) if (a.left < 0 || a.right > innerWidth || a.top < -1 || a.bottom > innerHeight) bad.push(`${me}：「${e.textContent}」超出畫面`); if (W < 9.5) bad.push(`${me}：字縮到 ${W.toFixed(1)} px`);
        for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) { const c = cross(B[i][1], B[j][1], 1.5); if (c) bad.push(`${me}：「${B[i][0].textContent}」和「${B[j][0].textContent}」疊了 ${c.join('×')}`); }
        /* 平常收成一句，數字要和攤開的一樣；點一下攤開，再點傷害收起來 */
        const Q = q => S.eHint.querySelector(q), sum = Q('.sum'), want = sum && sum.textContent !== '？' && K.res !== 'miss' ? sum.textContent : ''; G.ui.ledOpen = 0; S.info = () => G.ui.ledger(K, { brief: 1, live, hp: 925, max: 925, block: live ? 0 : 18, room: S.rm, plain: '不造成傷害', pick: '先選一顆骰子' }); S.ctl(); const s = Q('.lds'), n = Q('.ldn'), r = s.getBoundingClientRect();
        if (!seen(s) || seen(Q('.ldb'))) bad.push(me + '：沒有收起來'); if ((n ? n.textContent : '') !== want) bad.push(`${me}：收起來寫「${n && n.textContent}」，攤開是「${want}」`); if (r.left < 0 || r.right > innerWidth) bad.push(me + '：收起來還是超出畫面');
        s.click(); if (seen(s) || !seen(Q('.ldb')) || !G.ui.ledOpen) bad.push(me + '：點了沒有攤開'); (sum ? Q('.sum') : Q('.ldr')).click(); if (!seen(Q('.lds')) || G.ui.ledOpen) bad.push(me + '：點了沒有收回去');
      }
      S.info = info; G.Meta.d.set.text = 1; G.app.apply(); out.push(line(name, '算式・' + tag, bad));
    } return end(name, out);
  };
  window.CROWD = async name => {
    const out = [], L = G.all('group').filter(g => g.m.length > 2 || g.m.includes('seraph')); for (const [i, g] of L.entries()) {
      const S = await start({ biome: g.biome, g: g.id }), C = S.C, bad = []; if (C.flags.law) for (const id of ['azure', 'gold']) { C.flags.law = id; await look(S, bad, G.LAWS[id].name, C.live()[0].uid); } else await look(S, bad, '三隻', C.live()[0].uid); if (g.m.length > 2) caps(S, bad, '三隻'); if (i % 3 === 0) { await call(S, g.m.slice(0, 2)); for (const f of C.live()) curse(S, f, 2); await look(S, bad, '五隻', C.live()[1].uid, 1); } out.push(line(name, g.name, bad));
    } return end(name, out);
  };
})();
