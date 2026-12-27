/* 模擬工具的保證：同一個種子每次一樣、不畫圖不影響結果、時鐘聽話、跳關到得了、規則模擬不受前一趟影響。
   前幾頁各自把紀錄放進 sessionStorage，最後一頁比對 */
const SIM = async tag => {
  await T.rdy; const L = [], ok = (c, n, x) => L.push((c ? 'OK ' : 'NG ') + n + (c ? '' : '　' + JSON.stringify(x))), mem = k => JSON.parse(sessionStorage.getItem('sim.' + k) || 'null');
  if (tag === 'clock') {
    const t = WARP.now; await WARP.sleep(80); ok(WARP.now === t, '開好機後時鐘停住', [t, WARP.now]); await WARP.step(3); ok(WARP.now === t + 150, '單步走三格', WARP.now - t); await WARP.run(1000); ok(WARP.now === t + 1150, '走一秒', WARP.now - t); await WARP.to(t + 2000); ok(WARP.now === t + 2000, '走到指定時刻', WARP.now - t);
    let f = 0; setTimeout(() => { f = 1; }, 500); ok(await WARP.until(() => f, 5000) && WARP.now === t + 2500, '走到條件成立', WARP.now - t); ok(!await WARP.until(() => 0, 300), '條件一直不成立會停下來', WARP.now - t); WARP.speed(10); await WARP.step(2); ok(WARP.now === t + 2820, '改變每格的時間', WARP.now - t);
    for (const [at, scr] of [['2', 'delve'], ['3-route', 'route'], ['1-boss', 'battle'], ['3-boss', 'battle'], ['1-chest', 'delve'], ['2-battle:' + G.all('group').find(g => g.biome === 'frost').id, 'battle']]) { let r; try { r = await T.jump({ at, seed: 'a' }); } catch (e) { r = { err: e.message }; } ok(!r.err && G.app.name === scr && r.party.every(h => h.hp > 0) && !WARP.live, '跳到 ' + at, r.err || G.app.name); }
    const p = ['wizard', 'paladin', 'bard'], w = s => JSON.stringify(Sim.walk(p, s, {})), a = w('x'); for (let i = 0; i < 6; i++) Sim.walk(['rogue', 'monk', 'cleric'], 'y' + i, {}); ok(w('x') === a, '規則模擬不受前面幾趟影響'); ok(!errs.length, '沒有錯誤', errs); return L.join('\n');
  }
  const seed = tag === 'other' ? 'sim2' : 'sim'; await T.jump({ at: '1', seed }); T.auto({ seed, runs: 1, skip: 1, vt: 60 }); const done = await WARP.until(() => T.out.done, 1e6), r = { fp: T.out.fp, n: T.out.tr.length, now: WARP.now, mr: Math.random() }; sessionStorage.setItem('sim.' + tag, JSON.stringify(r)); ok(done && r.n > 30, `${tag} 玩得下去`, r); ok(!T.out.bad.length, `${tag} 沒有問題`, T.out.bad);
  if (tag === 'other') { const [a, b, d] = ['one', 'two', 'draw'].map(mem), s = JSON.stringify; ok(s(a) === s(b), '同一個種子兩次完全相同', [a, b]); ok(s(a) === s(d), '有沒有畫圖，結果都一樣', [a, d]); ok(a && a.fp !== r.fp, '換種子就不同', [a, r]); } return L.join('\n');
};
