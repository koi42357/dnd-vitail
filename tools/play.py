"""模擬遊戲用的入口：固定種子、控制時間、自動遊玩、跳關、不畫圖。給開發測試用，玩家看不到，也不會打包進遊戲。

  python tools/play.py fast  --seed a --n 100          只跑規則，一趟不到一秒：看通關率、死在哪裡
  python tools/play.py auto  --seed a --at 2-boss      真的點介面玩，但不畫圖：找錯誤、卡住、版面超出
  python tools/play.py shot  --seed a --at 2-boss --t 0,1500,4000   跳到那裡，在指定的時刻截圖

共用選項
  --seed 種子      同一個種子，結果（連對白與演出）每次都一樣
  --party 職業,職業,職業    fast 不寫就每趟隨機抽三人
  --asc 刻度       難度刻度
  --woe 編號       每一層都帶這種麻煩（content/woes.js），刻度 4 以上才有
  --mods 名稱      加上 mods/ 裡的模組
  --jobs 分頁數    同時跑幾個，只影響快慢，不影響結果（預設 4）
fast
  --n 趟數（預設 40）、--v 列出每一趟、--json 檔案 存下完整紀錄
auto、shot
  --at 地點        樓層或「樓層-地點」：1、2-route、3-boss、2-battle:編隊、2-shop、2-event:編號……完整清單在 tools/ui.html 的 T.jump
  --biome 編號     目標樓層的生態域
  --size 寬x高     畫面大小，可用逗號列好幾個（預設 1280x720）；--touch 模擬手機觸控
  --opt "{god:1}"  自動遊玩的選項，寫法和 autoplay.py 一樣
auto
  --n 幾份（預設 1，種子依序是 a、a1、a2……）、--sec 最多玩幾虛擬秒（預設 1500）、--trace 檔案 存下每一步
  --twice          同樣的事做兩次，逐步比對；不同就列出從哪一步開始走岔
shot
  --t 毫秒,毫秒    從跳到定點起算；不寫就只截當下
  --auto           途中讓機器人玩。auto 回報的問題會附虛擬秒數，配合 --vt 就能看到出事的那一刻
  --vt 秒,秒       和 --t 一樣，但用問題回報裡的虛擬秒數
  --js "程式碼"    截圖前先執行
  --out 資料夾（預設 out/play）
"""
import asyncio, base64, collections, json, pathlib, sys, time, urllib.request
import cdp

J = lambda x: json.dumps(x, ensure_ascii=False)


async def tab(url, fn, w=1280, h=720, touch=False):
    """開一個新分頁做事，做完關掉"""
    import websockets
    req = urllib.request.Request(f'http://127.0.0.1:{cdp.PORT}/json/new?about:blank', method='PUT'); t = json.loads(urllib.request.urlopen(req).read())
    try:
        async with websockets.connect(t['webSocketDebuggerUrl'], max_size=None, origin=None, ping_interval=None) as ws:
            p = cdp.Page(ws); await p.send('Inspector.enable'); await p.send('Page.enable'); await p.send('Runtime.enable'); await p.send('Network.enable'); await p.send('Network.setCacheDisabled', cacheDisabled=True)
            await p.send('Emulation.setDeviceMetricsOverride', width=w, height=h, deviceScaleFactor=1, mobile=touch)
            if touch: await p.send('Emulation.setTouchEmulationEnabled', enabled=True, maxTouchPoints=5)
            await p.send('Page.navigate', url=cdp.to_url(url))
            for _ in range(600):
                if p.loaded.is_set(): break
                await p.pump(.05)
            return await fn(p)
    finally:
        try: urllib.request.urlopen(f"http://127.0.0.1:{cdp.PORT}/json/close/{t['id']}").read()
        except Exception: pass


async def js(p, code):
    r = await p.js(code, 3600)
    if isinstance(r, str) and r.startswith('JS ERROR'): raise RuntimeError(r[10:].split('\n')[0])
    return r


# ---------- fast：只跑規則 ----------
async def fast(o):
    n, k = o['n'], min(o['jobs'], o['n']); t = time.time(); nxt = iter(range(n)); rows = [None] * n
    one = """(i=>{const s=%s+(i||''),p=%s||new G.RNG('party'+s).sample(G.all('class').map(c=>c.id),3);steady(s);try{return JSON.stringify(Object.assign(Sim.walk(p,s,{asc:%d}),{seed:s}))}catch(e){return JSON.stringify({seed:s,p,err:e.stack.split('\\n').slice(0,3).join(' | ')})}})(%%d)""" % (J(o['seed']), J(o['party'].split(',') if o['party'] else None), o['asc'])

    async def work(p):
        await js(p, 'await window.ready;0')
        for i in nxt: rows[i] = json.loads(await js(p, one % i))
    await asyncio.gather(*[tab('tools/sim.html' + (f"?mods={o['mods']}" if o['mods'] else ''), work) for _ in range(k)]); sec = time.time() - t
    bad, L = [r for r in rows if 'err' in r], [r for r in rows if 'err' not in r]
    if o['v']:
        for r in L: print(f"{r['seed']:>6} {'通關' if r['win'] else '第%d層 敗給 %s' % (r['f'], r['dead'])}　等級 {r['lvl']}　聖物 {r['relics']}　骰子 {r['dice']}　{r['steps']} 步　{'+'.join(r['p'])}")
    if L:
        avg = lambda f: sum(map(f, L)) / len(L); win = sum(r['win'] for r in L)
        print(f"{len(L)} 趟：通關 {win}（{win / len(L):.0%}）　平均等級 {avg(lambda r: r['lvl']):.1f}、聖物 {avg(lambda r: r['relics']):.1f}、骰子 {avg(lambda r: r['dice']):.1f}、{avg(lambda r: r['steps']):.0f} 步")
        for f in (1, 2, 3):
            D = collections.Counter(r['dead'] for r in L if not r['win'] and r['f'] == f)
            if D: print(f"第 {f} 層倒下 {sum(D.values())}：" + '、'.join(f'{a}×{b}' if b > 1 else a for a, b in D.most_common(8)))
    for r in bad: print('錯誤', r['seed'], r['err'])
    import hashlib; print(f"指紋 {hashlib.md5(json.dumps(rows, sort_keys=True).encode()).hexdigest()[:8]}　{sec:.0f} 秒，每秒 {n / sec:.1f} 趟")
    if o['json']: pathlib.Path(o['json']).write_text(J(rows), encoding='utf-8')
    return bool(bad)


# ---------- auto、shot：真的跑介面 ----------
def page(o, seed, draw): return f"tools/ui.html?rs={urllib.request.quote(seed)}" + ('' if draw else '&draw=0') + (f"&mods={o['mods']}" if o['mods'] else '')


def jump(o, seed):
    # auto 和 shot 的準備動作必須一模一樣（連畫質也是，自動降畫質會重排版面、改變時間），重播才對得上
    a = {k: v for k, v in dict(at=o['at'], seed=seed, party=o['party'], biome=o['biome'], asc=o['asc'], woe=o['woe']).items() if v}
    return "await T.rdy;G.Meta.d.set.quality='high';G.app.apply();G.app.resize();" + (f'await T.jump({J(a)});' if o['at'] else '')


def bot(o, seed, sec): return f"T.auto(Object.assign({{seed:{J(seed)},runs:1,skip:1,vt:{sec}{',asc:%d' % o['asc'] if o['asc'] else ''}{',party:' + J(o['party']) if o['party'] and not o['at'] else ''}}},{o['opt']}));"


async def auto(o):
    sem, ng = asyncio.Semaphore(o['jobs']), 0

    async def one(i, k):
        seed = o['seed'] + (str(i) if i else ''); w, h = o['size'][i % len(o['size'])]

        async def go(p):
            r = json.loads(await js(p, f"{jump(o, seed)}const a_=WARP.real();{bot(o, seed, o['sec'])}await WARP.until(()=>T.out.done,1e9);JSON.stringify(Object.assign(T.out,{{ms:WARP.real()-a_,now:WARP.now,at:G.app.name,errs}}))"))
            r.update(seed=seed, size=f'{w}x{h}', logs=[l[:300] for l in p.logs if 'EXCEPTION' in l]); return r
        async with sem: return await tab(page(o, seed, False), go, w, h, o['touch'])
    t = time.time(); R = await asyncio.gather(*[one(i, k) for i in range(o['n']) for k in range(2 if o['twice'] else 1)], return_exceptions=True); step = 2 if o['twice'] else 1
    for e in R:
        if isinstance(e, Exception): print('失敗', str(e)[:500]); ng += 1
    if ng: return 1
    for r in R[::step]:
        print(f"[{r['seed']}] {r['size']}　玩了 {r['now'] / 1000:.0f} 虛擬秒，實際 {r['ms'] / 1000:.0f} 秒（{r['now'] / r['ms']:.0f} 倍）　指紋 {r['fp']}")
        for q in r['runs']: print(f"    {'通關' if q['win'] else '第%d層 敗給 %s' % (q['floor'], q.get('by') or '？')}　等級 {q['lvl']}　{q['steps']} 步　{q['fights']} 戰　{q['party']}")
        if not r['runs']: print(f"    還沒玩完，停在 {r['tr'][-1][2] if r['tr'] else r['at']}")
        for b in r['bad'] + r['errs'] + r['logs']: print('    ✘', str(b).replace('\n', ' ')[:500]); ng += 1
    for a, b in zip(R[::2], R[1::2]) if o['twice'] else []:
        i = next((i for i, (x, y) in enumerate(zip(a['tr'], b['tr'])) if x != y), None)
        if i is None and a['fp'] == b['fp'] and a['now'] == b['now']: print(f"[{a['seed']}] 兩次完全相同（{len(a['tr'])} 步）")
        else: ng += 1; i = min(len(a['tr']), len(b['tr'])) - 1 if i is None else i; print(f"[{a['seed']}] ✘ 第 {i} 步開始不同\n    {J(a['tr'][i])}\n    {J(b['tr'][i])}")
    if o['trace']: pathlib.Path(o['trace']).write_text('\n'.join(f"{r['seed']}\t" + '\t'.join(map(str, x)) for r in R[::step] for x in r['tr']), encoding='utf-8')
    print(f'問題 {ng}（{time.time() - t:.0f} 秒）'); return bool(ng)


async def shot(o):
    out = pathlib.Path(o['out']); out.mkdir(parents=True, exist_ok=True); name = f"{o['seed']}_{(o['at'] or 'title').replace(':', '-')}"

    async def one(w, h):
        async def go(p):
            await js(p, f"{jump(o, o['seed'])}var t0=WARP.now;{bot(o, o['seed'], 1e6) if o['auto'] else ''}0")
            for t in [float(x) for x in (o['vt'] or o['t'] or '0').split(',')]:
                now = await js(p, f"await WARP.to({t * 1000 if o['vt'] else f't0+{t}'});{o['js'] + ';' if o['js'] else ''}JSON.stringify([G.app.name,(T.out&&T.out.fp)||''])"); d = await p.send('Page.captureScreenshot', format='png')
                f = out / f"{name}_{f'{w}x{h}_' if len(o['size']) > 1 else ''}{f'{t:g}s' if o['vt'] else f'{t:g}'}.png"; f.write_bytes(base64.b64decode(d['data'])); print(f, *json.loads(now))
            e = json.loads(await js(p, 'JSON.stringify(errs.concat(G.app.errs))'))
            for x in e: print('✘', x[:400])
            return bool(e)
        return await tab(page(o, o['seed'], True), go, w, h, o['touch'])
    return any([await one(w, h) for w, h in o['size']])


def main():
    sys.stdout.reconfigure(encoding='utf-8'); a = sys.argv[1:]; mode = a.pop(0) if a else ''
    if mode not in ('fast', 'auto', 'shot'): print(__doc__); return 0
    g = lambda k, d='': cdp.opt(a, '--' + k, d); on = lambda k: ('--' + k in a) and (a.remove('--' + k) or True)
    o = dict(seed=g('seed', 'a'), party=g('party'), asc=int(g('asc', 0)), mods=g('mods'), woe=g('woe'), jobs=int(g('jobs', 4)), n=int(g('n', 40 if mode == 'fast' else 1)), json=g('json'), at=g('at'), biome=g('biome'), size=[tuple(map(int, s.split('x'))) for s in g('size', '1280x720').split(',')], opt=g('opt', '{}'), sec=float(g('sec', 1500)), trace=g('trace'), t=g('t'), vt=g('vt'), js=g('js'), out=g('out', str(cdp.ROOT / 'out/play')), v=on('v'), touch=on('touch'), twice=on('twice'), auto=on('auto'))
    if a: print('看不懂的選項：', *a); return 2
    cdp.start()
    try: return int(asyncio.run({'fast': fast, 'auto': auto, 'shot': shot}[mode](o)))
    except RuntimeError as e: print('失敗', e); return 1


if __name__ == '__main__': sys.exit(main())
