/* 測試用時鐘（開發用，只有 tools/ui.html 載入，要排在遊戲程式之前）
     ?warp=50     虛擬時鐘：每個影格快轉 50 毫秒，電腦多快就跑多快
     ?rs=種子     固定所有亂數與日期、關掉聲音；開好機後時鐘停住，等 WARP 的指令才走。同一個種子每次都一模一樣
     ?draw=0      完全不畫圖（連貼圖都不做），只跑規則與介面；截圖會是黑的
   WARP.now                目前的虛擬時間（毫秒）
   WARP.pause()／play()    停住／繼續
   WARP.speed(毫秒)        改變每個影格快轉多少
   await WARP.step(n)      往前走 n 個影格後停住
   await WARP.run(毫秒)    往前走一段時間後停住；WARP.to(毫秒) 走到某個時刻
   await WARP.until(f, 毫秒)  走到條件成立後停住，回傳有沒有成立
   WARP.slow()             改回真實速度，可以快轉到某處再慢慢看
   step／run／to／until 途中不畫圖，停下來才畫，所以快轉很快、截圖仍是正確的畫面 */
(() => {
  'use strict';
  const q = new URLSearchParams(location.search), blank = q.get('draw') === '0', rs = q.get('rs') || (blank ? '0' : null), real = performance.now.bind(performance); let k = +q.get('warp') || (rs != null ? 50 : 0);
  const W = window.WARP = { real, on: k > 0, fixed: rs != null, blank, draw: true, rdy: null }; let onrdy; W.rdy = new Promise(r => { onrdy = r; }); if (!W.on) return;
  let t = 1000, id = 1, slow = 0, last = 0, live = 0, left = Infinity, cond = null, end = null, ready = !W.fixed; const D0 = W.fixed ? Date.UTC(2026, 0, 1, 4) : Date.now(), wait0 = setTimeout.bind(window), tm = new Map(), rf = new Map();
  performance.now = () => t; Date.now = () => D0 + t; W.sleep = ms => new Promise(r => wait0(r, ms));
  window.setTimeout = (f, ms, ...a) => { const i = id++; tm.set(i, { t: t + Math.max(0, +ms || 0), f, a }); return i; }; window.setInterval = (f, ms, ...a) => { const i = id++; tm.set(i, { t: t + (+ms || 1), f, a, ev: Math.max(1, +ms || 1) }); return i; };
  window.clearTimeout = window.clearInterval = i => { tm.delete(i); }; window.requestAnimationFrame = f => { const i = id++; rf.set(i, f); return i; }; window.cancelAnimationFrame = i => { rf.delete(i); };
  const err = e => { errs.push(String(e && e.stack || e)); }, ch = new MessageChannel(), post = () => ch.port2.postMessage(0);
  const frame = () => {
    if (slow) { const n = real(); t += Math.min(50, n - last); last = n; } else t += k;
    for (const [i, x] of [...tm].filter(q => q[1].t <= t).sort((a, b) => a[1].t - b[1].t)) { if (!tm.has(i)) continue; if (x.ev) x.t = t + x.ev; else tm.delete(i); try { x.f(...x.a); } catch (e) { err(e); } }
    const R = [...rf.values()]; rf.clear(); for (const f of R) try { f(t); } catch (e) { err(e); }
  };
  const halt = v => { live = 0; left = 0; cond = null; if (!W.draw) { W.draw = true; try { const s = G.app.scene; if (s) s.render(); G.Dice.touch(); G.Dice.draw(t); } catch (e) { err(e); } } const f = end; end = null; if (f) f(v); };
  ch.port1.onmessage = () => {
    if (!live) return; if (left <= 0) return halt(false); left--; W.draw = !cond && left > 20 && left < Infinity ? false : !cond || !!slow; frame();
    if (!ready && window.G && G.app && G.app.ready) { ready = true; halt(true); return onrdy(); }
    if (cond) { let v = false; try { v = cond(); } catch (e) { err(e); } if (v) return halt(true); } slow ? wait0(post, 8) : post();
  };
  const go = (n, f) => new Promise(r => { if (end) end(false); end = r; left = n; cond = f || null; if (!live) { live = 1; last = real(); post(); } });
  Object.defineProperty(W, 'now', { get: () => t }); Object.defineProperty(W, 'live', { get: () => !!live });
  Object.assign(W, { pause: () => halt(false), play() { go(Infinity); }, speed(ms) { k = Math.max(1, +ms || 50); }, step: n => go(n || 1), run: ms => go(Math.ceil(ms / k)), to: ms => go(Math.max(0, Math.ceil((ms - t) / k))), until: (f, ms) => go(Math.ceil((ms || 60000) / k), f) });
  const st = document.createElement('style'); st.textContent = '*,*::before,*::after{animation:none!important;transition:none!important}'; document.head.append(st);
  W.slow = () => { slow = 1; last = real(); st.disabled = true; if (T.o) T.o.skip = 1; G.app.scale = 1; G.app.resize(); if (!live) W.play(); };
  if (!W.fixed) return W.play();

  /* ---------- 固定亂數、排序與日期（steady.js） ---------- */
  steady(rs);
  const D = Date; window.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(D0 + t); } static now() { return D0 + t; } };
  /* 網頁動畫走的是真實時間：改成依虛擬時鐘結束 */
  Element.prototype.animate = function (f, o) { let done; const ms = typeof o === 'number' ? o : (+(o && o.duration) || 0) * ((o && o.iterations) || 1) + (+(o && o.delay) || 0), A = { finished: null, onfinish: null, play() {}, pause() {}, cancel() { done(); }, finish() { done(); }, addEventListener(n, h) { if (n === 'finish') this.finished.then(h); } }; A.finished = new Promise(r => { done = () => r(A); }); if (ms < Infinity) window.setTimeout(() => { done(); if (A.onfinish) A.onfinish(); }, ms); return A; };

  /* ---------- 不畫圖：把 WebGL 與畫布換成什麼都不做的替身 ---------- */
  if (W.blank) {
    const no = () => {}, over = { getShaderParameter: () => true, getProgramParameter: (p, k) => k !== 35718, getShaderInfoLog: () => '', getProgramInfoLog: () => '', getExtension: () => null, getParameter: () => 4, checkFramebufferStatus: () => 36053, getError: () => 0, getActiveUniform: () => null, isContextLost: () => false };
    const gl = new Proxy({}, { get: (o, p) => { if (p in o) return o[p]; if (p in WebGL2RenderingContext) return o[p] = WebGL2RenderingContext[p]; return o[p] = over[p] || (/^create|^getUniform/.test(p) ? () => ({}) : no); }, set: () => true });
    const g0 = HTMLCanvasElement.prototype.getContext, ctx = new WeakMap(), px = (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }), grad = { addColorStop: no }, mat = new DOMMatrix();
    const two = { getImageData: (x, y, w, h) => px(w, h), createImageData: (w, h) => px(w.width || w, h || w.height), createLinearGradient: () => grad, createRadialGradient: () => grad, createConicGradient: () => grad, createPattern: () => ({ setTransform: no }), getTransform: () => mat, isPointInPath: () => false, getLineDash: () => [] };
    let ruler; const mk = c => { const v = { canvas: c, font: '10px serif', globalAlpha: 1 }; return new Proxy(v, { get: (o, p) => p in o ? o[p] : two[p] || (p === 'measureText' ? s => { ruler = ruler || g0.call(document.createElement('canvas'), '2d'); ruler.font = o.font; return ruler.measureText(s); } : no), set: (o, p, x) => { o[p] = x; return true; } }); };
    /* 角色的輪廓還是要真的畫（很小一張）：站位是照輪廓排的，少了它，量到的位置就和玩家看到的不一樣 */ const ink = new WeakSet(); W.ink = fn => { const P = HTMLCanvasElement.prototype, f = P.getContext; P.getContext = g0; try { const c = fn(); ink.add(c); return c; } finally { P.getContext = f; } };
    HTMLCanvasElement.prototype.getContext = function (n, o) { if (ink.has(this)) return g0.call(this, n, o); if (/webgl/.test(n)) return gl; if (n !== '2d') return null; if (!ctx.has(this)) ctx.set(this, mk(this)); return ctx.get(this); }; HTMLCanvasElement.prototype.toDataURL = () => 'data:image/gif;base64,R0lGODlhAQABAAAAACw=';
  }
  /* 遊戲程式載入後、開機之前：關掉聲音、接上「快轉時不畫」、等字型到齊，再讓時鐘開始走 */
  W.boot = async () => {
    for (const n in G.audio) if (typeof G.audio[n] === 'function') G.audio[n] = no0;
    try { await Promise.race([Promise.resolve(window.vitrailFont).then(() => Promise.all(['900 40px "Noto Serif TC"', '900 40px "Cinzel"', '700 16px "Cinzel"'].map(f => document.fonts.load(f, '萬獸聖窗0123VITRAIL')))), W.sleep(4000)]); } catch (e) { /* 沒有字型就用系統字 */ } document.fonts.load = () => Promise.resolve([]);
    G.app.boot(); go(Infinity);
  };
  const no0 = () => {};
})();
/* 只看不改：跳過繪圖的影格仍要更新鏡頭矩陣，畫面上的按鈕才對得到位置 */
WARP.gate = () => { if (!WARP.on) return; if (WARP.blank) { const s = G.art.still; G.art.still = function (id, o) { return o && o.cache === false ? WARP.ink(() => s.call(this, id, o)) : s.call(this, id, o); }; } const P = G.Stage.prototype, r = P.render, d = G.Dice.draw; P.render = function () { if (WARP.draw && !WARP.blank) return r.call(this); if (this.theme && this.mesh) this.matrices(); }; G.Dice.draw = function (t) { if (WARP.draw && !WARP.blank) return d.call(this, t); }; };
