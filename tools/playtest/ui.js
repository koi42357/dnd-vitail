/* 切換介面版本：樣式在 ui.css。版面讓出來的空間交給戰場，所以每一版的鏡頭也不同 */
(() => {
  const D = document.documentElement, B = G.Battle3D.prototype, P = G.BattleUI.prototype, wide = () => innerWidth / innerHeight >= 1.3 && innerHeight > 560;
  const CAM = { 1: [.17, 1.1], 2: [-.04, 1], 3: [-.05, 1], 6: [.1, 1.05], 9: [-.05, 1], 10: [.22, 1.04, .238] }, cam = () => wide() && CAM[D.dataset.ui]; /* [往下移, 放大, 往左讓出幾成寬] */
  const tick = B.tick; B.tick = function (dt) { tick.call(this, dt); const c = cam(), k = this.st.cam; if (!c || !this.base) return; const s = c[1] * (1 - (c[2] || 0)); k.fov = 2 * Math.atan(Math.tan(k.fov / 2) / s); k.sy = k.sy * s + c[0]; k.sx = (c[2] || 0); };
  /* 側欄：名牌要在縮窄的範圍內互相推開，但角色在畫面上的位置仍以整個畫面計算 */
  let nw = 0; const iw = Object.getOwnPropertyDescriptor(window, 'innerWidth'); Object.defineProperty(window, 'innerWidth', { configurable: true, get: () => nw || iw.get.call(window) });
  const scr = B.screen; B.screen = function (u, k) { const o = nw; nw = 0; const r = scr.call(this, u, k); nw = o; return r; };
  const place = P.place; P.place = function (f) { const c = cam(); nw = c && c[2] ? innerWidth * (1 - c[2]) : 0; try { return place.call(this, f); } finally { nw = 0; } };
  const top = P.hudTop; P.hudTop = function (n) { top.call(this, n); if (wide() && D.dataset.ui === '10') this.hudY = 1e9; }; /* 骰子在側欄，不會擋到血條 */
  window.setUI = n => { if (n) D.dataset.ui = n; else delete D.dataset.ui; localStorage.setItem('ui', n || ''); const b = G.app.bt; if (G.app.name === 'battle' && b && !b.dead) { b.el.classList.add('rsz'); for (const x of b.u.values()) x.ph = 0; if (!b.busy) b.refresh(); requestAnimationFrame(() => { b.place(true); b.dicePos(true); b.el.classList.remove('rsz'); }); } };
  setUI(localStorage.getItem('ui') || '');
})();
