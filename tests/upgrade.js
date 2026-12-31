/* 舊玩家更新：用正式版 1.1.0 真的玩出來的存檔（tests/saves/1.1.0.json.gz，run.py 解開後放進 window.__old），新版打開後進度一點都不能少，也要能接著玩。
   改了內容的編號、存檔欄位、或拿掉東西時，這裡會先失敗。之後每次上線，可以再加一份那一版的存檔 */
await T.rdy; WARP.play(); const A = G.app, M = G.Meta, L = [], ok = (c, n, x) => L.push((c ? 'OK ' : 'NG ') + n + (c ? '' : '　' + JSON.stringify(x))), J = JSON.parse, S = JSON.stringify;
/* 這一趟的進度、聖堂的進度 */
const run = r => S([r.seed, r.asc, r.daily, r.floor, r.biome, r.steps, r.pos, r.gold, r.insp, r.light, r.lvl, r.xp, r.items, r.relics, r.dice, r.curses, r.mods, r.packs, r.keys, r.shards, r.seals, r.flags.next || [], r.map && r.map.ents.map(e => [e.id, e.k, e.ev, e.g, e.done, e.gone]), r.party.map(h => [h.cls, h.hp, h.scars, h.sub, h.trait, h.items, h.skills, h.talents, h.stats])]);
const home = d => S([d.shards, d.total, d.nodes, d.asc, d.runs, d.wins, d.feats, d.codex, d.letters, d.recent, d.classes, d.daily]);
const title = async () => { if (A.name !== 'title') await A.go('title', {}, { cut: 1 }); await T.until(() => A.name === 'title' && !A.going); }, clean = () => { errs.length = 0; A.errs.length = 0; }, wrong = () => errs.concat(A.errs), odd = () => (document.body.innerText.match(/.{0,40}(undefined|NaN|\[object|Infinity|null).{0,30}/) || [])[0];
const settled = r => !A.going && (A.name === 'battle' ? A.bt && A.bt.run === r && !A.bt.busy : A.name === 'delve' ? A.dv && A.dv.run === r && (!A.dv.lock || G.ui.modals.length || document.querySelector('.evp')) : A.name === 'route');
/* 從標題開始打開一份存檔 */
const load = async o => { await title(); M.store.set('vitrail.meta', o.m); M.store.set('vitrail.run', o.r); M.load(); A.apply(); };

window.UP = {
  async open() {
    for (const o of __old) {
      const was = J(o.r), d = J(o.m); await load(o); const r = M.loadRun(); if (!r) { ok(0, o.n + '：這一趟不能繼續', M.missing(was)); continue; }
      for (const h of was.party) h.hp = Math.min(h.hp, G.heroMaxHp(was, h)); /* 改過數值的英雄，生命不能超過新的上限 */ const bad = []; if (home(M.d) !== home(d)) bad.push('聖堂的進度變了'); clean(); G.places.resume(r); await T.until(() => settled(r), 20000); await T.wait(500);
      /* 等著領的經驗一打開就會入帳，其他的都要等玩家動手 */ if (!(was.tasks[0] && was.tasks[0].t === 'xp') && run(r) !== run(was)) bad.push('這一趟的進度變了', run(was), run(r)); if (r.xp < was.xp && r.lvl === was.lvl) bad.push('經驗變少');
      for (const h of r.party) { if (!(h.hp > 0 && h.hp <= G.heroMaxHp(r, h))) bad.push(`${h.name} 生命 ${h.hp}`); for (const s of h.skills) if (/undefined|NaN/.test(G.ui.skillDesc(r, h, s.id, s.lv))) bad.push('招式說明 ' + s.id); } if (odd()) bad.push('空值 ' + odd()); bad.push(...wrong()); ok(!bad.length, o.n, bad);
    } return L.splice(0).join('\n');
  },
  /* 存檔碼：在設定裡貼上 1.1.0 複製出來的字串 */
  async code() {
    const o = __old.find(x => x.n === '花窗拼滿'), was = J(o.r), btn = t => [...document.querySelectorAll('.modal .btn')].find(b => b.textContent.includes(t)); await title(); M.wipe(); M.load(); await A.go('hub', {}, { cut: 1 }); await T.until(() => !A.going); clean();
    G.settings(); await T.until(() => btn('存檔碼')); btn('存檔碼').click(); await T.until(() => document.querySelector('.scode')); document.querySelector('.scode').value = 'VT1.' + btoa(String.fromCharCode(...new TextEncoder().encode(S({ m: J(o.m), r: was })))); btn('匯入').click(); await T.wait(1500); await T.until(() => A.name === 'hub' && !A.going);
    ok(home(M.d) === home(J(o.m)) && run(M.loadRun()) === run(was), '匯入舊的存檔碼'); ok(/繼續冒險/.test(document.querySelector('.menu').textContent), '匯入後可以繼續冒險'); const c = M.pack(); M.wipe(); ok(M.unpack(c) && home(M.d) === home(J(o.m)) && run(M.loadRun()) === run(was), '再匯出、再匯入一次也一樣'); ok(!wrong().length, '匯入時沒有錯誤', wrong()); return L.splice(0).join('\n');
  },
  /* 雲端：這台裝置是空的，雲端那份是 1.1.0 寫的 */
  async cloud() {
    const o = __old.find(x => x.n === '走廊上'), doc = { v: 1, tok: 'old', dev: 'other', at: 1, ver: '1.1.0', m: o.m, r: o.r }; await title(); M.wipe(); M.d = M.fresh(); M.store.del('vitrail.cloud'); clean(); let put = 0;
    window.claude = { use: async n => n === 'user' ? { id: async () => 'u' } : { doc: () => ({ set: async () => { put++; }, onSnapshot: f => { setTimeout(() => f({ exists: true, data: () => doc, metadata: {} }), 50); } }) } }; await A.go('hub', {}, { cut: 1 }); await T.until(() => !A.going); G.cloud.start(); await T.until(() => M.d.runs === J(o.m).runs && M.peekRun(), 15000);
    ok(home(M.d) === home(J(o.m)) && M.loadRun() && run(M.loadRun()) === run(J(o.r)), '接上舊版寫的雲端存檔'); ok(!put, '沒有拿空的進度蓋掉雲端', put); ok(!wrong().length, '接上雲端時沒有錯誤', wrong()); return L.splice(0).join('\n');
  },
  /* 規則改過的那一場：舊的墓王戰沒有衛兵，也要能打完、走到下一層 */
  async play(n) {
    const o = __old.find(x => x.n === n), f = J(o.r).floor; await load(o); clean(); T.r = M.loadRun(); const t = setInterval(() => { if (T.r && T.r.floor > f && A.name === 'delve') T.stop = 1; }, 200), r = await T.auto({ runs: 1, god: 1, coach: 0, tour: 0, seed: 'u', reload: 0 }); clearInterval(t);
    ok(r.cnt.繼續冒險 && !r.bad.length && (r.runs.length ? r.runs[0].win : T.r.floor > f), n + '：接著玩，打贏首領', [r.bad, r.runs]); return L.splice(0).join('\n');
  }
};
'OK 準備好了'
