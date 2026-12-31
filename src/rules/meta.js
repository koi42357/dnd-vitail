/* 局外成長：玫瑰花窗、異界刻度、每日試煉、誓言（成就）、圖鑑與存檔 */
(function (G) {
  'use strict';
  const KEY = 'vitrail.meta', RUN = 'vitrail.run'; const mem = {};
  const LS = { get(k) { try { return root.localStorage.getItem(k); } catch (e) { return mem[k] || null; } }, set(k, v) { mem[k] = v; try { root.localStorage.setItem(k, v); } catch (e) { } }, del(k) { delete mem[k]; try { root.localStorage.removeItem(k); } catch (e) { } } }; const root = typeof globalThis !== 'undefined' ? globalThis : window;
  const fresh = () => ({ v: 1, shards: 0, total: 0, nodes: [], asc: 0, runs: 0, wins: 0, feats: {}, codex: { monster: {}, relic: {}, die: {}, event: {}, item: {}, ending: {} }, letters: 0, recent: [], classes: {}, keeper: 0, said: {}, tips: {}, daily: {}, last: null, set: { music: .6, sfx: .8, amb: .6, speed: 1, shake: 1, text: 1, quality: 'auto', bark: 1, bright: 1 } });
  const M = G.Meta = {
    d: fresh(), fresh,
    load() { try { const s = LS.get(KEY); if (s) { const o = JSON.parse(s), f = fresh(); M.d = Object.assign(f, o, { codex: Object.assign(f.codex, o.codex), set: Object.assign(f.set, o.set) }); } } catch (e) { M.d = fresh(); } return M.d; },
    save() { LS.set(KEY, JSON.stringify(M.d)); M.touch(); }, wipe() { M.d = fresh(); LS.del(RUN); M.save(); },
    /* 給雲端存檔用：touch 在每次存檔後呼叫；raw／adopt 取出與換上整份存檔 */
    store: LS, touch() { }, raw: () => ({ m: JSON.stringify(M.d), r: LS.get(RUN) || '' }),
    adopt(m, r) { try { const o = JSON.parse(m); if (!o.nodes || !o.codex) return false; if (r) JSON.parse(r); M.d = o; LS.set(KEY, m); M.load(); if (r) LS.set(RUN, r); else LS.del(RUN); return true; } catch (e) { return false; } },
    saveRun(run) { if (run) { LS.set(RUN, JSON.stringify(run)); M.touch(); } }, peekRun() { try { const s = LS.get(RUN), r = s && JSON.parse(s); return r && r.v === 2 && !r.over ? r : null; } catch (e) { return null; } }, loadRun() { const r = M.peekRun(); if (!r || M.missing(r).length) return null; G.Run.clampHp(r); /* 生命上限可能在更新後變低 */ return r; }, dropRun() { LS.del(RUN); M.touch(); },
    /* 這趟冒險用到、目前卻沒有載入的內容（例如拿掉了擴充包、或改了編號）。空陣列才能繼續；存檔本身會留著，內容裝回來就能接著玩 */
    missing(run) {
      const bad = [], ck = (k, v) => { if (v && !G.has(k, v)) bad.push(k + ':' + v); }, all = (k, L) => (L || []).forEach(x => ck(k, x && typeof x === 'object' ? x.id || x.type : x)); const pack = s => { if (s) { all('relic', s.relics); all('die', s.dice); all('item', s.items); } };
      for (const h of run.party) { ck('class', h.cls); ck('subclass', h.sub); all('skill', h.skills); all('talent', h.talents); all('relic', h.items); } pack(run); all('curse', run.curses); ck('biome', run.biome);
      for (const e of (run.map && run.map.ents) || []) { ck('event', e.ev); ck('group', e.g); if (e.k === 'trap') ck('trap', e.kind); pack(e.stock); }
      for (const t of run.tasks || []) { if (t.t === 'item') ck('item', t.id); if (t.t === 'relic') all('relic', t.ids); if (t.t === 'dice') all('die', t.ids); if (t.t === 'fight') ck('group', t.gid); if (t.b) all('monster', t.b.group); } return bad;
    },
    /* ---------- 玫瑰花窗 ---------- */
    has: id => M.d.nodes.includes(id), nodes: () => G.all('node').filter(n => !n.mut), unlocked(cls) { const c = G.get('class', cls); return !c.locked || M.nodes().some(n => n.unlock === cls && M.has(n.id)); },
    /* 相鄰：外環的玻璃片需要內環至少一片相鄰的已經點亮 */
    parents(n) { if (n.ring === 1) return []; const RN = [0, 8, 12, 16], a = (n.slot + .5) / RN[n.ring]; return M.nodes().filter(p => p.ring === n.ring - 1 && Math.abs(((p.slot + .5) / RN[p.ring] - a + 1.5) % 1 - .5) < .5 / RN[n.ring] + .5 / RN[p.ring] - .001); },
    open(n) { const p = M.parents(n); return !p.length || p.some(x => M.has(x.id)); }, can: n => !M.has(n.id) && M.open(n) && M.d.shards >= n.cost,
    buy(id) { const n = G.get('node', id); if (!M.can(n)) return false; M.d.shards -= n.cost; M.d.nodes.push(id); M.save(); return true; }, /* 花窗拼完了：碎片沒有地方用，所以哪裡都不再給 */ whole: () => M.nodes().every(n => M.has(n.id)), gain: f => M.whole() ? 0 : f.n, packs: () => M.nodes().filter(n => n.pack && M.has(n.id)).map(n => n.pack),
    /* ---------- 開始一趟 ---------- */
    recent() { const ev = {}, gr = {}, wo = {}; /* 事件與編隊 id → 幾趟之前遇過 */ M.d.recent.forEach((r, i) => { for (const e of r.events) if (!ev[e]) ev[e] = i + 1; for (const g of r.groups) if (!gr[g]) gr[g] = i + 1; for (const w of r.woes || []) if (!wo[w]) wo[w] = i + 1; }); return { events: ev, groups: gr, woes: wo, path: M.d.recent[0] ? M.d.recent[0].path : [] }; },
    start(o) { const ids = o.daily ? (o.muts || []) : M.d.nodes.concat(o.muts || []); const run = G.newRun({ party: o.party, seed: o.seed, asc: o.asc || 0, daily: o.daily || null, meta: ids, packs: o.daily ? G.PACKS.map(p => p.id) : M.packs() }); run.recent = o.daily || o.custom ? { events: {}, groups: {}, path: [] } : M.recent(); /* 每日試煉與指定種子：同一個種子，誰來玩都一樣 */ run.story = M.d.letters; run.whole = !o.daily && M.whole() ? 1 : 0; run.muts = o.muts || []; run.custom = o.custom ? 1 : 0; return run; },
    today(d) { d = d || new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); },
    daily(day) { day = day || M.today(); const r = new G.RNG('daily:' + day), cl = G.all('class').map(c => c.id); return { day, seed: 'D' + day, party: M.order(r.sample(cl, 3)), muts: r.sample(G.all('node').filter(n => n.mut).map(n => n.id), 2) }; },
    order: L => L.slice().sort((a, b) => (G.get('class', b).front || 0) - (G.get('class', a).front || 0)),
    /* ---------- 結算 ---------- */
    score(run, win) { const S = run.stats, L = []; const add = (n, v) => { v = Math.round(v); if (v) L.push([n, v]); }; add('走過的路', S.cells * .22); add('擊敗的怪物', S.kills * .9); add('菁英', S.elites * 6); add('首領', S.bosses * 16); add('寶箱與事件', S.chests * 1.2 + S.events * 1.2); add('完全探索', (S.full || 0) * 10); add('途中尋得的碎片', run.shards); if (win) add('聖窗重光', 45); const base = G.sum(L.map(x => x[1])); if (run.asc) add('異界刻度 ' + run.asc, base * .08 * run.asc); if (M.has('r3_shard') && !run.daily && !M.whole()) add('回收的邊角料', base * .2); return { list: L, total: G.sum(L.map(x => x[1])) }; },
    finish(run, win) {
      const D = M.d, res = M.score(run, win), first = !run.settled; if (!first) return run.settled; run.over = win ? 'win' : 'dead'; D.runs++; if (win) D.wins++; res.win = win; res.whole = M.whole(); res.feats = []; res.unlock = []; const c = D.codex; const inc = (k, id, n) => { c[k][id] = (c[k][id] || 0) + (n || 1); };
      for (const h of run.party) { const q = D.classes[h.cls] = D.classes[h.cls] || { runs: 0, wins: 0, asc: -1, exp: 0 }; q.runs++; q.exp = (q.exp || 0) + S0(run); if (win) { q.wins++; q.asc = Math.max(q.asc, run.asc); } } for (const id of run.relics.map(r => r.id).concat(...run.party.map(h => h.items))) inc('relic', id); for (const d of run.dice) inc('die', d.type); for (const e of run.seen.evDone || []) inc('event', e);
      if (run.flags.letter) D.letters = Math.max(D.letters, run.story || 0); if (win) { inc('ending', run.biome); if (!run.daily && run.asc >= D.asc && D.asc < 10) { D.asc = Math.min(10, run.asc + 1); res.unlock.push(['異界刻度 ' + D.asc, G.ASC[D.asc]]); } } D.recent.unshift({ events: run.seen.events.slice(), groups: run.seen.groups.slice(), path: run.path.slice(), woes: (run.woes || []).slice() }); D.recent.length = Math.min(3, D.recent.length);
      if (run.daily) { const v = res.total * 10 + (win ? 500 : 0); const o = D.daily[run.daily]; if (!o || o < v) D.daily[run.daily] = v; res.daily = v; }
      for (const f of G.all('feat')) if (!D.feats[f.id] && f.at !== 'live' && M.safe(() => f.test(run, win, D))) M.feat(f.id, res); for (const id of run.feats || []) { const f = G.get('feat', id); res.feats.push(f); res.total += 0; }
      if (!res.whole) { D.shards += res.total; D.total += res.total; } D.last = { win, floor: run.floor, party: run.party.map(h => h.cls), path: run.path.slice(), by: run.killer || null, dim: run.dim }; run.settled = res; M.dropRun(); M.save(); return res;
    },
    safe(f) { try { return f(); } catch (e) { return false; } },
    /* 達成誓言：立即獲得碎片 */
    feat(id, res) { const D = M.d, f = G.get('feat', id); if (D.feats[id]) return false; D.feats[id] = 1; const n = M.gain(f); D.shards += n; D.total += n; if (res) res.feats.push(f); return true; },
    live(run, id) { if (M.feat(id)) { (run.feats = run.feats || []).push(id); M.save(); return G.get('feat', id); } return null; },
    see(k, id) { const c = M.d.codex[k]; if (!c[id]) { c[id] = 1; return true; } c[id]++; return false; },
    rank(cls) { const e = (M.d.classes[cls] || {}).exp || 0; let r = 0; for (const n of [4, 12, 26, 46]) if (e >= n) r++; return r; }, RANKS: ['初醒', '見習', '行者', '守窗', '聖像']
  };
  const S0 = run => run.stats.bosses * 3 + run.stats.elites + 1;
  /* 異界刻度：逐級疊加（實際效果散見各規則，以 run.asc 判斷） */
  const B = G.BAL.asc, pc = x => Math.round(x * 100) + '%';
  G.ASC = [null, B.light ? `進入新樓層時，燈火只恢復 ${B.light} 點。` : '進入新樓層時，燈火不再恢復。', `敵人生命 +${pc(B.hp2)}。`, `敵人傷害 +${pc(B.dmg3)}。`, '每下一層之前，從兩種麻煩裡挑一種帶進去。', '敵人命中 +1，更常出現帶有詞綴的敵人。', `起始金幣減半，商店價格 +${pc(B.price)}。`, `敵人生命再 +${pc(B.hp7)}。`, `骰袋多${['', '一', '兩', '三'][B.cracked]}顆裂紋骰。`, `敵人傷害再 +${pc(B.dmg9)}。`, '營地恢復量減少；首領更快進入第二階段。'];
  G.PACKS = [{ id: 'dice1', name: '骰子包・窯變' }, { id: 'dice2', name: '骰子包・星落' }, { id: 'relic1', name: '聖物包・百獸遺產' }, { id: 'relic2', name: '聖物包・無光遺物' }, { id: 'ev1', name: '事件包・迴廊傳聞' }, { id: 'ev2', name: '事件包・窗影軼聞' }];
})(globalThis.G);
