/* 與場景互動的流程：鏡頭推近 → 選一扇窗 → 演出成敗 → 結果。左邊是場景，右邊是窗 */
(function (G) {
  'use strict';
  const U = G.ui, h = U.h, A = G.app, X = G.Explore, V = G.Event, SC = G.scene = {};
  const SND = { event: 'mystery', seal: 'bell', trap: 'mystery', gate: 'boss_roar', secret: 'door_open' };
  const hello = e => { if (e.k === 'elite') U.voice(G.get('monster', e.fig)); else if (e.k === 'chest') U.sfx(e.kind === 'cursed' ? 'whisper' : e.st === 'lock' || e.kind === 'gold' ? 'chest_locked' : 'open'); else U.sfx(SND[e.k] || 'open'); };
  /* 開鎖、拆陷阱與開箱的聲音 */
  const turn = (e, E, o, roll, safe) => { const t = o.check && o.check.tag, opened = e.k === 'chest' && e.done && !e.left, L = o.use && o.use.key || roll && roll.ok && t === 'lock' ? 'unlock' : roll && !roll.ok && t === 'lock' ? 'lock_fail' : safe || roll && roll.ok && t === 'trap' && e.k === 'chest' ? 'disarm' : e.k === 'chest' && !e.done && e.st === 'lock' ? 'chest_locked' : ''; if (L) U.sfx(L); if (opened) U.sfx('chest_open', { delay: L ? .4 : 0 }); };
  /* ---------- 面板：選項與結果都畫在同一塊（窗和擲骰在 choice.js，演出在 acting.js） ---------- */
  SC.panel = (dv, cls) => { const p = h('div.evp' + (cls ? '.' + cls : '')); dv.el.append(p); return p; };
  /* 顯示選項並等待；回傳 { o 選項, hi 去的人, roll 擲骰結果 }，離開是 null */
  SC.ask = (p, run, sc, ops, o) => new Promise(res => { p.classList.remove('told', 'dim', 'glide'); new G.choice.Ask(p, run, sc, ops, o, res); });
  /* 單獨跳出來的檢定（商店殺價）：同一扇窗，開成小視窗。回傳 { hi, roll }，反悔是 null */
  SC.check = (run, c, o) => new Promise(res => {
    let k; const p = h('div.evp.solo'), M = U.modal({ cls: 'chk', x: false, dice: 1, body: p, key: e => k.key(e) === true, onclose: v => { G.Dice.drop('check'); res(v || null); } });
    k = new G.choice.Ask(p, run, { name: '', text: (o && o.t) || '' }, [{ o: { t: (G.STATS[c.s] || '運氣') + '檢定', check: c }, i: 0, why: null }], { leave: '先不要', solo: 1, ent: o && o.ent }, v => setTimeout(() => M.close(v), v ? 500 : 0)); k.focus(k.M[0]);
  });
  /* 顯示結果並等待確認。字放在旁邊的一欄，事件本身留在畫面裡繼續演 */
  const LOG = (L, box, row, t) => h('div.' + box, L.map((l, i) => h('div' + row + (l.good ? '.good' : '.badl'), { style: { animationDelay: t + i * .1 + 's' } }, U.icon(l.icon, l.good ? '#ffe08a' : '#ff9a88'), h(row ? 'b' : 'span', l.text))));
  SC.tell = (p, sc, E, o) => new Promise(res => {
    o = o || {}; G.Dice.drop('check'); let done = 0; const r = o.roll, fin = () => { if (done) return; done = 1; off(); U.sfx('click'); res(); }, go = U.btn(o.next || '繼續', fin, { cls: o.cls || 'gold', sfx: 0 }); p.classList.remove('dim', 'glide'); p.classList.add('told');
    U.put(U.clear(p), h('div.res' + (r ? r.ok ? '.ok' : '.no' : ''), h('h2', r ? r.crit ? '大成功' : r.fumble ? '大失敗' : r.ok ? '成功' : '失敗' : sc.name), h('div.etx.scroll', String(E.text || '').split('\n').filter(Boolean).map(t => U.p(t))), LOG(E.log, 'lgs', '.lg', .15), h('div.eok', go))); G.acting.tell({ p, E, roll: r });
    go.focus({ preventScroll: true }); const off = U.keys(e => { if (U.modals.length) return; if (['Enter', ' ', 'Escape'].includes(e.key)) fin(); return true; });
  });
  SC.fx = function (dv, E, r) { if (E.sprung) { dv.hurt(); } else if (E.log.some(l => l.icon === 'heart' && !l.good)) dv.hurt(.5); if (E.gotSeal) { U.sfx('seal_get'); } else if (E.log.some(l => l.icon === 'curse')) U.sfx('chest_curse'); else if (E.log.some(l => l.icon === 'coin' && l.good)) U.sfx('coin'); else if (E.log.some(l => l.icon === 'heart' && l.good)) U.sfx('heal'); };

  /* 與場景互動的完整流程 */
  SC.open = async function (dv, e) { try { await visit(dv, e); } finally { G.Dice.drop('check'); dv.dg.clear(); } };
  async function visit(dv, e) {
    const run = dv.run, dg = dv.dg; dv.el.classList.add('inev'); hello(e); await dg.focus(e); if (dv.dead) return; const p = SC.panel(dv); let fight = 0; if (e.k === 'event' || e.k === 'seal') G.Meta.see('event', e.ev);
    for (; ;) {
      const sc = X.scene(run, e), ops = V.ops(run, sc), x = await SC.ask(p, run, sc, ops, { leave: ops.length ? '先離開' : '離開', ent: e.id }); if (!x || dv.dead) break; const { o, hi, roll } = x; delete run.held; if (roll) G.say.later(roll.ok ? 'ok' : 'bad', hi, .6);
      const d0 = run.stats.disarm || 0, E = X.play(run, e, o, hi, roll, A.rng(run)); turn(e, E, o, roll, (run.stats.disarm || 0) > d0); run.tasks.push(...E.after); A.save(run); fight = E.after.some(a => a.t === 'fight'); SC.fx(dv, E, roll); if (e.st === 'mimic' || E.keepOpen) dg.morph(e); if (e.k === 'chest' && e.done && !fight) dg.refresh(e); dv.hud(); await SC.tell(p, sc, E, { roll, next: fight ? '迎戰' : '繼續', cls: fight ? 'ruby' : 'gold' }); if (dv.dead) return; if (!E.keepOpen || fight) break; dg.morph(e);
    }
    p.classList.add('out'); setTimeout(() => p.remove(), 250); dv.el.classList.remove('inev'); if (!fight) { await dg.unfocus(); dg.refresh(e); }
  }
  /* 沒有立牌的結果（踩中陷阱、完全探索的獎勵…） */
  SC.pop = async function (o) { const d = o.art && G.art.figures[o.art] ? U.fig(o.art, 260) : null; return U.modal({ title: o.title, icon: o.icon, ic: o.ic, x: false, body: h('div.popv', d ? h('div.pfg', d) : null, h('div', String(o.text || '').split('\n').map(t => U.p(t)), o.log ? LOG(o.log, 'elog', '', .1) : null)), buttons: o.buttons || [{ t: '繼續', cls: 'gold' }] }).done; };
})(globalThis.G);
