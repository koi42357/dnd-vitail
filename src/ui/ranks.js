/* 前後位置：把人拖到別的位置就走過去，戰鬥、迷宮、選角色都用同一個動作。
   U.shift 管手指和滑鼠；下半部是戰鬥畫面：拖的時候人跟著走，敵人的預告先改成對調以後的樣子，放手才算數。
   規則在 C.moveWhy（能不能走）和 C.move（走過去）；先看結果是在複製的戰局裡走一次。 */
(function (G) {
  'use strict';
  const U = G.ui, h = U.h, A = G.app;

  /* 橫向拖曳。can 回傳能不能拖；拖動才算拖，只是點一下照樣是點 */
  U.shift = function (el, o) {
    el.style.touchAction = 'none'; el.addEventListener('dragstart', e => e.preventDefault());
    el.addEventListener('pointerdown', e => {
      if (e.button || !o.can()) return; const x0 = e.clientX, id = e.pointerId; let on = 0;
      const move = e => { if (e.pointerId !== id) return; const d = e.clientX - x0; if (!on) { if (Math.abs(d) < 12) return; if (o.start(d) === false) return off(); on = 1; U.hideTip(); } o.move(d, e); }, up = e => { if (e.pointerId !== id) return; off(); if (!on) return; el.blur(); const stop = q => { q.stopPropagation(); q.preventDefault(); }; el.addEventListener('click', stop, { capture: true, once: true }); setTimeout(() => el.removeEventListener('click', stop, true), 60); o.end(e.type === 'pointerup'); }, off = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); };
      addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
    });
  };

  /* 換位置時每個人滑過去，不要跳過去。els 回傳 [編號, 元素]，前後各量一次 */
  const slide = (els, fn) => { const was = new Map(els().map(([k, e]) => [k, e.getBoundingClientRect().left])); fn(); for (const [k, e] of els()) { const d = was.get(k) - e.getBoundingClientRect().left; if (Math.abs(d) > 1) e.animate([{ translate: d + 'px 0' }, { translate: '0 0' }], { duration: 240, easing: 'cubic-bezier(.3,.9,.3,1)' }); } };
  /* 排成一排的人，最右邊站最前面，和戰鬥裡一樣。
     els()：由左到右 [編號, 元素]；move(從第幾個, 到第幾個)：真的換。每次重畫後叫一次 */
  U.lineup = function (box, els, move) {
    const L = els().map(x => x[1]), n = L.length, go = (a, b) => { U.sfx('die_pick', { vol: .7 }); slide(els, () => move(a, b)); };
    box.classList.add('lnp'); U.$$('.swp', box).forEach(e => e.remove());
    for (let i = 0; i + 1 < n; i++) {
      const b = h('button.swp', { 'aria-label': '對調位置', onclick: () => go(i, i + 1) }, U.icon('swap', '#ffd98a')); box.append(b);
      requestAnimationFrame(() => { const p = box.getBoundingClientRect(), a = L[i].getBoundingClientRect(), c = L[i + 1].getBoundingClientRect(); b.style.left = (a.right + c.left) / 2 - p.left + 'px'; b.style.top = a.top + a.height * (box.classList.contains('sps') ? .82 : .5) - p.top + 'px'; });
    }
    for (const e of L) {
      if (e.lnp) continue; e.lnp = 1; let R = [], T = [], i = 0, to = 0;
      U.shift(e, {
        can: () => !box.querySelector('.held'),
        start: () => { T = els().map(x => x[1]); i = to = T.indexOf(e); if (T.length < 2) return false; R = T.map(x => x.getBoundingClientRect().left); e.classList.add('held'); box.classList.add('drag'); U.sfx('die_pick', { vol: .7 }); },
        move: d => {
          const x = G.clamp(R[i] + d, R[0] - 14, R[R.length - 1] + 14); e.style.translate = x - R[i] + 'px 0'; let b = 0; R.forEach((r, j) => { if (Math.abs(r - x) < Math.abs(R[b] - x)) b = j; }); if (b === to) return; to = b; U.sfx('hover', { vol: .5 });
          T.forEach((q, j) => { if (j !== i) q.style.translate = (j > i && j <= to ? R[j - 1] - R[j] : j < i && j >= to ? R[j + 1] - R[j] : 0) + 'px 0'; });
        },
        end: ok => { const back = () => { for (const q of T) q.style.translate = ''; e.classList.remove('held'); box.classList.remove('drag'); }; if (ok && to !== i) { U.sfx('ok', { vol: .6 }); slide(els, () => { back(); move(i, to); }); } else back(); }
      });
    }
  };
  /* 陣列裡把一個人移到別的位置（最右邊是第 0 個，所以畫面上的順序是反的） */
  U.reseat = (A, a, b) => { const n = A.length - 1; A.splice(n - b, 0, A.splice(n - a, 1)[0]); };

  if (!G.BattleUI) return;
  Object.assign(G.BattleUI.prototype, {
    /* 走到第幾格（0 最前面）；不行的話回傳原因 */
    moveWhy(u, to) { const C = this.C; return !C.moveWhy ? '現在不能換位置' : to < 0 || to >= C.heroes.length ? '那邊沒有位置了' : C.moveWhy(C.get(u), to); },
    /* 現在走得到的每一格：{ to 第幾格, b 站在那裡的人, cost 花幾點 } */
    steps(u) {
      const C = this.C, me = C.get(u), key = [u, me.acts, this.busy, C.heroes.map(x => x.i + (x.down ? 'x' : ''))].join(); if (this.stK === key) return this.stL; this.stK = key;
      return this.stL = C.heroes.filter(x => x !== me && !x.down && !this.moveWhy(u, x.i)).map(x => ({ to: x.i, b: x.uid, cost: C.moveCost(me, x.i) }));
    },
    /* 先看結果：畫面上先走過去，預告和行動點跟著變 */
    moveSee(u, to) {
      const key = u ? u + to : ''; if ((this.swK || '') === key) return; this.swK = key; const C = this.C, N = this.b3.units, c = this.swC = u ? C.clone() : null; if (c) { c.move(c.get(u), to); this.swU = { u, n: Math.max(0, C.get(u).acts - c.get(u).acts) }; } else this.swU = null;
      for (const h of C.heroes) N.get(h.uid).oi = c ? c.get(h.uid).i : null; this.b3.layout(); this.intents(); this.preview(); const s = C.get(u || this.sel.h); if (s) this.mine(s);
    },
    moveDo(u, to) { const why = this.moveWhy(u, to); if (why) { this.moveSee(); this.no(why); return; } this.swK = ''; this.swC = this.swU = null; if (!this.C.move(this.C.get(u), to)) return; this.reset(); return this.flow(); },
    /* 往左 -1、往右 1：右邊是前面 */
    moveKey(k) { if (this.busy || this.ul || !this.C.move) return; const u = this.sel.h, h = this.C.get(u); if (h) return this.moveDo(u, h.i - k); },
    /* 拖一位英雄：走得到哪一格，就在那裡停一下給你看 */
    grip(x) {
      const u = x.uid, n = x.n; let px = 1, x0 = 0, to = null, L = [];
      U.shift(x.body, {
        can: () => this.C.move && !this.busy && !this.foeTurn && !n.gone && !this.ul && !this.C.get(u).down,
        start: () => {
          this.moveSee(); const S = this.steps(u), me = this.C.get(u); if (!S.length) { this.no([me.i - 1, me.i + 1].map(t => this.moveWhy(u, t)).find(w => w && w !== '那邊沒有位置了') || '沒有地方可以走', x.body); return false; }
          const [hx, hz] = n.home, p = v => this.b3.st.project([v, 0, hz])[0]; px = p(hx + 1) - p(hx); x0 = hx; to = null; L = S.map(q => ({ to: q.to, x: this.b3.units.get(q.b).home[0] })).concat({ to: null, x: hx }); n.drag = 1; if (this.sel.h !== u) this.setHero(u); this.el.classList.add('drag'); U.sfx('die_pick', { vol: .7 });
        },
        move: d => { const X = L.map(q => q.x), w = n.a.x = G.clamp(x0 + d / px, Math.min(...X) - .25, Math.max(...X) + .25), q = L.reduce((a, b) => Math.abs(b.x - w) < Math.abs(a.x - w) ? b : a); if (q.to === to) return; to = q.to; U.sfx('hover', { vol: .5 }); if (to == null) this.moveSee(); else this.moveSee(u, to); },
        end: ok => { n.drag = 0; this.el.classList.remove('drag'); if (ok && to != null) return this.moveDo(u, to); this.moveSee(); this.b3.layout(); }
      });
    },
    /* 選到的英雄走得到的地方，腳邊有一顆鈕：指著就先看結果，點了就走過去 */
    seats() {
      const W = this.eSw || (this.eSw = [0, 1].map(() => { const e = h('button.swp', { 'aria-label': '走到這裡', onpointerenter: q => { if (q.pointerType === 'mouse' && e.on) this.moveSee(e.u, e.to); }, onpointerleave: () => { if (!this.el.classList.contains('drag')) this.moveSee(); }, onclick: () => { if (e.on) this.moveDo(e.u, e.to); } }, U.icon('swap', '#ffd98a'), h('i.pip.on'), h('i.pip.on.p2')); this.eU.append(e); return e; }));
      if (this.swK) return; const u = this.sel.h, ok = !this.busy && !this.foeTurn && this.C.phase === 'player' && !this.ul && this.C.get(u) && !this.el.classList.contains('drag'), L = ok ? this.steps(u) : [];
      W.forEach((e, i) => { const q = L[i], on = !!q; if (e.on !== on) { e.on = on; e.classList.toggle('show', on); } if (!on) return; e.u = u; e.to = q.to; e.classList.toggle('free', q.cost < 1); e.classList.toggle('two', q.cost > 1); const y = this.u.get(q.b), at = `${Math.round(y.px)}px calc(${Math.round(Math.min(y.py, y.y) - (y.sh || 0) /* 名字上面還有一排狀態 */)}px - ${this.hud === 'a' ? 2.5 : 1.8}rem)`; if (e.at !== at) e.style.translate = e.at = at; });
    },
    /* 打得到哪一排：指著招式時，打不到的敵人整個暗下來 */
    range(hr, i) { const k = i != null && hr ? hr.skills[i] : null, foe = k && ['foe', 'foes'].includes(k.def.target || 'foe') && !k.def.react, T = foe ? this.C.targets(hr, k) : null; for (const [id, n] of this.b3.units) if (n.side === 'foe') { n.out = T && !T.includes(n.u) ? 1 : 0; const x = this.u.get(id); if (x) x.plate.classList.toggle('out', !!n.out); } }
  });
})(globalThis.G);
