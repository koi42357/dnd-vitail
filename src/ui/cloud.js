/* 雲端存檔：在 claude.ai 上開啟時，把進度同步到只有本人能讀寫的空間，換裝置也能接著玩。
   直接開啟檔案時沒有這項服務，整個模組不會啟動，進度照常存在瀏覽器裡。
   規則：每次寫入都帶一個隨機編號 tok；這台裝置記得自己上次同步的編號，編號不同就代表別台裝置玩過了 */
(function (G, root) {
  'use strict';
  const U = G.ui, h = U.h, A = G.app, M = G.Meta, KEY = 'vitrail.cloud', BAK = 'vitrail.backup';
  const SAFE = ['title', 'hub', 'select', 'rose', 'codex'], RETRY = ['resource_exhausted', 'unavailable'], GAP = 15000;
  const C = G.cloud = { state: 'off', at: 0 }; const id = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
  let doc = null, L = {}, remote = null, seen = 0, busy = 0, clash = 0, tries = 0, last = 0, timer = 0, again = 0;
  const keep = () => M.store.set(KEY, JSON.stringify(L));
  /* 進度的指紋：調音量、看過一句台詞不算進度，不必為此詢問玩家 */
  const sig = () => { const d = M.d, r = M.peekRun(); return [d.runs, d.total, d.shards, d.nodes.length, Object.keys(d.feats).length, r ? [r.seed, r.floor, r.steps, r.fights].join(':') : ''].join('|'); };
  const blank = () => { const d = M.d; return !d.runs && !d.total && !d.nodes.length && !M.peekRun(); };

  /* ---------- 寫入：一次一筆，兩筆之間至少隔 15 秒 ---------- */
  const plan = ms => { if (doc && seen && !clash && L.dirty && !timer) timer = setTimeout(push, Math.max(ms == null ? 3000 : ms, last + GAP - Date.now())); };
  async function push() {
    clearTimeout(timer); timer = 0; if (!doc || !seen || busy || clash || !L.dirty) return; busy = 1; last = Date.now(); const w = M.raw(), b = { v: 1, tok: id(), dev: L.dev, at: last, ver: G.version, m: w.m, r: w.r }, s = sig(); L.dirty = 0; C.state = 'sync';
    try { await doc.set(b); L.tok = b.tok; L.sig = s; remote = b; C.at = b.at; C.state = 'on'; tries = 0; } catch (e) { L.dirty = 1; if (RETRY.includes(e && e.code) && tries++ < 8) { C.state = 'wait'; last = Date.now() + tries * 10000; } else stop(); }
    busy = 0; keep(); plan();
  }
  const stop = () => { C.state = 'err'; doc = null; clearTimeout(timer); clearTimeout(again); timer = again = 0; };

  /* ---------- 讀取：決定接續哪一份。只在聖堂與選單畫面處理，不打斷冒險 ---------- */
  function settle() {
    clearTimeout(again); again = 0; if (!doc || !seen) return; const r = remote;
    if (!r) { clash = 0; C.state = 'on'; if (!blank()) L.dirty = 1; return plan(1500); }
    if (r.tok === L.tok || r.dev === L.dev) { L.tok = r.tok; clash = 0; C.state = 'on'; C.at = C.at || r.at; keep(); return plan(1500); }
    clash = 1; C.state = 'clash'; if (busy || A.going || !A.ready || U.modals.length || !SAFE.includes(A.name)) { again = setTimeout(settle, 700); return; } if (blank() || sig() === L.sig) take(r); else ask(r);
  }
  function take(r) {
    if (!M.adopt(r.m, r.r)) return stop(); L.tok = r.tok; L.dirty = 0; L.sig = sig(); keep(); clash = 0; C.state = 'on'; C.at = r.at; A.apply(); if (A.name !== 'title') A.go('hub', {}, { by: 'dip' }); U.toast('已接上雲端的進度', { icon: 'save' });
  }
  /* 兩邊都玩過：讓玩家選，沒選的那份留成備份（可在『存檔碼』取回） */
  async function ask(r) {
    const card = (t, icon, c, m, run, at) => { let d, q; try { d = JSON.parse(m); q = run && JSON.parse(run); } catch (e) { return null; } return h('div.cldc', h('b', U.icon(icon, c), t), h('p', `冒險 ${d.runs} 趟・通關 ${d.wins} 次`), h('p', `花窗 ${d.nodes.length}／36 片・碎片 ${d.shards}`), h('p', q && !q.over ? `進行中：第 ${q.floor} 層・等級 ${q.lvl}` : '沒有進行中的冒險'), at ? h('small', when(at)) : h('small', '現在')); };
    const w = M.raw(), a = card('雲端', 'save', '#8fd8ff', r.m, r.r, r.at), b = card('這台裝置', 'lantern', '#ffb04a', w.m, w.r); if (!a) return stop();
    const box = U.modal({ title: '兩份不同的進度', icon: 'save', x: false, body: [U.p('雲端與這台裝置各自往前走了。要接續哪一份？沒選的那份會留成備份，可以在設定的「存檔碼」取回。', 'mp'), h('div.cld', a, b)], buttons: [{ t: '接續這台裝置', cls: 'ash', v: 'here' }, { t: '接續雲端', cls: 'gold', v: 'cloud' }] }); if (document.activeElement) document.activeElement.blur(); /* 免得連按 Enter 時誤選 */ const y = await box.done;
    if (y === 'cloud') { M.store.set(BAK, JSON.stringify(w)); take(remote || r); } else if (y === 'here') { M.store.set(BAK, JSON.stringify({ m: r.m, r: r.r })); L.tok = (remote || r).tok; L.dirty = 1; keep(); clash = 0; C.state = 'on'; plan(300); } else again = setTimeout(settle, 700);
  }
  C.backup = () => { try { return JSON.parse(M.store.get(BAK)); } catch (e) { return null; } };

  /* ---------- 啟動 ---------- */
  C.start = async function () {
    const K = root.claude; if (!K || typeof K.use !== 'function') return; document.documentElement.classList.add('hosted'); C.state = 'wait'; try { L = JSON.parse(M.store.get(KEY)) || {}; } catch (e) { L = {}; } if (!L.dev) { L.dev = id(); L.dirty = blank() ? 0 : 1; L.sig = null; } keep();
    M.touch = () => { if (!L.dirty) { L.dirty = 1; keep(); } plan(); };
    try {
      const [db, user] = await Promise.all([K.use('db'), K.use('user')]), me = db && user && await user.id(); if (!me) { C.state = 'off'; M.touch = () => { }; return; }
      doc = db.doc('data/users/' + me + '/save'); doc.onSnapshot(s => { const mt = s.metadata || {}; if (mt.fromCache || mt.hasPendingWrites) return; remote = s.exists ? s.data() : null; const first = !seen; seen = 1; if (first || remote && remote.tok !== L.tok && remote.dev !== L.dev) settle(); }, stop);
    } catch (e) { stop(); }
  };
  addEventListener('visibilitychange', () => { if (document.hidden && L.dirty) push(); });

  /* ---------- 設定裡的一行字 ---------- */
  const when = t => { const d = new Date(t), n = new Date(), p = x => String(x).padStart(2, '0'); return (d.toDateString() === n.toDateString() ? '今天' : `${d.getMonth() + 1} 月 ${d.getDate()} 日`) + ` ${p(d.getHours())}:${p(d.getMinutes())}`; };
  C.on = () => C.state !== 'off' && C.state !== 'err'; C.text = () => ({ off: '', wait: '雲端存檔：連線中…', sync: '雲端存檔：同步中…', clash: '雲端存檔：發現另一份進度，回到聖堂時再決定', err: '雲端存檔目前無法使用，進度會存在這個瀏覽器裡' }[C.state] ?? ('雲端存檔：' + (C.at ? '已同步　' + when(C.at) : '已連線')));
  C.label = () => { if (!C.text()) return null; const e = h('small.dim', C.text()), t = setInterval(() => { if (!e.isConnected) return clearInterval(t); const s = C.text(); if (e.textContent !== s) e.textContent = s; }, 500); return e; };
})(globalThis.G, globalThis);
