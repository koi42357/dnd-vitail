/* 主程式：開機、主迴圈、畫質自動調整、畫面切換、音樂與存檔 */
(function (G) {
  'use strict';
  const U = G.ui, h = U.h, M = G.Meta;
  const A = G.app = { scene: null, cur: null, fns: new Set(), scale: 1, scr: {}, errs: [], root: null };
  const cv = () => document.getElementById('gl');
  /* ---------- 主迴圈 ---------- */
  let last = 0; const bad = {};
  function loop(t) {
    requestAnimationFrame(loop); const raw = (t - last) / 1000; last = t; if (raw <= 0) return; const dt = Math.min(.05, raw); A.time = t; if (raw < .1) watch(raw); /* 改解析度會清空畫布，要在畫這一格之前做，不然會黑一格 */
    const s = A.scene; if (s && G.gfx.ok) { try { s.update(dt); s.render(); G.Trans.draw(dt); } catch (e) { const k = String(e && e.message); if (!bad[k]) { bad[k] = 1; console.error(e); A.errs.push(k); } } }
    G.Dice.update(dt); G.Dice.draw(t); for (const f of [...A.fns]) f(dt, t);
  }
  /* 量測影格時間：太慢就逐級降低解析度（只降不升，避免畫面忽大忽小） */
  let acc = 0, n = 0, cool = 60; function watch(d) { if (cool-- > 0) return; acc += d; if (++n < 70) return; const ms = acc / n * 1000; acc = 0; n = 0; A.ms = ms; if (M.d.set.quality === 'auto' && ms > 25 && A.scale > .5 && !document.hidden) { A.scale *= .82; if (A.scale < .75) G.gfx.quality = .6; A.resize(1); cool = 90; } }
  /* only：只換解析度，版面和鏡頭不動 */
  A.resize = function (only) { const dpr = Math.min(2, devicePixelRatio || 1), q = M.d.set.quality; let w = innerWidth * dpr, hh = innerHeight * dpr; const cap = q === 'high' ? 5.2e6 : q === 'low' ? 1.0e6 : 2.7e6, k = Math.min(1, Math.sqrt(cap / (w * hh))) * (q === 'auto' ? A.scale : 1); if (G.gfx.ok) G.gfx.resize(Math.max(320, Math.round(w * k)), Math.max(200, Math.round(hh * k))); if (only === 1) return; if (A.scene && A.scene.frame) A.scene.frame(true); if (A.cur && A.cur.resize) A.cur.resize(); G.Dice.touch(); };
  A.tick = fn => { A.fns.add(fn); return () => A.fns.delete(fn); };

  /* ---------- 冒險的亂數與存檔：亂數狀態一起存，重新載入不會改變結果 ---------- */
  const RN = new WeakMap(); A.rng = run => { let r = RN.get(run); if (!r) { r = new G.RNG(run.seed + ':play'); if (run.rs != null) r.s = run.rs; RN.set(run, r); } return r; }; A.save = run => { if (!run || run.over) return; run.rs = A.rng(run).s; M.saveRun(run); };

  /* ---------- 設定 ---------- */
  A.apply = function () { const S = M.d.set; const R = document.documentElement.style, ts = String(S.text || 1); if (R.getPropertyValue('--ts') !== ts) { R.setProperty('--ts', ts); document.documentElement.classList.toggle('bigt', +ts > 1); if (A.cur) A.resize(); /* 字變大小，版面跟著動：骰子和名牌要重新對位 */ } G.audio.setVol('music', S.music); G.audio.setVol('sfx', S.sfx); G.audio.setVol('amb', S.amb == null ? .6 : S.amb); G.gfx.bright = S.bright || 1; if (S.quality === 'low') G.gfx.quality = .6; else if (S.quality === 'high') G.gfx.quality = 1; if (A.b3) { const k = A.quiet() ? 0 : S.shake; A.b3.speed = S.speed || 1; A.b3.shakeK = k; A.b3.reduce = !k; } };
  const still = matchMedia('(prefers-reduced-motion: reduce)'); A.quiet = () => still.matches; still.addEventListener('change', () => { if (A.ready) A.apply(); });

  /* ---------- 音樂 ---------- */
  A.music = (t, o) => { A.track = t; G.audio.music(t, o); }; /* 音樂的緊張程度 0~1 */ A.mood = x => { if (G.audio.intensity) G.audio.intensity(x); }; A.amb = n => G.audio.ambience(n);

  /* ---------- 畫面切換：每個畫面是一個函式，回傳 {el, scene, leave, resize} ---------- */
  A.go = async function (name, args, o) {
    o = o || {}; if (A.going) return; A.going = true; U.hideTip(); const swap = async () => { if (A.cur) { try { A.cur.leave && A.cur.leave(); } catch (e) { console.error(e); } if (A.cur.el) A.cur.el.remove(); } for (const m of U.modals.slice()) m.close(null); G.Dice.clear(); G.Dice.layer(false); A.cur = null; const c = await A.scr[name](args || {}); A.cur = c; A.name = name; if (c.scene) { A.scene = c.scene; if (c.scene.frame) c.scene.frame(true); } if (c.el) { c.el.classList.add('scr'); A.root.append(c.el); } };
    const old = A.cur && A.cur.el; if (old) { old.style.transition = 'opacity .22s'; old.style.opacity = 0; old.style.pointerEvents = 'none'; }
    try { if (!A.scene || o.cut) await swap(); else await G.Trans[o.by || 'cross'](swap, o); } catch (e) { console.error(e); } A.going = false; if (A.cur && A.cur.enter) A.cur.enter();
  };

  /* 讓一個元素像玻璃一樣碎掉（標題字、沒選中的卡片） */
  U.burst = function (el, o) {
    o = o || {}; const r = el.getBoundingClientRect(); if (!r.width || A.quiet()) { el.style.visibility = 'hidden'; return Promise.resolve(); } const n = o.n || 11, cx = o.x == null ? 50 : o.x, cy = o.y == null ? 50 : o.y, box = h('div.burst', { style: { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' } }); const R = Math.random, W = r.width, H = r.height, L = []; const ang = Array.from({ length: n }, (_, i) => (i + R() * .6) / n * Math.PI * 2); const pt = (a, d) => [cx + Math.cos(a) * d * 100, cy + Math.sin(a) * d * 100 * (W / H)];
    const src = el.tagName === 'CANVAS' ? el : null; for (let i = 0; i < n; i++) for (const [d0, d1] of [[0, .26], [.26, 1.6]]) { const a0 = ang[i], a1 = ang[(i + 1) % n] + (i === n - 1 ? Math.PI * 2 : 0), P = d0 ? [pt(a0, d0), pt(a0, d1), pt(a1, d1), pt(a1, d0)] : [[cx, cy], pt(a0, d1), pt(a1, d1)], c = src ? U.copy(src) : el.cloneNode(true); c.removeAttribute('id'); c.className = src ? '' : el.className; Object.assign(c.style, { position: 'absolute', inset: 0, width: '100%', height: '100%', margin: 0, clipPath: `polygon(${P.map(p => p[0].toFixed(1) + '% ' + p[1].toFixed(1) + '%').join(',')})`, transform: 'none', animation: 'none', transition: 'none', visibility: 'visible' }); if (!src) c.querySelectorAll('canvas').forEach((k, j) => { const q = el.querySelectorAll('canvas')[j]; if (q) k.getContext('2d').drawImage(q, 0, 0); }); box.append(c); const am = (a0 + a1) / 2, sp = (d0 ? 1 : .55) * (o.power || 1) * (90 + R() * 160); L.push(c.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${Math.cos(am) * sp}px,${Math.sin(am) * sp * .8 + 150 + R() * 160}px) rotate(${(R() - .5) * 190}deg) scale(${.5 + R() * .5})`, opacity: 0 }], { duration: (o.t || 850) * (.75 + R() * .5), easing: 'cubic-bezier(.2,.5,.6,1)', fill: 'forwards' }).finished); }
    document.body.append(box); el.style.visibility = 'hidden'; return Promise.allSettled(L).then(() => box.remove());
  };
  /* 全螢幕 */
  A.full = () => { const d = document, no = () => U.toast('這個環境不支援全螢幕'); try { const p = d.fullscreenElement ? d.exitFullscreen() : d.documentElement.requestFullscreen({ navigationUI: 'hide' }); if (p && p.catch) p.catch(no); } catch (e) { no(); } };
  A.canFull = () => !!document.documentElement.requestFullscreen && document.fullscreenEnabled !== false;

  /* ---------- 繪圖資源被系統收回 ----------
     手機切到別的 App、顯示卡重設時可能發生，之後畫面會全黑。先存檔，等玩家回到這個分頁就重新載入，再自動接回原本的冒險。
     剛載入沒多久又發生，代表裝置真的不夠力，這時改成等玩家按按鈕，免得一直重新載入 */
  const BACK = 'vitrail.back'; const mark = v => { try { const s = sessionStorage, o = JSON.parse(s.getItem(BACK)); if (v) s.setItem(BACK, JSON.stringify(v)); else s.removeItem(BACK); return o && Date.now() - o.at < 60000 ? o : {}; } catch (e) { return {}; } };
  A.lost = function (e) {
    if (e && e.preventDefault) e.preventDefault(); if (A.down) return; A.down = true; G.gfx.ok = false; try { A.cur && A.cur.save && A.cur.save(); } catch (x) { /* 存不了就沿用上一步的存檔 */ }
    const soon = performance.now() < 20000, go = () => { mark({ at: Date.now(), scr: A.name }); location.reload(); }; document.body.append(h('div#boot', { role: 'alert' }, h('b', '萬獸聖窗'), h('p', soon ? '這台裝置的繪圖資源不太夠。請先關掉其他分頁或 App，再按下面的按鈕。' : '畫面中斷了，正在恢復。冒險進度已經存好。'), h('button.btn.gold', { onclick: go }, '恢復畫面')));
    if (soon) return; const auto = () => { if (document.hidden) return; removeEventListener('visibilitychange', auto); setTimeout(go, 700); }; addEventListener('visibilitychange', auto); auto();
  };

  /* ---------- 開機 ---------- */
  A.boot = async function () {
    const rec = mark(), was = rec.scr && rec.scr !== 'title' ? rec.scr : '';
    M.load(); A.root = document.getElementById('ui'); addEventListener('contextmenu', e => { if (e.target.id === 'gl' || e.target.closest('#ui')) e.preventDefault(); }); const q = new URLSearchParams(location.search); A.dev = q.has('dev');
    let late = true; const F = document.fonts, font = F ? Promise.resolve(window.vitrailFont).then(() => Promise.all([F.load('900 40px "Noto Serif TC"', '萬獸聖窗'), F.load('900 40px "Cinzel"', 'VITRAIL 0123456789'), F.load('700 16px "Cinzel"', '0123456789')])) : Promise.resolve(); try { await Promise.race([font.then(() => { late = false; }), U.wait(2600)]); } catch (e) { /* 字型載入失敗就用系統字 */ }
    if (!G.gfx.init(cv())) { document.getElementById('boot').innerHTML = rec.scr ? '<p>繪圖功能暫時無法使用，冒險進度還在。<br>請先關掉其他分頁或 App，再重新整理這個頁面。</p>' : '<p>這個瀏覽器不支援 WebGL2，無法顯示遊戲畫面。<br>請改用較新的 Chrome、Edge、Firefox 或 Safari。</p>'; return; } G.gfx.lost = A.lost;
    await U.wait(0); G.skin.build(); A.apply(); A.resize(); addEventListener('resize', () => { clearTimeout(A.rt); A.rt = setTimeout(A.resize, 120); }); addEventListener('beforeunload', () => { try { A.cur && A.cur.save && A.cur.save(); } catch (e) { /* 關閉頁面時不再處理 */ } }); requestAnimationFrame(t => { last = t; loop(t); });
    await A.go(q.get('go') || (was ? 'hub' : 'title'), Object.fromEntries(q), { cut: 1 }); const b = document.getElementById('boot'); b.classList.add('out'); setTimeout(() => b.remove(), 900); A.ready = true; G.cloud.start(); if (late) font.then(() => { if (A.cur && A.cur.font) A.cur.font(); A.resize(); }, () => {}); /* 字型晚到：畫好的玻璃字換成正確的字體，版面重新對位 */
    if (was) { for (const k of ['pointerdown', 'keydown']) addEventListener(k, () => G.audio.init(), { once: true, capture: true }); /* 略過了標題畫面，聲音改在第一次操作時啟動 */ const run = /^(delve|battle|route)$/.test(was) && M.loadRun(); if (run) G.places.resume(run); }
  };
})(globalThis.G);
