/* 轉場：把目前畫面凍結成一片玻璃，先裂開、再炸碎，碎片後面露出新場景。
   主迴圈在畫完場景後呼叫 G.Trans.draw(dt)。
   shatter(swap) 進戰鬥／首領；cross(swap) 一般畫面淡接；兩者都會等 swap() 完成才揭開，藉此藏住載入時間。 */
(function (G) {
  'use strict';
  const X = G.gfx; let P = null, tex = null, mesh = null, cur = null, want = null;
  const VS = `layout(location=0) in vec2 p;layout(location=1) in vec2 c;layout(location=2) in vec4 r;layout(location=3) in vec3 b;uniform float t,asp;uniform vec2 at;out vec2 U;out vec3 B;out vec4 R;out float D,A;
    void main(){vec2 o=c-at;float d=length(o);float tt=max(0.,t-d*.16-r.x*.05);vec2 q=p-c;float a=tt*(2.+r.z*7.);vec3 ax=normalize(vec3(r.x-.5,r.y-.5,(r.w-.5)*.6)+1e-3);vec3 v=vec3(q,0.);v=v*cos(a)+cross(ax,v)*sin(a)+ax*dot(ax,v)*(1.-cos(a));
    vec2 dir=normalize(o+(r.xy-.5)*.2+1e-4);vec2 m=c+dir*tt*(.5+r.w*1.5)+vec2(0.,tt*.35-tt*tt*2.1);float z=v.z+tt*(r.z*1.9-.35);float s=1./max(.15,1.-z*.55);vec2 g=(m+v.xy)*s;gl_Position=vec4(g.x/asp,g.y,0.,1.);U=vec2(p.x/asp,p.y)*.5+.5;B=b;R=r;D=d;A=1.-smoothstep(.55,1.15,tt);}`;
  const FS = `in vec2 U;in vec3 B;in vec4 R;in float D,A;out vec4 o;uniform sampler2D T;uniform float t,crack,fade;void main(){float on=smoothstep(D-.02,D+.05,crack);vec2 k=(R.xy-.5)*.022*on;vec3 c=texture(T,U+k).rgb;float e=min(B.x,min(B.y,B.z));float w=fwidth(e);float l=1.-smoothstep(w*(.2+.5*R.y),w*(.9+1.1*R.y),e);c*=mix(1.,.82+.4*R.z,on);c+=vec3(1.,.96,.86)*l*on*(.55+.45*R.w);c+=vec3(1.,.9,.7)*on*max(0.,1.-abs(crack-D)*5.)*.35;float a=A*fade;o=vec4(c*a,a);}`;
  const VQ = 'layout(location=0) in vec2 p;out vec2 U;void main(){U=p*.5+.5;gl_Position=vec4(p,0.,1.);}', FQ = 'in vec2 U;out vec4 o;uniform sampler2D T;uniform float a,z;uniform vec3 c;uniform float m;void main(){vec3 k=mix(texture(T,(U-.5)*z+.5).rgb,c,m);o=vec4(k*a,a);}';
  /* 以撞擊點為中心的放射狀裂片 */
  function build(asp, at) {
    const R = Math.random, rings = [0, .1, .24, .44, .74, 1.2, 1.9, 3.1], n = 17, A = [], C = [], Q = [], B = []; const pts = rings.map((r, i) => { const o = []; const off = R() * .3; for (let k = 0; k < n; k++) { const a = (k + off + (R() - .5) * .62) / n * 6.2832, q = r * (1 + (R() - .5) * .34); o.push([at[0] + Math.cos(a) * q, at[1] + Math.sin(a) * q]); } return i ? o : o.map(() => at); });
    const tri = (a, b, c, q) => { const m = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3], h = Math.max(Math.hypot(a[0] - b[0], a[1] - b[1]), Math.hypot(c[0] - b[0], c[1] - b[1]), Math.hypot(a[0] - c[0], a[1] - c[1])) || 1; [a, b, c].forEach((p, i) => { A.push(...p); C.push(...m); Q.push(...q); B.push(i === 0 ? h : 0, i === 1 ? h : 0, i === 2 ? h : 0); }); };
    for (let i = 1; i < pts.length; i++) for (let k = 0; k < n; k++) { const j = (k + 1) % n, a = pts[i - 1][k], b = pts[i - 1][j], c = pts[i][j], d = pts[i][k], q = () => [R(), R(), R(), R()]; if (i === 1) tri(a, c, d, q()); else if (R() < .5) { tri(a, b, c, q()); tri(a, c, d, q()); } else { tri(a, b, d, q()); tri(b, c, d, q()); } }
    if (mesh) mesh.free(); mesh = X.mesh([{ n: 2, d: new Float32Array(A) }, { n: 2, d: new Float32Array(C) }, { n: 4, d: new Float32Array(Q) }, { n: 3, d: new Float32Array(B) }], null);
  }
  function grab() { const gl = X.gl, [w, h] = X.size(); if (tex) gl.deleteTexture(tex); tex = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.copyTexImage2D(gl.TEXTURE_2D, 0, gl.RGB, 0, 0, w, h, 0); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); }
  const T = G.Trans = {
    get busy() { return !!(cur || want); },
    /* swap 可為 async；回傳的 Promise 在碎片大致散開時完成 */
    shatter(swap, o) { return new Promise(res => { want = Object.assign({ mode: 'shatter', swap, res, at: [0, .05], t: 0, pre: .2 }, o); }); },
    cross(swap, o) { return new Promise(res => { want = Object.assign({ mode: 'cross', swap, res, t: 0, d: .45, zoom: .04, c: [0, 0, 0], mix: 0 }, o); }); },
    /* 經過純色：先淡到顏色再淡出 */
    dip(swap, o) { return new Promise(res => { want = Object.assign({ mode: 'dip', swap, res, t: 0, d: .4, c: [0, 0, 0] }, o); }); },
    draw(dt) {
      if (want && !cur) { cur = want; want = null; grab(); cur.ready = false; cur.b = 0; if (cur.mode === 'shatter') { const [w, h] = X.size(); build(w / h, cur.at); } if (cur.mode !== 'dip') run(); }
      if (!cur) return; if (!P) P = { s: X.prog(VS, FS), q: X.prog(VQ, FQ) }; const gl = X.gl, c = cur; dt = Math.min(.05, dt); c.t += dt; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); X.bind(0, tex);
      if (c.mode === 'shatter') { if (c.ready && c.t > c.pre) c.b += dt; const u = P.s.use(), [w, h] = X.size(); gl.uniform1i(u.T, 0); gl.uniform1f(u.t, c.b); gl.uniform1f(u.asp, w / h); gl.uniform2fv(u.at, c.at); gl.uniform1f(u.crack, Math.min(3.4, c.t / c.pre * 2.4)); gl.uniform1f(u.fade, 1); mesh.draw(); if (c.b > .42 && c.res) { c.res(); c.res = null; } if (c.b > 1.35) cur = null; }
      else if (c.mode === 'cross') { if (c.ready) c.b += dt; const k = Math.min(1, c.b / c.d), u = P.q.use(); gl.uniform1i(u.T, 0); gl.uniform1f(u.a, 1 - G.smooth(k)); gl.uniform1f(u.z, 1 - c.zoom * k); gl.uniform3fv(u.c, c.c); gl.uniform1f(u.m, c.mix * Math.min(1, c.t * 4)); X.vaoQuad.draw(); if (k >= .6 && c.res) { c.res(); c.res = null; } if (k >= 1) cur = null; }
      else { const u = P.q.use(); gl.uniform1i(u.T, 0); gl.uniform1f(u.z, 1); gl.uniform3fv(u.c, c.c); if (!c.ready) { gl.uniform1f(u.a, 1); gl.uniform1f(u.m, G.smooth(Math.min(1, c.t / c.d))); X.vaoQuad.draw(); if (c.t >= c.d && !c.go) { c.go = 1; run(); } } else { c.b += dt; const k = Math.min(1, c.b / c.d); gl.uniform1f(u.a, 1 - G.smooth(k)); gl.uniform1f(u.m, 1); X.vaoQuad.draw(); if (k >= .5 && c.res) { c.res(); c.res = null; } if (k >= 1) cur = null; } }
      gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST);
      function run() { const w = cur; Promise.resolve().then(() => w.swap && w.swap()).catch(e => console.error(e)).then(() => { w.ready = true; }); }
    }
  };
})(globalThis.G);
