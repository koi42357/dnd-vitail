"""把 src/ 與 css/ 打包成單一檔案 index.html：雙擊就能玩，也可以整個檔案直接傳給朋友。
用法：python tools/build.py
平常改程式或加內容時，開 dev.html 就會直接讀 src/，不需要打包；要分享時再執行這支。"""
import os, re, datetime
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
rd = lambda p: open(os.path.join(ROOT, p), encoding='utf-8').read()

def main():
    html, man = rd('dev.html'), rd('src/manifest.js')
    groups = {g: re.findall(r"'([^']+)'", body) for g, body in re.findall(r'^\s*(\w+):\s*\[(.*?)\]', man, re.S | re.M)}
    order = re.findall(r"'(\w+)'", re.search(r'vitrailLoad\(\[(.*?)\]', html).group(1))
    files = [f for g in order + ['mods'] for f in groups[g]]
    missing = [f for f in files if not os.path.exists(os.path.join(ROOT, 'src', f + '.js'))]
    if missing: raise SystemExit('清單裡的檔案不存在：' + '、'.join(missing))
    on_disk = {os.path.relpath(os.path.join(d, n), os.path.join(ROOT, 'src')).replace(os.sep, '/')[:-3] for d, _, L in os.walk(os.path.join(ROOT, 'src')) for n in L if n.endswith('.js')}
    extra = sorted(on_disk - set(files) - {'manifest'})
    if extra: print('提醒：這些檔案沒有列在 src/manifest.js，不會被載入：' + '、'.join(extra))
    safe = lambda s: s.replace('</script', '<\\/script').replace('<!--', '<\\!--')
    parts, step = [], max(1, len(files) // 20)
    for i, f in enumerate(files):
        parts.append(f'<script>/* ==== src/{f}.js ==== */\n{safe(rd("src/" + f + ".js"))}\n</script>')
        if i % step == 0: parts.append(f"<script>document.querySelector('#bar i').style.width='{100 * (i + 1) // len(files)}%'</script>")
    parts.append("<script>\nG.build = '%s';\nG.app.boot();\n</script>" % datetime.date.today().isoformat())
    css = '<style>\n' + rd('css/style.css').replace('</style', '<\\/style') + '\n</style>'
    out, n = re.subn(r'<link rel="stylesheet" href="css/style\.css">', lambda m: css, html); assert n == 1
    out, n = re.subn(r'<script src="src/manifest\.js"></script>\s*<script>.*?</script>', lambda m: '\n'.join(parts), out, flags=re.S); assert n == 1
    out = out.replace('<!DOCTYPE html>', '<!DOCTYPE html>\n<!-- 這是由 tools/build.py 產生的單檔版。要修改內容請改 src/，用 dev.html 試玩，再重新打包。說明見 docs/MODDING.md -->', 1)
    with open(os.path.join(ROOT, 'index.html'), 'w', encoding='utf-8', newline='\n') as h: h.write(out)
    print(f'index.html 完成：{len(files)} 個程式檔，{len(out.encode("utf-8")) / 1e6:.2f} MB')

main()
