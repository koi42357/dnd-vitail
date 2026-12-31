/* 戰鬥的操作：選角、選技能、選骰、出手、解開被困的骰子，以及鍵盤、滾輪與右鍵。
   鍵盤配置：Q／E 換左邊、右邊的人，數字鍵選技能（子職業的招式是第 7 個），Z X C V… 道具，A／D 選骰，滑鼠放在敵人身上點一下（或再按一次同一個數字）出手。
   規則：第一次按是「選取並預覽」，第二次才會真的花掉行動點，按再快也不會誤花。 */
(function (G) {
  'use strict';
  const U = G.ui, h = U.h, ONE = ['foe', 'ally', 'other'], AIM = ['foe', 'ally', 'down', 'die'], KEYS = G.BattleUI.ITEM_KEYS = 'zxcvbnm', now = () => performance.now();

  Object.assign(G.BattleUI.prototype, {
    /* ---------- 滑鼠指著誰 ---------- */
    over(uid) {
      this.hv = uid || null; const x = uid && this.u.get(uid); if (x && !x.off) this[x.hero ? 'tga' : 'tgt'] = uid; if (this.busy) return; for (const y of this.u.values()) y.body.classList.toggle('hov', y === x); const s = this.sel; if (this.ul) return;
      if (x && this.can.includes(uid)) { U.sfx('hover', { vol: .3 }); this.repick(); return this.aim(); } if (s.s == null && s.item == null && !s.rr) this.ctl();
    },
    /* 自動配的骰子會跟著瞄準的敵人換：永遠是「剛好打得中牠的最低點」 */
    repick() { const s = this.sel, hr = this.C.get(s.h), sk = s.s != null && hr ? hr.skills[s.s] : null; if (sk && s.auto && sk.def.die !== 0) s.d = this.pickDie(hr, sk); },
    pickDie(hr, sk) {
      const C = this.C, d = sk.def, i = hr.skills.indexOf(sk), L = this.tray.map(q => this.die(q)).filter(x => x && C.dieOk(hr, sk, x)).sort((a, b) => G.seen(a) + a.plus - G.seen(b) - b.plus); if (!L.length) return null; if (!d.vs) return L[0].id; const T = C.targets(hr, sk), F = this.focus(T), one = (d.target || 'foe') === 'foe' && F ? [F] : T;
      if (T.length && one.every(t => C.preview(hr, i, L[0], t, null, 1).dodge)) return L[0].id; const see = L.filter(x => !x.st.veil), q = see.find(x => one.some(t => C.preview(hr, i, x, t, null, 1).hit)) || (one.length < T.length ? null : see.find(x => T.some(t => C.preview(hr, i, x, t, null, 1).hit))); return (q || (d.d || (d.lv && d.lv[0].d) ? see[0] : null) || L[L.length - 1]).id;
    },
    /* ---------- 換人 ---------- */
    /* 往左（-1）或往右（1）輪一位，倒下的跳過 */
    goHero(k) { const L = this.row().filter(x => !x.down), n = L.length, i = L.findIndex(x => x.uid === this.sel.h); if (!this.busy && n > 1) this.setHero(L[(i + k + n) % n].uid); },
    setHero(uid) { const s = this.sel; Object.assign(s, { h: uid, s: null, rr: 0, item: null }); if (s.auto) { s.d = null; s.auto = 0; } this.ul = null; U.sfx('page', { vol: .6 }); this.refresh(); },
    /* 點頭像：正在選隊友當目標時視為選目標，否則換人 */
    tapHero(uid) { if (this.busy) return; const s = this.sel, hr = this.C.get(uid), sk = s.s != null ? this.C.get(s.h).skills[s.s] : null; if (this.ul) return this.pay(uid); if (s.item != null || (sk && ['ally', 'other'].includes(sk.def.target) && this.can.includes(uid))) return this.tapUnit(uid); if (hr.down) return this.no(hr.name + '倒下了'); if (s.h !== uid) this.setHero(uid); },
    /* ---------- 選技能 ---------- */
    tapSkill(i, kb) {
      if (this.busy) return; const C = this.C, s = this.sel, hr = C.get(s.h), sk = hr && hr.skills[i]; if (!sk) return; const el = this.eSk.children[i], d = sk.def, t = d.target || 'foe', free = t !== 'die' && !ONE.includes(t), noDie = d.die === 0 && t !== 'die';
      if (s.s === i && !this.ul) { if (now() - this.selT < 170) return; /* 手滑連點 */ if (kb || (free && (noDie || s.d))) return this.fire(); s.s = null; if (s.auto) s.d = null; U.sfx('back'); return this.refresh(); }
      const why = C.why(hr, sk); if (why) { this.mine(hr, i); return this.no(why, el); } if (d.react) { /* 應對：點一下就換，再點一次放下 */ this.reset(); if (!C.act(hr, i, null, null)) return this.no('現在不能換應對', el); return this.flow(); } this.ul = null; s.rr = 0; s.item = null; this.cd = null; const keep = s.d && !s.auto && this.die(s.d) && C.dieOk(hr, sk, this.die(s.d)); s.s = i; this.selT = now(); this.live = null; U.sfx('die_pick', { vol: .7 });
      if (t === 'die' || noDie) { s.d = null; s.auto = 0; } else if (!keep) { s.auto = 1; s.d = this.pickDie(hr, sk); } this.refresh();
    },
    /* ---------- 選道具 ---------- */
    /* 不必指定目標的道具：第一下拿起來看，第二下才用掉 */
    loose() { const id = this.sel.item != null && this.run.items[this.sel.item], d = id && G.get('item', id); return d && !AIM.includes(d.target) ? d : null; },
    tapItem(i, kb) {
      if (this.busy) return; const id = this.run.items[i], s = this.sel; if (!id) return U.sfx('error'); if (s.item === i) { if (now() - this.selT < 170) return; if (this.loose()) return this.use(i, null); if (kb) return this.fire(); this.reset(); U.sfx('back'); return this.refresh(); }
      const why = this.C.itemWhy(id); if (why) return this.no(why, this.eIt.children[i]); this.reset(); s.item = i; this.selT = now(); U.sfx('die_pick', { vol: .7 }); this.refresh();
    },
    /* ---------- 選骰 ---------- */
    /* 現在是不是在「挑一顆骰子當目標」（重擲、改點數的技能、對骰子用的道具） */
    pick() { const s = this.sel, hr = this.C.get(s.h); return !!(s.rr || (s.item != null && G.get('item', this.run.items[s.item]).target === 'die') || (s.s != null && hr && hr.skills[s.s].def.target === 'die')); },
    stepDie(k) {
      if (this.busy) return; const C = this.C, s = this.sel, hr = C.get(s.h), sk = s.s != null ? hr.skills[s.s] : null, any = this.pick(); if (this.ul) { const L = this.tray.filter(i => C.locked(this.die(i))); if (L.length > 1) this.unlock(L[(L.indexOf(this.ul.id) + k + L.length) % L.length], this.ul.uid); return; } if (sk && !any && sk.def.die === 0) return this.no(`${sk.def.name}不需要骰子`);
      const L = this.tray.filter(i => { const d = this.die(i); return d && C.usable(d) && (s.rr ? !d.st.frozen && this.run.insp >= C.rerollCost(d, true) : sk ? C.dieOk(hr, sk, d) : true); }), i = L.indexOf(any ? this.cd : s.d); if (!L.length) return this.no('沒有能選的骰子'); const id = L[i < 0 ? (k > 0 ? 0 : L.length - 1) : (i + k + L.length) % L.length]; if (any) this.cd = id; else { s.d = id; s.auto = 0; } U.sfx('die_pick', { vol: .8 }); this.aim();
    },
    tapDie(id) {
      if (this.busy) return; const C = this.C, s = this.sel, d = this.die(id); if (!d) return; if (C.locked(d)) return this.unlock(id); this.ul = null; if (s.item != null && G.get('item', this.run.items[s.item]).target === 'die') return this.use(s.item, id); if (s.rr) { const ok = C.reroll(d); s.rr = 0; this.cd = null; if (!ok) { this.refresh(); return this.no(d.st.frozen ? '凍結的骰子無法重擲' : '沒有靈感了'); } return this.flow(); }
      const hr = C.get(s.h), sk = s.s != null ? hr.skills[s.s] : null; if (sk && sk.def.target === 'die') { if (!C.dieOk(hr, sk, d)) return this.no('不能對這顆骰子使用'); s.d = id; return this.act(null); } if (sk && sk.def.die === 0) return this.no(`${sk.def.name}不需要骰子`); if (sk && !C.dieOk(hr, sk, d)) return this.no(U.needText(sk.def.need) ? `${sk.def.name}需要${U.needText(sk.def.need)}` : '這顆骰子不能用在這裡'); s.d = s.d === id && !s.auto ? null : id; s.auto = 0; U.sfx('die_pick'); this.refresh();
    },
    reMode() { if (this.busy) return; const s = this.sel, run = this.run; if (s.d && !s.auto) { const d = this.die(s.d); if (!this.C.reroll(d)) return this.no(d.st.frozen ? '凍結的骰子無法重擲' : '沒有靈感了', this.bRe); s.d = null; return this.flow(); } if (this.bRe.classList.contains('no')) return this.no(run.insp ? '沒有能重擲的骰子' : '沒有靈感了', this.bRe); const on = !s.rr; this.reset(); s.rr = on ? 1 : 0; U.sfx('click'); this.refresh(); },
    /* ---------- 解開被黏住或石化的骰子 ----------
       點骰子只會打開「由誰付」的小窗，選了人才會扣，絕不會因為點太快就花掉行動點 */
    unlock(id, uid) {
      const C = this.C, s = this.sel; if (this.ul && this.ul.id === id) { if (now() - this.ul.t > 320) { this.ul = null; U.sfx('back'); this.refresh(); } return; } const L = C.up().filter(x => x.acts > 0); if (!L.length) return this.no('沒有人還有行動點，解不開'); const p = L.find(x => x.uid === uid) || L.find(x => x.uid === s.h) || L.slice().sort((a, b) => b.acts - a.acts)[0]; this.reset(); this.ul = { id, uid: p.uid, t: now() }; U.sfx('click'); this.refresh();
    },
    pay(uid) { const C = this.C, u = this.ul; if (!u || this.busy) return; const hr = C.get(uid); if (hr.down || !hr.acts) return this.no(hr.name + (hr.down ? '倒下了' : '沒有行動點了')); this.ul = null; if (!C.freeDie(u.id, uid)) { this.refresh(); return this.no('現在解不開'); } return this.flow(); },
    payStep(k) { const L = this.row().filter(x => !x.down && x.acts > 0), i = L.findIndex(x => x.uid === this.ul.uid); if (L.length < 2) return; this.ul.uid = L[(i + k + L.length) % L.length].uid; U.sfx('page', { vol: .6 }); this.refresh(); },
    /* 鎖頭與選人小窗：畫在骰子畫布上面 */
    locks(L) {
      const C = this.C, o = this.eOv; if (!L.length && !o.firstChild) return; U.clear(o); for (const [d, r] of L) { const st = d.st.stone ? 'stone' : 'web'; o.append(h('div.lck.' + st, { style: { left: r.left + r.width / 2 + 'px', top: r.top + r.height / 2 + 'px', '--s': r.width + 'px' } }, U.icon('lock', st === 'web' ? '#e8eef4' : '#d8c8a4'), h('span', h('i.pip.on'), '1'))); }
      const u = this.ul; if (!u) return; const q = L.find(x => x[0].id === u.id); if (!q) { this.ul = null; return; } const r = q[1], S = G.DIE_ST[q[0].st.stone ? 'stone' : 'web'], w = h('div.unlk', { role: 'group', 'aria-label': S[3] }, h('b', S[3]), h('small', '要花 1 個行動點，由誰付？'), h('div.up', this.row().map(hr => { const ok = !hr.down && hr.acts > 0, on = u.uid === hr.uid; return h('button' + (on ? '.on' : '') + (ok ? '' : '.off'), { style: { '--hc': hr.def.color }, onclick: () => ok ? this.pay(hr.uid) : U.sfx('error') }, U.mini(hr.cls), h('span', hr.name), h('div.upr', U.pips(hr.acts, Math.max(hr.acts, hr.def.acts || 2), on ? 1 : 0)), on ? h('kbd', 'F') : null); })));
      o.append(w); const b = w.getBoundingClientRect(), x = G.clamp(r.left + r.width / 2 - b.width / 2, 8, innerWidth - b.width - 8); w.style.left = x + 'px'; w.style.top = Math.max(8, r.top - b.height - r.height * .22) + 'px'; w.style.setProperty('--ax', r.left + r.width / 2 - x + 'px');
    },
    /* ---------- 出手 ---------- */
    tapUnit(uid) {
      if (this.busy) return; const C = this.C, s = this.sel, u = C.get(uid); if (this.ul) { if (u.side === 'hero') return this.pay(uid); this.ul = null; return this.refresh(); } const lo = this.loose(); if (lo) return (lo.target === 'foes') === (u.side === 'foe') ? this.use(s.item, null) : this.no(`再點一次${lo.name}就會使用`); if (s.item != null) { const id = this.run.items[s.item]; if (C.itemTargets(id).some(t => t.uid === uid)) return this.use(s.item, uid); return this.no('不能用在這個目標'); } const hr = C.get(s.h), sk = s.s != null && hr ? hr.skills[s.s] : null;
      if (sk) { const t = sk.def.target || 'foe'; if (this.can.includes(uid) && t !== 'die') { if (sk.def.die !== 0 && !s.d) return this.no('先選一顆骰子'); return this.act(ONE.includes(t) ? uid : null); } if (u.side === 'foe') return this.no(t === 'foe' ? (C.live().some(f => f.st.taunt) ? '有敵人在嘲諷，只能先打牠' : '近戰攻擊打不到後排，先清掉前排或換遠程技能') : `這招不是對敵人使用的，再按一次 ${s.s + 1} 施放`); }
      if (u.side === 'hero') return this.tapHero(uid); const x = this.u.get(uid); U.showTip(x.body, this.unitTip(uid)); clearTimeout(this.tt); this.tt = setTimeout(U.hideTip, 3200);
    },
    /* 用鍵盤確認：對目前瞄準的目標施放 */
    fire() {
      if (this.busy) return; const C = this.C, s = this.sel; if (this.ul) return this.pay(this.ul.uid); if (this.pick()) { if (this.cd) return this.tapDie(this.cd); return this.no('先用 A D 選一顆骰子'); } if (this.loose()) return this.use(s.item, null); if (s.item != null) return this.foc ? this.use(s.item, this.foc.uid) : null; if (s.s == null) return; const d = C.get(s.h).skills[s.s].def, t = d.target || 'foe'; if (d.die !== 0 && !s.d) return this.no('先用 A D 選一顆骰子'); if (ONE.includes(t)) return this.foc ? this.act(this.foc.uid) : this.no('沒有可以選的目標'); return this.act(null);
    },
    cancel() { if (this.busy) return false; const s = this.sel; if (this.ul) { this.ul = null; U.sfx('back'); this.refresh(); return true; } if (s.s == null && !s.d && !s.rr && s.item == null) return false; this.reset(); U.sfx('back'); this.refresh(); return true; },
    /* 左右切換瞄準的目標 */
    step(k) { const T = this.can.map(i => this.u.get(i)).filter(Boolean).sort((a, b) => a.px - b.px); if (!T.length) return false; const i = T.findIndex(x => this.foc && x.uid === this.foc.uid), n = T[(i + k + T.length) % T.length]; this[n.hero ? 'tga' : 'tgt'] = n.uid; U.sfx('hover', { vol: .5 }); this.repick(); this.aim(); return true; },
    /* 滾輪也能換骰子：滑鼠一直停在敵人身上時很順手 */
    wheel(e) { if (this.busy || U.modals.length || this.sel.s == null && !this.pick() || now() - (this.whT || 0) < 90 || !e.deltaY || e.target.closest('.scroll')) return; this.whT = now(); this.stepDie(e.deltaY > 0 ? 1 : -1); },

    /* ---------- 鍵盤 ---------- */
    key(e) {
      if (U.modals.length || e.ctrlKey || e.metaKey || e.altKey) return; const c = e.code || '', k = (e.key || '').toLowerCase(), D = /^(?:Digit|Numpad)(\d)$/.exec(c), n = D ? +D[1] : /^\d$/.test(k) ? +k : 0, l = /^Key[A-Z]$/.test(c) ? c[3].toLowerCase() : k; /* 看實體按鍵位置，開著注音輸入法也能用 */
      if (this.busy) { if (k === ' ' || k === 'enter') { this.ff(); return true; } /* 演出還沒結束就先按好下一步：只記住「選取」，不會自動出手 */ if (!e.repeat && !this.foeTurn && ((l === 'q' || l === 'e') && !e.shiftKey || n)) { this.buf.push({ k: n || l, t: now() }); if (this.buf.length > 3) this.buf.shift(); return true; } return; }
      if (n) { if (!e.repeat) this.tapSkill(n - 1, 1); return true; } const it = l.length === 1 ? KEYS.indexOf(l) : -1; if (it >= 0 && it < this.run.itemMax) { if (!e.repeat) this.tapItem(it, 1); return true; }
      switch (l) {
        case 'q': case 'e': { const v = l === 'q' ? -1 : 1; if (e.shiftKey) { if (!e.repeat) this.moveKey(v); return true; } this.ul ? this.payStep(v) : this.goHero(v); return true; }
        case 'a': this.stepDie(-1); return true; case 'd': this.stepDie(1); return true;
        case 'f': if (e.repeat) return true; if (this.ul) { if (now() - this.ul.t > 170) this.pay(this.ul.uid); } else { const L = this.tray.filter(i => this.C.locked(this.die(i))); if (L.length) this.unlock(L[0]); else this.no('沒有被困住的骰子'); } return true;
        case 'r': if (!e.repeat) this.reMode(); return true;
        case 'tab': this.ul ? this.payStep(e.shiftKey ? -1 : 1) : this.goHero(e.shiftKey ? -1 : 1); return true; case ' ': if (!e.repeat) this.askEnd(); return true; case 'enter': if (!e.repeat) this.fire(); return true;
        case 'escape': if (!this.cancel()) G.settings({ run: this.run }); return true; case 'arrowleft': return this.step(-1) || undefined; case 'arrowright': return this.step(1) || undefined;
      }
    },
    /* 演出時先按好的選取，結束後補做 */
    replay() { const L = this.buf.splice(0).filter(b => now() - b.t < 1600); for (const b of L) { if (this.busy) return; if (b.k === 'q' || b.k === 'e') this.goHero(b.k === 'q' ? -1 : 1); else if (this.sel.s !== b.k - 1) this.tapSkill(b.k - 1); } }
  });
})(globalThis.G);
