/* 3D 玻璃 d20：骰盤與檢定共用同一張透明畫布，依各骰子指定的螢幕位置繪製。
   用法：const d = G.Dice.get(id, {type, face}); d.at(x, y, size); d.roll(face); G.Dice.draw() 由主迴圈呼叫。 */
(function (G) {
  'use strict';
  const PHI = (1 + Math.sqrt(5)) / 2, V = [[-1, PHI, 0], [1, PHI, 0], [-1, -PHI, 0], [1, -PHI, 0], [0, -1, PHI], [0, 1, PHI], [0, -1, -PHI], [0, 1, -PHI], [PHI, 0, -1], [PHI, 0, 1], [-PHI, 0, -1], [-PHI, 0, 1]].map(v => { const l = Math.hypot(...v); return v.map(x => x / l); });
  const FC = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  const sub = (a, b) => a.map((v, i) => v - b[i]), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], nrm = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
  const cen = FC.map(f => nrm([0, 1, 2].map(k => (V[f[0]][k] + V[f[1]][k] + V[f[2]][k]) / 3)));
  /* 對面相加為 21 */
  const num = new Array(20).fill(0); { const order = [1, 19, 7, 13, 3, 17, 9, 11, 5, 15]; let k = 0; for (let i = 0; i < 20; i++) if (!num[i]) { const o = cen.findIndex((c, j) => dot(c, cen[i]) < -.99); const n = order[k++]; num[i] = n; num[o] = 21 - n; } }
  const faceOf = n => num.indexOf(n);
  /* 四元數 */
  const qm = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]], qa = (x, a) => { const s = Math.sin(a / 2); return [x[0] * s, x[1] * s, x[2] * s, Math.cos(a / 2)]; };
  const slerp = (a, b, t) => { let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]; if (d < 0) { b = b.map(v => -v); d = -d; } if (d > .9995) { const r = a.map((v, i) => v + (b[i] - v) * t), l = Math.hypot(...r); return r.map(v => v / l); } const th = Math.acos(d), s = Math.sin(th), x = Math.sin((1 - t) * th) / s, y = Math.sin(t * th) / s; return a.map((v, i) => v * x + b[i] * y); };
  const qmat = q => { const [x, y, z, w] = q; return [1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w), 2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w), 2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y)]; };
  const m2q = m => { const [a, b, c, d, e, f, g, h, i] = m, t = a + e + i; if (t > 0) { const s = Math.sqrt(t + 1) * 2; return [(f - h) / s, (g - c) / s, (b - d) / s, s / 4]; } if (a > e && a > i) { const s = Math.sqrt(1 + a - e - i) * 2; return [s / 4, (d + b) / s, (g + c) / s, (f - h) / s]; } if (e > i) { const s = Math.sqrt(1 + e - a - i) * 2; return [(d + b) / s, s / 4, (h + f) / s, (g - c) / s]; } const s = Math.sqrt(1 + i - a - e) * 2; return [(g + c) / s, (h + f) / s, s / 4, (b - d) / s]; };
  /* 每一面的「上方」取第一個頂點方向，讓數字站直 */
  const rest = num.map((n, i) => { const c = cen[i], v = V[FC[i][0]], up = nrm(sub(v, c.map(x => x * dot(v, c)))), rt = cross(up, c); return m2q([rt[0], up[0], c[0], rt[1], up[1], c[1], rt[2], up[2], c[2]]); });
  const TILT = qm(qa([1, 0, 0], -.16), qa([0, 1, 0], .13));

  let gl = null, cv = null, P = null, vb = null, tex = null, ready = false, W = 0, H = 0, dpr = 1; const dice = new Map();
  const VS = `#version 300 es
  layout(location=0) in vec3 p;layout(location=1) in vec3 n;layout(location=2) in vec2 uv;layout(location=3) in vec3 b;uniform mat3 R;uniform vec4 box;uniform float k;out vec3 N,Q,B;out vec2 U;void main(){vec3 q=R*p;N=R*n;Q=q;U=uv;B=b;float z=3.1-q.z*k;gl_Position=vec4(box.xy+q.xy*box.zw*(3.1/z),-q.z*.4,1.);}`;
  const FS = `#version 300 es
  precision highp float;in vec3 N,Q,B;in vec2 U;out vec4 o;uniform sampler2D T;uniform vec3 c,c2,ink;uniform float back,a,glow,t,mode,dim;
  float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
  float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  void main(){vec3 n=normalize(N);float e=min(B.x,min(B.y,B.z));float lead=smoothstep(.0,.045,e);float bev=smoothstep(.04,.16,e);vec3 L=normalize(vec3(-.45,.8,.75));float df=max(0.,dot(n,L));vec3 H=normalize(L+vec3(0.,0.,1.));float sp=pow(max(0.,dot(n,H)),26.);float fr=pow(1.-abs(n.z),2.2);
  float w=vn(Q.xy*3.2+Q.z*2.+n.xy*4.);vec3 k=mix(c,c2,clamp(w*1.1-.1+Q.y*.25,0.,1.));vec3 r;
  if(back>.5){r=k*(.16+.22*w)*lead;o=vec4(r*a,a);return;}
  r=k*(.34+.62*df+.35*w*bev)+k*fr*.55+vec3(1.,.97,.9)*sp*.85+mix(k,vec3(1.),.55)*(1.-bev)*lead*(.22+.5*df);r=mix(vec3(.02,.018,.03),r,lead);
  vec4 g=texture(T,U);float s=smoothstep(.36,.6,g.r),oL=smoothstep(.12,.5,g.g);r=mix(r,vec3(.015,.012,.025),oL*.82);r=mix(r,ink*(.92+.25*df),s);r+=ink*s*glow*.6+k*glow*(.35+.3*sin(t*5.))*bev;
  if(mode>.5&&mode<1.5){float q=vn(Q.xy*9.+n.xy*3.);r=mix(r,vec3(.75,.92,1.)*(.55+.5*df),.35+.4*smoothstep(.45,.7,q));}
  if(mode>1.5&&mode<2.5){float q=vn(Q.xy*6.);r=mix(vec3(.42,.4,.36)*(.4+.7*df)*(.7+.5*q),r,s*.55);}
  if(mode>2.5&&mode<3.5){float q=vn(Q.xy*4.+vec2(0.,-t*1.6));r+=vec3(1.,.38,.06)*smoothstep(.42,.8,q)*(mode>3.2?.6:.95);}
  if(mode>3.5){r=mix(r,k*.18+.02,.72);}
  r=mix(r,vec3(dot(r,vec3(.3,.6,.1)))*.45,dim);o=vec4(r*a,a);}`;
  function init() {
    if (ready) return !!gl; ready = true; cv = document.createElement('canvas'); cv.id = 'dice'; cv.setAttribute('aria-hidden', 'true'); document.body.append(cv); gl = cv.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true }); if (!gl) return false; cv.addEventListener('webglcontextlost', e => G.gfx.lost && G.gfx.lost(e));
    const mk = (t, s) => { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(h)); return h; }; P = gl.createProgram(); gl.attachShader(P, mk(gl.VERTEX_SHADER, VS)); gl.attachShader(P, mk(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(P); P.u = {}; for (const n of ['R', 'box', 'k', 'T', 'c', 'c2', 'ink', 'back', 'a', 'glow', 't', 'mode', 'dim']) P.u[n] = gl.getUniformLocation(P, n);
    /* 數字圖集 5×5：前 20 格為數字，第 21 格是問號 */
    const N = 160, c = document.createElement('canvas'); c.width = c.height = N * 5; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height); x.textAlign = 'center'; x.textBaseline = 'middle'; const put = (i, s) => { const X = (i % 5 + .5) * N, Y = ((i / 5 | 0) + .5) * N; x.font = `900 ${s.length > 1 ? 74 : 88}px "Cinzel","Noto Serif TC",Georgia,serif`; x.save(); x.translate(X, Y + 4); x.globalCompositeOperation = 'lighter'; x.strokeStyle = '#0f0'; x.lineWidth = 13; x.lineJoin = 'round'; x.strokeText(s, 0, 0); x.fillStyle = '#f00'; x.fillText(s, 0, 0); if (s === '6' || s === '9') { x.fillStyle = '#f00'; x.fillRect(-20, 42, 40, 8); x.strokeRect(-20, 42, 40, 8); } x.restore(); }; for (let i = 0; i < 20; i++) put(i, String(i + 1)); put(20, '?');
    tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    const D = []; FC.forEach((f, i) => { const c0 = cen[i], v0 = V[f[0]], up = nrm(sub(v0, c0.map(z => z * dot(v0, c0)))), rt = cross(up, c0), mid = [0, 1, 2].map(k => (V[f[0]][k] + V[f[1]][k] + V[f[2]][k]) / 3); f.forEach((vi, j) => { const d = sub(V[vi], mid), S = .98; D.push(...V[vi], ...c0, dot(d, rt) * S, dot(d, up) * S, j === 0 ? 1 : 0, j === 1 ? 1 : 0, j === 2 ? 1 : 0, i); }); }); vb = { D, vao: gl.createVertexArray(), buf: gl.createBuffer() }; gl.bindVertexArray(vb.vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb.buf); gl.bufferData(gl.ARRAY_BUFFER, 60 * 11 * 4, gl.DYNAMIC_DRAW); let o = 0; [3, 3, 2, 3].forEach((n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 44, o * 4); o += n; }); return true;
  }
  /* 依骰面內容產生 UV（遮蔽骰全部顯示問號） */
  const geo = {}; function mesh(hide) { const k = hide ? 1 : 0; if (geo[k]) return geo[k]; const A = new Float32Array(60 * 11), D = vb.D; for (let i = 0; i < 60; i++) { const s = i * 12, f = D[s + 11], g = hide ? 20 : num[f] - 1; A.set(D.slice(s, s + 6), i * 11); A[i * 11 + 6] = (g % 5 + .5 + D[s + 6]) / 5; A[i * 11 + 7] = ((g / 5 | 0) + .5 - D[s + 7]) / 5; A.set(D.slice(s + 8, s + 11), i * 11 + 8); } return geo[k] = A; }
  const rgb = h => G.art.color.hex2rgb(h);
  const ease = t => 1 - Math.pow(1 - t, 3.2);
  class Die {
    constructor(id, o) { Object.assign(this, { id, type: 'plain', face: 20, x: 0, y: 0, s: 60, tx: null, ty: null, ts: null, alpha: 1, ta: 1, glow: 0, dim: 0, mode: 0, hide: false, spin: null, wob: Math.random() * 9, hop: 0 }, o); this.q = qm(TILT, rest[faceOf(this.face)]); this.style(); }
    style() { const T = G.has('die', this.type) ? G.get('die', this.type) : {}; this.c = rgb(T.c || '#7fb8d8'); const l = this.c[0] * .3 + this.c[1] * .59 + this.c[2] * .11, m = l > .55 ? 1 - (l - .55) * .95 : 1; this.c = this.c.map((v, i) => v * m * [.94, .98, 1.06][i]); this.c2 = this.c.map(v => Math.min(1, v * 1.35 + .06)); this.ink = rgb(T.ink || '#fff6dc'); }
    at(x, y, s, now) { if (now || this.tx == null) { this.x = x; this.y = y; this.s = s; } this.tx = x; this.ty = y; this.ts = s; return this; }
    set(face) { this.face = face; this.q0 = this.q; this.q1 = qm(TILT, rest[faceOf(G.clamp(face, 1, 20))]); this.turn = 0; return this; }
    /* 滾動：由 from 方向拋入，落定在指定點數 */
    roll(face, o) { o = o || {}; this.face = face; const ax = nrm([Math.random() - .5, Math.random() - .5, (Math.random() - .5) * .6]); this.spin = { t: -(o.delay || 0), d: o.dur || .75, ax, n: (o.turns || 2.2) * Math.PI * 2 * (Math.random() < .5 ? -1 : 1), q: qm(TILT, rest[faceOf(G.clamp(face, 1, 20))]), fx: o.fx == null ? (Math.random() - .5) * 90 : o.fx, fy: o.fy == null ? -130 : o.fy, res: null }; return new Promise(r => { this.spin.res = r; }); }
    step(dt) {
      this.wob += dt; const k = 1 - Math.exp(-dt * 14); if (this.tx != null) { this.x += (this.tx - this.x) * k; this.y += (this.ty - this.y) * k; this.s += (this.ts - this.s) * k; } this.alpha += (this.ta - this.alpha) * k; this.ox = 0; this.oy = 0;
      if (this.spin) { const p = this.spin; p.t += dt; const u = G.clamp(p.t / p.d, 0, 1), e = ease(u); this.q = qm(qa(p.ax, p.n * (1 - e)), p.q); this.ox = p.fx * (1 - e); const b = Math.abs(Math.cos(u * Math.PI * 2.5)) * (1 - u); this.oy = p.fy * b * (1 - u * .3); this.sa = p.t < 0 ? 0 : 1; if (u >= 1) { const r = p.res; this.spin = null; this.sa = 1; if (r) r(); } } else if (this.turn != null) { this.turn += dt * 3.4; const u = Math.min(1, this.turn); this.q = slerp(this.q0, this.q1, G.smooth(u)); this.oy = -Math.sin(u * Math.PI) * 14; if (u >= 1) this.turn = null; }
    }
    get moving() { return !!this.spin || this.turn != null || Math.abs(this.alpha - this.ta) > .01 || (this.tx != null && (Math.abs(this.x - this.tx) > .3 || Math.abs(this.y - this.ty) > .3 || Math.abs(this.s - this.ts) > .3)); }
  }
  let last = 0, dirty = true; const Q = G.Dice = {
    faceOf, get(id, o) { init(); let d = dice.get(id); if (!d) { d = new Die(id, o); dice.set(id, d); } dirty = true; return d; }, has: id => dice.has(id), all: () => dice, drop(id) { dice.delete(id); dirty = true; }, clear(f) { for (const k of [...dice.keys()]) if (!f || f(k)) dice.delete(k); dirty = true; }, touch() { dirty = true; }, canvas: () => cv, layer(top) { init(); if (cv) cv.classList.toggle('top', !!top); },
    update(dt) { if (!gl) return; let mv = false; for (const d of dice.values()) { d.step(dt); if (d.moving || d.glow > 0 || Math.floor(d.mode) === 3) mv = true; } if (mv) dirty = true; },
    draw(now) {
      if (!gl) return; const w = innerWidth, h = innerHeight, r = Math.min(2, devicePixelRatio || 1); if (w !== W || h !== H || r !== dpr) { W = w; H = h; dpr = r; cv.width = Math.round(w * r); cv.height = Math.round(h * r); dirty = true; } if (!dirty) return; dirty = false; if (!dice.size && last === 0) return; last = dice.size;
      gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); if (!dice.size) return; gl.useProgram(P); gl.bindVertexArray(vb.vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb.buf); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(P.u.T, 0); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.CULL_FACE); gl.uniform1f(P.u.k, .82); gl.uniform1f(P.u.t, now / 1000); let cur = null;
      for (const d of [...dice.values()].sort((a, b) => (a.z || 0) - (b.z || 0))) {
        const al = d.alpha * (d.sa == null ? 1 : d.sa); if (al < .02) continue; const g = mesh(d.hide); if (g !== cur) { gl.bufferSubData(gl.ARRAY_BUFFER, 0, g); cur = g; } const s = d.s * .5, X = d.x + d.ox, Y = d.y + d.oy + (d.float ? Math.sin(d.wob * 2) * 3 : 0); gl.uniform4f(P.u.box, X / w * 2 - 1, 1 - Y / h * 2, s / w * 2, s / h * 2); gl.uniformMatrix3fv(P.u.R, false, qmat(d.q)); gl.uniform3fv(P.u.c, d.c); gl.uniform3fv(P.u.c2, d.c2); gl.uniform3fv(P.u.ink, d.ink); gl.uniform1f(P.u.a, al); gl.uniform1f(P.u.glow, d.glow); gl.uniform1f(P.u.mode, d.mode); gl.uniform1f(P.u.dim, d.dim);
        gl.cullFace(gl.FRONT); gl.uniform1f(P.u.back, 1); gl.drawArrays(gl.TRIANGLES, 0, 60); gl.cullFace(gl.BACK); gl.uniform1f(P.u.back, 0); gl.drawArrays(gl.TRIANGLES, 0, 60);
      }
    }
  };
})(globalThis.G);
