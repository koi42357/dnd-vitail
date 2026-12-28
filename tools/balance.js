/* 由 balance.py 載入：在時限內反覆跑整趟冒險。W＝第幾份、SETTINGS 與 LIM 由 Python 帶入 */
await (async () => {
  const t0 = performance.now(), NL = G.all('node').filter(x => x.ring).sort((a, b) => a.cost - b.cost), PK = NL.map(x => x.pack).filter(Boolean);
  const meta = k => k === 'all' ? NL.map(x => x.id) : k === 'half' ? NL.slice(0, NL.length / 2).map(x => x.id) : [];
  const keep = ['win', 'f', 'k', 'p', 'sub', 'lvl', 'steps', 'relics', 'dead', 'shards', 'falls', 'biomes', 'log', 'err'], out = SETTINGS.map(s => [s.name, []]);
  for (let i = 0; performance.now() - t0 < LIM; i++) { const k = i % SETTINGS.length, s = SETTINGS[k]; const r = Sim.walks(1, { seed: SEED + Math.floor(i / SETTINGS.length), noise: s.noise, whim: s.whim, asc: s.asc, meta: meta(s.meta), packs: s.meta === 'none' ? [] : PK }, W)[0], o = {}; for (const q of keep) if (r[q] !== undefined) o[q] = r[q]; out[k][1].push(o); await new Promise(z => setTimeout(z)); /* 讓瀏覽器有空歸還記憶體，不然跑久了分頁會被系統關掉 */ }
  return JSON.stringify(out);
})()
