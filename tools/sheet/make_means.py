"""戰鬥手段比一比：每一招、每件道具、每種骰子用一次換到多少傷害、補血、護盾和控制，做成一頁圖表。
用法（在專案根目錄）：python tools/sheet/make_means.py [每格場數]    產生 out/means/（index.html 與 data.js），約一分鐘
骰到幾點打多痛由 faces.js 量。量法寫在 means.js 和 faces.js 開頭，版面寫在 means.html。遊戲改了就重跑，不要手改 data.js。頁面只給專案主人看，不要放進遊戲或正式網站。"""
import asyncio, json, pathlib, shutil, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
HERE = pathlib.Path(__file__).resolve().parent; ROOT = HERE.parent.parent; sys.path.insert(0, str(HERE.parent)); import cdp
CLS = 'fighter barbarian paladin monk rogue wizard cleric warlock bard'.split()
ART = '''await T.rdy;const o={face:{},icon:{},col:{},nm:{},res:{},rc:{}};for(const id of CLS){const c=G.get("class",id),k=document.createElement("canvas");k.width=k.height=168;k.getContext("2d").drawImage(G.ui.face(id),0,0,168,168);o.face[id]=k.toDataURL("image/webp",.86);o.col[id]=c.color;o.nm[id]=c.name;o.res[id]=c.res.name;o.rc[id]=c.res.c}for(const i of ICO)o.icon[i]=G.ui.icon(i,"#e9ddc8").outerHTML;JSON.stringify(o)'''


def one(w, js='means.js', n=None):
    r = subprocess.run(['node', str(HERE / js), w, n or (sys.argv[1] if len(sys.argv) > 1 else '160')], capture_output=True, text=True)
    if r.returncode or not r.stdout: raise SystemExit(f'{w} 量測失敗：{r.stderr[-900:]}')
    return json.loads(r.stdout)


def main():
    sys.stdout.reconfigure(encoding='utf-8')
    with ThreadPoolExecutor(4) as ex: R = dict(zip([*CLS, 'item', 'die'], ex.map(one, [*CLS, 'item', 'die']))); FC = [s for L in ex.map(lambda c: one(c, 'faces.js', '60'), CLS) for s in L]
    skill = [s for c in CLS for s in R[c]]; bad = [(s['name'], s['err']) for s in skill if s.get('err')]
    if bad: raise SystemExit(f'量測出錯：{bad}')
    ico = sorted({s['icon'] for s in skill + R['item']}); cdp.start()
    d = json.loads(asyncio.run(cdp.with_page(lambda p: p.js(f'const CLS={json.dumps(CLS)},ICO={json.dumps(ico)};' + ART, 60), 'tools/ui.html', 1280, 800, 1)))
    d.update(face1=FC, skill=skill, item=R['item'], die=R['die']); out = ROOT / 'out/means'; out.mkdir(parents=True, exist_ok=True)
    (out / 'data.js').write_text('window.DATA = ' + json.dumps(d, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8'); shutil.copy(HERE / 'means.html', out / 'index.html'); print('做好了：out/means/index.html')


if __name__ == '__main__': main()
