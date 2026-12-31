/* 萬獸聖窗 — 聲音引擎：取樣庫、混音台、排程與對外 API（G.audio）
   訊號流：
     音樂聲部 → 曲子（交叉淡化）→ 音樂音量 → 壓低(duck) ┐
     音效／環境音 ─────────→ 音效音量 ────────┼→ 主音量 → 壓縮限幅 → 軟削波(-1 dBFS) → 輸出
     （以上各自有一條 wet 送往共用的教堂殘響）──────┘
   樂器與音效的波形由 dsp.js 在 Web Worker 算好；瀏覽器不給開 Worker 時自動改在主執行緒分批計算。
   用法：
     G.audio.init()                                  第一次點擊時呼叫；之前呼叫其他函式都安全，會記住想播的曲子
     G.audio.sfx('slash', { vol, rate, pan, delay })  招式特效名 fx_slash、fx_fireball… 也能直接用（見 ALIAS）
     G.audio.music('battle1', { fade: 1.5 })          同一首重複呼叫不會重頭；null＝淡出；after: 1＝等正在播的短曲（勝利）放完再換
     G.audio.intensity(0~1)                           垂直分層；沒呼叫過時各曲用自己的建議強度（見 X0）
     G.audio.ambience('crypt')、duck(.5, 1)、stop()、setVol('master'|'music'|'sfx'|'amb', 0~1)
     G.audio.preload('boss')                          選用：先在背景把樂器算好，換曲時就不必等 */
(function (G) {
  'use strict';
  const REFV = { master: .8, music: .6, sfx: .8, amb: .6 };                        // 預設推桿位置＝0 dB 基準，全部混音都以此校準
  const law = (k, v) => Math.pow(Math.max(0, Math.min(1, +v || 0)) / REFV[k], 1.5);   // 音量推桿曲線（較貼近聽感）
  const warned = {}, warn = (k, m) => { if (!warned[k]) { warned[k] = 1; console.warn(m); } };
  const DIR = () => G.audioDir || (/\/(tools|tests)\//.test((globalThis.location || {}).pathname || '') ? '../audio/' : 'audio/');   // 樂器錄音放在哪（相對於網頁）
  let decoder = null;
  const decode = buf => new Promise((ok, no) => { const c = decoder || (decoder = new OfflineAudioContext(1, 1, 44100)), p = c.decodeAudioData(buf, ok, no); if (p && p.catch) p.catch(no); });
  const MAX_MUSIC = 48, MAX_SFX = 14, LOOK = .9, TICK = 100, RAM = (globalThis.navigator && navigator.deviceMemory) || 6, MEM = RAM <= 4 ? 80e6 : RAM >= 8 ? 150e6 : 115e6;   // MEM＝波形快取上限（依裝置記憶體）

  /* ---------- 取樣庫：要什麼才算什麼，算好的留著重複使用 ----------
     工作一次全部交給 Worker，由它自己照急迫程度排隊；主執行緒正忙著畫面時，合成也不會停下來。
     急迫程度：0＝馬上要用、1＝目前的曲子、2＝背景預熱 */
  class Bank {
    constructor(opt = {}) {
      const C = this.C = G.audioCore(); this.X = G.audioSfx ? G.audioSfx(C) : {}; this.m = new Map(); this.q = [[], [], []]; this.fly = 0; this.id = 0; this.wait = new Map(); this.ids = new Map(); this.bytes = 0; this.zt = {}; this.rr = {}; this.S = G.audioSamples || {}; this.R = {}; this.pin = null; this.T = G.audioFoley || { sfx: {}, amb: {} }; this.F = {}; this.beds = {}; this.fp = null;
      for (const k in C.I) { const z = C.I[k].z; this.zt[k] = z.length < 2 ? null : Array.from({ length: 128 }, (_, m) => { let b = 0; z.forEach((x, i) => { if (Math.abs(x - m) < Math.abs(z[b] - m)) b = i; }); return b; }); }
      if (!opt.sync) try {
        const src = 'const C=(' + G.audioCore + ')(),X=(' + (G.audioSfx || (() => ({}))) + `)(C),Q=[[],[],[]],K=new MessageChannel();let on=0;
          K.port1.onmessage=()=>{const j=Q[0].shift()||Q[1].shift()||Q[2].shift();if(!j){on=0;return}try{const r=C.run(j[1],X);postMessage([j[0],r],r.ch.map(c=>c.buffer))}catch(x){postMessage([j[0],null,String(x)])}K.port2.postMessage(0)};
          onmessage=e=>{const[id,j,p]=e.data;if(j)Q[p].push([id,j]);else if(id)for(const q of Q){const i=q.findIndex(x=>x[0]===id);if(i>=0){Q[p].push(q.splice(i,1)[0]);break}}else Q[2]=Q[1].splice(0).concat(Q[2]);if(!on){on=1;K.port2.postMessage(0)}};postMessage([0])`;
        const w = this.w = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));
        const back = () => { if (!this.w) return; try { w.terminate(); } catch (e) { /* 已經停了 */ } this.w = null; this.fly = 0; for (const x of this.wait.values()) if (x.sent) { x.sent = 0; this.q[x.pri].push(x); } this.pump(); };   // Worker 開不起來：改在主執行緒算
        w.onmessage = e => { this.live = true; if (e.data[0]) this.recv(e.data); }; w.onerror = e => { if (e.preventDefault) e.preventDefault(); back(); }; setTimeout(() => { if (!this.live) back(); }, 8000);
      } catch (e) { this.w = null; }
    }
    async grab(file) { if ((globalThis.location || {}).protocol === 'file:') throw new Error('file'); const res = await fetch(DIR() + file); if (!res.ok) throw new Error(res.status); return res.arrayBuffer(); }
    /* ---- 實錄音效（audio/fx.mp3 與 amb_*.mp3，對照表是 foley.js）：載到了就用實錄，沒有就用同名的合成音 ---- */
    foley() {
      return this.fp || (this.fp = (async () => {
        try {
          const L = Object.entries(this.T.sfx); if (!L.length) return; const B = await this.grab('fx.mp3');
          await Promise.all(L.map(async ([k, seg]) => { this.F[k] = await Promise.all(seg.map(async ([at, len]) => {
            const ab = this.cut(await decode(B.slice(at, at + len)), { g: Math.SQRT2 }, {});   // 單聲道經過左右定位會小 3 dB，先補回來
            this.bytes += ab.length * 4; return { ab, d: ab.duration }; })); }));
        } catch (e) { /* 用合成音 */ }
      })());
    }
    /* 地點的實錄環境聲；沒有實錄回傳 null。st 1 載入中、2 可以用、3 拿不到 */
    bed(name) {
      const loop = this.T.amb[name]; if (!loop) return null; let r = this.beds[name]; if (r) return r;
      r = this.beds[name] = { st: 1, t: Date.now(), loop };
      r.p = (async () => { try { r.ab = await decode(await this.grab('amb_' + name + '.mp3')); this.bytes += r.ab.length * r.ab.numberOfChannels * 4; r.st = 2; } catch (e) { r.st = 3; } })();
      return r;
    }
    /* ---- 樂器錄音（audio/*.mp3，對照表是 samples.js）：背景抓回來解碼；還沒到或拿不到時由替身的合成音頂著 ---- */
    uses(def) { if (!def.xs) { const s = def.xs = new Set(); for (const k in def.parts) { const p = def.parts[k]; for (const i of [p.i, ...Object.values(p.kit || {}).map(x => x[0])]) if (this.S[i]) s.add(i); } } return [...def.xs]; }
    load(def) { return Promise.all(this.uses(def).map(i => this.record(i))); }
    settled(def) { return this.uses(def).every(i => this.R[i] && this.R[i].st > 1); }
    /* 這首曲子現在可以用哪些錄音；還沒到齊回傳 null，整組一起換比較不突兀 */
    loaded(def) { if (!this.settled(def)) return null; const o = {}; for (const i in this.R) if (this.R[i].st === 2) o[i] = 1; return o; }
    /* 抓一個樂器（一個檔只抓一次）。永遠不會丟錯誤；失敗＝st 3，之後都用替身 */
    record(i, def) {
      if (def) { this.uses(def); def.xs.add(i); }
      let r = this.R[i]; if (r && r.st) return r.p;
      r = this.R[i] = { st: 1, u: Date.now(), b: 0, keys: [], z: [], zs: [] };
      return (r.p = (async () => {
        try {
          const D = this.S[i], B = await this.grab(i + '.mp3'), seg = await Promise.all(D.seg.map(async s => this.cut(await decode(B.slice(s.at, s.at + s.len)), s, D)));
          r.zs = [...new Set(D.seg.map(s => s.z))]; r.z = r.zs.map(() => []);
          seg.forEach((ab, n) => { const s = D.seg[n], zi = r.zs.indexOf(s.z), k = 'x:' + i + ':' + zi + ':' + s.v, e = { ab, root: this.C.mtof(s.root), loop: !!s.le, ls: s.ls || 0, le: s.le || 0, d: ab.duration, u: r.u, b: ab.length * ab.numberOfChannels * 4 }; this.m.set(k, e); r.keys.push(k); r.z[zi].push(e); r.b += e.b; });
          r.st = 2; this.bytes += r.b; this.trim();
        } catch (e) { r.st = 3; }
      })());
    }
    /* 解碼後乘回音量；沒有循環的短音裁掉 MP3 開頭的空白（最多 60 毫秒，前面留 3 毫秒） */
    cut(ab, s, D) {
      if (s.g !== 1) for (let c = 0; c < ab.numberOfChannels; c++) { const a = ab.getChannelData(c); for (let k = 0; k < a.length; k++) a[k] *= s.g; }
      if (s.le || D.keep) return ab;
      const a = ab.getChannelData(0), sr = ab.sampleRate; let k = 0; while (k < sr * .06 && Math.abs(a[k]) < .004) k++; k = Math.max(0, k - Math.round(sr * .003)); if (!k) return ab;
      const n = new AudioBuffer({ numberOfChannels: ab.numberOfChannels, length: ab.length - k, sampleRate: sr }); for (let c = 0; c < ab.numberOfChannels; c++) n.copyToChannel(ab.getChannelData(c).subarray(k), c); return n;
    }
    /* 快取超過上限：丟掉一陣子沒用到的；正在播的曲子用的錄音不丟 */
    trim() {
      if (this.bytes <= MEM) return; const now = Date.now(), keep = new Set(this.pin ? this.uses(this.pin) : []);
      const old = [...this.m].filter(([q, x]) => (q[0] === 'i' || q[0] === 's' && !/:0$/.test(q)) && now - x.u > 45000).map(([q, x]) => ({ u: x.u, b: x.b, go: () => this.m.delete(q) }));
      for (const i in this.R) { const r = this.R[i]; if (r.st === 2 && !keep.has(i) && now - r.u > 45000) old.push({ u: r.u, b: r.b, go: () => { for (const k of r.keys) this.m.delete(k); delete this.R[i]; } }); }
      for (const x of old.sort((a, b) => a.u - b.u)) { if (this.bytes < MEM * .8) break; x.go(); this.bytes -= x.b; }
    }
    info(i) { const r = this.R[i]; return this.S[i] ? { z: r.zs, a: this.S[i].a, r: this.S[i].r, ring: this.S[i].ring } : this.C.I[i]; }
    zone(i, m) { const t = this.zt[i]; return t ? t[Math.max(0, Math.min(127, Math.round(m)))] : 0; }
    want(i, m, pri = 1) { if (this.S[i]) { this.record(i); return; } const z = this.zone(i, m), k = 'i:' + i + ':' + z + ':0', h = this.m.get(k); if (h) { h.u = Date.now(); return; } const w = this.wait.get(k); if (w && w.pri <= pri) return; const n = this.C.I[i].v || 1; for (let v = 0; v < n; v++) this.need(['i', i, z, v], pri); }
    has(i, m) { if (this.S[i]) return !!this.R[i] && this.R[i].st === 2; return this.m.has('i:' + i + ':' + this.zone(i, m) + ':0'); }
    /* 取樂器取樣；多變體的打擊樂輪替使用 */
    inst(i, m) {
      if (this.S[i]) { const r = this.R[i]; if (!r || r.st !== 2) return null; r.u = Date.now(); let b = 0; r.zs.forEach((x, n) => { if (Math.abs(x - m) < Math.abs(r.zs[b] - m)) b = n; }); const L = r.z[b], k = i + ':' + b; return L[this.rr[k] = ((this.rr[k] || 0) + 1) % L.length]; }
      const z = this.zone(i, m), n = this.C.I[i].v || 1; let v = 0; if (n > 1) { v = this.rr[i] = ((this.rr[i] || 0) + 1) % n; } const e = this.m.get('i:' + i + ':' + z + ':' + v) || (v ? this.m.get('i:' + i + ':' + z + ':0') : null); if (e) e.u = Date.now(); return e; }
    get(j) { const e = this.m.get(j.join(':')); if (e) e.u = Date.now(); return e; }
    /* 請求一個合成工作；已經在排隊的會視需要往前插 */
    need(j, pri = 1) {
      const k = j.join(':'), h = this.m.get(k); if (h) return Promise.resolve(h);
      let w = this.wait.get(k); if (w) { if (pri < w.pri) { if (!w.sent) { const q = this.q[w.pri], i = q.indexOf(w); if (i >= 0) q.splice(i, 1); this.q[pri].push(w); } else if (this.w) this.w.postMessage([w.id, null, pri]); w.pri = pri; } return w.p; }
      w = { k, j, pri, id: ++this.id }; w.p = new Promise(r => { w.r = r; }); this.wait.set(k, w); this.ids.set(w.id, w); this.q[pri].push(w); this.pump(); return w.p;
    }
    /* 換曲時：上一首還沒算完的樂器退到背景，讓新曲子先算 */
    calm() { for (const w of this.wait.values()) if (w.pri === 1) w.pri = 2; this.q[2] = this.q[1].splice(0).concat(this.q[2]); if (this.w) this.w.postMessage([0]); }
    pump() {
      if (this.w) { for (const q of this.q) for (const w of q.splice(0)) { w.sent = 1; this.w.postMessage([w.id, w.j, w.pri]); } return; }
      while (this.fly < 1) {
        const w = this.q[0].shift() || this.q[1].shift() || this.q[2].shift(); if (!w) return; w.sent = 1; this.fly++;
        const go = () => { let r = null; try { r = this.C.run(w.j, this.X); } catch (e) { warn(w.k, '聲音合成失敗 ' + w.k + ' ' + e); } this.recv([w.id, r]); };
        if (w.pri < 2) setTimeout(go, 0); else if (globalThis.requestIdleCallback) requestIdleCallback(go, { timeout: 3000 }); else setTimeout(go, 60);
      }
    }
    recv([id, r, err]) {
      this.fly = Math.max(0, this.fly - 1); const w = this.ids.get(id);
      if (w) { this.ids.delete(id); this.wait.delete(w.k); if (r) w.r(this.store(w.k, r)); else { warn(w.k, '聲音合成失敗 ' + w.k + ' ' + (err || '')); w.r(null); } } if (!this.w) this.pump();
    }
    store(k, r) {
      const n = r.ch[0].length, ab = new AudioBuffer({ numberOfChannels: r.ch.length, length: n, sampleRate: r.sr }); r.ch.forEach((c, i) => ab.copyToChannel(c, i));
      const e = { ab, root: r.root, loop: !!r.le, ls: (r.ls || 0) / r.sr, le: (r.le || 0) / r.sr, d: n / r.sr, u: Date.now(), b: n * r.ch.length * 4 }; this.m.set(k, e); this.bytes += e.b;
      this.trim();
      return e;
    }
    settle() { return Promise.all([...this.wait.values()].map(w => w.p)); }
  }

  /* ---------- 混音台：即時與離線共用，指定 context 與輸出節點即可 ---------- */
  class Rig {
    constructor(ctx, dest, bank, vol) {
      this.ctx = ctx; this.bank = bank; this.vs = []; this.miss = 0; this.space = 1; this.lastV = {}; this.lastT = {}; this.r = Math.random; this.duckEnd = 0; this.duckV = 0; this.drop = 0; this.cuts = 0; this.top_ = 0; this.foley = true;
      const g = v => this.gain(v), m = this.master = g(law('master', vol.master)), c = ctx.createDynamicsCompressor(), post = g(.871 * .5), cl = ctx.createWaveShaper();
      c.threshold.value = -3; c.knee.value = 3; c.ratio.value = 20; c.attack.value = .002; c.release.value = .12;   // 瀏覽器會自動補償約 +1.2 dB，post 再扣回來
      const N = 4097, cv = new Float32Array(N), A = .66, B = .23; for (let i = 0; i < N; i++) { const x = (i / (N - 1) * 2 - 1) * 2, a = Math.abs(x); cv[i] = a < A ? x : Math.sign(x) * (A + B * Math.tanh((a - A) / B)); } cl.curve = cv;
      this.top = g(1); m.connect(this.top); this.top.connect(c); c.connect(post); post.connect(cl); cl.connect(dest); this.outNode = cl;
      this.rev = ctx.createConvolver(); this.rev.normalize = false; this.revIn = g(1); this.revOut = g(1); this.revIn.connect(this.rev); this.rev.connect(this.revOut); this.revOut.connect(m);
      const bus = v => { const b = { dry: g(1), wet: g(1), v1: g(v), v2: g(v) }; b.dry.connect(b.v1); b.wet.connect(b.v2); return b; };
      this.amb = g(law('amb', vol.amb == null ? .6 : vol.amb)); this.mus = bus(law('music', vol.music)); this.sfxB = bus(law('sfx', vol.sfx)); this.dk = [g(1), g(1)];
      const air = ctx.createBiquadFilter(); air.type = 'highshelf'; air.frequency.value = 2600; air.gain.value = 2.5; this.mus.v1.connect(air); air.connect(this.dk[0]); this.mus.v2.connect(this.dk[1]); this.dk[0].connect(m); this.dk[1].connect(this.revIn); this.sfxB.v1.connect(m); this.sfxB.v2.connect(this.revIn); this.amb.connect(this.sfxB.dry);
    }
    gain(v) { const n = this.ctx.createGain(); n.gain.value = v; return n; }
    pan(v) { if (!this.ctx.createStereoPanner) return this.gain(1); const n = this.ctx.createStereoPanner(); n.pan.value = v; return n; }
    setIR(e) { if (e) this.rev.buffer = e.ab; }
    setVol(k, v, now) { const L = k === 'master' ? [this.master] : k === 'music' ? [this.mus.v1, this.mus.v2] : k === 'amb' ? [this.amb] : [this.sfxB.v1, this.sfxB.v2]; if (k === 'amb') this.ambK = law(k, v); for (const n of L) n.gain.setTargetAtTime(law(k, v), now, .05); }
    duck(a, s, now) {
      a = Math.max(0, Math.min(1, a)); if (now < this.duckEnd && a < this.duckV) return; this.duckEnd = now + s; this.duckV = a;
      for (const n of this.dk) { const g = n.gain; if (g.cancelAndHoldAtTime) g.cancelAndHoldAtTime(now); else { g.cancelScheduledValues(now); g.setValueAtTime(g.value, now); } g.setTargetAtTime(1 - a, now, .045); g.setTargetAtTime(1, now + s, .35); }
    }
    /* 同一時間點正在發聲的數量（離線也適用，所以用時間計算而不是 onended） */
    count(k, t) { let n = 0; const v = this.vs; for (let i = v.length - 1; i >= 0; i--) { const x = v[i]; if (x.b < t - 1.2) { v[i] = v[v.length - 1]; v.pop(); } else if (x.k === k && x.a <= t && x.b > t) n++; } return n; }
    /* 播一個樂器音 */
    voice(dest, e, t, pl) {
      const b = this.bank, i = b.S[e.i] && !b.has(e.i) ? b.S[e.i].alt : e.i, q = b.inst(i, e.m); if (!q) { this.miss++; b.want(i, e.m, 0); return; } const D = b.info(i);
      const P = e.p0 || {}, pr = P.pr == null ? 1 : P.pr, n = this.count('m', t); if (n >= MAX_MUSIC && !this.steal(t, pr)) { this.drop++; return; } this.top_ = Math.max(this.top_, Math.min(MAX_MUSIC, n + 1));
      const c = this.ctx, s = c.createBufferSource(), g = c.createGain(), dr = D.z.length < 2, det = (this.r() - .5) * (dr ? .5 : .05), rate = this.bank.C.mtof((dr ? 60 : 0) + e.m + det) / q.root, G0 = g.gain, v = e.v;
      s.buffer = q.ab; s.playbackRate.value = rate; let end, node = s, E = null;
      const cut = e.cut || P.cut; if (cut) { // 每個音自己的亮度包絡（銅管漸強、弦樂運弓、撥弦力度）
        const f = c.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = .5; const F = f.frequency, k = .55 + .45 * Math.min(1.2, v); try { F.automationRate = 'k-rate'; } catch (x) { /* 舊瀏覽器維持 a-rate */ } F.setValueAtTime(cut[0] * k, t); if (cut.length > 1) { F.exponentialRampToValueAtTime(cut[1] * k, t + Math.min(e.d * .7, cut[3] || .12)); F.exponentialRampToValueAtTime(cut[2] * k, t + Math.max(e.d, .2)); } s.connect(f); node = f;
      }
      node.connect(g); g.connect(dest);
      if (q.loop) {
        const a = Math.max(.004, Math.min(P.a == null ? D.a : P.a, e.d * .7)), r = P.r == null ? D.r : P.r, t1 = t + Math.max(e.d, a + .01), sw = e.sw; s.loop = true; s.loopStart = q.ls; s.loopEnd = q.le; G0.setValueAtTime(0, t);
        if (sw) { const tm = t + (t1 - t) * .55; G0.linearRampToValueAtTime(v * .5, t + a); if (tm > t + a) G0.linearRampToValueAtTime(v, tm); E = [[t1, v * .62], [t1 + r * .4, v * .2]]; }
        else { G0.linearRampToValueAtTime(v, t + a); E = [[t1, v * (P.sus || .88)], [t1 + r * .38, v * .26]]; }
        end = t1 + r; E.push([end, 0]); for (const [x, y] of E) G0.linearRampToValueAtTime(y, x); s.start(t, q.ls ? 0 : this.r() * q.le * .98); s.stop(end + .01);
      } else {
        const L = q.d / rate, ring = P.ring == null ? D.ring : P.ring; end = t + L; G0.setValueAtTime(v, t);
        if (ring != null || P.damp) { const x = t + Math.max(.03, P.damp ? e.d : ring), r = P.r == null ? D.r : P.r; if (x + r < end) { end = x + r; E = [[x, v], [x + r * .4, v * .25], [end, 0]]; G0.setValueAtTime(v, x); for (let k = 1; k < 3; k++) G0.linearRampToValueAtTime(E[k][1], E[k][0]); } } s.start(t); if (E) s.stop(end + .01);
      }
      this.vs.push({ a: t, b: end, k: 'm', g: G0, s, v, pr, E, lp: q.loop, o: pl }); s.onended = () => { s.disconnect(); if (node !== s) node.disconnect(); g.disconnect(); };
    }
    /* 發聲數已滿：挑一個正在釋音（或早已敲響）的舊音，30 毫秒收掉，把位子讓給新的音 */
    steal(t, pr) {
      let y = null, bc = 1e9, bv = 0;
      for (const x of this.vs) {
        if (x.k !== 'm' || x.cut || x.a > t - .05 || x.b < t + .04) continue; let c, v = x.v; const E = x.E;
        if (E && E[0][0] <= t) { const i = E[1][0] <= t ? 1 : 0, u = (t - E[i][0]) / (E[i + 1][0] - E[i][0]); v = E[i][1] + (E[i + 1][1] - E[i][1]) * u; c = v; } else if (x.lp || x.pr > pr) continue; else c = 2 + x.pr + x.v - (t - x.a);
        if (c < bc) { bc = c; y = x; bv = v; }
      }
      if (!y) return false; const G0 = y.g; G0.cancelScheduledValues(t); if (y.E && y.E[0][0] <= t) G0.linearRampToValueAtTime(bv, t); else G0.setValueAtTime(bv, t); G0.linearRampToValueAtTime(0, t + .03); try { y.s.stop(t + .04); } catch (e) { /* 已結束 */ } y.cut = 1; y.b = t; this.cuts++; return true;
    }
    /* 曲子收掉時，把它還沒播完的聲部一併停下 */
    release(o) { for (const x of this.vs) if (x.o === o) { x.b = 0; try { x.s.stop(); } catch (e) { /* 已結束 */ } } }
    /* 收回某首曲子已經排好、但時間 t 之後才要開始的音 */
    unplay(o, t) { for (const x of this.vs) if (x.o === o && x.a >= t - .002) { x.b = 0; x.cut = 1; try { x.s.stop(); } catch (e) { /* 已結束 */ } } }
    /* 播一個音效；t＝開始時間 */
    sfx(name, o, t) {
      const X = this.bank.X, D = X[name], R = this.foley && this.bank.F[name], n = R ? R.length : D.v || 3; let v = Math.floor(this.r() * n); if (n > 1 && v === this.lastV[name]) v = (v + 1) % n;
      let q = R ? R[v] : this.bank.get(['s', name, v]); if (!q) { this.bank.need(['s', name, v], 0); for (let k = 0; k < n && !q; k++) { q = this.bank.get(['s', name, k]); if (q) v = k; } }   // 新變體還沒算好就先用現成的
      if (!q) return false; this.lastV[name] = v;
      const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = this.gain(0), p = this.pan(Math.max(-1, Math.min(1, o.pan || 0))), w = this.gain((D.w == null ? .2 : D.w) * this.space), jt = D.jit == null ? .03 : D.jit, rate = Math.max(.25, Math.min(4, (o.rate || 1) * (1 + (this.r() * 2 - 1) * jt)));
      s.buffer = q.ab; s.playbackRate.value = rate; f.type = 'highshelf'; f.frequency.value = 3200; f.gain.value = (this.r() * 2 - 1) * 2; const vol = Math.max(0, Math.min(2, o.vol == null ? 1 : o.vol)) * (1 - this.r() * .1);
      g.gain.setValueAtTime(vol, t); s.connect(f); f.connect(g); g.connect(p); p.connect(this.sfxB.dry); p.connect(w); w.connect(this.sfxB.wet); s.start(t);
      const x = { a: t, b: t + q.d / rate, k: 's', g, s }; this.vs.push(x);
      if (this.count('s', t) > MAX_SFX) { let y = null; for (const z of this.vs) if (z.k === 's' && z !== x && !z.cut && z.b > t && (!y || z.a < y.a)) y = z; if (y) { y.cut = 1; y.b = t + .06; y.g.gain.setTargetAtTime(0, t, .012); try { y.s.stop(t + .08); } catch (e) { /* 已結束 */ } } }
      s.onended = () => { s.disconnect(); f.disconnect(); g.disconnect(); p.disconnect(); w.disconnect(); }; if (D.dk && !o.quiet) this.duck(D.dk[0], D.dk[1], t); return true;
    }
  }

  /* ---------- 環境音層：無縫噪音床＋隨機點綴 ----------
     g 床音量、sp 音效殘響倍率（空間感）、ev [[音效, 平均間隔秒, 音量, 左右寬度], …] */
  const AMB = {
    crypt: { g: .205, sp: 1, ev: [['_drip', 3.2, .29, .8], ['_stone', 13, .21, .9], ['_moan', 21, .17, .7]] },
    fungal: { g: .178, sp: 1, ev: [['_drip', 1.7, .25, .9], ['_spore', 3.8, .23, .9], ['_gurgle', 9, .22, .7]] },
    foundry: { g: .228, sp: .75, ev: [['_clank', 5.5, .19, .9], ['_steam', 9, .19, .8], ['_ember', 2.2, .19, .8]] },
    frost: { g: .228, sp: 1.25, ev: [['_ice', 5.5, .22, .9], ['_chime', 11, .13, .8], ['_gust', 14, .19, .6]] },
    cathedral: { g: .205, sp: 1.4, ev: [['_whisper', 11, .17, .9], ['_farbell', 26, .2, .5], ['_stone', 15, .18, .9]] },
    garden: { g: .235, sp: .5, ev: [['_leaf', 4, .22, .9], ['_insect', 5, .18, .9], ['_heart', 10, .2, .1]] },
    sanctum: { g: .205, sp: .8, ev: [['_ember', 1.4, .2, .35], ['_chime', 13, .13, .7]] }
  };
  class Amb {
    constructor(rig, name, seed) { this.rig = rig; this.name = name; this.D = AMB[name]; this.r = new G.RNG(G.hash('amb' + name + (seed || 0))); this.g = rig.gain(0); this.g.connect(rig.amb); this.nx = this.D.ev.map(e => this.r.range(.3, 1) * e[1]); this.t0 = null; rig.bank.need(['b', name], 1); this.rec = rig.foley ? rig.bank.bed(name) : null; this.real = false; for (const e of this.D.ev) { const x = rig.bank.X[e[0]]; if (x) for (let v = 0; v < (x.v || 3); v++) rig.bank.need(['s', e[0], v], 2); } }
    advance(now, to) {
      if (this.out) return;
      if (this.t0 == null) {
        const R = this.rec; if (R && R.st === 1 && Date.now() - R.t < 2500) return;   // 實錄快到了就等一下
        this.real = !!R && R.st === 2; const b = this.real ? R : this.rig.bank.get(['b', this.name]); if (!b) return;
        this.t0 = now; const s = this.s = this.rig.ctx.createBufferSource(); s.buffer = b.ab; s.loop = true; if (this.real) [s.loopStart, s.loopEnd] = R.loop; s.connect(this.g); this.g.gain.setValueAtTime(0, now); this.g.gain.linearRampToValueAtTime(this.real ? 1 : this.D.g, now + 2.5);
        s.start(now, this.real ? R.loop[0] + this.r.next() * (R.loop[1] - R.loop[0]) * .9 : this.r.next() * b.d * .9);
      }
      if (this.real) return;   // 實錄裡本來就有水滴、風聲這些細節，不再疊合成的點綴
      this.D.ev.forEach((e, i) => { while (this.t0 + this.nx[i] < to) { const t = Math.max(now, this.t0 + this.nx[i]); if (this.rig.bank.X[e[0]]) this.rig.sfx(e[0], { vol: e[2] * this.r.range(.55, 1.1) * (this.rig.ambK == null ? 1 : this.rig.ambK), pan: this.r.range(-e[3], e[3]), rate: this.r.range(.88, 1.12) }, t); this.nx[i] += e[1] * (.35 + 1.3 * this.r.next()); } });
    }
    fadeOut(now, d) { this.out = now + d; const g = this.g.gain; if (g.cancelAndHoldAtTime) g.cancelAndHoldAtTime(now); else { g.cancelScheduledValues(now); g.setValueAtTime(g.value, now); } g.linearRampToValueAtTime(0, now + d); if (this.s) this.s.stop(now + d + .05); }
    dispose() { if (this.s) this.s.disconnect(); this.g.disconnect(); }
  }

  /* ---------- 戰鬥的受傷聲：誰挨打、被什麼持續傷害、上了什麼狀態，聽得出來 ---------- */
  const PITCH = { barbarian: .84, paladin: .9, fighter: .93, cleric: .99, warlock: 1, monk: 1.06, wizard: 1.09, bard: 1.14, rogue: 1.18 };   // 英雄受傷聲的音高
  const DOT = { fire: 'dot_fire', poison: 'dot_poison', slash: 'dot_bleed', cold: 'dot_cold' };
  G.ST_SOUND = { burn: 'dot_fire', poison: 'dot_poison', bleed: 'dot_bleed', chill: 'dot_cold', stun: 'stun', soulfire: 'soul_light' };
  const CHOP_PEAK = .14;   // chop_swing 最響的地方在開頭後幾秒：提早這麼多播，風聲最大時剛好砍到
  /* 戰鬥事件本身就該有聲音的（骨手、靈魂之火熄掉、燈火被扣；抓住骰子和起來由 bonehand.js 在動作那一刻叫）：事件 → [音效, 選項] */
  const EVENT = {
    summon: e => e.hand && ['hand_rise'], handBreak: () => ['hand_break'], handOpen: () => ['hand_open'], handFall: () => ['hand_break', { rate: .82, vol: .7 }],
    light: e => e.n < 0 && ['lamp_drain'], status: e => e.id === 'soulfire' && !e.n && !e.v && ['soul_out']   // 被治療熄掉是 n:0；自己燒完是 n:-1，不出聲
  };

  /* ---------- 別名：畫面程式用的簡稱與招式特效名（fx_…）→ [音效, 播放速度] ---------- */
  const ALIAS = {
    shield: 'guard', shatter: 'glass_shatter', crack: 'glass_crack', hover: 'ui_hover', click: 'ui_click', back: 'ui_back', open: 'ui_open', close: 'ui_close', error: 'ui_error', ok: 'ui_confirm', confirm: 'ui_confirm',
    fx_axe: ['heavy', 1.12], fx_impact: 'blunt', fx_kick: ['punch', .88], fx_flurry: ['punch', 1.15], fx_knife: ['stab', 1.15], fx_fan: ['stab', 1.25], fx_missile: 'arcane', fx_eldritch: ['shadow', 1.15], fx_fireball: ['fire', .85], fx_frost: 'ice', fx_nova: 'freeze', fx_chain: 'bolt', fx_beam: ['holy', 1.12], fx_prism: ['arcane', 1.2],
    fx_breath: ['fire', .78], fx_wave: ['sweep', .8], fx_smite: ['holy', .88], fx_ward: 'guard', fx_haste: ['buff', 1.2], fx_dice: 'die_change', fx_mark: ['debuff', 1.2], fx_rage: ['roar', 1.1], fx_dark: 'shadow', fx_blood: ['drain', 1.2], fx_smoke: ['whoosh', .7], fx_dust: ['whoosh', .85], fx_sound: ['song', .85], fx_sleep: 'mind',
    fx_shatter: 'glass_shatter', fx_glass: ['glass_crack', .9], fx_mirror: ['arcane', .85], fx_stone: ['blunt', .85], fx_web: 'trap_web', fx_coins: 'coin', fx_petal: ['throw', 1.12], fx_crow: ['foe_shriek', 1.25], fx_spirits: 'mystery'
  };
  const real = n => { if (bank.X[n]) return [n, 1]; let a = ALIAS[n]; if (!a && /^fx_/.test(n)) a = n.slice(3); if (typeof a === 'string') a = [a, 1]; return a && bank.X[a[0]] ? a : null; };

  /* ---------- 對外 API ---------- */
  let ctx = null, rig = null, bank = null, timer = 0, cur = null, then = null, amb = null, X = null, wantM = null, wantA = null, wantFade = 1.5, visHooked = false, ambV = .6, born = 0; const old = [], mem = {}, late = [], seed = Date.now() & 0xffff;
  const T = () => G.audioMusic.tracks, now = () => ctx.currentTime, hidden = () => typeof document !== 'undefined' && document.hidden;
  const getBank = () => bank || (bank = new Bank());
  /* 啟動前也能先作曲、先把取樣算好：用不會發聲的假混音台 */
  const stub = new Proxy(function () { }, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : stub, apply: () => stub, set: () => true });
  const dry = (b, pri) => ({ ctx: stub, gain: () => stub, pan: () => stub, mus: { dry: stub, wet: stub }, bank: pri == null ? b : { want: (i, m) => b.want(i, m, pri), record: (i, d) => b.record(i, d) } });
  const preload = (id, pri = 2) => { if (!T()[id]) return; getBank().load(T()[id]); const m = mem[id]; new G.audioMusic.Player(dry(getBank(), pri), id, { seed, pass: m ? m.pass : 0, sec: m ? m.sec : 0 }); };

  /* 遊戲還沒呼叫過 intensity() 之前，各曲先用自己的建議強度 */
  const X0 = { title: .6, battle1: .6, battle2: .65, battle3: .7, cryptBattle: .6, fungalBattle: .6, king: .8, mother: .8, elite: .75, boss: .8, finalboss: .9, victory: .7, victory2: .7, victory3: .7, victoryBoss: .8 }, level = id => X == null ? X0[id] || .45 : X;
  function startTrack(id, fade) {
    const D = T()[id], m = mem[id], o = { seed, intensity: level(id), pass: 0, sec: 0 };
    if (m && D.loop !== false) { if (D.fresh) o.pass = m.pass + 1; else { o.pass = m.pass; o.sec = m.sec; } }                       // 戰鬥曲每次換一種編曲；探索曲從上次的段落接續
    bank.calm(); bank.pin = D; bank.load(D); const p = cur = new G.audioMusic.Player(rig, id, o); cur.fadeT = fade; cur.asked = performance.now(); cur.o = o;
    if (D.turn) setTimeout(() => { if (cur && cur.id === id) new G.audioMusic.Player(dry(getBank(), 2), id, { seed, pass: o.pass, turned: 1 }).compose(9); }, 2000);   // 後半用到的音先算好，變身時不必等
    if (NEXT[id] && RAM > 4) setTimeout(() => { if (cur && cur.id === p.id) preload(NEXT[id] === 'victory' ? G.audioMusic.win() : NEXT[id]); }, 5000);
  }
  /* 接下來多半會用到的曲子：播放中先在背景把樂器算好，切換時就不必等 */
  const NEXT = { title: 'sanctum', crypt: 'cryptBattle', fungal: 'fungalBattle', foundry: 'battle2', frost: 'battle2', cathedral: 'battle3', garden: 'battle3', battle1: 'victory', battle2: 'victory', battle3: 'victory', cryptBattle: 'victory', fungalBattle: 'victory', king: 'victoryBoss', mother: 'victoryBoss', elite: 'victory', boss: 'victoryBoss', finalboss: 'victoryBoss' };
  /* 換曲時舊曲會先撐著，等新曲的樂器備妥（最多 1.5 秒）才開始交叉淡化，中間不會空掉 */
  const letGo = fade => { for (const p of old) if (p.out == null) p.fadeOut(now(), fade || p.fd); };
  function tick() {
    if (!ctx) return; const t = now(), to = t + LOOK;
    if (cur) {
      if (cur.t0 == null && !cur.use && bank.settled(cur.def)) { const c = cur; c.dispose(); cur = new G.audioMusic.Player(rig, c.id, c.o); cur.fadeT = c.fadeT; cur.asked = c.asked; cur.o = c.o; cur.ask = c.ask; }   // 開播前錄音到齊了：用錄音重新作曲
      if (cur.t0 == null && (cur.use && cur.ready() || performance.now() - cur.asked > 2500)) { const q = old.length > 0, f = T()[cur.id].loop === false ? 0 : cur.fadeT * (q ? .4 : .6); cur.begin(t + (q ? .1 + Math.min(.5, cur.fadeT * .25) : .1), f); }
      cur.advance(t, to); if (cur.done) { cur.dispose(); mem[cur.id] = cur.where(); cur = null; if (then) { const n = then; then = null; startTrack(...n); } }
    }
    if (!cur || cur.t0 != null) letGo();
    for (let i = old.length - 1; i >= 0; i--) { const p = old[i]; if (p.out == null) { if (performance.now() - p.hold > 1500) p.fadeOut(t, p.fd); else p.advance(t, to); } else if (t > p.out + .1) { p.dispose(); old.splice(i, 1); } else if (p.advance && t < p.out && p.id) p.advance(t, Math.min(to, p.out)); }
    if (amb && !amb.real && amb.t0 != null && amb.rec && amb.rec.st === 2) { amb.fadeOut(t, 2); old.push(amb); amb = new Amb(rig, amb.name, seed); }   // 實錄比較晚到：換過去
    if (amb) amb.advance(t, to);
    for (let i = late.length - 1; i >= 0; i--) { const [n, o, at] = late[i]; if (t > at + .3) late.splice(i, 1); else if (rig.sfx(n, o, Math.max(t, at))) late.splice(i, 1); }
    rig.count('m', t);
  }
  const run = on => { if (on && !timer) { timer = setInterval(tick, TICK); tick(); } else if (!on && timer) { clearInterval(timer); timer = 0; } };
  /* 背景預熱：每個音效先算好第一個變體，第一次播放就不會延遲；其餘變體等真的用到才補算（省記憶體） */
  const FIRST = ['glass_crack', 'glass_shatter_big', 'ui_click', 'ui_hover', 'ui_open', 'ui_back', 'ui_confirm', 'page', 'keeper'];
  const early = () => { if (!bank) { for (const k of FIRST) if (getBank().X[k]) bank.need(['s', k, 0], 0); bank.foley(); } };          // 遊戲一開機就先備妥開場音效
  function prewarm() {   // 有實錄的不用先合成；實錄太久沒到就照舊全部備好
    Promise.race([bank.foley(), new Promise(r => setTimeout(r, 4000))]).then(() => { for (const k in bank.X) if (k[0] !== '_' && !bank.F[k]) bank.need(['s', k, 0], 2); });
  }
  function resume() { if (ctx && ctx.state !== 'running' && ctx.state !== 'closed' && !hidden()) { const p = ctx.resume(); if (p && p.catch) p.catch(() => { }); } }

  const A = G.audio = {
    on: false, vol: { master: .8, music: .6, sfx: .8 },
    init() {
      if (ctx) { resume(); return A.on; }
      const AC = globalThis.AudioContext || globalThis.webkitAudioContext; if (!AC) { warn('noctx', '這個瀏覽器不支援 WebAudio，遊戲將以靜音執行'); return false; }
      try { ctx = new AC({ latencyHint: 'interactive' }); rig = new Rig(ctx, ctx.destination, getBank(), Object.assign({ amb: ambV }, A.vol)); rig.ambK = law('amb', ambV); } catch (e) { warn('ctx', '聲音啟動失敗：' + e); ctx = null; return false; }
      A.on = true; born = performance.now(); bank.foley(); bank.need(['r', ctx.sampleRate], 0).then(e => rig.setIR(e)); resume();
      if (!visHooked && typeof document !== 'undefined') {
        visHooked = true;
        document.addEventListener('visibilitychange', () => { // 分頁隱藏：淡出後暫停整個 context（排程的音符會停在原地），回來接著播
          if (!ctx) return; const g = rig.top.gain, t = now(); g.cancelScheduledValues(t);
          if (hidden()) { run(false); g.setTargetAtTime(0, t, .02); setTimeout(() => { if (hidden() && ctx) ctx.suspend(); }, 140); } else { resume(); g.setTargetAtTime(1, t, .08); run(true); }
        });
        for (const e of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) addEventListener(e, resume, { passive: true, capture: true });   // 觸控裝置要到放開手指才算手勢
      }
      if (wantM) startTrack(wantM, wantFade); if (wantA) amb = new Amb(rig, wantA, seed); run(!hidden()); prewarm(); return true;
    },
    setVol(kind, v) { v = Math.max(0, Math.min(1, +v || 0)); if (kind === 'amb') ambV = v; else if (kind in A.vol) A.vol[kind] = v; else return; if (rig) rig.setVol(kind, v, now()); else try { early(); } catch (e) { /* 啟動後會再試一次 */ } },   // 另外多支援 'amb'（環境音，預設 .6）
    sfx(name, o = {}) {
      if (!A.on || hidden()) return; o = o || {}; const q = real(name); if (!q) { warn('s' + name, '沒有這個音效：' + name); return; } name = q[0]; if (q[1] !== 1) o = Object.assign({}, o, { rate: (o.rate || 1) * q[1] });
      if (ctx.state !== 'running' && performance.now() - born > 900) return;          // 瀏覽器還沒放行聲音時不要累積，免得一放行就全部爆出來
      const t = now() + .004 + Math.max(0, +o.delay || 0), l = rig.lastT[name]; if (l != null && Math.abs(t - l) < .028) return; rig.lastT[name] = t;     // 同一音效 28ms 內不重疊
      if (!rig.sfx(name, o, t)) late.push([name, o, t]);
    },
    /* 扣血時呼叫：e＝規則的 dmg 事件，u＝受傷的單位，side＝'hero'|'foe'，share＝這一下佔生命上限幾成 */
    damage(e, u, side, share, pan) {
      if (!(e.n > 0) || e.cost) return;
      if (e.dot) A.sfx(side === 'hero' && e.type === 'shadow' && !e.src ? 'soul_burn' : DOT[e.type] || 'dot_dark', { pan });   // 只有靈魂之火是沒有來源的暗影持續傷害
      else if (side === 'hero') A.sfx(e.crit || share > .28 ? 'hurt_big' : 'hurt', { pan, rate: PITCH[u.cls] || 1 });
    },
    /* 逐格動畫（reel.js）的出招聲：cues＝[[出招後幾秒, 音效]]，跟著動畫自己的時間走；fx＝砍中那一下換成哪個 fx_。沒有排過的動畫回傳 null */
    reel(d) { return d.id === 'chop' ? { fx: 'chop', cues: [[d.hop[0], 'chop_leap'], d.hit - d.hop[1] > .55 && [d.hop[1] + .2, 'chop_raise'], [d.hit - CHOP_PEAK, 'chop_swing'], [d.ground, 'chop_ground']].filter(Boolean) } : null; },   // 短版（同一回合再砍）落地到砍中太近，舉起來那一聲會和揮下去糊在一起，拿掉
    /* 戰場每演一個規則事件就呼叫一次 */
    event(e) { const f = EVENT[e.t], q = f && f(e); if (q) A.sfx(q[0], q[1]); },
    music(track, o = {}) {
      track = track || null; const fade = Math.max(.05, o && o.fade != null ? +o.fade : 1.5); if (track && !T()[track]) { warn('m' + track, '沒有這首曲子：' + track); return; }
      wantM = track; wantFade = fade; if (!A.on) { if (track) try { early(); preload(track, 1); if (bank.w) prewarm(); } catch (e) { /* 啟動後會再試一次 */ } return; }
      then = null; if (cur && cur.id === track) return;
      if (o && o.after && track && cur && cur.def.loop === false && !cur.done) { then = [track, fade]; preload(track); return; }   // 勝利的短曲先放完，再接下一首
      if (cur) { mem[cur.id] = cur.where(); if (cur.t0 == null) cur.dispose(); else { cur.hold = performance.now(); cur.fd = fade; old.push(cur); } cur = null; }
      if (!track) letGo(fade); else startTrack(track, fade); if (timer) tick();
    },
    /* 正在播的曲子變身（首領剩一半血）；hint＝快到一半，先鋪路。沒有寫後半的曲子不會有反應 */
    turn(hint) { if (cur) { cur[hint ? 'hint' : 'turn'](now()); if (timer) tick(); } },
    intensity(x) { X = Math.max(0, Math.min(1, +x || 0)); if (cur) cur.intensity(X, now()); },
    ambience(name) {
      name = name || null; if (name && !AMB[name]) { warn('a' + name, '沒有這個環境音：' + name); return; }
      wantA = name; if (!A.on) return; if (amb && amb.name === name) return; if (amb) { amb.fadeOut(now(), 2); old.push(amb); amb = null; }
      rig.space = name ? AMB[name].sp : 1; if (name) amb = new Amb(rig, name, seed); if (timer) tick();
    },
    duck(amount = .5, secs = 1) { if (rig) rig.duck(amount, secs, now()); },
    stop() {
      wantM = wantA = then = null; if (!rig) return; const t = now(); if (cur) { mem[cur.id] = cur.where(); if (cur.t0 == null) cur.dispose(); else { cur.fadeOut(t, .25); old.push(cur); } cur = null; } letGo(.25);
      if (amb) { amb.fadeOut(t, .3); old.push(amb); amb = null; } late.length = 0; for (const v of rig.vs) if (v.k === 's' && !v.cut) { v.cut = 1; v.g.gain.setTargetAtTime(0, t, .04); try { v.s.stop(t + .25); } catch (e) { /* 已結束 */ } }
    },
    /* ---- 以下為選用：預先準備、列出名稱、除錯、離線渲染 ---- */
    preload(id) { try { preload(id); } catch (e) { warn('p' + id, String(e)); } },
    names() { return { sfx: Object.keys(getBank().X).filter(k => k[0] !== '_'), music: Object.keys(T()), ambience: Object.keys(AMB), alias: Object.keys(ALIAS) }; },
    state() { return ctx ? { state: ctx.state, time: ctx.currentTime, track: cur && cur.id, section: cur && (cur.secs[cur.secI] || {}).name, bars: cur && cur.bars, intensity: cur ? cur.x : X, music: rig.count('m', now()), sfx: rig.count('s', now()), miss: rig.miss, drop: rig.drop, cache: bank.m.size, mb: +(bank.bytes / 1e6).toFixed(1), rec: Object.keys(bank.R).filter(i => bank.R[i].st === 2), recMb: +(Object.values(bank.R).reduce((n, r) => n + r.b, 0) / 1e6).toFixed(1), foley: Object.keys(bank.F).length, ambReal: !!(amb && amb.real), pending: bank.wait.size, worker: !!bank.w } : { state: 'off', track: wantM }; },
    tap(node) { if (rig) rig.outNode.connect(node); },
    /* 離線渲染成 AudioBuffer：{ sfx | music | ambience, secs, intensity, seed, pass, sec, xs:[[秒,強度]…], hint 第幾秒鋪路, turn 第幾秒變身, vol, solo:[聲部] } */
    async render(o) {
      const b = getBank(), sr = o.sr || 48000, n = Math.ceil(o.secs * sr), c = new OfflineAudioContext(2, n, sr), r = new Rig(c, c.destination, b, o.vol || A.vol), rnd = new G.RNG(G.hash('render' + (o.seed || 0))); r.r = () => rnd.next(); r.foley = !!o.real; if (o.real) await b.foley();   // 音效與環境聲的離線檢查預設用合成音；o.real＝用實錄
      r.setIR(await b.need(['r', sr], 0)); let p = null;
      if (o.music && !o.synth) { const d = T()[o.music], q = new G.audioMusic.Player(dry(b), o.music, { seed: o.seed || 1, pass: o.pass || 0, sec: o.sec || 0 }); while (!q.fin && q.T < o.secs + 7) q.compose(1); if (o.turn) new G.audioMusic.Player(dry(b), o.music, { seed: o.seed || 1, pass: o.pass || 0, turned: 1 }).compose(40); await b.load(d); }   // 先把這段會用到的錄音抓齊（o.synth＝只用合成音）
      if (o.sfx) { const D = b.X[o.sfx], v = o.variant || 0; await b.need(['s', o.sfx, v], 0); r.r = o.plain ? () => .5 : r.r; const get = b.get; b.get = j => get.call(b, ['s', o.sfx, v]); r.sfx(o.sfx, Object.assign({ quiet: 1 }, o.opt), o.at || .5); b.get = get; if (!D) throw new Error('沒有音效'); }
      if (o.ambience) { const a = new Amb(r, o.ambience, o.seed); if (a.rec) await a.rec.p; r.space = AMB[o.ambience].sp; await b.settle(); a.advance(0, o.secs); }
      if (o.music) {
        if (o.synth) b.loaded = () => ({});
        p = new G.audioMusic.Player(r, o.music, { seed: o.seed || 1, pass: o.pass || 0, sec: o.sec || 0, intensity: o.intensity == null ? .5 : o.intensity, log: [] });
        if (o.solo) for (const k in p.ch) if (!o.solo.includes(k)) p.ch[k].lv = 0;
        while (!p.fin && p.T < o.secs + 7) p.compose(1); await b.settle(); p.begin(.25, 0);
        const xs = (o.xs || []).slice(), go = (t, to) => { if (o.hint && t >= o.hint - .001) p.hint(t); if (o.turn && t >= o.turn - .001) p.turn(t); while (xs.length && xs[0][0] <= t + .001) p.intensity(xs.shift()[1], t); p.advance(t, to); };
        if (c.suspend) { const at = new Set(xs.map(x => x[0]).concat(o.turn || [], o.hint || [])); for (let k = .5; k < o.secs; k += .5) at.add(k); go(0, LOOK); for (const t of [...at].sort((a, b) => a - b)) if (t > .01 && t < o.secs - .01) c.suspend(t).then(() => { try { go(t, t + LOOK); } finally { c.resume(); } }); }
        else { let t = 0; for (const [at, x] of xs.slice()) { p.advance(t, at); p.intensity(x, at); t = at; } p.advance(t, o.secs); }
      }
      const t0 = performance.now(), buf = await c.startRendering(); delete b.loaded; return { buf, ms: performance.now() - t0, log: p && p.log, top: r.top_, miss: r.miss, drop: r.drop, cuts: r.cuts, len: p && p.end };
    }
  };
  A._ = { Bank, Rig, Amb, AMB, ALIAS, dry, getBank, ctx: () => ctx, rig: () => rig };
})(globalThis.G);
