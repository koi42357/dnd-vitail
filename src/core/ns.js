/* 萬獸聖窗 — 命名空間、共用工具、內容註冊表
   所有程式都是傳統 <script>，掛在全域的 G 底下，不需要伺服器或安裝任何東西：
   改程式時開 dev.html（直接讀 src/ 裡的每個檔案），要分享時執行 python tools/build.py，把全部內容打包成單一檔案 index.html。 */
(function (root) {
  'use strict';
  const G = root.G = root.G || {};
  G.version = '1.20'; G.stage = 'Alpha'; /* 封測期間寫在版本號前面；存檔和更新日誌比對只看 version */

  /* ---------- 內容註冊表：G.def('monster','goblin',{...}) ---------- */
  const reg = G.reg = {};
  G.def = function (kind, id, data) {
    const t = reg[kind] || (reg[kind] = {});
    if (t[id]) console.warn('重複定義', kind, id);
    data.id = id; data.reg = kind; /* kind 留給內容自己用（技能種類、招式種類…） */
    t[id] = data;
    return data;
  };
  G.get = (kind, id) => { const t = reg[kind]; const d = t && t[id]; if (!d) throw new Error('找不到內容 ' + kind + ':' + id); return d; };
  G.has = (kind, id) => !!(reg[kind] && reg[kind][id]);
  G.all = kind => Object.values(reg[kind] || {});
  /* 插圖登錄函式的預設值：平衡模擬不會載入美術，擴充包裡的插圖在那時直接略過（真正的版本在 src/art/glass.js） */
  G.figure = G.figureVariant = () => null;

  /* ---------- 數學 ---------- */
  G.clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  G.lerp = (a, b, t) => a + (b - a) * t;
  G.smooth = t => t * t * (3 - 2 * t);
  G.mod = (a, n) => ((a % n) + n) % n;
  G.sum = a => a.reduce((x, y) => x + y, 0);

  /* ---------- 可重現的亂數 ---------- */
  G.hash = function (s) { let h = 2166136261 >>> 0; s = String(s); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  class RNG {
    constructor(seed) { this.s = (typeof seed === 'number' ? seed : G.hash(seed)) >>> 0 || 1; }
    next() { let t = this.s = (this.s + 0x6D2B79F5) >>> 0; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
    range(a, b) { return a + (b - a) * this.next(); }
    int(a, b) { return a + Math.floor(this.next() * (b - a + 1)); }
    chance(p) { return this.next() < p; }
    pick(a) { return a[Math.floor(this.next() * a.length)]; }
    die(n) { return 1 + Math.floor(this.next() * n); }
    shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(this.next() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
    sample(a, n) { return this.shuffle(a).slice(0, n); }
    weighted(a, w) { const ws = a.map(x => typeof w === 'function' ? Math.max(0, w(x)) : (x.w == null ? 1 : x.w)); let r = this.next() * G.sum(ws); for (let i = 0; i < a.length; i++) { r -= ws[i]; if (r <= 0 && ws[i] > 0) return a[i]; } return a[a.length - 1]; }
    fork(tag) { return new RNG(G.hash(this.s + ':' + tag)); }
  }
  G.RNG = RNG;

  /* ---------- 其他 ---------- */
  G.floorName = n => n > 0 ? '第' + ('零一二三四五六七八九十'[n] || n) + '層' : '';
  G.clone = o => JSON.parse(JSON.stringify(o));
  G.esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  G.sleep = ms => new Promise(r => setTimeout(r, ms));
})(typeof globalThis !== 'undefined' ? globalThis : window);
