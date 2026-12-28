"""做出試玩版：目前的 src/ 加上控制面板，單一檔案。輸出在 out/playtest/（不進版控）。
做好的檔案發佈到專案主人自己的 claude.ai artifact（只有他們看得到，連結在 HANDOFF.md），不要放進 repo 或正式網站。
用法：python tools/playtest/make.py"""
import pathlib, re, subprocess, sys, shutil, tempfile
sys.stdout.reconfigure(encoding='utf-8')
UI = ['base', 'pane', 'glass', 'keys', 'hall']  # 試玩中的新介面：base 是流程，pane 畫玻璃，glass 是「彩窗」版，keys 是快捷鍵的四種寫法，hall 是它的聖堂場景。專案主人確定之後才搬進 src/ 與 css/
H = pathlib.Path(__file__).resolve().parent; ROOT = H.parent.parent; rd = lambda p: p.read_text(encoding='utf-8')
with tempfile.TemporaryDirectory() as d:                       # 在副本裡打包，才不會動到 repo 的 index.html
    d = pathlib.Path(d)
    for n in ('src', 'css', 'tools', 'mods'): shutil.copytree(ROOT / n, d / n)
    shutil.copy(ROOT / 'dev.html', d); subprocess.run([sys.executable, str(d / 'tools/build.py')], check=True); s = rd(d / 'index.html')
tag = lambda c: '<script>\n' + c.replace('</script', '<\\/script') + '\n</script>'
# 介面版本的樣式多兩個單位：u 是版面，跟著畫面縮放、大字模式也不會撐破；t 是文字，縮小時仍看得清楚，大字模式會跟著變大
css = lambda c: re.sub(r'(?<![\w#.])(\d*\.?\d+)t\b', r'max(calc(\1*var(--q)),calc(\1*var(--tr)),.92rem)', re.sub(r'(?<![\w#.])(-?\d*\.?\d+)u\b', r'calc(\1*var(--q))', c))
ui = rd(ROOT / 'tools/ui.html'); T = ui[ui.index('const U_='):ui.index("vitrailLoad(['core'")]
s = s.replace('<title>萬獸聖窗</title>', '<title>萬獸聖窗・試玩版</title><meta name="robots" content="noindex">', 1)
s = re.sub(r'(<meta name="claude:search" content=")[^"]*', r'\1萬獸聖窗的試玩版：彩繪玻璃風格的迷宮探索 Roguelite RPG，附開發用控制面板。左邊的小箭頭打開面板，可以固定種子、調整時間、跳到指定關卡、自動玩、快速模擬，並即時切換新舊介面。', s, count=1)
s = s.replace('</head>', '<style>\n' + '\n'.join(css(rd(H / 'ui' / (n + '.css'))) for n in UI if (H / 'ui' / (n + '.css')).exists()) + '\n</style>\n</head>', 1)
i = s.index('<script>'); s = s[:i] + tag(rd(ROOT / 'tools/steady.js') + rd(H / 'clock.js')) + '\n' + s[i:]
boot = 'G.app.boot();\n</script>'; assert s.count(boot) == 1
s = s.replace(boot, '</script>\n' + '\n'.join(tag(x) for x in (T, rd(ROOT / 'tools/sim.js'), rd(ROOT / 'tools/walk.js'), rd(ROOT / 'tools/auto.js'), 'WARP.fixed = true; WARP.gate();', *(rd(H / 'ui' / (n + '.js')) for n in UI), 'setUI(localStorage.getItem("ui2") ?? "glass");', rd(H / 'panel.js'), 'G.app.boot();')))
o = ROOT / 'out/playtest/萬獸聖窗-試玩版.html'; o.parent.mkdir(parents=True, exist_ok=True); o.write_text(s, encoding='utf-8'); print(o, f'{o.stat().st_size / 1e6:.2f} MB')
