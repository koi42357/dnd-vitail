/* 彩繪玻璃圖示
   G.icon(name, color) 回傳一段 SVG 字串；每個圖示由數片玻璃（面片）與鉛條拼成，明暗與點綴色都由主色推導。
   輸出不含 id 與漸層參照，同一頁放幾百個也不會互相干擾；結果會快取。

   圖示語法（每行一片玻璃，由後往前疊；座標以 48×48 為準，光從左上來）：
     w l m d k 路徑      主色：近白、亮、原色、暗、深
     y a b 路徑          點綴色：亮、中、暗（主色是金橙系時為藍寶石，其餘為金）
     n g s 路徑          中性玻璃：亮、中、暗
     x 路徑              挖空（與鉛條同色）
     l/d 路徑            左右對稱：左片 l、右片 d
     lmd*3@cx,cy 路徑    繞中心旋轉複製，依序上色（省略 @ 時為圖面中心）
     lmd^-30,0,30@cx,cy  以指定角度旋轉複製
     S5:l 路徑           條狀玻璃（寬 5 的線段、兩端為圓頭，自帶鉛條；同樣可接 / * ^）
     - 路徑              片中的鉛條；可接粗細，例如 -1.6
     + 路徑              白色高光細線
     . 路徑 / , 路徑     不加鉛條的亮面 / 暗面（磨面）；可接濃度，例如 .4
   路徑除了 M L H V C Q A Z，另有：
     O cx,cy r [ry]      圓、橢圓
     P cx,cy r n rot     正多邊形
     T cx,cy R r n rot   星形
     K cx,cy R r n rot   齒輪
     W cx,cy r0 r1 a0 a1 環形扇片（角度自正上方起、順時針）
     B t0 t1 八個數      三次曲線的其中一段，用來沿同一條曲線切出相鄰的玻璃片
   單獨一行「= 倍率 dx dy」會讓後面的片縮放位移（共用骷髏頭等圖形時使用）；單獨一行「!」切換是否加磨面。
   置中與統一大小、磨面（單片內的明暗轉折）、外輪廓粗鉛條、同色合併、長度控制都由編譯步驟自動處理。 */
(function (G) {
  'use strict';
  const LEAD = '#0b0910', SHADE = '#2a0848', IN = 2.2, OUT = 5.4;
  const RAD = Math.PI / 180;

  /* ===== 色彩（OKLCH） ===== */
  const lin = c => c <= .04045 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4);
  const gam = c => c <= .0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - .055;
  function toLch(hex) {
    const [r, g, b] = [1, 3, 5].map(i => lin(parseInt(hex.slice(i, i + 2), 16) / 255));
    const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
    const A = 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, B = .0259040371 * l + .7827717662 * m - .808675766 * s;
    return [.2104542553 * l + .793617785 * m - .0040720468 * s, Math.hypot(A, B), (Math.atan2(B, A) / RAD + 360) % 360];
  }
  /* 超出螢幕色域時逐步降低彩度，色相才不會跑掉 */
  function toHex(L, C, h) {
    for (let i = 0; ; i++) {
      const a = C * Math.cos(h * RAD), b = C * Math.sin(h * RAD);
      const l = Math.pow(L + .3963377774 * a + .2158037573 * b, 3), m = Math.pow(L - .1055613458 * a - .0638541728 * b, 3), s = Math.pow(L - .0894841775 * a - 1.291485548 * b, 3);
      const c = [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s];
      if (i > 24 || c.every(v => v > -.002 && v < 1.002)) return '#' + c.map(v => Math.round(gam(Math.min(1, Math.max(0, v))) * 255).toString(16).padStart(2, '0')).join('');
      C *= .93;
    }
  }
  const turn = (h, to, k) => h + (((to - h) % 360 + 540) % 360 - 180) * k;
  function palette(hex) {
    const [L, C, h] = toLch(hex), L0 = Math.min(.87, Math.max(.52, L)), c = Math.min(C, .2);
    const warm = c > .075 && h > 47 && h < 118, gold = c > .05 && h > 72 && h < 122; // 黃色系的暗部往琥珀走，才不會變成橄欖色
    return {
      w: toHex(L0 + (.985 - L0) * .84, c * .3, turn(h, 95, .3)),
      l: toHex(L0 + (.97 - L0) * .5, c * .74, turn(h, 95, .15)),
      m: L === L0 ? hex : toHex(L0, C, h),
      d: toHex(L0 * .75, c * 1.04 + .012, gold ? turn(h, 64, .6) : turn(h, 285, .07)),
      k: toHex(L0 * .5, c * .84 + .014, gold ? turn(h, 48, .8) : turn(h, 285, .14)),
      y: warm ? toHex(.86, .085, 222) : toHex(.91, .115, 94),
      a: warm ? toHex(.66, .135, 246) : toHex(.79, .148, 78),
      b: warm ? toHex(.45, .13, 262) : toHex(.54, .115, 58),
      n: toHex(.93, .014 + c * .13, h),
      g: toHex(.73, .02 + c * .17, turn(h, 285, .1)),
      s: toHex(.47, .028 + c * .16, turn(h, 285, .2)),
      x: LEAD
    };
  }

  /* ===== 路徑：解析成絕對座標、變形、再輸出成精簡字串 ===== */
  const at = (cx, cy, r, a) => [cx + r * Math.sin(a * RAD), cy - r * Math.cos(a * RAD)];
  const poly = p => p.map((q, i) => [i ? 'L' : 'M', ...q]).concat([['Z']]);
  const mix = (a, b, t) => a + (b - a) * t;
  function slice(p, t0, t1) { // 三次曲線取 t0→t1（可反向）
    const f = (u, v, w) => [0, 1].map(k => { const q = i => p[i * 2 + k]; const A = [mix(q(0), q(1), u), mix(q(1), q(2), u), mix(q(2), q(3), u)]; return mix(mix(A[0], A[1], v), mix(A[1], A[2], v), w); });
    return [f(t0, t0, t0), f(t0, t0, t1), f(t0, t1, t1), f(t1, t1, t1)];
  }
  const SHAPES = {
    O: ([x, y, r, q = r]) => [['M', x - r, y], ['A', r, q, 0, 1, 1, x + r, y], ['A', r, q, 0, 1, 1, x - r, y], ['Z']],
    P: ([x, y, r, n, rot = 0]) => poly(Array.from({ length: n }, (_, i) => at(x, y, r, rot + i * 360 / n))),
    T: ([x, y, R, r, n, rot = 0]) => poly(Array.from({ length: n * 2 }, (_, i) => at(x, y, i & 1 ? r : R, rot + i * 180 / n))),
    K: ([x, y, R, r, n, rot = 0]) => { const s = 360 / n, p = []; for (let i = 0; i < n; i++) { const a = rot + i * s; p.push(at(x, y, r, a - s * .32), at(x, y, R, a - s * .2), at(x, y, R, a + s * .2), at(x, y, r, a + s * .32)); } return poly(p); },
    W: ([x, y, r0, r1, a0, a1]) => { const big = a1 - a0 > 180 ? 1 : 0, o = [['M', ...at(x, y, r1, a0)], ['A', r1, r1, 0, big, 1, ...at(x, y, r1, a1)], ['L', ...at(x, y, r0, a1)]]; if (r0) o.push(['A', r0, r0, 0, big, 0, ...at(x, y, r0, a0)]); return o.concat([['Z']]); }
  };
  const SIZE = { M: 2, L: 2, H: 1, V: 1, C: 6, Q: 4, A: 7 };
  function parse(d) {
    const out = []; let x = 0, y = 0;
    for (const [, c, rest] of d.matchAll(/([A-Z])([^A-Z]*)/g)) {
      const v = (rest.match(/-?(?:\d*\.\d+|\d+)/g) || []).map(Number);
      if (c === 'Z') { out.push(['Z']); continue; }
      if (SHAPES[c]) { out.push(...SHAPES[c](v)); continue; }
      if (c === 'B') { const s = slice(v.slice(2), v[0], v[1]), open = out.length && out[out.length - 1][0] !== 'Z'; if (!open) out.push(['M', ...s[0]]); else if (Math.hypot(s[0][0] - x, s[0][1] - y) > .05) out.push(['L', ...s[0]]); out.push(['C', ...s[1], ...s[2], ...s[3]]);[x, y] = s[3]; continue; }
      for (let i = 0, n = SIZE[c]; i < v.length; i += n) {
        const s = v.slice(i, i + n);
        if (c === 'H') { x = s[0]; out.push(['L', x, y]); } else if (c === 'V') { y = s[0]; out.push(['L', x, y]); } else { out.push([c === 'M' && i ? 'L' : c, ...s]);[x, y] = s.slice(-2); }
      }
    }
    return out;
  }
  /* m＝[a,b,c,d,e,f]；圓弧只需處理旋轉與鏡射 */
  function move(segs, m) {
    const det = m[0] * m[3] - m[1] * m[2], flip = det < 0, k = Math.sqrt(Math.abs(det)), ang = Math.atan2(m[1], m[0]) / RAD, P = (x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
    return segs.map(s => {
      if (s[0] === 'Z') return s;
      if (s[0] === 'A') return ['A', s[1] * k, s[2] * k, s[1] === s[2] ? 0 : ((flip ? 180 - s[3] + ang : s[3] + ang) % 180 + 180) % 180, s[4], flip ? 1 - s[5] : s[5], ...P(s[6], s[7])];
      const o = [s[0]]; for (let i = 1; i < s.length; i += 2) o.push(...P(s[i], s[i + 1])); return o;
    });
  }
  /* 大於 125 度的弧拆成兩段（半圓除外），座標捨入後才不會變形 */
  function halve(segs) {
    let x = 0, y = 0;
    return segs.flatMap(s => {
      const from = [x, y]; if (s[0] !== 'Z') [x, y] = s.slice(-2);
      if (s[0] !== 'A') return [s];
      const w = arc(...from, s, 0); if (w < 2.18 || Math.abs(w - Math.PI) < .03) return [s];
      return arc(...from, s, 2).map(p => ['A', s[1], s[2], s[3], 0, s[5], ...p]);
    });
  }
  const spin = (a, cx, cy) => { const c = Math.cos(a * RAD), s = Math.sin(a * RAD); return [c, s, -s, c, cx - c * cx + s * cy, cy - s * cx - c * cy]; };
  const MIRROR = [-1, 0, 0, 1, 48, 0];
  const r1 = v => Math.round(v * 10) / 10;
  function text(segs, step) { // step 為座標精度
    const n = 1 / step, r1 = v => Math.round(v * n) / n;
    let o = '', last = '', x = 0, y = 0, sx = 0, sy = 0, px = 0, py = 0, tail = '';
    const put = (c, nums) => {
      if (c !== last) { o += c; tail = ''; }
      for (const n of nums) { const s = String(r1(n)).replace(/^(-?)0\./, '$1.'); if (tail && s[0] !== '-' && !(s[0] === '.' && tail.includes('.'))) o += ' '; o += s; tail = s; }
      last = c;
    };
    for (const s of segs) {
      const c = s[0];
      if (c === 'Z') { o += 'z'; last = 'z'; x = sx; y = sy; continue; }
      const e = s.length, X = r1(s[e - 2]), Y = r1(s[e - 1]);
      if (c === 'M') { last = ''; put('M', [X, Y]); sx = X; sy = Y; }
      else if (c === 'L') { const dx = r1(X - x), dy = r1(Y - y); if (!dx && !dy) continue; if (!dy) { last = last === 'h' ? '' : last; put('h', [dx]); } else if (!dx) { last = last === 'v' ? '' : last; put('v', [dy]); } else put('l', [dx, dy]); }
      else if (c === 'A') { // 半圓：半徑捨入後若大於半弦會變形，改取略小的值，SVG 會自動放大到剛好
        const u = Math.cos(s[3] * RAD), v = Math.sin(s[3] * RAD), fit = (dx, dy, p, q) => Math.hypot((dx * u + dy * v) / p, (dy * u - dx * v) / q) / 2;
        let p = r1(s[1]), q = r1(s[2]); if (fit(s[6] - px, s[7] - py, s[1], s[2]) > .999) while (fit(X - x, Y - y, p, q) < 1) { p -= step; q -= step; }
        put('a', [p, q, s[3], s[4], s[5], X - x, Y - y]);
      }
      else put(c.toLowerCase(), s.slice(1).map((v, i) => r1(v) - (i & 1 ? y : x)));
      x = X; y = Y; px = s[e - 2]; py = s[e - 1];
    }
    return o;
  }

  /* ===== 幾何：攤平成多邊形，供磨面、重疊與外輪廓判斷 ===== */
  function arc(x1, y1, [, rx, ry, rot, big, cw, x2, y2], n) { // 回傳 n 個等分點（含終點）；n 省略時依弧長決定，為 0 時回傳弧度
    const c = Math.cos(rot * RAD), s = Math.sin(rot * RAD), dx = (x1 - x2) / 2, dy = (y1 - y2) / 2, X = c * dx + s * dy, Y = c * dy - s * dx, q = rx * rx * Y * Y + ry * ry * X * X;
    const k = Math.sqrt(Math.max(0, rx * rx * ry * ry / q - 1)) * (big === cw ? -1 : 1), U = k * rx * Y / ry, V = -k * ry * X / rx;
    const a0 = Math.atan2((Y - V) / ry, (X - U) / rx); let da = Math.atan2((-Y - V) / ry, (-X - U) / rx) - a0;
    if (cw && da < 0) da += 2 * Math.PI; if (!cw && da > 0) da -= 2 * Math.PI;
    if (n === 0) return Math.abs(da);
    n = n || Math.max(2, Math.ceil(Math.abs(da) / .4));
    return Array.from({ length: n }, (_, i) => { const a = a0 + da * (i + 1) / n, u = rx * Math.cos(a) + U, v = ry * Math.sin(a) + V; return [c * u - s * v + (x1 + x2) / 2, s * u + c * v + (y1 + y2) / 2]; });
  }
  function outline(segs) {
    const all = []; let p, x = 0, y = 0;
    for (const s of segs) {
      const e = s.length;
      if (s[0] === 'Z') { const f = p[0], l = p[p.length - 1]; if (p.length > 1 && Math.hypot(f[0] - l[0], f[1] - l[1]) < .05) p.pop(); [x, y] = f; continue; }
      if (s[0] === 'M') all.push(p = [[s[1], s[2]]]);
      else if (s[0] === 'L') p.push([s[1], s[2]]);
      else if (s[0] === 'A') p.push(...arc(x, y, s));
      else { const q = s[0] === 'C' ? [x, y, ...s.slice(1)] : [x, y, mix(x, s[1], 2 / 3), mix(y, s[2], 2 / 3), mix(s[3], s[1], 2 / 3), mix(s[4], s[2], 2 / 3), s[3], s[4]]; for (let i = 1; i < 7; i++) p.push(slice(q, 0, i / 6)[3]); }
      x = s[e - 2]; y = s[e - 1];
    }
    return all;
  }
  const area = q => { let a = 0; q.forEach((p, i) => { const r = q[(i + 1) % q.length]; a += p[0] * r[1] - r[0] * p[1]; }); return a / 2; };
  const center = q => { const a = area(q) * 6; let x = 0, y = 0; q.forEach((p, i) => { const r = q[(i + 1) % q.length], c = p[0] * r[1] - r[0] * p[1]; x += (p[0] + r[0]) * c; y += (p[1] + r[1]) * c; }); return [x / a, y / a]; };
  const inside = (q, x, y) => { let r = false; for (let i = 0, j = q.length - 1; i < q.length; j = i++) { const a = q[i], b = q[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) r = !r; } return r; };
  const reach = (q, x, y) => { let d = 1e9; q.forEach((a, i) => { const b = q[(i + 1) % q.length], u = b[0] - a[0], v = b[1] - a[1], t = Math.min(1, Math.max(0, ((x - a[0]) * u + (y - a[1]) * v) / (u * u + v * v || 1))); d = Math.min(d, Math.hypot(a[0] + u * t - x, a[1] + v * t - y)); }); return d; };
  /* 兩個多邊形是否重疊（或相距不到 gap） */
  function touch(p, q, gap) {
    const near = (a, b) => a.some(v => inside(b, v[0], v[1]) || (gap && reach(b, v[0], v[1]) < gap)), side = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    return near(p, q) || near(q, p) || p.some((a, i) => { const b = p[(i + 1) % p.length]; return q.some((c, j) => { const d = q[(j + 1) % q.length]; return side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0; }); });
  }
  /* 沿邊內縮 d；片太小而翻轉時回傳 null */
  function shrink(q, d) {
    const s = area(q) > 0 ? 1 : -1, n = q.length, o = [];
    for (let i = 0; i < n; i++) {
      const a = q[(i + n - 1) % n], b = q[i], c = q[(i + 1) % n], l1 = Math.hypot(b[0] - a[0], b[1] - a[1]), l2 = Math.hypot(c[0] - b[0], c[1] - b[1]); if (l1 < .01 || l2 < .01) continue;
      const n1 = [-(b[1] - a[1]) / l1 * s, (b[0] - a[0]) / l1 * s], n2 = [-(c[1] - b[1]) / l2 * s, (c[0] - b[0]) / l2 * s], k = d / Math.max(.3, 1 + n1[0] * n2[0] + n1[1] * n2[1]);
      o.push([b[0] + (n1[0] + n2[0]) * k, b[1] + (n1[1] + n2[1]) * k]);
    }
    return o.length > 2 && area(o) * s > 0 ? o : null;
  }
  const half = (q, x, y, nx, ny) => { const o = []; q.forEach((a, i) => { const b = q[(i + 1) % q.length], da = (a[0] - x) * nx + (a[1] - y) * ny, db = (b[0] - x) * nx + (b[1] - y) * ny; if (da >= 0) o.push(a); if (da * db < 0) { const t = da / (da - db); o.push([mix(a[0], b[0], t), mix(a[1], b[1], t)]); } }); return o; };
  const thin = (q, tol) => { let i = 0; q = q.slice(); while (q.length > 3 && i < q.length) { const a = q[(i + q.length - 1) % q.length], b = q[i], c = q[(i + 1) % q.length], l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1; if (Math.abs((c[0] - a[0]) * (a[1] - b[1]) - (a[0] - b[0]) * (c[1] - a[1])) / l < tol) { q.splice(i, 1); i = Math.max(0, i - 1); } else i++; } return q; };

  /* 磨面：在片內依光向切出一塊亮面或暗面，讓單片玻璃也有厚度 */
  function facet(q, lit, seed, rot) {
    const p = Math.abs(area(q)) > 26 && shrink(q, 1.8); if (!p || Math.abs(area(p)) < 9) return null;
    const c = center(p), a = (lit ? 225 : 45) - rot + ((seed * 47) % 60 - 30), nx = Math.cos(a * RAD), ny = Math.sin(a * RAD);
    const h = half(p, c[0] + nx * .4, c[1] + ny * .4, nx, ny); if (h.length < 3) return null;
    const pull = v => { for (let i = 0; i < 12 && (reach(q, v[0], v[1]) < 1.3 || !inside(q, v[0], v[1])); i++) v = [mix(v[0], c[0], .12), mix(v[1], c[1], .12)]; return v; }; // 尖角處往片心拉，不讓亮面蓋到鉛條
    const t = thin(thin(h, .5).map(v => pull(v).map(Math.round)), .3);
    return Math.abs(area(t)) > 5 ? t : null;
  }

  /* ===== 圖示註冊與輸出 ===== */
  const defs = {}, shapes = {}, cache = new Map();
  /* I(名稱, 預設主色, [整體旋轉角度,] 圖示語法) */
  function I(name, color, rot, src) { if (src === undefined) { src = rot; rot = 0; } defs[name] = { color, rot, src }; }

  /* 圖示語法 → 由後往前的圖層；k：f 面片、S 條狀玻璃、- 內鉛條、+ 高光、. 亮面、, 暗面 */
  function layers(src) {
    const list = []; let fit = null, plain = false;
    for (let line of src.split('\n')) {
      line = line.trim(); if (!line) continue;
      const cut = line.indexOf(' '), op = line.slice(0, cut), k = op[0];
      if (k === '=') { const [z, dx, dy] = line.slice(1).trim().split(/[ ,]+/).map(Number); fit = [z, 0, 0, z, dx, dy]; continue; }
      if (line === '!') { plain = !plain; continue; }
      const path = halve(parse(line.slice(cut + 1))), segs = fit ? move(path, fit) : path;
      if (k === '+') list.push({ k, segs });
      else if (k === '-') list.push({ k, segs, w: +op.slice(1) || IN });
      else if (k === '.' || k === ',') list.push({ k, segs, o: +('.' + (op.slice(1) || (k === '.' ? '3' : '25')).replace('.', '')) });
      else {
        const [, bar, ts, pair, how, turns, , cx = 24, cy = 24] = op.match(/^(?:S([\d.]+):)?([a-z]+)(?:\/([a-z]))?(?:([*^])([^@]+))?(@([^,]+),(.+))?$/), o = bar ? { k: 'S', w: +bar } : { k: 'f', plain };
        const angles = !how ? [0] : how === '*' ? Array.from({ length: +turns }, (_, i) => i * 360 / turns) : turns.split(',').map(Number);
        angles.forEach((a, i) => list.push({ ...o, t: ts[i % ts.length], segs: a ? move(segs, spin(a, +cx, +cy)) : segs }));
        if (pair) list.push({ ...o, t: pair, segs: move(segs, MIRROR) });
      }
    }
    return list;
  }
  const flat = list => { for (const o of list) if (o.k === 'f' || o.k === 'S') o.q = outline(o.segs); };

  /* 整套尺寸一致：玻璃的範圍置中，長邊落在 40～42.6 格（超出或不足時縮放到 42） */
  function fitView(list, rot) {
    const view = spin(rot, 24, 24), b = [99, 99, -99, -99];
    for (const o of list) if (o.q && o.t !== 'x') for (const p of o.q.flat()) { const [, x, y] = move([['M', ...p]], view)[0], r = o.k === 'S' ? o.w / 2 : 0; b[0] = Math.min(b[0], x - r); b[1] = Math.min(b[1], y - r); b[2] = Math.max(b[2], x + r); b[3] = Math.max(b[3], y + r); }
    const size = Math.max(b[2] - b[0], b[3] - b[1]), z = size > 42.6 || size < 40 ? 42 / size : 1;
    const [, tx, ty] = move([['M', 48 - (b[0] + b[2]) / 2, 48 - (b[1] + b[3]) / 2]], spin(-rot, 24, 24))[0], snap = v => z === 1 ? Math.round(v * 2 - 48) / 2 : v - 24, dx = snap(tx), dy = snap(ty);
    if (z !== 1 || dx || dy) { for (const o of list) o.segs = move(o.segs, [z, 0, 0, z, 24 - z * (24 - dx), 24 - z * (24 - dy)]); flat(list); }
  }

  /* 依序嘗試 [座標精度, 磨面片數]，取第一個不超過 LIMIT 字元的結果 */
  const LIMIT = 1230, PLANS = [[.1, 9], [.1, 7], [.1, 6], [.5, 8], [.5, 6], [.5, 5], [.5, 4], [.5, 3], [.5, 2]];
  function compile({ src, rot }) {
    const list = layers(src); flat(list); fitView(list, rot);
    const base = silhouette(list, rot), cuts = facets(list, rot), T = palette('#888888'); let r;
    for (const [step, most] of PLANS) { r = { base, rot, out: stack(list, cuts.slice(0, most), step) }; if (render(r, T).length <= LIMIT) break; }
    return r;
  }

  /* 把所有玻璃片合成外輪廓（粗鉛條的底層）：先塗到 1/4 格的網格，再沿邊界描出多邊形並對齊原本的頂點 */
  const N = 272, OFF = 10, grid = new Uint8Array(N * N), far = new Uint16Array(N * N);
  /* 距離場（3-4 倒角）：每格到最近一個「值為 v」的格子的距離 */
  function spread(v) {
    for (let i = 0; i < N * N; i++) far[i] = grid[i] === v ? 0 : 9999;
    for (let y = 1; y < N - 1; y++) for (let i = y * N + 1, e = i + N - 2; i < e; i++) far[i] = Math.min(far[i], far[i - 1] + 3, far[i - N] + 3, far[i - N - 1] + 4, far[i - N + 1] + 4);
    for (let y = N - 2; y > 0; y--) for (let i = y * N + N - 2, e = i - N + 2; i > e; i--) far[i] = Math.min(far[i], far[i + 1] + 3, far[i + N] + 3, far[i + N + 1] + 4, far[i + N - 1] + 4);
  }
  function silhouette(list, rot) {
    grid.fill(0);
    const pts = [], loops = [];
    for (const q of list.flatMap(o => o.k === 'f' && o.t !== 'x' ? o.q : [])) {
      pts.push(...q);
      for (let j = 0; j < N; j++) {
        const y = (j + .5) / 4 - OFF, xs = [];
        q.forEach((a, i) => { const b = q[(i + 1) % q.length]; if ((a[1] > y) !== (b[1] > y)) xs.push(a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1])); });
        xs.sort((m, n) => m - n);
        for (let i = 0; i + 1 < xs.length; i += 2) grid.fill(1, j * N + Math.max(0, Math.round((xs[i] + OFF) * 4 - .3)), j * N + Math.min(N - 1, Math.round((xs[i + 1] + OFF) * 4 + .3)));
      }
    }
    for (const o of list) if (o.k === 'S') for (const q of o.q) q.forEach((a, i) => { // 條狀玻璃：沿線蓋上圓點
      const b = q[i + 1] || a, n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1])) || 1, r = o.w * 2;
      for (let t = 0; t <= n; t++) { const cx = (mix(a[0], b[0], t / n) + OFF) * 4, cy = (mix(a[1], b[1], t / n) + OFF) * 4; for (let y = Math.ceil(cy - r); y <= cy + r; y++) { const u = Math.sqrt(r * r - (y - cy) * (y - cy)); grid.fill(1, y * N + Math.round(cx - u), y * N + Math.round(cx + u)); } }
    });
    /* 閉合：比鉛條還窄的縫與凹口本來就會被粗鉛條蓋住，先填平可大幅簡化輪廓 */
    const gap = 28; spread(1); for (let i = 0; i < N * N; i++) grid[i] = far[i] <= gap ? 1 : 0; spread(0); for (let i = 0; i < N * N; i++) grid[i] = far[i] > gap ? 1 : 0;
    const on = (x, y) => grid[y * N + x], seen = new Uint8Array(N * N);
    for (let y0 = 1; y0 < N - 1; y0++) for (let x0 = 1; x0 < N - 1; x0++) {
      if (!on(x0, y0) || on(x0 - 1, y0) || seen[y0 * N + x0]) continue;
      const loop = []; let x = x0, y = y0, dir = 0; // 沿左邊界向上起步，實心永遠在右手邊
      do {
        if (dir === 0) seen[y * N + x] = 1;
        loop.push([x / 4 - OFF, (y + (dir === 0 ? 1 : 0)) / 4 - OFF]);
        if (dir === 0) { if (on(x - 1, y - 1)) { x--; y--; dir = 3; } else if (!on(x, y - 1)) dir = 1; else y--; }
        else if (dir === 1) { loop[loop.length - 1] = [x / 4 - OFF, y / 4 - OFF]; if (on(x + 1, y - 1)) { x++; y--; dir = 0; } else if (!on(x + 1, y)) dir = 2; else x++; }
        else if (dir === 2) { loop[loop.length - 1] = [(x + 1) / 4 - OFF, y / 4 - OFF]; if (on(x + 1, y + 1)) { x++; y++; dir = 1; } else if (!on(x, y + 1)) dir = 3; else y++; }
        else { loop[loop.length - 1] = [(x + 1) / 4 - OFF, (y + 1) / 4 - OFF]; if (on(x - 1, y + 1)) { x--; y++; dir = 2; } else if (!on(x - 1, y)) dir = 0; else x--; }
      } while ((x !== x0 || y !== y0 || dir !== 0) && loop.length < 9000);
      if (Math.abs(area(loop)) < 14) continue; // 片與片之間的小縫直接以鉛填滿
      const mid = loop.reduce((m, v, i) => { const e = Math.hypot(v[0] - loop[0][0], v[1] - loop[0][1]); return e > m[0] ? [e, i] : m; }, [0, 0])[1];
      const cut = (i, j) => { const a = loop[i], b = loop[j % loop.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; let k = -1, m = .65; for (let n = i + 1; n < j; n++) { const e = Math.abs((b[0] - a[0]) * (a[1] - loop[n][1]) - (a[0] - loop[n][0]) * (b[1] - a[1])) / l; if (e > m) { m = e; k = n; } } return k < 0 ? [a] : [...cut(i, k), ...cut(k, j)]; };
      const snap = v => { let m = .75, r = v; for (const q of pts) { const e = Math.hypot(q[0] - v[0], q[1] - v[1]); if (e < m) { m = e; r = q; } } return r; };
      loops.push(...poly(thin([...cut(0, mid), ...cut(mid, loop.length)].map(snap), .3)));
    }
    const keep = v => Math.min(45, Math.max(3, v)), all = rot ? loops : loops.map(([c, ...v]) => [c, ...v.map(keep)]); // 捨入後鉛條仍留在圖面內
    const d = text(all, .5); return d.length > 190 ? text(all, 1) : d;
  }

  /* 每片玻璃的磨面，由大到小；會被後面的片完全蓋住的略過。lit：1 亮面、0 暗面、2 近白片（以主色作暗面，白玻璃才透亮不髒） */
  const hit = (a, b, gap) => a.some(p => b.some(q => touch(p, q, gap)));
  function facets(list, rot) {
    const cuts = [], view = spin(rot, 24, 24);
    list.forEach((o, i) => {
      if (o.k !== 'f' || o.t === 'x' || o.plain) return;
      const later = list.slice(i + 1).flatMap(r => r.k === 'f' ? r.q : []);
      for (const p of o.q) {
        const [, x, y] = move([['M', ...center(p)]], view)[0], lit = o.t === 'w' ? 2 : x + y < 47 ? 1 : 0, f = facet(p, lit === 1, i, rot);
        if (f && !f.every(v => later.some(r => inside(r, v[0], v[1])))) cuts.push({ o, lit, p: f, d: text(poly(f), .1), s: Math.abs(area(f)) });
      }
    });
    return cuts.sort((m, n) => n.s - m.s);
  }

  /* 疊出最後的圖層：同色且互不遮擋的片合併成一條路徑，磨面夾在正確的前後之間 */
  function stack(list, cuts, step) {
    const inner = qs => qs.map(p => shrink(p, .9) || p), over = (o, r) => r.k === 'f' ? hit(inner(o.q), inner(r.q)) : hit(o.q, r.q, 1.1);
    const out = []; let wait = [];
    const flush = () => { [',', '.', ','].forEach((k, lit) => { const w = wait.filter(v => v.lit === lit); if (w.length) out.push({ k, t: lit === 2 && 'm', o: [.25, .3, .5][lit], d: w.map(v => v.d).join(''), q: w.map(v => v.p) }); }); wait = []; };
    for (const { segs, ...o } of list) {
      o.d = text(segs, step);
      if (o.k !== 'f') { // 條狀玻璃的外緣鉛條已由外輪廓提供，壓在其他玻璃上時才需要另外墊鉛
        if (o.k === 'S' || o.k === '-') flush();
        if (o.k === 'S') {
          const dots = o.q.flatMap(q => q.flatMap((v, i) => { const e = q[i + 1] || v, n = Math.ceil(Math.hypot(e[0] - v[0], e[1] - v[1])) || 1; return Array.from({ length: n }, (_, j) => [mix(v[0], e[0], j / n), mix(v[1], e[1], j / n)]); }));
          o.pad = out.some(r => r.q && !(r.k === 'S' && r.w === o.w) && dots.some(v => r.q.some(p => inside(p, v[0], v[1]) || reach(p, v[0], v[1]) < o.w / 2)));
          let j = out.length - 1, r; while ((r = out[j]) && r.k === 'S' && r.w === o.w && r.t !== o.t) j--;
          if (r && r.k === 'S' && r.w === o.w) { r.d += o.d; r.q = r.q.concat(o.q); r.pad = r.pad || o.pad; continue; }
        }
        out.push(o); continue;
      }
      if (wait.some(w => hit(o.q, [w.p], 1.1))) flush();
      const same = out.find((p, j) => p.k === 'f' && p.t === o.t && !out.slice(j).some(r => r.k === 'S' || r.k === '-' || (r.q && over(o, r))));
      if (same) { same.d += o.d; same.q = same.q.concat(o.q); } else out.push(o);
      wait.push(...cuts.filter(c => c.o.segs === segs));
    }
    flush();
    return out;
  }

  function render({ base, out, rot }, T) {
    let body = '', shine = '';
    out.forEach((q, i) => {
      if (q.k === 'f') body += `<path fill="${T[q.t]}"${q.t === 'x' ? ' stroke="none"' : ''} d="${q.d}"/>`;
      else if (q.k === 'S') { // 相鄰且同寬的條狀玻璃共用墊鉛
        const p = out[i - 1]; if (!(p && p.k === 'S' && p.w === q.w)) { let d = '', pad = false; for (let j = i; out[j] && out[j].k === 'S' && out[j].w === q.w; j++) { d += out[j].d; pad = pad || out[j].pad; } if (pad) body += `<path stroke-width="${r1(q.w + IN)}" d="${d}"/>`; }
        body += `<path stroke="${T[q.t]}" stroke-width="${r1(q.w - IN)}" d="${q.d}"/>`;
      }
      else if (q.k === '-') body += `<path${q.w === IN ? '' : ` stroke-width="${q.w}"`} d="${q.d}"/>`;
      else if (q.k === '+') shine += q.d;
      else body += `<path stroke="none" fill="${q.k === '.' ? '#ffffff' : T[q.t] || SHADE}${Math.round(q.o * 255).toString(16)}" d="${q.d}"/>`;
    });
    if (shine) shine = `<path stroke="#fffc" stroke-width="1.3" d="${shine}"/>`;
    return `<svg class="ic" viewBox="0 0 48 48" aria-hidden="true"><g fill="none" stroke="${LEAD}" stroke-width="${IN}" stroke-linejoin="round" stroke-linecap="round"${rot ? ` transform="rotate(${rot} 24 24)"` : ''}><path fill="${LEAD}" stroke-width="${OUT}" d="${base}"/>${body}${shine}</g></svg>`;
  }

  const norm = c => { c = String(c || '').trim().toLowerCase(); if (/^#[0-9a-f]{3}$/.test(c)) c = c.replace(/[0-9a-f]/g, '$&$&'); return /^#[0-9a-f]{6}/.test(c) ? c.slice(0, 7) : ''; };
  G.icon = function (name, color) {
    if (!Object.prototype.hasOwnProperty.call(defs, name)) name = 'question';
    const hex = norm(color) || defs[name].color, key = name + hex;
    let s = cache.get(key);
    if (!s) cache.set(key, s = render(shapes[name] || (shapes[name] = compile(defs[name])), palette(hex)));
    return s;
  };

  /* ============ 武器與動作 ============ */
  I('sword', '#9cc2f0', 45, `
    w M24,-5 L18,4 V13 L24,18 Z
    m M24,-5 L30,4 V23 L24,18 Z
    l M18,13 L24,18 V32 H18 Z
    d M30,23 L24,18 V32 H30 Z
    y/a M24,31.5 H12 L9.5,35 L12,38.5 H24 Z
    b M21,38.5 H27 V46 H21 Z
    a O24,48.5 4
    + M20.9,4.6 V11.5`);
  I('dagger', '#8fe0c8', 45, `
    w/m M24,-4 C18.5,2 16,7 16.3,12 L24,16 Z
    l/d M16.3,12 C16.6,18 19.5,21 19.5,26.5 H24 V16 Z
    b M20,32 H28 V43 H20 Z
    - M20,39.5 L28,36
    y/a M24,26.5 H18.5 L13,22 L10.5,27 L16,32.5 H24 Z
    y O24,46.5 4.6
    + M21.2,4 C19.6,6.6 18.9,8.6 18.9,11`);
  I('axe', '#ff9a5a', 45, `
    d M27,12 L40,18.5 L27,25 Z
    w M6.6,5 C-2.4,15 -2.4,30 8.6,40 C5.6,28 5,16.6 6.6,5 Z
    l M6.6,5 C10.4,9.6 15.4,11.6 21.5,11.4 V20 L5.6,22 C5.2,16 5.6,10.6 6.6,5 Z
    m M5.6,22 L21.5,20 V27.4 C15.4,28 10.6,32.4 8.6,40 C6.6,33.4 5.6,28 5.6,22 Z
    k M21.2,2.6 H27.4 V11 H21.2 Z
    k M21.2,27 H27.4 V46 H21.2 Z
    a M20,10 H28.6 V29 H20 Z
    a M20.4,44 H28.2 V50 H20.4 Z
    + M9.6,10.6 C12,12.4 15,13.6 18.4,13.8`);
  I('hammer', '#ffc45a', 45, `
    k M21.3,22 H26.7 V48 H21.3 Z
    w M10.5,8.5 H14.5 V26 H10.5 L8,22.5 V12 Z
    l M14.5,8.5 H21 V26 H14.5 Z
    d M27,8.5 H37.5 L40,12 V22.5 L37.5,26 H27 Z
    a M20,6.5 H28 V28 H20 Z
    a M20.5,46.5 H27.5 V52 H20.5 Z
    + M11.2,13 V20`);
  I('mace', '#c9b2ff', 45, `
    b M21.5,27 H26.5 V47 H21.5 Z
    lwlmd^-120,-60,0,60,120@24,17 M24,-1.4 L29.6,9 L24,17 L18.4,9 Z
    m O24,17 9.2
    l M24,7.8 A9.2,9.2 0 0 0 16,21.6 L24,17 Z
    d M24,17 L16,21.6 A9.2,9.2 0 0 0 32,21.6 Z
    a M19,26 H29 V31 H19 Z
    a O24,48.5 4
    + M17.8,16.6 C18.2,13.8 19.6,12 21.6,11`);
  I('arrow', '#8fe08a', 45, `
    b M21.6,10 H26.4 V51 H21.6 Z
    l/d M21.6,29.5 L13.5,35.5 V43.5 L17.4,40.8 V47 L21.6,44 Z
    w/m M24,-5 L10.5,15.5 L24,11 Z
    + M20.4,4.4 L15.6,11.6`);
  I('bow', '#b8e06a', 45, `
    S3.6:n M4,31 L24,38 L44,31
    l/d M22,37 L17.5,41 V48 L22,45.5 Z
    b M21.8,2 H26.2 V47 H21.8 Z
    l/d M24,8 C13.5,8 5,14.5 2.5,31.5 C9.5,22.5 16,18 24,18 Z
    a M19.4,6.6 H28.6 V19.4 H19.4 Z
    w/y M24,-6 L15.5,6.5 L24,3.5 Z
    + M16.5,12.4 C12,14.8 9.4,18 7.6,22`);
  I('shield', '#4f9cf0', `
    y/a M24,3 C19,6.5 12,8 5,8 V22 C5,34 13,41.5 24,45.5 Z
    l/m M24,9.3 C20,11.8 15,13 10.3,13.2 V22.5 H24 Z
    m/d M10.3,22.5 C10.6,31 16,36.8 24,40 V22.5 Z
    y O24,22.5 4.8
    + M13.4,16.4 C16.4,16 18.6,15.2 20.6,14.2`);
  I('fist', '#ff9a5a', `
    a M13,37 H35.5 V45 H13 Z
    d M20,24 H41 V29.5 C41,35 38,36.8 35.5,38 H17 Z
    l M7,26 V13.5 Q7,9 11.2,9 Q15.5,9 15.5,13.5 V26 Z
    w M15.5,26 V9.5 Q15.5,4.5 19.8,4.5 Q24,4.5 24,9.5 V26 Z
    m M24,26 V9.5 Q24,4.5 28.2,4.5 Q32.5,4.5 32.5,9.5 V26 Z
    d M32.5,26 V13 Q32.5,8.5 36.8,8.5 Q41,8.5 41,13 V26 Z
    l M10,22 C16,19.8 25,19.8 29.5,21.2 C34,22.8 33.6,29.6 29,30.4 C25,31 23.4,32 21.6,34.6 C20.4,36.6 18.6,38 16,38 H13 C9,36 7,32.5 7,27.5 C7,24.6 8,22.8 10,22 Z
    + M11.4,25 C16,23 22,22.8 27,23.8`);
  I('boot', '#d99a5a', `
    k M7.5,39 H45 V45 H25 L23,42.6 H19 V45 H7.5 Z
    l M9.5,9 H19 V28 L9,36 Z
    m M19,9 H28.5 V21.5 C28.5,25 30.5,27 33,28 L19,28 Z
    d M9,36 L19,28 L25.5,40 H8 Z
    l M19,28 L33,28 C40,29.5 45,33 45,40 H25.5 Z
    a M7,3 H30.5 L29,11 H8.5 Z
    + M12.2,14.4 V25
    + M29.5,31 C34,31.6 38,33 40,35.6`);
  I('claw', '#ff5a5a', `
    l M19,3 C11.5,7.7 6.3,15.5 4.6,24.5 L13.5,20 C16.5,14.5 18.4,8.9 19,3 Z
    m M4.6,24.5 C3.8,29 3.6,34 4,39 C5.6,33.5 10,27 13.5,20 Z
    w M33,3 C24.5,8.3 18.4,17.3 16.7,27.5 L27,22.3 C30.4,16 32.4,9.7 33,3 Z
    m M16.7,27.5 C15.8,32.7 15.5,39 16,45 C17.8,38.5 22.9,30.5 27,22.3 Z
    m M44.5,9 C36.5,13.9 31,22 29.4,31.5 L38.5,27 C41.8,21.3 43.9,15.4 44.5,9 Z
    d M29.4,31.5 C28.6,36 28.4,40.5 28.8,45 C30.6,39.8 35,33.7 38.5,27 Z
    + M25.8,11.4 C22.6,15 20.6,19 19.6,23`);
  {
    const o = '42.5,31.5 33,47 8,44 3,11', i = '31.5,5.5 29,21 15,27 10,7.5';
    I('horn', '#f0b45a', `
      l B.87,.6 ${o} B.6,.87 ${i} Z
      m B.48,0 ${o} B0,.48 ${i} Z
      a B.6,.48 ${o} B.48,.6 ${i} Z
      a B1,.87 ${o} B.87,1 ${i} Z
      w M31.5,5 C35.5,3 42,7.5 44.5,16.5 C46.3,25 45.5,31 42.5,32 C38,33 32.8,26.5 30.8,17.8 C29.8,12 30,6.6 31.5,5 Z
      k M34.4,10 C36.8,9.2 39.6,13 41,18 C42,22.4 42,26.6 40.8,27.2 C38.6,27.8 36,23 34.8,17.6 C33.9,13.4 33.5,10.6 34.4,10 Z
      + M9.6,23 C11,26.6 12.8,29.4 15,31.8`);
  }
  I('fan', '#7fd0e8', `
    wlmmd^0,19.6,39.2,58.8,78.4@7.5,40.5 M6.3,23.5 L5.2,8 L11.3,2.6 L16.4,9 L12.1,24.1 Z
    b W7.5,40.5 3 17 -4 45
    k W7.5,40.5 3 17 45 94
    a O7.5,40.5 4.8
    + M8.4,10.6 L9,19.6`);
  I('spear', '#9cc2f0', 45, `
    b M21.5,22 H26.5 V52 H21.5 Z
    w/m M24,-5 L15.5,9.5 L24,12 Z
    l/d M15.5,9.5 L20,19.5 H24 V12 Z
    y/a M24,18.5 H19.5 L12,14.5 L14.5,24 L20,26 H24 Z
    a M20.6,31 H27.4 V36 H20.6 Z
    a M21.2,48 H26.8 V53 H21.2 Z
    + M21.6,3.4 L18.4,8.8`);
  I('staff', '#b48aff', 45, `
    b M21.5,20 H26.5 V52 H21.5 Z
    y/a M13,4 C11,14 16,22.5 24,22.5 V15 C18.5,15 15,11 13,4 Z
    a M20.5,31 H27.5 V36 H20.5 Z
    m O24,5.5 8.4
    l M15.6,5.5 A8.4,8.4 0 0 1 24,-2.9 L26,4 Z
    d M32.4,5.5 A8.4,8.4 0 0 1 24,13.9 L26,4 Z
    + M18.6,3 C19.3,1.7 20.6,.7 22.2,.1`);

  /* 應對：盾把挨的這一下頂回去；打一下還一劍；把挨的力道存在劍上 */
  I('repay', '#4f9cf0', `
    l M17,3 C13,6.6 7,8 1,8 V22 C1,34 8,41.5 17,45.5 Z
    d M17,3 C21,6.6 27,8 33,8 V22 C33,34 26,41.5 17,45.5 Z
    w M17,10 C14,12.4 10.4,13.4 6.6,13.8 V22.5 C6.6,30.5 11,35.6 17,39 Z
    m M17,10 C20,12.4 23.6,13.4 27.4,13.8 V22.5 C27.4,30.5 23,35.6 17,39 Z
    y M49,8 V16 H36 C32.6,16 30.8,17.6 30.8,20.5 H22 C22,12.4 27.4,8 36,8 Z
    a M22,20.5 H30.8 C30.8,23.4 32.6,25 36,25 V16.6 L51,29 L36,41.4 V33 C27.4,33 22,28.6 22,20.5 Z`);
  I('riposte', '#9cc2f0', `
    y^-48 M24,-8 L17.8,1 V31 H24 Z
    a^-48 M24,-8 L30.2,1 V31 H24 Z
    b^-48 M13,30 H35 V36.4 H13 Z
    b^-48 M20.6,36.4 H27.4 V49 H20.6 Z
    w^48 M24,-8 L17.8,1 V31 H24 Z
    m^48 M24,-8 L30.2,1 V31 H24 Z
    k^48 M13,30 H35 V36.4 H13 Z
    k^48 M20.6,36.4 H27.4 V49 H20.6 Z`);
  I('pent', '#ff8a3a', `
    l M21,46 C6,44 0,33 5.5,20 C7,24.4 9.4,26.4 12,26 C9.4,16 12.6,8 19,1 L21,12 Z
    d M27,46 C42,44 48,33 42.5,20 C41,24.4 38.6,26.4 36,26 C38.6,16 35.4,8 29,1 L27,12 Z
    y M24,-3 L17.6,6 V33 H24 Z
    a M24,-3 L30.4,6 V33 H24 Z
    w M12,32 H36 V38 H12 Z
    k M20.4,38 H27.6 V48.5 H20.4 Z
    + M20.6,8 V29`);

  /* ============ 元素與法術 ============ */
  I('flame', '#ff8a3a', `
    d M27,2 C28,9 33,12 35,17 C36.5,15.5 37.5,13.5 38,11 C42,16 43,22 43,27 C43,38 35,45.5 24,45.5 C13,45.5 5,38.5 5,28 C5,21 9,17 10,10 C13.5,12.5 15.5,15.5 16,19 C21,15 26,9.5 27,2 Z
    m M10,10 C9,17 5,21 5,28 C5,34.5 8,39.5 12.5,42.5 L18,24 L16,19 C15.5,15.5 13.5,12.5 10,10 Z
    m M27,2 C28,9 33,12 35,17 L33,28 L25,17 L18,24 L16,19 C21,15 26,9.5 27,2 Z
    l M25,16 C26,22 35,26 35,34.5 C35,41.5 30,45.5 24,45.5 C18,45.5 13,41.5 13,35 C13,30 17,27.5 18,23 C21,22 24,19.5 25,16 Z
    w M24.5,28 C25.5,32.5 30,34 30,39 C30,43 27.5,45.5 24,45.5 C20.5,45.5 18,43 18,39 C18,34.5 23,33 24.5,28 Z
    + M8.6,25 C7.8,28 8,30.6 9,33.4`);
  I('grit', '#7cc4e8', `
    l M8,7 C16,3.4 20,3 24,3 V24 H8 Z
    m M40,7 C32,3.4 28,3 24,3 V24 H40 Z
    m M8,24 H24 V45.5 C19,45.5 13,44 8,41 Z
    d M40,24 H24 V45.5 C29,45.5 35,44 40,41 Z
    y P24,24 11 4 0
    a P24,24 5 4 0
    + M11.6,10.4 C14.6,9.2 17.4,8.4 20,8`);
  I('soulfire', '#2fe08a', `
    m M24,47 C12.4,47 4.5,39.6 4.5,29.6 C4.5,19 13.6,16 16,1 C23.4,4.6 27.8,10.4 28.2,16.8 C31,15.4 33,12.6 33.2,8.6 C40.4,13.4 43.5,21.6 43.5,29.6 C43.5,39.6 35.6,47 24,47 Z
    d M24,47 C35.6,47 43.5,39.6 43.5,29.6 C43.5,21.6 40.4,13.4 33.2,8.6 C33,12.6 31,15.4 28.2,16.8 C32,22 38.6,24.6 38.6,32 C38.6,39 32,45 24,47 Z
    w M24,17.4 C33,17.4 37.4,23 37.4,29.4 C37.4,33.4 35.6,35.6 32.4,37 V43.4 H15.6 V37 C12.4,35.6 10.6,33.4 10.6,29.4 C10.6,23 15,17.4 24,17.4 Z
    x O18.2,29.4 4.2 4.8
    x O29.8,29.4 4.2 4.8
    x M24,33.4 L26,37 H22 Z
    -1.8 M21.2,39.6 V43.4 M26.8,39.6 V43.4`);
  I('snow', '#8fd8ff', `
    S5.2:lmddmw*6 M24,24 V4.4 M18.4,7.6 L24,12.8 L29.6,7.6
    w P24,24 5.4 6 0
    + M22.4,23.4 L23.4,22`);
  I('bolt', '#ffe95a', `
    l M20,3 H35.4 L28.4,18 L20.6,28.4 H8.6 Z
    m M28.4,18 H40 L27.6,32 L20.6,28.4 Z
    d M20.6,28.4 L27.6,32 L15.4,45.4 Z
    + M20.8,7 L13.4,23.6`);
  I('drop', '#f0445a', `
    m/d M24,2.5 C20,12 8.5,20 8.5,31 C8.5,39.5 15.5,45.5 24,45.5 Z
    l/m M24,15 C21.5,22 15,26 15,32 C15,37.5 19,41 24,41 Z
    + M12.4,28 C11.6,30.6 11.8,33 12.8,35.6`);
  I('sun', '#ffd35a', `
    lmdm*4 M24,1.5 L29.2,13 Q24,11 18.8,13 Z
    mddl^45,135,225,315 M24,2.5 L29.2,13 Q24,11 18.8,13 Z
    m O24,24 10
    w M31,17 A9.8,9.8 0 1 0 17,31 C24,31.4 31.4,24 31,17 Z
    + M17.4,23.4 C17.6,20.8 19,18.8 21.2,17.8`);
  I('moon', '#b8ccff', `
    l M33.9,5.5 A21,21 0 0 0 13.5,5.8 L26,7.6 Q29.6,5.6 33.9,5.5 Z
    w M13.5,5.8 A21,21 0 0 0 3.7,29.4 L18.8,25 C17.6,18 20.6,11.4 26,7.6 Z
    m M3.7,29.4 A21,21 0 0 0 18.6,44.3 L25.4,34 C22,32 19.6,29 18.8,25 Z
    d M18.6,44.3 A21,21 0 0 0 42.5,33.9 Q33.6,38 25.4,34 Z
    y T36,17 8 3.2 4
    + M8.4,16 C6.9,19 6.2,21.8 6.2,25`);
  I('star', '#ffd35a', `
    lmdml*5@24,25.8 M24,2.8 L30.1,17.4 H17.9 Z
    w P24,25.8 10.4 5 180
    + M23.4,10.4 L21.6,14.6`);
  I('spark', '#d58aff', `
    m T24,24 23 9 4 0
    l M24,1 L30.4,17.6 L24,24 L17.6,17.6 Z
    w P24,24 5 4 0`);
  I('orb', '#6ac8ff', `
    mddmwl*6 M24,16 Q33,9.5 41.2,12 A21,21 0 0 1 43,32.9 Q41.1,24.5 30.9,20 A8,8 0 0 0 24,16 Z
    w O24,24 8
    + M7.6,18.6 C9.2,13.8 12,10.6 15.6,8.4`);
  I('spiral', '#ffe95a', `
    S7.8:d M37.5,5.5 C41,9.5 42.8,15 42.8,21.5
    S7.8:d M42.8,21.5 A18.2,18.2 0 0 1 24.6,39.7
    S7.8:m M24.6,39.7 A18.2,18.2 0 0 1 6.4,21.5
    S7.8:m M6.4,21.5 A13.6,13.6 0 0 1 20,7.9
    S7.8:l M20,7.9 A13.6,13.6 0 0 1 33.6,21.5
    S7.8:l M33.6,21.5 A9,9 0 0 1 15.6,21.5
    S7.8:w M15.6,21.5 A4.6,4.6 0 0 1 24.4,21.5
    - M39,21.5 H46.6 M2.6,21.5 H10 M29.8,21.5 H37 M12.2,23.9 L19.3,22.5 M26,36 L26.6,43.4 M17.8,4 L18.8,11.6
    + M7.4,15 C8.8,12 10.8,10 13.6,8.8`);
  I('eye', '#b46bff', `
    n/g M24,8.6 C15,8.6 8,14.4 2.6,24 H24 Z
    g/s M24,39.4 C15,39.4 8,33.6 2.6,24 H24 Z
    l W24,24 0 12 180 360
    m W24,24 0 12 0 180
    x M24,14.6 Q29.4,24 24,33.4 Q18.6,24 24,14.6 Z
    + M16.2,23.4 C16.4,20.6 17.6,18.4 19.6,17.2`);
  const SKULL = `
    l/d M24,3 C12,3 4.5,10.5 4.5,21.5 C4.5,28 7.5,32 12,34 L13.5,39 H24 Z
    l M13,37 H20.5 V45.5 H17 Q13.5,45.5 13,42 Z
    w M20.5,37 H27.5 V45.5 H20.5 Z
    m M27.5,37 H35 L35,42 Q34.5,45.5 31,45.5 H27.5 Z
    x/x M8.4,17 L21.8,21.6 C22.2,27 19.8,31 15.4,31 C10.8,31 8,25.6 8.4,17 Z
    x M24,27.5 L27.5,34 H20.5 Z
    w/m M24,3 C13,3 5,9.6 4.6,17 L24,22.6 Z`;
  I('skull', '#d8dce8', SKULL + `
    + M9.6,14.6 C11.6,10.4 14.8,7.8 19,6.8`);
  /* 闔上眼的骷髏：骨兵躺好了，不會再站起來；旁邊點一根蠟燭就是替他們守夜 */
  const ASLEEP = `
    l/d M24,3 C12,3 4.5,10.5 4.5,21.5 C4.5,28 7.5,32 12,34 L13.5,39 H24 Z
    l M13,37 H20.5 V45.5 H17 Q13.5,45.5 13,42 Z
    w M20.5,37 H27.5 V45.5 H20.5 Z
    m M27.5,37 H35 L35,42 Q34.5,45.5 31,45.5 H27.5 Z
    x M24,27.5 L27.5,34 H20.5 Z
    w/m M24,3 C13,3 5,9.6 4.6,17 L24,20.6 Z
    -3.4 M8.6,24 Q14,30.4 20.4,26
    -3.4 M39.4,24 Q34,30.4 27.6,26`;
  I('skull_sleep', '#d8dce8', ASLEEP);
  I('vigil', '#d8dce8', ASLEEP + `
    n M49,22 H61 V41 H49 Z
    a M46,39 H64 V45.5 H46 Z
    y M55,0 C57,6 63.4,8 63.4,14.4 C63.4,19 60,21.6 55,21.6 C50,21.6 46.6,19 46.6,14.4 C46.6,8.4 53.4,6 55,0 Z
    w M55,8 C56,11 59,12 59,15.6 C59,18.4 57.4,20 55,20 C52.6,20 51,18.4 51,15.6 C51,12 54,11 55,8 Z`);
  I('curse', '#b05ad8', `
    l M23,2 C17,8 18.6,13.6 14.6,17 C14,14 12,11.6 8.6,10.4 C9,17 4.6,21 4.6,28.6 C4.6,34 7.4,38.6 11.4,41.4 L24,31 Z
    m M11.4,41.4 C15,44.4 19.4,46 24,46 C28.6,46 33,44.4 36.6,41.4 L24,31 Z
    d M23,2 C30,7.4 29,13.4 33.4,17 C34,14 36,11.6 39.4,10.4 C39,17 43.4,21 43.4,28.6 C43.4,34 40.6,38.6 36.6,41.4 L24,31 Z
    y M10.4,29.6 Q17.4,20.6 24,20.6 V38.6 Q17.4,38.6 10.4,29.6 Z
    a M37.6,29.6 Q30.6,20.6 24,20.6 V38.6 Q30.6,38.6 37.6,29.6 Z
    x M24,20.6 Q28.4,29.6 24,38.6 Q19.6,29.6 24,20.6 Z
    + M8.4,27 C8.6,24 10,21.8 11.4,19.4`);
  I('leaf', '#7ae08a', 45, `
    S4.4:b M24,34 V51
    w M24,-4.5 C17.6,.6 13.6,6.4 12,13 L24,20 Z
    l M12,13 C10.4,19.6 11,25 13.4,30 L24,33 V20 Z
    m M13.4,30 C15.6,35 19.6,38.6 24,41 V33 Z
    m M24,-4.5 C30.4,.6 34.4,6.4 36,13 L24,20 Z
    d M36,13 C37.6,19.6 37,25 34.6,30 L24,33 V20 Z
    k M34.6,30 C32.4,35 28.4,38.6 24,41 V33 Z
    + M20.6,3 C18.2,5.8 16.6,8.6 15.6,11.6`);
  I('thorn', '#8ac85a', `
    y M11,38 L3,21 L21,30 Z
    y M23,27 L17,4.5 L33,19 Z
    a M16,34 L32,45.5 L25,24 Z
    a M28,24 L45.5,31 L37,12 Z
    S8.6:m M5,43.5 C15,42 16,33 24,25.5
    S8.6:l M24,25.5 C32,18 37,16 43.5,5
    - M21,22.3 Q18.7,30.4 27,28.7
    + M7.6,41.4 C12.4,39.6 14.6,36 17,32`);
  I('feather', '#c8e8ff', 45, `
    S4.4:n M24,30 V52
    w M24,-5 C17.4,-1 13.6,4.6 13,12.5 L24,18 Z
    l M14.6,13.4 C12.6,18 12.4,22.4 13.4,27 L24,31 V18 Z
    m M15.6,28 C15,32 16,36 18.4,39.4 L24,42.5 V31 Z
    l M24,-5 C29.6,.6 32.4,6.6 32.6,13.6 L24,18 Z
    m M31,14.6 C33.6,19 34.4,23.6 33.4,28.6 L24,31 V18 Z
    d M31.4,29.2 C32.4,33.4 30.8,37.6 27.6,41 L24,42.5 V31 Z
    + M20.6,1.6 C18.2,4.2 16.8,7 16.2,10.2`);
  I('wing', '#8affe0', `
    d M11,34 C20,34 26,36.5 30,41.5 C23,45.5 14,45.5 7,41 Z
    m M12,26.5 C23,26 32,28 38,33.5 C31,38.5 20,38.4 10,35 Z
    l M12,18.5 C24,17.5 35,19 43,24.5 C35,30.5 23,30.6 11,28 Z
    w M12,11 C22,4 34,2.6 45.5,5.5 C41.5,16.5 28,22 11,20.5 Z
    m M12,11 C4.4,16 1.6,24 2.6,32 C3.2,36.4 4.6,39 7,41 C10,39 12,36 12.4,31.6 C13,24 11.4,18 14.6,13 Z
    + M20,11 C26,7.8 32,6.6 38,6.8`);
  I('heart', '#ff5a7a', `
    l M24,14 C21.5,7 16.5,3.8 12,3.8 C6.5,3.8 3,8.6 3,15 C3,16.8 3.4,18.6 4.2,20.4 L14.5,20 Z
    m M4.2,20.4 C8,29.4 17.6,36.4 24,45 V32.5 L14.5,20 Z
    m M24,14 C26.5,7 31.5,3.8 36,3.8 C41.5,3.8 45,8.6 45,15 C45,16.8 44.6,18.6 43.8,20.4 L33.5,20 Z
    d M43.8,20.4 C40,29.4 30.4,36.4 24,45 V32.5 L33.5,20 Z
    w M24,14 L14.5,20 L24,32.5 L33.5,20 Z
    + M6.4,14 C6.6,10 9,7.4 12.6,7`);
  I('broken', '#b0a0c8', `
    l M23,4 C17.6,7 11,8.4 3.5,8.4 V21 L16,24 L22,20.5 L17.5,14 Z
    m M3.5,21 C3.5,33 10,40.4 18.4,44.6 L21.6,37 L14.5,30.4 L16,24 Z
    a M29.4,5.6 C34,8 39,9.4 45,9.6 V22 L33.5,26 L27.6,21.4 L23.6,14.4 Z
    d M45,22 C45,33.6 38,41.6 27,46 L28,37.6 L21,30 L27.6,21.4 L33.5,26 Z
    + M7,12 C11,12 14.4,11 17.4,9.6`);
  I('note', '#ffc45a', `
    m M22,8 L28.4,3 V36 H22 Z
    l M28.4,3 C29,11 42,13 41.4,28 C41.2,30.4 40.6,32.4 39.6,34 C39.6,26 35,21.6 28.4,20 Z
    d M28.4,11.6 C34,13.6 40.6,18 41.4,28 C41.2,30.4 40.6,32.4 39.6,34 C39.6,26 35,21.6 28.4,20 Z
    l M6,40.6 A11.4,8 -20 0 1 28.4,34.6 A11.4,8 -20 0 1 6,40.6 Z
    + M10.4,36.6 C11.8,34.4 14,33 16.6,32.4`);
  I('lute', '#e8a050', 45, `
    k M21,4 H27 V28 H21 Z
    a M19.5,-4 H28.5 L27.5,7 H20.5 Z
    l M21,19 C14,22 9.8,28.6 9.8,36 C9.8,41.6 12.6,46 17,48.6 L19,34 Z
    m M21,19 H27 L30.5,34 L31,48.6 C26.8,51 21.2,51 17,48.6 L18,34 Z
    d M27,19 C34,22 38.2,28.6 38.2,36 C38.2,41.6 35.4,46 31,48.6 L29,34 Z
    k O24,33 4.8
    a M17.5,42 H30.5 V46 H17.5 Z
    + M13.4,34 C13.8,30.6 15.4,27.4 17.6,25.2`);
  I('mask', '#8fa2e8', `
    l/m M24,4 C15,4 8,6.4 4.6,10 C3.6,24 9.6,37.6 24,45 Z
    w M24,4 C15,4 8,6.4 4.6,10 C4.4,12.6 4.4,15 4.8,17.4 L24,15 Z
    d M43.2,17.4 C41.6,29 35.6,39 24,45 V31 Z
    y M24,8 L28,15 L24,22 L20,15 Z
    x/x M9.4,20.6 C13,16.6 19,17.6 21.4,22 C18,25.4 12.4,25 9.4,20.6 Z
    x M14.6,31.4 C20,34.4 28,34.4 33.4,31.4 C30.6,38.6 17.4,38.6 14.6,31.4 Z
    + M8.6,11.8 C11.4,9.8 14.6,8.6 18.4,8`);
  I('scroll', '#f0d49a', `
    l M10,9 H38 V24 H10 Z
    m M10,24 H38 V40 H10 Z
    w M7,3.5 H41 V12.5 H7 Z
    a O7.5,8 4.5
    a O40.5,8 4.5
    d M7,35.5 H41 V44.5 H7 Z
    b O7.5,40 4.5
    b O40.5,40 4.5
    -1.8 M15,18.5 H33 M15,24 H30 M15,29.5 H24
    a O32,30 3.6
    + M14.6,6.6 H28`);
  I('book', '#5a9ae8', `
    d M3,12 H45 V43 H28 L24,45.5 L20,43 H3 Z
    n/g M24,11 C18.6,6.4 11.4,5 5.5,6 V37.6 C11.4,36.6 18.6,38 24,42 Z
    m M8.6,10.6 H15.6 V18 H8.6 Z
    -1.8 M18.4,14 L21,15.4 M8.6,23.4 C13,23.2 17.4,24.2 21,26 M8.6,29.4 C13,29.2 17.4,30.2 21,32 M27,15.4 C31,13.4 35,12.4 39.4,12.4 M27,21.6 C31,19.6 35,18.6 39.4,18.6
    a M31,25 L38.6,23.6 V39 L34.8,35.4 L31,40 Z
    + M7.8,8 C12.4,7.6 17.4,8.8 21.6,11.4`);
  I('candle', '#ffb84a', `
    S4.4:b M37,33.4 C45,31 45,41.4 37,40.6
    a M6,36.4 H42 C41.4,42.4 36,45.5 24,45.5 C12,45.5 6.6,42.4 6,36.4 Z
    g M15,26 H33 V39 H15 Z
    !
    n M15,25 Q24,20 33,25 V29 Q31,33.6 29,29 Q27,26 25,30 V34 Q22.6,38.4 20.4,34 V31 Q18,27.4 15,30.4 Z
    !
    m M24.4,1.5 C27,7.4 33,9.6 33,15.6 C33,20.6 29,23.4 24,23.4 C19,23.4 15,20.6 15,15.6 C15,10 22,7.4 24.4,1.5 Z
    w M24.4,9 C25.8,12.4 28.6,13.4 28.6,17 C28.6,20 26.6,21.8 24,21.8 C21.4,21.8 19.4,20 19.4,17 C19.4,13.6 23.2,12.4 24.4,9 Z
    + M10.4,39.6 C12,41.2 14.4,42 17.4,42.4`);
  I('crown', '#ffd04a', `
    l M3.5,12.5 L14,24 L13.4,35 H8 Z
    d M44.5,12.5 L34,24 L34.6,35 H40 Z
    w M24,4 L14,24 L13.4,35 H24 Z
    m M24,4 L34,24 L34.6,35 H24 Z
    m M7.5,34 H24 V44.5 H8.6 Z
    d M24,34 H40.5 L39.4,44.5 H24 Z
    a M24,33 L30,39.2 L24,45.4 L18,39.2 Z
    y O4.4,11 3.4
    y O43.6,11 3.4
    a M24,17 L27,22 L24,27 L21,22 Z
    + M20.6,14.6 L17,22.4`);
  I('target', '#ff6a5a', `
    wmdm^315,45,135,225 W24,24 11 18.8 -40 40
    yaba*4 M21.2,2.4 H26.8 V13 H21.2 Z
    w O24,24 6.2
    + M10.4,18.6 C11.8,14.8 14.6,12 18,10.6`);
  I('swap', '#6ac8ff', `
    l M4,8.6 H26 V17.4 H4 Z
    m M26,2.6 L44.6,13 L26,23.4 Z
    b M44,30.6 H22 V39.4 H44 Z
    a M22,24.6 L3.4,35 L22,45.4 Z
    + M7,11.6 H18`);
  I('dice', '#e8e0ff', `
    w M24,2.8 L43.6,12.6 L24,22.6 L4.4,12.6 Z
    l M4.4,12.6 L24,22.6 V45.4 L4.4,35 Z
    d M43.6,12.6 L24,22.6 V45.4 L43.6,35 Z
    x O24,12.6 4.2 2.5
    x O9.4,21.4 2 2.7
    x O14.2,29.2 2 2.7
    x O19,37 2 2.7
    x O29.6,35.6 2 2.7
    x O38,22.6 2 2.7
    + M10,12.4 L19,7.8`);
  I('paw', '#e8a060', `
    l M24,23 C17,23 9.4,31.4 9.4,38 C9.4,43.4 14.4,45.8 19,43.6 C20.6,42.9 22.2,42.6 24,42.6 Z
    d M24,23 C31,23 38.6,31.4 38.6,38 C38.6,43.4 33.6,45.8 29,43.6 C27.4,42.9 25.8,42.6 24,42.6 Z
    w M3,22 C2.4,17.4 5,14.4 8,15 C11.6,15.8 14,20 13.4,24.2 C12.8,28 9.6,29 7,27.4 C4.8,26 3.4,24.4 3,22 Z
    l M13.4,12 C13,6.6 15.6,3 18.8,3.2 C22.2,3.6 24,8 23.4,13 C22.8,17.4 20.4,19.6 17.8,19 C15.2,18.4 13.7,15.6 13.4,12 Z
    m M34.6,12 C35,6.6 32.4,3 29.2,3.2 C25.8,3.6 24,8 24.6,13 C25.2,17.4 27.6,19.6 30.2,19 C32.8,18.4 34.3,15.6 34.6,12 Z
    d M45,22 C45.6,17.4 43,14.4 40,15 C36.4,15.8 34,20 34.6,24.2 C35.2,28 38.4,29 41,27.4 C43.2,26 44.6,24.4 45,22 Z
    + M14,34.4 C15,31.6 17,29 19.4,27.4`);
  {
    const s = (x, y) => `M${x - 8},${y} H${x + 8} V${y + 8} C${x + 8},${y + 14} ${x + 4},${y + 18} ${x},${y + 20.5} C${x - 4},${y + 18} ${x - 8},${y + 14} ${x - 8},${y + 8} Z`;
    I('scale', '#ff8a4a', `
      d ${s(24, 25)}
      l ${s(16, 14)}
      d ${s(32, 14)}
      w ${s(8.6, 3)}
      l ${s(24, 3)}
      m ${s(39.4, 3)}
      + M3.8,6.6 V11.4`);
  }
  I('balance', '#ffd35a', `
    k M21.6,8 H26.4 V40 H21.6 Z
    n M12,12 L3.4,30 H20.6 Z
    n M36,12 L27.4,30 H44.6 Z
    l M2.6,29 H21.4 C21.4,35.6 17.4,38.6 12,38.6 C6.6,38.6 2.6,35.6 2.6,29 Z
    d M26.6,29 H45.4 C45.4,35.6 41.4,38.6 36,38.6 C30.6,38.6 26.6,35.6 26.6,29 Z
    m M4,9.6 H44 V15 H4 Z
    d M13,45.4 C13.6,41 18,39 24,39 C30,39 34.4,41 35,45.4 Z
    a M24,2.4 L30,10.6 L24,18.8 L18,10.6 Z
    + M6.4,32 C7,34 8.4,35.2 10.4,35.8`);
  I('bell', '#ffc84a', `
    k O24,41 4.6
    a O24,5.6 3.6
    l M21,7.6 C14.6,9.6 12,15 12,22 C12,30 9.6,33.4 5,37 H18 Z
    w M21,7.6 H27 L29.6,37 H18 Z
    d M27,7.6 C33.4,9.6 36,15 36,22 C36,30 38.4,33.4 43,37 H29.6 Z
    m M4,35.6 H44 V41 H4 Z
    + M15.6,24 C15.6,19 16.6,15 19,12.4`);

  /* ============ 物品 ============ */
  I('potion_red', '#f0405a', `
    b M19,2.5 H29 V9 H19 Z
    n M20,13 H28 V17 C32,18.4 35.6,21.4 37.4,25.4 H10.6 C12.4,21.4 16,18.4 20,17 Z
    g M16.5,8.5 H31.5 V14 H16.5 Z
    l M10.6,25.4 H20 L24,45.4 C13,45.4 6.6,35 10.6,25.4 Z
    m M20,25.4 H30 L24,45.4 Z
    d M30,25.4 H37.4 C41.4,35 35,45.4 24,45.4 Z
    w O21,33 3.2
    + M12.4,29.4 C11.8,32.4 12.4,35.4 14,37.8`);
  I('potion_blue', '#4a9cff', `
    n M20,15 H28 L36.4,23 H11.6 Z
    y/a M24,1.5 L17.6,8.4 L24,16 Z
    l M11.6,23 H20.6 L17,45.4 L10.6,39 V24 Z
    m M20.6,23 H29 L31,45.4 H17 Z
    d M29,23 H36.4 L37.4,24 V39 L31,45.4 Z
    w M24.6,28 L28,33 L24.6,38 L21.2,33 Z
    + M13.4,27 V36.4`);
  I('potion_green', '#5ad86a', `
    b M19.4,2.5 H28.6 V9 H19.4 Z
    n M20,12 H28 V17 L33.4,28 H14.6 L20,17 Z
    g M17,8.4 H31 V13.4 H17 Z
    l M14.6,28 H22 L17,45.4 H9.6 Q4.8,45.4 7,41 Z
    m M22,28 H28.6 L33,45.4 H17 Z
    d M28.6,28 H33.4 L41,41 Q43.2,45.4 38.4,45.4 H33 Z
    w O25,37.6 3.2
    w O20.8,31.4 2.4
    + M14.6,32.6 L10.6,39.6`);
  I('bomb', '#7a8cb8', `
    S4.6:b M31,16 C33,10 36,9 39.4,9.6
    m O20.5,29 16.4
    l M20.5,12.6 A16.4,16.4 0 0 0 4.8,33.6 L18,27 L28.4,14.6 Z
    d M4.8,33.6 A16.4,16.4 0 0 0 36.6,25.6 L18,27 Z
    g M25.6,13.4 L30.6,9.4 L38,17.6 L33.6,22.2 Z
    y T40.4,8.4 7.6 3.4 6 10
    + M8.6,25.4 C9.6,21.4 12,18.6 15.4,17`);
  I('rope', '#d8a868', `
    d M28,32 L32.6,27.6 L38.6,33 L32.6,37.4 Z
    l M38.6,33 L43,37 L38,43 L32.6,37.4 Z
    k M43,37 L46,40 L43,41.6 L42.6,46 L38,43 Z
    wldkdlml*8@19.6,19.6 M19.6,11.6 L27,4.4 A17,17 0 0 1 35.6,14 L25.3,14 A8,8 0 0 0 19.6,11.6 Z
    + M7.8,12.8 Q9.2,10 11.6,8.6`);
  I('crowbar', '#90a4d4', 45, `
    m B0,.7 27.8,16 28.4,-1 13.4,-5 7.6,11.2 B.32,1 12.2,12.6 15,5.4 20.2,6.6 20.2,16 Z
    n B.7,1 27.8,16 28.4,-1 13.4,-5 7.6,11.2 B0,.32 12.2,12.6 15,5.4 20.2,6.6 20.2,16 Z
    d M20.2,16 H27.8 V26 H20.2 Z
    a M20.2,24.6 H27.8 V34 H20.2 Z
    d M20.2,32.6 H27.8 V40 H20.2 Z
    n M20.2,39.4 H27.8 L30,47.4 L26,49.6 L24,45.4 L22,49.6 L18,47.4 Z
    + M23.6,13 C23.4,9.4 22.6,7 21,5`);
  I('holywater', '#8fdcff', `
    a M18,2.4 H30 V8.6 H18 Z
    g M20,8.6 H28 V15 H20 Z
    l M24,14 C12,14.6 6,21.6 6,30.4 H24 Z
    m M24,14 C36,14.6 42,21.6 42,30.4 H24 Z
    m M6,30.4 C6,39.6 13,45.4 24,45.4 V30.4 Z
    d M42,30.4 C42,39.6 35,45.4 24,45.4 V30.4 Z
    y M20.8,18 H27.2 V25 H34 V31.2 H27.2 V41 H20.8 V31.2 H14 V25 H20.8 Z
    + M9.6,28 C10.2,24 12.6,20.8 16,19`);
  I('lantern', '#ffb84a', `
    S4.6:a M16.4,11 C15.4,-.4 32.6,-.4 31.6,11
    d/k M24,5.6 C18,8.4 11.4,11.6 8.4,17.6 H24 Z
    w M14.6,17.4 H33.4 V38 H14.6 Z
    l M10,17.4 H15.6 V38 H10 Z
    d M38,17.4 H32.4 V38 H38 Z
    m M24.4,18.6 C25.4,23 30,25 30,30.4 C30,34.4 27.6,36.6 24,36.6 C20.4,36.6 18,34.4 18,30.6 C18,25.6 23.4,24 24.4,18.6 Z
    d M7.6,37 H24 V45.4 H9.6 Z
    k M24,37 H40.4 L38.4,45.4 H24 Z
    + M12.4,20.4 V32`);
  I('oil', '#e8a83a', `
    k M19.6,1.6 H28.4 V9 H19.6 Z
    g M18,7.4 H30 V12.4 H18 Z
    l M20,12.4 H24 V24.4 H9.4 C9.8,20 20,20.6 20,16.4 Z
    d M24,12.4 H28 V16.4 C28,20.6 38.2,20 38.6,24.4 H24 Z
    m M9.4,38.6 H38.6 V43 Q38.6,45.4 36.2,45.4 H11.8 Q9.4,45.4 9.4,43 Z
    w M9.4,24.4 H38.6 V40 H9.4 Z
    d M23,25.6 C27,28 26,30.4 27.6,31.4 C28.2,30.4 28.2,29.6 28,28.8 C30.6,31.4 31,38.6 24,38.6 C17.4,38.6 17.4,32.4 20.4,30.4 C20.6,31.6 21,32.2 21.6,32.4 C22.6,30.4 21.8,27.8 23,25.6 Z`);
  I('bread', '#e0a050', 45, `
    d M24,-2.4 C33,-2.4 38,9 38,24 C38,39 33,50.4 24,50.4 C29.6,38 29.6,10 24,-2.4 Z
    m M24,-2.4 C15,-2.4 10,9 10,24 C10,39 15,50.4 24,50.4 C29.6,38 29.6,10 24,-2.4 Z
    w M11.4,14.4 C16,6.4 24.4,2.6 32,4.4 C29.6,11.4 20.6,16.4 11.4,14.4 Z
    w M10.6,28 C16,19 26,15 34.6,17 C31.6,25 21,30.4 10.6,28 Z
    l M12.6,41.4 C17.4,33 27,29.4 35,31 C32,38.6 22.4,43.6 12.6,41.4 Z
    + M15,25.6 C17.4,23 20.4,21 24,20`);
  I('tent', '#6ac0a0', `
    k/k M20,2 H24.6 L28,9 L23.6,12 Z
    y M24,14 L32.4,43 H15.6 Z
    l M24,7 L12.4,27 L20,28.6 L24,15.6 Z
    m M12.4,27 L2.8,43 H15.6 L20,28.6 Z
    m M24,7 L35.6,27 L28,28.6 L24,15.6 Z
    d M35.6,27 L45.2,43 H32.4 L28,28.6 Z
    a M24,15.6 L15.6,43 H21.6 Z
    + M20.6,17.6 L15.8,25.8`);
  I('herb', '#7ad070', `
    S4.8:k M24,14 V45
    m M24,24 C17,24.4 11,20 10.4,11.6 C18,11.4 23.6,16 24,24 Z
    d M24,24 C31,24.4 37,20 37.6,11.6 C30,11.4 24.4,16 24,24 Z
    l M24,39 C13,40.6 4,34.4 2.6,22.6 C14,20.6 23,27.4 24,39 Z
    m M24,39 C35,40.6 44,34.4 45.4,22.6 C34,20.6 25,27.4 24,39 Z
    y T24,9.4 8.4 4.6 5
    a O24,9.4 2.6
    + M7.4,26.4 C10.6,26.8 13.4,28 16,30`);
  I('gem', '#4ad0e8', `
    l M11.5,6 L3,18.5 H15.5 Z
    w M11.5,6 H24 L15.5,18.5 Z
    l M24,6 L32.5,18.5 H15.5 Z
    m M24,6 H36.5 L32.5,18.5 Z
    d M36.5,6 L45,18.5 H32.5 Z
    m M3,18.5 H15.5 L24,45 Z
    l M15.5,18.5 H32.5 L24,45 Z
    d M32.5,18.5 H45 L24,45 Z
    + M9.4,15.4 L12,11.4`);
  I('ring', '#ffcf5a', `
    l W24,31 8.4 14.6 232 345
    d W24,31 8.4 14.6 15 128
    m W24,31 8.4 14.6 128 232
    y M16.4,2.6 L10.6,9.6 L24,22 L19.4,9.6 Z
    a M16.4,2.6 H31.6 L28.6,9.6 L24,22 L19.4,9.6 Z
    b M31.6,2.6 L37.4,9.6 L24,22 L28.6,9.6 Z
    + M12.4,29.6 C12.8,26.6 14.2,24 16.4,22.2
    + M18.8,5.6 H25`);
  I('amulet', '#ff5a7a', `
    S5:l M6.4,4 C8,14 15,19 24,20
    S5:m M41.6,4 C40,14 33,19 24,20
    a O24,31.6 14
    y M24,17.6 A14,14 0 0 0 10,31.6 H24 Z
    y M24,15.4 L28.6,20 L24,24.6 L19.4,20 Z
    l W24,32 0 9 210 330
    m W24,32 0 9 330 450
    d W24,32 0 9 90 210
    + M18,31 Q18.2,28.8 19.8,27.6`);
  I('cloak', '#a85ae0', `
    x M24,24 L31,44 H17 Z
    l M12,17 C7.5,22 4.5,31 3.6,42.5 Q8.5,46.5 14,43.5 L18,23.6 C15,21.8 12.8,19.8 12,17 Z
    m M18,23.6 L14,43.5 Q18.4,46.5 22,44 L24,27 C21.6,26 19.6,25 18,23.6 Z
    d M30,23.6 L34,43.5 Q29.6,46.5 26,44 L24,27 C26.4,26 28.4,25 30,23.6 Z
    k M36,17 C40.5,22 43.5,31 44.4,42.5 Q39.5,46.5 34,43.5 L30,23.6 C33,21.8 35.2,19.8 36,17 Z
    l/d M24,2 C16,2.6 11.6,8.6 12,17 C13,21.6 18,25 24,27 Z
    x M24,8 C19.4,9.4 17.4,12.6 17.6,16.6 C18.6,20 21,22 24,23.4 C27,22 29.4,20 30.4,16.6 C30.6,12.6 28.6,9.4 24,8 Z
    a O24,26 4.4
    + M14.8,13 C15.4,10 17,7.8 19.4,6.4`);
  I('helm', '#a8c0e0', `
    a M22.6,11 C17.6,10 17,3.4 22.4,2.4 C33,.4 43.6,5.4 45.4,17.6 C41,13 35.6,11.6 30,13 Z
    l M24,8 C13.6,8 6.6,15 6.6,26 V37.6 L17.4,45.4 L24,41.6 Z
    d M24,8 C34.4,8 41.4,15 41.4,26 V37.6 L30.6,45.4 L24,41.6 Z
    w M24,8 C13.6,8 6.6,15 6.6,23 H24 Z
    m M24,8 C34.4,8 41.4,15 41.4,23 H24 Z
    y M20.8,7 H27.2 V22 H20.8 Z
    x M11,23 H37 V28.6 H27.4 V39 L24,41.6 L20.6,39 V28.6 H11 Z
    + M10.4,19 C11.4,15.6 13.6,13.2 16.6,11.8`);
  I('gauntlet', '#9cb4d8', `
    a M12.4,33 H36.4 L40,45.4 H9 Z
    y M12.4,33 H24 L21.6,45.4 H9 Z
    w M14.6,20 L9.6,13.4 C6.4,9.8 2,13 4,17 L10.6,29 L14.6,33 Z
    l M13.4,20 H25 V34.6 H15 L13.4,31 Z
    d M25,20 H37 V31 L35,34.6 H25 Z
    l M13.4,20.6 V9 Q13.4,5.4 16.4,5.4 Q19.4,5.4 19.4,9 V20.6 Z
    w M19.4,20.6 V6 Q19.4,2.6 22.3,2.6 Q25.2,2.6 25.2,6 V20.6 Z
    m M25.2,20.6 V7 Q25.2,3.6 28.1,3.6 Q31,3.6 31,7 V20.6 Z
    d M31,20.6 V11 Q31,7.6 34,7.6 Q37,7.6 37,11 V20.6 Z
    -1.8 M13.4,14 H37
    + M17,23.4 V29.6`);
  I('belt', '#ffc85a', `
    d M2.6,14.6 H22 V33.4 H2.6 Z
    k M22,14.6 H38.6 L45.4,24 L38.6,33.4 H22 Z
    x O39.6,24 2
    l M9,41 V11 Q9,7 13,7 H35 L28.6,13.4 H15.4 V34.6 Z
    m M35,7 V37 Q35,41 31,41 H9 L15.4,34.6 H28.6 V13.4 Z
    w M11.6,21 H34 V27 H11.6 Z
    + M14,10 H27`);
  I('wand', '#ff9ae0', 45, `
    d M21.2,16 H26.8 V52 H21.2 Z
    a M20.2,23 H27.8 V28 H20.2 Z
    a M20.2,45 H27.8 V50 H20.2 Z
    l T24,6 13 5.8 5 -45
    y^90@24,24 T27,39 6 2.4 4 0
    y T7,18 6 2.4 4 0
    + M23,31.6 V41`);
  I('tome', '#c0405a', `
    n M11,36 H40 V43 H11 Q8,42 8,39.4 Q8,37 11,36 Z
    k M11,41.6 H42 V46 H10.4 C6.6,45.4 5.4,43 5.4,40 H8.4 Q8.6,41.4 11,41.6 Z
    d M14,2.4 H11 C7.4,2.4 5.4,4.4 5.4,8 V40.4 C6,37.6 8,36.6 11,36.6 H14 Z
    m M14,2.4 H42 V36.6 H14 Z
    l M14,2.4 H42 L14,30 Z
    a M34,2.4 H42 V10.4 Z
    b M42,28.6 V36.6 H34 Z
    y M28,9.4 L20,19.4 L28,29.4 Z
    a M28,9.4 L36,19.4 L28,29.4 Z
    + M17,6 V15.6`);
  I('mirror', '#a8e0f8', 45, `
    b M21,28 H27 V46 H21 Z
    a O24,11.6 13 15.4
    y M24,-3.8 A13,15.4 0 0 0 11,11.6 H24 Z
    m O24,11.6 8.6 11
    w M24,.6 A8.6,11 0 0 0 15.6,14 L31,3.4 Q28,.6 24,.6 Z
    d M32.4,9.6 A8.6,11 0 0 1 19,20.6 Z
    a M18.4,25.4 H29.6 L27.4,31.6 H20.6 Z
    y O24,47.6 4.6
    + M18,10.4 C18.4,7.6 19.6,5.4 21.6,4`);
  I('hourglass', '#ffc85a', `
    n M12,8 H36 C36,18 29,20.6 26.4,24 H21.6 C19,20.6 12,18 12,8 Z
    m M13.4,14 H34.6 C33,19 28.4,21.4 26.4,24 H21.6 C19.6,21.4 15,19 13.4,14 Z
    g M12,40 H36 C36,30 29,27.4 26.4,24 H21.6 C19,27.4 12,30 12,40 Z
    l M12.6,40 C14,34.4 19,33 24,29 V40 Z
    d M35.4,40 C34,34.4 29,33 24,29 V40 Z
    a M7.6,2.6 H40.4 V9 H7.6 Z
    a M7.6,39 H40.4 V45.4 H7.6 Z
    + M11,5.6 H24`);
  I('compass', '#ff6a5a', `
    a M19.6,1.6 H28.4 V8 H19.6 Z
    y W24,25.4 14.4 20.4 225 405
    a W24,25.4 14.4 20.4 45 225
    n O24,25.4 14.4
    g W24,25.4 0 14.4 45 225
    m M34.4,15 L28,29.4 L20,21.4 Z
    k M13.6,35.8 L28,29.4 L20,21.4 Z
    x O24,25.4 1.8
    + M12.6,24.6 C12.8,20.4 14.6,17 17.6,15`);
  I('map', '#e8cc8c', `
    l M3.4,9.4 L17,3.6 V38.4 L3.4,44.4 Z
    m M17,3.6 L31,9.4 V44.4 L17,38.4 Z
    w M31,9.4 L44.6,3.6 V38.4 L31,44.4 Z
    d M3.4,30 C9,27.4 12,30.4 17,27.6 V38.4 L3.4,44.4 Z
    S4.6:a M34.6,15.4 L41,22.4 M41,14 L34.6,24
    -2 M9.4,14 L11.4,18 M14,21.6 L18.4,23.6 M22.4,24.6 L26.6,23.4 M30.4,29.4 L34,30.6
    + M6.4,14.4 V24`);
  I('chalice', '#ffcf5a', `
    d M21.4,25 H26.6 V38 H21.4 Z
    l M8.4,6 H18 C18,16 20,23 24,27 C15,27 8.4,19 8.4,6 Z
    w M18,6 H30 C30,16 28,23 24,27 C20,23 18,16 18,6 Z
    d M30,6 H39.6 C39.6,19 33,27 24,27 C28,23 30,16 30,6 Z
    a O24,6.4 15.8 3.8
    m O24,31.6 4.8
    l/d M24,36.4 C16,37 11,40 10.6,45.4 H24 Z
    a M24,12.6 L27.4,17 L24,21.4 L20.6,17 Z
    + M11.8,12.6 C12.4,16 13.8,18.8 16,21`);
  I('bone', '#ece4cc', 45, `
    w M20,15 V12.4 C15,13.4 11.4,9.6 12.8,5.6 C14.2,1.8 19.6,.8 22,4 C22.8,5 25.2,5 26,4 C28.4,.8 33.8,1.8 35.2,5.6 C36.6,9.6 33,13.4 28,12.4 V15 Z
    l M20,15 H28 V22 L20,27 Z
    m M28,22 L20,27 V33 H28 Z
    d M20,33 V35.6 C15,34.6 11.4,38.4 12.8,42.4 C14.2,46.2 19.6,47.2 22,44 C22.8,43 25.2,43 26,44 C28.4,47.2 33.8,46.2 35.2,42.4 C36.6,38.4 33,34.6 28,35.6 V33 Z
    + M15.6,7.6 C16,5.6 17.4,4.6 19.2,4.8`);
  I('egg', '#7ad0b0', `
    l M24,2.6 C16.4,2.6 10.4,12 8.6,21.4 L15.6,26.6 L24,20 Z
    m M24,2.6 C31.6,2.6 37.6,12 39.4,21.4 L32.4,26.6 L24,20 Z
    m M8.2,31 C9.4,40 15.6,45.4 24,45.4 V31 L15.6,37.4 Z
    d M39.8,31 C38.6,40 32.4,45.4 24,45.4 V31 L32.4,37.4 Z
    y M8.6,21.4 C8,24.6 7.8,28 8.2,31 L15.6,37.4 L24,31 V20 L15.6,26.6 Z
    a M39.4,21.4 C40,24.6 40.2,28 39.8,31 L32.4,37.4 L24,31 V20 L32.4,26.6 Z
    + M14,15.6 C15.4,12 17.4,9 20,7`);
  I('seed', '#7ad070', `
    S5:d M24,24 V13
    a M24,20 C32.6,20 39,26.6 39,33.6 C39,41 32.4,45.4 24,45.4 C15.6,45.4 9,41 9,33.6 C9,26.6 15.4,20 24,20 Z
    y M24,20 C15.4,20 9,26.6 9,33.6 C9,36 9.8,38.2 11,40 L24,30 Z
    b M11,40 C13.6,43.4 18.4,45.4 24,45.4 C32.4,45.4 39,41 39,33.6 L24,30 Z
    l M24,15.4 C16.6,17 8.4,13.6 6,4 C15,1.6 23.4,6 24,15.4 Z
    m M24,15.4 C31.4,17 39.6,13.6 42,4 C33,1.6 24.6,6 24,15.4 Z
    + M10.6,6.6 C13.8,6.8 16.6,8 18.8,10`);
  I('mushroom', '#ff5a5a', `
    n M17,26 H24 V45.4 H14.6 C14.6,39 17.4,33 17,26 Z
    g M31,26 H24 V45.4 H33.4 C33.4,39 30.6,33 31,26 Z
    k M6,24 H42 C37,31.6 31,32.6 24,32.6 C17,32.6 11,31.6 6,24 Z
    l M24,3 C12,3 3,12 3,21.4 C3,25.4 5.6,27 9,27 H15 L18,14 Z
    m M24,3 L18,14 L15,27 H33 L31,14 Z
    d M24,3 C36,3 45,12 45,21.4 C45,25.4 42.4,27 39,27 H33 L31,14 Z
    n O24,17.6 4.8
    n O11,19.6 3.4
    n O37.4,18 3.4
    + M10.6,12.4 C12.6,9.6 15.2,7.6 18.4,6.6`);
  I('spore', '#ff4a66', `
    l M20,24 C17.6,18.4 13.6,16.4 10,16.4 C5,16.4 2,20.4 2,25 C2,33 10,39.6 20,47 Z
    d M20,24 C22.4,18.4 26.4,16.4 30,16.4 C35,16.4 38,20.4 38,25 C38,33 30,39.6 20,47 Z
    n^24@30,30 M27,12 H33 L35,31 C32,33.4 28,33.4 25,31 Z
    y^24@30,30 M30,-3 C20.6,-3 14,3.4 14,9 C14,12 16,13.4 19,13.4 H30 Z
    a^24@30,30 M30,-3 C39.4,-3 46,3.4 46,9 C46,12 44,13.4 41,13.4 H30 Z
    n^24@30,30 O28,5.4 3.6
    + M5.4,24 C5.6,21.4 7.4,19.8 9.8,19.6`);
  I('harvest', '#ff6048', `
    a M20,30 L11,36 L9,45 L17,39.4 L24,33 Z
    a M28,30 L37,36 L39,45 L31,39.4 L24,33 Z
    y M20.4,31 L24,47.4 L27.6,31 Z
    n M18.6,20 H29.4 L30.6,33 C27,35.6 21,35.6 17.4,33 Z
    k M7,17.6 H41 C37,23.6 31,25 24,25 C17,25 11,23.6 7,17.6 Z
    l M24,1 C12,1 3.6,8.6 3.6,15.4 C3.6,18.8 6,20 9,20 H16 L18,9 Z
    m M24,1 L18,9 L16,20 H32 L30,9 Z
    d M24,1 C36,1 44.4,8.6 44.4,15.4 C44.4,18.8 42,20 39,20 H32 L30,9 Z
    n O24,12.6 3.8`);
  I('sporebed', '#ff7a8a', `
    b M4,34 H9.6 V46 H4 Z
    b M38.4,34 H44 V46 H38.4 Z
    g M3,31 H45 V40 H3 Z
    n M10.6,30 L11.4,13 H17 L17.8,30 Z
    n M4,31.6 C3.4,26 6,25 11,25 C17,25 19.6,26 19,31.6 Z
    y M14.2,1.6 C6.6,1.6 1.6,7 1.6,12.2 C1.6,14.8 3.4,15.8 5.6,15.8 H14.2 Z
    a M14.2,1.6 C21.8,1.6 26.8,7 26.8,12.2 C26.8,14.8 25,15.8 22.8,15.8 H14.2 Z
    n O14.4,8.8 3
    n M32.6,28 L33,19 H36.6 L37,28 Z
    y M34.8,11.4 C30,11.4 27,14.6 27,18 C27,19.8 28.2,20.4 29.8,20.4 H39.8 C41.4,20.4 42.6,19.8 42.6,18 C42.6,14.6 39.6,11.4 34.8,11.4 Z
    l M17.4,33 C19,27 26,25.6 32,25.6 C39,25.6 45,27.6 45,33 Z
    m M17.4,33 H45 V40 H17.4 Z`);
  I('gear', '#e0a04a', `
    a K36,35.6 10.4 7 6 20
    x O36,35.6 3.4
    m K19,19 17 12.4 8 0
    l O19,19 9.6
    x O19,19 4.6
    + M12.2,17.6 Q13,14 16.4,12.6`);
  I('anvil', '#9aa8c4', `
    d M18,20 H36 C32,24.6 32,30 37,35 H12 C17,30 18.4,26 18,20 Z
    w M17,8.6 V20.6 C10,20.6 4,16.6 2.6,9.6 Z
    l M17,8.6 H31 V20.6 H17 Z
    m M31,8.6 H45.4 V16.4 C41,16.6 38,18.6 36,20.6 H31 Z
    m M8,34.6 H24 V44.6 H6 Z
    k M24,34.6 H40.4 L42.4,44.6 H24 Z
    a M20,8.6 H27 V20.6 H20 Z
    + M8,12 H14`);
  I('chain', '#b0bcd4', 45, `
    S6.8:l M24,16.4 A6.6,6.6 0 0 1 17.4,9.8 V4 A6.6,6.6 0 0 1 24,-2.6
    S6.8:m M24,-2.6 A6.6,6.6 0 0 1 30.6,4 V9.8 A6.6,6.6 0 0 1 24,16.4
    S6.8:m M24,50.6 A6.6,6.6 0 0 1 17.4,44 V38.2 A6.6,6.6 0 0 1 24,31.6
    S6.8:d M24,31.6 A6.6,6.6 0 0 1 30.6,38.2 V44 A6.6,6.6 0 0 1 24,50.6
    - M22.1,-5.6 L23.3,.7 M23.3,47.3 L22.1,53.6
    a M20,13 Q20,9.4 24,9.4 Q28,9.4 28,13 V35 Q28,38.6 24,38.6 Q20,38.6 20,35 Z
    y M20,13 Q20,9.4 24,9.4 V38.6 Q20,38.6 20,35 Z
    + M17.2,9.6 V4.4`);
  I('needle', '#c8d8f0', 45, `
    S5.6:a M24,41 C15,42.6 7.6,36.6 9.6,28 C12,19 33,30.6 38,20.6 C39.6,16 36.4,11.8 32,13
    !
    w M24,-5 L19,24 V43 Q19,50 24,50 Q29,50 29,43 V24 Z
    ,4 M24,-.4 L27.8,24 V43 Q27.8,48.8 24,48.8 Z
    x O24,41.6 1.7 4.4
    + M22.4,12 L21.4,25`);
  I('quill', '#8ab4ff', `
    w M45,2.4 C30,1.4 18,9 14.4,23 L27,20 Z
    m M45,2.4 C43.6,13 36,22.4 23.6,26 L27,20 Z
    l M14.4,23 C13.6,26.4 13,30 12.4,33 L27,20 Z
    d M23.6,26 C20,27 17,29 14.4,33 H12.4 L27,20 Z
    y M9,30 H20.4 V35.4 H9 Z
    k M5.4,35 H15 V45.4 H3 Z
    k M15,35 H24 L26.4,45.4 H15 Z
    d M5.4,35 H15 V45.4 H3 Z
    + M22.4,12.2 C24.6,9.4 27.4,7.6 31,6.8`);
  I('cards', '#ff5a6a', `
    m^-17@24,50 M14,7 H34 V39 H14 Z
    k^17@24,50 M14,7 H34 V39 H14 Z
    n M12.6,9 Q12.6,6.4 15.2,6.4 H32.8 Q35.4,6.4 35.4,9 V42.6 Q35.4,45.2 32.8,45.2 H15.2 Q12.6,45.2 12.6,42.6 Z
    l M24,12.6 L15.8,25.8 L24,39 Z
    d M24,12.6 L32.2,25.8 L24,39 Z
    + M6,15.6 L8.6,24`);
  I('crystal', '#b48aff', `
    l M10.6,14 L3.4,23 L8,41.4 L13,27 Z
    m M10.6,14 L18,25 V44.6 L8,41.4 L13,27 Z
    m M37.4,14 L30,25 V44.6 L40,41.4 L35,27 Z
    k M37.4,14 L44.6,23 L40,41.4 L35,27 Z
    w M24,2.4 L15.6,12.4 L24,17 Z
    l M24,2.4 L32.4,12.4 L24,17 Z
    l M15.6,12.4 L24,17 V45.6 L15.6,39.6 Z
    d M32.4,12.4 L24,17 V45.6 L32.4,39.6 Z
    + M18.4,17.4 V31`);
  I('tear', '#7ac8ff', `
    l M24,3 L11.6,24.4 L18.4,27 Z
    w M24,3 L18.4,27 H29.6 Z
    m M24,3 L36.4,24.4 L29.6,27 Z
    m M11.6,24.4 C6.6,34.6 13,45.4 24,45.4 V38 L18.4,27 Z
    l M18.4,27 H29.6 L24,38 Z
    d M36.4,24.4 C41.4,34.6 35,45.4 24,45.4 V38 L29.6,27 Z
    y M24,2 L29.4,7.4 L24,12.8 L18.6,7.4 Z
    + M13,30 C12.4,33 13,36 14.8,38.6`);
  I('tooth', '#f0ead8', `
    w M8,11 C8,4 14.4,2.6 18.6,4.8 C22,6.4 26,6.4 24,6 V20 H10.4 C8.6,17 8,14 8,11 Z
    l M40,11 C40,4 33.6,2.6 29.4,4.8 C26,6.4 24,6 24,6 V20 H37.6 C39.4,17 40,14 40,11 Z
    l M10.4,20 H24 V31.6 C20.6,31.6 21.4,45.4 17,45.4 C12.4,45.4 14.4,34 10.4,20 Z
    d M37.6,20 H24 V31.6 C27.4,31.6 26.6,45.4 31,45.4 C35.6,45.4 33.6,34 37.6,20 Z
    + M11.8,13.6 C11.6,10.4 13,8.4 15.4,8`);
  I('clover', '#4ad07a', `
    S5:k M24,24 C24,33 26,39 32,44.6
    lmdm^-45,45,135,225@24,20.4 M24,20.4 C19,14.6 13.4,9.4 16.4,3.6 C18.6,.2 23,1.2 24,4.6 C25,1.2 29.4,.2 31.6,3.6 C34.6,9.4 29,14.6 24,20.4 Z
    -1.6 M24,20.4 L13.4,9.8 M24,20.4 L34.6,9.8 M24,20.4 L34.6,31 M24,20.4 L13.4,31
    + M9.6,15.4 C9,13.4 9.4,11.8 10.6,10.8`);
  I('fang', '#f0e8d4', `
    w M12,13 H24 C24,26 21,37 11.6,45.4 C15.4,34 13.4,23 12,13 Z
    m M24,13 H36.6 C37.6,27 28.6,40 11.6,45.4 C21,37 24,26 24,13 Z
    a M10.4,8.4 H38 V15 H10.4 Z
    y M10.4,8.4 H24 V15 H10.4 Z
    S4.4:b M14,8 C13.6,.6 34.6,.6 34.2,8
    + M16,18.6 C17,25 17.4,29 17,33.4`);
  I('censer', '#ffb04a', `
    S5:n M19.6,16 C14.6,11.6 23.4,8.6 19,2.4
    S5:g M28.4,16 C23.4,11.6 32.2,8.6 27.8,2.4
    l M4.6,8.6 H11.4 V18 H4.6 Z
    d M43.4,8.6 H36.6 V18 H43.4 Z
    k M12.6,33 L8.4,45.5 H15.6 L20,37 Z
    k M35.4,33 L39.6,45.5 H32.4 L28,37 Z
    l M6.4,21 H17 L18.4,38.4 C11,36.6 6.4,30.6 6.4,21 Z
    m M17,21 H31 L29.6,38.4 C26,39.4 22,39.4 18.4,38.4 Z
    d M31,21 H41.6 C41.6,30.6 37,36.6 29.6,38.4 Z
    w/m M24,16.4 H3 V23 H24 Z
    y/a M24,25 L19.6,30 L24,35 Z
    + M9.8,26 C10.4,29.4 11.8,32 14,33.8`);
  I('key', '#ffcf5a', 45, `
    l M26.6,5.6 H36.6 V11.4 H33 V14.4 H36.6 V20.6 H26.6 Z
    w M21.2,1 H26.8 V16 L21.2,20 Z
    m M26.8,16 V30 H21.2 V20 Z
    l W24,39.6 4.6 10.6 200 330
    m W24,39.6 4.6 10.6 330 440
    d W24,39.6 4.6 10.6 80 200
    a M19,26.4 H29 V31.6 H19 Z
    + M16.4,38.6 Q16.8,35.8 18.8,34`);
  I('coin', '#ffc83a', `
    l W24,24 14.4 21 240 345
    m W24,24 14.4 21 345 450
    d W24,24 14.4 21 90 240
    d W24,24 0 14.4 45 225
    m W24,24 0 14.4 225 405
    w M24,11.6 L20.4,20.4 L11.6,24 L24,24 Z
    l M24,11.6 L27.6,20.4 L36.4,24 L24,24 Z
    l M24,36.4 L20.4,27.6 L11.6,24 L24,24 Z
    m M24,36.4 L27.6,27.6 L36.4,24 L24,24 Z
    + M6.6,19.4 C8,14.4 10.8,10.8 15,8.4`);
  I('bag', '#c8904a', `
    l M17,14 L11,4.6 L19,7 L24,3 V14 Z
    d M31,14 L37,4.6 L29,7 L24,3 V14 Z
    l M17.6,15 C9,20.4 3.6,29.4 4.4,37 C5,42.6 10,45.4 17,45.4 L18,30 Z
    m M17.6,15 H30.4 L31,30 L31,45.4 H17 L17,30 Z
    d M30.4,15 C39,20.4 44.4,29.4 43.6,37 C43,42.6 38,45.4 31,45.4 L30,30 Z
    a M15,12.6 H33 V18.4 H15 Z
    y M24,22.4 L32,31.4 L24,40.4 L16,31.4 Z
    + M8.6,33.6 C9.2,30 11,26.6 13.6,23.8`);
  I('ticket', '#ff8a5a', -18, `
    l M2.6,12 H18 V36 H2.6 V29 A5,5 0 0 0 2.6,19 Z
    m M18,12 H33 V36 H18 Z
    d M33,12 H45.4 V19 A5,5 0 0 0 45.4,29 V36 H33 Z
    y T20,24 9.4 4.2 5 18
    -1.6 M37.4,17 V31
    + M6,15.4 H14.6`);

  /* ============ 地圖與系統 ============ */
  const BOX = (y0, y1) => `
    l M2.5,${y0} H11 V${y1} H2.5 Z
    d M11,${y0} H24 V${y1} H11 Z
    k M24,${y0} H37 V${y1} H24 Z
    m M37,${y0} H45.5 V${y1} H37 Z`;
  I('chest', '#f0a83a', BOX(23, 43.5) + `
    l M2.5,20 V15 C2.5,9 6,5.5 11,5 V20 Z
    m M45.5,20 V15 C45.5,9 42,5.5 37,5 V20 Z
    d M11,5 H24 V20 H11 Z
    k M37,5 H24 V20 H37 Z
    w/l M24,18.5 H2.5 V25 H24 Z
    y/a M24,15 H17.5 V30 L24,34 Z
    x M24,19 A2.8,2.8 0 0 1 25.4,24.2 L26.2,28 H21.8 L22.6,24.2 A2.8,2.8 0 0 1 24,19 Z
    + M5.6,15.6 C5.6,12.4 6.6,10.2 8.6,9`);
  I('chest_open', '#f0a83a', `
    m M7,2.5 H41 L45.5,14 H2.5 Z
    k M11,6 H37 L40,16 H8 Z
    l M4,27 C5,19.5 10.5,16.5 16,19 L24,27 Z
    m M44,27 C43,19.5 37.5,16.5 32,19 L24,27 Z
    w M16,19 C18,12.5 30,12.5 32,19 L24,27 Z
    y M24,8 L30,15.5 L24,23 L18,15.5 Z` + BOX(27, 45.5) + `
    w/l M24,25 H2.5 V31 H24 Z
    a M20,25 H28 V36 H20 Z
    + M5.6,34 V42`);
  I('trap', '#b0bcd4', `
    n^22.5,67.5,112.5,157.5,202.5,247.5,292.5,337.5 M18.6,10.6 L24,19 L29.4,10.6 Z
    l W24,24 14.4 21 270 360
    m W24,24 14.4 21 0 90
    d W24,24 14.4 21 90 180
    m W24,24 14.4 21 180 270
    y M1.8,17.6 H10 V30.4 H1.8 Z
    a M46.2,17.6 H38 V30.4 H46.2 Z
    + M9.6,15.4 C11.2,12.4 13.4,10.2 16.4,8.6`);
  I('spikes', '#a8b8d8', `
    l M9.6,12 L1.8,38 H11 Z
    d M9.6,12 L19,38 H11 Z
    l M38.4,12 L29,38 H37 Z
    d M38.4,12 L46.2,38 H37 Z
    w M24,1.5 L14,38 H24 Z
    m M24,1.5 L34,38 H24 Z
    y/a M24,36 H1.8 V45.5 H24 Z
    + M21.6,19 L18.8,30`);
  I('gas', '#9ad84a', `
    m O36.2,21 9
    l O11.6,21.8 9
    d M9,22 H39.4 Q45.4,22.4 45.4,28 Q45.4,33.6 39,33.6 H9.6 Q2.6,33.6 2.6,28 Q2.6,22.4 9,22 Z
    w/l M24,2.8 C16.6,2.8 10.8,8.6 10.8,16 C10.8,24.6 17,30 24,30 Z
    x/x O18.6,17.2 3.6 4.4
    x M24,21.6 L26.2,26 H21.8 Z
    S6:l M7.6,41.6 Q10.6,39 14,41 Q17,43 20,41
    S6:d M28.4,41.6 Q31.4,39 34.8,41 Q37.8,43 40.8,41
    + M14.2,13 C15,9.8 17,7.6 20,6.6`);
  I('pit', '#a89878', `
    k/d M24,22 H9 V33 H13 C15,30 19,28.4 24,28.4 Z
    l M15.2,17.8 L23.2,16.5 L31,18.1 L28.8,23.7 L18.3,23.9 Z
    m M31,18.1 L37.3,20 L42.5,23.3 L35.9,26.9 L28.8,23.7 Z
    d M42.5,23.3 L45.5,27.7 L44.6,32.4 L37.9,31.8 L35.9,26.9 Z
    k M44.6,32.4 L42.7,37.6 L37.9,42 L33,37 L37.9,31.8 Z
    d M37.9,42 L30.7,44.8 H22.6 L23,38.8 L33,37 Z
    m M22.6,44.8 L15.1,43.8 L8.3,41.1 L13.9,36.4 L23,38.8 Z
    l M8.3,41.1 L4.1,36.9 L3.5,32 L10,31.5 L13.9,36.4 Z
    w M3.5,32 L3.6,27.3 L6.1,22.9 L12.4,26.6 L10,31.5 Z
    l M6.1,22.9 L10,19.9 L15.2,17.8 L18.3,23.9 L12.4,26.6 Z
    y/a M24,2.6 H18.8 V14.4 H12.6 L24,31 Z
    + M21.4,5.6 V15`);
  { // 蛛網：從左上角張開三扇、三圈，橫絲向網心內凹；band＝第 r0～r1 圈之間、從角度 a 起的 n 扇
    const at = (r, a) => [3 + r * Math.sin(a * RAD), 3 - r * Math.cos(a * RAD)].map(v => v.toFixed(1)).join();
    const arcs = (r, a, n, d) => Array.from({ length: n }, (_, i) => ` Q${at(r * .74, a + d * (i * 30 + 15))} ${at(r, a + d * (i * 30 + 30))}`).join('');
    const band = (t, r0, r1, a, n) => `
      ${t} M${at(r0, a)} L${at(r1, a)}${arcs(r1, a, n, 1)} L${at(r0, a + n * 30)}${r0 ? arcs(r0, a + n * 30, n, -1) : ''} Z`;
    I('web', '#c0cce8', '!' + band('w', 0, 17, 90, 3) + band('l', 17, 31, 90, 2) + band('m', 31, 43, 90, 2) + band('m', 17, 31, 150, 1) + band('d', 31, 43, 150, 1) + `
      - M3,3 L${at(43, 120)} M3,3 L${at(31, 150)}
      S4:a M32,33 Q24,28 23.6,38 M32,36 Q26,36 26,44 M38,33 Q46,28 46.4,38 M38,36 Q44,36 44,44
      a O35,35.6 6.4
      a O35,43.6 3.6
      + M31.8,34.6 Q32.4,33 34,32.6`);
  }
  I('rune', '#6ae0d0', `
    g M13,3 L34,2.4 L24,24 L7,12 Z
    s M34,2.4 L42,12 L40,38 L24,24 Z
    s M7,12 L24,24 L11,43.6 L6,30 Z
    s M40,38 L30,45.6 L11,43.6 L24,24 Z
    S6.6:l M24,9 V39 M24,14 L33,21 L24,28 M24,20 L15,14 M24,34 L15,28
    + M10.6,11 L13.6,6.4`);
  I('stairs', '#b8b0cc', `
    l M3,14 H15 V24.5 H3 Z
    m M3,24.5 H27 V35 H3 Z
    d M3,35 H39 V45.5 H3 Z
    w M3,14 L10,7 H22 L15,14 Z
    w M15,24.5 L22,17.5 H34 L27,24.5 Z
    w M27,35 L34,28 H46 L39,35 Z
    k M15,14 L22,7 V17.5 L15,24.5 Z
    k M27,24.5 L34,17.5 V28 L27,35 Z
    k M39,35 L46,28 V38.5 L39,45.5 Z
    + M6,17.6 V21`);
  I('gate', '#a0acc8', `
    l M4,45.4 V21 C4,10 12.6,2.6 24,2.6 V10 C16.6,10 11.4,14.6 11.4,21.6 V45.4 Z
    d M44,45.4 V21 C44,10 35.4,2.6 24,2.6 V10 C31.4,10 36.6,14.6 36.6,21.6 V45.4 Z
    S4.6:a M11.4,24.4 H36.6 M11.4,34.6 H36.6
    S4.6:y M17.4,14.6 V43 M24,11 V43
    S4.6:a M30.6,14.6 V43
    w M19.4,2.6 H28.6 L27,11.4 H21 Z
    + M7,26 V20.6 C7,16 9,12.4 12,9.6`);
  I('seal', '#ffd35a', `
    l M24,1.8 L1.4,42.6 L9.6,38 L24,13.4 Z
    m M24,1.8 L46.6,42.6 L38.4,38 L24,13.4 Z
    d M1.4,42.6 L5,45.4 H43 L46.6,42.6 L38.4,38 H9.6 Z
    a M24,13.4 L16.6,26 H31.4 Z
    b M9.6,38 L16.6,26 L24,38 Z
    b M38.4,38 L31.4,26 L24,38 Z
    w O24,29.6 7
    + M20.4,13.4 L11.6,29`);
  I('shard', '#7ad8f0', `
    w M20,2.6 L36,9 L23,20 Z
    m M36,9 L32.6,30 L23,20 Z
    d M32.6,30 L18,41.4 L23,20 Z
    m M18,41.4 L8.6,22 L23,20 Z
    l M8.6,22 L20,2.6 L23,20 Z
    l M38.6,30.6 L45.4,36.6 L36,44.6 Z
    d M4,31.6 L11.4,43 L4,45 Z
    + M18.6,9.4 L13.6,18`);
  I('campfire', '#ff8a3a', `
    d M24.6,2.6 C27,9 37.6,13.6 37.6,23.4 C37.6,31 31,35 24,35 C17,35 10.4,31 10.4,23.4 C10.4,18.6 13.6,16 14.6,10.4 C17.4,12.6 19,15.4 19.4,18 C22.6,14.4 24.8,8.6 24.6,2.6 Z
    m M14.6,10.4 C13.6,16 10.4,18.6 10.4,23.4 C10.4,28 13.4,31.2 16.6,33 L19.4,18 C19,15.4 17.4,12.6 14.6,10.4 Z
    l M24.4,13.6 C25.4,18.6 31,21.4 31,27.4 C31,32 28,35 24,35 C20,35 16.6,32 16.6,27.6 C16.6,23.6 19.6,22 20.4,19 C22.4,17.8 24,16 24.4,13.6 Z
    w M24.2,22.6 C25,26 27.6,27 27.6,30.6 C27.6,33.4 26,35 24,35 C22,35 20.4,33.4 20.4,30.6 C20.4,27.6 23.4,26 24.2,22.6 Z
    k M2.4,35.6 L4.6,29.4 L45.6,39.6 L43.4,45.6 Z
    d M45.6,35.6 L43.4,29.4 L2.4,39.6 L4.6,45.6 Z
    l M2.4,39.6 L8,38.2 L10.2,44.2 L4.6,45.6 Z
    + M13.4,23 C13.4,20.8 14.2,19.2 15.2,17.4`);
  I('merchant', '#a070e8', `
    b M1.6,18.4 L44.4,5 L46.4,11 L3.6,24.4 Z
    l M24,16.4 L12.6,14 L7.6,3.6 L20,6.4 Z
    m M24,16.4 L35.4,14 L40.4,3.6 L28,6.4 Z
    l M24,15.4 C12,18.4 4,25.6 4,33.6 C4,41 9.6,45 17,45.4 C15,35 17.6,24 24,15.4 Z
    m M24,15.4 C17.6,24 15,35 17,45.4 H31 C33,35 30.4,24 24,15.4 Z
    d M24,15.4 C36,18.4 44,25.6 44,33.6 C44,41 38.4,45 31,45.4 C33,35 30.4,24 24,15.4 Z
    a O24,15 4.6
    y O24,33.6 7
    a M24,28.6 L27.6,33.6 L24,38.6 L20.4,33.6 Z
    + M8.4,31.6 C9.6,28 12,25 15,22.8`);
  I('shrine', '#ffc85a', `
    k M14,37 V26 C14,18 18,12 24,9 C30,12 34,18 34,26 V37 Z
    y T24,25 10 3.8 4
    l M24,1.5 C13,6.6 6.6,15 6.6,26 V37 H14.6 V26 C14.6,19 18,13.6 24,10.4 Z
    d M24,1.5 C35,6.6 41.4,15 41.4,26 V37 H33.4 V26 C33.4,19 30,13.6 24,10.4 Z
    n/g M24,35.6 H4.6 V40.6 H24 Z
    g/s M24,40.6 H2 V45.6 H24 Z
    a M24,1.5 L28,6.6 L24,11.8 L20,6.6 Z
    + M10,26 C10.2,20.6 12.6,15.6 16.4,12`);
  I('fountain', '#6ac8f8', `
    S5.6:l M22.4,17 C22,6.6 8.6,5 7.4,21
    S5.6:m M25.6,17 C26,6.6 39.4,5 40.6,21
    w M24,2 C27,8 28.6,11 28.6,14 C28.6,17 26.6,18.6 24,18.6 C21.4,18.6 19.4,17 19.4,14 C19.4,11 21,8 24,2 Z
    s M20.6,24 H27.4 V36 H20.6 Z
    n/g M24,18 H12.6 C13.4,24 18,26.6 24,26.6 Z
    m O24,34.4 20.4 4.4
    n/s M24,38.6 C15,38.6 6,37.6 3.6,34.4 C4.4,39.6 8,44 13,45.4 H24 Z
    + M9.6,33.4 C12.6,32.4 16,32 19,32`);
  I('statue', '#a8b4c8', `
    l M21,17 C15,9.4 8.6,6.4 2.4,6.6 C3,17.6 8,26.4 18.6,30 Z
    d M27,17 C33,9.4 39.4,6.4 45.6,6.6 C45,17.6 40,26.4 29.4,30 Z
    -1.8 M7.4,13.4 L19,21 M40.6,13.4 L29,21
    w/m M24,12 C18,14.4 16.6,22 14.4,36 H24 Z
    w O24,8 5.8
    n M9.6,34.6 H24 V40.4 H9.6 Z
    g M38.4,34.6 H24 V40.4 H38.4 Z
    y/a M24,40.4 H13 V45.6 H24 Z
    + M20.6,20 C19.8,23.6 19.2,27 18.8,31`);
  I('door', '#d8924a', `
    g/s M4.4,45.4 V20.6 C4.4,9.6 13,2.6 24,2.6 V8.6 C16.4,8.6 10.8,13.4 10.8,21 V45.4 Z
    l M10.8,45.4 V21 C10.8,15.6 13.6,11.6 18,9.8 V45.4 Z
    m M18,45.4 V9.8 C21.6,8.2 26.4,8.2 30,9.8 V45.4 Z
    d M30,45.4 V9.8 C34.4,11.6 37.2,15.6 37.2,21 V45.4 Z
    a M10.8,18.6 H23.4 L25.4,20.8 L23.4,23 H10.8 Z
    a M10.8,34.6 H23.4 L25.4,36.8 L23.4,39 H10.8 Z
    y O32.6,29 3.4
    + M13.6,31 V26.4`);
  I('secret', '#9a8cc8', `
    l M3,4 H20 V17.6 H3 Z
    m M20,4 H45 V17.6 H20 Z
    m M3,17.6 H14 V31 H3 Z
    d M14,17.6 H34 V31 H14 Z
    d M34,17.6 H45 V31 H34 Z
    d M3,31 H28 V44.6 H3 Z
    k M28,31 H45 V44.6 H28 Z
    y M24,11 A7.4,7.4 0 0 1 28,24.6 L30.4,37.6 H17.6 L20,24.6 A7.4,7.4 0 0 1 24,11 Z
    + M6,14 V7 H13`);
  I('question', '#c9b2ff', `
    l M11,17.5 C11,8.5 16.5,2.8 25,2.8 V11.5 C22.3,11.5 20.8,13.6 20.6,17.5 Z
    m M25,2.8 C33.5,2.8 39.6,8 39.6,15.5 C39.6,20 37.6,22.8 35,24.8 L27.8,19.6 C29.4,18.4 30,17.4 30,15.8 C30,13.2 28,11.5 25,11.5 Z
    d M35,24.8 C31.2,27.4 29.4,28.6 29.4,33 H19.8 C19.8,26.6 22.4,24 27.8,19.6 Z
    a O24.6,40.4 5.2
    + M14.4,14 C15.4,9.6 18.4,6.8 22,6`);
  I('exclaim', '#ff8a4a', `
    l M24,2.6 H14.6 L18.4,30.6 H24 Z
    d M24,2.6 H33.4 L29.6,30.6 H24 Z
    a O24,40 5.4
    + M18.4,6.4 L20.2,19`);
  I('battle', '#a8c4ec', `
    l^-45 M24,-6 L18.6,2 V30 H24 Z
    d^-45 M24,-6 L29.4,2 V30 H24 Z
    b^-45 M21,35 H27 V46 H21 Z
    a^-45 M13.6,29.6 H34.4 V36 H13.6 Z
    a^-45 O24,48.4 3.8
    w^45 M24,-6 L18.6,2 V30 H24 Z
    m^45 M24,-6 L29.4,2 V30 H24 Z
    b^45 M21,35 H27 V46 H21 Z
    y^45 M13.6,29.6 H34.4 V36 H13.6 Z
    y^45 O24,48.4 3.8
    + M27.6,16.6 L37.6,6.6`);
  /* 中性骨色的骷髏，留主色給角、王冠與眼中的火 */
  const BONE = `
    n/g M24,12.8 C15,12.8 9.4,18.6 9.4,27 Q9.4,34.6 15,36.6 L16,40 H24 Z
    n M15.4,38 H32.6 V42 Q32.6,45.4 29.4,45.4 H18.6 Q15.4,45.4 15.4,42 Z
    x/x M11.8,23.4 L22.6,27 Q22.2,34.6 17.2,34.6 Q11.8,34.6 11.8,23.4 Z
    x M24,31.6 L26.6,36.6 H21.4 Z
    - M9.6,22.6 L24,27.4 L38.4,22.6 M21.3,39 V45 M26.7,39 V45
    l/m M17.2,25.8 L20.6,29.6 L17.2,33.4 L13.8,29.6 Z`;
  I('elite', '#ff7a4a', `
    m/d B0,1 14,24 1.6,24.6 -.4,11 7.6,2.4 B0,1 7.6,2.4 6.4,10 12,13 20,11.4 Z
    - M3.2,16.4 L9.4,11 M44.8,16.4 L38.6,11` + BONE + `
    + M13.2,20.4 C14.8,17.8 17,16.2 20,15.6`);
  I('boss', '#ffc83a', `
    = .94 1.44 2.72` + BONE + `
    = 1 0 0
    l M5,4.6 L15,12 L14.6,21 H8.4 Z
    d M43,4.6 L33,12 L33.4,21 H39.6 Z
    w M24,1.4 L15,12 L14.6,21 H24 Z
    m M24,1.4 L33,12 L33.4,21 H24 Z
    y/a M24,10 L20,15.4 L24,20.8 Z
    + M20.4,10 L18,13`);
  I('rose', '#ff5a7a', `
    k O24,24 17
    S4:lmmddmml*8@24,24 M18.4,5.2 A19.6,19.6 0 0 1 29.6,5.2
    !
    y^0,90,180,270 M24,17.4 Q14.6,11 24,5.8 Q33.4,11 24,17.4 Z
    lmdm^315,45,135,225 M24,17.4 Q14.6,11 24,5.8 Q33.4,11 24,17.4 Z
    w O24,24 5.4
    + M22.2,22.8 Q22.8,21.8 24,21.6`);
  I('window', '#5a8af0', `
    l M24,1.6 C14.6,5.6 8,13 8,22.6 L24,22 Z
    m M24,1.6 C33.4,5.6 40,13 40,22.6 L24,22 Z
    w M8,22.6 L24,32 V22 Z
    d M40,22.6 L24,32 V22 Z
    m M8,22.6 L24,32 V41 H8 Z
    k M40,22.6 L24,32 V41 H40 Z
    a O24,16 5.6
    n/g M24,40.4 H4.6 V46 H24 Z
    + M11,20 C11.6,14.6 14.6,10.4 19,7.4`);
  I('torch', '#ff8a3a', 32, `
    d M19.4,24 H28.6 L27,50 H21 Z
    m M25.4,-12 C27.6,-4 38,2 38,12.4 C38,20 31.6,25 24,25 C16.4,25 10,20 10,12.4 C10,5.4 15.4,3.4 18.6,-1.4 C21,-4.4 24.6,-7.4 25.4,-12 Z
    w M24.6,3.6 C26.2,8.6 31,10.8 31,16 C31,20.4 28,23 24,23 C20,23 17,20.4 17,16.4 C17,12 23.4,9.4 24.6,3.6 Z
    a M12,19.6 H36 L31.6,28.6 H16.4 Z
    a M19.6,37 H28 V42 H20 Z
    + M13.2,12.6 C13.4,9.6 15,7.6 17.6,5.6`);

  /* ============ 介面 ============ */
  I('settings', '#a8b8d8', `
    wldm^270,0,90,180 M24,8 L26.5,8.2 L29,3.2 L35.1,5.7 L33.4,11.1 L36.9,14.6 L42.3,12.9 L44.8,19 L39.8,21.5 L40,24 L32.4,24 A8.4,8.4 0 0 0 24,15.6 Z
    a O24,24 5
    + M11,21 C11.6,18 13,15.6 15,13.6`);
  const HORN = `
    l M3,16.4 H12 V31.6 H3 Z
    w M12,16.4 L26,4.6 V24 H12 Z
    d M12,31.6 L26,43.4 V24 H12 Z
    + M15.4,17.6 L22.4,11.6`;
  I('sound', '#8fc4ff', HORN + `
    S5.4:y M32,16 C35.4,20.4 35.4,27.6 32,32
    S5.4:a M38.4,9.6 C45.4,17.6 45.4,30.4 38.4,38.4`);
  I('sound_off', '#8fc4ff', HORN + `
    S6:a M32.4,17 L44.4,31 M44.4,17 L32.4,31`);
  I('music', '#c08aff', `
    l M14,9.6 L42,3 V12.4 L14,19 Z
    m M14,17 H20 V37 H14 Z
    d M36,11 H42 V32 H36 Z
    l O11.6,37.4 8.6 6.8
    d O33.6,32.8 8.6 6.8
    + M17.6,12.6 L27,10.4 M6.6,36 C7.4,34.4 9,33.6 11,33.4`);
  I('fullscreen', '#8fd0c8', `
    wlmm*4 M3.4,3.4 H20 V11.4 H11.4 V20 H3.4 Z
    y/a M24,16.4 L16.4,24 L24,31.6 Z
    + M6.6,16 V6.6 H14`);
  I('menu', '#b8a8e8', `
    a M3,5.4 H12.6 V14.6 H3 Z
    a M3,19.4 H12.6 V28.6 H3 Z
    b M3,33.4 H12.6 V42.6 H3 Z
    w M16.6,5.4 H45 V14.6 H16.6 Z
    m M16.6,19.4 H45 V28.6 H16.6 Z
    d M16.6,33.4 H45 V42.6 H16.6 Z
    + M20,8.8 H33`);
  I('close', '#ff6a6a', 45, `
    mdml*4 M18.6,18.6 V.4 H29.4 V18.6 Z
    w M18.6,18.6 H29.4 V29.4 H18.6 Z
    + M4,21.6 H12`);
  I('check', '#6ae08a', `
    l M2.8,26 L10.4,18 L20,27.4 V42.6 Z
    m M20,27.4 L29.4,16 L34,26 L20,42.6 Z
    w M29.4,16 L38,5.4 L45.4,12.4 L34,26 Z
    + M7.4,25.2 L10.6,22`);
  const LOCK = `
    l M7.4,21 H18 V45.4 H11.4 Q7.4,45.4 7.4,41.4 Z
    m M18,21 H30 V45.4 H18 Z
    d M30,21 H40.6 V41.4 Q40.6,45.4 36.6,45.4 H30 Z`;
  I('lock', '#ffc85a', `
    S7.4:n M14.4,22 V15.6 A9.6,9.6 0 0 1 24,6
    S7.4:g M24,6 A9.6,9.6 0 0 1 33.6,15.6 V22
    - M21.8,2.6 L23,9.7` + LOCK + `
    x M24,26.4 A4,4 0 0 1 26,33.8 L27,40 H21 L22,33.8 A4,4 0 0 1 24,26.4 Z
    + M10.6,25 V37`);
  I('unlock', '#8fe0a0', `
    S7.4:n M8,16 V14.6 A9.4,9.4 0 0 1 17.4,5.2
    S7.4:g M17.4,5.2 A9.4,9.4 0 0 1 26.8,14.6 V22
    - M15.2,1.9 L16.4,8.8` + LOCK + `
    y M24,26 L30,33.2 L24,40.4 L18,33.2 Z
    + M10.6,25 V37`);
  /* 箭頭：w 為受光側 */
  const arrow = (a, t) => `
    ${t[0]}^${a} M24,2.8 L3.6,24.6 H15.4 L24,16.6 Z
    ${t[1]}^${a} M24,2.8 L44.4,24.6 H32.6 L24,16.6 Z
    ${t[2]}^${a} M24,16.6 L15.4,24.6 V45.2 H24 Z
    ${t[3]}^${a} M24,16.6 L32.6,24.6 V45.2 H24 Z`;
  I('up', '#8fc4ff', arrow(0, 'wmld') + `
    + M20.4,10.6 L11.6,20`);
  I('down', '#8fc4ff', arrow(180, 'dmkl') + `
    + M18.6,6.6 V20`);
  I('left', '#8fc4ff', arrow(270, 'mwdl') + `
    + M10.6,20.4 L20,11.6`);
  I('right', '#8fc4ff', arrow(90, 'wdlm') + `
    + M6.6,18.6 H20`);
  I('turn_left', '#ffc85a', `
    d M31,45.2 V29 H44.6 V45.2 Z
    m M31,29 C31,25.6 29.4,24 26,24 L30,10.6 C39.4,10.6 44.6,16.6 44.6,27 V29 Z
    l M30,10.6 L26,24 H20 V10.6 Z
    w M20,2.4 V17.4 H2.6 Z
    m M20,32.4 V17.4 H2.6 Z
    + M8.4,15 L16.6,8.4`);
  I('turn_right', '#ffc85a', `
    l M17,45.2 V29 H3.4 V45.2 Z
    w M17,29 C17,25.6 18.6,24 22,24 L18,10.6 C8.6,10.6 3.4,16.6 3.4,27 V29 Z
    l M18,10.6 L22,24 H28 V10.6 Z
    m M28,2.4 V17.4 H45.4 Z
    d M28,32.4 V17.4 H45.4 Z
    + M7.4,24 C8,19.6 10.4,16.8 14,15.4`);
  I('plus', '#6ae08a', `
    lmdm*4 M17.6,17.6 V3 H30.4 V17.6 Z
    w M17.6,17.6 H30.4 V30.4 H17.6 Z
    + M21,6.4 V13`);
  I('minus', '#ff8a7a', `
    l M3,16.6 H29 L19,31.4 H3 Z
    d M29,16.6 H45 V31.4 H19 Z
    + M6.6,20.4 H18`);
  I('info', '#7ac0ff', `
    a O21.6,7.6 5.4
    l M22.6,17.4 H13 V24.4 H17.4 V38.4 H12.4 V45.4 H22.6 Z
    d M22.6,17.4 H29.6 V38.4 H35 V45.4 H22.6 Z
    + M20.2,27 V36`);
  I('bookmark', '#ff5a6a', `
    l M24,2.8 H8.4 V45.4 L24,34.6 Z
    d M24,2.8 H39.6 V45.4 L24,34.6 Z
    y T24,18.6 10.4 4.6 5
    + M11.8,7 V20`);
  I('trophy', '#ffc83a', `
    S5.6:b M12,8.4 C2,7 3,22.6 15,22.6 M36,8.4 C46,7 45,22.6 33,22.6
    d M21,27 H27 V39 H21 Z
    l M11,3 H18.6 C18.6,14 20.4,22 24,29.6 C15.4,28 11,18.6 11,3 Z
    w M18.6,3 H29.4 C29.4,14 27.6,22 24,29.6 C20.4,22 18.6,14 18.6,3 Z
    d M29.4,3 H37 C37,18.6 32.6,28 24,29.6 C27.6,22 29.4,14 29.4,3 Z
    m M15,36 H33 V40 H15 Z
    k M11,39.4 H37 V45.4 H11 Z
    a M24,7.4 L27.6,12.6 L24,17.8 L20.4,12.6 Z
    + M14,7 C14.2,11 14.8,14.4 16,17.6`);
  I('skull_small', '#e8e4d8', `
    l M24,3 C12,3 4.4,10.6 4.4,21.6 C4.4,28.4 7.6,33 13,35 V44.6 H24 Z
    d M24,3 C36,3 43.6,10.6 43.6,21.6 C43.6,28.4 40.4,33 35,35 V44.6 H24 Z
    w M24,3 C12,3 4.4,10.6 4.4,21.6 L24,14 Z
    x O15,23.4 6 6.4
    x O33,23.4 6 6.4
    x M24,28.4 L27.4,35 H20.6 Z
    -2.4 M18.4,38 V44.6 M29.6,38 V44.6
    + M10,14 C12,10.4 15,8.2 19,7.2`);
  I('dice20', '#ff6a7a', `
    w M24,2 L5,13 L24,13 Z
    l M24,2 L43,13 L24,13 Z
    l M5,13 L24,13 L13,32 Z
    m M43,13 L24,13 L35,32 Z
    m M5,13 V35 L13,32 Z
    d M43,13 V35 L35,32 Z
    d M5,35 L24,46 L13,32 Z
    k M43,35 L24,46 L35,32 Z
    m M13,32 H35 L24,46 Z
    w M24,13 L35,32 H13 Z
    + M13.8,10.8 L19.4,7.6`);
  I('hourglass_end', '#ffc85a', `
    n M6,8 H30 C30,17 23,20 20,24 H16 C13,20 6,17 6,8 Z
    g M6,40 H30 C30,31 23,28 20,24 H16 C13,28 6,31 6,40 Z
    l M7.6,40 C9,33 14,31.6 18,28 C22,31.6 27,33 28.4,40 Z
    m M2.6,2.6 H33.4 V9 H2.6 Z
    d M2.6,39 H33.4 V45.4 H2.6 Z
    y M21,30 V25 H32 V18 L45.6,30 Z
    a M21,30 V35 H32 V42 L45.6,30 Z
    + M6,5.6 H20`);
  I('backpack', '#c88a4a', `
    d M5,22 H12 V41 H8.4 Q5,41 5,37 Z
    k M43,22 H36 V41 H39.6 Q43,41 43,37 Z
    S4.6:k M18.6,10 V5.6 Q18.6,3.4 20.6,3.4 H27.4 Q29.4,3.4 29.4,5.6 V10
    m M10,18 C10,11.4 14.6,8 20,8 H28 C33.4,8 38,11.4 38,18 V41 Q38,45.4 33.6,45.4 H14.4 Q10,45.4 10,41 Z
    l M24,8 H20 C14.6,8 10,11.4 10,18 V26 H24 Z
    m M24,8 H28 C33.4,8 38,11.4 38,18 V26 H24 Z
    d M15,31 H33 V45.4 H15 Z
    y/a M24,21.6 H19.6 V32.4 H24 Z
    + M13,20 V18 C13,15 14.6,12.8 17,11.6`);
  /* 圓形的頭（左右各一片）；z 為半徑 */
  const HEAD = (x, y, z, a, b) => `
    ${a} M${x},${y - z} A${z},${z} 0 0 0 ${x},${y + z} Z
    ${b} M${x},${y - z} A${z},${z} 0 0 1 ${x},${y + z} Z`;
  I('party', '#ffb45a', `
    d M10,22.6 C4.6,23 1.8,28.6 1.6,38 H15 Z
    d M38,22.6 C43.4,23 46.2,28.6 46.4,38 H33 Z
    d O10,13.6 7
    d O38,13.6 7
    l M24,29.6 C14.6,29.6 9,35 8.6,45.4 H24 Z
    m M24,29.6 C33.4,29.6 39,35 39.4,45.4 H24 Z` + HEAD(24, 17.6, 10, 'w', 'l') + `
    + M12.6,41.6 C13.4,38 15.2,35.6 17.8,34.4`);
  I('person', '#8fb8ff', `
    l M24,25 C13,25 5,31.6 4.4,45.4 H24 Z
    d M24,25 C35,25 43,31.6 43.6,45.4 H24 Z
    y/a M24,33 L16.6,27.6 L24,45.4 Z` + HEAD(24, 13, 10.4, 'w', 'm') + `
    + M8.6,40 C9.6,35.4 11.8,32.4 15,30.6`);
  I('refresh', '#6ad0d8', `
    l M3.4,24 A20.6,20.6 0 0 1 24,3.4 V11.6 A12.4,12.4 0 0 0 11.6,24 Z
    m M24,3.4 A20.6,20.6 0 0 1 36.4,7.6 L31.4,14 A12.4,12.4 0 0 0 24,11.6 Z
    w M43.6,3.4 V20 H27.4 Z
    d M44.6,24 A20.6,20.6 0 0 1 24,44.6 V36.4 A12.4,12.4 0 0 0 36.4,24 Z
    m M24,44.6 A20.6,20.6 0 0 1 11.6,40.4 L16.6,34 A12.4,12.4 0 0 0 24,36.4 Z
    k M4.4,44.6 V28 H20.6 Z
    + M7,19.4 C8.4,14.4 11.6,10.4 16,8.4`);
  I('play', '#6ae08a', `
    w M8,3.4 V24 L20,24 Z
    l M8,3.4 L43.6,24 H20 Z
    m M8,44.6 V24 H20 Z
    d M8,44.6 L43.6,24 H20 Z
    + M10.7,13 V20.4`);
  I('save', '#6aa0f0', `
    m M4,7 Q4,3.6 7.4,3.6 H36 L44.4,12 V41 Q44.4,44.4 41,44.4 H7.4 Q4,44.4 4,41 Z
    l M4,7 Q4,3.6 7.4,3.6 H13 V44.4 H7.4 Q4,44.4 4,41 Z
    d M35,3.6 H36 L44.4,12 V41 Q44.4,44.4 41,44.4 H35 Z
    n M13,3.6 H35 V18 H13 Z
    b M25.4,6 H31.4 V15 H25.4 Z
    w M11,25 H37 V44.4 H11 Z
    -1.8 M16,31 H32 M16,37 H27
    + M7,8 V20`);
  I('trash', '#a8b0c4', `
    S4.6:g M18,8.6 V5.4 Q18,3.4 20,3.4 H28 Q30,3.4 30,5.4 V8.6
    l M8,15 H19 V45.4 H14 Q11,45.4 10.6,42.4 Z
    m M19,15 H29 V45.4 H19 Z
    d M29,15 H40 L37.4,42.4 Q37,45.4 34,45.4 H29 Z
    w M4,8 H24 V15.6 H4 Z
    m M44,8 H24 V15.6 H44 Z
    + M12,19 L13.4,36`);

  /* ============ 六種屬性 ============ */
  I('stat_str', '#ff9a3a', 45, `
    l/d M24,24 H13.4 L15,42 H24 Z
    l/d M24,6.4 C12.6,6.4 7.4,12.6 7.8,20 C8.2,27 14.6,29.6 24,29.6 Z
    - M16.4,7 L17.4,14.6 M31.6,7 L30.6,14.6
    n/g M7.4,13.6 Q11,15.6 14.6,10 L6.6,-1 Z
    n/g M15.4,9.4 Q19.4,11.6 22.8,7.8 L18.4,-6.4 Z
    x/x M7.6,19 L18,21 L9.6,25.4 Z
    x/x M13.8,31.4 L21,34 L14.6,37 Z
    a M12.8,40.6 H35.2 V50 H12.8 Z
    + M12.4,17 C13.6,15.8 14.4,15 15,13.6`);
  I('stat_dex', '#ff7a3a', `
    n M27,2.4 C17,3 9,8.6 5.6,17 L9.8,20.6 L13.6,16.6 L17,21.4 L21.2,17.4 C20.4,12 22.4,6.8 27,2.4 Z
    m M5.6,17 L9.8,20.6 L13.6,16.6 L17,21.4 L21.2,17.4 C22.2,22 24.4,25.6 27.6,28.4 L18.6,42 C15,40.6 11.8,38.8 9.4,36.4 L3.4,37 L5,31 C3.2,26.6 3.4,21.6 5.6,17 Z
    d M27.6,28.4 C31.4,32 37,34.4 44.4,34.4 L42.4,44 C34,46.4 25.6,45.4 18.6,42 Z
    k^42@29,24 M26.8,10 H31.2 V39 H26.8 Z
    y^42@29,24 M29,.5 L20.4,14.4 L29,11.6 Z
    a^42@29,24 M29,.5 L37.6,14.4 L29,11.6 Z
    y^42@29,24 M26.8,30 L21,35 V43 L26.8,39 Z
    a^42@29,24 M31.2,30 L37,35 V43 L31.2,39 Z
    + M7.6,28 C6.8,25.4 7,22.6 7.8,20.8`);
  I('stat_con', '#ff4a5a', `
    n/g M4.2,21 L3.4,9.6 L12.6,18.4 Z
    n/g M13.2,13 L16.6,2.6 L22.6,11 Z
    b/b M24,20 C12,20 5,28 5,35 C5,42 12.6,45.4 24,45.4 Z
    b/b O9,24 6 6.6
    b/b O18.2,16.8 5.8 6.6
    l M24,28.4 C22.4,25 19.8,23.8 17.6,23.8 C14,23.8 11.8,26.4 11.8,29.4 C11.8,35 19,38 24,43 Z
    d M24,28.4 C25.6,25 28.2,23.8 30.4,23.8 C34,23.8 36.2,26.4 36.2,29.4 C36.2,35 29,38 24,43 Z
    + M14.6,29.6 C14.6,27.6 15.8,26.4 17.6,26.2`);
  I('stat_int', '#8fa8e8', `
    l/d M6.6,2.6 L18.4,12 L11.6,22 L4.6,19 Z
    m/d M24,14.4 L18.4,12 L11.6,22 L21,27 L24,31 Z
    n/g M4.6,19 L11.6,22 L21,27 L19,36.4 L15.6,41 L13,36.4 L7.6,37 L8,31 L2.8,29.8 Z
    w/g M24,29.4 L21,27 L19,36.4 L20.4,42.4 L24,45.4 Z
    x M19.6,37 H28.4 L24,42.2 Z
    x/x M10.6,24 L20.2,28 L17.4,31.8 L12.6,29.6 Z
    .95 M13.4,26.6 L17.8,28.6 L16.6,30 Z M34.6,26.6 L30.2,28.6 L31.4,30 Z
    y T24,8.4 7.4 2.9 4
    + M9,8.4 L8.8,15`);
  I('stat_wis', '#7ad890', `
    S5.4:a M20,25 C17,17 8,18 6.4,5 M13.4,18 C15.6,14 15,9 13.6,4.6 M9.6,17.6 C6.4,17.6 4,16 2.8,13.4
    S5.4:b M28,25 C31,17 40,18 41.6,5 M34.6,18 C32.4,14 33,9 34.4,4.6 M38.4,17.6 C41.6,17.6 44,16 45.2,13.4
    n M3.4,33 C9,24.6 16,20.8 24,20.8 V45.2 C16,45.2 9,41.4 3.4,33 Z
    g M44.6,33 C39,24.6 32,20.8 24,20.8 V45.2 C32,45.2 39,41.4 44.6,33 Z
    m M3.4,33 C9,24.6 16,20.8 24,20.8 C32,20.8 39,24.6 44.6,33 C38.4,28.4 32,26 24,26 C16,26 9.6,28.4 3.4,33 Z
    l W24,34 0 8.8 180 360
    m W24,34 0 8.8 0 180
    x M24,27.6 Q27.4,34 24,40.4 Q20.6,34 24,27.6 Z
    y M24,8 L28,14.6 L24,21.2 L20,14.6 Z
    + M18.6,33 C18.8,31 19.6,29.8 20.8,29`);
  I('stat_cha', '#ffb03a', `
    dmdmdmdmdmd^30,60,90,120,150,180,210,240,270,300,330@24,28.4 M24,28.4 L20.3,14.7 L24,10.4 L27.7,14.7 Z
    l/m M24,17.6 C16.6,17.6 13.4,22 13.8,28 C14.2,34.4 18.6,39.4 24,40.4 Z
    w M24,26.4 L19,31.6 L20.4,37.8 L24,40.4 L27.6,37.8 L29,31.6 Z
    x M20.4,29.6 H27.6 L24,34 Z
    x/x M15.8,23.4 L21.8,25.4 L19.8,28.2 Z
    y/a M24,18 H14.4 L11.6,5.6 L18.4,10 L24,2.4 Z
    + M14.6,9.8 L15.8,14.8`);

  G.iconNames = Object.keys(defs);
  /* 別名：內容可以用左邊的名字，實際畫右邊的圖示 */
  G.iconAlias = { void: 'orb', golem: 'helm', cut: 'broken', relic: 'chalice', event: 'question', mob: 'battle', shop: 'merchant', camp: 'campfire', gate: 'boss', rest: 'campfire' };

  /* 編譯一個圖示約需 2～3 毫秒：趁瀏覽器閒置時先做完，第一次打開滿是圖示的介面才不會頓 */
  if (typeof requestIdleCallback === 'function') {
    const rest = G.iconNames.slice().reverse();
    const work = t => { while (rest.length && t.timeRemaining() > 5) G.icon(rest.pop()); if (rest.length) requestIdleCallback(work); };
    requestIdleCallback(work);
  }
})(typeof globalThis !== 'undefined' ? globalThis.G : window.G);
