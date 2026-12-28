/* 事件檢查：事件、寶箱、陷阱、密室、菁英，每一種都打開選項，標準與大字各量一次：窗、字、人選、按鈕都在畫面裡、沒有互相蓋到、按得到；指著每一扇窗時的說明也放得下。
   由 tests/run.py 的 event 項目呼叫（用模擬時鐘，不畫圖），每換一個螢幕大小呼叫一次 EVENT(名稱, 隊伍, 東西有沒有帶滿)；RESULT 量每個選項的結果畫面。 */
(() => {
  const box = e => e.getBoundingClientRect(), /* 文字真正佔的範圍，不含快捷鍵 */ text = e => { const L = [], w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); for (let x; (x = w.nextNode());) { if (!x.data.trim() || x.parentElement.closest('kbd')) continue; const r = document.createRange(); r.selectNodeContents(x); L.push(...[...r.getClientRects()].filter(q => q.width > 1)); } return { left: Math.min(...L.map(q => q.left)), right: Math.max(...L.map(q => q.right)), top: Math.min(...L.map(q => q.top)), bottom: Math.max(...L.map(q => q.bottom)) }; }, seen = e => box(e).width > 1 && box(e).height > 1 && e.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  const cross = (a, b, m = 2) => { const w = Math.min(a.right, b.right) - Math.max(a.left, b.left), h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top); return w > m && h > m ? ` ${Math.round(w)}×${Math.round(h)}` : ''; }, still = p => { for (const a of p.getAnimations({ subtree: true })) if (a.effect.getComputedTiming().iterations !== Infinity) a.finish(); };
  /* 圓的東西，四個角是空的 */
  const ball = r => { const k = Math.min(r.width, r.height) * .12; return { left: r.left + k, right: r.right - k, top: r.top + k, bottom: r.bottom - k }; };
  const look = (p, bad, id) => {
    const q$ = s => [...p.querySelectorAll(s)].filter(seen), W = q$('.wn'), etx = p.querySelector('.etx'), L = [], add = (k, w, r) => L.push([k, w, r]);
    add('標題', 0, text(p.querySelector('h2'))); if (etx && seen(etx)) { add('內文', 0, box(etx)); if (etx.scrollHeight > etx.clientHeight + 2 && !/auto|scroll/.test(getComputedStyle(etx).overflowY)) bad.push(id + '：內文被切掉'); } q$('.leave').forEach(e => add('離開', 0, box(e)));
    W.forEach((w, i) => { const n = `第 ${i + 1} 扇的`, s = x => [...w.querySelectorAll(x)].filter(seen); s('.gl').forEach(e => add(n + '窗', w, box(e))); s('.t').forEach(e => { const r = text(e); add(n + '名稱', w, r); if (e.scrollWidth > e.clientWidth + 2) bad.push(`${id}：${n}名稱被切掉`); }); s('.hfc').forEach(e => add(n + '人選', w, ball(box(e)))); });
    for (const [k, , r] of L) if (r.left < -1 || r.right > innerWidth + 1 || r.top < -1 || r.bottom > innerHeight + 1) bad.push(`${id}：${k}超出畫面`);
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const [a, u, x] = L[i], [b, v, y] = L[j]; if (u && u === v && /窗|人選/.test(a) && /窗|人選/.test(b) && a !== b) continue; const c = cross(x, y); if (c) bad.push(`${id}：${a}和${b}疊了${c}`); }
    /* 窗裡：成功率、好處與壞處、屬性不能疊在一起 */
    W.forEach((w, i) => { const R = [...w.querySelectorAll('.stt,.pc,.ok .hn>*,.no .hn>*,.csts,.gl>em')].filter(seen).map(e => [e, e.matches('i:not(.ic),.pc') ? text(e) : box(e)]); for (let a = 0; a < R.length; a++) for (let b = a + 1; b < R.length; b++) { /* 圖示和它自己的數字是一組 */ if (R[a][0].closest('.hn') && R[a][0].closest('.hn') === R[b][0].closest('.hn')) continue; const c = cross(R[a][1], R[b][1], 1.5); if (c) bad.push(`${id}：第 ${i + 1} 扇裡「${R[a][0].textContent}」和「${R[b][0].textContent}」疊了${c}`); } const g = box(w.querySelector('.gl')); for (const [e, r] of R) if (r.left < g.left || r.right > g.right || r.bottom > g.bottom + 1) bad.push(`${id}：第 ${i + 1} 扇的「${e.textContent || '圖示'}」掉到窗外 ${Math.round(Math.max(g.left - r.left, r.right - g.right, r.bottom - g.bottom))}`); });
    for (const [s, n] of [['.op', '窗'], ['.hfc:not(.off)', '人選'], ['.leave', '離開']]) for (const e of q$(s)) { const t = s === '.op' ? e.querySelector('.gl') : e, r = box(t), z = document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2); if (!z || z.closest(s.split(':')[0]) !== e) bad.push(`${id}：${n}「${(e.getAttribute('aria-label') || e.textContent).slice(0, 8)}」按不到，被 ${z ? z.className || z.tagName : '畫面外'} 擋住`); }
  };
  /* 要量的場景：每個事件（連同後續的步驟）、每種寶箱與它的狀態、陷阱、密室、菁英 */
  const scenes = () => {
    const L = []; for (const d of G.all('event')) for (const node of ['', ...Object.keys(d.nodes || {})]) L.push([d.name + (node && '・' + node), { k: d.special === 'seal' ? 'seal' : 'event', guard: 'puzzle', ev: d.id, node }]);
    for (const [kind, ...S] of [['plain', '', 'lock', 'stuck', 'trap', 'mimic', 'safe', 'unsure'], ['gold', '', 'lock'], ['cursed', '']]) for (const st of S) L.push([G.CHEST.name(kind) + (st && '・' + st), { k: 'chest', kind, st: st === 'stuck' ? 'lock' : st, stuck: st === 'stuck' }]);
    for (const t of G.all('trap')) L.push([t.name, { k: 'trap', kind: t.id, seen: 1 }]); for (const kind in G.SECRET) L.push(['密室・' + kind, { k: 'secret', kind }]);
    const B = new Set(); for (const g of G.all('group')) { const id = g.m[0]; if (g.elite && !B.has(id)) { B.add(id); L.push(['菁英・' + G.get('monster', id).name, { k: 'elite', g: g.id, fig: id }]); } } return L;
  };
  /* rich：東西帶滿，每個選項都打得開；不然就是身無分文，選項上著鎖 */
  const ready = async (party, rich) => {
    const A = G.app; if (A.name !== 'delve') await T.jump({ at: '1-event', seed: '7', party }); await T.wait(300); const run = A.dv.run, e = window.__ent = run.map.ents.find(x => x.k === 'event') || window.__ent;
    Object.assign(run, { gold: rich ? 300 : 0, keys: rich ? 2 : 0, insp: rich ? 3 : 0, light: rich ? 80 : 10, items: rich ? ['bomb', 'holywater', 'oil', 'ration', 'crowbar', 'rope', 'potion'] : [] }); if (rich) while (run.dice.length < 7) run.dice.push(Object.assign({}, run.dice[0], { type: 'plain' })); if (run.map.secret) run.map.secret.found = 1; return { A, run, e, at: { id: e.id, x: e.x, y: e.y } };
  };
  /* 逐一打開每個場景，交給 fn 量，再離開。回傳量了幾個 */
  const tour = async ({ A, run, e, at }, bad, fn) => {
    let n = 0; for (const [id, o] of scenes()) {
      for (const k in e) delete e[k]; Object.assign(e, at, o); const sc = G.Explore.scene(run, e); if (!sc.ops || !sc.ops.length || !G.Event.ops(run, sc).length) continue; A.dv.dg.refresh(e); const go = G.scene.open(A.dv, e); if (!await T.until(() => document.querySelector('.evp:not(.out) .op'), 6000)) { bad.push(id + '：選項沒有打開'); continue; } n++; const p = document.querySelector('.evp:not(.out)'), k = G.acting.ask;
      await fn({ id, sc, p, k }); G.Meta.d.set.text = 1; A.apply(); if (k.o.leave) k.leave(); else k.end(null); await go; await T.wait(60);
    } return n;
  };
  const line = (t, L) => `${L.length ? 'NG' : 'OK'} ${t}${L.length ? `：${L.length} 處，例如 ${[...new Set(L)].slice(0, 7).join('、')}` : ''}`, size = (A, big) => { G.Meta.d.set.text = big ? 1.12 : 1; A.apply(); return T.wait(260); };
  window.EVENT = async (name, party, rich) => {
    const X = await ready(party, rich), bad = [[], []], errs0 = errs.length;
    const n = await tour(X, bad[0], async ({ id, p, k }) => {
      for (const big of [0, 1]) {
        await size(X.A, big); const at = () => k.M.map(m => { const r = box(m.box); return [r.left, r.top].map(Math.round).join(); }).join(' '); still(p); if (!k.f) look(p, bad[big], id); const at0 = at();
        /* 指著每一扇窗：人選圈和說明只有這時候才出現，版面不能跟著跳 */
        for (const m of k.M) {
          k.light(m); await T.wait(30); still(p); const me = `${id}「${m.t}」`; look(p, bad[big], me); if (at() !== at0) bad[big].push(`${me}：指到這一扇時版面跳動`); const ds = p.querySelector('.dsc .on'); if (!ds) continue; const r = text(ds); if (r.bottom > innerHeight + 1 || r.right > innerWidth + 1 || r.left < -1) bad[big].push(`${me}：說明超出畫面 ${Math.round(r.bottom - innerHeight)}`);
          for (const w of p.querySelectorAll('.wn .gl,.wn .hfc,.wn .t,.leave')) if (seen(w)) { const c = cross(r, w.matches('.hfc') ? ball(box(w)) : w.matches('.t') ? text(w) : box(w), 3); if (c) { bad[big].push(`${me}：說明蓋到${w.matches('.t') ? '名稱' : w.matches('.hfc') ? '人選' : w.matches('.gl') ? '窗' : '離開'}${c}`); break; } }
        }
      }
    });
    /* 商店殺價：同一扇窗，單獨跳出來 */
    for (const big of [0, 1]) { await size(X.A, big); const go = G.scene.check(X.run, G.Shop.haggle.check, { t: '「哦？想跟浣熊談價錢？」成功全部八折，失敗貴一成。' }); await T.wait(400); const p = document.querySelector('.evp.solo'); still(document.body); look(p, bad[big], '殺價'); p.querySelector('.leave').click(); await go; await T.wait(300); } await size(X.A, 0);
    const out = [line(`${name} ${n} 個場景的選項`, bad[0]), line(`${name} ${n} 個場景的選項（大字）`, bad[1])]; if (errs.length > errs0) out.push('NG ' + name + ' 錯誤 ' + errs[errs0]); return out.join('\n');
  };
  /* 每個選項的成功與失敗各演一次（在複製出來的進度上執行，不會影響下一個），量結果的標題、內文、得失、按鈕 */
  window.RESULT = async (name, party) => {
    const X = await ready(party, 1), bad = [[], []], errs0 = errs.length; let n = 0, roll = 0;
    await tour(X, bad[0], async ({ id, sc, p }) => {
      for (const { o, why } of G.Event.ops(X.run, sc)) for (const r of why ? [] : o.check ? [{ ok: 1, crit: 1, die: 20 }, { ok: 0, die: 5 }] : [null]) {
        const R = JSON.parse(JSON.stringify(X.run)), e = R.map.ents.find(x => x.id === X.at.id) || Object.assign({}, X.e); let E; try { E = G.Explore.play(R, e, o, o.check || o.who ? 0 : null, r, new G.RNG('r' + n)); } catch (x) { bad[0].push(`${id}「${o.t}」：${x.message}`); continue; } const fight = E.after.some(a => a.t === 'fight'), me = `${id}「${o.t}」${r ? r.ok ? '成功' : '失敗' : ''}`, done = G.scene.tell(p, sc, E, { roll: r, next: fight ? '迎戰' : '繼續', cls: fight ? 'ruby' : 'gold' }); n++;
        for (const big of [0, 1]) {
          await size(X.A, big); still(p); const L = [['標題', 'h2'], ['內文', '.etx'], ['得失', '.lg'], ['按鈕', '.eok .btn']].flatMap(([k, s]) => [...p.querySelectorAll('.res ' + s)].filter(seen).map(e => [k, k === '標題' ? text(e) : box(e), e])), etx = p.querySelector('.res .etx'); if (etx && etx.scrollHeight > etx.clientHeight + 2) roll++;
          for (const [k, q, el] of L) { if (q.left < -1 || q.right > innerWidth + 1 || q.top < -1 || q.bottom > innerHeight + 1) bad[big].push(`${me}：${k}超出畫面`); if (k === '得失' && el.scrollWidth > el.clientWidth + 2) bad[big].push(`${me}：得失「${el.textContent}」被切掉`); }
          for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const c = cross(L[i][1], L[j][1]); if (c) bad[big].push(`${me}：${L[i][0]}和${L[j][0]}疊了${c}`); }
          const b = p.querySelector('.eok .btn'), q = box(b), z = document.elementFromPoint((q.left + q.right) / 2, (q.top + q.bottom) / 2); if (!z || z.closest('.btn') !== b) bad[big].push(`${me}：按鈕按不到，被 ${z ? z.className || z.tagName : '畫面外'} 擋住`);
        }
        await size(X.A, 0); p.querySelector('.eok .btn').click(); await done;
      }
    });
    const out = [line(`${name} ${n} 種結果`, bad[0]), line(`${name} ${n} 種結果（大字）`, bad[1])]; if (roll) out.push(`（${roll} 次內文要捲動）`); if (errs.length > errs0) out.push('NG ' + name + ' 錯誤 ' + errs[errs0]); return out.join('\n');
  };
})();
