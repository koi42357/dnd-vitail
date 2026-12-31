"""戰鬥總表：一張表看完每一招的效果、每個點數的結果，還能換骰子和聖物，整張表一起變。
用法（在專案根目錄）：python tools/sheet/make_table.py    產生 out/table/（index.html、rules.js、data.js），約半分鐘
數字由遊戲自己的戰鬥規則現場算（table.js），版面在 table.html。遊戲改了就重跑。頁面只給專案主人看，不要放進遊戲或正式網站。"""
import asyncio, json, pathlib, shutil, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
HERE = pathlib.Path(__file__).resolve().parent; ROOT = HERE.parent.parent; OUT = ROOT / 'out/table'; sys.path.insert(0, str(HERE.parent)); import cdp
CLS = 'fighter barbarian paladin monk rogue wizard cleric warlock bard'.split()
ART = '''await T.rdy;const o={face:{},icon:{},col:{},nm:{},res:{},rc:{},res2:{},rc2:{}};for(const id of CLS){const c=G.get("class",id),k=document.createElement("canvas");k.width=k.height=96;k.getContext("2d").drawImage(G.ui.face(id),0,0,96,96);o.face[id]=k.toDataURL("image/webp",.86);o.col[id]=c.color;o.nm[id]=c.name;o.res[id]=c.res.name;o.rc[id]=c.res.c;if(c.res2){o.res2[id]=c.res2.name;o.rc2[id]=c.res2.c}}for(const i of ICO)o.icon[i]=G.ui.icon(i,"#e9ddc8").outerHTML;for(const id of REL){const r=G.get("relic",id);o.icon[r.icon+r.c]=G.ui.icon(r.icon,r.c).outerHTML}JSON.stringify(o)'''


def bundle():
    man = (ROOT / 'src/manifest.js').read_text(encoding='utf-8')
    names = json.loads(subprocess.run(['node', '-e', 'globalThis.window=globalThis;(0,eval)(require("fs").readFileSync("src/manifest.js","utf8"));const F=VITRAIL_FILES;console.log(JSON.stringify([...F.core,...F.rules,...F.content].filter(f=>!/barks|banter|news/.test(f))))'], capture_output=True, text=True, check=True, cwd=ROOT).stdout)
    parts = [man] + [(ROOT / f'src/{n}.js').read_text(encoding='utf-8') for n in names] + [(HERE / 'table.js').read_text(encoding='utf-8')]
    (OUT / 'rules.js').write_text('\n;\n'.join(parts), encoding='utf-8')


def bake(c):
    r = subprocess.run(['node', str(HERE / 'bake.js'), c], capture_output=True, text=True)
    if r.returncode: raise SystemExit(f'{c} 計算失敗：{r.stderr[-900:]}')
    return json.loads(r.stdout)


def main():
    sys.stdout.reconfigure(encoding='utf-8'); OUT.mkdir(parents=True, exist_ok=True); bundle()
    with ThreadPoolExecutor(4) as ex: R = list(ex.map(bake, CLS))
    skill = [s for r in R for s in r['skill']]; order = list(R[0]['rel']); used = {i for r in R for i in r['changed']}; rel = [i for i in order if i in used]
    cell = {k: {i: {a: b for r in R for a, b in r[k][i].items()} for i in (R[0]['die'] if k == 'die' else rel)} for k in ('die', 'rel')}
    ico = sorted({s['icon'] for s in skill}); cdp.start()
    d = json.loads(asyncio.run(cdp.with_page(lambda p: p.js(f'const CLS={json.dumps(CLS)},ICO={json.dumps(ico)},REL={json.dumps(rel)};' + ART, 60), 'tools/ui.html', 1280, 800, 1)))
    d.update(skill=skill, rel=rel, cell=cell); (OUT / 'data.js').write_text('window.DATA = ' + json.dumps(d, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8'); shutil.copy(HERE / 'table.html', OUT / 'index.html'); print(f'做好了：out/table/index.html（{len(skill)} 招、{len(cell["die"])} 種骰子、{len(rel)} 件聖物有影響）')


if __name__ == '__main__': main()
