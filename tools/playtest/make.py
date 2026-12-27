"""做出試玩版：目前的 src/ 加上控制面板，單一檔案。輸出在 out/playtest/（不進版控）。
做好的檔案只直接傳給專案主人，不要上傳到網站、repo 或任何地方。
用法：python tools/playtest/make.py"""
import pathlib, subprocess, sys, shutil, tempfile
sys.stdout.reconfigure(encoding='utf-8')
H = pathlib.Path(__file__).resolve().parent; ROOT = H.parent.parent; rd = lambda p: p.read_text(encoding='utf-8')
with tempfile.TemporaryDirectory() as d:                       # 在副本裡打包，才不會動到 repo 的 index.html
    d = pathlib.Path(d)
    for n in ('src', 'css', 'tools', 'mods'): shutil.copytree(ROOT / n, d / n)
    shutil.copy(ROOT / 'dev.html', d); subprocess.run([sys.executable, str(d / 'tools/build.py')], check=True); s = rd(d / 'index.html')
tag = lambda c: '<script>\n' + c.replace('</script', '<\\/script') + '\n</script>'
ui = rd(ROOT / 'tools/ui.html'); T = ui[ui.index('const U_='):ui.index("vitrailLoad(['core'")]
s = s.replace('<title>萬獸聖窗</title>', '<title>萬獸聖窗・試玩版</title><meta name="robots" content="noindex">', 1)
s = s.replace('</head>', '<style>\n' + rd(H / 'ui.css') + '\n</style>\n</head>', 1)
i = s.index('<script>'); s = s[:i] + tag(rd(ROOT / 'tools/steady.js') + rd(H / 'clock.js')) + '\n' + s[i:]
boot = 'G.app.boot();\n</script>'; assert s.count(boot) == 1
s = s.replace(boot, '</script>\n' + '\n'.join(tag(x) for x in (T, rd(ROOT / 'tools/sim.js'), rd(ROOT / 'tools/walk.js'), rd(ROOT / 'tools/auto.js'), 'WARP.fixed = true; WARP.gate();', rd(H / 'ui.js'), rd(H / 'panel.js'), 'G.app.boot();')))
o = ROOT / 'out/playtest/萬獸聖窗-試玩版.html'; o.parent.mkdir(parents=True, exist_ok=True); o.write_text(s, encoding='utf-8'); print(o, f'{o.stat().st_size / 1e6:.2f} MB')
