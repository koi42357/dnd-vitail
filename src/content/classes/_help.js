/* 職業內容的簡寫工具。新增職業：複製任何一個職業檔，改 id 即可（完整說明見 docs/MODDING.md） */
(function (G) {
  'use strict';
  const H = G.H = {};
  H.skill = (cls, id, d) => { d.cls = cls; d.target = d.target || 'foe'; if (!d.lv) d.lv = [{}, {}, {}]; return G.def('skill', id, d); };
  H.talent = (cls, id, d) => { d.cls = cls; return G.def('talent', id, d); };
  H.sub = (cls, id, d) => { d.cls = cls; return G.def('subclass', id, d); };
  /* 只在「自己」是當事人時觸發 */
  H.mine = fn => function (C, e, o, s) { if (e.u === o) return fn.call(this, C, e, o, s); };
  /* 預覽時取平均、實戰時真的擲 */
  G.Combat.prototype.rl = function (e, D) { this.rlD = D; return e.pre ? this.avg(D) : this.roll(D); };
  /* 純檢定（不造成傷害）：回傳是否成功 */
  G.Combat.prototype.contest = function (a, t, vs) { const K = this.silent ? null : this.led(a.src, t, vs), A = { u: a.src, t, a, plus: 0, crit: 99 }, e = K ? this.trace('attack', A, { plus: K.hit }) : this.fire('attack', A); const tot = a.val + e.plus + this.atkBonus(a.src, a.skill.stat, K && K.hit), def = this.defense(t, vs), hit = e.force === 'hit' || a.face === 20 || (a.face > 1 && tot >= def); if (K) Object.assign(K, { face: a.face, val: a.val, bon: tot - a.val, total: tot, def, res: hit ? 'hit' : 'resist', crit: 99, need: e.force === 'hit' ? 1 : null }); this.ev('atk', { src: a.src.uid, tg: t.uid, res: hit ? 'hit' : 'resist', total: tot, def, vs, K }); return hit; };
  /* 額外的直接攻擊（反擊、追擊），不需要骰子 */
  G.Combat.prototype.counter = function (u, t, D, type, label) { if (!t || t.dead || t.down || u.down || u.dead) return 0; this.ev('counter', { src: u.uid, tg: t.uid, name: label || '反擊' }); return this.damage(u, t, this.roll(D) + Math.max(0, this.mod(u, u.def.main)), type || 'slash', { a: { src: u, counter: true } }); };
  /* 傷害文字：1d10+3 */
  G.dtext = (D, m) => { if (!D) return ''; const b = (D[2] || 0) + (m || 0); return `${D[0]}d${D[1]}${b > 0 ? '+' + b : b < 0 ? b : ''}`; };
})(globalThis.G);
