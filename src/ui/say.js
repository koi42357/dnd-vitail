/* 夥伴的即時台詞：探索時從頭像冒出來，戰鬥時從本人頭上冒出來。文字在 content/barks.js */
(function (G) {
  'use strict';
  const U = G.ui, h = U.h, A = G.app, now = () => performance.now(); const used = []; let last = -1e9, cur = null;
  const S = G.say = {
    get on() { return (G.Meta.d.set.bark == null ? 1 : G.Meta.d.set.bark); },
    /* 挑一句最近沒說過的 */
    line(cls, kind, biome) { const B = G.BARKS[cls]; if (!B) return null; const L = biome ? [B.biome && B.biome[biome]].filter(Boolean) : B[kind] || []; if (!L.length) return null; const f = L.filter(t => !used.includes(t)), t = (f.length ? f : L)[Math.floor(Math.random() * (f.length || L.length))]; used.push(t); if (used.length > 60) used.shift(); return t; },
    /* 冒出對話泡泡；at() 回傳 [x, y]（泡泡尖端的位置） */
    bubble(at, text, c, o) {
      if (cur) cur.kill(); o = o || {}; const el = h('div.bark' + (o.cls ? '.' + o.cls : ''), { style: { '--c': c || '#ffe08a' } }, h('span', text), h('i')); document.getElementById('ui').append(el); const w = el.offsetWidth; let off = null; const put = () => { if (o.hide && o.hide()) { if (off) me.kill(); return; } const p = at(); if (!p) return; const x = G.clamp(p[0] - w / 2, 8, Math.max(8, innerWidth - w - 8)); el.style.transform = `translate(${Math.round(x)}px,${Math.round(p[1])}px) translateY(-100%)`; el.style.setProperty('--tx', G.clamp(p[0] - x, 14, w - 14) + 'px'); }; let me; off = A.tick(put);
      const t = Math.min(4200, 1500 + text.length * 95) / (o.rate || 1); me = { kill() { if (cur === me) cur = null; if (off) off(); off = null; el.classList.add('out'); setTimeout(() => el.remove(), 260); } }; cur = me; put(); setTimeout(() => { if (off) me.kill(); }, t); last = now(); return me;
    },
    /* 是否該開口：p 機率、gap 與上一句的最短間隔（毫秒） */
    may(p, gap) { return S.on > 0 && now() - last > (gap == null ? 9000 : gap) && Math.random() < p * (S.on >= 2 ? 1.6 : 1); },
    /* 探索：hi 指定誰說（預設隨機一位還站得住的人） */
    delve(V, kind, o) { o = o || {}; const covered = () => V.dead || U.modals.length > 0 || V.el.classList.contains('inev'); /* 面板打開時不插嘴 */ if (covered() || !S.may(o.p == null ? 1 : o.p, o.gap)) return false; const P = V.run.party, L = P.map((x, i) => i).filter(i => P[i].hp > 0), i = o.hi != null ? o.hi : L[Math.floor(Math.random() * L.length)], c = V.cards && V.cards[i]; if (!c) return false; const t = S.line(P[i].cls, kind, o.biome); if (!t) return false; S.bubble(() => { const r = c.c.getBoundingClientRect(); return r.width ? [r.left + r.width / 2, r.top - 8] : null; }, t, G.get('class', P[i].cls).color, { hide: covered }); return true; },
    /* 戰鬥：uid 指定誰說 */
    battle(bt, uid, kind, o) { o = o || {}; if (bt.dead || !S.may(o.p == null ? 1 : o.p, o.gap == null ? 4200 : o.gap)) return false; const u = bt.C.get(uid); if (!u || u.side !== 'hero' || (u.down && !o.down)) return false; const t = S.line(u.cls, kind); if (!t) return false; S.bubble(() => { const q = bt.b3.screen(uid, 1), x = bt.u.get(uid); return q ? [q[0], Math.max(bt.boss ? 150 : 76, q[1] - (x && x.th ? x.th : 0) - 6)] : null; }, t, u.def.color, { rate: bt.b3.speed >= 1.9 ? 1.4 : 1 }); return true; },
    any(bt, not) { const L = bt.C.heroes.filter(x => !x.down && x.uid !== not); return L.length ? L[Math.floor(Math.random() * L.length)].uid : null; },
    /* 首領的台詞：畫面中央偏下的字幕 */
    boss(bt, u, key, i) { const s = u && u.def.say && u.def.say[key], t = Array.isArray(s) ? s[Math.min(i || 0, s.length - 1)] : s; if (!t) return; const e = h('div.bsay', h('b', u.def.title || u.def.name), h('p', t)); const old = document.querySelector('.bsay'); if (old) old.remove(); document.getElementById('ui').append(e); let off = 0; const end = () => { if (off) return; off = 1; bt.quiet(end); e.classList.add('out'); setTimeout(() => e.remove(), 600); }; bt.hush(end); setTimeout(end, 2600 + t.length * 60); },
    /* 事件檢定結束後要說的話，等回到迷宮才開口 */
    later(kind, hi, p) { S.q = { kind, hi, p }; }, flush(V) { const q = S.q; S.q = null; if (q) S.delve(V, q.kind, { hi: q.hi, p: q.p, gap: 3500 }); }, clear() { if (cur) cur.kill(); S.q = null; const b = document.querySelector('.bsay'); if (b) b.remove(); }
  };
})(globalThis.G);
