/* 彩繪玻璃繪圖引擎
   每個角色由數個「部件」組成，部件由「形狀」組成；形狀會被自動切成玻璃片，
   依方向打光、描鉛條、加上手工玻璃紋理。同一份資料可以輸出成圖鑑插圖、3D 場景貼圖與碎裂動畫。 */
(function (G) {
  'use strict';
  const Art = G.art = { figures: {}, cache: new Map() };
  const LEAD = '#0a0910';

  /* ===== 色彩（OKLCH，讓明暗變化保有玻璃的飽和度） ===== */
  const lin = c => c <= .04045 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4);
  const gam = c => c <= .0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - .055;
  function hex2rgb(h) { h = h.replace('#', ''); if (h.length === 3) h = h.replace(/./g, '$&$&'); return [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16) / 255); }
  function rgb2lch(c) {
    const [r, g, b] = c.map(lin);
    const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
    const L = .2104542553 * l + .793617785 * m - .0040720468 * s, A = 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, B = .0259040371 * l + .7827717662 * m - .808675766 * s;
    return [L, Math.hypot(A, B), Math.atan2(B, A)];
  }
  function lch2rgb(q) {
    const [L, C, h] = q, a = C * Math.cos(h), b = C * Math.sin(h);
    const l = Math.pow(L + .3963377774 * a + .2158037573 * b, 3), m = Math.pow(L - .1055613458 * a - .0638541728 * b, 3), s = Math.pow(L - .0894841775 * a - 1.291485548 * b, 3);
    return [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s].map(v => G.clamp(gam(Math.max(0, v)), 0, 1));
  }
  const css = (c, a) => `rgba(${c.map(v => Math.round(v * 255)).join(',')},${a == null ? 1 : a})`;
  const lchCache = {};
  const lch = h => lchCache[h] || (lchCache[h] = rgb2lch(hex2rgb(h)));
  /* t: 0 暗 ~ .5 原色 ~ 1 亮 */
  function ramp(hex, t, hueJ) {
    const [L, C, h] = lch(hex), d = t - .5;
    const L2 = d < 0 ? L * (1 + d * 1.05) : L + (1 - L) * d * .85;
    const C2 = C * (d < 0 ? 1 + d * .25 : 1 - d * .45);
    const target = d < 0 ? -1.4 : 1.6; let dh = target - h; dh = Math.atan2(Math.sin(dh), Math.cos(dh));
    return lch2rgb([G.clamp(L2, .02, .99), C2, h + dh * Math.abs(d) * .16 + (hueJ || 0)]);
  }
  Art.color = { ramp, css, hex2rgb, lch, lch2rgb, mix: (a, b, t) => css(hex2rgb(a).map((v, i) => G.lerp(v, hex2rgb(b)[i], t))) };

  /* ===== 路徑 =====
     '10,20 30,40! 50,60'   平滑曲線，! 為尖角
     '#10,20 30,40~ 50,60'  折線，~ 為圓滑點 */
  function parse(str) {
    if (Array.isArray(str)) return str;
    let sharp = false; str = str.trim(); if (str[0] === '#') { sharp = true; str = str.slice(1).trim(); }
    return str.split(/\s+/).map(t => { let s = sharp; const e = t[t.length - 1]; if (e === '!') { s = true; t = t.slice(0, -1); } else if (e === '~') { s = false; t = t.slice(0, -1); } const [x, y] = t.split(',').map(Number); return [x, y, s ? 1 : 0]; });
  }
  function flatten(str, closed, step) {
    const p = parse(str), n = p.length, out = [];
    const tan = i => { if (p[i][2]) return null; const a = p[closed ? (i + n - 1) % n : Math.max(0, i - 1)], b = p[closed ? (i + 1) % n : Math.min(n - 1, i + 1)]; const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [dx / l, dy / l]; };
    const segs = closed ? n : n - 1;
    for (let i = 0; i < segs; i++) {
      const a = p[i], b = p[(i + 1) % n], ta = tan(i), tb = tan((i + 1) % n);
      out.push([a[0], a[1]]);
      if (!ta && !tb) continue;
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]), k = L * .37, u = [(b[0] - a[0]) / (L || 1), (b[1] - a[1]) / (L || 1)];
      const c1 = [a[0] + (ta || u)[0] * k, a[1] + (ta || u)[1] * k], c2 = [b[0] - (tb || u)[0] * k, b[1] - (tb || u)[1] * k];
      const m = Math.max(2, Math.min(14, Math.ceil(L / (step || 7))));
      for (let j = 1; j < m; j++) { const t = j / m, s = 1 - t; out.push([s * s * s * a[0] + 3 * s * s * t * c1[0] + 3 * s * t * t * c2[0] + t * t * t * b[0], s * s * s * a[1] + 3 * s * s * t * c1[1] + 3 * s * t * t * c2[1] + t * t * t * b[1]]); }
    }
    if (!closed) out.push([p[n - 1][0], p[n - 1][1]]);
    return out;
  }
  const area = q => { let a = 0; for (let i = 0, n = q.length; i < n; i++) { const p = q[i], r = q[(i + 1) % n]; a += p[0] * r[1] - r[0] * p[1]; } return Math.abs(a / 2); };
  const centroid = q => { let x = 0, y = 0; for (const p of q) { x += p[0]; y += p[1]; } return [x / q.length, y / q.length]; };
  const bbox = q => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const p of q) { if (p[0] < a) a = p[0]; if (p[1] < b) b = p[1]; if (p[0] > c) c = p[0]; if (p[1] > d) d = p[1]; } return [a, b, c, d]; };
  function half(q, px, py, nx, ny) {
    const o = []; const n = q.length;
    for (let i = 0; i < n; i++) {
      const a = q[i], b = q[(i + 1) % n], da = (a[0] - px) * nx + (a[1] - py) * ny, db = (b[0] - px) * nx + (b[1] - py) * ny;
      if (da >= 0) o.push(a);
      if ((da > 0 && db < 0) || (da < 0 && db > 0)) { const t = da / (da - db); o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
    }
    return o;
  }
  const split = (list, px, py, nx, ny) => { const r = []; for (const q of list) { const a = half(q, px, py, nx, ny), b = half(q, px, py, -nx, -ny); const aa = a.length > 2 ? area(a) : 0, ab = b.length > 2 ? area(b) : 0; if (aa < 6 || ab < 6) r.push(q); else r.push(a, b); } return r; };
  Art.geo = { parse, flatten, area, centroid, bbox, half, split };

  /* ===== 切割花樣 =====
     v5 直條、h4 橫條、a30:5 斜條、r7@x,y 放射、x40 不規則碎片、s18 鱗片、d26 菱格；可用 + 串接 */
  function shatter(poly, spec, R) {
    let list = [poly];
    if (!spec || spec === '0') return list;
    for (const tok of spec.split('+')) {
      const k = tok[0], v = tok.slice(1), bb = bbox(poly), w = bb[2] - bb[0], h = bb[3] - bb[1];
      if (k === 'v' || k === 'h' || k === 'a') {
        let ang = k === 'v' ? 0 : k === 'h' ? 90 : 0, n = 0;
        if (k === 'a') { const s = v.split(':'); ang = +s[0]; n = +s[1]; } else n = +v;
        const th = ang * Math.PI / 180, nx = Math.cos(th), ny = Math.sin(th), cx = (bb[0] + bb[2]) / 2, cy = (bb[1] + bb[3]) / 2, ext = (Math.abs(nx) * w + Math.abs(ny) * h) / 2;
        for (let i = 1; i < n; i++) { const d = (i / n * 2 - 1) * ext + R.range(-.18, .18) * ext * 2 / n, j = R.range(-.1, .1); list = split(list, cx + nx * d, cy + ny * d, Math.cos(th + j), Math.sin(th + j)); }
      } else if (k === 'r') {
        const [ns, at] = v.split('@'), [ox, oy] = at.split(',').map(Number), n = +ns;
        let a0 = 1e9, a1 = -1e9; const c = centroid(poly), base = Math.atan2(c[1] - oy, c[0] - ox);
        for (const p of poly) { let a = Math.atan2(p[1] - oy, p[0] - ox) - base; a = Math.atan2(Math.sin(a), Math.cos(a)); a0 = Math.min(a0, a); a1 = Math.max(a1, a); }
        for (let i = 1; i < n; i++) { const a = base + a0 + (a1 - a0) * (i / n) + R.range(-.12, .12) * (a1 - a0) / n; const nl = []; for (const q of list) { const s = split([q], ox, oy, -Math.sin(a), Math.cos(a)); const cq = centroid(q); if (s.length === 2 && (cq[0] - ox) * Math.cos(a) + (cq[1] - oy) * Math.sin(a) > 0) nl.push(...s); else nl.push(q); } list = nl; }
      } else if (k === 'x') {
        const s = +v; let guard = 0;
        for (let i = 0; i < list.length && guard < 900;) {
          const q = list[i], b = bbox(q), bw = b[2] - b[0], bh = b[3] - b[1];
          if (Math.max(bw, bh) < s * 1.25 || area(q) < s * s * .5) { i++; continue; }
          guard++;
          const c = centroid(q), long = bw > bh ? 0 : Math.PI / 2, a = long + R.range(-.55, .55);
          const r = split([q], c[0] + R.range(-.14, .14) * bw, c[1] + R.range(-.14, .14) * bh, Math.cos(a), Math.sin(a));
          if (r.length < 2) { i++; continue; }
          list.splice(i, 1, r[0], r[1]);
        }
      } else if (k === 'd') {
        const s = +v, cx = (bb[0] + bb[2]) / 2, cy = (bb[1] + bb[3]) / 2, n = Math.ceil((w + h) / s / 2) + 1;
        for (const a of [Math.PI / 4, -Math.PI / 4]) for (let i = -n; i <= n; i++) list = split(list, cx + Math.cos(a) * i * s, cy + Math.sin(a) * i * s, Math.cos(a), Math.sin(a));
      }
    }
    return list;
  }
  /* 1＝只留外輪廓和臉、盔甲等結構線，切塊只當深淺；0＝原本每一塊玻璃都有鉛線的畫法。改這個數字就能整個換回去。
     個別形狀可以再加 hush:1（羽毛、花瓣這種成群的小片：彼此之間只留同色的深線，整群外圍仍是鉛線）或 hush:2（臉上的小塊：完全不要黑邊） */
  Art.clear = 1;
  Art.shatter = shatter;

  /* ===== 部件畫布 ===== */
  const trace = (x, q) => { x.beginPath(); x.moveTo(q[0][0], q[0][1]); for (let i = 1; i < q.length; i++) x.lineTo(q[i][0], q[i][1]); x.closePath(); };

  class Pen {
    constructor(fig, rec) { this.fig = fig; this.pal = fig.pal || {}; this.ops = rec; this.R = new G.RNG(fig.id + (fig.seed || '')); this.flip = 0; this.tf = null; }
    col(c) { return this.pal[c] || c; }
    /* 變換：g.at(dx,dy,{r,sx,sy,ox,oy},fn) 讓重複元件好搬移 */
    at(dx, dy, o, fn) { const old = this.tf; const r = (o.r || 0) * Math.PI / 180, c = Math.cos(r), s = Math.sin(r), sx = o.sx || o.s || 1, sy = o.sy || o.s || 1, ox = o.ox || 0, oy = o.oy || 0; const f = p => { const x = (p[0] - ox) * sx, y = (p[1] - oy) * sy; const q = [x * c - y * s + ox + dx, x * s + y * c + oy + dy, p[2]]; return old ? old(q) : q; }; this.tf = f; fn(this); this.tf = old; }
    /* 以 x=cx 鏡射再畫一次 */
    mirror(cx, fn) { fn(this, 1); const old = this.tf; this.tf = p => { const q = [2 * cx - p[0], p[1], p[2]]; return old ? old(q) : q; }; this.isMirror = true; fn(this, -1); this.isMirror = false; this.tf = old; }
    pts(p) { p = parse(p); return this.tf ? p.map(this.tf) : p; }
    /* 玻璃形狀 */
    s(color, path, o) {
      o = o || {}; const clear = Art.clear; if (clear && o.cut && o.cut !== '0') o = Object.assign({}, o, { inner: 0, jit: (o.jit == null ? .13 : o.jit) * .62 });
      const poly = flatten(this.pts(path), true);
      let cut = o.cut; if (cut && cut[0] !== '0' && this.tf && cut.includes('@')) cut = cut.replace(/@([-\d.]+),([-\d.]+)/, (m, a, b) => { const q = this.tf([+a, +b, 0]); return '@' + q[0] + ',' + q[1]; });
      /* 沒有切割的大塊補上深淺，不然會變成一片死平 */
      if (clear && !this.fig.flat && (!cut || cut === '0') && o.lead !== 0 && o.vol !== 0) { const q = bbox(poly), w = Math.min(q[2] - q[0], q[3] - q[1]); if (w > 62) { cut = 'x' + Math.round(Math.max(34, w * .36)); o = Object.assign({}, o, { inner: 0, jit: o.jit == null ? .075 : o.jit }); } }
      const sh = shatter(poly, cut, this.R), bb = bbox(poly), cx = (bb[0] + bb[2]) / 2, cy = (bb[1] + bb[3]) / 2, hw = Math.max(8, (bb[2] - bb[0]) / 2), hh = Math.max(8, (bb[3] - bb[1]) / 2), vol = o.vol == null ? .8 : o.vol, jit = o.jit == null ? .13 : o.jit;
      const cols = Array.isArray(color) ? color.map(c => this.col(c)) : [this.col(color)];
      const cells = sh.map((q, i) => {
        const c = centroid(q), nx = (c[0] - cx) / hw, ny = (c[1] - cy) / hh;
        const t = (o.t == null ? .5 : o.t) + (-nx * .22 - ny * .3) * vol + this.R.range(-jit, jit) + (this.R.chance(.09) ? .13 : 0) + (this.fig.flat ? 0 : (.46 - c[1] / this.fig.h) * .2) + (o.shade ? o.shade(c[0], c[1]) : 0);
        const hexc = o.hexFn ? this.col(o.hexFn(c[0], c[1], this.R)) : cols.length === 1 ? cols[0] : cols[Math.min(cols.length - 1, Math.floor((o.grad ? G.clamp((o.grad === 'x' ? (c[0] - bb[0]) / (bb[2] - bb[0]) : (c[1] - bb[1]) / (bb[3] - bb[1])) + this.R.range(-.1, .1), 0, .999) : this.R.next()) * cols.length))];
        return { q, c, t: G.clamp(t, .06, .97), hex: hexc, hj: this.R.range(-.05, .05), nx: G.clamp(nx * .8 + this.R.range(-.5, .5), -1, 1), ny: G.clamp(ny * .8 + this.R.range(-.5, .5), -1, 1) };
      });
      const op = { k: 's', poly, cells, bb, lead: o.lead == null ? 4.6 : o.lead, inner: o.inner == null ? 1.9 : o.inner, glow: o.glow || 0, a: o.a == null ? 1 : o.a, scale: null, clip: this.clipTo, rim: clear && o.inner === 0 && (o.lead == null || o.lead >= 3), hush: clear && o.lead !== 0 && o.hush || 0 };
      const sm = cut && /s(\d+)/.exec(cut); if (sm) op.scale = { s: +sm[1], hex: cols[0], seed: this.R.int(1, 1e9), dir: o.dir || 0, t: o.t == null ? .5 : o.t, vol };
      this.ops.push(op); return op;
    }
    /* 將 fn 內的圖形裁切在某形狀裡（虎紋、鱗甲、花紋用） */
    on(shape, fn) { const old = this.clipTo; this.clipTo = shape.poly; fn(this); this.clipTo = old; }
    /* 筆刷墨線（花窗上的琺瑯描繪） */
    ink(path, w, o) {
      o = o || {}; const q = flatten(this.pts(path), false, 5), n = q.length; if (n < 2) return; const L = [], Rr = [];
      const mode = o.taper || 'both';
      for (let i = 0; i < n; i++) { const a = q[Math.max(0, i - 1)], b = q[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, t = i / (n - 1); const k = mode === 'none' ? 1 : mode === 'end' ? Math.pow(1 - t, .7) : mode === 'start' ? Math.pow(t, .7) : Math.pow(Math.sin(Math.PI * Math.min(.98, Math.max(.02, t))), .6); const hw = Math.max(.25, w * k / 2); L.push([q[i][0] - dy / l * hw, q[i][1] + dx / l * hw]); Rr.push([q[i][0] + dy / l * hw, q[i][1] - dx / l * hw]); }
      const poly = L.concat(Rr.reverse()); this.ops.push({ k: 'i', poly, bb: bbox(poly), col: o.c ? this.col(o.c) : LEAD, a: o.a == null ? .92 : o.a, glow: o.glow || 0, clip: this.clipTo });
    }
    /* 毛邊：沿著平滑路徑長出一簇簇尖毛 */
    tuft(color, path, o) {
      o = o || {}; const base = flatten(this.pts(path), true, 6); let len = 0; const acc = [0]; for (let i = 0; i < base.length; i++) { const a = base[i], b = base[(i + 1) % base.length]; len += Math.hypot(b[0] - a[0], b[1] - a[1]); acc.push(len); }
      const sp = o.sp || 22, n = Math.max(6, Math.round(len / sp)), L = o.len || 12, lean = o.lean == null ? .5 : o.lean, c = centroid(base), pts = [];
      const at = d => { d = G.mod(d, len); let i = 0; while (acc[i + 1] < d) i++; const a = base[i], b = base[(i + 1) % base.length], t = (d - acc[i]) / ((acc[i + 1] - acc[i]) || 1); return [G.lerp(a[0], b[0], t), G.lerp(a[1], b[1], t), b[0] - a[0], b[1] - a[1]]; };
      const sg = (() => { let s = 0; for (let i = 0; i < base.length; i++) { const p = base[i], r = base[(i + 1) % base.length]; s += p[0] * r[1] - r[0] * p[1]; } return s > 0 ? 1 : -1; })();
      for (let i = 0; i < n; i++) { const d = i / n * len, a = at(d), m = at(d + len / n * (.5 + lean * .45)), dl = Math.hypot(m[2], m[3]) || 1; const nx = m[3] / dl * sg, ny = -m[2] / dl * sg; const g = o.mask ? o.mask(m[0], m[1]) : 1, l = L * this.R.range(.7, 1.25) * g; pts.push([a[0], a[1], 0]); pts.push([m[0] + nx * l + m[2] / dl * lean * l * .6, m[1] + ny * l + m[3] / dl * lean * l * .6, 1]); }
      const old = this.tf; this.tf = null; const r = this.s(color, pts, o); this.tf = old; return r;
    }
    circle(color, x, y, r, o) { const n = o && o.n || 10, p = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; p.push([x + Math.cos(a) * r * (o && o.rx || 1), y + Math.sin(a) * r * (o && o.ry || 1), 0]); } return this.s(color, p, o); }
    /* 發光寶石 */
    gem(color, x, y, r, o) { return this.s(color, [[x, y - r, 1], [x + r * .8, y, 1], [x, y + r, 1], [x - r * .8, y, 1]], Object.assign({ cut: `r5@${x},${y}`, lead: 2.6, inner: .9, glow: .9, vol: .6 }, o)); }
    /* 眼睛：杏仁形 + 瞳孔 + 高光；a 為傾斜角 */
    eye(x, y, w, h, color, o) {
      o = o || {}; this.at(x, y, { r: o.r || 0 }, g => {
        g.s(color, [[-w, 0, 1], [-w * .2, -h, 0], [w * .7, -h * .5, 0], [w, h * .2, 1], [w * .2, h * .9, 0]], { lead: o.lead || 2.4, glow: o.glow == null ? 1 : o.glow, vol: .3, t: .62 });
        if (!o.blank) g.s('#07060c', [[-w * .06 + (o.px || 0) * w, -h * .8, 0], [w * .2 + (o.px || 0) * w, 0, 0], [-w * .06 + (o.px || 0) * w, h * .8, 0], [-w * .3 + (o.px || 0) * w, 0, 0]], { lead: 0, vol: 0 });
        if (!o.blank) g.s('#ffffff', [[-w * .3, -h * .5, 0], [-w * .08, -h * .4, 0], [-w * .25, -h * .1, 0]], { lead: 0, vol: 0, glow: 1, t: 1 });
      });
    }
  }
  Art.Pen = Pen;

  /* ===== 玻璃紋理（只產生一次） ===== */
  let texCanvas = null;
  function glassTex() {
    if (texCanvas) return texCanvas;
    const N = 256, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), R = new G.RNG('glass');
    const im = x.createImageData(N, N), grid = (n, sx, sy) => { const g = []; for (let i = 0; i < n * n; i++) g.push(R.next()); return (u, v) => { u = u * n * sx; v = v * n * sy; const i = Math.floor(u), j = Math.floor(v), a = G.smooth(u - i), b = G.smooth(v - j), q = (p, q2) => g[G.mod(p, n) + G.mod(q2, n) * n]; return G.lerp(G.lerp(q(i, j), q(i + 1, j), a), G.lerp(q(i, j + 1), q(i + 1, j + 1), a), b); }; };
    const a = grid(8, 1, 1), b = grid(16, 2, 1), d = grid(64, 1, 1);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const u = i / N, v = j / N, w = a(u, v), s = b(u + w * .12, v * .5 + w * .25), n = d(u, v); const t = .5 + (s - .5) * .62 + (w - .5) * .35 + (n - .5) * .16, k = (j * N + i) * 4, g = G.clamp(t * 255, 0, 255); im.data[k] = im.data[k + 1] = im.data[k + 2] = g; im.data[k + 3] = 255; }
    x.putImageData(im, 0, 0);
    for (let i = 0; i < 90; i++) { const r = R.range(.6, 2.4), px = R.next() * N, py = R.next() * N; x.fillStyle = 'rgba(255,255,255,.35)'; x.beginPath(); x.ellipse(px, py, r, r * 1.6, R.next(), 0, 7); x.fill(); }
    return texCanvas = c;
  }
  Art.glassTex = glassTex;

  /* ===== 將一個部件畫到畫布 ===== */
  function paint(x, ops, S, data) {
    let under = !data;
    for (const o of ops) {
      if (o.hush === 1 && under) { under = false; x.lineJoin = 'round'; x.strokeStyle = LEAD; for (const q of ops) if (q.hush === 1 && !q.clip) { trace(x, q.poly); x.lineWidth = q.lead * 1.15; x.stroke(); } }
      x.save();
      if (o.clip) { trace(x, o.clip); x.clip(); }
      if (o.k === 's') {
        x.lineJoin = 'round'; x.lineCap = 'round';
        if (data) {
          for (const c of o.cells) { trace(x, c.q); x.fillStyle = `rgb(${Math.round(127 + c.nx * 120)},${Math.round(127 + c.ny * 120)},${Math.round(o.glow * 255)})`; x.fill(); x.lineWidth = .8; x.strokeStyle = x.fillStyle; x.stroke(); }
          if (o.lead > 0) { trace(x, o.poly); x.lineWidth = o.lead; x.strokeStyle = 'rgb(127,127,0)'; x.stroke(); }
          x.restore(); continue;
        }
        x.globalAlpha = o.a; const fit = Art.clear && o.cells.length > 1; if (fit) { x.save(); trace(x, o.poly); x.clip(); } /* 凹形切開後會有連接線跑到外面 */
        for (const c of o.cells) {
          const b = bbox(c.q), base = ramp(c.hex, c.t, c.hj), hi = ramp(c.hex, Math.min(1, c.t + .2), c.hj), lo = ramp(c.hex, Math.max(0, c.t - .17), c.hj);
          const g = x.createLinearGradient(b[0], b[1], G.lerp(b[0], b[2], .75), b[3]); g.addColorStop(0, css(hi)); g.addColorStop(.45, css(base)); g.addColorStop(1, css(lo));
          trace(x, c.q); x.fillStyle = g; x.fill(); x.lineWidth = .9; x.strokeStyle = css(base); x.stroke();
          const sz = Math.min(b[2] - b[0], b[3] - b[1]);
          if (sz > 9 && o.inner > 0) { x.save(); trace(x, c.q); x.clip(); x.lineWidth = Math.min(11, sz * .34); x.strokeStyle = css(ramp(c.hex, Math.max(0, c.t - .3), c.hj), .32); x.stroke(); x.restore(); }
        }
        if (fit) x.restore();
        /* 邊緣透光：靠近鉛條的一圈亮一點，左上受光、右下壓暗 */
        if (o.rim && !o.open && o.cells.length) { const bw = o.bb[2] - o.bb[0], bh = o.bb[3] - o.bb[1], m = Math.min(bw, bh); if (m > 26) { const hx = o.cells[0].hex, t = o.cells[0].t; x.save(); trace(x, o.poly); x.clip(); x.lineWidth = Math.min(20, m * .2); const g = x.createLinearGradient(o.bb[0], o.bb[1], o.bb[2], o.bb[3]); g.addColorStop(0, css(ramp(hx, Math.min(1, t + .32)), .6)); g.addColorStop(.5, css(ramp(hx, Math.min(1, t + .1)), .16)); g.addColorStop(1, css(ramp(hx, Math.max(0, t - .3)), .5)); x.strokeStyle = g; trace(x, o.poly); x.stroke(); x.restore(); } }
        if (o.scale) drawScales(x, o);
        x.globalAlpha = 1;
        if (o.cells.length > 1 && o.inner > 0) { x.strokeStyle = LEAD; x.lineWidth = o.inner; for (const c of o.cells) { trace(x, c.q); x.stroke(); } }
        if (o.hush && o.cells.length) { const c = o.cells[0]; trace(x, o.poly); x.lineWidth = o.lead * .5; x.strokeStyle = css(ramp(c.hex, Math.max(.02, c.t - .36)), .85); x.stroke(); }
        /* 兩段接在一起的長條（蛇身）：open 1＝起點、2＝終點那一端不描邊，接縫才不會多一條黑線 */
        else if (Art.clear && o.open) { const q = o.poly, n = q.length, h = n / 2; x.lineWidth = o.lead; x.strokeStyle = LEAD; x.beginPath(); q.forEach((p, i) => i && !(i === h && o.open & 2) ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); if (!(o.open & 1)) x.lineTo(q[0][0], q[0][1]); x.stroke(); }
        else if (o.lead > 0) {
          trace(x, o.poly); x.lineWidth = o.lead; x.strokeStyle = LEAD; x.stroke();
          if (o.lead > 2.5) { x.save(); x.translate(-o.lead * .16, -o.lead * .2); trace(x, o.poly); x.lineWidth = Math.max(.6, o.lead * .16); x.strokeStyle = 'rgba(176,178,205,.42)'; x.stroke(); x.restore(); }
        }
      } else if (o.k === 'i') {
        trace(x, o.poly); if (data) { x.fillStyle = `rgb(127,127,${Math.round(o.glow * 255)})`; x.fill(); } else { x.globalAlpha = o.a; x.fillStyle = o.col; x.fill(); }
      }
      x.restore();
    }
  }
  function drawScales(x, o) {
    const s = o.scale.s, R = new G.RNG(o.scale.seed), b = o.bb, w = s, h = s * .78; x.save(); trace(x, o.poly); x.clip();
    const rows = []; for (let y = b[1] - h; y < b[3] + h * 2; y += h * .72) rows.push(y);
    const list = o.scale.dir ? rows : rows.reverse();
    let k = 0;
    for (const y of list) { const off = (Math.round((y - b[1]) / (h * .72)) & 1) ? w / 2 : 0; for (let px = b[0] - w; px < b[2] + w; px += w) { const cx = px + off + w / 2, ny = (y - (b[1] + b[3]) / 2) / Math.max(8, (b[3] - b[1]) / 2), nx = (cx - (b[0] + b[2]) / 2) / Math.max(8, (b[2] - b[0]) / 2); const t = G.clamp(o.scale.t + (-nx * .22 - ny * .3) * o.scale.vol + R.range(-.15, .15), .05, .95); x.beginPath(); x.moveTo(cx - w / 2, y - h * .2); x.lineTo(cx + w / 2, y - h * .2); x.quadraticCurveTo(cx + w / 2, y + h * .55, cx, y + h); x.quadraticCurveTo(cx - w / 2, y + h * .55, cx - w / 2, y - h * .2); const g = x.createLinearGradient(cx, y - h * .2, cx, y + h); g.addColorStop(0, css(ramp(o.scale.hex, Math.max(0, t - .22)))); g.addColorStop(1, css(ramp(o.scale.hex, Math.min(1, t + .14)))); x.fillStyle = g; x.fill(); if (o.inner > 0) { x.lineWidth = o.inner; x.strokeStyle = LEAD; } else { x.lineWidth = 1; x.strokeStyle = css(ramp(o.scale.hex, Math.max(0, t - .3)), .8); } x.stroke(); k++; } }
    x.restore();
  }
  Art.paint = paint;
  /* 部件完成後疊上手工玻璃紋理 */
  function texture(c, S) {
    const x = c.getContext('2d'), t = glassTex(); x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-atop';
    const p = x.createPattern(t, 'repeat'); p.setTransform(new DOMMatrix().scale(1.15 * S)); x.fillStyle = p; x.globalAlpha = .0;
    /* overlay 只作用在已有像素：先複製一份遮罩 */
    const m = document.createElement('canvas'); m.width = c.width; m.height = c.height; const y = m.getContext('2d'); y.drawImage(c, 0, 0); y.globalCompositeOperation = 'source-in'; y.fillStyle = p; y.fillRect(0, 0, m.width, m.height);
    x.globalAlpha = .34; x.globalCompositeOperation = 'overlay'; x.drawImage(m, 0, 0); x.restore();
  }

  /* ===== 角色定義與輸出 ===== */
  /* G.figure('tiger',{w,h,pal,parts:[{id,pv:[x,y],par,z,draw(g){...}}]}) */
  G.figure = function (id, def) { def.id = id; Art.figures[id] = def; return def; };
  /* 換色變體：同一張插圖換一組顏色（pal 只要寫想換的），動作與裂紋全部沿用 */
  G.figureVariant = function (id, from, pal, o) { const f = Art.figures[from], d = Object.assign({}, f, o, { pal: Object.assign({}, f.pal, pal) }); delete d._rec; return G.figure(id, d); };
  Art.has = id => !!Art.figures[id];

  function record(fig) {
    if (fig._rec) return fig._rec;
    return fig._rec = fig.parts.map((p, i) => { const ops = []; const pen = new Pen(fig, ops); pen.R = new G.RNG(fig.id + ':' + p.id + (fig.seed || '')); let pv = p.pv; if (p.tf) { pen.at(p.tf.dx || 0, p.tf.dy || 0, p.tf, g => { p.draw(g); if (pv) pv = g.pts([[pv[0], pv[1], 0]])[0]; }); } else p.draw(pen); if (Art.clear) for (const o of ops) if (o.inner > 0 && o.cells && o.cells.length > 1) { o.inner = 0; o.rim = o.lead >= 3; } let b = [1e9, 1e9, -1e9, -1e9]; for (const o of ops) { if (o.clip) continue; const m = (o.lead || 0) / 2 + 2; b = [Math.min(b[0], o.bb[0] - m), Math.min(b[1], o.bb[1] - m), Math.max(b[2], o.bb[2] + m), Math.max(b[3], o.bb[3] + m)]; } if (b[0] > b[2]) b = [0, 0, 1, 1]; return { id: p.id, ops, bb: b, pv: pv || [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2], par: p.par, z: p.z == null ? i : p.z }; });
  }
  Art.record = record;

  /* 整張靜態圖：回傳 canvas；opts {scale, crop:[x,y,w,h], only:[ids], hide:[ids]} */
  Art.still = function (id, o) {
    o = o || {}; const key = 'still:' + id + JSON.stringify(o); if (Art.cache.has(key)) return Art.cache.get(key);
    const fig = Art.figures[id]; if (!fig) throw new Error('沒有插圖 ' + id);
    const S = o.scale || 1, cr = o.crop || [0, 0, fig.w, fig.h], c = document.createElement('canvas'); c.width = Math.ceil(cr[2] * S); c.height = Math.ceil(cr[3] * S);
    const x = c.getContext('2d'); x.setTransform(S, 0, 0, S, -cr[0] * S, -cr[1] * S);
    for (const p of record(fig).slice().sort((a, b) => a.z - b.z)) { if (o.only && !o.only.includes(p.id)) continue; if (o.hide && o.hide.includes(p.id)) continue; paint(x, p.ops, S, false); }
    texture(c, S); if (o.cache !== false) Art.cache.set(key, c); return c;
  };
  /* 圖集：每個部件一塊，給 WebGL 骨架動畫用；回傳 {color,data,parts:[{id,uv,bb,pv,par,z}]} */
  Art.atlas = function (id, S) {
    const key = 'atlas:' + id + ':' + S; if (Art.cache.has(key)) return Art.cache.get(key);
    const fig = Art.figures[id], rec = record(fig), pad = 4; let W = 0;
    const items = rec.map(p => ({ p, w: Math.ceil((p.bb[2] - p.bb[0]) * S) + pad * 2, h: Math.ceil((p.bb[3] - p.bb[1]) * S) + pad * 2 })).sort((a, b) => b.h - a.h);
    const tot = G.sum(items.map(i => i.w * i.h)); W = Math.max(Math.ceil(Math.sqrt(tot) * 1.12), ...items.map(i => i.w)); let X = 0, Y = 0, rh = 0;
    for (const i of items) { if (X + i.w > W) { X = 0; Y += rh; rh = 0; } i.x = X; i.y = Y; X += i.w; rh = Math.max(rh, i.h); } const H = Y + rh;
    const mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; }, A = mk(), B = mk(), xa = A.getContext('2d'), xb = B.getContext('2d');
    for (const i of items) for (const [x, d] of [[xa, false], [xb, true]]) { x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.beginPath(); x.rect(i.x, i.y, i.w, i.h); x.clip(); x.setTransform(S, 0, 0, S, i.x + pad - i.p.bb[0] * S, i.y + pad - i.p.bb[1] * S); paint(x, i.p.ops, S, d); x.restore(); }
    texture(A, S);
    const out = { id, color: A, data: B, w: fig.w, h: fig.h, W, H, S, fig, parts: items.map(i => ({ id: i.p.id, pv: i.p.pv, par: i.p.par, z: i.p.z, x0: i.p.bb[0] - pad / S, y0: i.p.bb[1] - pad / S, x1: i.p.bb[0] - pad / S + i.w / S, y1: i.p.bb[1] - pad / S + i.h / S, u0: i.x / W, v0: i.y / H, u1: (i.x + i.w) / W, v1: (i.y + i.h) / H, shards: i.p.ops.filter(o => o.k === 's' && !o.clip).flatMap(o => o.cells.map(c => c.q)) })).sort((a, b) => a.z - b.z) };
    Art.cache.set(key, out); return out;
  };
})(typeof globalThis !== 'undefined' ? globalThis.G : window.G);
/* 不需要骨架的單張玻璃圖（窗、道具、圖示） */
(function (G) {
  const Art = G.art;
  Art.pane = function (key, w, h, S, pal, fn, o) {
    const k = 'pane:' + key + ':' + S; if (Art.cache.has(k)) return Art.cache.get(k);
    const id = 'pane:' + key; Art.figures[id] = { id, w, h, pal, flat: !(o && o.shaded), parts: [{ id: 'all', draw: fn }] };
    const c = Art.still(id, { scale: S, cache: false }); delete Art.figures[id]; Art.cache.set(k, c); return c;
  };
})(globalThis.G);
