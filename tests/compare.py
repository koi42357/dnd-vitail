"""新舊兩版規則比對：同樣的種子，讓機器人各跑好幾趟完整冒險，逐場比較每個事件、勝負、回合數、剩餘生命與亂數狀態。
只改操作、介面或演出時，結果應該是「不同 0」。刻意調整規則或數值時，用它確認影響到哪裡。

用法（在專案根目錄）：
  python tests/compare.py                 48 趟，約 660 場戰鬥
  --runs 144     跑多一點
  --jobs 1       一次只用一個分頁，電腦比較不會卡（預設 4）
  --skip fighter 隊裡有這個職業的那幾趟不跑（改了某個英雄，確認其他人沒有跟著變）
  --base 名稱    和 tests/baseline/ 裡的哪一版比（預設 v1.0.1）
有任何不同時，結束代碼是 1。"""
import asyncio, json, pathlib, sys, time
HERE = pathlib.Path(__file__).resolve().parent; sys.path.insert(0, str(HERE.parent / 'tools')); import cdp


async def tab(sem, page, js):
    import urllib.request, websockets
    async with sem:
        t = json.loads(urllib.request.urlopen(urllib.request.Request(f'http://127.0.0.1:{cdp.PORT}/json/new?about:blank', method='PUT')).read())
        try:
            async with websockets.connect(t['webSocketDebuggerUrl'], max_size=None, origin=None, ping_interval=None) as ws:
                p = cdp.Page(ws); await p.send('Inspector.enable'); await p.send('Page.enable'); await p.send('Runtime.enable'); await p.send('Page.navigate', url=cdp.to_url(page))
                while not p.loaded.is_set(): await p.pump(.05)
                r = await p.js(js, 1800); bad = [l for l in p.logs if 'EXCEPTION' in l]
                if bad or str(r).startswith('JS ERROR'): raise SystemExit(f'{page} 執行失敗：{(bad or [r])[0][:600]}')
                return json.loads(r)
        finally:
            try: urllib.request.urlopen(f"http://127.0.0.1:{cdp.PORT}/json/close/{t['id']}").read()
            except Exception: pass


async def main():
    sys.stdout.reconfigure(encoding='utf-8'); a = sys.argv[1:]; n, jobs, base, skip = int(cdp.opt(a, '--runs', '48')), int(cdp.opt(a, '--jobs', '4')), cdp.opt(a, '--base', 'v1.0.1'), cdp.opt(a, '--skip', '')
    if not (HERE / 'baseline' / base / 'src/manifest.js').exists(): raise SystemExit('沒有這個基準：tests/baseline/' + base)
    cdp.start(); t0 = time.time(); sem = asyncio.Semaphore(jobs); parts = max(1, (jobs + 1) // 2); roots = (f'baseline/{base}/', '../')
    R = await asyncio.gather(*[tab(sem, 'tests/compare.html?root=' + r, f'await go({n},{k},{parts},{json.dumps(skip)})') for r in roots for k in range(parts)])
    old, new = ({r[0]: r for part in R[i * parts:(i + 1) * parts] for r in part} for i in (0, 1)); fights = events = 0; bad = []
    for i in sorted(old):
        x, y = old[i], new[i]; events += sum(f[0] for f in x[3]); fights += len(x[3])
        k = next((k for k, (p, q) in enumerate(zip(x[3], y[3])) if p != q), None)
        if k is not None: bad.append(f'第 {i} 趟（{x[1]}）第 {k + 1} 場開始不同：舊 {x[3][k]}　新 {y[3][k]}')
        elif x[2] != y[2] or len(x[3]) != len(y[3]): bad.append(f'第 {i} 趟（{x[1]}）結局不同：舊 {x[2]}　新 {y[2]}')
    print(f"和 {base} 比對：{len(old)} 趟、{fights} 場戰鬥、{events} 個事件，不同 {len(bad)}（{time.time() - t0:.0f} 秒）"); [print('  ', b) for b in bad[:10]]
    w = sum(r[2] == 'win' for r in old.values()); print(f'舊版結局：通關 {w}、失敗 {len(old) - w}'); return 1 if bad else 0


if __name__ == '__main__': sys.exit(asyncio.run(main()))
