/* 讓模擬可以重現（開發用）。steady('種子') 會固定兩件事：
     Math.random   畫面、對白、機器人的雜訊都用它
     排序          地圖產生時（src/rules/dungeon.js 的 spread）比較函式裡會抽亂數，抽幾次由瀏覽器的排序法決定；
                   而且程式跑熱、被瀏覽器最佳化之後會變，同一個種子就長出不同的地圖。這裡換成固定的合併排序 */
window.steady = seed => {
  let s = 2166136261; for (const c of 'vitrail:' + seed) s = Math.imul(s ^ c.charCodeAt(0), 16777619) >>> 0;
  Math.random = () => { s = (s + 0x6D2B79F5) >>> 0; let x = Math.imul(s ^ s >>> 15, 1 | s); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; };
  if (steady.on) return; steady.on = 1; const native = Array.prototype.sort;
  const merge = (a, f) => { if (a.length < 2) return a; const m = a.length >> 1, l = merge(a.slice(0, m), f), r = merge(a.slice(m), f), o = []; let i = 0, j = 0; while (i < l.length && j < r.length) o.push(f(l[i], r[j]) <= 0 ? l[i++] : r[j++]); while (i < l.length) o.push(l[i++]); while (j < r.length) o.push(r[j++]); return o; };
  Object.defineProperty(Array.prototype, 'sort', { configurable: true, writable: true, value: function (f) { if (!f || this.includes(undefined)) return native.call(this, f); const o = merge(Array.from(this), (a, b) => +f(a, b) || 0); for (let i = 0; i < o.length; i++) this[i] = o[i]; return this; } });
};
