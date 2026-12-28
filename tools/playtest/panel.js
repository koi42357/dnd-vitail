/* 試玩版的控制面板。放在 shadow DOM 裡，樣式和按鍵都不會和遊戲互相影響 */
(() => {
  const A = G.app, M = G.Meta, S = localStorage, box = document.createElement('div'); document.documentElement.append(box); const R = box.attachShadow({ mode: 'open' });
  const h = (t, p, ...k) => { const e = document.createElement(t); for (const n in p) n in e ? e[n] = p[n] : e.setAttribute(n, p[n]); e.append(...k); return e; }, ico = d => { const s = h('span', { className: 'i' }); s.innerHTML = `<svg viewBox="0 0 24 24" fill="currentColor">${d}</svg>`; return s; };
  const I = { pause: '<path d="M6 4h4v16H6zM14 4h4v16h-4z"/>', step: '<path d="M5 4l10 8-10 8zM16 4h3v16h-3z"/>', dice: '<path fill-rule="evenodd" d="M4 4h16v16H4zM8 6.5a1.7 1.7 0 100 3.4 1.7 1.7 0 000-3.4zm8 0a1.7 1.7 0 100 3.4 1.7 1.7 0 000-3.4zm-4 3.8a1.7 1.7 0 100 3.4 1.7 1.7 0 000-3.4zM8 14a1.7 1.7 0 100 3.4A1.7 1.7 0 008 14zm8 0a1.7 1.7 0 100 3.4 1.7 1.7 0 000-3.4z"/>', x: '<path d="M6 4l6 6 6-6 2 2-6 6 6 6-2 2-6-6-6 6-2-2 6-6-6-6z"/>', fast: '<path d="M2 4l7 8-7 8zM9 4l7 8-7 8zM16 4l7 8-7 8z"/>' };
  R.append(Object.assign(h('style'), { textContent: `
    :host{all:initial;position:fixed;inset:0;z-index:2147483000;pointer-events:none;font:700 15px/1 "Noto Sans TC","Microsoft JhengHei",sans-serif;color:#f0e6d2}
    *{box-sizing:border-box}button,input,select{font:inherit;color:inherit;background:#1d1730;border:1px solid #5b4a78;border-radius:4px;height:40px;min-width:0;padding:0 .5em;cursor:pointer;touch-action:manipulation}
    button:hover{border-color:#e8c47a}button:focus-visible,input:focus-visible,select:focus-visible{outline:2px solid #e8c47a;outline-offset:1px}button.on{background:#e8c47a;border-color:#e8c47a;color:#17101f}button:disabled{opacity:.4;cursor:default}
    #side{position:absolute;left:0;top:20%;display:grid;gap:4px;justify-items:start}#side[hidden]{display:none}#side button{width:27px;height:auto;padding:0;border-left:0;border-radius:0 6px 6px 0;pointer-events:auto;opacity:.8}#side #tab{height:46px}#side #ver{padding:9px 0;writing-mode:vertical-rl;font-size:14px;line-height:25px;letter-spacing:.12em}[hidden]{display:none!important}#side #tab.run{opacity:1;background:#e8c47a;color:#17101f}
    #p{position:absolute;left:8px;top:50%;transform:translateY(-50%);width:min(364px,calc(100vw - 16px));max-height:calc(100vh - 16px);overflow:auto;padding:12px;display:grid;grid-template-columns:minmax(0,1fr);gap:10px;background:#0d0a16f2;border:1px solid #e8c47a;border-radius:6px;pointer-events:auto}#p[hidden]{display:none}
    .r{display:flex;gap:5px}.r>*{flex:1 1 0;padding:0 .3em}.r input{padding:0 .6em}.g{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px}.r .s{flex:0 0 40px;padding:0}.u{grid-template-columns:repeat(6,minmax(0,1fr));gap:4px}.u>*{padding:0}.i{display:grid;place-items:center}.i svg{width:17px;height:17px}input{cursor:text;user-select:text}
    #out{min-height:0;font-variant-numeric:tabular-nums;line-height:1.5;overflow-wrap:anywhere}#out:empty{display:none}
    @media(max-height:480px){#p{grid-template-columns:repeat(2,minmax(0,1fr));width:min(720px,calc(100vw - 16px));gap:8px}button,input,select{height:36px}.r .s{flex-basis:36px}}` }));
  for (const n of ['keydown', 'keyup', 'pointerdown', 'pointerup', 'mousedown', 'click', 'contextmenu', 'wheel']) box.addEventListener(n, e => e.stopPropagation());

  /* 種子：從聖堂出發、跳關、機器人、模擬都用這一個 */
  const rnd = () => String(100000 + crypto.getRandomValues(new Uint32Array(1))[0] % 900000), seed = h('input', { value: S.getItem('seed') || rnd(), 'aria-label': '種子', spellcheck: false, onchange: () => { seed.value = seed.value.trim() || rnd(); keep(); } }), keep = () => { S.setItem('seed', seed.value); steady(seed.value); }; keep();
  const start = M.start; M.start = function (o) { if (o.daily) return start.call(this, o); const r = start.call(this, Object.assign({}, o, { seed: seed.value })); delete r.recent; return r; };

  const rates = [[0, ico(I.pause), '暫停'], [.25, '¼'], [.5, '½'], [1, '1'], [2, '2'], [4, '4'], [Infinity, ico(I.fast), '極速']], rb = rates.map(([r, t, a]) => h('button', { onclick: () => speed(r), 'aria-label': a || t + ' 倍速' }, t)), step = h('button', { onclick: () => { if (WARP.rate) speed(0); else WARP.step(); }, 'aria-label': '前進一格' }, ico(I.step));
  const speed = r => { WARP.set(r); rb.forEach((b, i) => b.classList.toggle('on', rates[i][0] === r)); mark(); }, mark = () => tab.classList.toggle('run', WARP.rate !== 1 || !!bot);

  const cls = G.all('class'), old = (S.getItem('party') || 'fighter,wizard,cleric').split(','), team = [0, 1, 2].map(i => h('select', { 'aria-label': '英雄 ' + (i + 1), onchange: e => { const same = team.find(s => s !== e.target && s.value === e.target.value); if (same) same.value = cls.find(c => !team.some(s => s.value === c.id)).id; S.setItem('party', party()); } }, ...cls.map(c => h('option', { value: c.id, selected: c.id === old[i] }, c.name)))), party = () => team.map(s => s.value).join(',');

  let floor = 1, bot = 0, busy = 0; const say = s => { out.textContent = s; }, out = h('div', { id: 'out', role: 'status' }), wake = () => { try { G.audio.init(); } catch (e) { /* 沒有聲音也能玩 */ } };
  const fb = [1, 2, 3].map(f => h('button', { className: f === 1 ? 'on' : '', onclick: () => { floor = f; fb.forEach((b, i) => b.classList.toggle('on', i + 1 === f)); } }, '第' + '一二三'[f - 1] + '層'));
  const PL = { 起點: 'start', 路線: 'route', 首領: 'boss', 菁英: 'elite', 聖印: 'seal', 怪物: 'mob', 寶箱: 'chest', 事件: 'event', 陷阱: 'trap', 商店: 'shop', 營火: 'camp', 燭火: 'candle' };
  const pb = Object.entries(PL).map(([t, k]) => h('button', { onclick: () => jump(k) }, t));
  const jump = async k => { if (busy) return; busy = 1; pb.forEach(b => { b.disabled = true; }); wake(); const b = bot; stop(); if (!WARP.rate) speed(1); say(''); try { while (A.going) await WARP.sleep(30); await T.jump({ at: floor + '-' + k, seed: seed.value, party: party() }); show(false); if (b) go(); } catch (e) { say(e.message); } pb.forEach(b => { b.disabled = false; }); busy = 0; };

  const stop = () => { if (!bot) return; bot = 0; T.stop = 1; ab.classList.remove('on'); mark(); }, go = () => { wake(); const my = bot = {}; ab.classList.add('on'); if (!WARP.rate) speed(1); mark(); T.auto({ seed: seed.value, runs: 1, skip: 1, step: 350, reload: 0, tour: 0, coach: 0 }).then(o => { if (bot === my) stop(); const L = o.bad.filter(x => !/^(面板)?超出畫面/.test(x)); /* 滑入動畫途中量到的位置不算 */ if (L.length) { say(L.slice(-3).join('\n')); show(true); } }); };
  const ab = h('button', { onclick: () => { if (bot) stop(); else if (!busy) { go(); show(false); } } }, '自動玩');
  let sim = 0; const sb = h('button', { onclick: async () => { if (sim) { sim = 0; return; } sim = 1; sb.classList.add('on'); const D = {}; let n = 0, w = 0; while (sim && n < 100) { let r; try { r = Sim.walk(party().split(','), seed.value + '#' + n, {}); } catch (e) { say(e.message); break; } n++; if (r.win) w++; else D[r.dead] = (D[r.dead] || 0) + 1; say(`通關 ${w}／${n}　` + Object.entries(D).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, v]) => k + '×' + v).join('　')); await WARP.sleep(16); } sim = 0; sb.classList.remove('on'); } }, '模擬百趟');

  /* 介面版本：空字串是原本的 */
  const VL = [{ id: '', name: '原本' }, ...UIV.list], vi = () => Math.max(0, VL.findIndex(u => u.id === (document.documentElement.dataset.ui || ''))), pick = i => setUI(VL[i % VL.length].id);
  const ub = VL.map((u, i) => h('button', { className: i === vi() ? 'on' : '', onclick: () => pick(i) }, u.name)), ver = h('button', { id: 'ver', onclick: () => pick(vi() + 1), 'aria-label': '換下一個介面版本' }, VL[vi()].name);
  /* 對照各版用：直接到標題、聖堂、有檢定的事件（每按一次換一個）、戰鬥 */
  const EV = ['lost_soldier', 'nameless_altar', 'still_spring', 'silent_bell', 'gambler', 'tax_tomb']; let en = 0;
  const cut = async k => { if (busy) return; wake(); stop(); if (!WARP.rate) speed(1); while (A.going) await WARP.sleep(30); show(false); A.go(k, {}, { cut: 1 }); }, open = async at => { await jump(at); if (A.name === 'delve' && A.dv) A.dv.act(0); };
  const sc = [['標題', () => cut('title')], ['聖堂', () => cut('hub')], ['事件', () => open('event:' + EV[en++ % EV.length])], ['戰鬥', () => jump('battle')]].map(([t, f]) => h('button', { onclick: f }, t));
  const set0 = window.setUI; window.setUI = id => { set0(id); const u = VL[vi()]; ub.forEach((b, k) => b.classList.toggle('on', VL[k] === u)); ver.textContent = u.name; };
  const show = v => { p.hidden = !v; side.hidden = v; }, tab = h('button', { id: 'tab', onclick: () => show(true), 'aria-label': '試玩工具' }, ico('<path d="M8 4l8 8-8 8z"/>'));
  const side = h('div', { id: 'side' }, tab, ver), p = h('div', { id: 'p', hidden: true }, h('div', { className: 'g u' }, ...ub), h('div', { className: 'r' }, ...sc), h('div', { className: 'r' }, seed, h('button', { className: 's', 'aria-label': '換種子', onclick: () => { seed.value = rnd(); keep(); } }, ico(I.dice)), h('button', { className: 's', 'aria-label': '收起', onclick: () => show(false) }, ico(I.x))), h('div', { className: 'r' }, rb[0], step, ...rb.slice(1)), h('div', { className: 'r' }, ...team), h('div', { className: 'r' }, ...fb), h('div', { className: 'g' }, ...pb), h('div', { className: 'r' }, ab, sb), out);
  R.append(side, p); speed(1); window.PT = { jump, speed, go, stop, show, seed, get bot() { return !!bot; }, root: R };
})();
