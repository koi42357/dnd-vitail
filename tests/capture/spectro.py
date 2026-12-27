"""把音效畫成頻譜圖（時間由左到右、音高由下到上），不用耳朵也能比較打擊聲像不像、哪裡太悶。會同時印出低／中／高頻的比例。

用法（在專案根目錄）：python tests/capture/spectro.py <輸出名> <音效名稱,…>
例如：python tests/capture/spectro.py blunt fx_mace,fx_smash,fx_hammer,fx_punch
圖在 out/spectro/。所有音效名稱列在 tools/audio.html；整批響度檢查用 HANDOFF.md 裡的 testAll。"""
import json, math, pathlib, subprocess, sys
HERE = pathlib.Path(__file__).resolve().parent; ROOT = HERE.parents[1]
if len(sys.argv) < 3: raise SystemExit(__doc__)
name, L = sys.argv[1], sys.argv[2].split(','); out = ROOT / 'out/spectro'; out.mkdir(parents=True, exist_ok=True)
js = (HERE / 'spectro.js').read_text(encoding='utf-8').replace('PRE,', json.dumps(L) + ',', 1)
(out / f'{name}.json').write_text(json.dumps([dict(page='tools/audio.html', js=js, name=name, w=1888, h=max(140, 134 * math.ceil(len(L) / 8)), wait=200)]), encoding='utf-8')
subprocess.run([sys.executable, str(ROOT / 'tools/multi.py'), str(out / f'{name}.json'), str(out)], check=True); print('頻譜圖', out / f'{name}.png')
