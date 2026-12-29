"""數值總表：把每個角色、招式、天賦、骰子、聖物、狀態、怪物、道具實際放進戰鬥量一次，和說明對照，做成一頁可以搜尋、排序、篩選的表。
用法（在專案根目錄）：
  python tools/sheet/make.py            產生 out/sheet/（index.html 與 data.js），約 40 秒
  python tools/sheet/make.py --miss     只列出說明與程式對不上的
量測寫在 probe.js，版面寫在 page.html。遊戲改了就重跑，不要手改 data.js。頁面只給專案主人看，不要放進遊戲或正式網站。
看過程式、確定沒錯的，寫在 notes.json 的 ok；確定是錯的寫在 bad，會用文字標在那一列。"""
import asyncio, json, pathlib, shutil, sys
HERE = pathlib.Path(__file__).resolve().parent; ROOT = HERE.parent.parent; sys.path.insert(0, str(HERE.parent)); import cdp
rd = lambda p: p.read_text(encoding='utf-8')


async def measure(p):
    src = [l for f in sorted((ROOT / 'src/content').rglob('*.js')) if f.name not in ('barks.js', 'banter.js', 'news.js') for l in rd(f).split('\n')]
    r = await p.js('await T.rdy;window.SHEET_SRC=' + json.dumps(src) + ';' + rd(HERE / 'probe.js') + ';JSON.stringify(SHEET.all())', 300)
    if not isinstance(r, str) or r.startswith('JS ERROR'): raise SystemExit('量測失敗：' + str(r)[:900])
    return json.loads(r)


def main():
    sys.stdout.reconfigure(encoding='utf-8'); cdp.start(); d = asyncio.run(cdp.with_page(measure, 'tools/ui.html', 1280, 800, 1)); N = json.loads(rd(HERE / 'notes.json')); n = 0; soft = d.pop('soft')
    for k, L in d['D'].items():
        for x in L:
            i = f"{k}/{x['id']}"; x['bad'] = N['bad'].get(i, ''); x['q'] = [] if i in N['ok'] or x['bad'] else x.pop('miss'); x.pop('miss', None)
            if x.get('err'): print('量測出錯', i, x['err'][:2])
            x.pop('err', None)
            if x.get('many'): print('多段　', i, x['name'], x['many'], x['text'][:70])
            if x['q'] or x['bad']: n += 1; print(('錯　' if x['bad'] else '？　') + f"{i} {x['name']}：{x['bad'] or '說明的 ' + '、'.join(map(str, x['q'])) + ' 沒量到'}　{(x.get('text') or (x.get('t') or [''])[-1])[:90]}")
    print(f"共 {sum(map(len, d['D'].values()))} 項，{n} 項要看")
    if '--soft' in sys.argv: (ROOT / 'out').mkdir(exist_ok=True); (ROOT / 'out/sheet-soft.json').write_text(json.dumps({'soft': soft, 'D': d['D']}, ensure_ascii=False), encoding='utf-8')
    if '--miss' in sys.argv: return
    out = ROOT / 'out/sheet'; out.mkdir(parents=True, exist_ok=True); (out / 'data.js').write_text('window.DATA = ' + json.dumps(d, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8'); shutil.copy(HERE / 'page.html', out / 'index.html'); print('做好了：out/sheet/index.html')


if __name__ == '__main__': main()
