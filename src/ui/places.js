/* 商人、營地、路線選擇與樓層開場 */
(function (G) {
  'use strict';
  const U = G.ui, h = U.h, A = G.app, R = G.Run, X = G.Explore, D = G.Dungeon, M = G.Meta, SC = G.scene, P = G.places = {};
  /* ---------- 浣熊商人 ---------- */
  const HI = ['「歡迎歡迎！異界裡唯一不咬人的店。」', '「手別亂摸，摸了就要買。」', '「這顆骰子？前一個主人用不到了。」', '「給你打八折！……以剛剛漲過的價格來算。」', '「我不問東西從哪來，你也別問。」'];
  P.shop = async function (dv, e) {
    const run = dv.run, S = G.Shop, dg = dv.dg; if (!e.stock) { S.make(run, e, A.rng(run)); A.save(run); } dv.el.classList.add('inev'); U.sfx('merchant_hi'); A.music('merchant'); await dg.focus(e, { k: 1.18, sx: .56 }); if (dv.dead) return; const p = SC.panel(dv, 'shop'); let say = HI[G.hash(run.seed + run.floor) % HI.length], end; const done = new Promise(r => { end = r; }); const rar = { relics: i => U.RAR[G.get('relic', i).rar][1], dice: i => G.get('die', i).c, items: i => G.get('item', i).c };
    /* 成交時，商人會高興一下 */
    const cheer = () => { const q = dg.focused; if (q && q.a[0]) G.Anim.play(q.a[0], 'buff'); };
    const good = (kind, x, i) => { const d = G.get({ relics: 'relic', dice: 'die', items: 'item' }[kind], x.id), pr = S.price(run, e, x.p), poor = run.gold < pr; return h('button.good' + (x.sold ? '.sold' : poor ? '.poor' : ''), { style: { '--rc': rar[kind](x.id) || '#c9a45a' }, tip: () => kind === 'relics' ? U.relicTip(x.id) : kind === 'dice' ? U.dieTip(x.id) : U.itemTip(x.id), onclick: async () => { if (x.sold) return; if (poor) { say = '「看看可以，錢不夠可不行。」'; U.sfx('error'); return draw(); } let hi = null; if (kind === 'relics' && d.slot === 'hero') { hi = await G.tasks.hero(run, { title: `誰來裝備「${d.name}」？`, back: '返回', why: j => run.party[j].items.length >= R.gearMax(run) ? '裝備欄已滿' : '', info: j => `裝備 ${run.party[j].items.length}／${R.gearMax(run)}` }); if (hi == null) return; } const w = S.buy(run, e, kind, i, hi); if (w) { say = `「${w}啊，客人。」`; U.sfx('error'); return draw(); } U.sfx('buy'); cheer(); if (kind !== 'items') M.see(kind === 'relics' ? 'relic' : 'die', x.id); say = '「好眼光！概不退換。」'; A.save(run); draw(); dv.hud(); } }, kind === 'dice' ? U.die(x.id) : U.icon(d.icon, d.c), h('div', h('b', d.name), h('small', { html: U.about(d, 1) /* 貨架放不下味道那句，指到才看得到 */ })), h('span.pr', x.sold ? '售出' : [U.icon('coin', '#ffd35a'), String(pr)])); };
    /* 服務：恢復、驅咒、鑰匙、敲碎骰子 */
    const SAY = { cut: '「喀啦！聽，多清脆。」', heal: '「我奶奶的配方，別問裡面有什麼。」', uncurse: '「呸呸呸，走開走開。好了。」', key: '「撿到的。真的是撿到的。」' };
    const serve = async s => { if (s.off || run.gold < S.price(run, e, s.p)) return U.sfx('error'); if (s.id === 'cut' && !(await G.tasks.cut(run, '返回'))) return; S.serve(run, e, s.id); U.sfx(s.id === 'heal' ? 'heal' : 'buy'); cheer(); say = SAY[s.id]; A.save(run); draw(); dv.hud(); };
    const service = s => { const pr = S.price(run, e, s.p); return h('button.good' + (s.off ? '.sold' : run.gold < pr ? '.poor' : ''), { tip: () => `<div class="tt"><h4>${s.name}</h4><p>${s.d}</p></div>`, onclick: () => { U.hideTip(); serve(s); } }, U.icon(s.icon, '#ffe0a0'), h('b', s.name), h('span.pr', U.icon('coin', '#ffd35a'), String(pr))); };
    const haggle = async () => { const r = await SC.check(run, S.haggle.check, { t: '「哦？想跟浣熊談價錢？」成功全部八折，失敗貴一成。', ent: e.id }); if (!r) return; delete run.held; S.setHaggle(e, r.roll.ok); say = r.roll.ok ? '「……你這張嘴，不去當商人可惜了。」' : '「哼！就衝你這句話，漲價！」'; A.save(run); draw(); };
    const draw = () => {
      const k = e.stock, y = p.querySelector('.goods'), top = y ? y.scrollTop : 0, sec = (t, L) => [h('h5', t), h('div.gg', L)];
      const head = h('header', h('div', h('h2', '浣熊商人・巴托'), h('span', say)), h('div.cur', U.icon('coin', '#ffd35a'), h('b', String(run.gold))));
      const goods = h('div.goods.scroll', sec('聖物與裝備', k.relics.map((x, i) => good('relics', x, i))), sec('骰子', k.dice.map((x, i) => good('dice', x, i))), sec(`道具（行囊 ${run.items.length}／${run.itemMax}）`, k.items.map((x, i) => good('items', x, i))));
      /* 服務和殺價、離開一樣固定在櫃台上，不跟著貨品捲走 */ const desk = h('div.desk', S.services(run, e).map(service));
      const foot = h('div.eok', k.haggle ? h('small', k.haggle > 0 ? '殺價成功：全部八折' : '殺價失敗：貴了一成') : U.btn('殺價', haggle, { cls: 'viol', icon: 'balance' }), U.btn('離開', () => end(), { cls: 'gold' }));
      U.put(U.clear(p), [head, goods, desk, foot]); goods.scrollTop = top;
    };
    draw(); if (run.held && run.held.ent === e.id && !e.stock.haggle) haggle(); const off = U.keys(ev => { if (U.modals.length) return; if (ev.key === 'Escape') { end(); return true; } return ev.key === 'Tab' || ev.key === 'Enter' ? undefined : true; }); await done; off(); if (!e.done) { e.done = 1; } A.save(run); p.classList.add('out'); setTimeout(() => p.remove(), 250); dv.el.classList.remove('inev'); A.music(run.biome); await dg.unfocus(); dg.refresh(e); dv.hud();
  };
  /* ---------- 營火 ---------- */
  P.talk = function (run) { const ids = run.party.filter(x => x.hp > 0).map(x => x.cls), seen = run.flags.bt = run.flags.bt || [], L = (G.BANTER || []).filter(b => b.who.every(c => ids.includes(c)) && !seen.includes(b.id)); if (!L.length) return null; const b = A.rng(run).weighted(L, x => 1 + x.who.length); seen.push(b.id); return b.lines; };
  P.camp = async function (dv, e) {
    const run = dv.run, dg = dv.dg; dv.el.classList.add('inev'); U.sfx('camp_fire'); A.music('camp'); await dg.focus(e); if (dv.dead) return; const p = SC.panel(dv, 'camp'), T = P.talk(run), talk = T ? h('div.talk', T.map(([c, t], i) => c === '*' ? h('div.nar', { style: { animationDelay: .3 + i * .7 + 's' } }, h('p', t)) : h('div', { style: { '--hc': G.get('class', c).color, animationDelay: .3 + i * .7 + 's' } }, U.face(c), h('p', h('b', run.party.find(q => q.cls === c).name), t)))) : null;
    const ops = G.Camp.ops(run).map((o, i) => ({ o, i, why: G.Event.why(run, o) })), x = await SC.ask(p, run, { name: '營火', text: T ? '你們圍著火坐下。影子在牆上靠得很近。' : '火堆劈啪作響。這一刻，異界假裝自己不存在。' }, ops, { leave: '先離開', extra: talk }); if (dv.dead) return;
    if (x) { const E = X.ev(run, e, A.rng(run)); E.text = x.o.go(E); e.done = 1; for (let k = 0; k < G.Camp.extra(run); k++) E.after.push({ t: 'card', kind: 'up', n: 3 }); run.tasks.push(...E.after); A.save(run); if (x.o.id === 'rest') U.sfx('heal'); dv.hud(); await SC.tell(p, { name: '營火' }, E); if (dv.dead) return; } p.classList.add('out'); setTimeout(() => p.remove(), 250); dv.el.classList.remove('inev'); A.music(run.biome); await dg.unfocus(); dg.refresh(e);
  };

  /* ---------- 路線：兩扇窗，選一扇走進去 ---------- */
  /* 首領的影子映在玻璃上：還沒見過的對手，先看見牠的輪廓 */
  const shadow = function (win, id) {
    const f = G.art.figures[id], W = win.width, H = win.height, s = G.art.still(id, { scale: Math.min(W * .84 / f.w, H * .52 / f.h) }), c = document.createElement('canvas'); c.width = s.width; c.height = s.height;
    const x = c.getContext('2d'); x.drawImage(s, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#06030c'; x.fillRect(0, 0, c.width, c.height);
    const g = win.getContext('2d'), k = W / 220; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.beginPath(); G.art.geo.flatten(G.art.lancetPts(220, 520, 20), true).forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0] * k, p[1] * k)); g.closePath(); g.clip(); g.globalAlpha = .9; g.shadowColor = '#06030c'; g.shadowBlur = W * .05; g.drawImage(c, (W - s.width) / 2, H * .86 - s.height); g.restore();
  };
  /* 麻煩的插圖：一扇同色的窗，裡面站著那個麻煩。L＝[插圖, 中線 x, 腳底 y, 高, 選項]，窗是 220×520 */
  P.woeArt = function (id, bio) {
    const d = G.get('woe', id), dk = k => G.lit.mix(d.c, '#0c0818', k), win = U.copy(G.art.lancet('woe' + id, [dk(.86), dk(.72), dk(.6), dk(.45), dk(.92)], 'rays')), g = win.getContext('2d'), k = win.width / 220, foes = G.all('group').filter(q => q.biome === bio), fig = m => G.get('monster', m).art || m, el = fig((foes.find(q => q.elite) || foes[0]).m[0]), gd = [...new Set(foes.filter(q => !q.elite).map(q => fig(q.m[0])))];
    const L = { moth: [['p_lamp', 110, 470, 300], ['p_moth', 60, 170, 74], ['p_moth', 164, 128, 92, { flip: 1 }], ['p_moth', 52, 296, 60, { flip: 1 }], ['p_moth', 172, 262, 66], ['p_moth', 108, 92, 52]],
      briar: [['p_thorns', 110, 250, 150, { dim: .4, wide: 1.25 }], ['p_thorns', 104, 356, 170, { dim: .2, flip: 1, wide: 1.45 }], ['p_thorns', 112, 478, 220, { wide: 1.7 }]],
      traps: [['p_trap_web', 110, 190, 120], ['p_trap_rune', 110, 322, 110], ['p_trap_spikes', 110, 462, 118]],
      cold: [['p_camp', 104, 440, 330, { hide: ['fire', 'sparks'], cold: 1, wide: 1.6 }]],
      mimic: [['mimic', 118, 236, 150, { dim: .35, flip: 1 }], ['mimic', 106, 462, 215]],
      jail: [['p_merchant', 110, 446, 250], ['p_bars', 110, 474, 330]],
      keeper: [['p_gate_' + bio, 110, 430, 330, { dim: .35 }], [el, 110, 482, 250]],
      guards: [[gd[0], 70, 220, 140, { dim: .3 }], [gd[1 % gd.length], 154, 338, 150, { dim: .15, flip: 1 }], [gd[2 % gd.length], 92, 478, 175], ['p_shard', 70, 92, 46], ['p_shard', 154, 200, 46], ['p_shard', 176, 440, 56]],
      order: [['p_shard', 110, 206, 128], ['p_shard', 110, 340, 128], ['p_shard', 110, 474, 128], ['p_no1', 60, 200, 66], ['p_no2', 60, 334, 66], ['p_no3', 60, 468, 66]] }[id] || [];
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.beginPath(); G.art.geo.flatten(G.art.lancetPts(220, 520, 20), true).forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0] * k, p[1] * k)); g.closePath(); g.clip();
    for (const [f, x, y, H, o0] of L) { const o = o0 || {}, F = G.art.figures[f]; if (!F) continue; const s = Math.min(H / F.h, 214 / F.w * (o.wide || 1)) * k, a = G.art.still(f, Object.assign({ scale: s }, o.hide ? { hide: o.hide } : null)), c = U.copy(a), q = c.getContext('2d'); q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'source-atop'; if (o.cold) { q.fillStyle = '#1c3258'; q.globalAlpha = .42; q.fillRect(0, 0, c.width, c.height); } if (o.dim) { q.fillStyle = '#08040f'; q.globalAlpha = o.dim; q.fillRect(0, 0, c.width, c.height); }
      g.save(); g.shadowColor = '#000'; g.shadowBlur = k * 10; g.translate(x * k, y * k); if (o.flip) g.scale(-1, 1); g.drawImage(c, -c.width / 2, -(F.gy || F.h) * s); g.restore(); }
    g.restore(); return win;
  };
  A.scr.route = async function (o) {
    const run = o.run, el = h('div.route'), host = { dead: 0, toBattle: b => A.go('battle', { run, b }, { by: 'shatter' }) }; let off = () => { };
    const show = () => {
      const B = X.nextBiomes(run); if (!B) { A.go('ending', { run }, { by: 'dip', d: .8 }); return; } const n = (run.floor || 0) + 1, last = M.recent().path || [], row = h('div.rts'); let lock = 0; const pick = async i => { if (lock) return; lock = 1; off(); U.sfx('stairs'); const C = [...row.children]; C[i].classList.add('sel'); C.forEach((c, k) => { if (k !== i) U.burst(c, { n: 12, t: 1000 }); }); U.sfx('glass_shatter', { vol: .6 }); await U.wait(850); const go = async w => { D.enterFloor(run, B[i], w); run.cleared = 0; A.save(run); await P.floor(run); }, W = X.nextWoes(run); if (W && !host.dead) woes(B[i], W, go); else await go(); };
      B.forEach((b, i) => { const th = G.get('biome', b), win = U.copy(G.art.lancet(th.id, th.glass, th.win)), boss = G.get('monster', th.boss), met = M.d.codex.monster[th.boss]; win.className = 'lwin'; shadow(win, boss.art || th.boss); const foes = [...new Set(G.all('group').filter(g => g.biome === b).flatMap(g => g.m))].slice(0, 7); row.append(h('button.rt1', { style: { '--c': th.accent }, tip: `<div class="tt"><h4>${th.name}</h4><p>${th.hint}</p></div>`, onclick: () => pick(i), onpointerenter: () => U.sfx('hover', { vol: .5 }) }, h('div.rw', win), h('div.ri', h('b', th.name), h('div.rf', foes.map(f => { const k = M.d.codex.monster[f]; return h('span' + (k ? '' : '.un'), { tip: k ? `<div class="tt"><h4>${G.get('monster', f).name}</h4></div>` : '<div class="tt"><h4>尚未遇過</h4></div>' }, U.fig(G.get('monster', f).art || f, 150)); })), h('small.rb', U.icon('boss', '#ff8a78'), met ? `首領　${boss.name}` : '首領　？？？'), last[n - 1] === b ? h('em', '上次走過') : null))); });
      U.put(U.clear(el), [h('div.rh', h('h2', n === 1 ? '聖窗異界的入口' : '光之階梯往下延伸')), row, n === 1 ? h('div.rparty', run.party.map(x => { const t = x.trait && G.get('trait', x.trait); return h('span', { style: { '--hc': G.get('class', x.cls).color }, tip: t ? () => U.traitTip(x.trait) : null }, U.face(x.cls), h('b', x.name), t ? h('small', `這次的特質：${t.name}`) : null); })) : null]); off = U.keys(e => { const k = +e.key; if (k === 1 || k === 2) { pick(k - 1); return true; } });
    };
    /* 異界刻度 4 以上：選好路之後，再從兩種麻煩裡挑一種帶進去。還沒挑就離開的話，回來從選路線重來，兩條路和兩種麻煩都一樣 */
    const woes = (bio, W, go) => {
      const row = h('div.rts.woes'); let lock = 0; const pick = async i => { if (lock) return; lock = 1; off(); U.sfx('stairs'); const C = [...row.children]; C[i].classList.add('sel'); U.burst(C[1 - i], { n: 12, t: 1000 }); U.sfx('glass_shatter', { vol: .6 }); await U.wait(850); await go(W[i]); };
      W.forEach((id, i) => { const d = G.get('woe', id), win = P.woeArt(id, bio); win.className = 'lwin'; row.append(h('button.rt1', { style: { '--c': d.c }, 'data-woe': id, onclick: () => pick(i), onpointerenter: () => U.sfx('hover', { vol: .5 }) }, h('div.rw', win), h('div.ri', h('p', d.line.match(/[^，]+，?/g).map(s => h('span', s)))))); });
      U.put(U.clear(el), [h('div.rh', h('h2', '帶一種麻煩進去')), row]); off = U.keys(e => { const k = +e.key; if (k === 1 || k === 2) { pick(k - 1); return true; } });
    };
    A.mood(.45); A.music(run.floor ? 'camp' : 'sanctum', { after: 1 }); return { el, leave() { host.dead = 1; off(); }, async enter() { if (await G.tasks.drain(run, host)) show(); } };
  };
  /* 樓層開場：邊載入邊顯示名稱 */
  P.floor = async function (run) {
    if (P.loading) return; P.loading = 1; /* 避免連點時重複載入 */ let shown; P.card = new Promise(r => { shown = r; }); /* 樓層標題收起時完成 */
    const th = G.get('biome', run.biome), bar = h('i'), win = U.copy(G.art.lancet(th.id, th.glass, th.win)); win.className = 'fwin'; const el = h('div.floorcard', { style: { '--c': th.accent } }, win, h('div', h('span', G.floorName(run.floor)), h('h1', th.name), h('p', th.line), h('div.fbar', bar))); document.body.append(el); await U.wait(450); const t0 = performance.now(); if (A.b3) A.b3.st.actors = []; if (G._hall) G._hall.st.actors = []; if (A.d3) { A.d3.st.actors = []; A.d3.ents.clear(); } if (A.cur && A.cur.el) A.cur.el.style.visibility = 'hidden';
    const dg = A.d3 || (A.d3 = new G.Dungeon3D()), S = G.gfx.quality < .7 ? .6 : 1, F = dg.figs(run).concat(run.party.map(x => x.cls)), W = G.setFigs(run.biome, 1); /* 戰場擺設也在這裡先畫好，進戰鬥才不會頓 */ const keep = new Set(F.concat(W, ['p_keeper'])); if (G.dropTex) G.dropTex(keep); const Q = F.map(f => [f, S]).concat(W.map(f => [f, G.setS()])); for (const [i, q] of Q.entries()) { G.atlasTex(...q); bar.style.width = (i + 1) / (Q.length + 2) * 100 + '%'; await U.wait(0); } A.d3run = null; await A.go('delve', { run }, { cut: 1 }); bar.style.width = '100%'; P.loading = 0; await U.wait(Math.max(200, 2300 - (performance.now() - t0))); el.classList.add('out'); shown(); setTimeout(() => el.remove(), 900);
  };
})(globalThis.G);
