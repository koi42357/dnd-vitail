/* 萬獸聖窗 — 音序器與作曲工具
   曲譜寫在 tracks.js：以「級數旋律＋和弦進行＋曲式」描述，這裡負責把每一小節展開成音符。
   作曲不看強度（intensity），強度只決定各聲部的音量與要不要真的排程，所以隨時切換都對得上拍。 */
(function (G) {
  'use strict';
  const M = G.audioMusic = { tracks: {} };

  /* ---------- 樂理 ---------- */
  const SC = M.SC = {
    major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10], harm: [0, 2, 3, 5, 7, 8, 11], dorian: [0, 2, 3, 5, 7, 9, 10], phryg: [0, 1, 3, 5, 7, 8, 10],
    lydian: [0, 2, 4, 6, 7, 9, 11], mixo: [0, 2, 4, 5, 7, 9, 10], phdom: [0, 1, 4, 5, 7, 8, 10], dharm: [0, 1, 4, 5, 7, 8, 11], hmaj: [0, 2, 4, 5, 7, 8, 11], whole: [0, 2, 4, 6, 8, 10]
  };
  const QL = {
    '': [0, 4, 7], m: [0, 3, 7], 5: [0, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], M7: [0, 4, 7, 11], mM7: [0, 3, 7, 11], dim: [0, 3, 6], dim7: [0, 3, 6, 9], h7: [0, 3, 6, 10], aug: [0, 4, 8],
    sus4: [0, 5, 7], sus2: [0, 2, 7], '7sus4': [0, 5, 7, 10], add9: [0, 4, 7, 2], madd9: [0, 3, 7, 2], 6: [0, 4, 7, 9], m6: [0, 3, 7, 9], '7b9': [0, 4, 10, 1], '7b5': [0, 4, 6, 10], '9s': [0, 4, 2, 10], 'M7s': [0, 4, 6, 11], wt: [0, 4, 8, 2]
  };
  const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, acc = s => s === '#' ? 1 : s === 'b' ? -1 : 0;
  const memo = new Map(), cached = (k, f) => { let v = memo.get(k); if (!v) memo.set(k, v = f()); return v; };
  const chord = s => cached('c' + s, () => {
    const m = /^([A-G])([#b]?)([^/]*)(?:\/([A-G])([#b]?))?$/.exec(s); if (!m || !QL[m[3]]) throw new Error('看不懂的和弦 ' + s);
    const r = (PC[m[1]] + acc(m[2]) + 12) % 12, q = QL[m[3]];
    return { s, r, b: m[4] ? (PC[m[4]] + acc(m[5]) + 12) % 12 : r, pc: q.map(x => (r + x) % 12), q };
  });
  /* 'Dm | F | Gm:1 A7:2' → 每小節 [{c, b 起拍, d 拍數}] */
  const chords = (s, m) => cached('p' + m + s, () => s.split('|').map(bar => { const t = bar.trim().split(/\s+/); let b = 0; return t.map(x => { const [n, d] = x.split(':'), e = { c: chord(n), b, d: d ? +d : m / t.length }; b += e.d; return e; }); }));
  /* 旋律：'5:2 8 | 7:1.5 6:.5 5'＝音階級數:拍數。#／b 臨時變化、'／, 升降八度、L 導音、_ 休止；字尾 t 顫音 m 波音 g 倚音 */
  const line = s => cached('l' + s, () => s.split('|').map(bar => {
    let b = 0; const o = [];
    for (const tk of bar.trim().split(/\s+/)) {
      if (!tk) continue; const m = /^([#b]*)(\d+|L|_)([',]*)([tmg]?)(?::([\d.]+))?$/.exec(tk); if (!m) throw new Error('看不懂的音符 ' + tk);
      const d = m[5] ? +m[5] : 1; let oc = 0, al = 0; for (const c of m[3]) oc += c === "'" ? 1 : -1; for (const c of m[1]) al += acc(c);
      if (m[2] !== '_') o.push({ b, d, g: m[2] === 'L' ? 0 : +m[2], L: m[2] === 'L', al, oc, x: m[4] }); b += d;
    }
    return o;
  }));
  const pitch = (n, key, sc, dg = 0) => {
    if (n.L && !dg) return key + 11 + n.oc * 12;                                   // 導音：不論調式都在主音下方半音
    const L = sc.length, g = (n.L ? 7 : n.g) - 1 + dg; return key + sc[((g % L) + L) % L] + 12 * Math.floor(g / L) + (dg ? 0 : n.al) + n.oc * 12;
  };
  /* 和弦配置：找出離上一個和弦最近的轉位（聲部進行平順） */
  function voicing(c, n, lo, hi, prev, open) {
    let best = null, bc = 1e9; const pc = c.pc.slice(); while (pc.length < n) pc.push(pc[pc.length % c.pc.length]); if (pc.length > n) pc.length = n;
    const uniq = [...new Set(pc)], mid = (lo + hi) / 2;
    for (let k = 0; k < uniq.length; k++) for (let base = lo; base < lo + 24; base++) {
      if (base % 12 !== uniq[k]) continue; const v = [base]; let i = k;
      while (v.length < n) { i++; let x = v[v.length - 1] + 1; while (x % 12 !== uniq[i % uniq.length]) x++; v.push(x); }
      if (open && n >= 3) { v[1] += 12; v.sort((a, b) => a - b); }
      if (v[v.length - 1] > hi) continue;
      let cost = Math.abs(v.reduce((a, b) => a + b, 0) / n - mid) * .35; if (prev) for (let j = 0; j < n; j++) cost += Math.abs(v[j] - (prev[j] == null ? v[j] : prev[j]));
      if (cost < bc) { bc = cost; best = v; }
    }
    return best || uniq.map(p => lo + ((p - lo % 12) + 12) % 12);
  }
  Object.assign(M, { chord, chords, line, pitch, voicing });

  /* ---------- 標題主題（聖窗動機）----------
     原形是 3/4 小調：先上跳四度、再像碎片一樣級進飄落。其他曲子用不同節奏模板與調式變形。 */
  const TH = {
    a: '5:2 8 | 7:1.5 6:.5 5 | 4:2 6 | 5:3 | 5:2 8 | 10:1.5 9:.5 8 | L:2 9 | 8:3',
    b: '7:2 10 | 9:1.5 8:.5 7 | 6:2 8 | 7:3 | 6:2 4 | 5:2 3 | 4:2 2 | 5:3',
    c: '8:1.5 7:.5 8 | 9:2 5 | 10:1.5 9:.5 8 | 9:3 | 12:2 11 | 10:1.5 9:.5 8 | 6 9 L | 8:3'
  };
  const RH = {
    '4/4': { '2,1': [3, 1], '1.5,0.5,1': [1.5, .5, 2], '1,1,1': [1, 1, 2], 3: [4] },
    half: { '2,1': [1.5, .5], '1.5,0.5,1': [.75, .25, 1], '1,1,1': [.5, .5, 1], 3: [2] },
    '7/8': { '2,1': [2, 1.5], '1.5,0.5,1': [1, 1, 1.5], '1,1,1': [1, 1, 1.5], 3: [3.5] },
    '5/8': { '2,1': [1.5, 1], '1.5,0.5,1': [1, .5, 1], '1,1,1': [1, .5, 1], 3: [2.5] }
  };
  /* 主題變形：theme('a','4/4')；half＝四四拍中把兩小節濃縮成一小節 */
  const theme = M.theme = (k, r) => {
    if (!r) return TH[k];
    const bars = TH[k].split('|').map(b => { const t = b.trim().split(/\s+/).map(x => { const [n, d] = x.split(':'); return [n, d ? +d : 1]; }), R = RH[r][t.map(x => x[1]).join(',')]; return t.map((x, i) => x[0] + ':' + R[i]).join(' '); });
    if (r !== 'half') return bars.join(' | '); const o = []; for (let i = 0; i < bars.length; i += 2) o.push(bars[i] + ' ' + bars[i + 1]); return o.join(' | ');
  };

  /* ---------- 一小節的作曲工具 ---------- */
  class Bar {
    constructor(P, S, i, T, spb) {
      this.P = P; this.S = S; this.i = i; this.n = S.n; this.T = T; this.spb = spb; this.m = S.m || P.def.m; this.sn = S.name; this.pass = P.pass; this.occ = S.occ;
      this.r = P.r; this.key = S.key == null ? P.def.key : S.key; this.sc = SC[S.sc || P.def.sc]; this.last = i === S.n - 1; this.first = i === 0;
      this.cs = S.ch ? chords(S.ch, this.m) : null; this.ch = this.cs ? this.cs[i % this.cs.length] : null;
      const D = S.dyn || [1, 1], u = S.n > 1 ? i / (S.n - 1) : 0; this.dyn = D[0] + (D[1] - D[0]) * u; this.sw = S.swing != null ? S.swing : P.def.swing || 0;
    }
    /* 搖擺：把後半拍往後推 */
    at(b) { if (this.sw) { const q = this.S.sq || 1, k = Math.floor(b / q + 1e-6), f = b / q - k, h = .5 + this.sw; b = (k + (f < .5 ? f * 2 * h : h + (f - .5) * 2 * (1 - h))) * q; } return this.T + b * this.spb; }
    chAt(b) { let c = this.ch[0]; for (const x of this.ch) if (x.b <= b + 1e-6) c = x; return c.c; }
    /* 從第 b 拍起，目前這個和弦還會持續幾拍（分解和弦在換和弦時收音，殘響才不混濁） */
    hold(b) { let e = this.ch[0]; for (const x of this.ch) if (x.b <= b + 1e-6) e = x; let d = e.b + e.d - b; if (e === this.ch[this.ch.length - 1]) for (let k = 1; k < 3; k++) { const x = this.cs[(this.i + k) % this.cs.length]; if (this.i + k < this.n && x[0].c === e.c) d += x[0].d; else break; if (x.length > 1) break; } return d; }
    next() { return this.cs[(this.i + 1) % this.cs.length][0].c; }
    /* 同一段落裡固定、換段落才換，而且不會連續選到一樣的 */
    pick(k, a) { const S = this.S; if (!S.sel) S.sel = {}; if (S.sel[k] == null) { const L = this.P.lastSel, r = this.P.r; let x = r.int(0, a.length - 1); if (a.length > 1 && x === L[k]) x = (x + r.int(1, a.length - 1)) % a.length; L[k] = x; S.sel[k] = x; } return a[S.sel[k]]; }
    /* 送出一個音：p 聲部、b 起拍、m 音高、d 拍數、v 力度 */
    note(p, b, m, d, v = 1, o) { const pt = this.P.def.parts[p]; if (!pt) throw new Error('沒有聲部 ' + p); const r = this.P.r, h = pt.hum == null ? .007 : pt.hum; this.P.emit({ t: Math.max(this.T, this.at(b) + (r.next() * 2 - 1) * h), p, m, d: d * this.spb, v: v * this.dyn * (1 + (r.next() * 2 - 1) * (pt.hv == null ? .07 : pt.hv)), ...o }); }
    /* 旋律（s 可為多行字串）；o: {o 八度, tr 移調半音, v, orn 裝飾機率, dbl 平行級數, par 平行半音, i 換樂器, leg 圓滑度, off 起始小節} */
    mel(p, s, o = {}) {
      const L = line(s), nb = L.length, i = (this.i + (o.off || 0)) % nb, r = this.P.r, orn = o.orn || 0; let ns = L[i];
      if (orn) ns = this.vary(ns, orn, L[(i + 1) % nb]);
      const ph = o.ph || 4, u0 = (i % ph) / ph;
      for (let k = 0; k < ns.length; k++) {
        const n = ns[k], m = pitch(n, this.key, this.sc) + (o.o || 0) * 12 + (o.tr || 0), u = u0 + n.b / this.m / ph, on = n.b === 0 ? 1 : n.b % 1 === 0 ? .94 : .86, v = (o.v || 1) * on * (.86 + .14 * Math.sin(Math.PI * Math.min(1, u + .12))), x = o.i ? { i: o.i } : null, d = n.d * (o.leg || .97);
        if (n.x === 't' || (o.tril && n.d >= 2 && r.chance(o.tril))) { // 顫音：由慢到快再停在本音
          const up = pitch(n, this.key, this.sc, 1) + (o.o || 0) * 12 + (o.tr || 0), st = .125 * Math.max(1, .5 / this.spb * .9), N = Math.floor(n.d * .72 / st / 2) * 2; let b = n.b; for (let q = 0; q < N; q++) { this.note(p, b, q & 1 ? m : up, st * 1.05, v * .8, x); b += st; } this.note(p, b, m, n.b + n.d - b, v * .9, x);
        } else if (n.x === 'm') { const up = pitch(n, this.key, this.sc, 1) + (o.o || 0) * 12 + (o.tr || 0), st = Math.min(.125, .07 / this.spb); this.note(p, n.b, m, st, v * .8, x); this.note(p, n.b + st, up, st, v * .75, x); this.note(p, n.b + 2 * st, m, d - 2 * st, v, x); }
        else if (n.x === 'g') { const lo = pitch(n, this.key, this.sc, -1) + (o.o || 0) * 12 + (o.tr || 0), st = Math.min(.125, .06 / this.spb); this.note(p, n.b, lo, st, v * .6, x); this.note(p, n.b + st, m, d - st, v, x); }
        else this.note(p, n.b, m, d, v, x);
        for (const q of o.dbl || []) this.note(p, n.b, pitch(n, this.key, this.sc, q) + (o.o || 0) * 12 + (o.tr || 0), d, v * (o.dv || .7), x);
        for (const q of o.par || []) this.note(p, n.b, m + q, d, v * (o.dv || .8), x);
      }
      return this;
    }
    /* 旋律變奏：長音加鄰音、三度間加經過音、切分提前 */
    vary(ns, pr, nx) {
      const r = this.P.r, o = [];
      for (let k = 0; k < ns.length; k++) {
        const n = ns[k], q = ns[k + 1] || (nx && nx[0]);
        if (!n.L && !n.x && n.d >= 1 && q && !q.L && r.chance(pr)) {
          const df = (q.g + q.oc * 7) - (n.g + n.oc * 7);
          if (Math.abs(df) === 2) { o.push({ ...n, d: n.d / 2 }, { ...n, b: n.b + n.d / 2, d: n.d / 2, g: n.g + Math.sign(df), al: 0 }); continue; }
          if (n.d >= 2) { const e = n.d >= 3 ? 1 : .5; o.push({ ...n, d: n.d - e * 2 }, { ...n, b: n.b + n.d - e * 2, d: e, g: n.g + (r.chance(.6) ? 1 : -1), al: 0 }, { ...n, b: n.b + n.d - e, d: e }); continue; }
          if (Math.abs(df) >= 3 && n.d >= 1) { o.push({ ...n, d: n.d / 2 }, { ...n, b: n.b + n.d / 2, d: n.d / 2, g: n.g + Math.sign(df) * 2, al: 0 }); continue; }
        }
        o.push(n);
      }
      return o;
    }
    /* 鋪底和弦：o {n 聲部數, lo, hi, v, sw 漸強漸弱, open 開離配置, tie 同和弦跨小節連著, det} */
    pad(p, o = {}) {
      const V = this.P.vl, n = o.n || 4, lo = o.lo || 53, hi = o.hi || 77;
      for (const e of this.ch) {
        let d = e.d;
        if (o.tie !== false && this.ch.length === 1) {
          if (!this.first && this.cs[(this.i - 1) % this.cs.length].length === 1 && this.cs[(this.i - 1) % this.cs.length][0].c === e.c && (this.i % 4)) continue;
          for (let k = 1; k < 4 - this.i % 4 && this.i + k < this.n; k++) { const x = this.cs[(this.i + k) % this.cs.length]; if (x.length === 1 && x[0].c === e.c) d += this.m; else break; }
        }
        const v = voicing(e.c, n, lo, hi, V[p], o.open); V[p] = v;
        v.forEach((m, k) => this.note(p, e.b, m, d * (o.leg || 1.04), (o.v || 1) * (k === v.length - 1 ? 1 : .86), o.sw ? { sw: o.sw } : null));
      }
      return this;
    }
    /* 持續低音：每個和弦一個長音（同和弦跨小節連著，最多四小節）；oct 加高八度（數字＝相對音量） */
    low(p, o = {}) {
      const lo = o.lo || 36;
      for (const e of this.ch) {
        let d = e.d; const solo = this.ch.length === 1, at = i => this.cs[i % this.cs.length];
        if (o.tie !== false && solo) { if (this.i % 4 && at(this.i - 1).length === 1 && at(this.i - 1)[0].c.b === e.c.b) continue; for (let k = 1; k < 4 - this.i % 4 && this.i + k < this.n; k++) { const x = at(this.i + k); if (x.length === 1 && x[0].c.b === e.c.b) d += this.m; else break; } }
        const m = lo + ((e.c.b - lo) % 12 + 12) % 12; this.note(p, e.b, m, d * (o.leg || 1.02), o.v || 1, o.sw ? { sw: o.sw } : null); if (o.oct) this.note(p, e.b, m + 12, d * (o.leg || 1.02), (o.v || 1) * (o.oct === 1 ? .7 : o.oct)); if (o.fif) this.note(p, e.b, m + 7, d * (o.leg || 1.02), (o.v || 1) * .7);
      }
      return this;
    }
    /* 和弦音階梯：從 lo 往上數的第 k 個和弦音 */
    rung(c, lo, k) { const L = c.pc.map(p => lo + ((p - lo) % 12 + 12) % 12).sort((a, b) => a - b), n = L.length; return L[((k % n) + n) % n] + 12 * Math.floor(k / n); }
    /* 分解和弦：pat '0 2 4 . 3'；st 步長（拍）；ln 音長（拍）；bass＝從低音音符起算（0 就是低音） */
    arp(p, pat, o = {}) {
      const a = cached('a' + pat, () => pat.trim().split(/\s+/).map(x => x === '.' ? null : x.split('+').map(Number))), st = o.st || .5, N = Math.round((o.to || this.m) / st), k0 = o.roll ? Math.round(this.i * this.m / st) : 0, ac = o.acc || 2;
      for (let k = Math.round((o.from || 0) / st); k < N; k++) { const x = a[(k + k0) % a.length]; if (!x || (o.drop && this.P.r.chance(o.drop))) continue; const b = k * st, c = this.chAt(b); const lo = o.bass ? o.bass + ((c.b - o.bass) % 12 + 12) % 12 : o.lo || 60, ln = Math.min(o.ln || st * 1.6, this.hold(b) + .3); for (const y of x) { let m = this.rung(c, lo, y) + (o.tr || 0); while (m > (o.hi || 96)) m -= 12; this.note(p, b, m, ln, (o.v || 1) * (k % ac === 0 ? 1 : .74), o.i ? { i: o.i } : null); } }
      return this;
    }
    /* 低音：每字元一步。r 低音 f 五度 o 八度 t 三度 s 七度 a 導向下一和弦的鄰音；- 延長 . 休止 */
    bass(p, pat, o = {}) {
      const st = o.st || .5, N = Math.round(this.m / st), lo = o.lo || 36; pat = pat.replace(/\s/g, '');
      const base = pc => lo + ((pc - lo) % 12 + 12) % 12;
      for (let k = 0; k < N; k++) {
        const x = pat[k % pat.length]; if (x === '-' || x === '.') continue; let d = 1; while (k + d < N && pat[(k + d) % pat.length] === '-') d++;
        const c = this.chAt(k * st), b = base(c.b); let m = b;
        if (x === 'o') m = b + 12; else if (x === 'f') m = b + ((c.pc[Math.min(c.pc.length - 1, 2)] - b) % 12 + 12) % 12; else if (x === 't') m = b + ((c.pc[1] - b) % 12 + 12) % 12; else if (x === 's') m = b + ((c.pc[c.pc.length - 1] - b) % 12 + 12) % 12; else if (x === 'a') { const t = base(this.next().b); m = t > b ? t - 1 : t < b ? t + 1 : t + 7 > lo + 14 ? t - 5 : t + 7; }
        this.note(p, k * st, m, d * st * (o.gate || .9), (o.v || 1) * (k === 0 ? 1.05 : k * st % 1 === 0 ? .95 : .82), o.i ? { i: o.i } : null);
      }
      return this;
    }
    /* 打擊：字元對照聲部的 kit 表；st 步長 */
    hit(p, pat, o = {}) {
      const st = o.st || .25, N = Math.round(this.m / st), K = this.P.def.parts[p].kit; pat = pat.replace(/[\s|]/g, '');
      for (let k = Math.round((o.from || 0) / st); k < N; k++) { const x = K[pat[k % pat.length]]; if (x) this.note(p, k * st, x[2] || 0, 1, x[1] * (o.v || 1), { i: x[0] }); }
      return this;
    }
    /* 鐘聲：敲目前和弦的低音 */
    toll(p, lo, b = 0, v = 1, d = 4) { const c = this.chAt(b); this.note(p, b, lo + ((c.b - lo) % 12 + 12) % 12, d, v); return this; }
    /* 換段落前的玻璃倒帶微光：結尾剛好落在小節線 */
    rise(p, v = 1, o = {}) { const d = (o.d || 2.2), e = this.T + this.m * this.spb; this.P.emit({ t: e - d, p, m: 0, d, v: v * this.dyn, i: this.P.def.parts[p].i, opt: 1 }); return this; }
    /* 回聲：把上一句旋律延遲 b 拍後在另一個聲部重說 */
    echo(p, s, b, o = {}) { const L = line(s), ns = L[(this.i + (o.off || 0)) % L.length]; for (const n of ns) this.note(p, n.b + b, pitch(n, this.key, this.sc) + (o.o || 0) * 12, n.d, (o.v || .5), o.i ? { i: o.i } : null); return this; }
  }

  /* ---------- 播放器：作曲 → 事件佇列 → 依時間排進 AudioContext ---------- */
  const TURN = .35;
  class Player {
    /* rig＝混音台；o: {seed, pass, intensity, sec 從第幾個段落開始} */
    constructor(rig, id, o = {}) {
      const def = this.def = M.tracks[id]; this.id = id; this.rig = rig; this.seed = o.seed || 0; this.pass = o.pass || 0; this.x = o.intensity == null ? .5 : o.intensity;
      this.q = []; this.T = 0; this.t0 = null; this.vl = {}; this.lastSel = {}; this.done = false; this.end = Infinity; this.secI = o.sec || 0; this.barI = 0; this.bars = 0; this.log = o.log || null; this.grid = [];
      const c = rig.ctx, g = this.g = def.gain == null ? 1 : def.gain; this.dry = rig.gain(0); this.wet = rig.gain(0); this.dry.connect(rig.mus.dry); this.wet.connect(rig.mus.wet); this.level = g;
      if (def.echo) { // 每首曲子可有一組左右交替的回聲
        const [sec, fb, lp] = def.echo, i = this.eIn = rig.gain(1), a = c.createDelay(2), b = c.createDelay(2), f = rig.gain(fb), l = c.createBiquadFilter(), pa = rig.pan(-.6), pb = rig.pan(.6); a.delayTime.value = b.delayTime.value = sec; l.type = 'lowpass'; l.frequency.value = lp; i.connect(a); a.connect(l); l.connect(b); b.connect(f); f.connect(a); l.connect(pa); b.connect(pb); pa.connect(this.dry); pb.connect(this.dry); const w = rig.gain(.35); l.connect(w); w.connect(this.wet); this.eNodes = [i, a, b, f, l, pa, pb, w];
      }
      this.ch = {};
      for (const k in def.parts) {
        const p = def.parts[k], n = this.ch[k] = { p, in: rig.gain(1), pan: rig.pan(p.pan || 0), wet: rig.gain((p.wet == null ? .3 : p.wet) * p.g) }, dry = rig.gain((p.dry == null ? 1 : p.dry) * p.g); let s = n.in;
        if (p.lp || p.hp) { const f = c.createBiquadFilter(); f.type = p.lp ? 'lowpass' : 'highpass'; f.frequency.value = p.lp || p.hp; f.Q.value = .6; s.connect(f); s = f; n.f = f; }
        s.connect(n.pan); n.pan.connect(dry); dry.connect(this.dry); n.pan.connect(n.wet); n.wet.connect(this.wet); n.dry = dry; if (p.echo && this.eIn) { n.e = rig.gain(p.echo * p.g); n.pan.connect(n.e); n.e.connect(this.eIn); }
        n.lv = this.layer(p, this.x); n.in.gain.value = n.lv;
      }
      this.newPass(); if (o.turned) this.enter(this.secs[0]); this.compose(3);
    }
    layer(p, x) { const s = (a, b, v) => { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); }; let g = p.lv ? s(p.lv - .1, p.lv + .12, x) : 1; if (p.hi != null) g *= 1 - (1 - (p.lo || 0)) * s(p.hi - .1, p.hi + .15, x); return g * (.7 + .3 * x); }
    intensity(x, now) { this.x = x; for (const k in this.ch) { const n = this.ch[k], v = this.layer(n.p, x); if (Math.abs(v - n.lv) < .004) continue; n.lv = v; n.in.gain.setTargetAtTime(v, now, .55); } }
    newPass() {
      const d = this.def; this.r = new G.RNG(G.hash(this.id + ':' + this.seed + ':' + this.pass));
      const F = this.turned ? d.turn.form : d.form, f = F[this.pass % F.length]; this.form = typeof f === 'string' ? f.trim().split(/\s+/) : f; this.secs = this.lay(this.form);
      if (this.secI >= this.secs.length) this.secI = 0;
    }
    lay(form) { const d = this.def, n = {}; return form.map(k => { if (typeof k !== 'string') return Object.assign({ name: 'turn', n: 4, occ: 0 }, k, { sel: null }); const b = d.sec[k.replace(/\*/g, '')]; if (!b) throw new Error('沒有段落 ' + k); n[k] = (n[k] || 0) + 1; return Object.assign({ name: k, n: 8, occ: n[k] - 1 }, b, { sel: null }); }); }
    /* 變身（首領剩一半血）：同一首歌換到另一半。等到下一個小節線才接，沿用當時的調和速度，所以什麼時候喊都對得上拍；最慢 TURN 秒加一小節。
       hint 是快到一半血時先鋪路：還沒播的小節改寫成帶 hint 的版本，曲譜在底下先輕輕放進後半的節奏。
       曲譜寫 turn: { form 後半的曲式, enter(目前段落) → 過門與接著的段落, lift(b, 從第幾拍) 等小節線時先墊的滾奏 } */
    cut(now) {
      const at = now - this.t0, f = () => this.grid.find(g => g.T >= at + TURN); while (!f()) this.compose(1); const g = f(), p = this.grid[this.grid.indexOf(g) - 1] || g;
      this.q = this.q.filter(e => e.t < g.T); this.rig.unplay(this, this.t0 + g.T); this.T = g.T; this.fin = false; this.grid.length = 0; return { g, p, at };
    }
    turn(now) {
      const D = this.def.turn; if (!D || this.turned) return; this.ask = 1; if (this.t0 == null) return;                         // 還沒開播：開播後的第一格再接
      const { g, p, at } = this.cut(now); this.enter(p.S);
      if (D.lift && p !== g) { const from = Math.max(0, Math.ceil((at + .08 - p.T) / p.spb * 2) / 2); if (from < p.m) D.lift(new Bar(this, p.S, p.i, p.T, p.spb), from); this.q.sort((a, b) => a.t - b.t); }
    }
    hint(now) { if (!this.def.turn || this.turned || this.hinted || this.t0 == null) return; this.hinted = 1; const { g } = this.cut(now); this.secs = g.secs.slice(g.secI).map(S => ({ ...S, hint: 1 })); this.pass = g.pass; this.secI = 0; this.barI = g.i; }
    enter(S) { this.turned = true; this.ask = 0; this.secs = this.lay(this.def.turn.enter(S)); this.secI = this.barI = 0; }
    emit(e) { if (e.d <= 0 || e.v <= 0) return; e.p0 = this.def.parts[e.p]; e.i = e.i || e.p0.i; const S = G.audioSamples, b = this.rig.bank; if (S && S[e.i]) { if (b && b.record) b.record(e.i, this.def); if (!(this.use && this.use[e.i])) e.i = S[e.i].alt; } /* 錄音還沒到就用替身的合成音 */ if (e.p0.oct) e.m += 12 * e.p0.oct; this.q.push(e); this.dirty = true; if (this.rig.bank) this.rig.bank.want(e.i, e.m); if (this.log) this.log.push(e); }
    /* 往前作曲到至少 n 小節 */
    compose(n) {
      for (let k = 0; k < n && !this.fin; k++) {
        if (this.barI === 0 && this.rig.bank && this.rig.bank.loaded) this.use = this.rig.bank.loaded(this.def) || this.use;   // 錄音只在段落開頭換上，不在樂句中間換音色
        const S = this.secs[this.secI], bpm = S.bp ? S.bp(this.barI) : S.bpm || this.def.bpm, m = S.m || this.def.m, rit = S.rit ? 1 + S.rit * Math.pow(this.barI / Math.max(1, S.n - 1), 2) : 1, spb = 60 / bpm * rit, b = new Bar(this, S, this.barI, this.T, spb);
        if (this.barI === 0 && this.log) this.log.push({ sec: S.name, t: this.T, pass: this.pass });
        this.grid.push({ T: this.T, S, i: this.barI, m, spb, secs: this.secs, secI: this.secI, pass: this.pass }); if (this.grid.length > 24) this.grid.shift(); this.def.bar(b); if (S.fn) S.fn(b);
        this.T += m * spb; this.bars++;
        if (++this.barI >= S.n) { this.barI = 0; if (++this.secI >= this.secs.length) { if (this.def.loop === false) { this.fin = true; this.end = this.T + (this.def.tail || 0); } else { this.secI = 0; this.pass++; this.newPass(); } } }
      }
      if (this.dirty) { this.q.sort((a, b) => a.t - b.t); this.dirty = false; }
    }
    /* 開頭幾小節需要的取樣是否都備妥 */
    ready(sec = 3) { const b = this.rig.bank; for (const e of this.q) { if (e.t > sec) break; if (!b.has(e.i, e.m)) return false; } return true; }
    begin(t, fade = 0) { this.t0 = t; for (const n of [this.dry, this.wet]) { const g = n.gain; g.cancelScheduledValues(0); if (fade > .02) { g.setValueAtTime(0, t); g.linearRampToValueAtTime(this.level * .7, t + fade * .5); g.linearRampToValueAtTime(this.level, t + fade); } else g.setValueAtTime(this.level, t); } }
    /* 排程到 AudioContext 時間 to；now 為目前時間（離線渲染時給 0） */
    advance(now, to) {
      if (this.t0 == null || this.done) return; if (this.ask) this.turn(now);
      while (!this.fin && this.t0 + this.T < to + 6) this.compose(1);
      while (this.q.length && this.q[0].opt && this.t0 + this.q[0].t < now) this.q.shift();
      if (this.q.length) { const lag = now + .015 - (this.t0 + this.q[0].t); if (lag > .05) this.t0 += lag; }   // 主執行緒卡住過：整首往後挪，不讓音符擠成一團
      let i = 0; for (; i < this.q.length && this.t0 + this.q[i].t < to; i++) { const e = this.q[i], n = this.ch[e.p]; if (n.lv > .02) this.rig.voice(n.in, e, Math.max(now, this.t0 + e.t), this); }
      if (i) this.q.splice(0, i);
      if (this.fin && now > this.t0 + this.end) this.done = true;
    }
    fadeOut(now, d) { this.out = now + d; for (const n of [this.dry, this.wet]) { const g = n.gain; if (g.cancelAndHoldAtTime) g.cancelAndHoldAtTime(now); else { g.cancelScheduledValues(now); g.setValueAtTime(g.value, now); } g.linearRampToValueAtTime(this.level * .3, now + d * .5); g.linearRampToValueAtTime(0, now + d); } }
    dispose() { this.done = true; this.q.length = 0; if (this.rig.release) this.rig.release(this); for (const k in this.ch) { const n = this.ch[k]; for (const x of ['in', 'f', 'pan', 'dry', 'wet', 'e']) if (n[x]) n[x].disconnect(); } if (this.eNodes) this.eNodes.forEach(x => x.disconnect()); this.dry.disconnect(); this.wet.disconnect(); }
    /* 記住唱到哪裡，下次回來從下一個段落接續 */
    where() { return { pass: this.pass, sec: this.secI, seed: this.seed }; }
  }
  M.Player = Player; M.Bar = Bar;
  M.def = (id, d) => { d.id = id; M.tracks[id] = d; return d; };
})(globalThis.G);
