/* 事件的演出：去的人走到東西旁邊動手，成敗都演在場景裡；鏡頭把場景和旁邊的窗排成一組。
   人怎麼站、怎麼離開由 G.Dungeon3D 處理，這裡決定什麼時候做什麼動作 */
(function (G) {
  'use strict';
  const U = G.ui, h = U.h, A = G.app, Act = G.acting = { ask: null, went: null }, TAU = Math.PI * 2, CELL = 4, DO = { str: 'heavy', dex: 'stab', con: 'block', int: 'cast', wis: 'cast', cha: 'buff' };
  /* 現在的場面：dg 場景、o 特寫中的實體、p 事件本身、a 上前的英雄 */
  const set = Act.set = () => { const dv = A.dv, dg = dv && !dv.dead && dv.dg, o = dg && dg.focused; return o && o.a.length ? { dv, dg, o, st: dg.st, p: o.a[0], a: o.a.find(x => x.guest === 1) } : null; }, on = () => Act.ask && Act.ask.p.isConnected, mid = (x, k) => [x.x, x.y + x.height * k, x.z];

  /* ---------- 取景 ---------- */
  /* 橫的畫面：場景裡的東西和旁邊的窗（或結果）靠成一組，整組放在畫面正中，眼睛不用左右跑。東西越寬，鏡頭就退遠一點；最多退到剛才站的位置，再不夠就把視野放寬。
     mode：ask 選項攤開、go 只留下選中的那扇窗、told 右邊是結果。直的畫面維持上下排，只有人上前時才重新取景 */
  const EDGE = .03, GAP = .03, shot = Act.shot = (dg, sec, mode, keep) => {
    const o = dg.focused, wide = !U.narrow(), a = dg.guests(o)[0], own = o ? o.a.filter(x => !x.guest) : []; dg.mode = mode = mode || dg.mode || 'ask'; if (!o || !o.a.length || (!wide && !a)) return;
    const p = o.a[0], c = dg.cam, q = dg.st.cam.p, W = innerWidth, at = x => (x.bx == null ? x.px || 0 : x.bx + (o.dx || 0)), cx = p.x - (p.px || 0) * dg.st.right[0], cz = p.z - (p.px || 0) * dg.st.right[2], L = Math.hypot(cx - q[0], cz - q[2]) - c.back, T = Math.tan(dg.st.cam.fov / c.zoom / 2) * W / innerHeight, far = Math.max(L, Math.hypot(cx - dg.run.pos.x * CELL, cz - dg.run.pos.y * CELL) + 1.6);
    const lo = a ? a.rest - (a.flat ? a.height * .86 : a.width * .57) : Math.min(...own.map(x => at(x) - x.width * .5)), hi = own.length ? Math.max(...own.map(x => at(x) + x.width * .52)) : a.width * .5, k = on() ? Act.ask : null, P = k && k.p, side = !wide ? 0 : !P ? .36 : (mode === 'go' && k.m ? k.m.gl.offsetWidth : P.offsetWidth) / W, stay = keep && wide && P && P.pl ? P.pl / W - GAP : 0, room = stay ? stay - EDGE : wide ? 1 - EDGE * 2 - GAP - side : .94;
    const D = (hi - lo) / (room * 2 * T), R = G.clamp(D, L, far), z = G.clamp(D / R, 1, 1.16), w = (hi - lo) / (2 * R * T * z), x0 = stay ? stay - w : wide ? Math.max(EDGE, (1 - w - GAP - side) / 2) : .5 - w / 2, sx = (lo + hi) / 2 / (R * T * z) + 1 - 2 * x0 - w, sy = wide ? -.04 : mode === 'told' ? -.3 : -.5, s = [c.sx, c.back, c.sy, c.zoom];
    if (wide && P && !stay) { P.style.setProperty('--pl', (P.pl = Math.round(Math.min(1 - EDGE - side, x0 + w + GAP) * W)) + 'px'); P.style.setProperty('--pr', 'auto'); }
    return dg.tween(sec || .5, t => { c.sx = G.lerp(s[0], sx, t); c.back = G.lerp(s[1], R - L, t); c.sy = G.lerp(s[2], sy, t); c.zoom = G.lerp(s[3], z, t); });
  };
  /* 窗放得下就放大；字多的事件才把窗縮小一點，縮到底還放不下，文字才需要捲動 */
  const fit = k => {
    const p = k.p, t = p.querySelector('.etx'); p.style.removeProperty('--eh'); p.style.removeProperty('--wk'); if (U.narrow() || !k.M || k.o.solo || !t) return; const over = () => p.lastElementChild.getBoundingClientRect().bottom - p.firstElementChild.getBoundingClientRect().top - p.clientHeight;
    for (let z = .94; over() > 2 && z > .7; z -= .06) p.style.setProperty('--wk', z); const o = over(); if (o > 2) p.style.setProperty('--eh', Math.max(3 * U.q(), t.offsetHeight - o) + 'px');
  };
  /* 視窗大小改變之後 */
  const reframe = dg => { const a = dg.guests(dg.focused).length; if (!a && !on()) return; if (!a) fit(Act.ask); shot(dg, .2); };

  /* ---------- 英雄上前、動手 ---------- */
  /* 被震退的人走回原位，鏡頭也回到有選項時的取景 */
  const home = Act.home = (s, mode) => { const a = s.a, x = a.px; a.rest = a.home; a.flat = 0; if (a.anim && a.anim.hold) a.anim = null; shot(s.dg, .4, mode); s.dg.tween(.3, t => { a.px = G.lerp(x, a.home, t); }); };
  /* 攤開選項。k 是目前那一塊面板的主人（選項或結果），k.p 是面板 */
  const begin = k => { Act.ask = k; const s = set(); if (s) s.dg.reframe = () => reframe(s.dg); return s; };
  Act.open = k => { fit(k); const s = begin(k); if (!s) return; if (s.a) home(s, 'ask'); else shot(s.dg, .4, 'ask'); };
  Act.back = () => { const s = set(); if (s && s.a) home(s, 'go'); };
  Act.come = async (w, mode) => {
    const s = set(); if (!s || !G.art.figures[w]) return null; const { dg, o, st, p } = s; if (s.a) { if (s.a.fig === w) { home(s, mode); return s.a; } dg.leave(o, s.a); }
    const a = new G.Actor(w, { bill: true, scale: .94, S: G.gfx.quality < .7 ? .6 : 1, flip: 1, dissolve: 1 }), sum = p.width + a.width, gap = G.clamp(3.9 - sum / 2, sum * (U.narrow() ? .27 : .3), sum * .42), all = gap + sum / 2; { const u = dg.run.party.find(q => q.cls === w); if (u) G.Anim.lamp(a, u.hp / G.heroMaxHp(dg.run, u)); /* 小燈籠跟著他剩下的生命亮或暗 */ } a.guest = 1; a.home = a.rest = (a.width - all) / 2; a.px = a.home - 1.9; a.pz = .16; o.a.push(a); st.actors.push(a); dg.slide(o, (all - p.width) / 2, .5); dg.face(p, -1); dg.put(o); shot(dg, .5, mode);
    await dg.tween(.55, t => { a.px = a.home - 1.9 * (1 - t); a.py = Math.abs(Math.sin(t * TAU)) * .09; a.dissolve = Math.max(0, 1 - t * 2.4); }, t => 1 - (1 - t) * (1 - t)); a.py = 0; return a;
  };
  /* 依檢定的屬性動手 */
  Act.tries = (a, stat) => { const s = set(); if (!s || !a || a.guest !== 1) return; const q = G.Anim.play(a, DO[stat] || 'buff', { slow: 1.15 }); s.dg.tween(q.hit, () => 0).then(() => { if (a.guest !== 1) return; const c = G.get('class', a.fig).color, p = s.o.a[0]; p.flash = .5; s.st.fx.burst(mid(p, .5), [c, '#fff6dc'], { n: 9, sp: 2 }); s.st.fx.ring(mid(p, .5), c, { s1: 1.5, life: .3 }); }); };
  Act.won = big => { const s = set(); if (!s) return; const { dg, st, p, a } = s, k = big ? 1.6 : 1; if (a) G.Anim.play(a, 'win', { slow: 1.2 }); if (p.guest) return; G.Anim.play(p, 'buff'); p.boost = 1; p.boostD = .7; dg.tween(.55, t => { p.py = Math.sin(t * Math.PI) * .24 * k; }).then(() => { p.py = 0; }); st.fx.ring(mid(p, .5), '#ffe9a0', { s1: 3.4 * k }); st.fx.flash(mid(p, .55), '#ffe0a0', 1.7 * k, .3); st.fx.burst(mid(p, .6), ['#ffe9a0', '#ffd35a', '#fff6dc', '#8fe0c0'], { n: Math.round(24 * k), sp: 3 * k, up: 1.3 }); if (big) st.fx.pillar([p.x, 0, p.z], '#ffe9a0'); };
  Act.lost = big => {
    const s = set(); if (!s) return; const { dg, st, p, a } = s; const q = p.guest ? { hit: .1 } : G.Anim.play(p, 'attack'); dg.tween(q.hit, () => 0).then(() => { st.addShake(big ? .9 : .55); st.fx.burst(mid(p, .5), ['#ff6a5a', '#8a2a4a', '#4a2a5a'], { n: big ? 30 : 18, sp: 3.2 }); U.sfx('glass_crack', { vol: .6 }); if (!a || a.guest !== 1) return; G.Anim.play(a, big ? 'down' : 'hurt'); a.flash = .6; const x = a.px; /* 大失敗會往後躺平，腳要留在原地 */ a.rest = big ? a.home + .35 : Math.max(a.home - .4, Math.min(a.home, a.width * .36 - 2)); a.flat = big; /* 骰子還停在窗上，窗不能動 */ shot(dg, .4, '', 1); dg.tween(.34, t => { a.px = G.lerp(x, a.rest, t); a.py = Math.sin(t * Math.PI) * .2; }, t => 1 - (1 - t) * (1 - t)).then(() => { a.py = 0; }); });
  };
  /* 開打：牠們先吼，人舉起武器 */
  Act.roar = () => { const s = set(); if (!s) return; const { dg, st, o, p, a } = s; o.a.forEach((x, i) => { if (!x.guest && x.T.a.fig.id !== 'p_shard') dg.tween(.08 + i * .1, () => 0).then(() => G.Anim.play(x, 'cast')); }); dg.tween(.4, () => 0).then(() => { st.addShake(.6); st.fx.ring(mid(p, .5), '#ff6a5a', { s1: 4 }); st.fx.flash(mid(p, .5), '#ff4a3a', 1.6, .3); if (a) G.Anim.play(a, 'block', { slow: 1.6 }); }); };
  /* 拿到的東西從事件裡飛出來，賠掉的打在人身上 */
  Act.spoils = (E, a) => { const s = set(); if (!s || A.quiet()) return; const { st, p, dv } = s; E.log.slice(0, 6).forEach((l, i) => setTimeout(() => { if (dv.dead || !dv.el.isConnected) return; const P = st.project(mid(p, .6)), Q = a && a.guest === 1 ? st.project(mid(a, .6)) : [P[0], P[1] - 120], e = h('i.lut' + (l.good ? '' : '.bad'), U.icon(l.icon, l.good ? '#ffe08a' : '#ff8a78')); if (P[2] <= 0) return; dv.el.append(e); const m = [(P[0] + Q[0]) / 2 + (i % 2 ? 40 : -20), Math.max(3.4 * U.q(), Math.min(P[1], Q[1]) - innerHeight * .2)], at = (q, z) => `translate(${q[0]}px,${q[1]}px) translate(-50%,-50%) scale(${z})`; e.animate([{ transform: at(P, .3), opacity: 0 }, { transform: at(m, 1.35), opacity: 1, offset: .38, easing: 'cubic-bezier(.3,0,.7,1)' }, { transform: at(m, 1.35), opacity: 1, offset: .55 }, { transform: at(Q, .5), opacity: .2 }], { duration: 1250, easing: 'cubic-bezier(.2,.8,.4,1)' }).onfinish = () => { e.remove(); if (!dv.dead && a && a.guest === 1) { a.flash = .35; st.fx.burst(mid(a, .6), l.good ? '#ffe9a0' : '#ff6a5a', { n: 8, sp: 1.8 }); } }; }, 200 + i * 230)); };

  /* 結果出來了。擲過骰的，成敗剛剛演過；沒擲骰的，這時候才有人上前去做。Act.went 是去的人（沒有指定就派第一個還站著的） */
  Act.tell = k => {
    const s = begin(k), w = Act.went, E = k.E, L = E.log; Act.went = null; if (!s) return; const own = s.dg.acts(s.o); shot(s.dg, .6, 'told'); if (own) return Act.spoils(E); if (!w) return; if (k.roll) return Act.spoils(E, s.a); const P = s.dv.run.party;
    Act.come(w.cls || (P.find(x => x.hp > 0) || P[0]).cls, 'told').then(a => { if (!a || !k.p.isConnected) return; const bad = E.sprung || L.some(l => !l.good && l.icon !== 'coin') && !L.some(l => l.good), q = G.Anim.play(a, 'buff'); if (set()) s.dg.tween(q.hit, () => 0).then(() => { if (E.after.some(x => x.t === 'fight')) return Act.roar(); (bad ? Act.lost : Act.won)(0); Act.spoils(E, a); }); });
  };
})(globalThis.G);
