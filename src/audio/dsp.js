/* 萬獸聖窗 — 聲音合成核心
   所有波形都是用數學算出來的，沒有任何音檔。
   G.audioCore 必須「完全自足」（不能引用函式外的變數）：engine.js 會把它的原始碼丟進 Web Worker，
   在背景執行緒算好樂器與音效的波形，主執行緒只負責播放，不會卡到 WebGL。
   內容：反 FFT 鋪底（PADsynth）、撥弦（Karplus–Strong）、模態打擊、獨奏抖音、共振峰人聲、教堂殘響、環境噪音床。 */
(function (G) {
  'use strict';
  G.audioCore = function () {
    const TAU = Math.PI * 2, SR = 44100, LO = 32000;
    const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
    const mtof = m => 440 * Math.pow(2, (m - 69) / 12), db = x => Math.pow(10, x / 20);
    const steps = (a, b, s) => { const o = []; for (let i = a; i <= b; i += s) o.push(i); return o; };
    const hash = s => { let h = 2166136261 >>> 0; s = String(s); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
    const rng = s => { s = s >>> 0 || 1; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
    /* 參數曲線：數字＝固定；陣列＝等距折點（對數內插，適合頻率）；函式＝自訂（0~1） */
    const curve = v => {
      if (typeof v === 'function') return v;
      if (!Array.isArray(v)) return () => v;
      const n = v.length - 1, pos = v.every(x => x > 0);
      return u => { const p = clamp(u, 0, 1) * n, i = Math.min(n - 1, p | 0), t = p - i; return pos ? v[i] * Math.pow(v[i + 1] / v[i], t) : lerp(v[i], v[i + 1], t); };
    };

    /* ---------- 雙二階濾波（原地處理） ---------- */
    function coef(ty, f, q, g, sr) {
      const w = TAU * clamp(f, 10, sr * .48) / sr, c = Math.cos(w), al = Math.sin(w) / (2 * q), A = Math.pow(10, (g || 0) / 40);
      let b0, b1, b2, a0 = 1 + al, a1 = -2 * c, a2 = 1 - al;
      if (ty === 'lp') { b1 = 1 - c; b0 = b2 = b1 / 2; }
      else if (ty === 'hp') { b1 = -1 - c; b0 = b2 = -b1 / 2; }
      else if (ty === 'bp') { b0 = al; b1 = 0; b2 = -al; }
      else if (ty === 'pk') { b0 = 1 + al * A; b1 = -2 * c; b2 = 1 - al * A; a0 = 1 + al / A; a2 = 1 - al / A; }
      else {
        const k = ty === 'hs' ? 1 : -1, r = 2 * Math.sqrt(A) * al, p = A + 1, m = A - 1;
        b0 = A * (p + k * m * c + r); b1 = -2 * k * A * (m + k * p * c); b2 = A * (p + k * m * c - r);
        a0 = p - k * m * c + r; a1 = 2 * k * (m - k * p * c); a2 = p - k * m * c - r;
      }
      return [b0 / a0, b1 / a0, b2 / a0, a1 / a0, a2 / a0];
    }
    function filt(x, ty, f, q = .707, g = 0, sr = SR) {
      const [b0, b1, b2, a1, a2] = coef(ty, f, q, g, sr); let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
      for (let i = 0; i < x.length; i++) { const v = x[i], y = b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = v; y2 = y1; y1 = Math.abs(y) < 1e-18 ? 0 : y; x[i] = y; }
      return x;
    }

    /* ---------- 響度：K 加權（接近人耳）後，最響的一段 win 秒的均方根；短於視窗的聲音自然會偏小聲 ---------- */
    function loud(ch, sr, win) {
      const n = ch[0].length, e = new Float64Array(n);
      for (const c of ch) { const y = filt(filt(Float32Array.from(c), 'hs', 1500, .707, 4, sr), 'hp', 50, .5, 0, sr); for (let i = 0; i < n; i++) e[i] += y[i] * y[i]; }
      const W = Math.max(1, Math.round(win * sr)); let s = 0, m = 0;
      for (let i = 0; i < n; i++) { s += e[i]; if (i >= W) s -= e[i - W]; if (s > m) m = s; }
      return Math.sqrt(m / W);
    }
    function scale(ch, k) { for (const c of ch) for (let i = 0; i < c.length; i++) c[i] *= k; return ch; }
    const REF = .1;                                              // 樂器取樣統一正規化到 -20 dB（K 加權）
    const norm = (ch, sr, win) => scale(ch, REF / Math.max(1e-6, loud(ch, sr, win)));

    /* ---------- 反 FFT（基 2，複數，原地） ---------- */
    const tw = {};
    function ifft(re, im) {
      const n = re.length; let w = tw[n];
      if (!w) { w = tw[n] = { c: new Float64Array(n / 2), s: new Float64Array(n / 2) }; for (let i = 0; i < n / 2; i++) { w.c[i] = Math.cos(TAU * i / n); w.s[i] = Math.sin(TAU * i / n); } }
      for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
      for (let len = 2; len <= n; len <<= 1) {
        const h = len >> 1, st = n / len;
        for (let i = 0; i < n; i += len) for (let k = 0, t = 0; k < h; k++, t += st) {
          const a = i + k, b = a + h, c = w.c[t], s = w.s[t], xr = re[b] * c - im[b] * s, xi = re[b] * s + im[b] * c;
          re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi;
        }
      }
    }
    /* 一次反 FFT 同時得到左右兩個實數聲道 */
    function spec(n) {
      const re = new Float64Array(n), im = new Float64Array(n);
      return {
        put(k, lr, li, rr, ri) { if (k < 1 || k >= n / 2) return; re[k] += lr - ri; im[k] += li + rr; re[n - k] += lr + ri; im[n - k] += rr - li; },
        out() { ifft(re, im); return [Float32Array.from(re), Float32Array.from(im)]; }
      };
    }

    /* ---------- 頻譜鋪底（PADsynth）：每個泛音攤成一個小鐘形、隨機相位，反 FFT 後就是無縫循環的合奏音色 ----------
       p: [[倍率, 振幅, 寬度(音分), 穩定度 0~1], …]；穩定度高＝主旋律用的穩定音，低＝一大群人的合奏感 */
    function pad(f, o) {
      const sr = o.sr || LO, n = o.n || 65536, bin = sr / n, k0 = Math.max(1, Math.round(f / bin)), r = rng(o.seed || 1), S = spec(n);
      for (const [ratio, a, bw = 5, coh = 0] of o.p) {
        const c = k0 * ratio, fc = c * bin; if (fc > sr * .46 || a < 1e-5) continue;
        if (coh) { const th = r() * TAU, x = a * coh * Math.cos(th), y = a * coh * Math.sin(th); S.put(Math.round(c), x, y, x, y); }
        const s = Math.max(.6, c * (Math.pow(2, bw / 1200) - 1)), aa = a * Math.sqrt(1 - coh * coh) / Math.sqrt(s * 1.7725);
        for (let k = Math.ceil(c - s * 3); k <= c + s * 3; k++) { const g = aa * Math.exp(-.5 * ((k - c) / s) ** 2), t1 = r() * TAU, t2 = r() * TAU; S.put(k, g * Math.cos(t1), g * Math.sin(t1), g * Math.cos(t2), g * Math.sin(t2)); }
      }
      return { ch: norm(S.out(), sr, n / sr), sr, root: k0 * bin, ls: 0, le: n };
    }

    /* ---------- 撥弦（Karplus–Strong）：撥弦位置、基頻與高頻各自的衰減時間、分數延遲調音、琴身共鳴 ---------- */
    function string(f, o) {
      const n = Math.ceil(o.d * SR), x = new Float32Array(n), r = rng(o.seed || 1), w = TAU * f / SR;
      const wh = TAU * Math.min(SR * .4, Math.max(o.fh || 3000, f * 2.5)) / SR;
      const g0 = Math.pow(10, -3 / (f * o.t)), q = Math.min(.9999, Math.pow(10, -3 / (f * o.th)) / g0) ** 2, B = 1 - q * Math.cos(wh);
      const b = clamp((B - Math.sqrt(Math.max(0, B * B - (1 - q) ** 2))) / (1 - q), 0, .98);
      const g = Math.min(.99995, g0 * Math.sqrt(1 - 2 * b * Math.cos(w) + b * b) / (1 - b));
      const rem = SR / f - Math.atan2(b * Math.sin(w), 1 - b * Math.cos(w)) / w, L = Math.max(2, Math.floor(rem - .3)), fr = rem - L, ap = (1 - fr) / (1 + fr);
      // 激發：脈衝（乾淨）＋少量噪音（指甲、撥片），低通後做撥弦位置的梳狀相減
      const ex = new Float32Array(L), nz = o.nz == null ? .2 : o.nz, kc = 1 - Math.exp(-TAU * o.br / SR);
      for (let i = 0; i < L; i++) ex[i] = (r() * 2 - 1) * nz; ex[0] += Math.sqrt(L / 3) * (1 - nz);
      for (let p = 0; p < (o.po || 2); p++) { let y = 0; for (let k = 0; k < 2; k++) for (let i = 0; i < L; i++) { y += kc * (ex[i] * (k || p ? 1 : 1) - y); if (k) ex[i] = y; } }
      const M = Math.max(1, Math.round((o.pos || .2) * L)), e2 = new Float32Array(L); let mean = 0;
      for (let i = 0; i < L; i++) { e2[i] = ex[i] - ex[(i - M + L) % L]; mean += e2[i] / L; }
      const D = new Float32Array(L); let p = 0, s = 0, a1 = 0, a2 = 0;
      for (let i = 0; i < n; i++) {
        s = (1 - b) * D[p] + b * s; const v = ap * s + a1 - ap * a2; a1 = s; a2 = Math.abs(v) < 1e-15 ? 0 : v;
        const y = g * v + (i < L ? e2[i] - mean : 0); D[p] = y; x[i] = y; if (++p >= L) p = 0;
      }
      if (o.body) { const y = Float32Array.from(x); for (const [bf, bq, bg] of o.body) { const z = filt(Float32Array.from(x), 'bp', bf, bq); for (let i = 0; i < n; i++) y[i] += z[i] * bg; } x.set(y); }
      const fo = Math.floor(n * .8); for (let i = fo; i < n; i++) x[i] *= .5 + .5 * Math.cos(Math.PI * (i - fo) / (n - fo));
      return x;
    }

    /* ---------- 獨奏音色（提琴、木笛）：加法合成＋漸入的抖音；尾段對齊整數個抖音與基頻週期，循環無縫 ---------- */
    function solo(f, o) {
      const sr = LO, cyc = o.cyc || 6, K = Math.round(f * cyc / (o.vib || 5.3)), L = Math.round(K * sr / f), root = K * sr / L, ls = Math.round((o.pre || .75) * sr), n = ls + L, x = new Float32Array(n), r = rng(o.seed || 1);
      const H = Math.min(o.h || 24, Math.floor(sr * .43 / f)), A = []; for (let h = 1; h <= H; h++) A.push(o.amp(h, h * f));
      const inc = TAU * root / sr, dep = Math.pow(2, (o.dep || 16) / 1200) - 1; let ph = 0;
      for (let i = 0; i < n; i++) {
        const t = i / sr, vd = clamp((t - .22) / .45, 0, 1), vb = Math.sin(TAU * cyc * (i - ls) / L);
        ph += inc * (1 + dep * vd * vd * vb + (o.scoop ? -.012 * Math.exp(-t / .03) : 0));
        const c2 = 2 * Math.cos(ph); let s0 = 0, s1 = Math.sin(ph), y = A[0] * s1;
        for (let h = 1; h < H; h++) { const s2 = c2 * s1 - s0; s0 = s1; s1 = s2; y += A[h] * s2; }
        x[i] = y * (1 + (o.am || 0) * vd * vb);
      }
      if (o.nz) { // 弓毛／氣息噪音，尾端與循環起點交叉淡化
        const z = new Float32Array(n); for (let i = 0; i < n; i++) z[i] = r() * 2 - 1;
        filt(z, 'bp', o.nf || 2500, o.nq || .8, 0, sr);
        for (let i = 0; i < n; i++) z[i] *= o.nz * (1 + (o.na || 0) * Math.exp(-i / sr / .05));
        const xf = Math.min(ls, 4000); for (let i = 0; i < xf; i++) { const u = i / xf, j = n - xf + i; z[j] = z[j] * Math.cos(u * Math.PI / 2) + z[ls - xf + i] * Math.sin(u * Math.PI / 2); }
        for (let i = 0; i < n; i++) x[i] += z[i];
      }
      for (const [ty, bf, bq, bg] of o.eq || []) filt(x, ty, bf, bq, bg, sr);
      return { ch: norm([x], sr, 1), sr, root, ls, le: n };
    }

    /* ---------- 聲音畫布：打擊樂與所有音效配方的積木 ---------- */
    class Snd {
      constructor(d, seed) { this.n = Math.ceil(d * SR); this.d = d; this.L = new Float32Array(this.n); this.R = new Float32Array(this.n); this.r = rng(seed); }
      u(a = 0, b = 1) { return a + (b - a) * this.r(); }
      j(v, p = .1) { return v * (1 + (this.r() * 2 - 1) * p); }
      pick(a) { return a[Math.floor(this.r() * a.length)]; }
      put(x, t = 0, a = 1, pan = 0) { const i0 = Math.floor(t * SR), p = (clamp(pan, -1, 1) + 1) * Math.PI / 4, l = a * Math.cos(p), r = a * Math.sin(p), n = Math.min(x.length, this.n - i0); for (let i = Math.max(0, -i0); i < n; i++) { this.L[i0 + i] += x[i] * l; this.R[i0 + i] += x[i] * r; } return this; }
      /* 單一衰減正弦（模態）。d＝衰減 60dB 的時間 */
      ring(t, f, a, d, pan = 0, at = 0) {
        if (f > SR * .45 || f < 18 || a === 0) return this;
        const i0 = Math.max(0, Math.floor(t * SR)), e = Math.min(this.n, i0 + Math.ceil(d * 1.25 * SR)), w = TAU * f / SR, k = Math.pow(10, -3 / (d * SR)), c = 2 * k * Math.cos(w), k2 = k * k;
        const p = (clamp(pan, -1, 1) + 1) * Math.PI / 4, l = a * Math.cos(p), r = a * Math.sin(p), A = at * SR; let y0 = 0, y1 = k * Math.sin(w);
        for (let i = i0, m = 0; i < e; i++, m++) { const g = m < A ? m / A : 1; this.L[i] += y0 * l * g; this.R[i] += y0 * r * g; const y2 = c * y1 - k2 * y0; y0 = y1; y1 = y2; }
        return this;
      }
      /* 一組模態：m = [[倍率, 振幅, 衰減], …] */
      modes(t, f, m, a = 1, pan = 0, o = {}) { for (const [q, g, d] of m) this.ring(t, f * q * (1 + (this.r() - .5) * (o.jit || .004)), a * g * (1 + (this.r() - .5) * .2), d * (o.d || 1), clamp(pan + (this.r() - .5) * (o.w || 0), -1, 1), o.at || 0); return this; }
      /* 立體聲微失諧的模態（鐘、玻璃琴鍵）：左右各偏一點，產生緩慢的拍頻 */
      twin(t, f, m, a = 1, det = .0006) { for (const [q, g, d] of m) { this.ring(t, f * q * (1 - det), a * g, d, -.55); this.ring(t, f * q * (1 + det), a * g, d * .96, .55); } return this; }
      /* 濾波噪音：f 可為曲線；ty: bp|lp|hp；w＝立體聲寬度；env(u,t) 可自訂包絡 */
      noise(o) {
        const r = this.r, d = o.d, a = o.a == null ? 1 : o.a, k = 1 / (o.q || .7), at = Math.max(4, (o.at == null ? .002 : o.at) * SR), cv = o.cv == null ? 5 : o.cv, ec = Math.exp(-cv), n = Math.floor(d * SR), i0 = Math.floor((o.t || 0) * SR);
        const F = curve(o.f || 1000), P = curve(o.pan || 0), ty = o.ty || 'bp', E = o.env, w = o.w || 0, m = Math.sqrt(1 - w * w);
        let a1 = 0, a2 = 0, a3 = 0, p1 = 0, p2 = 0, q1 = 0, q2 = 0, gl = 1, gr = 1;
        for (let i = 0; i < n; i++) {
          const j = i0 + i; if (j >= this.n) break;
          if ((i & 15) === 0) { const u = i / n, g = Math.tan(Math.PI * clamp(F(u), 20, SR * .45) / SR), p = (clamp(P(u), -1, 1) + 1) * Math.PI / 4; a1 = 1 / (1 + g * (g + k)); a2 = g * a1; a3 = g * a2; gl = Math.cos(p); gr = Math.sin(p); }
          let e = E ? E(i / n, i / SR) : (Math.exp(-cv * i / n) - ec) / (1 - ec); if (i < at) e *= i / at; if (n - i < 64) e *= (n - i) / 64;
          const v = r() * 2 - 1, v3 = v - p2, b = a1 * p1 + a2 * v3, l = p2 + a2 * p1 + a3 * v3; p1 = 2 * b - p1; p2 = 2 * l - p2;
          let y = ty === 'lp' ? l : ty === 'hp' ? v - k * b - l : k * b, z = y;
          if (w) { const v2 = r() * 2 - 1, u3 = v2 - q2, b2 = a1 * q1 + a2 * u3, l2 = q2 + a2 * q1 + a3 * u3; q1 = 2 * b2 - q1; q2 = 2 * l2 - q2; const s = ty === 'lp' ? l2 : ty === 'hp' ? v2 - k * b2 - l2 : k * b2; z = y * m - s * w; y = y * m + s * w; }
          if (j >= 0) { this.L[j] += y * e * a * gl; this.R[j] += z * e * a * gr; }
        }
        return this;
      }
      /* 振盪器：f 曲線、wave: sin|tri|saw|sq、fm:{r,i,d}、vib:{f,d}、am:{f,d} */
      tone(o) {
        const d = o.d, a = o.a == null ? 1 : o.a, n = Math.floor(d * SR), i0 = Math.floor((o.t || 0) * SR), at = Math.max(8, (o.at == null ? .003 : o.at) * SR), cv = o.cv == null ? 5 : o.cv, ec = Math.exp(-cv), F = curve(o.f), P = curve(o.pan || 0), E = o.env, wv = o.wave || 'sin', fm = o.fm, vb = o.vib, am = o.am;
        let ph = o.ph || 0, pm = 0, f = 0, gl = 1, gr = 1;
        for (let i = 0; i < n; i++) {
          const j = i0 + i; if (j >= this.n) break; const t = i / SR;
          if ((i & 15) === 0) { const u = i / n, p = (clamp(P(u), -1, 1) + 1) * Math.PI / 4; f = F(u); gl = Math.cos(p); gr = Math.sin(p); }
          const ff = vb ? f * (1 + vb.d * Math.sin(TAU * vb.f * t) * Math.min(1, t / (vb.at || .001))) : f, dp = ff / SR; ph += dp; if (ph >= 1) ph -= 1;
          let y; if (fm) { pm += dp * fm.r; y = Math.sin(TAU * ph + fm.i * Math.exp(-t / (fm.d || 1e9)) * Math.sin(TAU * pm)); }
          else if (wv === 'sin') y = Math.sin(TAU * ph);
          else if (wv === 'tri') y = 1 - 4 * Math.abs(ph - .5);
          else { const bl = (p, D) => p < D ? (p /= D, p + p - p * p - 1) : p > 1 - D ? (p = (p - 1) / D, p * p + p + p + 1) : 0; y = 2 * ph - 1 - bl(ph, dp); if (wv === 'sq') { const q = (ph + .5) % 1; y -= 2 * q - 1 - bl(q, dp); } }
          let e = E ? E(i / n, t) : (Math.exp(-cv * i / n) - ec) / (1 - ec); if (i < at) e *= i / at; if (n - i < 128) e *= (n - i) / 128;
          if (am) e *= 1 - am.d * (.5 + .5 * Math.sin(TAU * am.f * t));
          if (j >= 0) { this.L[j] += y * e * a * gl; this.R[j] += y * e * a * gr; }
        }
        return this;
      }
      /* 悶擊：頻率快速下滑的正弦 */
      thump(t, f0, f1, d, a = 1, pan = 0) { return this.tone({ t, d, a, pan, at: .0015, cv: 5.5, f: u => f1 + (f0 - f1) * Math.exp(-u * 9) }); }
      click(t, a = 1, f = 3000, d = .006, pan = 0) { return this.noise({ t, d, a, f, q: .6, at: .0002, cv: 6, pan }); }
      /* 玻璃碎片：一次撞擊＝2~3 個非諧波高頻 partial，極短 */
      shard(t, f, a, d, pan = 0) { this.ring(t, f, a, d, pan); this.ring(t, f * this.u(1.5, 1.66), a * .55, d * .7, pan); if (f < 6000) this.ring(t, f * this.u(2.2, 2.75), a * .35, d * .45, pan); return this; }
      /* 一整片玻璃碎裂：密度先密後疏、越晚的碎片越小越高、有些會彈跳 */
      shatter(o) {
        const { t = 0, n = 60, d = .9, lo = 2200, hi = 11000, a = 1, w = .9, dk = .09, bn = .3, sk = 2.2 } = o;
        for (let i = 0; i < n; i++) {
          const u = Math.pow(this.r(), sk), tt = t + u * d, f = lo * Math.pow(hi / lo, Math.pow(this.r(), .8) * .75 + u * .25), g = a * Math.pow(1 - u * .8, 1.4) * (.15 + .85 * Math.pow(this.r(), 2.5)), pan = this.u(-w, w) * (.35 + .65 * Math.min(1, u * 4)), dd = dk * this.u(.45, 1.6) * Math.pow(lo / f, .35);
          this.shard(tt, f, g, dd, pan);
          if (this.r() < bn) { let gap = this.u(.03, .09), g2 = g, tb = tt; for (let k = 0; k < 4; k++) { tb += gap; gap *= this.u(.55, .75); g2 *= .55; this.shard(tb, f * this.u(.985, 1.015), g2, dd * .8, pan); } }
        }
        return this;
      }
      /* 隨機顆粒：腳步碎屑、火星、泥土 */
      grains(o) { const { t = 0, d = .1, n = 10, lo = 1500, hi = 6000, a = 1, gd = .004, sk = 1.5, w = .4, q = 1.2, pan = 0 } = o; for (let i = 0; i < n; i++) { const u = Math.pow(this.r(), sk); this.noise({ t: t + u * d, d: gd * this.u(.6, 1.8), a: a * (1 - .7 * u) * this.u(.2, 1), f: lo * Math.pow(hi / lo, this.r()), q, at: .0002, cv: 5, pan: pan + this.u(-w, w) }); } return this; }
      /* 金屬：密集非諧波模態 */
      metal(t, f, a = 1, d = .5, n = 9, pan = 0, w = .4) { let q = 1; for (let i = 0; i < n; i++) { this.ring(t, f * q, a * Math.pow(.8, i) * this.u(.6, 1), d * Math.pow(q, -.55) * this.u(.7, 1.2), clamp(pan + this.u(-w, w), -1, 1)); q *= this.u(1.17, 1.52); } return this; }
      /* 撥弦（音效內用） */
      pluck(t, m, a = 1, o = {}, pan = 0) { return this.put(string(mtof(m), Object.assign({ d: 1.2, t: 1.4, th: .35, br: 2200, pos: .2, nz: .2, seed: 1 + this.r() * 1e6 | 0, body: [[190, 4, .8], [410, 5, .5]] }, o)), t, a, pan); }
      /* 玻璃鐘音（介面、魔法共用的「聖窗」音色） */
      glass(t, m, a = 1, d = 1.2, pan = 0) { const f = mtof(m); return this.modes(t, f, [[1, 1, d], [2.004, .16, d * .6], [2.76, .24, d * .36], [5.4, .13, d * .14], [8.93, .06, d * .06]], a, pan, { jit: .0015, w: .3 }); }
      /* 共振峰人聲：f＝音高曲線；fm＝母音路徑 [[F1,F2,F3],…]；br 氣音；rg 粗糙度（猛獸）；jt 音高抖動 */
      voice(o) {
        const d = o.d, n = Math.floor(d * SR), i0 = Math.floor((o.t || 0) * SR), F = curve(o.f), P = o.fm.map(v => v), E = o.env, at = Math.max(16, (o.at == null ? .03 : o.at) * SR), cv = o.cv == null ? 2 : o.cv, ec = Math.exp(-cv), r = this.r, br = o.br || 0, rg = o.rg || 0, jt = o.jt || .01, qs = o.q || [7, 9, 10], ga = o.ga || [1, .7, .4], a = o.a == null ? 1 : o.a, NF = P[0].length;
        const s1 = new Float64Array(NF), s2 = new Float64Array(NF), c1 = new Float64Array(NF), c2 = new Float64Array(NF), c3 = new Float64Array(NF), pan = (clamp(o.pan || 0, -1, 1) + 1) * Math.PI / 4, gl = Math.cos(pan), gr = Math.sin(pan);
        let ph = r(), f = 0, jj = 0, cyc = 0, amp = 1, lp = 0;
        for (let i = 0; i < n; i++) {
          const k = i0 + i; if (k >= this.n) break;
          if ((i & 31) === 0) { const u = i / n, x = clamp(u, 0, .9999) * (P.length - 1), z = x | 0, v = x - z; f = F(u); jj += (r() * 2 - 1 - jj) * .3; for (let m = 0; m < NF; m++) { const fr = P.length > 1 ? lerp(P[z][m], P[z + 1][m], v) : P[0][m], g = Math.tan(Math.PI * clamp(fr, 40, SR * .45) / SR), kq = 1 / qs[m % qs.length]; c1[m] = 1 / (1 + g * (g + kq)); c2[m] = g * c1[m]; c3[m] = g * c2[m]; } }
          ph += f * (1 + jj * jt) / SR; if (ph >= 1) { ph -= 1; cyc++; amp = 1 - rg * ((cyc & 1) ? .55 : 0) - rg * .4 * r(); }
          lp += .5 * ((1 - 2 * ph) * amp - lp);
          const src = lp * (1 - br) + (r() * 2 - 1) * br * (.6 + .4 * (1 - ph)); let y = 0;
          for (let m = 0; m < NF; m++) { const v3 = src - s2[m], b = c1[m] * s1[m] + c2[m] * v3, l = s2[m] + c2[m] * s1[m] + c3[m] * v3; s1[m] = 2 * b - s1[m]; s2[m] = 2 * l - s2[m]; y += b * ga[m % ga.length]; }
          let e = E ? E(i / n, i / SR) : (Math.exp(-cv * i / n) - ec) / (1 - ec); if (i < at) e *= i / at; if (n - i < 400) e *= (n - i) / 400;
          if (k >= 0) { this.L[k] += y * e * a * gl; this.R[k] += y * e * a * gr; }
        }
        return this;
      }
      /* 吱嘎：黏滑摩擦的脈衝串打在木頭／金屬共振上 */
      creak(o) {
        const { t = 0, d = .8, a = 1, rate = [18, 70, 26], res = [420, 910, 1650], q = 14, pan = 0 } = o, n = Math.floor(d * SR), x = new Float32Array(n), Rt = curve(rate); let p = 0;
        for (let i = 0; i < n; i++) { p += Rt(i / n) / SR * (1 + (this.r() - .5) * .9); if (p >= 1) { p -= 1; const g = this.u(.4, 1) * Math.sin(Math.PI * Math.min(1, i / n * 1.05)); for (let k = 0; k < 24 && i + k < n; k++) x[i + k] += (this.r() * 2 - 1) * g * (1 - k / 24); } }
        const y = new Float32Array(n); res.forEach((f, m) => { const z = filt(Float32Array.from(x), 'bp', f, q); for (let i = 0; i < n; i++) y[i] += z[i] * Math.pow(.75, m) * 3; });
        for (let i = 0; i < 300 && i < n; i++) y[n - 1 - i] *= i / 300; return this.put(y, t, a, pan);
      }
      /* ---- 後製 ---- */
      each(fn) { fn(this.L); fn(this.R); return this; }
      eq(ty, f, q = .707, g = 0) { return this.each(x => filt(x, ty, f, q, g)); }
      sat(k) { const m = 1 / Math.tanh(k); return this.each(x => { for (let i = 0; i < x.length; i++) x[i] = Math.tanh(x[i] * k) * m; }); }
      peak() { let p = 0; for (const x of [this.L, this.R]) for (let i = 0; i < x.length; i++) { const v = Math.abs(x[i]); if (v > p) p = v; } return p; }
      max(v = 1) { const p = this.peak(); return p ? this.gain(v / p) : this; }
      gain(k) { return this.each(x => { for (let i = 0; i < x.length; i++) x[i] *= k; }); }
      env(fn) { return this.each(x => { for (let i = 0; i < x.length; i++) x[i] *= fn(i / x.length, i / SR); }); }
      reverse() { return this.each(x => x.reverse()); }
      /* 子圖層：另開一張畫布處理完再混回來 */
      layer(t, d, a, fn) { const s = new Snd(d, this.r() * 4294967295); fn(s); const i0 = Math.floor(t * SR); for (let i = Math.max(0, -i0); i < s.n && i0 + i < this.n; i++) { this.L[i0 + i] += s.L[i] * a; this.R[i0 + i] += s.R[i] * a; } return this; }
      /* 收尾：去直流、頭尾淡化、響度對齊、軟限幅（峰值不超過 -1 dBFS） */
      done(g = 0) {
        const fo = Math.min(this.n * .25, .05 * SR) | 0; this.each(x => { filt(x, 'hp', 26, .6); for (let i = 0; i < 20 && i < x.length; i++) x[i] *= i / 20; for (let i = 0; i < fo; i++) x[x.length - 1 - i] *= i / fo; });
        const p = this.peak() || 1, k = Math.min(db(-15.5 + g) / Math.max(1e-6, loud([this.L, this.R], SR, .2)), 1.55 / p), C = .62, D = .25;
        return this.each(x => { for (let i = 0; i < x.length; i++) { const v = x[i] * k, m = Math.abs(v); x[i] = m < C ? v : Math.sign(v) * (C + D * Math.tanh((m - C) / D)); } });
      }
    }
    const shot = (d, seed, fn, win = .25) => { const s = new Snd(d, seed); fn(s); s.each(x => { filt(x, 'hp', 24, .6); const fo = Math.min(x.length * .3, 2600) | 0; for (let i = 0; i < 12; i++) x[i] *= i / 12; for (let i = 0; i < fo; i++) x[x.length - 1 - i] *= i / fo; }); return { ch: norm([s.L, s.R], SR, win), sr: SR }; };
    const mono = (x, win = .25) => ({ ch: norm([x], SR, win), sr: SR });

    /* ---------- 人聲共振峰：[頻率, dB, 頻寬]；依音域分男低、男高、女低、女高 ---------- */
    const VOW = {
      O: [[[400, 0, 45], [750, -9, 80], [2400, -21, 100], [2600, -20, 120], [2900, -34, 120]], [[400, 0, 60], [800, -10, 80], [2600, -13, 100], [2800, -13, 130], [3000, -26, 135]], [[450, 0, 70], [800, -9, 80], [2830, -18, 100], [3500, -28, 130], [4950, -50, 135]], [[450, 0, 75], [800, -11, 85], [2830, -22, 100], [3800, -24, 130], [4950, -46, 135]]],
      A: [[[600, 0, 65], [1040, -7, 75], [2250, -9, 110], [2450, -9, 120], [2750, -20, 130]], [[650, 0, 80], [1080, -6, 90], [2650, -7, 120], [2900, -8, 130], [3250, -22, 140]], [[800, 0, 80], [1150, -4, 90], [2800, -20, 120], [3500, -32, 130], [4950, -50, 140]], [[800, 0, 85], [1150, -6, 95], [2900, -28, 120], [3900, -20, 130], [4950, -46, 140]]]
    };
    const vow = (v, m) => VOW[v][m <= 52 ? 0 : m <= 60 ? 1 : m <= 68 ? 2 : 3];
    const formant = (V, f) => { let s = .012; for (const [F, d, b] of V) s += db(d) / Math.sqrt(1 + ((f - F) / (b * 1.15)) ** 2); return s; };
    const choirP = (v, m, tilt, bw, coh) => { const f = mtof(m), V = vow(v, m), p = []; for (let h = 1; h * f < 9500; h++) p.push([h, Math.pow(h, -tilt) * formant(V, h * f), bw, coh]); p.push([Math.max(1, Math.round(2600 / f)), .010, 500, 0]); return p; };
    /* 弦樂琴身：木頭共鳴＋琴馬丘 */
    const bodyS = f => (1 + .8 * Math.exp(-(((f - 270) / 90) ** 2)) + .6 * Math.exp(-(((f - 480) / 120) ** 2)) + .5 * Math.exp(-(((f - 1250) / 300) ** 2)) + .9 * Math.exp(-(((f - 2700) / 800) ** 2))) / Math.sqrt(1 + (f / 4600) ** 4);
    const strP = (m, bw, coh, tilt = 1.12) => { const f = mtof(m), p = []; for (let h = 1; h * f < 11000 && h < 60; h++) p.push([h, Math.pow(h, -tilt) * bodyS(h * f), bw, coh]); return p; };
    const organP = (L, m, coh = .93) => L.map(([h, a]) => [h, a / (1 + Math.pow(h * mtof(m) / 5200, 3)), 4, coh]).concat([[1, .025, 90, 0], [4, .012, 260, 0]]);

    /* ---------- 樂器表 ----------
       z 取樣點（MIDI 音高）、a/r 起音與釋音秒數、loop 可循環、v 變體數（打擊樂輪替）、ring 敲擊後幾秒開始收音（控制同時發聲數） */
    const lute = (f, m, o) => string(f, Object.assign({ d: clamp(3.4 - (m - 40) * .035, 1.3, 3.2), t: clamp(3.2 - (m - 45) * .04, 1.1, 3.6), th: clamp(.55 - (m - 45) * .006, .22, .6), fh: 2600, br: 1500 + (m - 45) * 28, pos: .17, nz: .22, body: [[118, 4, .9], [235, 5, .8], [440, 6, .5], [1150, 2, .25]] }, o));
    const I = {
      glass: { z: steps(50, 92, 6), a: .1, r: .8, loop: 1, mk: (f, m) => { const s = clamp((76 - m) / 26, 0, 1); return pad(f, { seed: 700 + m, p: [[1, 1, 5, .96], [2, .13 + .2 * s, 5, .9], [3, .055 + .13 * s, 6, .85], [4, .02 + .07 * s, 7, .8], [5, .008 + .03 * s, 8, .7], [1, .075, 60, 0], [2, .04, 80, 0], [3, .02, 120, 0]] }); } },
      gbell: { z: steps(57, 101, 4), a: 0, r: .45, mk: (f, m) => { const T = clamp(2.7 * Math.pow(880 / f, .4), 1.1, 3.8); return shot(Math.min(3.6, T * 1.05), 40 + m, s => { s.twin(0, f, [[1, 1, T], [2.003, .11, T * .55], [2.76, .24, T * .36], [5.4, .13, T * .13], [8.93, .06, T * .06]], .7); s.click(0, .05, 5200, .004); }); } },
      bell: { z: steps(38, 74, 6), a: 0, r: 1.5, mk: (f, m) => { const T = clamp(7 * Math.pow(147 / f, .45), 2.2, 8); return shot(Math.min(6.5, T * .95), 90 + m, s => { s.twin(0, f, [[.5, .5, T], [1, .62, T * .7], [1.19, .42, T * .55], [1.5, .16, T * .45], [2, .6, T * .42], [2.52, .14, T * .28], [2.67, .16, T * .24], [3.01, .22, T * .2], [4.1, .15, T * .13], [5.4, .1, T * .08], [6.8, .06, T * .05]], .6, .0009); s.noise({ d: .03, a: .12, f: 2600, q: .7, cv: 6 }); }, .4); } },
      organS: { z: steps(36, 84, 6), a: .09, r: .28, loop: 1, mk: (f, m) => pad(f, { seed: 300 + m, p: organP([[1, 1], [2, .42], [3, .1], [4, .17], [6, .03], [8, .035], [1.0032, .36], [2.0064, .15]], m) }) },
      organF: { z: steps(24, 84, 6), a: .035, r: .22, loop: 1, mk: (f, m) => pad(f, { seed: 340 + m, p: organP([[.5, .5], [1, 1], [1.5, .2], [2, .85], [3, .55], [4, .7], [5, .24], [6, .42], [8, .5], [10, .13], [12, .28], [16, .22], [24, .1], [1.0022, .4], [2.0044, .34], [4.0088, .28]], m) }) },
      choirO: { z: steps(36, 86, 5), a: .42, r: .75, loop: 1, mk: (f, m) => pad(f, { n: 131072, seed: 500 + m, p: choirP('O', m, 1.25, 21, .48) }) },
      choirA: { z: steps(36, 81, 5), a: .22, r: .6, loop: 1, mk: (f, m) => pad(f, { n: 131072, seed: 560 + m, p: choirP('A', m, .95, 21, .45) }) },
      choirS: { z: steps(41, 77, 6), a: 0, r: .2, ring: .5, mk: (f, m) => { const q = pad(f, { seed: 590 + m, p: choirP('A', m, .8, 22, .35) }), k = q.root / f; return shot(.95, 77 + m, s => { const N = s.n, L = q.ch[0], R = q.ch[1], M = L.length; for (let i = 0; i < N; i++) { const x = (i * LO / SR / k) % M, j = x | 0, u = x - j, t = i / SR, e = Math.min(1, t / .045) * (t < .3 ? 1 : Math.exp(-(t - .3) / .16)); s.L[i] = (L[j] * (1 - u) + L[(j + 1) % M] * u) * e; s.R[i] = (R[j] * (1 - u) + R[(j + 1) % M] * u) * e; } s.noise({ d: .09, a: .09, f: 1900, q: .8, at: .012, cv: 4 }); }); } },
      str: { z: steps(28, 88, 6), a: .16, r: .42, loop: 1, mk: (f, m) => pad(f, { n: 131072, seed: 800 + m, p: strP(m, 15, .35) }) },
      strT: { z: steps(40, 88, 6), a: .12, r: .35, loop: 1, mk: (f, m) => { const q = pad(f, { n: 131072, seed: 860 + m, p: strP(m, 17, .3) }), N = q.le, r = rng(m), C = Math.round(12.4 * N / LO); let g = 1; for (const c of q.ch) { const sh = r(); for (let i = 0; i < N; i++) { const u = (i / N * C + sh) % 1; g = .45 + .55 * Math.pow(Math.sin(Math.PI * u), .8); c[i] *= g; } } norm(q.ch, q.sr, N / q.sr); return q; } },
      strS: { z: steps(28, 80, 4), v: 2, a: 0, r: .12, ring: .26, mk: (f, m, v) => shot(.62, 1200 + m * 3 + v, s => { const n = s.n, H = Math.min(40, Math.floor(12000 / f)); for (const [det, pan] of [[-6, -.7], [1.5, 0], [6.5, .7]]) { const x = new Float32Array(n), w = TAU * f * Math.pow(2, (det + s.u(-1.5, 1.5)) / 1200) / SR, A = []; for (let h = 1; h <= H; h++) A.push(Math.pow(h, -1) * bodyS(h * f)); let ph = s.r() * TAU, y1 = 0, y2 = 0; for (let i = 0; i < n; i++) { const t = i / SR; ph += w; const c2 = 2 * Math.cos(ph); let a0 = 0, a1 = Math.sin(ph), y = A[0] * a1; for (let h = 1; h < H; h++) { const a2 = c2 * a1 - a0; a0 = a1; a1 = a2; y += A[h] * a2; } const k = 1 - Math.exp(-TAU * (650 + 5200 * Math.exp(-t / .07)) / SR); y1 += k * (y - y1); y2 += k * (y1 - y2); x[i] = y2 * Math.min(1, t / .012) * Math.exp(-t / .13); } s.put(x, 0, .5, pan); } s.noise({ d: .06, a: .22, f: 2400, q: .6, at: .003, cv: 5, w: .5 }); }) },
      viol: { z: steps(36, 80, 4), a: .07, r: .22, loop: 1, mk: (f, m) => solo(f, { seed: m, h: 26, dep: 17, vib: 5.3, am: .08, nz: .05, na: 3, nf: 2600, amp: h => Math.pow(h, -.95), eq: [['pk', 230, 2.2, 6], ['pk', 460, 2.5, 5], ['pk', 820, 2, -4], ['pk', 1500, 2.2, 4], ['pk', 2700, 1.4, 6], ['lp', 5200, .7, 0]] }) },
      flute: { z: steps(58, 93, 5), a: .055, r: .16, loop: 1, mk: (f, m) => solo(f, { seed: 60 + m, h: 9, dep: 9, vib: 4.9, cyc: 5, am: .16, scoop: 1, nz: .09, na: 2.2, nf: Math.min(5200, f * 2.4), nq: .7, amp: h => [1, .42, .17, .075, .035, .018, .01, .006, .004][h - 1] }) },
      lute: { z: steps(38, 86, 4), a: 0, r: .3, mk: (f, m) => mono(lute(f, m, { seed: 11 + m })) },
      harp: { z: steps(36, 101, 5), a: 0, r: .6, mk: (f, m) => mono(string(f, { seed: 21 + m, d: clamp(4.2 - (m - 40) * .035, 1.6, 4), t: clamp(5 - (m - 40) * .055, 1.4, 5), th: clamp(.8 - (m - 40) * .007, .3, .8), fh: 2400, br: 1100 + (m - 40) * 34, pos: .36, nz: .07, body: [[160, 3, .5], [320, 3, .35]] })) },
      hpsi: { z: steps(36, 96, 4), a: 0, r: .09, mk: (f, m) => { const T = clamp(3 - (m - 40) * .032, .9, 3), D = clamp(2.8 - (m - 40) * .025, 1.1, 2.7), o = { d: D, t: T, th: T * .34, fh: 5200, br: 7000, po: 1, pos: .12, nz: .16, body: [[210, 3, .3], [520, 3, .3], [1800, 1.5, .3]] }; return shot(D, 31 + m, s => { s.put(string(f * .9997, Object.assign({ seed: m }, o)), 0, 1, -.35); s.put(string(f * 2.0008, Object.assign({ seed: m + 99 }, o, { t: T * .7, th: T * .22 })), .0012, .34, .45); s.noise({ d: .012, a: .5, f: 4200, q: .9, cv: 6, at: .0003 }); s.thump(0, 260, 150, .035, .3); }); } },
      pizz: { z: steps(28, 88, 5), a: 0, r: .2, mk: (f, m) => mono(string(f, { seed: 51 + m, d: clamp(1.5 - (m - 30) * .014, .6, 1.5), t: clamp(1.25 - (m - 30) * .013, .4, 1.25), th: clamp(.24 - (m - 30) * .002, .1, .24), fh: 1800, br: 850 + (m - 28) * 26, pos: .28, nz: .12, body: [[105, 3, .9], [215, 4, .9], [430, 4, .5]] })) },
      bass: { z: steps(26, 58, 4), a: 0, r: .18, mk: (f, m) => mono(string(f, { seed: 61 + m, d: 2.2, t: 2, th: .3, fh: 1500, br: 950, pos: .22, nz: .1, body: [[90, 2.5, .8], [180, 3, .7], [700, 2, .25]] })) },
      brass: { z: steps(28, 70, 6), a: .09, r: .2, loop: 1, mk: (f, m) => { const p = []; for (let h = 1; h * f < 9000 && h < 40; h++) { const x = h * f; p.push([h, (h === 1 ? .75 : 1) * (1 + 1.1 * Math.exp(-(((x - 520) / 260) ** 2)) + .6 * Math.exp(-(((x - 1300) / 420) ** 2))) / (1 + Math.pow(x / 1150, 1.9)), 5, .85]); } return pad(f, { seed: 900 + m, p }); } },
      brS: { z: steps(28, 68, 5), a: 0, r: .2, ring: .6, mk: (f, m) => shot(1.15, 950 + m, s => { const n = s.n, H = Math.min(34, Math.floor(9500 / f)); for (const [det, pan] of [[-5, -.6], [0, .1], [5.5, .6]]) { const x = new Float32Array(n), w = TAU * f * Math.pow(2, det / 1200) / SR; let ph = s.r() * TAU, y1 = 0, y2 = 0; const A = []; for (let h = 1; h <= H; h++) { const q = h * f; A.push((1 + 1.1 * Math.exp(-(((q - 520) / 260) ** 2))) / (1 + Math.pow(q / 2200, 1.4))); } for (let i = 0; i < n; i++) { const t = i / SR; ph += w * (1 - .011 * Math.exp(-t / .028)); const c2 = 2 * Math.cos(ph); let a0 = 0, a1 = Math.sin(ph), y = A[0] * a1; for (let h = 1; h < H; h++) { const a2 = c2 * a1 - a0; a0 = a1; a1 = a2; y += A[h] * a2; } const k = 1 - Math.exp(-TAU * (280 + 3000 * Math.min(1, t / .05) * Math.exp(-t / .3)) / SR); y1 += k * (y - y1); y2 += k * (y1 - y2); x[i] = y2 * Math.min(1, t / .028) * (t < .34 ? 1 - t * .5 : .83 * Math.exp(-(t - .34) / .13)); } s.put(x, 0, .5, pan); } }) },
      kali: { z: steps(52, 97, 5), a: 0, r: .4, mk: (f, m) => { const T = clamp(1.5 * Math.pow(523 / f, .45), .5, 2.2); return shot(T, 130 + m, s => { s.twin(0, f, [[1, 1, T], [2.01, .07, T * .4], [5.42, .16, T * .12], [6.27, .06, T * .1], [11.3, .05, .05]], .7, .0004); s.click(0, .12, 1700, .012); s.ring(0, 210, .25, .06); }); } },
      bub: { z: steps(46, 94, 6), v: 2, a: 0, r: .2, mk: (f, m, v) => shot(.75, 160 + m * 2 + v, s => { s.tone({ d: .55, a: 1, at: .004, cv: 6, f: u => f * (1 - .30 * Math.exp(-u * 24) + .035 * Math.sin(u * 30) * Math.exp(-u * 5)) }); s.tone({ d: .22, a: .3, at: .003, cv: 6, f: u => 2 * f * (1 - .36 * Math.exp(-u * 12)) }); s.tone({ t: s.u(.05, .09), d: .1, a: .16, at: .004, cv: 5, f: [f * 2.1, f * 3.4], pan: s.u(-.6, .6) }); s.noise({ d: .03, a: .1, f: 1400, q: 2 }); }) },
      /* 打擊 */
      dum: { z: [0], v: 3, a: 0, r: .2, ring: .3, mk: (f, m, v) => shot(.75, 1 + v, s => { const q = s.j(1, .02); s.tone({ d: .62, a: 1, at: .001, cv: 5, f: u => 86 * q * (1 + .55 * Math.exp(-u * 26)) }); s.modes(0, 86 * q, [[1.59, .42, .3], [2.14, .3, .2], [2.65, .2, .14], [3.5, .12, .1]], 1, 0, { jit: .02, w: .3 }); s.noise({ d: .05, a: .5, f: 750, q: .7, cv: 6 }); s.noise({ d: .16, a: .12, f: 260, q: .8, cv: 5 }); }) },
      tak: { z: [0], v: 3, a: 0, r: .2, mk: (f, m, v) => shot(.34, 9 + v, s => { const q = s.j(1, .03); s.modes(0, 330 * q, [[1, .7, .15], [1.55, .6, .12], [2.3, .5, .09], [3.4, .35, .07], [5.1, .25, .05]], 1, .1, { jit: .03, w: .4 }); s.noise({ d: .045, a: .9, f: 3000, q: .8, cv: 6, at: .0004 }); s.thump(0, 190, 120, .08, .35); }, .12) },
      kah: { z: [0], v: 3, a: 0, r: .15, mk: (f, m, v) => shot(.2, 19 + v, s => { s.noise({ d: .035, a: .8, f: s.j(1500, .1), q: .9, cv: 5, at: .0008 }); s.ring(0, s.j(285, .04), .5, .09); s.ring(0, s.j(560, .04), .3, .06); }, .12) },
      taiko: { z: [0], v: 2, a: 0, r: .45, ring: .5, mk: (f, m, v) => shot(1.5, 29 + v, s => { const q = s.j(1, .015); s.tone({ d: 1.3, a: 1, at: .0012, cv: 5.2, f: u => 58 * q * (1 + .75 * Math.exp(-u * 34)) }); s.modes(0, 58 * q, [[1.6, .5, .55], [2.15, .3, .4], [2.9, .2, .25], [4.2, .12, .16]], 1, 0, { jit: .01, w: .4 }); s.noise({ d: .09, a: .6, f: [900, 280], q: .6, cv: 5 }); s.click(0, .3, 2300, .008); }, .3) },
      timp: { z: steps(36, 57, 3), a: 0, r: .6, ring: .6, mk: (f, m) => shot(1.9, 200 + m, s => { s.tone({ d: 1.7, a: 1, at: .0015, cv: 5.2, f: u => f * (1 + .05 * Math.exp(-u * 40)) }); s.modes(0, f, [[1.504, .62, 1.1], [1.742, .18, .5], [2, .42, .8], [2.245, .12, .4], [2.494, .24, .55], [2.98, .12, .35]], 1, 0, { jit: .002, w: .5 }); s.noise({ d: .06, a: .4, f: [1100, 300], q: .6, cv: 5 }); }, .3) },
      anvil: { z: [0], v: 3, a: 0, r: .4, ring: .4, mk: (f, m, v) => shot(1.1, 39 + v, s => { const q = [1, 1.06, .94][v]; s.modes(0, 1180 * q, [[1, .5, .9], [1.47, .7, .75], [2.09, .6, .55], [2.56, .5, .45], [3.39, .4, .32], [4.21, .3, .22], [5.6, .22, .15]], .5, 0, { jit: .01, w: .6 }); s.noise({ d: .02, a: .6, f: 3600, q: .7, cv: 6, at: .0003 }); s.thump(0, 260, 170, .06, .5); }, .15) },
      shaker: { z: [0], v: 3, a: 0, r: .1, mk: (f, m, v) => shot(.13, 49 + v, s => { s.noise({ d: .1, a: .7, f: s.j(6800, .06), q: 1, at: .018, cv: 4, w: .3 }); s.noise({ t: .045, d: .05, a: .5, f: 8200, q: 1.2, at: .004, cv: 5 }); }, .1) },
      tamb: { z: [0], v: 3, a: 0, r: .2, mk: (f, m, v) => shot(.42, 59 + v, s => { for (let k = 0; k < 4; k++) { const t = k * s.u(.006, .016); for (let i = 0; i < 6; i++) s.ring(t, s.u(5200, 12500), s.u(.1, .3) * (1 - k * .2), s.u(.1, .3), s.u(-.5, .5)); } s.noise({ d: .05, a: .25, f: 7800, q: .8, cv: 5 }); s.ring(0, 420, .16, .06); }, .12) },
      wood: { z: [0], v: 3, a: 0, r: .1, mk: (f, m, v) => shot(.2, 69 + v, s => { const q = s.j(1, .015); s.modes(0, 890 * q, [[1, 1, .075], [2.42, .55, .045], [4.1, .2, .03]], 1, 0, { jit: .01 }); s.click(0, .25, 2600, .004); }, .1) },
      stick: { z: [0], v: 3, a: 0, r: .1, mk: (f, m, v) => shot(.12, 79 + v, s => { s.modes(0, 1750 * s.j(1, .04), [[1, .8, .035], [1.71, .6, .03], [2.9, .35, .02]], 1, 0, { jit: .03, w: .4 }); s.click(0, .5, 4200, .005); }, .1) },
      cym: { z: [0], v: 2, a: 0, r: .8, mk: (f, m, v) => shot(2.6, 89 + v, s => { for (let i = 0; i < 46; i++) { const q = 700 * Math.pow(17, s.r()); s.ring(0, q, .3 * Math.pow(q / 700, -.15) * s.u(.3, 1), s.u(.8, 2.4) * Math.pow(2500 / Math.max(2500, q), .5), s.u(-.9, .9), .004); } s.noise({ d: 1.8, a: .8, f: [7800, 5200], q: .5, at: .004, cv: 6, w: .7 }); }, .3) },
      /* 倒帶的玻璃微光：段落銜接用，結尾剛好落在下一拍 */
      rise: { z: [0], v: 3, a: 0, r: .1, dur: 2.2, mk: (f, m, v) => shot(2.2, 99 + v, s => { s.layer(0, 2.2, 1, q => { q.shatter({ n: 70, d: 1.7, lo: 2400, hi: 9500, a: .5, dk: .28, bn: .1, sk: 1.7 }); q.noise({ d: 2, a: .22, f: [6500, 2600], q: .6, at: .004, cv: 4, w: .8 }); q.reverse(); }); }, .3) },
      crash: { z: [0], v: 2, a: 0, r: .5, mk: (f, m, v) => shot(1.6, 109 + v, s => { s.noise({ d: .16, a: 1, f: 4200, q: .5, cv: 5, w: .6, at: .0004 }); s.shatter({ n: 80, d: 1, lo: 2200, hi: 11000, a: .8, dk: .12, bn: .3 }); s.modes(0, 900, [[1, .2, .12], [1.7, .2, .1], [2.6, .2, .08]], 1); }, .3) }
    };

    /* ---------- 教堂殘響脈衝（立體聲）：稀疏早期反射＋兩段式衰減的擴散尾音，高頻衰減較快 ---------- */
    function impulse(sr) {
      const n = Math.round(4.4 * sr), ch = [];
      for (let c = 0; c < 2; c++) {
        const r = rng(911 + c * 77), x = new Float32Array(n); let y1 = 0, y2 = 0, k = 1;
        for (let i = 0; i < n; i++) {
          const t = i / sr; if ((i & 31) === 0) k = 1 - Math.exp(-TAU * (1000 + 10500 * Math.exp(-t / .55)) / sr);
          const on = t < .014 ? 0 : Math.min(1, (t - .014) / .055), e = on * (.74 * Math.exp(-6.91 * t / 1.45) + .26 * Math.exp(-6.91 * t / 4.3));
          y1 += k * ((r() * 2 - 1) * e - y1); y2 += k * (y1 - y2); x[i] = y2;
        }
        for (let q = 0; q < 11; q++) { const i = Math.round((.013 + .075 * Math.pow((q + r() * .8) / 11, 1.25)) * sr), g = (r() < .5 ? -1 : 1) * (1.9 - q * .13); x[i] += g * .5; x[i + 1] += g; x[i + 2] += g * .5; }
        filt(x, 'hp', 130, .6, 0, sr); filt(x, 'hs', 5000, .7, -3, sr);
        const fo = Math.floor(n * .86); let e = 0; for (let i = fo; i < n; i++) x[i] *= .5 + .5 * Math.cos(Math.PI * (i - fo) / (n - fo));
        for (let i = 0; i < n; i++) e += x[i] * x[i]; e = 1 / Math.sqrt(e); for (let i = 0; i < n; i++) x[i] *= e; ch.push(x);
      }
      return { ch, sr };
    }

    /* ---------- 環境噪音床：直接在頻域畫出頻譜再反 FFT，天生就是無縫循環；再疊上整數週期的起伏 ----------
       bands: [[中心頻率, 寬度(八度), 音量, 起伏深度, 每圈起伏次數], …]；hum: [[頻率, 音量, 音分寬]] */
    const BED = {                                                 // 每個場景都要有一層中頻的招牌聲：手機的小喇叭放不出低頻
      crypt: { bands: [[110, 1.1, 1, .5, 2], [420, .7, .22, .7, 3], [640, .22, 1.05, .8, 2], [1150, .18, .55, .9, 3], [1500, .8, .05, .8, 5]], hum: [[58.3, .5, 20], [87.3, .25, 25]] },                                 // 石廊裡穿堂的空洞風聲
      fungal: { bands: [[170, 1, .7, .4, 2], [460, .3, .7, .75, 7], [700, .6, .16, .8, 5], [1250, .2, .24, .95, 11], [2600, .5, .07, .9, 9], [5200, .4, .03, .9, 13]], hum: [[104, .3, 30], [156, .16, 40]] },       // 潮濕、冒泡
      foundry: { bands: [[72, .8, 1.5, .35, 3], [230, .8, .7, .45, 7], [520, .55, 1.9, .5, 9], [900, .8, .16, .6, 11], [2400, .6, .36, .92, 13], [3800, .8, .05, .5, 5]], hum: [[41.2, .9, 15], [61.7, .4, 18]] },     // 爐火的轟鳴與劈啪
      frost: { bands: [[480, .5, .5, .85, 2], [930, .35, .34, .9, 3], [1700, .3, .16, .95, 5], [6200, .7, .05, .7, 7]], hum: [[440, .035, 8], [659, .028, 8]] },
      cathedral: { bands: [[90, .9, 1, .4, 2], [310, .7, .3, .5, 3], [720, .2, .75, .55, 2], [1200, .8, .05, .7, 4]], hum: [[65.4, .55, 10], [98, .3, 12], [130.8, .14, 12], [155.6, .08, 14], [392, .5, 14], [523.3, .4, 14], [622.3, .26, 14]] },   // 遠處不散的和聲
      garden: { bands: [[210, .9, .5, .5, 2], [900, .6, .34, .75, 4], [2400, .7, .34, .85, 5], [4800, .5, .15, .8, 8], [7800, .4, .06, .7, 11]], hum: [[98, .16, 25]] },                                               // 風吹過枝葉
      sanctum: { bands: [[130, .9, .6, .3, 2], [520, .9, .5, .4, 5], [850, .35, .4, .6, 7], [1500, .5, .1, .85, 11], [2600, .8, .05, .5, 9]], hum: [[87.3, .22, 16], [130.8, .16, 16], [261.6, .18, 12], [392, .12, 12]] }                // 爐邊的暖意
    };
    function bed(name) {
      const D = BED[name], n = 524288, sr = LO, bin = sr / n, out = [new Float32Array(n), new Float32Array(n)], r = rng(hash('bed' + name));
      const add = (paint, dep, cyc) => { // dep 起伏深度、cyc 快慢；起伏用整數倍頻、隨機相位疊成，像風一樣不規則，頭尾仍無縫
        const S = spec(n); paint(S); const ch = S.out(), M = Math.round(cyc * 1.5), T = new Float32Array(4098), hs = []; for (let h = 1; h <= M * 2; h++) hs.push([h, (.4 + r()) * Math.exp(-(((h - M) / (M * .75)) ** 2)), r() * TAU]);
        const q = Math.sqrt(hs.reduce((s, x) => s + x[1] * x[1], 0) / 2); for (let i = 0; i < 4098; i++) { let v = 0; for (const [h, a, p] of hs) v += a * Math.sin(TAU * h * i / 4096 + p); T[i] = 1 - dep * (.5 - .5 * Math.tanh(v / q * .9)); }
        for (let c = 0; c < 2; c++) for (let i = 0; i < n; i++) { const u = (i / n * 4096 + c * 40) % 4096, k = u | 0; out[c][i] += ch[c][i] * (T[k] + (T[k + 1] - T[k]) * (u - k)); }
      };
      for (const [f, w, a, dep, cyc] of D.bands) add(S => { const k1 = Math.min(n / 2 - 1, f * Math.pow(2, w * 2.6) / bin) | 0, k0 = Math.max(2, f * Math.pow(2, -w * 2.6) / bin) | 0, g = a / Math.sqrt(f * w * 1.2 / bin); for (let k = k0; k < k1; k++) { const x = Math.log2(k * bin / f) / w, m = g * Math.exp(-x * x), t1 = r() * TAU, t2 = r() * TAU; S.put(k, m * Math.cos(t1), m * Math.sin(t1), m * Math.cos(t2), m * Math.sin(t2)); } }, dep, cyc);
      add(S => { for (const [f, a, c] of D.hum) { const s = Math.max(.7, f / bin * (Math.pow(2, c / 1200) - 1)), k0 = f / bin; for (let k = Math.ceil(k0 - 3 * s); k < k0 + 3 * s; k++) { const m = a / Math.sqrt(s * 1.77) * Math.exp(-.5 * ((k - k0) / s) ** 2), t1 = r() * TAU, t2 = r() * TAU; S.put(k, m * Math.cos(t1), m * Math.sin(t1), m * Math.cos(t2), m * Math.sin(t2)); } } }, .3, 3);
      return { ch: norm(out, sr, n / sr), sr, ls: 0, le: n };
    }

    /* ---------- 工作入口：Worker 與主執行緒共用 ---------- */
    function run(job, X) {
      const [k, a, b, c] = job;
      if (k === 'i') { const d = I[a], m = d.z[b], q = d.mk(mtof(m || 60), m, c || 0); if (!q.root) q.root = mtof(m || 60); return q; }
      if (k === 's') { const d = X[a], s = new Snd(d.d, hash(a + ':' + b)); d.fn(s, b); s.done(d.g || 0); const ch = d.mono ? [s.L.map((v, i) => (v + s.R[i]) * .7071)] : [s.L, s.R]; let e = s.n - 1; while (e > 999 && ch.every(c => Math.abs(c[e]) < 7e-4)) e--; if (e < s.n - 600) { e += 400; for (const c of ch) for (let i = 0; i < 400; i++) c[e - i] *= i / 400; return { ch: ch.map(c => c.slice(0, e + 1)), sr: SR }; } return { ch, sr: SR }; }   // 尾端聽不見的部分裁掉，省記憶體
      if (k === 'r') return impulse(a);
      if (k === 'b') return bed(a);
      throw new Error('未知的合成工作 ' + k);
    }
    return { SR, LO, I, Snd, run, loud, filt, mtof, hash, rng, db, clamp, lerp, curve, BED, string, steps };
  };
})(globalThis.G);
