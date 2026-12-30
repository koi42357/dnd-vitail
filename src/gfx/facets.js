/* 切面玻璃：護盾用的多面體。MESH 是形狀（一圈一圈的頂點，自動切成大小不一的切面），
   每塊切面的磨邊、稜線、折射的光紋和流動的彩光都在著色器裡逐點算；打破時每一塊切面就是一片碎玻璃。
   sheen 把同一種彩光疊在一般的盾片（環、葉片、甲片）上。 */
(function (G) {
  'use strict';
  const X = G.gfx, TAU = Math.PI * 2, clamp = G.clamp, rnd = (a, b) => a + Math.random() * (b - a), mix = (a, b, k) => a + (b - a) * k;
  /* 相鄰兩圈之間切成三角形和四邊形：兩邊輪流往前走，碰到一來一回就有機會併成一塊大的 */
  const zip = (A, B, R, out, zone, big) => {
    const an = L => L.map(p => Math.atan2(p.y, p.x)), a = an(A), b = an(B), un = L => { for (let i = 1; i < L.length; i++) while (L[i] < L[i - 1]) L[i] += TAU; return L; }; un(a); while (b[0] - a[0] > Math.PI) for (let i = 0; i < b.length; i++) b[i] -= TAU; while (b[0] - a[0] < -Math.PI) for (let i = 0; i < b.length; i++) b[i] += TAU; un(b);
    let i = 0, j = 0, last = null; const n = A.length, m = B.length; while (i < n || j < m) { const p = A[i % n], q = B[j % m], u = i < n ? (a[(i + 1) % n] + (i + 1 >= n ? TAU : 0)) : 1e9, v = j < m ? (b[(j + 1) % m] + (j + 1 >= m ? TAU : 0)) : 1e9; let t; if (u <= v) { t = { P: [p, A[(i + 1) % n], q], k: 0 }; i++; } else { t = { P: [p, B[(j + 1) % m], q], k: 1 }; j++; }
      if (last && last.k !== t.k && R.chance(big == null ? .5 : big)) { last.P = t.k ? [last.P[0], last.P[1], t.P[1], last.P[2]] : [last.P[0], t.P[1], last.P[1], last.P[2]]; last = null; } else { t.zone = zone; out.push(t); last = t; } }
  };
  const ring = (R, n, r, j, a0, kx) => Array.from({ length: n }, (_, i) => { const a = a0 + (i + R.range(-j, j)) / n * TAU, q = r * (1 + R.range(-j, j) * .3); return { x: Math.cos(a) * q * (kx || 1), y: Math.sin(a) * q }; });
  /* 每塊切面的中心、亂數；最外圈的邊另外記著，畫亮一點 */
  const done = (F, R, rim) => { const O = new Set(rim); for (const f of F) { f.c = ['x', 'y'].map(k => f.P.reduce((s, p) => s + p[k], 0) / f.P.length); f.cz = f.P.reduce((s, p) => s + (p.z || 0), 0) / f.P.length; f.r = R.next(); f.q = R.next(); f.d = Math.hypot(...f.c); f.rim = f.P.map((p, i) => O.has(p) && O.has(f.P[(i + 1) % f.P.length])); } return F; };
  const poly = s => s.split(' ').map(q => { const [x, y] = q.split(',').map(Number); return { x, y }; }), scale = (L, kx, ky, R, j) => L.map(p => ({ x: p.x * kx * (1 + R.range(-j, j)), y: p.y * ky * (1 + R.range(-j, j)) }));
  /* 附在盾上：S 是盾的輪廓，O 是外面浮出來的一圈稜角。座標以盾心為原點 */
  const plate = (id, S, O) => () => { const R = new G.RNG('facet-' + id), s = S(R), o = O(R, s), m = scale(s, .6, .6, R, .1), i = ring(R, 5, .2, .2, .3), F = []; zip(o, s, R, F, 1, .3); zip(s, m, R, F, 0, .4); zip(m, i, R, F, 0, .5); F.push({ P: i, zone: 0 }); return done(F, R, o); };
  const MESH = {
    /* 罩住全身：外框有稜有角，靠邊的切面小而密，越往中間越大越透明 */
    dome() { const R = new G.RNG('facet-dome3'), O = ring(R, 12, 1, .24, .2), A = ring(R, 11, .82, .26, .42), B = ring(R, 7, .57, .28, .6), I = ring(R, 4, .3, .3, .9), F = []; zip(O, A, R, F, 0, .35); zip(A, B, R, F, 0, .5); zip(B, I, R, F, 0, .6); F.push({ P: I, zone: 0 }); for (const p of O.concat(A, B, I)) p.z = Math.sqrt(Math.max(0, 1 - p.x * p.x - p.y * p.y)); return done(F, R, O); },
    guard: plate('guard', () => poly('.42,-.64 .51,.06 .33,.7 0,1.26 -.32,.68 -.46,.06 -.41,-.57 -.03,-.75'), () => poly('.3,-1.02 .72,-.72 .74,.2 .5,.96 .04,1.6 -.44,1 -.7,.24 -.66,-.66 -.2,-1.06')),
    round: plate('round', R => ring(R, 9, .97, .06, .1, .88), R => ring(R, 10, 1.3, .24, .3, .9)),
    tower: plate('tower', () => poly('.47,-.66 .47,.56 .36,.8 0,.98 -.38,.8 -.49,.54 -.48,-.66 -.36,-.82 0,-.96 .36,-.82'), (R, s) => scale(s, 1.34, 1.15, R, .06)),
    /* 尖拱窗：立在身前 */
    arch: plate('arch', () => poly('.43,-.3 .45,.3 .43,.88 0,.9 -.43,.88 -.45,.3 -.43,-.3 -.27,-.66 0,-.9 .27,-.66'), (R, s) => scale(s, 1.26, 1.14, R, .05))
  };
  const M = {}, mesh = k => M[k] || (M[k] = MESH[k]());

  /* ---------- 著色器 ----------
     U 形狀上的位置，A：離最近一條邊多遠（世界單位）、那條邊朝光的程度、兩個亂數，B：透明度、濃淡、畫什麼、額外亮度
     畫什麼：0 切面、1 最外圈的稜線、2 疊在盾片貼圖上的彩光 */
  const NOISE = 'float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}';
  let PG = null; const prog = () => PG || (PG = X.prog('layout(location=0) in vec3 p;layout(location=1) in vec2 u;layout(location=2) in vec4 a;layout(location=3) in vec4 b;uniform mat4 vp;out vec2 U;out vec4 A,B;void main(){U=u;A=a;B=b;gl_Position=vp*vec4(p,1.);}',
    `in vec2 U;in vec4 A,B;out vec4 o;uniform sampler2D tc;uniform vec3 base;uniform vec2 from;uniform float t,tint,pw,body,lw,bw,hit,glow,calm;const float TAU=6.2831853;${NOISE}
    vec3 spec(float h){return pow(.5+.5*cos(TAU*(h+vec3(0.,.333,.667))),vec3(1.7))*1.25;}
    void main(){float r=A.z,q=A.w,d=A.x,dim=B.y,tm=mix(t,2.2,calm);vec2 w=U+(vec2(vn(U*6.+r*31.),vn(U*6.+q*17.+9.))-.5)*.09;
    float fw=sin((w.x*.55+w.y*.8+r*.3-tm*.2)*TAU);float flow=fw>0.?fw*fw*fw:0.;float tw=(1.-calm)*pow(max(0.,sin(tm*1.25+q*TAU)),18.);
    vec2 dir=vec2(cos(r*TAU),sin(r*TAU));float k=dot(w,dir)*2.6+q*5.-tm*.11;float ray=pow(.5+.5*sin(k*TAU),22.)*.6+pow(.5+.5*sin(k*TAU*2.7+1.3),70.)*.55;
    float I=.12+.46*flow+.6*tw+glow+ray*(.12+.5*flow+.4*tw);if(hit>0.){float e=length(U-from)-(1.-hit)*2.4;I+=1.5*hit*exp(-e*e*7.);}I=min(I*pw,hit>0.?1.25:.9)+B.w;
    float h=w.x*.42+w.y*.3+r*.5-tm*.085;float bev=B.z<.5?1.-smoothstep(bw*.86,bw,d):0.;h+=bev*(.1+.12*A.y)+ray*.12;
    vec3 c=mix(base,spec(h),tint),wh=mix(c,vec3(1.),.5);
    if(B.z>1.5){vec4 s=texture(tc,U*.5+.5);float l=dot(s.rgb,vec3(.3,.58,.12));o=vec4(c*I*s.a*(.25+.75*l)*B.x*dim,0.);return;}
    if(B.z>.5){float g=exp(-d*d*9.)+.3*exp(-d*d*2.2)*(1.-abs(d));o=vec4(wh*g*(.2+I)*1.05*B.x,g*.3*B.x);return;}
    float aa=max(fwidth(d),.0006),ln=1.-smoothstep(lw-aa,lw+aa*1.5,d),i2=1.-smoothstep(lw*.3,lw*.3+aa*1.6,abs(d-bw)),shade=mix(.6+.22*smoothstep(0.,.25,d),1.2+A.y*.95,bev);
    vec3 v=c*I*shade*dim+c*bev*max(0.,A.y)*.1*dim+wh*(ln*(.07+I*.8)+i2*(.015+I*.3))*(.12+.88*dim);
    float al=clamp(body*(.5+.5*dim)*(.45+I*.8)*(1.+bev*.4)+ln*.16*(.4+.6*dim),0.,.85);o=vec4(v*B.x,al*B.x);}`));
  let B = null, white = null; const bat = () => B || (B = X.batch([3, 2, 4, 4], 9000));
  /* 開始畫一組：s {t, c 主色, tint 彩光比主色多多少, pow, body, line, bevel, hit, from, glow, calm} */
  const begin = (st, s) => { const gl = X.gl, u = prog().use(); gl.uniformMatrix4fv(u.vp, false, st.vp); gl.uniform1i(u.tc, 0); if (!white || !gl.isTexture(white)) { const c = document.createElement('canvas'); c.width = c.height = 2; white = X.tex(c); } X.bind(0, white); gl.uniform3fv(u.base, s.c); gl.uniform2fv(u.from, s.from); for (const [k, v] of [['t', s.t % 600], ['tint', s.tint], ['pw', s.pow], ['body', s.body], ['lw', s.line], ['bw', s.bevel], ['hit', s.hit], ['glow', s.glow], ['calm', s.calm ? 1 : 0]]) gl.uniform1f(u[k], v); };
  /* 一塊切面：從中心往每條邊鋪三角形，中心的值是到那條邊的距離，著色器就知道每一點離邊多遠 */
  const facet = (b, f, Q, c, a, dim, ex) => {
    const n = Q.length; for (let i = 0; i < n; i++) { const j = (i + 1) % n, p = Q[i], q = Q[j], ex0 = q[0] - p[0], ey = q[1] - p[1], ez = q[2] - p[2], l = Math.hypot(ex0, ey, ez) || 1e-4, cx = c[0] - p[0], cy = c[1] - p[1], cz = c[2] - p[2], h = Math.hypot(cy * ez - cz * ey, cz * ex0 - cx * ez, cx * ey - cy * ex0) / l, ox = (p[0] + q[0]) / 2 - c[0], oy = (p[1] + q[1]) / 2 - c[1], up = clamp((oy * .8 - ox * .5) / (Math.hypot(ox, oy) || 1), -1, 1);
      b.push(p[0], p[1], p[2], f.P[i].x, f.P[i].y, 0, up, f.r, f.q, a, dim, 0, ex); b.push(q[0], q[1], q[2], f.P[j].x, f.P[j].y, 0, up, f.r, f.q, a, dim, 0, ex); b.push(c[0], c[1], c[2], f.c[0], f.c[1], h, up, f.r, f.q, a, dim, 0, ex); }
  };
  /* 最外圈的稜線：一條邊緣柔和的光帶 */
  const edge = (b, f, i, Q, a, w) => { const j = (i + 1) % Q.length, p = Q[i], q = Q[j], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l * w, ny = dx / l * w, v = (P, k, m) => b.push(P[0] + nx * k, P[1] + ny * k, P[2] + .004, f.P[m].x, f.P[m].y, k, 0, f.r, f.q, a, 1, 1, 0); v(p, -1, i); v(q, -1, j); v(q, 1, j); v(p, -1, i); v(q, 1, j); v(p, 1, i); };
  const V3 = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
  G.Facets = {
    mesh,
    /* 閃一下的星芒：隨便挑一個稜角 */
    spark(k, at) { const F = mesh(k), f = F[Math.floor(Math.random() * F.length)]; return at(f.P[Math.floor(Math.random() * f.P.length)]); },
    /* 整個畫出來。at(p) 給世界座標；s.o 是架起進度，切面從外圈往裡面一塊一塊拼上 */
    draw(st, k, at, s, al) {
      begin(st, s); const b = bat(); for (const f of mesh(k)) { const o = clamp(s.o * 1.7 - (1 - Math.min(1, f.d)) * .5 - f.q * .2, 0, 1); if (o <= 0) continue; const m = 1 - Math.pow(1 - o, 3), c = at({ x: f.c[0], y: f.c[1], z: f.cz }), Q = f.P.map(p => { const q = at(p); return m < 1 ? V3([c[0] + (q[0] - c[0]) * .3, c[1] + (q[1] - c[1]) * .3 - .25, c[2] + .3], q, m) : q; }), c2 = m < 1 ? V3([c[0], c[1] - .25, c[2] + .3], c, m) : c, a = al * Math.min(1, o * 1.6);
        facet(b, f, Q, c2, a, s.dim(f), o < 1 ? .35 * Math.sin(o * Math.PI) : 0); if (o >= 1 || f.d > .6) f.rim.forEach((r, i) => { if (r) edge(b, f, i, Q, a, s.line * 4.2); }); }
      b.flush();
    },
    /* 打破：先整面裂開亮一下，再從被打的地方一塊一塊鬆開飛出去 */
    shatter(k, at, s, dir) { return mesh(k).map(f => { const Q = f.P.map(at), c = at({ x: f.c[0], y: f.c[1], z: f.cz }), d = Math.hypot(f.c[0] - s.from[0], f.c[1] - s.from[1]); return { f, s, p: c, Q: Q.map(q => [q[0] - c[0], q[1] - c[1], q[2] - c[2]]), v: [dir * rnd(.5, 2.6) + f.c[0] * 1.7, -f.c[1] * 1.7 + rnd(.6, 2.2), rnd(-.1, 1.3)], wait: .05 + d * .06, r: 0, vr: rnd(-4, 4), q: 0, vq: rnd(-6, 6), t: 0, life: rnd(.95, 1.45) }; }); },
    step(L, dt) { for (const s of L) { if ((s.wait -= dt) > 0) continue; s.t += dt; s.v[1] -= 9 * dt; for (let i = 0; i < 3; i++) s.p[i] += s.v[i] * dt; s.r += s.vr * dt; s.q += s.vq * dt; if (s.p[1] < .05) { s.p[1] = .05; s.v[1] *= -.28; s.v[0] *= .55; s.vr *= .4; s.vq *= .4; } } return L.filter(s => s.t < s.life); },
    bits(st, L) {
      if (!L.length) return; const b = bat(), by = new Map(); for (const s of L) { if (!by.has(s.s)) by.set(s.s, []); by.get(s.s).push(s); }
      for (const [s0, S] of by) { begin(st, Object.assign({}, s0, { hit: 0, glow: 0, body: s0.body * 1.5 })); for (const s of S) { const c = Math.cos(s.r), n = Math.sin(s.r), h = Math.cos(s.q), z = Math.sin(s.q), al = Math.min(1, (s.life - s.t) * 2.6), g = s.t ? .1 + .5 * Math.max(0, 1 - s.t * 3) + .8 * Math.pow(Math.max(0, z), 14) : .55, put = k => s.Q.map(v => { const x = v[0] * h; return [s.p[0] + x * c - v[1] * n + z * k, s.p[1] + x * n + v[1] * c, s.p[2] + v[2] + v[0] * z * .5 - Math.abs(k)]; });
        /* 玻璃有厚度：後面再墊一片，轉到側面時看得到邊 */ if (s.t) facet(b, s.f, put(.035), [s.p[0] + z * .035, s.p[1], s.p[2] - .035], al * .45, .7, g * .5); facet(b, s.f, put(0), s.p, al, 1, g); } b.flush(); }
    },
    /* 疊在一般盾片上的彩光。q4 是四個角的世界座標（左上、右上、右下、左下），id 讓每一片的時間錯開 */
    sheen(st, L, s) { const b = bat(); begin(st, s); for (const [tex, q4, id, a] of L) { X.bind(0, tex); const r = (id * .37) % 1, q = (id * .61 + .2) % 1; for (const i of [0, 1, 2, 0, 2, 3]) { const p = q4[i], x = i === 1 || i === 2 ? 1 : -1, y = i > 1 ? 1 : -1; b.push(p[0], p[1], p[2] + .003, x, y, 1, 0, r, q, a, 1, 2, 0); } b.flush(); } }
  };
})(globalThis.G);
