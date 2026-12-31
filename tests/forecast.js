/* 畫面上寫多少就打多少：隨機的隊伍、聖物、燈火打很多場，出手前記下預覽，出手後和實際的傷害比。
   敵人頭上的數字每一下都要一樣；英雄的不能超出預覽的範圍。DOM 那段讀的是畫面上真的寫出來的字 */
window.FC = {
  out: [], say(n, v, d) { this.out.push((v ? 'OK ' : 'NG ') + n + (v || d == null ? '' : '：' + d)); }, done() { const o = this.out; this.out = []; return o.join('\n'); },
  /* 第 i 場的隊伍和敵人：每四場一場首領、一場菁英 */
  fight(i, seed) {
    const R = new G.RNG(seed + i), run = Sim.party(R.sample(G.all('class').map(c => c.id), 3), R.int(1, 16), seed + i); run.biome = R.pick(G.Explore.BIO[run.floor]); run.light = R.int(5, 100); for (let k = R.int(1, 8); k--;) Sim.relic(run, R); run.floorFights = 2;
    const b = G.Run.makeBattle(run, R, i % 4 === 0 ? { boss: G.Explore.BOSS[run.biome] } : { elite: i % 4 === 1 }), C = new G.Combat(run, b.group, { rng: new G.RNG('b' + seed + i), tier: b.tier, pow: b.pow, dark: G.Run.dark(run) }).start(); C.take(); return { R, C };
  },
  /* 一半照機器人，一半亂選，才會用到各種招式 */
  pick(R, C) {
    if (R.chance(.5)) return G.Bot.best(C, {}); const A = []; for (const h of C.up()) h.skills.forEach((s, si) => { if (C.why(h, s)) return; const D = s.def.die === 0 && s.def.target !== 'die' ? [null] : C.dice.filter(d => C.dieOk(h, s, d)), T = ['foe', 'ally', 'other'].includes(s.def.target) ? C.targets(h, s) : [null]; for (const d of D) for (const t of T) A.push({ t: 'act', h: h.uid, si, die: d && d.id, tid: t && t.uid }); }); return A.length ? R.pick(A) : null;
  },
  /* 真的打下來的：{ 敵人: { 英雄: [每一下] } } */
  blows(evs) { const S = {}; for (const e of evs) { if (e.t === 'round') break; if (e.t === 'dmg' && e.K && e.K.foe) { const q = S[e.src] = S[e.src] || {}; (q[e.tg] = q[e.tg] || []).push(e.n + (e.bl || 0)); } } return S; },
  rules(from, to) {
    const bad = [], over = [], rea = [], seen = new Set(), used = new Set(); let foes = 0, hits = 0, acts = 0; const J = JSON.stringify;
    for (let i = from; i < to; i++) {
      const { R, C } = this.fight(i, 'fc'); while (C.phase !== 'over' && C.round < 16) {
        for (let g = 0; g < 14 && C.phase === 'player'; g++) {
          const a = this.pick(R, C); if (!a) break; if (a.t !== 'act') { G.Bot.do(C, a); C.take(); continue; }
          const h = C.get(a.h), s = h.skills[a.si], d = C.dice.find(x => x.id === a.die), L = !(s.def.vs || s.def.auto) ? [] : s.def.target === 'foe' || !s.def.target ? [C.get(a.tid)] : s.def.target === 'foes' ? C.targets(h, s) : [], rs = C.rng.s, P = L.map(f => [f, C.preview(h, a.si, d, f)]); if (C.rng.s !== rs) over.push('預覽動到亂數 ' + s.id);
          C.act(h, a.si, a.die, a.tid); const n = {}, E1 = C.take(), late = E1.some(e => e.t === 'summon'); /* 打到一半有新的敵人跑出來，後面幾下可能改打牠，下限就不算 */ for (const e of E1) if (e.t === 'dmg' && e.K && !e.K.foe) n[e.tg] = (n[e.tg] || 0) + e.n + (e.bl || 0);
          for (const [f, p] of P) if (p.max != null) { const v = n[f.uid] || 0; acts++; used.add(s.id); if (v > p.max || (v < p.min && !f.dead && !late)) over.push(`${s.def.name} 預覽 ${p.min}–${p.max} 實際 ${v}`); }
        }
        if (C.phase !== 'player') break; const rs = C.rng.s, T = C.foresee(), want = {}, h0 = C.up().find(h => h.mem.rea), see = h0 && C.reactSee(h0, h0.mem.rea); for (const f of C.live()) { const I = C.intentInfo(f, T); if (I && f.intent.m.d && !I.idle) for (const t of I.tg) { foes++; seen.add(f.def.id); const q = want[f.uid] = want[f.uid] || {}; (q[t.id] = q[t.id] || []).push(...t.list); } } if (C.rng.s !== rs) bad.push('預告動到亂數');
        C.endTurn(); const E = C.take(), real = this.blows(E); if (h0) { const k = E.findIndex(e => e.t === 'round'), n = E.slice(0, k < 0 ? E.length : k).filter(e => e.t === 'react' && e.u === h0.uid).length; if (n !== see.n) rea.push(see.n + '→' + n); }
        for (const u of new Set(Object.keys(want).concat(Object.keys(real)))) for (const t of new Set(Object.keys(want[u] || {}).concat(Object.keys(real[u] || {})))) { const w = (want[u] || {})[t] || [], r = (real[u] || {})[t] || []; hits += r.length; /* 沒打中的那一下寫 0，實際上沒有傷害事件 */ if (J(w.filter(x => x)) !== J(r.filter(x => x))) bad.push(`${C.get(u).name} 寫 ${w} 實際 ${r}`); }
      }
    }
    this.say(`敵人頭上的數字和打下來的每一下都一樣（${foes} 個目標、${hits} 下、${seen.size} 種敵人）`, !bad.length && hits > 60, `${bad.length} 個不同：${bad.slice(0, 5).join('；')}`); this.say(`英雄的傷害都在預覽範圍內（${acts} 次、${used.size} 種招式）`, !over.length && acts > 300, `${over.length} 次超出：${over.slice(0, 5).join('；')}`); this.say('應對會觸發幾次，寫的和實際一樣', !rea.length, rea.slice(0, 5).join('；')); return this.done();
  },
  /* 畫面上寫的字。做完每一步都重讀一次，所以改了狀態、換了目標卻沒更新也抓得到 */
  async dom(party, foes, o) {
    await T.battle(Object.assign({ party, foes, seed: 'fd', lvl: 6, floor: 2, biome: 'frost' }, o)); await T.wait(300); const B = G.app.bt, C = B.C, R = new G.RNG('fd' + party), bad = []; let n = 0; const num = s => (s = s.trim(), /^[\d+×]+$/.test(s) ? s.split('+').reduce((a, x) => { const [p, k] = x.split('×'); return a + p * (k || 1); }, 0) : 0);
    for (let r = 0; r < 5 && C.phase === 'player'; r++) {
      for (let g = 0; g < 3; g++) { const a = this.pick(R, C); if (!a) break; G.Bot.do(C, a); await B.flow(); if (C.phase !== 'player') break; } if (C.phase !== 'player') break;
      const want = {}, inc = {}; for (const f of C.live()) { const top = B.u.get(f.uid).top; if (!f.intent || !f.intent.m.d || top.classList.contains('idle')) continue; want[f.uid] = [...top.querySelectorAll('.tg > b')].reduce((s, e) => s + num(e.textContent), 0); } for (const h of C.up()) inc[h.uid] = B.u.get(h.uid).inc;
      C.endTurn(); const E = C.take(), S = this.blows(E), got = {}; for (const u in S) { let s = 0; for (const t in S[u]) { const v = G.sum(S[u][t]); s += v; got[t] = (got[t] || 0) + v; } if (s !== (want[u] || 0)) bad.push(`第 ${r + 1} 回合 ${C.get(u).name} 寫 ${want[u]} 實際 ${s}`); delete want[u]; n++; } for (const u in want) if (want[u]) bad.push(`${C.get(u).name} 寫 ${want[u]} 但沒有打`); for (const t in inc) if (inc[t] !== (got[t] || 0)) bad.push(`${C.get(t).name} 頭上算 ${inc[t]} 實際 ${got[t] || 0}`); await B.flow(E);
    }
    this.say(`畫面上寫的和實際一樣：${party}（敵人出手 ${n} 次）`, !bad.length && n > 1, bad.slice(0, 5).join('；')); return this.done();
  }
};
await T.rdy; for (const s of ['sim.js', 'walk.js']) await new Promise((r, j) => document.head.append(Object.assign(document.createElement('script'), { src: s, onload: r, onerror: j }))); WARP.play(); G.Meta.d.tips = { battle: 1, delve: 1 }; 'OK 準備好了'
