/* 介面核心：建立元素、提示框、對話框、快捷鍵、音效別名 */
(function (G) {
  'use strict';
  const U = G.ui = {}, D = document;
  /* U.h('div.panel#id', {onclick, style, tip, …}, 子節點…) */
  U.h = function (sel, p, ...kids) {
    if (p != null && (typeof p !== 'object' || p.nodeType || Array.isArray(p))) { kids.unshift(p); p = null; } const m = sel.match(/^[a-z0-9]*/i)[0] || 'div', e = D.createElement(m); for (const t of sel.slice(sel.match(/^[a-z0-9]*/i)[0].length).match(/[.#][^.#]+/g) || []) if (t[0] === '.') e.classList.add(t.slice(1)); else e.id = t.slice(1);
    for (const k in p || {}) { const v = p[k]; if (v == null || v === false) continue; if (k === 'tip') U.tip(e, v); else if (k === 'html') e.innerHTML = v; else if (k === 'cls') e.className += ' ' + v; else if (k === 'style') { if (typeof v === 'string') e.style.cssText = v; else for (const s in v) s[0] === '-' ? e.style.setProperty(s, v[s]) : e.style[s] = v[s]; } else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k in e && typeof v !== 'string') e[k] = v; else e.setAttribute(k, v === true ? '' : v); }
    U.put(e, kids); if (m === 'button' && !e.hasAttribute('type')) e.type = 'button'; return e;
  };
  U.put = (e, kids) => { for (const k of [].concat(kids)) { if (k == null || k === false) continue; if (Array.isArray(k)) U.put(e, k); else e.append(k.nodeType ? k : D.createTextNode(k)); } return e; };
  U.clear = e => { while (e.firstChild) e.firstChild.remove(); return e; };
  U.$ = (s, r) => (r || D).querySelector(s); U.$$ = (s, r) => [...(r || D).querySelectorAll(s)];
  const ALIAS = G.iconAlias;
  U.icon = (n, c, cls) => { const s = U.h('i.ic' + (cls ? '.' + cls : '')); s.innerHTML = G.icon(G.iconNames.includes(n) ? n : ALIAS[n] || 'question', c); return s; };
  U.iconHTML = (n, c) => `<i class="ic">${G.icon(G.iconNames.includes(n) ? n : ALIAS[n] || 'question', c)}</i>`;
  /* 音效別名：畫面用到的名字 → 音效庫的名字 */
  const SFX = G.SFX = { cast: 'buff', miss: 'whoosh', shield: 'guard', shatter: 'glass_shatter', boss_die: 'glass_shatter_big', boss_phase: 'boss_roar', boss_roar: 'boss_roar', crack: 'glass_crack', click: 'ui_click', hover: 'ui_hover', back: 'ui_back', open: 'ui_open', close: 'ui_close', error: 'ui_error', ok: 'ui_confirm' };
  /* 戰鬥特效 → 音效 */
  /* 特效 fx: 'x' 的命中聲：音效庫裡有 fx_x 就用它；以下是沿用其他聲音的特效 */
  Object.entries({ quake: 'quake', fire: 'fire', frost: 'ice', chain: 'bolt', holy: 'holy', smite: 'holy', heal: 'heal', bless: 'bless', revive: 'revive', ward: 'guard', guard: 'guard', buff: 'buff', haste: 'buff', dice: 'die_change', mark: 'debuff', rage: 'roar', roar: 'roar', dark: 'shadow', curse: 'curse', drain: 'drain', blood: 'drain', poison: 'poison', song: 'song', sleep: 'mind', shatter: 'glass_shatter', glass: 'glass_shatter', mirror: 'arcane', web: 'trap_web', coins: 'coin', summon: 'summon', spirits: 'summon' }).forEach(([k, v]) => { SFX['fx_' + k] = v; });
  let names = null; U.sfx = function (n, o) { const A = G.audio; if (!A || !A.on) return; if (!names) { const q = A.names(); names = new Set(q.sfx || q); } const k = names.has(n) ? n : SFX[n]; if (k && names.has(k)) A.sfx(k, o || {}); else if (!U.miss[n]) { U.miss[n] = 1; console.warn('缺少音效 ' + n); } }; U.miss = {};
  /* 怪物的叫聲：怪物定義可寫 voice: '音效名' 或 ['音效名', 音高]，沒寫就依種類決定 */
  const VO = { ooze: 'foe_squish', plant: 'foe_squish', construct: 'foe_clank', celestial: 'foe_chant', spirit: 'foe_shriek', fiend: 'foe_shriek', monstrous: 'foe_hiss', aberration: 'foe_hiss', fey: 'foe_hiss' };
  U.voice = (d, o) => { if (!d) return; const v = [].concat(d.voice || VO[(d.tags || []).find(t => VO[t])] || 'foe_growl'); o = o || {}; U.sfx(v[0], Object.assign({}, o, { rate: (v[1] || 1) * (o.rate || 1) })); };
  U.esc = G.esc; U.wait = ms => new Promise(r => setTimeout(r, ms));
  /* 說明文字：狀態名稱上色並可查詢 */
  let RX = null, BY = null; U.rich = function (s) { if (!RX) { BY = {}; for (const d of G.all('status')) if (d.name) BY[d.name] = d; RX = new RegExp('「[^」]+」|\\d+d(?:4|6|8|10|12|20)(?:[+-]\\d+)?(?!\\d)|' + Object.keys(BY).concat(U.GWORDS).sort((a, b) => b.length - a.length).join('|'), 'g'); } const seen = {} /* 同一段話裡，每個詞只標第一次 */; const kw = m => !BY[m] ? seen[m]++ ? m : (seen[m] = 1, `<b class="kw gw1" data-g="${m}">${m}</b>`) : `<b class="kw" data-st="${BY[m].id}" style="color:${BY[m].c}">${m}</b>`; /* 引號裡是技能名稱時不上色，例如「冷嘲熱諷」 */ return G.esc(String(s)).replace(RX, m => m[0] !== '「' ? kw(m) : BY[m.slice(1, -1)] ? '「' + kw(m.slice(1, -1)) + '」' : m).replace(/\n/g, '<br>'); };
  U.p = (s, cls) => U.h('p' + (cls ? '.' + cls : ''), { html: U.rich(s) });

  /* ---------- 提示框 ---------- */
  /* 只有滑鼠真的動過才跳提示：畫面自己動（怪物衝到游標下、換場景）不算 */
  let mvT = -1e9; const moved = () => performance.now() - mvT < 450; addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && (e.movementX !== 0 || e.movementY !== 0)) mvT = performance.now(); }, { capture: true, passive: true });
  let tipEl = null, tipT = 0, tipFor = null, touch = false; addEventListener('pointerdown', e => { touch = e.pointerType !== 'mouse'; if (!touch) U.hideTip(); else if (tipFor && !tipFor.contains(e.target)) U.hideTip(); }, true);
  U.hideTip = () => { clearTimeout(tipT); if (tipEl) { tipEl.remove(); tipEl = null; } tipFor = null; };
  U.showTip = function (el, c) { U.hideTip(); if (G.app && G.app.going) return; /* 轉場中滑鼠停著不動，別讓新畫面的提示搶先跳出來 */ const cb = D.querySelector('.coach'); if (cb && !cb.contains(el) && !G.coach.sees(el)) return; /* 教學中只有被照亮、可以操作的東西才跳提示 */ const top = U.modals[U.modals.length - 1]; if (top && !top.back.contains(el) && !el.closest('#tip')) return; /* 被視窗蓋住的東西不跳提示 */ let v = typeof c === 'function' ? c() : c; if (!v) return; tipFor = el; tipEl = U.h('div#tip'); if (typeof v === 'string') tipEl.innerHTML = v; else U.put(tipEl, v); const dc = tipEl.querySelector('.gw1[data-g^="1"],.gw1[data-g^="2"],.gw1[data-g^="3"]') /* 說明裡寫著 1d8+4，就在下面擲一次給人看（滑鼠碰不到提示裡的字） */, dr = dc && !el.closest('.kw') && U.rollRow(dc.dataset.g); if (dr) dc.closest('p,div').after(dr); D.body.append(tipEl); const r = el.getBoundingClientRect(), t = tipEl.getBoundingClientRect(), m = 8; let x = r.left + r.width / 2 - t.width / 2, y = r.top - t.height - 10; const tr = el.closest('.sks') && D.querySelector('.slots'); if (tr) y = Math.max(m, tr.getBoundingClientRect().top - t.height - 8); /* 技能說明放在骰盤上方，不擋骰子 */ if (y < m) y = r.bottom + 10; if (y + t.height > innerHeight - m) { y = G.clamp(r.top + r.height / 2 - t.height / 2, m, Math.max(m, innerHeight - t.height - m)); x = r.right + 10; if (x + t.width > innerWidth - m) x = r.left - t.width - 10; } const un = el.closest('.ubody,.uplate'), sl = un && !U.narrow() && D.querySelector('.slots'); if (sl) { /* 戰鬥單位：說明放在身體旁邊，不擋骰子與按鈕 */ const bot = sl.getBoundingClientRect().top - 8, side = r.left - t.width - 6; x = side > m ? side : r.right + 6; y = G.clamp(r.top + Math.min(r.height * .25, 90), m, Math.max(m, bot - t.height)); } tipEl.style.left = G.clamp(x, m, Math.max(m, innerWidth - t.width - m)) + 'px'; tipEl.style.top = y + 'px'; };
  U.tip = function (el, c) { el.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { clearTimeout(tipT); tipT = setTimeout(() => el.isConnected && moved() && U.showTip(el, c), 130); } }); el.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') U.hideTip(); }); let lp = 0; el.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') { clearTimeout(lp); lp = setTimeout(() => { U.showTip(el, c); el._lp = 1; }, 380); } }); for (const k of ['pointerup', 'pointercancel', 'pointermove']) el.addEventListener(k, e => { if (k !== 'pointermove' || Math.abs(e.movementX) + Math.abs(e.movementY) > 6) clearTimeout(lp); }); el.addEventListener('click', e => { if (el._lp) { el._lp = 0; e.stopImmediatePropagation(); e.preventDefault(); } }, true); el.addEventListener('contextmenu', e => e.preventDefault()); return el; };
  /* 說明文字裡的狀態名稱也有提示 */
  D.addEventListener('pointerover', e => { const k = e.target.closest && e.target.closest('.kw'); if (k && !k.closest('#tip') && e.pointerType === 'mouse') { clearTimeout(tipT); tipT = setTimeout(() => k.isConnected && moved() && U.showTip(k, k.dataset.g ? U.glossTip(k.dataset.g) : U.statusTip(k.dataset.st)), 200); } }); D.addEventListener('pointerout', e => { const k = e.target.closest && e.target.closest('.kw'); if (k) U.hideTip(); });
  U.statusTip = (id, n) => { const d = G.get('status', id); return `<div class="tt"><h4 style="color:${d.c}">${U.iconHTML(d.icon, d.c)}${d.name}${n > 1 ? ' ×' + n : ''}</h4><p>${G.esc(d.text ? d.text(n || 1) : '')}</p></div>`; };

  /* ---------- 浮出訊息 ---------- */
  U.feat = f => { U.sfx('levelup'); U.toast(f.desc + (G.Meta.gain(f) ? `（碎片 +${f.n}）` : ''), { title: '誓言達成・' + f.name, icon: 'trophy', c: '#ffe08a', big: 1, t: 3600 }); };
  U.toast = function (s, o) { o = o || {}; let box = U.$('#toasts'); if (!box) { box = U.h('div#toasts', { 'aria-live': 'polite' }); D.body.append(box); } const t = U.h('div.toast' + (o.big ? '.big' : ''), o.id ? { 'data-id': o.id } : null, o.icon ? U.icon(o.icon, o.c) : null, U.h('div', o.title ? U.h('b', o.title) : null, U.h('span', s))); /* 同一個 id 只留最新的一則 */ if (o.id) for (const q of [...box.children]) if (q.dataset.id === o.id) q.remove(); box.append(t); while (box.children.length > 4) box.firstChild.remove(); if (o.sfx) U.sfx(o.sfx); setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 450); }, o.t || 2600); };

  /* 滑鼠點過的按鈕不留焦點，免得之後按空白或 Enter 又觸發一次 */
  addEventListener('click', e => { const b = e.detail > 0 && e.target.closest && e.target.closest('button'); if (b && b === D.activeElement && !b.closest('.modal')) b.blur(); });

  /* ---------- 快捷鍵：最上層的處理器優先 ---------- */
  const KS = []; U.keys = function (fn) { const k = { fn }; KS.push(k); return () => { const i = KS.indexOf(k); if (i >= 0) KS.splice(i, 1); }; };
  addEventListener('keydown', e => { if (e.isComposing || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && e.key !== 'Escape') return; if (tipEl) U.hideTip(); /* 用鍵盤玩的人滑鼠多半停著，別讓提示擋住畫面 */ for (let i = KS.length - 1; i >= 0; i--) { const r = KS[i].fn(e); if (r === true) { e.preventDefault(); return; } if (r === 'stop') return; } });

  /* ---------- 對話框 ---------- */
  U.modals = []; U.modal = function (o) {
    U.hideTip();
    const back = U.h('div.mback' + (o.cls ? '.' + o.cls : '')), box = U.h('div.modal' + (o.wide ? '.wide' : ''), { role: 'dialog', 'aria-modal': 'true', 'aria-label': o.title || '' }); let res; const M = { el: box, back, done: new Promise(r => { res = r; }), close(v) { if (M.dead) return; M.dead = 1; off(); back.classList.add('out'); U.hideTip(); const i = U.modals.indexOf(M); if (i >= 0) U.modals.splice(i, 1); if (o.dice) G.Dice.layer(U.modals.some(q => q.dice)); setTimeout(() => back.remove(), 180); if (o.onclose) o.onclose(v); res(v); } }; M.dice = o.dice;
    U.put(box, [o.title ? U.h('header.mh', o.icon ? U.icon(o.icon, o.ic) : null, U.h('h2', o.title)) : null, o.body, o.buttons ? U.h('footer.mf', o.buttons.map(b => U.btn(b.t, () => { if (b.go) { const v = b.go(M); if (v === false) return; } M.close(b.v); }, { cls: b.cls, icon: b.icon }))) : null, o.x === false ? null : U.h('button.mx', { 'aria-label': '關閉', onclick: () => { U.sfx('back'); M.close(null); } }, '×')]);
    back.append(box); if (o.x !== false) back.addEventListener('pointerdown', e => { if (e.target === back) { U.sfx('back'); M.close(null); } }); D.body.append(back); U.modals.push(M); if (o.dice) G.Dice.layer(true); const off = U.keys(e => { if (o.key && o.key(e, M) === true) return true; if (e.key === 'Escape' && o.x !== false) { U.sfx('back'); M.close(null); return true; } if ((e.key === 'Enter' || e.key === ' ') && D.activeElement && back.contains(D.activeElement) && D.activeElement.tagName === 'BUTTON') return 'stop'; return e.key === 'Tab' ? 'stop' : true; }); U.sfx('open'); const f = U.$('.mf .btn:last-child', box) || U.$('button', box); if (f) f.focus({ preventScroll: true }); return M;
  };
  U.confirm = (title, text, yes, no, cls) => U.modal({ title, body: U.p(text, 'mp'), buttons: [{ t: no || '取消', v: false, cls: 'ash' }, { t: yes || '確定', v: true, cls: cls || 'ruby' }] }).done;
  U.btn = function (t, go, o) { o = o || {}; const b = U.h('button.btn' + (o.cls ? '.' + o.cls : ''), { onclick: e => { if (b.classList.contains('off')) { U.sfx('error'); return; } if (o.sfx !== 0) U.sfx(o.sfx || 'click'); go && go(e, b); }, onpointerenter: e => { if (e.pointerType === 'mouse' && !b.classList.contains('off')) U.sfx('hover', { vol: .4 }); }, tip: o.tip, title: o.title }, o.icon ? U.icon(o.icon, o.ic) : null, U.h('span', t), o.key ? U.h('kbd', o.key) : null); return b; };
  /* 會自己跑動的數字 */
  U.count = function (el, to, ms) { const from = parseInt(el.textContent) || 0, t0 = performance.now(), d = ms || 500; if (from === to) { el.textContent = to; return; } const id = el._c = (el._c || 0) + 1; (function f(t) { if (el._c !== id) return; const k = Math.min(1, (t - t0) / d); el.textContent = Math.round(G.lerp(from, to, 1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(f); })(t0); };
  U.sign = n => (n > 0 ? '+' : '') + n;
  U.narrow = () => { const r = innerWidth / innerHeight; return r < .95 || (innerWidth < 760 && r < 1.3); }; /* 與 css 的窄畫面條件一致 */
  U.flat = () => innerHeight <= 560 && !U.narrow(); /* 橫拿的手機 */
  /* 版面的一格有幾像素，和 css 的 --q 同一種算法 */
  U.q = () => { const f = parseFloat(getComputedStyle(document.documentElement).fontSize), W = innerWidth, H = innerHeight; return U.flat() ? Math.min(f * .68, H * .0222, W * .0122) : U.narrow() ? Math.min(f, W * .0355, H * .0175) : Math.min(f, W * .0122, H * .0212); };
  U.shake = el => { if (!el) return; el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); };
})(globalThis.G);
