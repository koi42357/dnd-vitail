/* 內容檢查：新增職業、怪物、事件之後，用來確認「沒有打錯字、沒有漏檔案、沒有會卡死玩家的選項」。
   雙擊 tools/check.html 就會執行；也可以用 python tools/cdp.py eval tools/check.html "await check()" */
(function (G) {
  'use strict';
  const X = G.Explore, D = G.Dungeon;
  window.check = function () {
    const bad = [], n = {}, B = (kind, id, msg) => bad.push([kind, id, msg]);
    const icons = new Set(G.iconNames.concat(Object.keys(G.iconAlias))), SFX = new Set(G.audio ? G.audio.names().sfx.concat(G.audio.names().alias) : []);
    const icon = (k, d) => { if (d.icon && !icons.has(d.icon)) B(k, d.id, `找不到圖示「${d.icon}」`); };
    const fx = (k, id, f) => { if (f && !G.FXT[f]) B(k, id, `找不到特效「${f}」（請在 src/gfx/battlefx.js 新增）`); if (f && SFX.size && !SFX.has('fx_' + f) && !SFX.has(f)) B(k, id, `沒有音效「fx_${f}」（會改用預設音效）`); };
    const dtype = (k, id, t) => { if (t && !G.DTYPES[t]) B(k, id, `不認識的傷害類型「${t}」`); }, vs = (k, id, v) => { if (v && !G.DEFS[v]) B(k, id, `不認識的防禦「${v}」`); };
    const ANIM = 'attack stab heavy shoot kick cast buff block'.split(' '), anim = (k, id, a, own) => { if (a && !ANIM.includes(a) && !(own && own[a]) /* 怪物可以用自己圖裡的動作（figure 的 acts） */) B(k, id, `不認識的動作「${a}」（可用：${ANIM.join('、')}）`); };
    const text = (k, id, f, a) => { try { const s = typeof f === 'function' ? f(a, { d: '1d6', m: () => 3 }) : f; if (!s || /undefined|NaN|\[object/.test(s)) B(k, id, '說明文字有缺漏：' + s); } catch (e) { B(k, id, '說明文字出錯：' + e.message); } };
    for (const k in G.reg) n[k] = G.all(k).length;

    /* ---- 職業與技能 ---- */
    for (const c of G.all('class')) {
      if (!G.art.has(c.id)) B('class', c.id, '沒有插圖（src/art/heroes）'); if (c.start.length !== 4) B('class', c.id, '起始技能應為 4 個'); for (const s of c.start) if (!G.has('skill', s)) B('class', c.id, '起始技能不存在：' + s);
      const S = G.all('skill').filter(s => s.cls === c.id), T = G.all('talent').filter(t => t.cls === c.id), U = G.all('subclass').filter(t => t.cls === c.id); if (S.length < 7) B('class', c.id, `只有 ${S.length} 個技能，升級選項會太少（建議 8 個以上）`); if (T.length < 4) B('class', c.id, `只有 ${T.length} 個天賦（建議 6 個）`); if (U.length < 2) B('class', c.id, '子職業應至少有 2 個');
      if (!G.STATS[c.main]) B('class', c.id, '主屬性不正確：' + c.main); const K = G.BARKS && G.BARKS[c.id]; if (!K) B('class', c.id, '沒有台詞（src/content/barks.js）'); else for (const b of G.all('biome')) if (!K.biome || !K.biome[b.id]) B('class', c.id, '缺少生態域台詞：' + b.id);
    }
    /* 掛勾名稱：打錯字的掛勾永遠不會發動，所以在這裡擋下來。引擎新增觸發時機時把名稱加進來；擴充包自訂的時機放在 G.customHooks */
    const HK = new Set('afterAct applyStatus attack battleStart crit damaged death dieBack dieChanged dieHex dieRoll dieUse dieUsed dmg flip foeAct foeActed foeHit foeMiss foePlan foeStrike foeTarget gainBlock gainRes heal healed heroDown hit hold hurt itemUsed lethal missed react reroll rerollCost roundEnd roundStart skillCost smite sneak strike summon turnEnd victory whenDown'.split(' ').concat(G.customHooks || []));
    const QK = new Set('ac acts atk cd crit critMul def die draw fort graze half itemsPerRound keepBlock reach ref resMax resStart res2Max res2Start uses val will'.split(' ')), OK = new Set('ambush battleEnd campExtra fieldHeal fieldHurt floor goldGain lightLoss loot price rest sense xp'.split(' '));
    for (const k of Object.keys(G.reg)) for (const d of G.all(k)) { for (const n of Object.keys(d.hooks || {})) if (n.startsWith('q_') ? !QK.has(n.slice(2)) && !/^q_(mod|perTurn)_/.test(n) : !HK.has(n)) B(k, d.id, `掛勾「${n}」不存在，永遠不會發動`); for (const n of Object.keys(d.on || {})) if (!OK.has(n)) B(k, d.id, `on 掛勾「${n}」不存在，永遠不會發動`); }
    for (const s of G.all('skill')) { icon('skill', s); fx('skill', s.id, s.fx); anim('skill', s.id, s.anim); dtype('skill', s.id, s.type); vs('skill', s.id, s.vs); if (!G.has('class', s.cls)) B('skill', s.id, '所屬職業不存在：' + s.cls); if (s.lv.length !== 3) B('skill', s.id, 'lv 應有三級'); s.lv.forEach(p => text('skill', s.id, s.desc, p)); if (typeof s.use !== 'function' && !s.react) B('skill', s.id, '缺少 use()'); }
    for (const k of ['talent', 'subclass', 'relic', 'curse', 'die', 'item', 'trait', 'node', 'status']) for (const d of G.all(k)) { icon(k, d); if (!d.name) B(k, d.id, '缺少 name'); if (d.desc) text(k, d.id, d.desc, d.lv ? d.lv[0] : d); }

    /* ---- 更新日誌：上線前忘了寫、寫錯版本、順序顛倒，都在這裡擋下來 ---- */
    const NW = G.NEWS || [], ord = v => String(v).split('.').reduce((a, x) => a * 1e3 + +x, 0); if (!NW.length || NW[0].v !== G.version) B('news', G.version, '更新日誌最上面那一筆不是現在的版本（src/content/news.js）');
    for (const g of G.GLOSS) { const seen = new Set(); icon('gloss', g); for (const w of g.words) { icon('gloss', Object.assign({}, w, { id: w.w })); if (!w.w || !w.t || !/。$/.test(w.t)) B('gloss', w.w || g.id, '缺少詞、解釋或句號'); if (seen.has(w.w)) B('gloss', w.w, '同一組裡有重複的詞'); seen.add(w.w); } }
    NW.forEach((w, i) => { if (!w.t || !w.c || !w.L.length || !/^\d{4}\.\d{2}\.\d{2}$/.test(w.d)) B('news', w.v, '標題、顏色、內容或日期（2026.01.31）有缺漏'); if (!w.icon && !w.art) B('news', w.v, '窗上沒有圖樣'); for (const [k, c, t] of w.L.concat(w.icon ? [[w.icon, w.ic, w.t]] : [])) { icon('news', { id: w.v, icon: k }); if (!c || !t) B('news', w.v, '有一行缺少顏色或文字'); } const o = NW[i + 1]; if (o && (ord(o.v) >= ord(w.v) || o.d > w.d)) B('news', w.v, '順序不對，最新的要放最上面'); });

    /* ---- 怪物、編隊、生態域 ---- */
    for (const m of G.all('monster')) { if (m.prop) { if (!G.art.has(m.art || m.id)) B('monster', m.id, '沒有圖'); continue; } /* 骨手這種不出手的東西沒有招式 */ const vo = [].concat(m.voice || [])[0]; if (vo && SFX.size && !SFX.has(vo)) B('monster', m.id, `找不到叫聲音效「${vo}」（src/audio/sfx.js）`); const art = m.art || m.id; if (!G.art.has(art)) B('monster', m.id, `沒有插圖「${art}」（src/art/monsters）`); for (const t of m.weak.concat(m.resist)) dtype('monster', m.id, t); const L = Object.entries(m.moves || {}); if (L.length < 2) B('monster', m.id, '招式太少'); for (const [id, v] of L) { fx('monster', m.id + '.' + id, v.fx); anim('monster', m.id + '.' + id, v.anim, (G.art.figures[art] || {}).acts); dtype('monster', m.id + '.' + id, v.type); vs('monster', m.id + '.' + id, v.vs); if (!v.name) B('monster', m.id + '.' + id, '缺少 name'); if (!v.d && !v.use && !v.on && !v.adds) B('monster', m.id + '.' + id, '這一招沒有任何效果'); } if (!m.ai && !m.boss && !L.some(([, v]) => !v.when && !v.cd)) B('monster', m.id, '所有招式都有冷卻或條件，可能無招可用'); if (!m.boss && !m.nospawn && !G.all('group').some(g => g.m.includes(m.id))) B('monster', m.id, '沒有出現在任何編隊（src/content/monsters/groups.js）'); }
    for (const g of G.all('group')) { for (const m of g.m) if (!G.has('monster', m)) B('group', g.id, '怪物不存在：' + m); if (!G.has('biome', g.biome)) B('group', g.id, '生態域不存在：' + g.biome); if (!g.text) B('group', g.id, '缺少遭遇文字'); }
    const tiers = {}; for (const b of G.all('biome')) { (tiers[b.tier] = tiers[b.tier] || []).push(b.id); if (!G.has('monster', b.boss)) B('biome', b.id, '首領不存在：' + b.boss); const N = G.all('group').filter(g => g.biome === b.id && !g.elite).length, E = G.all('group').filter(g => g.biome === b.id && g.elite).length; if (N < 6) B('biome', b.id, `一般編隊只有 ${N} 組（建議 8 組以上）`); if (E < 2) B('biome', b.id, `菁英編隊只有 ${E} 組`); }
    const T = Object.keys(tiers).map(Number).sort((a, b) => a - b); T.forEach((t, i) => { if (t !== i + 1) B('biome', '樓層', `第 ${i + 1} 層沒有生態域`); }); for (const id of tiers[T[T.length - 1]]) if (!G.get('biome', id).ending) B('biome', id, '最後一層需要 ending');

    /* ---- 事件：在「沒錢、沒道具、沒靈感、剩 1 滴血」的最糟情況下，仍必須有能選的選項 ---- */
    const poor = b => { const r = G.newRun({ party: ['fighter', 'monk', 'barbarian'], seed: 'lk', asc: 0 }); r.floor = G.get('biome', b).tier - 1; D.enterFloor(r, b); r.gold = r.keys = r.light = r.insp = 0; r.items = []; r.party.forEach(h => { h.hp = 1; }); return r; };
    const free = (run, ops) => ops.filter(o => G.Event.why(run, o) === null && !(o.use && (o.use.item || o.use.gold || o.use.insp || o.use.key))); const why = (run, ops) => ops.map(o => o.t + '：' + G.Event.why(run, o)).join('｜'); let nodes = 0;
    const one = {}; for (const b of G.all('biome')) one[b.tier] = one[b.tier] || b.id;
    for (const d of G.all('event')) {
      if (d.art && !G.art.has(d.art)) B('event', d.id, `沒有插圖「${d.art}」`); const N = Object.assign({ '': d }, d.nodes || {});
      for (const b of d.biome ? [].concat(d.biome) : Object.values(one)) { if (!G.has('biome', b)) { B('event', d.id, '生態域不存在：' + b); continue; } const run = poor(b); for (const k in N) { nodes++; const O = N[k].ops || []; try { if (!free(run, O).length) B('event', d.id + (k ? '.' + k : ''), '玩家一無所有時會卡住：' + why(run, O)); } catch (e) { B('event', d.id, e.message); } for (const o of O) { if (!o.t) B('event', d.id, '有選項缺少標籤 t'); if (!o.go && !(o.ok && o.bad)) B('event', d.id, `「${o.t}」缺少結果（go，或 ok 與 bad）`); if (o.check) { if (!G.STATS[o.check.s] && o.check.s !== 'luck') B('event', d.id, `「${o.t}」的檢定屬性不正確`); if (o.check.tag && !G.TAGS[o.check.tag]) B('event', d.id, `「${o.t}」的專長不存在：${o.check.tag}`); } if (o.req && o.req.cls && !G.has('class', o.req.cls)) B('event', d.id, `「${o.t}」的職業不存在`); if (o.req && o.req.item && !G.has('item', o.req.item)) B('event', d.id, `「${o.t}」的道具不存在`); } } }
    }
    const run = poor(one[1]); for (const t of G.all('trap')) if (!free(run, t.ops).length) B('trap', t.id, '會卡住：' + why(run, t.ops)); let ch = 0; for (const kind of ['wood', 'iron', 'gold', 'boss', 'bone', 'cursed', 'plain']) for (const st of [undefined, 'lock', 'trap', 'mimic', 'ok']) { let O; try { O = G.CHEST.ops(run, { k: 'chest', kind, st, id: 'q' }); } catch (e) { continue; } if (!O || !O.length) continue; ch++; if (!free(run, O).length) B('chest', kind + '/' + st, '會卡住：' + why(run, O)); }
    n['事件節點'] = nodes; n['寶箱狀態'] = ch; return { n, bad };
  };
  /* 連續三趟冒險的重複率：每次都清空紀錄重新開始，用真正的開局與結算流程 */
  window.repeats = function (trials) {
    const M = G.Meta, X = G.Explore, D = G.Dungeon, rng = new G.RNG('rep' + trials), CL = G.all('class').map(c => c.id), n = { ev: [0, 0], gr: [0, 0], map: [0, 0] };
    for (let t = 0; t < trials; t++) {
      M.wipe(); M.load(); const old = { ev: new Set(), gr: new Set(), map: new Set() };
      for (let r = 0; r < 3; r++) {
        const run = M.start({ party: rng.shuffle(CL.slice()).slice(0, 3), seed: `rep${t}_${r}`, asc: 0 }), now = { ev: [], gr: [], map: [] };
        for (let f = 0, B; f < 3 && (B = X.nextBiomes(run)); f++) { D.enterFloor(run, rng.pick(B)); const m = run.map; for (const e of m.ents) { if (e.ev) now.ev.push(e.ev); if (e.g) now.gr.push(e.g); } now.map.push(m.cells.map(c => c ? 1 : 0).join('') + m.ents.map(e => e.k + e.x + e.y).join()); }
        for (const k in now) { n[k][1] += now[k].length; n[k][0] += now[k].filter(x => old[k].has(x)).length; now[k].forEach(x => old[k].add(x)); } M.finish(run, r % 2 === 0);
      }
    }
    M.wipe(); M.load(); return Object.fromEntries(Object.entries(n).map(([k, [a, b]]) => [k, a / b]));
  };
})(globalThis.G);
