"""每一招都實際播一遍，量同時有幾顆粒子、每一格畫面要算多久，列出最吃重的幾招；播放途中出錯也會列出來。

用法（在專案根目錄）：python tests/capture/perf.py [--part 1/3]
--part 只跑其中一份（全部約 114 招，可以分幾次跑）。數字會受顯示卡影響，沒有顯示卡的環境只看粒子數與有沒有出錯就好。"""
import asyncio, json, pathlib, sys
ROOT = pathlib.Path(__file__).resolve().parents[2]; sys.path.insert(0, str(ROOT / 'tools')); import cdp
JS = """await ready; await (async () => { const out = [], ids = G.all('skill').filter(d => d.vs || d.auto).map(d => d.id).concat(G.all('monster').flatMap(m => Object.entries(m.moves).filter(([k, v]) => v.d).map(([k]) => m.id + '.' + k)));
  G.gfx.resize(1920, 1080);
  for (const id of ids.filter((x, i) => i % PARTS === PART)) { let r; try { r = make(id, 'crit'); } catch (e) { out.push([id, 'ERR ' + e.message]); continue; } if (!r) { out.push([id, 'none']); continue; }
    const b = new G.Battle3D(); b.setup(r.C, r.run, {}); for (let i = 0; i < 10; i++) b.update(.016); let mp = 0, sum = 0, mx = 0, n = 0, done = false; b.play(r.E).then(() => done = true);
    for (let t = 0; t < 3.2 && !done; t += 1 / 60) { const t0 = performance.now(); b.update(1 / 60); await tick(); b.render(); G.gfx.gl.finish(); const d = performance.now() - t0; sum += d; n++; mx = Math.max(mx, d); mp = Math.max(mp, b.fx.ps.length); }
    out.push([id, mp, +(sum / n).toFixed(1), +mx.toFixed(1), done ? 1 : 0]); }
  return JSON.stringify([out, errs]); })()"""


async def main():
    sys.stdout.reconfigure(encoding='utf-8'); a = sys.argv[1:]; k, n = map(int, cdp.opt(a, '--part', '1/1').split('/')); cdp.start()
    r = await cdp.with_page(lambda p: p.js(JS.replace('PARTS', str(n)).replace('PART', str(k - 1)), 1800), 'tools/strikes.html?s=f_slash&n=1', 300, 200)
    if str(r).startswith('JS ERROR'): raise SystemExit(r)
    out, errs = json.loads(r); bad = [x for x in out if isinstance(x[1], str)]; ok = [x for x in out if not isinstance(x[1], str)]
    print(f'{len(out)} 招播完，錯誤 {len(errs)}、播不出來 {len(bad)}　平均每格 {sum(x[2] for x in ok) / max(1, len(ok)):.1f} 毫秒'); [print('  ', x) for x in bad + errs]
    print('粒子最多：' + '　'.join(f'{x[0]} {x[1]}' for x in sorted(ok, key=lambda x: -x[1])[:8])); print('最久的一格（毫秒）：' + '　'.join(f'{x[0]} {x[3]}' for x in sorted(ok, key=lambda x: -x[3])[:8])); return 1 if bad or errs else 0


sys.exit(asyncio.run(main()))
