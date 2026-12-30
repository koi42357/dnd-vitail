/* 擲骰或抽卡之後重新整理：點數、結果、靈感、卡片都和沒有重新整理時一樣，不能免費再來一次；沒有這些紀錄的舊存檔照常讀。
   重新整理的做法和真的一樣：離開時存檔（app.js 的 beforeunload），再從存檔讀回來 */
await T.rdy; WARP.play(); const L = [], A = G.app, M = G.Meta, CK = G.Check, ok = (c, n, x) => L.push((c ? 'OK ' : 'NG ') + n + (c ? '' : '　' + JSON.stringify(x))), q = s => document.querySelector(s); let dice = [];
const roll0 = CK.roll; CK.roll = function (...a) { const r = roll0.apply(this, a); dice.push(r.die); return r; };
const play0 = G.Explore.play; let shown = null; G.Explore.play = function (run, e, o, hi, roll, rng) { shown = roll && roll.die; return play0.call(this, run, e, o, hi, roll, rng); };
const reload = async run => { A.cur.save(); const s = M.loadRun(); A.go('title', {}, { cut: 1 }); await T.until(() => A.name === 'title' && !A.going); M.saveRun(s); G.places.resume(M.loadRun()); await T.until(() => A.name === 'delve' && !A.going); T.r = A.dv.run; return T.r; };
const state = r => JSON.stringify([r.insp, r.gold, r.light, r.items, r.party.map(h => [h.hp, h.scars]), r.tasks, r.stats.nat1, r.stats.nat20, r.stats.reroll || 0, r.rs, r.held || 0]);
/* 開一個有檢定的選項擲下去。cut：'' 不重整、'die' 點數出來後、'again' 決定要不要重擲時、're' 重擲之後 */
const press = p => { const b = [...document.querySelectorAll('.again button')][p ? 0 : 1]; if (b) b.click(); };
const once = async (at, seed, cut, want) => {
  dice = []; shown = null; await T.jump({ at, seed }); let run = A.dv.run; const e = run.map.ents.find(x => x.k === at.split(/[-:]/)[1] && T.near(x)); run.insp = 3; if (e.k === 'trap') e.seen = 1; dice = []; A.go('delve', { run }, { cut: 1 }); await T.until(() => A.dv && A.dv.run === run && !A.dv.lock && !A.going); const go = () => A.dv.act(0);
  go(); await T.until(() => q('.evp:not(.out) .op')); const k = G.acting.ask, m = k.M.find(x => x.c && !x.why); if (!m) return null; await T.wait(400); k.focus(m); m.hi = m.hs.filter(x => !x.off).sort((a, b) => a.p - b.p)[0].k; /* 派最沒把握的人，才會有失敗和重擲 */ k.go(m); await T.until(() => dice.length); if (cut === 'die') run = await reload(run);
  const over = () => shown != null && q('.evp.told'), ask = () => q('.again'); await T.until(() => over() || ask(), 20000);
  if (ask()) { if (cut === 'again') { run = await reload(run); await T.until(() => over() || ask(), 20000); } if (ask()) { const n = dice.length; press(want); if (want) { await T.until(() => dice.length > n); if (cut === 're') run = await reload(run); } await T.until(over, 20000); } }
  return { dice: dice.slice(), shown, s: state(run), held: run.held };
};
const same = (a, b) => a && b && a.s === b.s && a.shown === b.shown && a.dice.join() === b.dice.join();
const seen = []; let fail = 0, n = 0; for (const [at, name] of [['1-event:lost_soldier', '事件'], ['1-chest', '寶箱'], ['1-trap', '陷阱']]) for (const seed of ['h1', 'h22', 'h35', 'h42'] /* 後三個第一顆骰子是 1 或 2 */) for (const want of [0, 1]) {
  const a = await once(at, seed, '', want); if (!a) continue; if (a.dice.length > 1) fail++; seen.push(a.dice.join('→')); for (const cut of ['die', ...(a.dice.length > 1 ? ['again', 're'] : [])]) { n++; const b = await once(at, seed, cut, want); if (!same(a, b)) ok(0, `${name} ${seed} ${cut}`, [a, b]); else if (b.held) ok(0, `${name} ${seed} 結算後沒有清掉`, b.held); }
}
ok(n >= 12 && fail > 0, `重整 ${n} 次，點數、結果、靈感都一樣（其中 ${fail} 組有重擲）`, [n, fail, seen]);
/* 商店殺價 */
const shop = async cut => { await T.jump({ at: '1-shop', seed: 'h1' }); let run = A.dv.run; dice = []; A.dv.act(0); const b = () => [...document.querySelectorAll('.evp.shop button')].find(x => /殺價/.test(x.textContent)); await T.until(b); run.insp = 0; b().click(); await T.until(() => q('.evp.solo .op')); await T.wait(300); q('.evp.solo .op').click(); await T.until(() => dice.length, 3000); if (!dice.length) q('.evp.solo .op').click(); await T.until(() => dice.length); if (cut) run = await reload(run); const e = run.map.ents.find(x => x.k === 'shop' && x.stock); await T.until(() => e.stock.haggle, 20000); return JSON.stringify([dice, e.stock.haggle, run.held || 0]); };
const s0 = await shop(0), s1 = await shop(1); ok(s0 === s1, '商店殺價重整後一樣', [s0, s1]);
/* 升級的卡片 */
await T.jump({ at: '1', seed: 'h1' }); { let run = A.dv.run; run.pending.push('level'); A.go('delve', { run }, { cut: 1 }); const names = () => [...document.querySelectorAll('.prow > *')].map(x => x.textContent).join('|'); await T.until(() => names()); await T.wait(300); const a = names(); A.cur.save(); const s = M.loadRun(); run = s; A.go('delve', { run }, { cut: 1 }); await T.until(() => A.dv.run === s && names()); await T.wait(300); const P = [...document.querySelectorAll('.prow')].pop(), b = [...P.children].map(x => x.textContent).join('|'); ok(a.includes(b) && b.length > 10, '升級的卡片重整後一樣', [a, b]); }
/* 舊存檔：沒有 held、hand */
await T.jump({ at: '1', seed: 'h2' }); { const run = await reload(A.dv.run); await T.until(() => !A.dv.lock); ok(!run.held && !run.hand && !A.dv.lock, '舊存檔照常讀', 0); }
ok(!errs.length && !(A.errs || []).length, '沒有錯誤', [errs, A.errs]); L.join('\n')
