/* 前後位置：選角色、迷宮、戰鬥都能拖人、按鈕、用鍵盤換，最右邊的是第一個（站最前面）。
   由 tests/run.py 的 seats 項目呼叫。 */
window.SEATS = async () => {
  const A = G.app, $$ = (s, r) => [...(r || document).querySelectorAll(s)].filter(e => e.offsetWidth), box = e => e.getBoundingClientRect(), out = [], ck = (n, v, m) => out.push(`${v ? 'OK' : 'NG'} ${n}${v ? '' : '：' + JSON.stringify(m)}`);
  const key = (code, o) => { dispatchEvent(new KeyboardEvent('keydown', Object.assign({ key: code.slice(-1), code, bubbles: true, cancelable: true }, o))); dispatchEvent(new KeyboardEvent('keyup', { key: code.slice(-1), code, bubbles: true })); };
  const ptr = (e, t, x, y) => e.dispatchEvent(new PointerEvent(t, { clientX: x, clientY: y, pointerId: 7, pointerType: 'mouse', button: 0, bubbles: true, cancelable: true }));
  const drag = async (e, x1, drop) => { const r = box(e), x = r.left + r.width / 2, y = r.top + r.height / 2; ptr(e, 'pointerdown', x, y); for (const k of [.1, .5, 1]) ptr(window, 'pointermove', x + (x1 - x) * k, y); await T.wait(300); if (drop !== 0) { ptr(window, 'pointerup', x1, y); await T.wait(500); } return () => ptr(window, 'pointermove', x, y); }, mid = e => box(e).left + box(e).width / 2;
  /* 選角色 */
  G.Meta.d.lastParty = ['fighter', 'rogue', 'wizard']; await A.go('select', {}, { cut: 1 }); await T.wait(500);
  const who = () => $$('.spt[data-c]').map(e => e.dataset.c).join(), S = i => $$('.spt[data-c]')[i];
  ck('選角色：第一位站最右邊', who() === 'wizard,rogue,fighter', who()); await drag(S(2), mid(S(0))); ck('選角色：把最前面的拖到最後面', who() === 'fighter,wizard,rogue', who());
  key('KeyE', { shiftKey: true }); await T.wait(400); ck('選角色：Shift＋E 往前一格', who() === 'wizard,fighter,rogue', who()); $$('.sps .swp')[1].click(); await T.wait(400); ck('選角色：對調鈕', who() === 'wizard,rogue,fighter', who());
  { const r = box(S(1)), n = who(); ptr(S(1), 'pointerdown', r.left + 20, r.top + 60); ptr(window, 'pointermove', r.left + 24, r.top + 60); ptr(window, 'pointerup', r.left + 24, r.top + 60); await T.wait(200); ck('選角色：只是點一下不算拖', who() === n, who()); }
  await drag(S(0), mid(S(2))); const want = who().split(',').reverse().join(); $$('.btn.go').pop().click(); await T.wait(2500); ck('出發以後照玩家排的站', G.Meta.d.lastParty.join() === want && A.cur && A.d3 !== 0, [G.Meta.d.lastParty, want]);
  /* 迷宮 */
  await T.delve({ party: 'fighter,wizard,cleric', seed: 'w1', floor: 1, biome: 'crypt' }); await T.wait(500); const R = T.r, P = () => R.party.map(h => h.cls).join(), D = i => $$('.dpc')[i], d0 = R.pos.d;
  await drag(D(2), mid(D(1))); ck('迷宮：拖人', P() === 'wizard,fighter,cleric', P()); $$('.dp .swp')[0].click(); await T.wait(400); ck('迷宮：對調鈕', P() === 'wizard,cleric,fighter', P());
  key('KeyE', { shiftKey: true }); await T.wait(400); ck('迷宮：Shift＋E 換位置，不會轉向', P() !== 'wizard,cleric,fighter' && R.pos.d === d0, [P(), R.pos.d]);
  D(0).click(); await T.wait(400); const on = document.querySelector('.modal .tab.on'); ck('點頭像打開的是那個人', on && on.textContent.includes(R.party[2].name), on && on.textContent); for (const m of G.ui.modals.slice()) m.close(null); await T.wait(300);
  /* 戰鬥 */
  await T.battle({ party: 'fighter,rogue,cleric', seed: 's4', floor: 1, biome: 'crypt', lvl: 5 }); const B = A.bt, C = B.C, row = () => B.row().map(h => h.cls).join(), H = c => C.heroes.find(h => h.cls === c), X = c => B.b3.st.project([B.b3.units.get(H(c).uid).home[0], 0, B.b3.units.get(H(c).uid).home[1]])[0], body = c => B.u.get(H(c).uid).body;
  if (C.move) {
    const f = H('fighter'), r = H('rogue'), a = f.acts, tg = () => C.live().map(q => q.intent && q.intent.tg.join()).join('|'), t0 = tg(), top = () => $$('.utop .id').map(e => e.innerHTML.length).join(); ck('戰鬥：第一位站最右邊', row() === 'cleric,rogue,fighter', row());
    const back = await drag(body('fighter'), X('rogue'), 0); ck('戰鬥：拖著的時候先預告，還沒真的換', B.swC && row() === 'cleric,rogue,fighter' && f.acts === a && tg() === t0, [row(), f.acts]); back(); await T.wait(300); ck('戰鬥：拖回來就取消', !B.swC, 1); ptr(window, 'pointerup', 0, 0); await T.wait(500); ck('戰鬥：取消不花行動點', row() === 'cleric,rogue,fighter' && f.acts === a, [row(), f.acts]);
    await drag(body('fighter'), X('rogue')); await T.idle(); ck('戰鬥：放手才走過去，花 1 個行動點', row() === 'cleric,fighter,rogue' && f.acts === a - 1, [row(), f.acts]); key('KeyE', { shiftKey: true }); await T.wait(300); await T.idle(); ck('戰鬥：馬上走回來，行動點還給他', row() === 'cleric,rogue,fighter' && f.acts === a, [row(), f.acts]);
    B.setHero(r.uid); await T.wait(400); const n = $$('.swp.show').length, b = r.acts; const c = H('cleric'), c0 = c.acts; await drag(body('cleric'), X('fighter')); await T.idle(); ck('戰鬥：身手普通的走兩格要花兩點', row() === 'rogue,fighter,cleric' && c.acts === c0 - 2, [row(), c.acts]); ck('戰鬥：點數用完還是選著他，可以反悔', B.sel.h === c.uid && $$('.swp.show.free').length > 0, B.sel.h); await drag(body('rogue'), X('cleric')); await T.idle(); ck('戰鬥：身手好的走兩格只花一點', row() === 'fighter,cleric,rogue' && r.acts === b - 1, [row(), r.acts]); ck('戰鬥：走得到的地方才有鈕', n === 2, n);
  }
  ck('沒有錯誤', !A.errs.length, A.errs); return out.join('\n');
};
/* 對調鈕和光球不壓到名字，應對的圖示不壓到隔壁的血條。大隻的怪物會讓鏡頭拉遠，大家站得更近 */
window.SEATFIT = async size => {
  const out = [], $$ = s => [...document.querySelectorAll(s)].filter(e => e.offsetWidth), hit = (a, b) => { const p = a.getBoundingClientRect(), q = b.getBoundingClientRect(); return Math.min(p.right, q.right) - Math.max(p.left, q.left) > 1 && Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > 1; };
  for (const [n, o] of [['小怪', { biome: 'crypt' }], ['一群', { biome: 'crypt', g: 'c_pack' }], ['首領', { biome: 'crypt', boss: 1 }]]) for (const party of ['rogue,fighter,cleric', 'cleric,barbarian,fighter']) {
    try { await T.battle(Object.assign({ party, seed: 's4', floor: 1, lvl: 5 }, o)); } catch (e) { if (o.g) continue; throw e; } const B = G.app.bt, f = B.C.heroes.find(h => h.cls === 'fighter'); await T.idle(); const bad = [];
    for (const h of B.C.heroes) { B.setHero(h.uid); await T.wait(500); for (const s of $$('.swp.show')) { for (const u of $$('.uplate .unm span')) for (const p of [s, ...s.querySelectorAll('.pip')]) if (p.offsetWidth && hit(p, u)) bad.push(h.name + '的對調鈕壓到 ' + u.textContent); } }
    for (const b of $$('.uplate .rbg')) for (const u of $$('.uplate')) if (!u.contains(b) && [...u.querySelectorAll('.unm span,.hp')].some(e => hit(b, e))) bad.push('應對的圖示壓到 ' + u.textContent.slice(0, 4)); out.push((bad.length ? 'NG ' : 'OK ') + `${size}・${n}・${party}：` + (bad.length ? [...new Set(bad)].join('、') : '沒有壓到'));
  }
  return out.join('\n');
};
