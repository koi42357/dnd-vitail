/* 3D 舞台：石造世界 + 玻璃角色 + 花窗光束 + 火焰 + 粒子。迷宮與戰鬥共用。 */
(function (G) {
  'use strict';
  const X = G.gfx, M = G.mat, PX = 1 / 300; G.PX = PX;
  const MAXL = 8;
  const HASH = 'float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}float fbm(vec2 p){float a=0.,b=.5;for(int i=0;i<4;i++){a+=b*vn(p);p=p*2.03+17.;b*=.5;}return a;}';
  /* 燈火快沒了：離亮著的那一圈（nc.xyz 圓心、nc.w 半徑）越遠越黑，nk 是黑的程度。只壓石牆、地板和花窗，人不變暗 */
  const NIGHT = 'uniform vec4 nc;uniform float nk;float night(vec3 p){vec3 d=(p-nc.xyz)*vec3(1.,.8,1.);return mix(1.,.07+.93*smoothstep(1.,.3,length(d)/nc.w),nk);}';
  let P = null;
  function progs() {
    if (P) return P; P = {};
    P.world = X.prog(`layout(location=0) in vec3 p;layout(location=1) in vec3 n;layout(location=2) in vec2 uv;layout(location=3) in vec2 m;layout(location=4) in vec3 l;uniform mat4 vp;out vec3 P,Nn,L;out vec2 U,Q;void main(){P=p;Nn=n;U=uv;Q=m;L=l;gl_Position=vp*vec4(p,1.);}`,
      `in vec3 P,Nn,L;in vec2 U,Q;out vec4 o;uniform sampler2DArray al,nr;uniform vec3 eye,lampP,lampC,ambU,ambD,fogC;uniform float lampR,fogD,time,flick,wet;uniform vec4 dl[${MAXL}];uniform vec3 dc[${MAXL}];uniform int nd;${NIGHT}
      void main(){vec3 N=normalize(Nn);vec3 V=normalize(eye-P);if(dot(N,V)<0.)N=-N;vec3 a=dFdx(P),b=dFdy(P);vec2 u=dFdx(U),v=dFdy(U);vec3 bp=cross(b,N),ap=cross(N,a);vec3 T=bp*u.x+ap*v.x,B=bp*u.y+ap*v.y;float iv=inversesqrt(max(dot(T,T),dot(B,B))+1e-9);
      vec3 q=vec3(U,floor(Q.x+.5));vec4 A=texture(al,q),R=texture(nr,q);vec2 nn=(R.xy*2.-1.)*1.5;vec3 n=normalize(T*iv*nn.x+B*iv*nn.y+N);vec3 alb=pow(A.rgb,vec3(2.2));float ao=Q.y*R.w;
      vec3 li=mix(ambD,ambU,n.y*.5+.5)*ao+L*flick*(.55+.45*max(0.,dot(n,N)))*mix(1.,R.w,.6);vec3 sp=vec3(0.);float gl2=mix(60.,8.,R.z);
      vec3 d=lampP-P;float ds=length(d);d/=ds;float f=max(0.,1.-ds/lampR);f=f*f/(1.+ds*ds*.09);float nl=max(0.,dot(n,d)*.85+.15);li+=lampC*f*nl;sp+=lampC*f*pow(max(0.,dot(n,normalize(d+V))),gl2)*wet*(1.-R.z*.8);
      for(int i=0;i<nd;i++){vec3 e=dl[i].xyz-P;float s=length(e);e/=s;float k=max(0.,1.-s/dl[i].w);k=k*k/(1.+s*s*.15);li+=dc[i]*k*max(0.,dot(n,e)*.8+.2);sp+=dc[i]*k*pow(max(0.,dot(n,normalize(e+V))),gl2)*wet*.6;}
      sp+=L*pow(max(0.,1.-abs(dot(n,V))),3.)*wet*.35*(N.y>.5?1.:.3);
      vec3 c=alb*li+sp*(.3+alb);float fd=length(eye-P);c=mix(fogC,c,exp(-fd*fogD));float w=night(P);c=c*w+alb*vec3(1.05,.58,.21)*nk*pow(max(0.,1.-length((P-nc.xyz)*vec3(1.,.8,1.2))/(nc.w*.8)),1.5)*(.35+.65*max(0.,n.y))*ao;o=vec4(c,1.);}`);
    P.glass = X.prog(`layout(location=0) in vec3 p;layout(location=1) in vec2 uv;layout(location=2) in vec4 t;layout(location=3) in vec4 f;layout(location=4) in vec2 g;uniform mat4 vp;out vec3 P;out vec2 U,H;out vec4 T,F;void main(){P=p;U=uv;T=t;F=f;H=g;gl_Position=vp*vec4(p,1.);}`,
      `in vec3 P;in vec2 U,H;in vec4 T,F;out vec4 o;uniform sampler2D tc,td,tk;uniform vec3 eye,fogC,back,flashC;uniform float time,fogD,seed,sweep,lit,em;uniform vec4 bl;uniform vec4 dl[${MAXL}];uniform vec3 dc[${MAXL}];uniform int nd;${HASH}
      void main(){vec4 c=texture(tc,U);if(c.a<.012)discard;vec3 d=texture(td,U).rgb;vec2 n=d.xy*2.-1.;vec3 k=pow(max(c.rgb/c.a,0.),vec3(2.2));float be=0.;
      /* 褪色：離 bl.xyz 比 bl.w 近的地方，紅玻璃變成白玻璃。只認紅色，金色、綠色、紫色都不動 */
      if(bl.w>0.){float q=length((P-bl.xyz)*vec3(1.,.8,.7))+(fbm(P.xy*1.3+seed)-.5)*2.2,m=smoothstep(bl.w,bl.w-.8,q),rd=smoothstep(k.g*.7,k.g*.95+.001,k.b)*smoothstep(1.05,1.5,k.r/max(k.b,.0005))*smoothstep(.08,.3,(k.r-k.g)/max(k.r,.001));k=mix(k,mix(vec3(.085,.085,.14),vec3(.80,.80,.86),pow(k.r,.62)),m*rd);be=m*(1.-m)*4.*rd;}
      float lum=dot(k,vec3(.3,.58,.12));float lead=smoothstep(.004,.03,lum);
      vec3 r=k*back*(1.05+.25*sin(time*.7+seed+H.y*3.));
      float ph=H.x*2.2+H.y*1.3-time*.55+seed+dot(n,vec2(2.6,1.9));float g=pow(max(0.,dot(normalize(vec3(n*.9,1.)),normalize(vec3(sin(ph)*1.2,cos(ph*.7)*.8+.3,1.)))),72.);r+=(k*1.5+.05)*g*lead*1.1;
      float sw=exp(-pow((H.x+H.y*.35-sweep)*7.,2.));r+=(k*2.+.25)*sw*lead*(.6+.6*n.x);
      for(int i=0;i<nd;i++){vec3 e=dl[i].xyz-P;float s=length(e);float q=max(0.,1.-s/dl[i].w);q=q*q;r+=dc[i]*lit*(k*.34+.015*lead)*q*(.6+.4*dot(normalize(vec3(n,1.)),normalize(e+vec3(0.,0.,1.))));}
      r+=k*d.z*em*(1.9+.7*sin(time*2.6+seed))+k*F.z*lead;
      if(F.y>0.){vec2 q=texture(tk,H*1.15).rg;float m=q.g*smoothstep(1.02-F.y,1.12-F.y,q.r);r=mix(r,vec3(.004),m*.85);float e=texture(tk,H*1.15+vec2(.006,.005)).g*smoothstep(1.02-F.y,1.12-F.y,q.r);r+=(k+.12)*max(0.,e-m)*1.7;}
      r+=vec3(1.,.34,.36)*be*.5;r=mix(r,flashC*(.5+lum*1.8),F.x);r*=T.rgb;float al=c.a*T.a;if(F.w>0.){float z=fbm(H*9.+seed);float a=smoothstep(F.w-.02,F.w+.03,z+.02);float eg=smoothstep(F.w+.12,F.w,z)*a;al*=a;r+=flashC*eg*3.;}
      float fd=length(eye-P);r=mix(fogC,r,exp(-fd*fogD*.55));o=vec4(r*al,al);}`);
    P.pane = X.prog(`layout(location=0) in vec3 p;layout(location=1) in vec2 uv;layout(location=2) in vec4 t;uniform mat4 vp;out vec3 P;out vec2 U;out vec4 T;void main(){P=p;U=uv;T=t;gl_Position=vp*vec4(p,1.);}`,
      `in vec3 P;in vec2 U;in vec4 T;out vec4 o;uniform sampler2D tc;uniform vec3 eye,fogC;uniform float fogD,time,add,lod;${NIGHT}void main(){vec4 c=textureLod(tc,U,lod>0.?lod:textureQueryLod_(U));if(add>.5){vec3 k=pow(max(c.rgb/max(c.a,.001),0.),vec3(1.7))*c.a;float fd=length(eye-P);o=vec4(k*T.rgb*T.a*exp(-fd*fogD)*night(P),0.);return;}if(c.a<.01)discard;vec3 k=pow(max(c.rgb/c.a,0.),vec3(2.2));vec3 r=k*T.rgb;float fd=length(eye-P);r=mix(fogC,r,exp(-fd*fogD*.5))*night(P);o=vec4(r*c.a*T.a,c.a*T.a);}`.replace('textureLod(tc,U,lod>0.?lod:textureQueryLod_(U))', '(lod>0.?textureLod(tc,U,lod):texture(tc,U))'));
    P.fire = X.prog(`layout(location=0) in vec3 p;layout(location=1) in vec2 uv;layout(location=2) in vec4 t;uniform mat4 vp;out vec2 U;out vec4 T;void main(){U=uv;T=t;gl_Position=vp*vec4(p,1.);}`,
      `in vec2 U;in vec4 T;out vec4 o;uniform float time;${HASH}void main(){vec2 u=U;float t=time*1.5+T.a*17.;float n=fbm(vec2(u.x*3.2+T.a*9.,u.y*2.4-t*1.5));float x=(u.x-.5)*2.+(n-.47)*1.5*u.y;float w=(1.-u.y)*.82*smoothstep(0.,.16,u.y+.04);float d=1.-abs(x)/max(w,.001);float a=clamp(d*1.12+(n-.5)*.75,0.,1.)*step(abs(x),w);a*=smoothstep(1.,.5,u.y);/* 三層：外焰深、中間是本色、只有根部一小塊最亮，才看得出火的形狀 */vec3 c=pow(T.rgb,vec3(2.3))*.55*smoothstep(.06,.24,a)+T.rgb*T.rgb*.42*smoothstep(.34,.46,a)+(T.rgb*.5+vec3(.06))*smoothstep(.66,.82,a)*smoothstep(.75,.35,u.y);o=vec4(c,0.);}`);
    P.fx = X.prog(`layout(location=0) in vec3 p;layout(location=1) in vec2 uv;layout(location=2) in vec4 t;uniform mat4 vp;out vec2 U;out vec4 T;void main(){U=uv;T=t;gl_Position=vp*vec4(p,1.);}`,
      `in vec2 U;in vec4 T;out vec4 o;uniform sampler2D tc;uniform float add;void main(){vec4 c=texture(tc,U);if(add>.5)o=vec4(c.rgb*T.rgb*T.a,0.);else{float a=c.a*T.a;if(a<.01)discard;o=vec4(pow(c.rgb/max(c.a,.001),vec3(2.2))*T.rgb*a,a);}}`);
    P.sky = X.prog('layout(location=0) in vec2 p;out vec2 uv;void main(){uv=p*.5+.5;gl_Position=vec4(p,.9999,1.);}', 'in vec2 uv;out vec4 o;uniform vec3 a,b;void main(){o=vec4(mix(a,b,uv.y),1.);}');
    return P;
  }
  /* 裂紋貼圖：R=出現順序，G=線條 */
  let crackTex = null;
  function cracks() {
    if (crackTex) return crackTex; const N = 512, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), R = new G.RNG('crack'); x.fillStyle = '#000'; x.fillRect(0, 0, N, N); x.lineCap = 'round'; const pts = [[.52, .42], [.4, .62], [.62, .25], [.35, .3], [.6, .75], [.48, .12], [.5, .9]];
    pts.map((p, i) => [p, 1 - i * .13]).reverse().forEach(([p, v]) => { const n = 9; for (let k = 0; k < n; k++) { let a = k / n * 6.28 + R.range(-.3, .3), px = p[0] * N, py = p[1] * N, w = 3.2; const seg = R.int(5, 9); for (let s = 0; s < seg; s++) { const l = R.range(14, 34), nx = px + Math.cos(a) * l, ny = py + Math.sin(a) * l, q = Math.max(.12, v - s * .035); x.strokeStyle = `rgb(${q * 255},255,0)`; x.lineWidth = w; x.beginPath(); x.moveTo(px, py); x.lineTo(nx, ny); x.stroke(); if (R.chance(.45)) { const a2 = a + R.range(.5, 1) * (R.chance(.5) ? 1 : -1), l2 = R.range(10, 30); x.lineWidth = w * .6; x.beginPath(); x.moveTo(nx, ny); x.lineTo(nx + Math.cos(a2) * l2, ny + Math.sin(a2) * l2); x.stroke(); } px = nx; py = ny; a += R.range(-.45, .45); w *= .84; } } });
    return crackTex = X.tex(c, { pre: false });
  }

  /* 柔光貼圖：pool 一團、beam 從上面灑下來的一道 */
  const softs = {};
  G.soft = k => {
    if (softs[k]) return softs[k]; const N = 128, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), I = x.createImageData(N, N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const u = (i + .5) / N * 2 - 1, v = (j + .5) / N, d = Math.hypot(u, v * 2 - 1), e = Math.abs(u) / (.3 + .62 * v), a = k === 'pool' ? Math.pow(Math.max(0, 1 - d), 1.6) : Math.pow(Math.max(0, 1 - e * e), 2) * Math.pow(Math.min(1, v * 1.9), 1.5) * Math.min(1, (1 - v) * 4), q = (j * N + i) * 4; I.data[q] = I.data[q + 1] = I.data[q + 2] = 255; I.data[q + 3] = a * 255; }
    x.putImageData(I, 0, 0); return softs[k] = X.tex(c, { pre: true });
  };

  /* ---------- 玻璃角色 ---------- */
  /* 自動曝光：整體偏亮的插圖（白羽、骨頭、冰）降低背光，避免在暗處糊成一團白 */
  const expo = c => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let s = 0, n = 0; for (let i = 0; i < d.length; i += 16) if (d[i + 3] > 128) { s += Math.pow((d[i] * .3 + d[i + 1] * .58 + d[i + 2] * .12) / 255, 2.2); n++; } const m = n ? s / n : .15; return G.clamp(Math.pow(.17 / Math.max(.05, m), .8), .5, 1.12); };
  const texCache = new Map();
  G.atlasTex = function (id, S) { const k = id + ':' + S; if (texCache.has(k)) return texCache.get(k); const a = G.art.atlas(id, S), t = { a, c: X.tex(a.color), d: X.tex(a.data, { pre: false }) }; const still = G.art.still(id, { scale: .16, cache: false }), b = document.createElement('canvas'); b.width = still.width + 24; b.height = still.height + 24; const y = b.getContext('2d'); y.filter = 'blur(3.5px)'; y.drawImage(still, 12, 12); t.shadow = X.tex(b); t.blur = b; t.sw = 12 / .16; t.expo = expo(still); texCache.set(k, t); return t; };
  /* 純白的剪影（邊緣柔和），墊在黑影後面當輪廓光 */
  G.outline = T => { if (T.flat) return T.flat; const b = T.blur, c = document.createElement('canvas'); c.width = b.width; c.height = b.height; const y = c.getContext('2d'); for (let i = 0; i < 2; i++) y.drawImage(b, 0, 0); y.globalCompositeOperation = 'source-in'; y.fillStyle = '#fff'; y.fillRect(0, 0, c.width, c.height); return T.flat = X.tex(c); };
  /* 換樓層時清掉用不到的角色。聖堂的擺設會一直留著，被清掉的（gone）等下次要畫時由 render 補回來 */
  G.dropTex = function (keep) { for (const [k, t] of texCache) if (!keep.has(k.split(':').slice(0, -1).join(':'))) { X.gl.deleteTexture(t.c); X.gl.deleteTexture(t.d); X.gl.deleteTexture(t.shadow); if (t.flat) X.gl.deleteTexture(t.flat); t.gone = 1; texCache.delete(k); G.art.cache.delete('atlas:' + k); } if (G.reelDrop) G.reelDrop(keep); };

  const mulA = (a, b) => [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]];
  /* 繞 pv 旋轉 r 度、縮放、位移 */
  const xf = (pv, r, dx, dy, sx, sy) => { const c = Math.cos(r * Math.PI / 180), s = Math.sin(r * Math.PI / 180); sx = sx || 1; sy = sy || 1; const a = c * sx, b = s * sx, d = -s * sy, e = c * sy; return [a, b, d, e, pv[0] + dx - a * pv[0] - d * pv[1], pv[1] + dy - b * pv[0] - e * pv[1]]; };

  class Actor {
    constructor(fig, o) { Object.assign(this, { fig, x: 0, y: 0, z: 0, scale: 1, flip: 1, alpha: 1, flash: 0, flashC: [1, 1, 1], crack: 0, boost: 0, dissolve: 0, tint: [1, 1, 1], t: Math.random() * 20, seed: Math.random() * 9, sweep: -2, pose: {}, root: [0, 0, 0, 1, 1], k: [0, 0, 0, 1, 1, 0] /* 演出用的額外變形：前後、高低（世界單位）、傾斜角、寬、高、支點高度（0 腳底～1 頭頂） */, ice: 0 /* 定格剩餘秒數 */, hidden: false, bill: false, lift: 0, back: 1, em: 1 /* 自己發光的部分多亮 */, mute: null /* 不畫的部件，例如熄掉的火 */ }, o); this.S = this.S || 1; this.T = G.atlasTex(fig, this.S); this.rig = G.art.figures[fig].rig || 'float'; this.anim = null; this.queue = null; }
    get width() { return this.T.a.fig.w * PX * this.scale * .82; }
    get height() { return (this.T.a.fig.gy - (this.T.a.fig.top || 60)) * PX * this.scale; }
    update(dt) { this.t += dt; if (this.sweep > -2 && this.sweep < 3) this.sweep += dt * 1.8; this.flash = Math.max(0, this.flash - dt * 4.5); if (this.boostD) this.boost = Math.max(0, this.boost - dt * this.boostD); if (this.ice > 0) this.ice -= dt; else { G.Anim.step(this, dt); if (this.reel) this.reel.step(dt); } }
    /* 各部件目前的變形矩陣（插圖座標） */
    mats() {
      const a = this.T.a, F = a.fig, cx = F.w / 2, gy = F.gy || F.h, s = PX * this.scale, M = {}, [rx, ry, rr, rsx, rsy] = this.root, k = this.k; let R0 = xf([cx, gy], rr, rx, ry, rsx, rsy); if (k[0] || k[1] || k[2] || k[3] !== 1 || k[4] !== 1) R0 = mulA(xf([cx, gy - k[5] * (gy - (F.top || 60))], k[2], k[0] / s, -k[1] / s, k[3] || .001, k[4]), R0);
      const mat = id => { if (M[id]) return M[id]; const p = a.parts.find(q => q.id === id); if (!p) return R0; const q = this.pose[id], par = p.par && p.par !== id ? mat(p.par) : R0; return M[id] = q ? mulA(par, xf(p.pv, q[0], q[1], q[2], q[3] || 1, q[4] || 1)) : par; }; return mat;
    }
    /* 插圖上某個部件的一點現在位於世界的哪裡 */
    at(id, x, y, mat) { const F = this.T.a.fig, s = PX * this.scale, m = (mat || this.mats())(id); return [this.x + (m[0] * x + m[2] * y + m[4] - F.w / 2) * s * this.flip, this.y + ((F.gy || F.h) - (m[1] * x + m[3] * y + m[5])) * s + this.lift, this.z + .34]; }
    /* 將各部件頂點推入批次 */
    emit(b, right, up, fwd) {
      const a = this.T.a, F = a.fig, cx = F.w / 2, gy = F.gy || F.h, s = PX * this.scale, mat = this.mats();
      const T0 = [...this.tint, this.alpha], PA = this.partA /* 單一部件的濃淡，例如燈籠亮起來的那一層 */, f = [this.flash, this.crack, this.boost, this.dissolve]; let zi = 0;
      for (const p of a.parts) { if (this.mute && this.mute.has(p.id)) continue; const ka = PA && PA[p.id] != null ? PA[p.id] : 1; if (ka < .01) { zi += .003; continue; } const T = ka < 1 ? [T0[0], T0[1], T0[2], T0[3] * ka] : T0, m = mat(p.id), q = (x, y, u, v) => { const X0 = m[0] * x + m[2] * y + m[4], Y0 = m[1] * x + m[3] * y + m[5], lx = (X0 - cx) * s * this.flip, ly = (gy - Y0) * s + this.lift; b.push(this.x + right[0] * lx + up[0] * ly + fwd[0] * zi, this.y + right[1] * lx + up[1] * ly + fwd[1] * zi, this.z + right[2] * lx + up[2] * ly + fwd[2] * zi, u, v, T[0], T[1], T[2], T[3], f[0], f[1], f[2], f[3], x / F.w, y / F.h); }; q(p.x0, p.y0, p.u0, p.v0); q(p.x1, p.y0, p.u1, p.v0); q(p.x1, p.y1, p.u1, p.v1); q(p.x0, p.y0, p.u0, p.v0); q(p.x1, p.y1, p.u1, p.v1); q(p.x0, p.y1, p.u0, p.v1); zi += .003; }
    }
  }
  G.Actor = Actor; G.xf = xf; G.mulA = mulA;

  class Stage {
    constructor() { progs(); this.actors = []; this.lights = []; this.flames = []; this.panes = []; this.decals = []; this.shafts = []; this.marks = [] /* 貼在牆上、地上和人背後的光，每一格畫面重算 */; this.shades = [] /* 壓暗的影子，畫在人背後 */; this.glints = [] /* 人身上的亮點，例如黑影裡的眼睛 */; this.fx = null; this.cam = { p: [0, 1.6, 9], yaw: 0, pitch: 0, roll: 0, fov: 38 * Math.PI / 180, sx: 0, sy: 0 }; this.shake = 0; this.time = 0; this.lamp = { p: [0, 2, 6], c: [1, .8, .55], r: 9 }; this.post = { bloom: .55, vig: .6, expo: 1.05 }; this.theme = null; this.sb = X.batch([3, 2, 4, 4, 2], 6 * 90); this.pb = X.batch([3, 2, 4], 6 * 900); this.parts = []; this.shards = []; this.speed = 1; }
    setTheme(t) { this.theme = t; this.mat = G.materials(t.id, t); }
    setWorld(w) { if (this.mesh) this.mesh.free(); this.mesh = w.mesh; }
    remove(a) { a.dead = true; const i = this.actors.indexOf(a); if (i >= 0) this.actors.splice(i, 1); }
    addShake(a) { this.shake = Math.min(1.4, this.shake + a); }
    light(p, c, r, life) { const l = { p, c, r, life: life || 0, t: 0, c0: c.slice() }; this.lights.push(l); return l; }
    project(p) { if (!this.vp) return [0, 0, -1]; const q = M.apply(this.vp, p), [w, h] = [innerWidth, innerHeight]; return [(q[0] * .5 + .5) * w, (.5 - q[1] * .5) * h, q[3]]; }
    update(dt) {
      dt = Math.max(0, Math.min(.1, dt)); dt *= this.speed; this.time += dt; this.shake = Math.max(0, this.shake - dt * 2.6); for (const a of this.actors) a.update(dt); this.actors = this.actors.filter(a => !a.dead);
      this.lights = this.lights.filter(l => { if (!l.life) return true; l.t += dt; const k = 1 - l.t / l.life; l.c = l.c0.map(v => v * Math.max(0, k)); return k > 0; }); if (this.fx) this.fx.update(dt, this); if (this.onUpdate) this.onUpdate(dt);
    }
    matrices() { const [w, h] = X.size(), c = this.cam, sh = this.shake * this.shake, t = this.time * 38; const p = [c.p[0] + Math.sin(t * 1.1) * sh * .13, c.p[1] + Math.sin(t * 1.37 + 1) * sh * .11, c.p[2]]; this.V = M.view(p, c.yaw + Math.sin(t * .9) * sh * .006, c.pitch, c.roll + Math.sin(t * 1.2) * sh * .012); this.Pm = M.persp(c.fov, w / h, .08, 90, c.sx, c.sy); this.vp = M.mul(this.Pm, this.V); this.eye = p; this.right = [this.V[0], this.V[4], this.V[8]]; this.upv = [this.V[1], this.V[5], this.V[9]]; this.fwd = [this.V[2], this.V[6], this.V[10]]; }
    /* 和著色器裡的 night 一樣，給擺設和火焰用；留多一點，看得出輪廓 */
    nightAt(x, y, z) { const n = this.night; if (!n || !n.k) return 1; const t = G.clamp((1 - Math.hypot(x - n.c[0], (y - n.c[1]) * .8, z - n.c[2]) / n.r) / .7, 0, 1); return 1 - n.k * (1 - (.2 + .8 * t * t * (3 - 2 * t))); }
    /* 動態光源最多 8 盞：超過時取離鏡頭最近的 */
    lightU(u) { const gl = X.gl, e = this.eye, L = (this.lights.length > MAXL ? this.lights.slice().sort((p, q) => ((p.p[0] - e[0]) ** 2 + (p.p[2] - e[2]) ** 2) - ((q.p[0] - e[0]) ** 2 + (q.p[2] - e[2]) ** 2)) : this.lights).slice(0, MAXL), a = new Float32Array(MAXL * 4), b = new Float32Array(MAXL * 3); L.forEach((l, i) => { a.set([l.p[0], l.p[1], l.p[2], l.r], i * 4); b.set(l.c, i * 3); }); gl.uniform4fv(u.dl, a); gl.uniform3fv(u.dc, b); gl.uniform1i(u.nd, L.length); }
    quadP(b, p, r, up, w, h, uv, c, a) { const q = (sx, sy, u, v) => b.push(p[0] + r[0] * sx * w + up[0] * sy * h, p[1] + r[1] * sx * w + up[1] * sy * h, p[2] + r[2] * sx * w + up[2] * sy * h, u, v, c[0], c[1], c[2], a); const [u0, v0, u1, v1] = uv; q(-.5, 1, u0, v0); q(.5, 1, u1, v0); q(.5, 0, u1, v1); q(-.5, 1, u0, v0); q(.5, 0, u1, v1); q(-.5, 0, u0, v1); }
    render() {
      const gl = X.gl, th = this.theme; if (!th || !this.mesh) return; for (const q of this.actors) if (q.T.gone) q.T = G.atlasTex(q.fig, q.S); this.matrices(); const nt = this.night || { c: [0, 0, 0], r: 1, k: 0 }; X.begin(th.fog.c.map(v => v * (1 - .93 * nt.k))); let u; for (const q of [P.pane, P.world]) { u = q.use(); gl.uniform4f(u.nc, nt.c[0], nt.c[1], nt.c[2], nt.r); gl.uniform1f(u.nk, nt.k); }
      const flick = .92 + .05 * Math.sin(this.time * 7.3) + .04 * Math.sin(this.time * 12.9 + 1);
      u = P.world.use(); gl.uniformMatrix4fv(u.vp, false, this.vp); X.bind(0, this.mat.al, true); X.bind(1, this.mat.nr, true); gl.uniform1i(u.al, 0); gl.uniform1i(u.nr, 1); gl.uniform3fv(u.eye, this.eye); const lp = this.lamp; gl.uniform3fv(u.lampP, lp.p); gl.uniform3fv(u.lampC, lp.c.map(v => v * flick * (lp.k == null ? 1 : lp.k))); gl.uniform1f(u.lampR, lp.r); gl.uniform3fv(u.ambU, th.amb.u); gl.uniform3fv(u.ambD, th.amb.d); gl.uniform3fv(u.fogC, th.fog.c); gl.uniform1f(u.fogD, th.fog.d); gl.uniform1f(u.time, this.time); gl.uniform1f(u.flick, flick * (this.bakeK == null ? 1 : this.bakeK)); gl.uniform1f(u.wet, th.wet == null ? .8 : th.wet); this.lightU(u); this.mesh.draw();
      /* 花窗 */
      const pane = (list, add, lod) => { if (!list.length) return; u = P.pane.use(); gl.uniformMatrix4fv(u.vp, false, this.vp); gl.uniform3fv(u.eye, this.eye); gl.uniform3fv(u.fogC, th.fog.c); gl.uniform1f(u.fogD, th.fog.d); gl.uniform1f(u.add, add ? 1 : 0); gl.uniform1f(u.lod, lod || 0); gl.uniform1i(u.tc, 0); const by = new Map(); for (const p of list) { if (!by.has(p.tex)) by.set(p.tex, []); by.get(p.tex).push(p); } for (const [t, ps] of by) { X.bind(0, t); for (const p of ps) { const c = p.c, a = p.a * (p.fl ? flick : 1); for (const v of [[0, 0, 0], [1, 1, 0], [2, 1, 1], [0, 0, 0], [2, 1, 1], [3, 0, 1]]) { const q = p.q[v[0]]; this.pb.push(q[0], q[1], q[2], v[1], v[2], c[0], c[1], c[2], a); } } this.pb.flush(); } };
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); pane(this.panes, false); if (this.shades.length) pane(this.shades, false); gl.blendFunc(gl.ONE, gl.ONE); pane(this.decals, true, 2.5); if (this.marks.length) pane(this.marks, true);
      /* 角色投在地面的彩色光影 */
      u = P.pane.use(); gl.uniform1f(u.add, 1); gl.uniform1f(u.lod, 0); gl.uniform3fv(u.eye, this.eye); gl.uniform1f(u.fogD, th.fog.d); gl.uniformMatrix4fv(u.vp, false, this.vp); gl.uniform1i(u.tc, 0);
      for (const a of this.actors) { if (a.hidden || a.noShadow || a.alpha <= .02) continue; const F = a.T.a.fig, s = PX * a.scale, m = a.T.sw, w = (F.w + m * 2) * s, L = ((F.gy || F.h) + m) * s * .62, r = a.bill ? this.right : [1, 0, 0], d = a.bill ? [-this.fwd[0] * -1, 0, -this.fwd[2] * -1] : [a.flip * -.28, 0, .96], y = a.y + .015, bx = a.x + r[0] * (a.root[0] * s + a.k[0]) * a.flip, bz = a.z, k = (F.h - (F.gy || F.h) + m) / (F.h + m * 2), q = (sx, t, u0, v0) => this.pb.push(bx + r[0] * sx * w * a.flip + d[0] * t * L, y, bz + r[2] * sx * w * a.flip + d[2] * t * L, u0, v0, 1, 1, 1, .95 * (a.cast == null ? 1 : a.cast) * a.alpha * (1 - a.dissolve) * (1 - t * .7)); q(-.5, 0, 0, 1 - k); q(.5, 0, 1, 1 - k); q(.5, 1, 1, 0); q(-.5, 0, 0, 1 - k); q(.5, 1, 1, 0); q(-.5, 1, 0, 0); X.bind(0, a.T.shadow); this.pb.flush(); }
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); if (this.fx) this.fx.draw(this, 'under', P); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); /* 特效會改成加亮混色，畫人物前要還原 */
      /* 角色（由遠到近） */
      const ds = a => (a.x - this.eye[0]) * this.fwd[0] + (a.y - this.eye[1]) * this.fwd[1] + (a.z - this.eye[2]) * this.fwd[2]; const list = this.actors.filter(a => !a.hidden && a.alpha > .01).sort((a, b) => ds(a) - ds(b));
      u = P.glass.use(); gl.uniformMatrix4fv(u.vp, false, this.vp); gl.uniform1i(u.tc, 0); gl.uniform1i(u.td, 1); gl.uniform1i(u.tk, 2); X.bind(2, cracks()); gl.depthMask(true); gl.uniform3fv(u.eye, this.eye); gl.uniform3fv(u.fogC, th.fog.c); gl.uniform1f(u.fogD, th.fog.d); gl.uniform1f(u.time, this.time); this.lightU(u); this.glassU = u;
      for (const a of list) { X.bind(0, a.T.c); X.bind(1, a.T.d); const bk = (th.back || [1, 1, 1]), ex = a.back * a.T.expo; gl.uniform3f(u.back, bk[0] * ex, bk[1] * ex, bk[2] * ex); gl.uniform1f(u.lit, a.T.expo); gl.uniform1f(u.em, a.em); gl.uniform3fv(u.flashC, a.flashC); gl.uniform1f(u.seed, a.seed); gl.uniform1f(u.sweep, a.sweep); const bl = a.bleach && this.bleach; gl.uniform4f(u.bl, bl ? bl[0] : 0, bl ? bl[1] : 0, bl ? bl[2] : 0, bl ? bl[3] : 0); if (!a.reel || !a.reel.solo) { a.emit(this.sb, a.bill ? this.right : [1, 0, 0], [0, 1, 0], a.bill ? this.fwd : [0, 0, 1]); this.sb.flush(); } if (a.reel) a.reel.draw(this); }
      gl.uniform4f(u.bl, 0, 0, 0, 0); if (this.fx) this.fx.drawShards(this, u); gl.depthMask(false); if (this.mush) this.mush.draw(this, P); if (this.wards) this.wards.draw(this, P);
      /* 加色：火焰、光束、特效 */
      gl.blendFunc(gl.ONE, gl.ONE); if (this.flames.length) { u = P.fire.use(); gl.uniformMatrix4fv(u.vp, false, this.vp); gl.uniform1f(u.time, this.time); for (const f of this.flames) this.quadP(this.pb, f.p, this.right, [0, 1, 0], f.w, f.h, [0, 1, 1, 0], this.night && this.night.k ? f.c.map(v => v * Math.max(.45, this.nightAt(...f.p))) : f.c, f.s || 0); this.pb.flush(); }
      pane(this.shafts, true, 3.2); if (this.glints.length) pane(this.glints, true); if (this.fxTop) gl.disable(gl.DEPTH_TEST); if (this.fx) this.fx.draw(this, 'over', P); gl.enable(gl.DEPTH_TEST);
      gl.depthMask(true); gl.disable(gl.BLEND); X.end(Object.assign({ time: this.time, tintS: th.tintS, tintH: th.tintH }, this.post));
    }
  }
  G.Stage = Stage;
})(globalThis.G);
