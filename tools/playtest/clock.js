/* 試玩版的時鐘：真人在玩，所以照常畫圖、出聲音，只是速度可以調。要排在遊戲程式之前 */
window.errs = []; addEventListener('error', e => errs.push(e.message)); addEventListener('unhandledrejection', e => errs.push(String(e.reason && e.reason.stack || e.reason)));
(() => {
  /* 存檔和正式版分開 */
  let L; try { L = window.localStorage; L.getItem('x'); } catch (e) { const m = new Map(); L = { getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => { m.set(k, String(v)); }, removeItem: k => { m.delete(k); } }; } /* 檢視器擋掉儲存時先記在記憶體 */
  const P = 'playtest:', S = { getItem: k => L.getItem(P + k), setItem: (k, v) => L.setItem(P + k, v), removeItem: k => L.removeItem(P + k), clear() {} }; try { Object.defineProperty(window, 'localStorage', { configurable: true, value: S }); } catch (e) { /* 換不掉就算了 */ }
  const real = performance.now.bind(performance), raf = requestAnimationFrame.bind(window), tm = new Map(), rf = new Map(), ch = new MessageChannel(); let t = real(), id = 1, last = real(), rate = 1, owe = 0, q = [];
  const W = window.WARP = { real, on: true, fixed: false, live: true, draw: true, play() {}, pause() {}, get rate() { return rate; }, set(r) { rate = r; pace(); }, step() { owe++; }, sleep: ms => new Promise(r => wait0(r, ms)) }; const wait0 = setTimeout.bind(window);
  performance.now = () => t;
  window.setTimeout = (f, ms, ...a) => { const i = id++; tm.set(i, { t: t + Math.max(0, +ms || 0), f, a }); return i; }; window.setInterval = (f, ms, ...a) => { const i = id++, ev = Math.max(1, +ms || 1); tm.set(i, { t: t + ev, f, a, ev }); return i; };
  window.clearTimeout = window.clearInterval = i => { tm.delete(i); }; window.requestAnimationFrame = f => { const i = id++; rf.set(i, f); return i; }; window.cancelAnimationFrame = i => { rf.delete(i); };
  const run = (f, a) => { try { typeof f === 'function' ? f(...a) : 0; } catch (e) { console.error(e); errs.push(String(e && e.stack || e)); } };
  const tick = (d, draw) => { t += d; W.draw = draw; const due = []; for (const [i, x] of tm) if (x.t <= t) due.push([i, x]); due.sort((a, b) => a[1].t - b[1].t); for (const [i, x] of due) { if (!tm.has(i)) continue; if (x.ev) x.t = t + x.ev; else tm.delete(i); run(x.f, x.a); } const R = [...rf.values()]; rf.clear(); for (const f of R) run(f, [t]); W.draw = true; };
  /* 網頁本身的動畫也跟著調速 */
  const pace = () => { const k = rate === Infinity ? 40 : rate; for (const a of document.getAnimations()) if (a.playbackRate !== k) a.playbackRate = k; };
  let end = 0, done = 0; /* 極速：畫一格要多久，就用四倍的時間不畫圖往前衝 */ ch.port1.onmessage = () => { if (rate === Infinity) { if (real() < end) { tick(50, false); ch.port2.postMessage(0); } else { done = real(); tick(16, true); raf(frame); } return; } const d = q.shift(); if (d) tick(d, !q.length); q.length ? ch.port2.postMessage(0) : raf(frame); };
  const frame = () => {
    const n = real(), d = Math.min(100, n - last); last = n; if (rate !== 1) pace(); if (rate !== Infinity) done = 0;
    if (rate === Infinity) { end = n + Math.min(2000, Math.max(40, done ? (n - done) * 4 : 0)); ch.port2.postMessage(0); return; }
    if (!rate) { if (owe) { owe = 0; for (const a of document.getAnimations()) try { a.currentTime += 50; } catch (e) { /* 無限動畫 */ } tick(50, true); } return raf(frame); }
    const v = d * rate, k = Math.ceil(v / 40) || 1; if (k === 1) { tick(v, true); return raf(frame); } q = Array(k).fill(v / k); ch.port2.postMessage(0);
  };
  raf(frame);
  W.gate = () => { const S = G.Stage.prototype, r = S.render, d = G.Dice.draw; S.render = function () { if (W.draw) return r.call(this); if (this.theme && this.mesh) this.matrices(); }; G.Dice.draw = function (x) { if (W.draw) return d.call(this, x); }; };
})();
