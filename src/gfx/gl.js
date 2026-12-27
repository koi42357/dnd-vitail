/* WebGL2 底層：矩陣、著色器、貼圖、HDR 後製 */
(function (G) {
  'use strict';
  G.mat = {
    mul(a, b) { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; },
    persp(fov, asp, n, f, sx, sy) { const t = 1 / Math.tan(fov / 2), o = new Float32Array(16); o[0] = t / asp; o[5] = t; o[8] = sx || 0; o[9] = sy || 0; o[10] = (f + n) / (n - f); o[11] = -1; o[14] = 2 * f * n / (n - f); return o; },
    view(p, yaw, pitch, roll) { const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch); const f = [sy * cp, sp, -cy * cp]; let r = [cy, 0, sy], u = [-sy * sp, cp, cy * sp]; if (roll) { const c = Math.cos(roll), s = Math.sin(roll), r2 = r.map((v, i) => v * c + u[i] * s), u2 = u.map((v, i) => v * c - r[i] * s); r = r2; u = u2; } const d = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; return new Float32Array([r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0, -d(r, p), -d(u, p), d(f, p), 1]); },
    apply(m, p) { const x = p[0], y = p[1], z = p[2], w = m[3] * x + m[7] * y + m[11] * z + m[15]; return [(m[0] * x + m[4] * y + m[8] * z + m[12]) / w, (m[1] * x + m[5] * y + m[9] * z + m[13]) / w, (m[2] * x + m[6] * y + m[10] * z + m[14]) / w, w]; }
  };
  const X = G.gfx = { ok: false, quality: 1 };
  let gl;
  X.init = function (canvas) {
    gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    if (!gl) return false; canvas.addEventListener('webglcontextlost', e => X.lost && X.lost(e)); /* 系統收回繪圖資源時通報，由 app.js 處理 */
    X.gl = gl; X.canvas = canvas; X.hdr = !!gl.getExtension('EXT_color_buffer_float'); gl.getExtension('OES_texture_float_linear'); X.aniso = gl.getExtension('EXT_texture_filter_anisotropic');
    X.vaoQuad = X.mesh([{ n: 2, d: new Float32Array([-1, -1, 3, -1, -1, 3]) }], null); X.ok = true; X.progs = {}; makePost(); return true;
  };
  X.prog = function (vs, fs) {
    const mk = (t, s) => { const h = gl.createShader(t); gl.shaderSource(h, '#version 300 es\nprecision highp float;precision highp int;precision highp sampler2DArray;\n' + s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) { const l = gl.getShaderInfoLog(h); console.error(l + '\n' + s.split('\n').map((x, i) => (i + 3) + ' ' + x).join('\n')); throw new Error('shader ' + l); } return h; };
    const p = gl.createProgram(); gl.attachShader(p, mk(gl.VERTEX_SHADER, vs)); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('link ' + gl.getProgramInfoLog(p));
    const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name.replace('[0]', '')] = gl.getUniformLocation(p, a.name); } return { p, u, use() { gl.useProgram(p); return u; } };
  };
  /* attrs: [{n:分量數, d:Float32Array}] 或動態緩衝 {n, size} */
  X.mesh = function (attrs, idx, dyn) {
    const v = gl.createVertexArray(); gl.bindVertexArray(v); const bufs = attrs.map((a, i) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, a.d, dyn ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, a.n, gl.FLOAT, false, 0, 0); return b; });
    let ib = null, count = attrs[0].d.length / attrs[0].n; if (idx) { ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW); count = idx.length; } gl.bindVertexArray(null);
    return { v, bufs, ib, count, draw(n) { gl.bindVertexArray(v); if (ib) gl.drawElements(gl.TRIANGLES, n || count, gl.UNSIGNED_INT, 0); else gl.drawArrays(gl.TRIANGLES, 0, n || count); }, free() { bufs.forEach(b => gl.deleteBuffer(b)); if (ib) gl.deleteBuffer(ib); gl.deleteVertexArray(v); } };
  };
  /* 交錯格式的動態批次：stride 個 float，layout 為各屬性分量數 */
  X.batch = function (layout, maxVerts) {
    const stride = G.sum(layout), data = new Float32Array(stride * maxVerts), v = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW); let o = 0; layout.forEach((n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, stride * 4, o * 4); o += n; }); gl.bindVertexArray(null);
    return { data, n: 0, max: maxVerts, stride, push(...a) { if (this.n >= maxVerts) return; data.set(a, this.n * stride); this.n++; }, flush() { if (!this.n) return; gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, this.n * stride); gl.drawArrays(gl.TRIANGLES, 0, this.n); this.n = 0; } };
  };
  X.tex = function (src, o) {
    o = o || {}; const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, o.pre !== false); gl.texImage2D(gl.TEXTURE_2D, 0, o.srgb ? gl.SRGB8_ALPHA8 : gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); const w = o.repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, w); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, w); if (X.aniso) gl.texParameterf(gl.TEXTURE_2D, X.aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4); return t;
  };
  X.texArray = function (list, size) {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); const lv = Math.floor(Math.log2(size)) + 1; gl.texStorage3D(gl.TEXTURE_2D_ARRAY, lv, gl.RGBA8, size, size, list.length);
    list.forEach((d, i) => gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, size, size, 1, gl.RGBA, gl.UNSIGNED_BYTE, d)); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR); if (X.aniso) gl.texParameterf(gl.TEXTURE_2D_ARRAY, X.aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8); return t;
  };
  X.bind = (unit, t, arr) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(arr ? gl.TEXTURE_2D_ARRAY : gl.TEXTURE_2D, t); };

  /* ---------- 後製 ---------- */
  let W = 0, H = 0, ms = null, main = null, chain = [], P = {};
  function target(w, h) { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); if (X.hdr) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w, h }; }
  function makePost() {
    const vs = 'layout(location=0) in vec2 p;out vec2 uv;void main(){uv=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
    P.down = X.prog(vs, 'in vec2 uv;out vec4 o;uniform sampler2D t;uniform vec2 px;uniform float th;void main(){vec3 c=vec3(0.);float w=0.;for(int i=0;i<4;i++){vec2 d=vec2(i&1,i>>1)*2.-1.;vec3 s=min(texture(t,uv+d*px).rgb,vec3(30.));float k=1./(1.+max(s.r,max(s.g,s.b))*step(.001,th));c+=s*k;w+=k;}c/=w;if(th>0.){float l=max(c.r,max(c.g,c.b));c*=smoothstep(th*.55,th*1.9,l);}o=vec4(c,1.);}');
    P.up = X.prog(vs, 'in vec2 uv;out vec4 o;uniform sampler2D t;uniform vec2 px;uniform float k;void main(){vec3 c=texture(t,uv).rgb*4.;c+=(texture(t,uv+vec2(px.x,0.)).rgb+texture(t,uv-vec2(px.x,0.)).rgb+texture(t,uv+vec2(0.,px.y)).rgb+texture(t,uv-vec2(0.,px.y)).rgb)*2.;c+=texture(t,uv+px).rgb+texture(t,uv-px).rgb+texture(t,uv+vec2(px.x,-px.y)).rgb+texture(t,uv+vec2(-px.x,px.y)).rgb;o=vec4(c/16.*k,1.);}');
    P.comp = X.prog(vs, `in vec2 uv;out vec4 o;uniform sampler2D t,b;uniform float time,vig,bloom,expo,ab,fade,desat;uniform vec3 tintS,tintH,fadeC;uniform vec2 res;
      float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
      vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
      void main(){vec2 d=uv-.5;float r2=dot(d,d);vec3 c;if(ab>0.){vec2 k=d*ab*(.4+r2*3.);c=vec3(texture(t,uv+k).r,texture(t,uv).g,texture(t,uv-k).b);}else c=texture(t,uv).rgb;
      c+=texture(b,uv).rgb*bloom;c*=expo;c=aces(c);float l=dot(c,vec3(.3,.55,.15));c=mix(c,vec3(l),desat);c*=mix(tintS,tintH,smoothstep(0.,.65,l));c=pow(c,vec3(1./2.2));
      c*=1.-vig*smoothstep(.12,.72,r2*1.55);c=mix(c,fadeC,fade);c+=(h(uv*res+fract(time)*91.)-.5)*.022;o=vec4(c,1.);}`);
  }
  X.resize = function (w, h) {
    w = Math.max(2, w | 0); h = Math.max(2, h | 0); if (w === W && h === H) return; W = w; H = h; X.canvas.width = w; X.canvas.height = h;
    const del = a => { if (!a) return; gl.deleteFramebuffer(a.f); if (a.t) gl.deleteTexture(a.t); if (a.c) gl.deleteRenderbuffer(a.c); if (a.d) gl.deleteRenderbuffer(a.d); }; del(ms); del(main); chain.forEach(del); chain = [];
    main = target(w, h); const fmt = X.hdr ? gl.RGBA16F : gl.RGBA8, smp = Math.min(X.quality >= 1 ? 4 : X.quality > .6 ? 2 : 1, gl.getParameter(gl.MAX_SAMPLES)); ms = { f: gl.createFramebuffer(), c: gl.createRenderbuffer(), d: gl.createRenderbuffer() };
    gl.bindFramebuffer(gl.FRAMEBUFFER, ms.f); gl.bindRenderbuffer(gl.RENDERBUFFER, ms.c); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, smp, fmt, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, ms.c); gl.bindRenderbuffer(gl.RENDERBUFFER, ms.d); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, smp, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, ms.d);
    let a = w >> 1, b = h >> 1; for (let i = 0; i < 6 && a > 4 && b > 4; i++) { chain.push(target(a, b)); a >>= 1; b >>= 1; }
  };
  X.begin = function (c) { gl.bindFramebuffer(gl.FRAMEBUFFER, ms.f); gl.viewport(0, 0, W, H); gl.clearColor(c[0], c[1], c[2], 1); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); };
  const quad = () => { gl.bindVertexArray(X.vaoQuad.v); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  X.end = function (g) {
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, ms.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, main.f); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    let u = P.down.use(), src = main; gl.uniform1i(u.t, 0); chain.forEach((c, i) => { gl.bindFramebuffer(gl.FRAMEBUFFER, c.f); gl.viewport(0, 0, c.w, c.h); X.bind(0, src.t); gl.uniform2f(u.px, .5 / c.w, .5 / c.h); gl.uniform1f(u.th, i ? 0 : g.thresh || .75); quad(); src = c; });
    u = P.up.use(); gl.uniform1i(u.t, 0); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); for (let i = chain.length - 1; i > 0; i--) { const s = chain[i], d = chain[i - 1]; gl.bindFramebuffer(gl.FRAMEBUFFER, d.f); gl.viewport(0, 0, d.w, d.h); X.bind(0, s.t); gl.uniform2f(u.px, 1 / s.w, 1 / s.h); gl.uniform1f(u.k, .85); quad(); } gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); u = P.comp.use(); X.bind(0, main.t); X.bind(1, chain[0].t); gl.uniform1i(u.t, 0); gl.uniform1i(u.b, 1); gl.uniform1f(u.time, g.time || 0); gl.uniform1f(u.vig, g.vig == null ? .55 : g.vig); gl.uniform1f(u.bloom, (g.bloom == null ? .5 : g.bloom)); gl.uniform1f(u.expo, (g.expo || 1) * (X.bright || 1)); /* X.bright：設定裡的畫面亮度 */ gl.uniform1f(u.ab, g.ab || 0); gl.uniform1f(u.fade, g.fade || 0); gl.uniform1f(u.desat, g.desat || 0); gl.uniform3fv(u.fadeC, g.fadeC || [0, 0, 0]); gl.uniform3fv(u.tintS, g.tintS || [.92, .95, 1.1]); gl.uniform3fv(u.tintH, g.tintH || [1.03, 1, .95]); gl.uniform2f(u.res, W, H); quad(); gl.enable(gl.DEPTH_TEST);
  };
  X.size = () => [W, H];
})(globalThis.G);
