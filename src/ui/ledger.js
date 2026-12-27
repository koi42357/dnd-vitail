/* 戰鬥的「算式列」：把一次攻擊拆成一眼看得懂的圖塊。
   左邊是 1～20 的命中軌（這顆骰子落在哪一段），右邊是傷害圖塊，由左往右照順序算：
   （技能骰＋屬性＋加成）× 重擊 ＋ 固定加傷 × 弱點、破綻…－ 護盾 ＝ 最後打掉的生命。
   數字來源是 rules/combat.js 的帳本（C.led），出手前的預估與實際打出去的那一擊共用同一種畫法。 */
(function (G) {
  'use strict';
  const U = G.ui, h = U.h, n2 = v => String(Math.round(v * 100) / 100), sgn = v => (v < 0 ? '－' : '＋') + Math.abs(Math.round(v * 10) / 10), span = (a, b) => a === b ? String(a) : `${a}–${b}`;
  const RES = U.RES = { crit: ['重擊', '#ffd35a'], hit: ['命中', '#ff9a6a'], graze: ['擦傷', '#b0aabb'], half: ['半傷', '#d0c0a0'], miss: ['失手', '#9a90a0'], resist: ['抵抗', '#a8c8e8'] };
  const list = L => L.filter(x => x.v).map(x => `<p>${x.n}　<b>${x.k === '×' ? '×' + n2(x.v) : sgn(x.v)}</b></p>`).join(''), tip = (t, b) => `<div class="tt"><h4>${t}</h4>${b}</div>`;

  /* 命中軌：1～20 分成擦傷、命中、重擊三段，手上的骰子標在各自的落點。dice：[{v 落點, r 結果, on 選中, n 顯示的數字}] */
  U.track = function (K, dice) {
    const need = G.clamp(K.need == null ? K.def - K.bon : K.need, 1, 21), crit = Math.max(1, K.crit == null ? 20 : K.crit), low = K.half ? 'half' : K.D || K.foe ? 'graze' : 'miss', Z = [], /* 文字放在沒有骰子標記的那一頭 */ busy = (a, b) => G.sum(dice.map(d => d.v >= a - .6 && d.v <= b + .6 ? (d.on ? 9 : 1) : 0)), put = (k, a, b, t) => { if (b < a) return; const m = (a + b) / 2, P = b - a < 6 ? [] : [['', busy(a, a + 4)], ['.zct', busy(m - 2, m + 2)], ['.zrt', busy(b - 4, b)]].sort((x, y) => x[1] - y[1]); Z.push(h('i.z-' + k + (P.length ? P[0][0] : ''), { style: { flexGrow: b - a + 1 } }, k !== 'hit' && P.length && P[0][1] ? '' : t)); }, n = Math.min(need, crit);
    if (K.auto) put('hit', 1, 20, '必定命中'); else { put(low, 1, n - 1, n > 4 ? RES[K.foe && !K.half ? 'miss' : low][0] : ''); put('hit', n, Math.min(20, crit - 1), Math.min(20, crit - 1) - n >= 4 ? `${n}＋ 命中` : Math.min(20, crit - 1) - n >= 1 ? n + '＋' : ''); put('crit', crit, 20, 20 - crit >= 3 ? '重擊' : '★'); }
    const seen = {}; return h('div.trk', h('div.lzn', Z), K.auto ? null : dice.slice().sort((a, b) => (a.on ? 1 : 0) - (b.on ? 1 : 0)).map(d => { const v = G.clamp(d.v, 1, 20), q = seen[v] = (seen[v] || 0) + 1; return h('b.lmk.r-' + (d.r || 'graze') + (d.on ? '.on' : ''), { style: { left: (v - .5) * 5 + '%', marginTop: d.on || q < 2 ? '' : (1 - q) * .2 + 'rem' } }, d.on ? String(d.n == null ? v : d.n) : null); }));
  };

  /* 傷害圖塊：由左到右的 [{k 運算, t 數字, n 名稱, c 顏色, i 圖示, cls, tip}]；放不下時把同類的併成一塊 */
  function tiles(K, room) {
    const T = G.DTYPES[K.type] || ['', '#fff'], D = K.D, out = [], real = K.roll != null; if (!D) return out;
    out.push({ cls: 'dice', c: T[1], i: T[2], t: real ? n2(K.roll) : span(D[0] + (D[2] || 0), D[0] * D[1] + (D[2] || 0)), n: (K.foe ? '招式 ' : '技能 ') + G.dtext(D), tip: tip(`${T[0]}傷害 ${G.dtext(D)}`, `<p>擲 ${D[0]} 顆 ${D[1]} 面骰${D[2] ? `，再加 ${D[2]}` : ''}${real ? `，擲出 ${n2(K.roll)}` : ''}。</p>`) });
    const low = K.mul.find(m => m.n === '擦傷' || m.n === '半傷'), mul = K.mul.filter(m => m !== low), fin = (low ? [low] : []).concat(K.fin);
    const add = x => ({ k: x.v < 0 ? '－' : '＋', c: x.c, i: x.i, t: x.D && !real ? '約' + Math.round(Math.abs(x.v)) : n2(Math.abs(x.v)), n: x.n, tip: tip(x.n, `<p>傷害 <b>${sgn(x.v)}</b>${x.D ? `（${G.dtext(x.D)}${real ? '' : ' 的平均'}）` : ''}</p>`) }), by = x => ({ k: '×', cls: 'mul' + (x.v < 1 ? ' dn' : ''), c: x.c, i: x.i, t: n2(x.v), n: x.n, tip: tip(x.n, `<p>傷害變成 <b>${n2(x.v)}</b> 倍</p>`) });
    const sum = (L, n) => { const v = G.sum(L.map(x => x.v)); return { k: v < 0 ? '－' : '＋', t: !real && L.some(x => x.D) ? '約' + Math.round(Math.abs(v)) : n2(Math.abs(v)), n, tip: tip(n, list(L)) }; }; let B = K.base.map(add), A = K.add.map(add), M = mul.map(by), F = fin.map(by); const count = () => 1 + (K.mod ? 1 : 0) + B.length + A.length + M.length + F.length + (K.hits > 1 ? 1 : 0) + (K.bl > 0 ? 1 : 0) + (K.post.length ? 1 : 0);
    if (count() > room && A.length > 1) A = [sum(K.add, `加傷 ${A.length} 項`)]; if (count() > room && B.length > 1) B = [sum(K.base, `加成 ${B.length} 項`)];
    if (count() > room) { const w = x => ['弱點', '抗性', '擦傷', '半傷'].includes(x.n), o = fin.filter(x => !w(x)); if (o.length > 1) F = fin.filter(w).map(by).concat(Object.assign(by({ n: `倍率 ${o.length} 項`, v: o.reduce((a, x) => a * x.v, 1) }), { tip: tip(`倍率 ${o.length} 項`, list(o.map(q => ({ n: q.n, v: q.v, k: '×' })))) })); }
    if (count() > room && B.length === 1 && K.mod) { B = [sum([{ n: G.STATS[K.stat] || '屬性', v: K.mod }].concat(K.base), '屬性與加成')]; } else if (K.mod) out.push({ k: '＋', t: String(K.mod), n: G.STATS[K.stat] || '屬性', tip: tip(G.STATS[K.stat] || '屬性', '<p>這招會加上的屬性加值。</p>') });
    out.push(...B, ...M, ...A, ...F); const pv = G.sum(K.post.map(x => x.v)); if (pv) out.push(add({ n: K.post.map(x => x.n).join('、'), v: pv, i: K.post[0].i, c: K.post[0].c })); if (K.hits > 1) out.push({ k: '×', cls: 'mul', t: String(K.hits), n: '連擊' }); if (K.bl > 0) out.push({ k: '－', cls: 'blk', c: '#a8ccff', i: 'shield', t: String(K.bl), n: '護盾', tip: tip('護盾', '<p>先由護盾承受，打不穿就不會掉血。</p>') }); return out;
  }
  const tile = (t, i) => [t.k ? h('i.lop', t.k) : null, h('div.tl' + (t.cls ? '.' + t.cls.split(' ').join('.') : ''), { style: { '--c': t.c || '#cdbf9f', '--i': i }, tip: t.tip }, h('b', t.i ? U.icon(t.i, t.c || '#ffe9c0') : null, t.t), h('small', t.n))];

  /* 先加後乘的部分包進括號：(7＋3)×2＋3，照一般算式的順序讀就是對的 */
  function group(L) { let cur = [], n = 0; L.forEach((t, i) => { if (t.k === '×') { if (n > 1) cur = [h('div.pg', cur)]; n = 1; } else n++; cur.push(...tile(t, i)); }); return cur; }

  /* 整列。K：帳本；o：{ dice 手上的骰子, who 出手者, name 招式, tname 目標, note 附帶效果, act 操作提示, live 剛打出去的, hp 目標剩餘生命, max, block, sum 連擊累計, room 最多幾塊 } */
  U.ledger = function (K, o) {
    const live = !!o.live, T = G.DTYPES[K.type] || ['', '#ffe9c0'], R = RES[K.res] || null, vs = G.DEFS[K.vs] || '護甲', dmg = !!K.D; let lo = null, hi = null, kill = 0;
    if (live) { if (K.n != null) { lo = hi = K.n; kill = K.kill ? 2 : 0; } else if (K.res === 'miss' || !dmg) lo = hi = 0; } else if (K.est != null) { const all = K.est * (K.hits || 1); K.bl = Math.min(o.block || 0, all); lo = hi = Math.max(0, all - K.bl); kill = lo >= o.hp ? 2 : 0; } else if (dmg && K.min != null && K.res) { K.bl = Math.min(o.block || 0, K.max); lo = Math.max(0, K.min - (o.block || 0)); hi = Math.max(0, K.max - (o.block || 0)); kill = lo >= o.hp ? 2 : hi >= o.hp ? 1 : 0; }
    const L = !dmg || K.res === 'miss' || (K.pre && !K.res) ? [] : K.est != null ? [{ cls: 'dice', c: T[1], i: T[2], t: '約 ' + K.est, n: '招式 ' + G.dtext(K.D) }].concat(K.hits > 1 ? { k: '×', cls: 'mul', t: String(K.hits), n: '連擊' } : [], K.bl > 0 ? { k: '－', cls: 'blk', c: '#a8ccff', i: 'shield', t: String(K.bl), n: '護盾' } : []) : tiles(K, o.room || 7), pow = lo == null ? 0 : G.clamp((lo + hi) / 2 / Math.max(1, live ? (o.max || 60) * .5 : o.hp), 0, 1), src = K.hit.length ? tip(`命中加值 ${sgn(K.bon)}`, list(K.hit)) : null;
    const eq = K.auto ? h('div.eq', h('b.au', '不必檢定，必定命中')) : h('div.eq', K.res ? [K.face != null && K.face !== K.val ? [h('span.ed.raw', { tip: tip('點數被改變', `<p>骰面 ${K.face}，實際以 <b>${K.val}</b> 計算。</p>`) }, String(K.face)), h('i.to', '→')] : null, h('span.ed', String(K.val)), h('i', { tip: src }, sgn(K.bon)), h('i', '＝'), h('b.tot', String(K.total)), h('i.cmp', K.total >= K.def ? '≥' : '＜')] : h('b.au', K.need > 1 ? `骰子要 ${K.need} 以上` : '任何骰子都行'), h('span.ldf', { tip: tip(`${vs} ${K.def}`, `<p>骰子加上命中加值，達到這個數字就算命中。</p>`) }, U.icon(K.vs === 'ac' ? 'shield' : 'orb', '#a8c0e0'), `${vs} ${K.def}`), R ? h('em.lrs', K.dodge ? '閃開' : R[0]) : null);
    const sum = !dmg ? null : h('div.sum' + (kill ? '.k' + kill : '') + (hi === 0 ? '.zero' : ''), { style: { '--pw': pow } }, lo == null ? h('b', '？') : h('b', kill === 2 && !live ? U.icon('skull_small', '#fff') : null, (K.est != null && hi ? '約 ' : '') + span(lo, hi)), h('small', live && o.sum > lo ? `合計 ${o.sum}` : kill === 2 ? (K.foe ? '會倒下' : '擊殺') : kill === 1 ? '可能擊殺' : T[0] + '傷害'));
    return h('div.led' + (live ? '.live' : '') + (K.foe ? '.foe' : '') + (K.res ? '.r-' + K.res : ''), { style: { '--tc': T[1], '--rc': R ? R[1] : '#c8b890' } },
      h('div.lh', o.who ? h('span.wh', o.who) : null, h('b', o.name || ''), o.tname ? [h('i', '▸'), h('span.tn', o.tname)] : null, o.note ? h('small', { html: U.rich(o.note) }) : null, o.act ? h('em', o.act) : null),
      h('div.ldb', h('div.lhit', eq, U.track(K, o.dice || [])), h('div.ldr', h('div.ldm', L.length ? group(L) : h('div.tl.none', !dmg ? (o.plain || '不造成傷害') : K.res === 'miss' ? (K.dodge ? '被閃開，沒有傷害' : '沒打中，沒有傷害') : o.pick || '先選一顆骰子')), sum ? [h('i.lop.eqs', '＝'), sum] : null)));
  };
  /* 放不下時：先把同類圖塊併起來，還是太擠才縮小字級。make(room) 產生算式列，box 是要放進去的容器 */
  U.fitLedger = function (box, make, room) {
    let el, k = 1; for (let r = room; ; r--) { U.put(U.clear(box), el = make(r)); const m = el.querySelector && el.querySelector('.ldm'); if (!m || !m.firstElementChild || m.querySelector('.none')) return el; const a = m.firstElementChild.getBoundingClientRect(), b = m.lastElementChild.getBoundingClientRect(), w = b.right - a.left, W = m.getBoundingClientRect().width; k = W / Math.max(1, w); if (k >= .9 || r <= 3) { if (k < 1) m.style.fontSize = `calc(${getComputedStyle(m).fontSize} * ${Math.max(.6, k - .01).toFixed(3)})`; return el; } }
  };
  /* 沒有傷害的招式：同樣的框，直接把效果講清楚 */
  U.plainLed = o => h('div.led.sup' + (o.cls ? '.' + o.cls : ''), { style: { '--tc': o.c || '#8fe0a0' } }, h('div.lh', o.who ? h('span.wh', o.who) : null, h('b', o.name || ''), o.tname ? [h('i', '▸'), h('span.tn', o.tname)] : null, o.act ? h('em', o.act) : null), h('div.lt', h('span', { html: U.rich(o.text || '') })));
  /* 說明文字裡「造成 X 點傷害」算式列已經畫出來了，只留下附帶效果 */
  U.sideText = s => String(s).replace(/^(【逆勢】)?((擲出|射出|召來|揮出)[^，。]*，)?(對[^，。]*)?造成[^，；。]*傷害([，；]|。)?/, '$1').trim();
})(globalThis.G);
