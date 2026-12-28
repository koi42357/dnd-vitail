"""平衡報告：用多個分頁平行跑幾百趟完整冒險，列出職業、子職業、首領與每一組編隊的強弱。
用法（在 vitrail 目錄）：
  python tools/balance.py                     刻度 0：高手與一般玩家（約 50 秒）
  python tools/balance.py --curve             深淵刻度 0／5／10 的難度曲線（含局外成長）
  python tools/balance.py --asc 6 --meta all  指定刻度與局外成長（none／half／all）
  其他：--seed 種子　--sec 每份跑幾秒（預設 46）　--n 份數（預設 7，請勿超過處理器核心數減一）
        --pre 檔案.js　模擬前先執行的程式，用來試改數值，例如 G.BAL.dmg[3] = 3.2
        --bot ahead   改用會多想一步的機器人（tools/bot-ahead.js）：會先改骰子再出手，較接近真人，約慢三倍
        --mods example　把 mods/example.js 也算進去（多個用逗號分開）"""
import sys, json, collections, math, os
import psim_core
HERE = os.path.dirname(os.path.abspath(__file__)); a = sys.argv[1:]; opt = lambda k, d: a[a.index(k) + 1] if k in a else d
seed, n, sec, asc, meta = opt('--seed', 'a'), opt('--n', '7'), int(opt('--sec', '46')), int(opt('--asc', '0')), opt('--meta', 'none')
PRO, AVG = dict(noise=0, whim=0), dict(noise=30, whim=45)
SETS = [dict(name='高手', asc=asc, meta=meta, **PRO), dict(name='一般', asc=asc, meta=meta, **AVG)]
if '--curve' in a: SETS = [dict(name=f'{w}・刻度 {k}・局外 {m}', asc=k, meta=m, **t) for w, t in (('高手', PRO), ('一般', AVG)) for k, m in ((0, 'none'), (0, 'all'), (5, 'all'), (10, 'all'))]
pre = open(opt('--pre', ''), encoding='utf-8').read() + '\n;' if '--pre' in a else ''
if opt('--bot', '') == 'ahead': pre += open(os.path.join(HERE, 'bot-ahead.js'), encoding='utf-8').read() + '\n;'
job = os.path.join(HERE, '_job.js')
try:
    open(job, 'w', encoding='utf-8').write(pre + f'const SETTINGS = {json.dumps(SETS, ensure_ascii=False)}, SEED = {json.dumps(seed)}, LIM = {sec * 1000};\n' + open(os.path.join(HERE, 'balance.js'), encoding='utf-8').read())
    R = psim_core.run([job, '--n', n, '--mods', opt('--mods', '')])
finally:
    if os.path.exists(job): os.remove(job)
S = collections.OrderedDict((s['name'], []) for s in SETS)
for k, rows in R: S[k] += rows
avg = lambda L: sum(L) / max(1, len(L)); se = lambda p, m: math.sqrt(max(p * (1 - p), .01) / max(1, m)); KIND = dict(n='一般', e='菁英', b='首領')
def table(title, g, key=None): print(f'  {title}', '　'.join(f"{k} {avg(v):.2f}({len(v)})" for k, v in sorted(g.items(), key=lambda t: -avg(t[1]))))
allf = collections.defaultdict(lambda: collections.defaultdict(list))
for name, L in S.items():
    err = [r for r in L if 'err' in r]; ok = [r for r in L if 'err' not in r]
    if err: print('錯誤', len(err), collections.Counter(e['err'][:300] for e in err).most_common(3))
    if not ok: continue
    w = avg([r['win'] for r in ok]); print(f"\n=== {name}：{len(ok)} 趟　通關率 {w:.2f}±{se(w, len(ok)):.2f}　等級 {avg([r['lvl'] for r in ok]):.1f}　聖物 {avg([r['relics'] for r in ok]):.1f}　倒下 {avg([r['falls'] for r in ok]):.1f}　碎片 {avg([r['shards'] for r in ok]):.0f}")
    N = collections.Counter(f for r in ok for f in range(1, r['f'] + 1)); d = collections.Counter((r['f'], r['k']) for r in ok if not r['win']); print('  敗在', '　'.join(f"{f}層{KIND.get(k, k)} {c / N[f]:.0%}" for (f, k), c in sorted(d.items())))
    g = collections.defaultdict(list)
    for r in ok:
        for l in r['log']: g[(l[0], l[1])].append(l); allf[(l[0], l[1])][l[7]].append(l)
    print('  戰況', '｜'.join(f"{k[0]}層{KIND[k[1]]} 損血 {avg([l[3] - l[4] for l in v]):.2f}・{avg([l[5] for l in v]):.1f} 回合・敗 {avg([l[4] == 0 for l in v]):.1%}" for k, v in sorted(g.items())))
    if '--curve' in a: continue
    c, s = collections.defaultdict(list), collections.defaultdict(list)
    for r in ok:
        for i, x in enumerate(r['p']):
            c[x].append(r['win'])
            if r['sub'][i]: s[r['sub'][i]].append(r['win'])
    table('職業', c); table('子職業', s)
if '--curve' not in a:
    for k, g in sorted(allf.items()):
        print(f'\n--- 第 {k[0]} 層{KIND[k[1]]}（平均損血／敗率／回合／場數）')
        print('  ' + '　'.join(f"{m} {l:.2f}/{f:.0%}/{t:.1f}/{z}" for m, l, f, t, z in sorted(((m, avg([x[3] - x[4] for x in v]), avg([x[4] == 0 for x in v]), avg([x[5] for x in v]), len(v)) for m, v in g.items()), key=lambda t: -t[1])))
