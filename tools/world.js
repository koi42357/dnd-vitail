/* 給 world.py 用：把遊戲裡玩家看得到的字，照「出現在誰身上」整理成一張張卡片，再抓出每一處會讓燈火變多變少的地方。
   SRC 是 world.py 讀好的原始碼 {檔案: 內容}，INTRO 是 dev.html 裡的網頁簡介。回傳 {cards, light, figs}，只整理，不判斷。 */
const HAN = /[㐀-鿿]/;
/* 取出程式裡所有含中文的字串，附行號；註解不算，樣板字串裡的 ${…} 換成 ● */
function lits(s) {
  const out = []; let line = 1;
  function code(i, stop) {
    while (i < s.length) {
      const c = s[i];
      if (c === '\n') { line++; i++; continue; }
      if (c === '/' && s[i + 1] === '*') { let e = s.indexOf('*/', i + 2); if (e < 0) e = s.length; line += (s.slice(i, e).match(/\n/g) || []).length; i = e + 2; continue; }
      if (c === '/' && s[i + 1] === '/') { i = s.indexOf('\n', i); if (i < 0) i = s.length; continue; }
      if (c === '/' && /(^|[=(,\[!&|?:;{>])\s*$/.test(s.slice(Math.max(0, i - 6), i))) { let k = i + 1, cl = 0; while (k < s.length && s[k] !== '\n' && (cl || s[k] !== '/')) { if (s[k] === '\\') k++; else if (s[k] === '[') cl = 1; else if (s[k] === ']') cl = 0; k++; } i = k + 1; continue; }
      if (c === "'" || c === '"') { let k = i + 1; while (k < s.length && s[k] !== c) { if (s[k] === '\\') k++; k++; } const t = s.slice(i + 1, k).replace(/\\n/g, '\n').replace(/\\(.)/g, '$1'); if (HAN.test(t)) out.push([line, t]); i = k + 1; continue; }
      if (c === '`') { const L0 = line; let k = i + 1, t = ''; while (k < s.length && s[k] !== '`') { if (s[k] === '\\') { t += s[k + 1] === 'n' ? '\n' : s[k + 1]; k += 2; continue; } if (s[k] === '$' && s[k + 1] === '{') { t += '●'; k = code(k + 2, '}'); continue; } if (s[k] === '\n') line++; t += s[k++]; } if (HAN.test(t)) out.push([L0, t]); i = k + 1; continue; }
      if (stop) { if (c === '{') { i = code(i + 1, '}'); continue; } if (c === stop) return i + 1; }
      i++;
    }
    return i;
  }
  code(0); return out;
}
await (async () => {
  await new Promise(r => { const s = document.createElement('script'); s.src = '../src/manifest.js'; s.onload = r; document.head.append(s); });
  await new Promise(r => vitrailLoad(['rules', 'art', 'content'], '../', r));
  const all = k => G.all(k), get = (k, id) => G.get(k, id), where = new Map();
  for (const f in SRC) for (const [n, t] of lits(SRC[f])) if (!where.has(t)) where.set(t, f + ':' + n);
  const LAB = { vigil: '守過夜，變身', tax: '第一次伸出骨手', open: '守過夜，骨手鬆開', introVigil: '守過夜，登場', lore: '描述', name: '名字', text: '文字', desc: '說明', line: '進場', hint: '路線', blurb: '介紹', intro: '登場', tip: '訣竅', trait: '特性', passive: '特性', title: '稱號', seen: '發現時', hit: '踩到時', t: '選項', d: '選項', ok: '成功', bad: '失敗', crit: '大成功', fumble: '大失敗', go: '結果', say: '說的話', death: '死前', down: '擊倒英雄', win: '獲勝', phase: '變身', ending: '結局', hero: '名字', beast: '種族', role: '站位', likes: '喜歡', field: '使用', moves: '招式', battle: '使用' };
  const SKIP = new Set(['id', 'reg', 'art', 'icon', 'sfx', 'voice', 'c', 'color', 'tag', 'win_', 'hooks', 'on', 'layers', 'en', 'cls', 'fx', 'anim']);
  const cards = [], card = (type, id, name, fig, o) => { const c = Object.assign({ uid: type + ':' + id, type, id, name, fig, lines: [] }, o); cards.push(c); return c; };
  const add = (c, k, t, x) => { if (typeof t === 'string' && HAN.test(t)) c.lines.push(Object.assign({ k, t, at: where.get(t) || '' }, x)); };
  /* 把一筆內容裡的字全部走過一遍，函式就讀它的程式 */
  function walk(c, v, key, x) {
    if (v == null) return; const k = LAB[key] || '';
    if (typeof v === 'string') return add(c, k, v, x);
    if (typeof v === 'function') { for (const [, t] of lits(v.toString())) add(c, k, t, x); return; }
    if (Array.isArray(v)) return v.forEach(z => walk(c, z, key, x));
    if (typeof v === 'object') for (const q in v) if (!SKIP.has(q)) walk(c, v[q], LAB[q] && !['ending', 'moves'].includes(key) ? q : key, x);
  }
  const ic = (i, c) => 'i:' + i + ':' + (c || '#ffd35a');

  for (const b of all('biome')) { const c = card('地點', b.id, b.name, 'w:' + b.id); for (const k of ['line', 'hint', 'desc', 'ending']) walk(c, b[k], k); }
  for (const h of all('class')) {
    const c = card('英雄', h.id, h.hero, 'f:' + h.id, { sub: h.beast + h.name, lamp: (G.art.figures[h.id].parts || []).some(p => p.id === 'lantern') ? 1 : 0 }); for (const k of ['blurb', 'likes', 'res', 'passive']) walk(c, h[k], k);
    const B = G.BARKS[h.id] || {}, SIT = { dark: '燈火不足', hurt: '重傷', trap: '踩到陷阱', ok: '成功', bad: '失敗', chest: '看見寶箱', elite: '看見菁英', secret: '發現密室', camp: '看見營火', gate: '首領門前', idle: '發呆', start: '開戰', boss: '對上首領', crit: '重擊', miss: '失手', kill: '擊倒', ally: '夥伴倒下', low: '瀕死', thx: '被治療', win: '勝利', cold: '第一次被靈魂之火點到', warm: '治療弄熄靈魂之火' };
    for (const k in B) if (k === 'biome') for (const b in B.biome) add(c, get('biome', b).name, B.biome[b]); else [].concat(B[k]).forEach(t => typeof t === 'string' ? add(c, SIT[k] || k, t) : walk(c, t, k));
    for (const r of ['skill', 'talent', 'subclass']) for (const s of all(r)) if (s.cls === h.id) { add(c, '招式', s.name); if (typeof s.desc === 'string') add(c, s.name, s.desc); else if (s.desc) for (const [, t] of lits(s.desc.toString())) add(c, s.name, t); }
  }
  const hn = id => id === '*' ? '' : G.has('class', id) ? get('class', id).hero : id;
  for (const b of G.BANTER) { const c = card('營火對話', b.id, b.who.length ? b.who.map(hn).join('、') : '營火', b.who.length ? b.who.map(w => 'f:' + w) : 'f:p_camp'); for (const [w, t] of b.lines) add(c, hn(w), t); }
  { const c = card('人物', 'keeper', '守窗人', 'f:' + (G.art.figures.p_keeper ? 'p_keeper' : 'raven')); const WHEN = k => { const s = k.when.toString(), n = (s.match(/[>=]=+ ?(\d+)/) || [])[1]; return /last\.dim/.test(s) ? '上一趟燈快熄了' : /ending/.test(s) ? '兩個結局都看過' : /letters/.test(s) ? `讀過 ${n} 張筆記` : /nodes/.test(s) ? `點亮 ${n} 片玻璃` : /asc/.test(s) ? `刻度 ${n}` : /wins ===/.test(s) ? '第一次通關' : /runs === 0/.test(s) ? '第一次見面' : `出發過 ${n} 次`; };
    for (const k of G.KEEPER) for (const t of k.t) add(c, WHEN(k), t); for (const f of G.KEEPER_IDLE) for (const [, t] of lits(f.toString())) add(c, '閒聊', t); }
  for (const m of all('monster')) { const c = card(m.boss ? '首領' : '怪物', m.id, m.name, 'f:' + (m.art || m.id)); for (const k in m) if (!SKIP.has(k) && k !== 'name' && k !== 'tags') walk(c, m[k], k); }
  for (const g of all('group')) { const c = card('遭遇', g.id, g.name, 'f:' + (get('monster', g.m[0]).art || g.m[0]), { biome: g.biome }); add(c, get('biome', g.biome).name, g.text); }
  for (const e of all('event')) {
    const c = card(e.special === 'seal' ? '機關' : '事件', e.id, e.name, 'f:' + e.art);
    const node = n => { walk(c, n.text, 'text'); (n.ops || []).forEach((o, i) => { for (const k of ['t', 'd', 'go', 'ok', 'crit', 'bad', 'fumble']) walk(c, o[k], k, { op: i }); }); };
    node(e); if (e.nodes) for (const n of Object.values(e.nodes)) node(n);
  }
  G.LETTERS && (() => { const c = cards.find(c => c.id === 'letter'); if (c) for (const L of G.LETTERS) for (const t of L.slice(1)) add(c, L[0], t); })();
  for (const t of all('trap')) { const c = card('陷阱', t.id, t.name, 'f:' + t.art); walk(c, t.seen, 'seen'); walk(c, t.hit, 'hit'); (t.ops || []).forEach((o, i) => { for (const k of ['t', 'd', 'go', 'ok', 'bad']) walk(c, o[k], k, { op: i }); }); }
  { const c = card('寶箱', 'chest', '寶箱', 'f:p_chest'); for (const k of ['name', 'text', 'ops']) walk(c, G.CHEST[k], k === 'ops' ? 'go' : k); for (const s in G.SECRET) walk(card('寶箱', 'secret_' + s, '密室', 'f:' + G.SECRET[s].art), G.SECRET[s].text, 'text'); }
  for (const r of all('relic')) walk(card('聖物', r.id, r.name, ic(r.icon, r.c), { slot: r.slot }), r.desc, 'desc');
  for (const [k, n] of [['item', '道具'], ['die', '骰子'], ['status', '狀態'], ['curse', '詛咒'], ['trait', '特質'], ['mod', '下一戰'], ['affix', '菁英詞綴']]) for (const r of all(k)) { const c = card(n, r.id, r.name, ic(r.icon || 'dice', r.c || r.color)); for (const q in r) if (!SKIP.has(q) && q !== 'name') walk(c, r[q], q); }
  for (const n of all('node')) walk(card(n.mut ? '異變' : '玫瑰花窗', n.id, n.name, ic(n.icon, n.c)), n.desc, 'desc');
  for (const f of all('feat')) { const c = card('誓言', f.id, f.name, ic(f.icon || 'star', f.c)); for (const q in f) if (!SKIP.has(q) && q !== 'name') walk(c, f[q], q); }
  /* 畫面上的字：直接讀原始碼 */
  const UI = { title: '標題', sanctum: '聖堂', hall: '聖堂', rose: '玫瑰花窗', select: '選角', codex: '圖鑑', cloud: '雲端存檔', settings: '設定', help: '說明與教學', tasks: '獎勵', choice: '選項', scene: '場景', places: '商店、營火、首領門', battle: '戰鬥', delve: '探索', end: '結算', app: '讀取', parts: '共用', core: '共用', ledger: '總帳', lit: '詞條', battlekeys: '戰鬥', acting: '戰鬥', say: '說話' };
  for (const f in SRC) { const m = f.match(/^src\/(ui|rules)\/(\w+)\.js$/); if (!m || m[2] === 'icons' || m[2] === 'skin' || m[2] === 'news') continue; const name = m[1] === 'ui' ? UI[m[2]] || m[2] : { run: '燈火與旅程', explore: '探索規則', events: '事件規則', meta: '玫瑰花窗的規則', combat: '戰鬥規則', dungeon: '地圖規則', advice: '戰鬥建議' }[m[2]] || m[2]; const c = card(m[1] === 'ui' ? '畫面' : '規則', m[2], name, ic({ title: 'star', sanctum: 'candle', rose: 'sun', select: 'cards', codex: 'book', settings: 'gear', help: 'question', tasks: 'chalice', places: 'campfire', battle: 'battle', delve: 'map', end: 'skull', explore: 'map', meta: 'sun', run: 'lantern' }[m[2]] || 'scroll', '#b9a6e8')); for (const [n, t] of lits(SRC[f])) c.lines.push({ k: '', t, at: f + ':' + n }); }
  { const c = card('畫面', 'news', '更新日誌', ic('scroll', '#b9a6e8')); for (const [n, t] of lits(SRC['src/content/news.js'])) c.lines.push({ k: '', t, at: 'src/content/news.js:' + n }); add(cards.find(c => c.uid === '畫面:title'), '網頁簡介', INTRO); }
  /* 會讓燈火變多變少的地方。n 是點數；一個選項沒有動到燈火、但寫著休息或祈禱，也列出來（n＝0） */
  const light = [], NUM = /(?:E|R\(\)|F\(\)|G\.Run)\.light\((?:run, ?)?(-?\d+)/g, rests = /休息|祈禱|禱告|禱文|睡/;
  const fx = (card, name, k, f, o) => { const s = f && f.toString() || '', L = [...s.matchAll(NUM)].map(m => +m[1]); if (!L.length && !(rests.test(name) && k !== '失敗' && k !== '大失敗')) return; light.push(Object.assign({ card, name, k, n: L[0] || 0, t: (lits(s).pop() || [0, ''])[1], d: '' }, o)); };
  const ops = (card, L) => (L || []).forEach(o => { for (const k of ['go', 'ok', 'crit', 'bad', 'fumble']) if (o[k]) fx(card, o.t, LAB[k], o[k], { d: typeof o.d === 'string' ? o.d : '' }); });
  for (const e of all('event')) { const u = (e.special === 'seal' ? '機關:' : '事件:') + e.id; ops(u, e.ops); for (const n of Object.values(e.nodes || {})) ops(u, n.ops); }
  for (const t of all('trap')) ops('陷阱:' + t.id, t.ops);
  { const run = G.newRun({ seed: 'w', party: all('class').slice(0, 3).map(c => c.id) }); run.floor = 1; run.biome = 'crypt'; /* 地窖的營火多一個守夜 */ ops('機制:campfire', G.Camp.ops(run)); ops('機制:gate', G.Explore.fullOps(run));
    const put = (card, name, n, d, t) => light.push({ card, name, k: '', n, d: d || '', t: t || '' });
    put('機制:candle', '熄滅的聖燭', +G.Explore.candle.toString().match(/light\(run, ?(\d+)/)[1]);
    const F = G.Dungeon.enterFloor.toString().match(/light\(run, ?run\.asc >= 1 \? (\d+) : (\d+)/) || G.Dungeon.enterFloor.toString().match(/light\(run, ?(\d+)/); if (F) put('機制:floor', '走進下一層', +F[F.length - 1]);
    put('機制:step', '走進新的一格', -G.Run.STEP);
    for (const k in G.SECRET) fx('寶箱:secret_' + k, '密室', '', G.SECRET[k].go, { d: G.SECRET[k].text }); }
  for (const c of cards) if (['聖物', '道具', '詛咒', '特質', '菁英詞綴', '玫瑰花窗', '異變', '怪物'].includes(c.type)) for (const l of c.lines) if (/燈火/.test(l.t) && l.k !== '訣竅' && l.k !== '名字' && l.k !== '使用') light.push({ card: c.uid, name: c.name, k: '', n: +((l.t.match(/燈火 ?([+-]\d+)/) || [])[1] || (/吞食 (\d+) 點燈火/.test(l.t) ? -RegExp.$1 : 0)), t: '', d: l.t, info: 1 });
  /* 沒有自己的內容資料、但玩家一直會碰到的規則 */
  { const c = card('機制', 'dark', '燈火的四種亮度', ic('lantern', '#ffc46a')); for (const d of G.Run.DARK) add(c, d.name, d.desc); }
  { const run = G.newRun({ seed: 'w', party: all('class').slice(0, 3).map(c => c.id) }), c = card('機制', 'light', '燈火', ic('lantern', '#ffc46a')); if (typeof run.light === 'number') add(c, '', `${run.party.length} 個人共用同一份燈火，最多 ${run.lightMax || 100}。`); }
  card('機制', 'step', '走進新的一格', ic('boot', '#d8c8a8')); card('機制', 'floor', '走進下一層', ic('gate', '#ffd35a')); card('機制', 'candle', '熄滅的聖燭', ic('candle', '#ffe08a')); card('機制', 'gate', '完整探索的獎勵', 'f:p_gate');
  { const c = card('機制', 'campfire', '營火', 'f:p_camp'); for (const o of G.Camp.ops(Object.assign(G.newRun({ seed: 'w', party: all('class').slice(0, 3).map(c => c.id) }), { floor: 1, biome: 'crypt' }))) { add(c, '選項', o.t); add(c, o.t, o.d); for (const [, t] of lits(o.go.toString())) add(c, o.t, t); } }
  return JSON.stringify({ version: G.version, cards, light });
})()
