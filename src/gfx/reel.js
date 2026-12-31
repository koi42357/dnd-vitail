/* 逐格動畫：整個人每一張都重畫的招式，取代骨架動畫的那幾秒。
   G.reel(名稱, {
     fig 誰、skills 哪些招式用
     time [[秒, 影格]…] 時間表；draw 真的會畫出來的影格；hit 命中、ground 砸地、home 開始跳回原位（都是秒）
     hop [起, 落] 往前跳的那一段
     quick 同一回合第二次起用的時間（time、hit、ground、home、hop 都換掉，圖是同一批）
     prep() 畫之前要先算好的東西；paint(x, 影格) 畫一張；box(影格) 這一張的範圍 [x0,y0,x1,y1]；原點在兩腳之間的地面
     lamp(影格) 小燈籠掛在腰上的哪一點（插圖座標），有寫才會掛
     blade(影格) 武器尖端和往柄方向的一點；tall 站直時頭頂的高度（插圖座標） })
   畫好的圖會留著，同一趟只畫一次；戰鬥開場時每一格畫面先畫一張，出招時就不用等。 */
(function (G) {
  'use strict';
  const X = G.gfx, PX = G.PX, sm = G.smooth, R = {}, by = {}, IN = .05, OUT = .07;
  G.reel = (id, d) => { d.id = id; R[id] = d; d.pics = new Map(); d.end = d.time[d.time.length - 1][0]; if (d.quick) { d.fast = Object.assign({}, d, d.quick); d.fast.end = d.fast.time[d.fast.time.length - 1][0]; } for (const s of d.skills) by[s] = d; };
  /* 這個人用這一招時有沒有整段重畫的動畫 */
  G.reelOf = (a, skill, again) => { const d = by[skill]; return d && d.fig === a.fig ? again && d.fast || d : null; };
  const at = (d, t) => { const T = d.time; let i = 0; while (i < T.length - 2 && t >= T[i + 1][0]) i++; const [a, f] = T[i], [b, g] = T[i + 1]; return f + (g - f) * G.clamp((t - a) / (b - a), 0, 1); };
  const pick = (d, t) => { const f = at(d, t) + .001; let k = d.draw[0]; for (const v of d.draw) if (v <= f) k = v; return k; };
  G.reelDef = id => R[id];
  let big = null, tiny = null;
  const sheet = (c, w, h) => { c = c || document.createElement('canvas'); if (c.width < w) c.width = w; if (c.height < h) c.height = h; const x = c.getContext('2d', { willReadFrequently: c === tiny }); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, c.width, c.height); return x; };
  /* 畫一張：顏色一張；另外一張小的記玻璃的起伏和哪裡自己發光（戰紋、符文） */
  function pic(d, f) {
    let p = d.pics.get(f); if (p) return p; if (d.prep) d.prep(); const q = Math.min(X.quality < .5 ? .5 : X.quality < .7 ? .7 : 1, d.data ? G.clamp(X.gl.canvas.height / 1500, .6, 1) : 1) /* 畫到比螢幕上看得到的再大一點就夠，省一半以上的顯示記憶體 */, b = d.box(f), w = Math.ceil((b[2] - b[0]) * q), h = Math.ceil((b[3] - b[1]) * q), c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.setTransform(q, 0, 0, q, -b[0] * q, -b[1] * q); d.paint(x, f);
    /* 手工玻璃的紋理，和其他角色同一張 */
    x.setTransform(1, 0, 0, 1, 0, 0); const y = sheet(big, w, h); big = y.canvas; y.drawImage(c, 0, 0); y.globalCompositeOperation = 'source-in'; const t = y.createPattern(G.art.glassTex(), 'repeat'); t.setTransform(new DOMMatrix().translate(-b[0] * q, -b[1] * q).scale(.8 * q)); y.fillStyle = t; y.fillRect(0, 0, w, h); x.globalAlpha = .34; x.globalCompositeOperation = 'overlay'; x.drawImage(big, 0, 0, w, h, 0, 0, w, h);
    const m = 4 * q, tw = Math.ceil(w / m), th = Math.ceil(h / m), z = sheet(null, tw, th); if (d.data) { z.setTransform(q / m, 0, 0, q / m, -b[0] * q / m, -b[1] * q / m); d.data(z, f); const v = sheet(null, tw, th); v.fillStyle = 'rgb(127,127,0)'; v.fillRect(0, 0, tw, th); v.filter = 'blur(1px)'; v.drawImage(z.canvas, 0, 0); /* 起伏暈開一點，玻璃片的交界才不會閃出一粒一粒的白點 */ p = { c: X.tex(c), d: X.tex(v.canvas, { pre: false }), b }; d.pics.set(f, p); return p; } z.drawImage(c, 0, 0, tw, th); const I = z.getImageData(0, 0, tw, th), D = I.data; for (let i = 0; i < D.length; i += 4) { const r = D[i], g = D[i + 1], u = D[i + 2], o = D[i + 3] > 128 && u - r > 105 && g > 150, l = (r + g + u) / 3; const e = l >> 4; D[i] = 127 + (e * 5 % 7 - 3) * 8; D[i + 1] = 127 + (e * 3 % 7 - 3) * 8; D[i + 2] = o ? 215 : 0; D[i + 3] = 255; } z.putImageData(I, 0, 0);
    p = { c: X.tex(c), d: X.tex(z.canvas, { pre: false }), b }; d.pics.set(f, p); return p;
  }
  class Reel {
    constructor(a, d) { this.a = a; this.d = d; this.t = 0; const F = a.T.a.fig; this.u = ((F.gy || F.h) - (F.top || 60)) * PX / d.tall; a.reel = this; a.sweep = 3; /* 出手時掃過身上的那道反光會把整件披風照成一片白，這幾秒不用 */ }
    get s() { return this.u * this.a.scale; }
    step(dt) { this.t += dt; if (this.t >= this.d.end + OUT) this.stop(); }
    stop() { if (this.a.reel === this) this.a.reel = null; }
    /* 平常的樣子還要不要畫：接手的那一瞬間畫在底下，還回去時再畫回上面 */
    get solo() { return this.t > IN && this.t < this.d.end; }
    /* 連著打同一個人：從斧頭還在頭上的地方再砍一次 */
    again() { this.t = this.d.hit; }
    /* 插圖上的一點在世界的哪裡 */
    world(p) { const a = this.a, s = this.s; return [a.x + p[0] * s * a.flip, a.y + a.lift - p[1] * s, a.z + .34]; }
    blade(t) { return this.d.blade(at(this.d, t)).map(p => this.world(p)); }
    /* 現在演到第幾格 */
    get state() { return at(this.d, this.t); }
    /* 法術從手上飛出去的那一點 */
    get palm() { return this.world(this.d.hand(at(this.d, this.t))); }
    /* 命中那一格，武器尖端離他站的地方多遠 */
    get reach() { return this.d.blade(at(this.d, this.d.hit))[0][0] * this.s; }
    draw(st) {
      const a = this.a, t = this.t, p = pic(this.d, pick(this.d, t)), b = p.b, s = this.s, F = a.T.a.fig, k = t < IN ? sm(t / IN) : 1, out = t >= this.d.end, z = a.z + (out ? -.02 : .02), al = a.alpha * k, v = [a.tint[0], a.tint[1], a.tint[2], al, a.flash, a.crack, a.boost, a.dissolve]; X.bind(0, p.c); X.bind(1, p.d);
      const q = (i, j) => { const x = i ? b[2] : b[0], y = j ? b[3] : b[1]; st.sb.push(a.x + (x * s + a.k[0]) * a.flip, a.y + a.lift - y * s, z, i, j, ...v, (x * s / a.scale / PX + F.w / 2) / F.w, (F.gy + y * s / a.scale / PX) / F.h); }; q(0, 0); q(1, 0); q(1, 1); q(0, 0); q(1, 1); q(0, 1); st.sb.flush();
      if (this.d.lamp) this.lamp(st, this.d.lamp(at(this.d, t)), z + .01, v);
    }
    /* 每一張裡沒有畫小燈籠，另外掛在腰上那一點，跟平常一樣會晃、會變暗 */
    lamp(st, p, z, v) {
      const a = this.a, T = a.T.a, L = a.pose.lantern; if (!L) return; X.bind(0, a.T.c); X.bind(1, a.T.d); const c = Math.cos(L[0] * Math.PI / 180), n = Math.sin(L[0] * Math.PI / 180), u = PX * a.scale;
      for (const id of ['lantern', 'lanternL']) { const e = T.parts.find(q => q.id === id), k = a.partA && a.partA[id] != null ? a.partA[id] : 1, w = v.slice(); w[3] *= k; if (!e || w[3] < .01) continue; const o = T.parts.find(q => q.id === 'lantern').pv, q = (x, y, s, t) => { const dx = x - o[0], dy = y - o[1]; st.sb.push(a.x + (p[0] * this.s + (dx * c - dy * n) * u + a.k[0]) * a.flip, a.y + a.lift - p[1] * this.s - (dx * n + dy * c) * u, z, s, t, ...w, x / T.fig.w, y / T.fig.h); }; q(e.x0, e.y0, e.u0, e.v0); q(e.x1, e.y0, e.u1, e.v0); q(e.x1, e.y1, e.u1, e.v1); q(e.x0, e.y0, e.u0, e.v0); q(e.x1, e.y1, e.u1, e.v1); q(e.x0, e.y1, e.u0, e.v1); z += .003; }
      st.sb.flush();
    }
  }
  G.Reel = Reel;
  /* 事先畫好：每一格畫面畫一張 */
  G.reelWarm = L => { for (const d of Object.values(R)) if (L.some(([fig, ids]) => fig === d.fig && d.skills.some(s => ids.includes(s)))) for (const f of d.draw) if (!d.pics.has(f)) { pic(d, f); return true; } return false; };
  G.reelDrop = keep => { for (const d of Object.values(R)) if (!keep.has(d.fig)) { for (const p of d.pics.values()) { X.gl.deleteTexture(p.c); X.gl.deleteTexture(p.d); } d.pics.clear(); } };
})(globalThis.G);
