"""聖物強弱：同一批隊伍與種子，開局就帶一件聖物，和什麼都不帶比通關率（一般玩家、刻度 0）。試改的數值寫在 relics.js 的 TRY。
用法（在專案根目錄）：
  python tools/relics.py                     列出有哪些試法
  python tools/relics.py scale,scale55,cup   比較這幾個，每種約需 250 趟，誤差才會在正負 4 個百分點以內
  其他：--seed 種子　--sec 每份跑幾秒（預設 60）　--rounds 跑幾批累加（預設 1）　--n 份數（預設 4）"""
import sys, json, collections, math, os
import psim_core
HERE = os.path.dirname(os.path.abspath(__file__)); a = sys.argv[1:]; opt = lambda k, d: a[a.index(k) + 1] if k in a else d
src = open(os.path.join(HERE, 'relics.js'), encoding='utf-8').read(); job = os.path.join(HERE, '_job.js'); seed, n = opt('--seed', 'a'), opt('--n', '4')


def go(arms, sec, s):
    try:
        open(job, 'w', encoding='utf-8').write(f'const LIST={"false" if arms else "true"}, ARMS={json.dumps([""] + arms)}, SEED={json.dumps(s)}, LIM={sec * 1000};\n' + src)
        return psim_core.run([job, '--n', n if arms else '1'])
    finally:
        if os.path.exists(job): os.remove(job)


if not a or a[0].startswith('--'): print(__doc__); print('試法：' + '、'.join(go([], 1, ''))); sys.exit()
g = collections.defaultdict(list)
for r in range(int(opt('--rounds', '1'))):
    for k, w in go(a[0].split(','), int(opt('--sec', '60')), f'{seed}{r}.'): g[k].append(w)
base = sum(g['']) / len(g['']); se = lambda v: (lambda p: p * (1 - p) / len(v))(sum(v) / len(v))
for k, v in g.items(): p = sum(v) / len(v); print(f"{k or '不帶':10} {len(v)} 趟　通關 {p:.0%}" + (f"　{100 * (p - base):+.0f} ±{100 * math.sqrt(se(v) + se(g[''])):.0f}" if k else ''))
