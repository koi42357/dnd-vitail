/* 給 relics.py 用：同一批隊伍與種子，每個試法各跑一趟，開局就帶著那件聖物。TRY 是要比較的試法，'' 是什麼都不帶 */
const hero = e => e.u && e.u.side === 'hero', T = C => C.tier, atk = f => ({ dmg(C, e) { if (hero(e) && !e.o.dot) e.add += f(C); } });
const cap = k => ({ damaged(C, e) { if (e.t.side === 'hero' && !e.o.dot) e.n = Math.min(e.n, Math.ceil(e.t.max * k)); } });
const bird = (a, b) => ({ crit(C, e) { if (hero(e)) for (const f of C.live()) C.damage(e.u, f, a + b * T(C), 'bolt', { dot: 1 }); } });
const cup = (min, to) => ({ dieRoll(C, e) { if (e.die.face < min && e.die.type !== 'polar') e.die.face = to; } });
/* draw 每回合多抽幾顆、ones 幾顆變成 1 點 */
const eye = (draw, ones) => ({ q_draw(C, e) { e.v += typeof draw === 'function' ? draw(C) : draw; }, roundStart(C) { for (let i = 0; i < ones; i++) { const L = C.dice.filter(d => C.usable(d) && !d.wasHeld && d.face !== 1 && !G.get('die', d.type).solid); if (L.length) C.setFace(C.rng.pick(L), 1); } } });
/* 名稱: [聖物編號, 換掉的 hooks]；只寫編號就是遊戲現在的數值 */
const TRY = {
  '': null,
  scale: ['p1_scale'], scale45: ['p1_scale', cap(.45)], scale55: ['p1_scale', cap(.55)],
  hollow: ['p2_hollow'], hollow246: ['p2_hollow', atk(C => 2 * T(C))], hollow345: ['p2_hollow', atk(C => 2 + T(C))], hollow234: ['p2_hollow', atk(C => 1 + T(C))],
  eye: ['p2_eye'], eye22: ['p2_eye', eye(2, 2)], eye11: ['p2_eye', eye(1, 1)], eye12: ['p2_eye', eye(1, 2)], eyeodd: ['p2_eye', eye(C => C.round % 2 ? 2 : 0, 1)], eyelate: ['p2_eye', eye(C => C.round > 1 ? 2 : 0, 1)],
  bird: ['thunderbird'], bird468: ['thunderbird', bird(2, 2)], bird579: ['thunderbird', bird(3, 2)],
  cup: ['loadedcup'], cup7: ['loadedcup', cup(7, 7)], cup9: ['loadedcup', cup(9, 9)], cupto12: ['loadedcup', cup(5, 12)], cupto15: ['loadedcup', cup(5, 15)], cupto20: ['loadedcup', cup(3, 20)],
  sixth: ['sixth'], nail: ['p2_nail'], crown: ['p2_crown']   // 其他稀有聖物，當作對照
};
await (async () => {
  if (LIST) return JSON.stringify(Object.keys(TRY).filter(Boolean));
  const make = G.newRun, CL = G.all('class').map(c => c.id), orig = {}, out = [], t0 = performance.now(); let now = null;
  G.newRun = o => { const run = make(o); if (now) G.Run.addRelic(run, now[0], 0); return run; };
  for (let i = 0; performance.now() - t0 < LIM; i++) {
    const s = SEED + W + '_' + i, p = new G.RNG('party' + s).sample(CL, 3);
    for (const k of ARMS) {
      for (const id in orig) G.get('relic', id).hooks = orig[id];
      now = TRY[k]; if (now) { const d = G.get('relic', now[0]); orig[now[0]] = orig[now[0]] || d.hooks; if (now[1]) d.hooks = now[1]; }
      out.push([k, Sim.walk(p, s, { noise: 30, whim: 45 }).win ? 1 : 0]); await new Promise(z => setTimeout(z));
    }
  }
  return JSON.stringify(out);
})()
