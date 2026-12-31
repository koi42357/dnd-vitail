/* 戰鬥的「算式列」：把一次攻擊拆成一眼看得懂的圖塊。
   左邊是骰子加上命中加值對上防禦，右邊是傷害圖塊，由左往右照順序算：
   （技能骰＋屬性＋加成）× 連擊 × 重擊 ＋ 固定加傷 × 弱點、破綻…－ 護盾 ＝ 最後打掉的生命。固定加傷一招只加一次，所以排在連擊後面。
   數字來源是 rules/combat.js 的帳本（C.led），出手前的預估與實際打出去的那一擊共用同一種畫法。 */
(function (G) {
  'use strict';
  const U = G.ui, h = U.h, n2 = v => String(Math.round(v * 100) / 100), sgn = v => (v < 0 ? '－' : '＋') + Math.abs(Math.round(v * 10) / 10), span = (a, b) => a === b ? String(a) : `${a}–${b}`;
  const RES = U.RES = { crit: ['重擊', '#ffd35a'], hit: ['命中', '#ff9a6a'], graze: ['擦傷', '#b0aabb'], half: ['半傷', '#d0c0a0'], miss: ['失手', '#9a90a0'], resist: ['抵抗', '#a8c8e8'] };
  const list = L => L.filter(x => x.v).map(x => `<p>${x.n}　<b>${x.k === '×' ? '×' + n2(x.v) : sgn(x.v)}</b></p>`).join(''), tip = (t, b) => `<div class="tt"><h4>${t}</h4>${b}</div>`;

  /* 傷害圖塊：由左到右的 [{k 運算, t 數字, c 顏色, i 圖示, cls, tip}]。room 是最多幾塊：放不下就把同類的併成一塊；2 是最短的寫法「骰子 × 總倍率 ＋ 其他」。明細都在說明裡 */
  function tiles(K, room) {
    const T = G.DTYPES[K.type] || ['', '#fff'], D = K.D, out = [], real = K.roll != null; if (!D) return out;
    out.push({ cls: 'dice', c: T[1], i: T[2], t: real ? n2(K.roll) : span(D[0] + (D[2] || 0), D[0] * D[1] + (D[2] || 0)), tip: tip(`${T[0]}傷害 ${G.dtext(D)}`, `<p>擲 ${D[0]} 顆 ${D[1]} 面骰${D[2] ? `，再加 ${D[2]}` : ''}${real ? `，擲出 ${n2(K.roll)}` : ''}。</p>`) });
    const low = K.mul.find(m => m.n === '擦傷' || m.n === '半傷'), mul = K.mul.filter(m => m !== low), fin = (low ? [low] : []).concat(K.fin), wall = () => { if (K.bl > 0) out.push({ k: '－', cls: 'blk', c: '#a8ccff', i: 'shield', t: String(K.bl), tip: tip('護盾', '<p>先由護盾承受，打不穿就不會掉血。</p>') }); return out; };
    if (room < 3) {
      const all = L => G.sum(L.map(x => x.v)), by = L => L.reduce((a, x) => a * x.v, 1), hits = K.hits > 1 ? [{ n: '連擊', v: K.hits }] : [], up = (K.mod ? [{ n: G.STATS[K.stat] || '屬性', v: K.mod }] : []).concat(K.base), X = hits.concat(mul, fin), P = up.concat(K.add, K.post), m = by(X), v = Math.round(((all(up.filter(x => !x.once)) * by(hits) + all(up.filter(x => x.once))) * by(mul) + all(K.add)) * by(fin) + all(K.post));
      if (m !== 1) out.push({ k: '×', cls: 'mul' + (m < 1 ? ' dn' : ''), t: n2(m), tip: tip('倍率', list(X.map(x => ({ n: x.n, v: x.v, k: '×' })))) }); if (v) out.push({ k: v < 0 ? '－' : '＋', t: (!real && P.some(x => x.D) ? '約' : '') + Math.abs(v), tip: tip('加傷（倍率算進去以後）', list(P)) }); return wall();
    }
    const add = x => ({ k: x.v < 0 ? '－' : '＋', c: x.c, i: x.i, t: x.D && !real ? '約' + Math.round(Math.abs(x.v)) : n2(Math.abs(x.v)), tip: tip(x.n, `<p>傷害 <b>${sgn(x.v)}</b>${x.D ? `（${G.dtext(x.D)}${real ? '' : ' 的平均'}）` : ''}</p>`) }), by = x => ({ k: '×', cls: 'mul' + (x.v < 1 ? ' dn' : ''), c: x.c, i: x.i, t: n2(x.v), tip: tip(x.n, `<p>傷害變成 <b>${n2(x.v)}</b> 倍</p>`) });
    const sum = (L, n) => { const v = G.sum(L.map(x => x.v)); return { k: v < 0 ? '－' : '＋', t: !real && L.some(x => x.D) ? '約' + Math.round(Math.abs(v)) : n2(Math.abs(v)), tip: tip(n, list(L)) }; }; const late = K.hits > 1 ? K.base.filter(x => x.once) : [], early = K.base.filter(x => !late.includes(x)); let B = early.map(add), O = late.map(add), A = K.add.map(add), M = mul.map(by), F = fin.map(by); const count = () => 1 + (K.mod ? 1 : 0) + B.length + O.length + A.length + M.length + F.length + (K.hits > 1 ? 1 : 0) + (K.bl > 0 ? 1 : 0) + (K.post.length ? 1 : 0);
    if (count() > room && A.length > 1) A = [sum(K.add, `加傷 ${A.length} 項`)]; if (count() > room && B.length > 1) B = [sum(early, `加成 ${B.length} 項`)]; if (count() > room && O.length > 1) O = [sum(late, `加成 ${O.length} 項`)];
    if (count() > room) { const w = x => ['弱點', '抗性', '擦傷', '半傷'].includes(x.n), o = fin.filter(x => !w(x)); if (o.length > 1) F = fin.filter(w).map(by).concat(Object.assign(by({ n: `倍率 ${o.length} 項`, v: o.reduce((a, x) => a * x.v, 1) }), { tip: tip(`倍率 ${o.length} 項`, list(o.map(q => ({ n: q.n, v: q.v, k: '×' })))) })); }
    if (count() > room && B.length === 1 && K.mod) { B = [sum([{ n: G.STATS[K.stat] || '屬性', v: K.mod }].concat(early), '屬性與加成')]; } else if (K.mod) out.push({ k: '＋', t: String(K.mod), tip: tip(G.STATS[K.stat] || '屬性', '<p>這招會加上的屬性加值。</p>') });
    out.push(...B); if (K.hits > 1) out.push({ k: '×', cls: 'mul', t: String(K.hits), tip: tip('連擊', `<p>打 ${K.hits} 下。</p>`) }); out.push(...O, ...M, ...A, ...F); const pv = G.sum(K.post.map(x => x.v)); if (pv) out.push(add({ n: K.post.map(x => x.n).join('、'), v: pv, i: K.post[0].i, c: K.post[0].c })); return wall();
  }
  const tile = (t, i) => [t.k ? h('i.lop', t.k) : null, h('div.tl' + (t.cls ? '.' + t.cls.split(' ').join('.') : ''), { style: { '--c': t.c || '#cdbf9f', '--i': i }, tip: t.tip }, h('b', t.i ? U.icon(t.i, t.c || '#ffe9c0') : null, t.t))];

  /* 先加後乘的部分包進括號：(7＋3)×2＋3，照一般算式的順序讀就是對的 */
  function group(L) { let cur = [], n = 0; L.forEach((t, i) => { if (t.k === '×') { if (n > 1) cur = [h('div.pg', cur)]; n = 1; } else n++; cur.push(...tile(t, i)); }); return cur; }

  /* 整列。K：帳本；o：{ live 剛打出去的, hp 目標剩餘生命, max, block, room 最多幾塊, plain 沒有傷害時寫什麼, pick 還沒選骰子時寫什麼,
     brief 平常收成一句「命中 6–20」，滑過去或點一下才攤開整條算式。點過就一直開著，再點傷害收起來 } */
  U.ledOpen = 0;
  const brief = (K, o, R, T, res, dmg) => h('div.lds', K.res ? h('b.lw', K.dodge ? '閃開' : K.auto ? '必定命中' : R ? R[0] : '') : h('b.lw', K.auto ? '必定命中' : K.need > 20 ? '打不中' : K.need > 1 || K.under ? `${K.need} 以${K.under ? '下' : '上'}命中` : '任何骰子都命中'), !dmg ? h('span.lp', o.plain || '') : res ? h('b.ldn', T[2] ? U.icon(T[2], T[1]) : null, [...res.childNodes].map(x => x.cloneNode(true))) : null, h('i.lc', U.icon('plus', '#c8b890')));
  U.ledger = function (K, o) {
    const live = !!o.live, T = G.DTYPES[K.type] || ['', '#ffe9c0'], R = RES[K.res] || null, vs = G.DEFS[K.vs] || '護甲', dmg = !!K.D; let lo = null, hi = null, kill = 0;
    if (live) { if (K.n != null) { lo = hi = K.n; kill = K.kill ? 2 : 0; } else if (K.res === 'miss' || !dmg) lo = hi = 0; } else if (K.est != null) { const all = G.sum(K.est); K.bl = Math.min(o.block || 0, all); lo = hi = Math.max(0, all - K.bl); kill = lo >= o.hp ? 2 : 0; } else if (dmg && K.min != null && (K.res || K.veil)) { K.bl = Math.min(o.block || 0, K.max); lo = Math.max(0, K.min - (o.block || 0)); hi = Math.max(0, K.max - (o.block || 0)); kill = lo >= o.hp ? 2 : hi >= o.hp ? 1 : 0; }
    const L = !dmg || K.res === 'miss' || (K.pre && !K.res) ? [] : K.est != null ? K.est.map((n, i) => ({ k: i ? '＋' : '', cls: 'dice', c: T[1], i: T[2], t: String(n) })).concat(K.bl > 0 ? { k: '－', cls: 'blk', c: '#a8ccff', i: 'shield', t: String(K.bl) } : []) : tiles(K, o.room || 7), pow = lo == null ? 0 : G.clamp((lo + hi) / 2 / Math.max(1, live ? (o.max || 60) * .5 : o.hp), 0, 1), src = K.hit.length ? tip(`命中加值 ${sgn(K.bon)}`, list(K.hit)) : null;
    const eq = K.auto ? h('div.eq', h('b.au', '不必檢定，必定命中')) : h('div.eq', K.res ? [K.face != null && K.face !== K.val ? [h('span.ed.raw', { tip: tip('點數被改變', `<p>骰子擲出 ${K.face}，實際以 <b>${K.val}</b> 計算。</p>`) }, String(K.face)), h('i.to', '→')] : null, h('span.ed', String(K.val)), h('i', { tip: src }, sgn(K.bon)), h('i', '＝'), h('b.tot', String(K.total)), h('i.cmp', K.total >= K.def ? '≥' : '＜')] : h('b.au', K.need > 20 ? '哪一面都打不中' : K.need > 1 || K.under ? `骰子要 ${K.need} 以${K.under ? '下' : '上'}` : '任何骰子都行'), h('span.ldf', { tip: tip(`${vs} ${K.def}`, `<p>骰子加上命中加值，達到這個數字就算命中。</p>`) }, U.icon(K.vs === 'ac' ? 'shield' : 'orb', '#a8c0e0'), `${vs} ${K.def}`), R ? h('em.lrs', K.dodge ? '閃開' : R[0]) : null);
    const sum = !dmg ? null : h('div.sum' + (kill ? '.k' + kill : '') + (hi === 0 ? '.zero' : ''), { style: { '--pw': pow } }, lo == null ? h('b', '？') : h('b', kill === 2 && !live ? U.icon('skull_small', '#fff') : null, span(lo, hi)));
    const el = h('div.led' + (o.brief ? '.br' : '') + (o.brief && U.ledOpen ? '.open' : '') + (live ? '.live' : '') + (K.foe ? '.foe' : '') + (K.res ? '.r-' + K.res : ''), { style: { '--tc': T[1], '--rc': R ? R[1] : '#c8b890' } }, o.brief ? brief(K, o, R, T, dmg && lo != null && K.res !== 'miss' ? sum : null, dmg) : null,
      h('div.ldb', eq, h('div.ldr', h('div.ldm', L.length ? group(L) : h('div.tl.none', !dmg ? (o.plain || '不造成傷害') : K.res === 'miss' ? (K.dodge ? '被閃開，沒有傷害' : '沒打中，沒有傷害') : o.pick || '先選一顆骰子')), sum ? [h('i.lop.eqs', '＝'), sum] : null)));
    if (o.brief) el.addEventListener('click', e => { const on = el.classList.contains('open'); if (on && e.target.closest('.tl,.eq')) return; U.ledOpen = on ? 0 : 1; el.classList.toggle('open', !on); el.classList.toggle('shut', on); U.sfx('hover', { vol: .5 }); }); return el;
  };
  /* 放不下時：先把同類圖塊併起來，再拿掉「命中」的標籤（目標頭上和骰子下面都有寫）；橫拿的手機改排成兩行；還不夠就用最短的寫法，最後才縮小字級。
     make(room) 產生算式列，box 是要放進去的容器 */
  U.fitLedger = function (box, make, room) { const el = fitTo(box, make, room); if (el) el.classList.remove('meas'); return el; };
  const fitTo = (box, make, room) => {
    const flat = U.flat(); let el; for (let two = 0; two < 2; two++) for (let r = room; r > (flat && !two ? 2 : 1); r--) {
      U.put(U.clear(box), el = make(r)); if (el) el.classList.add('meas'); /* 收起來的時候也要先照攤開的樣子量好 */ const m = el && el.querySelector('.ldm'); if (!m || !m.firstElementChild || m.querySelector('.none')) return el; if (two) el.classList.add('two');
      const fit = () => { const a = m.firstElementChild.getBoundingClientRect(), b = m.lastElementChild.getBoundingClientRect(); return m.getBoundingClientRect().width / Math.max(1, b.right - a.left); }, t = el.querySelector('.lrs'); let k = fit();
      if (r <= 3 && k < .9 && !two && t) { t.hidden = true; const z = fit(); if (z > k + .02) k = z; else t.hidden = false; }
      if (k < .9 && r > 2) continue; for (let i = 0; i < 3 && k < 1; i++, k = fit()) { const f = parseFloat(getComputedStyle(m).fontSize); m.style.fontSize = Math.max(Math.min(7.5, f), f * (k - .01)).toFixed(2) + 'px'; } /* 框線不會跟著縮，所以多量幾次 */ return el;
    } return el;
  };
  /* 沒有傷害的招式、道具：直接把效果講清楚。name 會寫在最前面 */
  U.plainLed = (text, name, c) => h('div.led.sup', h('div.lt', h('span', name ? h('b', { style: { color: c } }, name) : null, h('span', { html: (name ? '　' : '') + U.rich(text) }))));
})(globalThis.G);
