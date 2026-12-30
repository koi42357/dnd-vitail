"""把 tools/lines.html（對白與事件總覽）打包成單一檔案，方便放到 claude.ai 給專案主人看。
用法：python tools/lines.py   → out/lines/index.html
文字全部直接讀 src/，改過文字就重跑一次。平常自己看的話，直接開 tools/lines.html。"""
import pathlib, re
ROOT = pathlib.Path(__file__).resolve().parent.parent
rd = lambda p: (ROOT / p).read_text(encoding='utf-8')
safe = lambda s: s.replace('</script', '<\\/script').replace('<!--', '<\\!--')

page, man = rd('tools/lines.html'), rd('src/manifest.js')
groups = {g: re.findall(r"'([^']+)'", body) for g, body in re.findall(r'^\s*(\w+):\s*\[(.*?)\]', man, re.S | re.M)}
want = re.findall(r"'(\w+)'", re.search(r'vitrailLoad\(\[(.*?)\]', page).group(1))
code = '\n'.join(f'<script id="src:{f}">\n{safe(rd(f"src/{f}.js"))}\n</script>' for f in [f for g in want for f in groups[g]] + ['ui/icons'])
code += f'\n<script type="text/plain" id="src:ui/places">\n{safe(rd("src/ui/places.js"))}\n</script>\n<script>const vitrailLoad = (g, b, done) => document.readyState === "loading" ? addEventListener("DOMContentLoaded", done) : done();</script>'
out, n = re.subn(r'<script src="\.\./src/manifest\.js"></script>', '', page); assert n == 1
i = out.rindex('<script>\nvitrailLoad('); out = out[:i] + code + '\n' + out[i:]
D = ROOT / 'out' / 'lines'; D.mkdir(parents=True, exist_ok=True); (D / 'index.html').write_text(out, encoding='utf-8', newline='\n')
print(f'out/lines/index.html：{len(out.encode("utf-8")) / 1e6:.2f} MB')
