"""把一招拆成連續幾格並排成連環圖，用來比較各種攻擊看起來有沒有差別。

用法（在專案根目錄）：
  python tests/capture/strikes.py <輸出名> <招式清單> [其他網址參數] [--w 每格寬 240] [--n 格數 8]
例如：
  python tests/capture/strikes.py melee f_slash,r_stab,skeleton.slash "dt=.1&t0=.3"
  python tests/capture/strikes.py riposte @fighter,@skeleton
招式寫技能 id 或「怪物.招式」，@職業 或 @怪物 是看反擊。網址參數的說明在 tools/strikes.html 開頭。圖在 out/strikes/。"""
import json, pathlib, subprocess, sys
ROOT = pathlib.Path(__file__).resolve().parents[2]; sys.path.insert(0, str(ROOT / 'tools')); import cdp
a = sys.argv[1:]; w, n = int(cdp.opt(a, '--w', '240')), int(cdp.opt(a, '--n', '8'))
if len(a) < 2: raise SystemExit(__doc__)
name, moves, extra = a[0], a[1], ('&' + a[2] if len(a) > 2 else ''); out = ROOT / 'out/strikes'; out.mkdir(parents=True, exist_ok=True)
(out / f'{name}.json').write_text(json.dumps([dict(page=f'tools/strikes.html?s={moves}&n={n}&w={w}{extra}', js='await ready', name=name, wait=100, w=w * n, h=(round(w * .5) + 14) * len(moves.split(',')))]), encoding='utf-8')
subprocess.run([sys.executable, str(ROOT / 'tools/multi.py'), str(out / f'{name}.json'), str(out)], check=True); print('連環圖', out / f'{name}.png')
