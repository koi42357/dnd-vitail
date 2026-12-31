"""做出試玩版：目前的 src/ 加上控制面板。輸出在 out/playtest/（不進版控）：
  萬獸聖窗-試玩版.html  單一檔案，測試用
  index.html            外殼（shell.html），平常不用更新；更新它會讓開著的那一頁重新載入
  game.js               遊戲本體。更新試玩版＝上傳這個檔案，再把編號寫進資料庫的 play/now，開著的人不會跳掉
  audio/                樂器錄音，跟著外殼。之後換過的（和 audio.txt 記的不同）會直接包進 game.js，因為音檔不能單獨上傳；外殼重新發佈後用 --shell 重記
做好的檔案發佈到專案主人自己的 claude.ai artifact（只有他們看得到，連結在 HANDOFF.md），不要放進 repo 或正式網站。
用法：python tools/playtest/make.py"""
import base64, hashlib, json, pathlib, re, subprocess, sys, shutil, tempfile, time
sys.stdout.reconfigure(encoding='utf-8')
H = pathlib.Path(__file__).resolve().parent; ROOT = H.parent.parent; rd = lambda p: p.read_text(encoding='utf-8')
with tempfile.TemporaryDirectory() as d:                       # 在副本裡打包，才不會動到 repo 的 index.html
    d = pathlib.Path(d)
    for n in ('src', 'css', 'tools', 'mods'): shutil.copytree(ROOT / n, d / n)
    shutil.copy(ROOT / 'dev.html', d); subprocess.run([sys.executable, str(d / 'tools/build.py')], check=True); s = rd(d / 'index.html')
tag = lambda c: '<script>\n' + c.replace('</script', '<\\/script') + '\n</script>'
ui = rd(ROOT / 'tools/ui.html'); T = ui[ui.index('const U_='):ui.index("vitrailLoad(['core'")]
s = s.replace('<title>萬獸聖窗</title>', '<title>萬獸聖窗・試玩版</title><meta name="robots" content="noindex">', 1)
s = re.sub(r'(<meta name="claude:search" content=")[^"]*', r'\1萬獸聖窗的試玩版：彩繪玻璃風格的迷宮探索 Roguelite RPG，附開發用控制面板。左邊的小箭頭打開面板，可以固定種子、調整時間、跳到指定關卡、自動玩、快速模擬。', s, count=1)
i = s.index('<script>'); s = s[:i] + tag(rd(ROOT / 'tools/steady.js') + rd(H / 'clock.js')) + '\n' + s[i:]
boot = 'G.app.boot();\n</script>'; assert s.count(boot) == 1
s = s.replace(boot, '</script>\n' + '\n'.join(tag(x) for x in (T, rd(ROOT / 'tools/sim.js'), rd(ROOT / 'tools/walk.js'), rd(ROOT / 'tools/auto.js'), 'WARP.fixed = true; WARP.gate();', rd(H / 'panel.js'), 'G.app.boot();')))
o = ROOT / 'out/playtest/萬獸聖窗-試玩版.html'; o.parent.mkdir(parents=True, exist_ok=True); o.write_text(s, encoding='utf-8'); shutil.rmtree(o.parent / 'audio', ignore_errors=True)
if (ROOT / 'audio').is_dir(): shutil.copytree(ROOT / 'audio', o.parent / 'audio')
# 外殼和本體分開：本體把樣式、畫面骨架和全部程式照原本的順序放進一個檔案
v = int(time.time()); head, body = s.split('<body>', 1); css = ''.join(re.findall(r'<style>.*?</style>', head, re.S)); bone = re.sub(r'<script>.*?</script>', '', body.split('</body>')[0], flags=re.S).strip()
js = 'document.head.insertAdjacentHTML("beforeend", %s); document.getElementById("wait").remove(); document.body.insertAdjacentHTML("afterbegin", %s);\n' % (json.dumps(css, ensure_ascii=False), json.dumps(bone, ensure_ascii=False)) + '\n;\n'.join(x.replace('<\\/script', '</script') for x in re.findall(r'<script>(.*?)</script>', s, re.S))
sha = {f.name: hashlib.sha256(f.read_bytes()).hexdigest() for f in sorted((ROOT / 'audio').glob('*.mp3'))}; L = H / 'audio.txt'
if '--shell' in sys.argv or not L.exists(): L.write_text(''.join(f'{h} {n}\n' for n, h in sha.items()))
old = dict(x.split()[::-1] for x in rd(L).splitlines()); new = {'audio/' + n: base64.b64encode((ROOT / 'audio' / n).read_bytes()).decode() for n, h in sha.items() if old.get(n) != h}
if new: js = '{ const N = %s, grab = window.fetch; window.fetch = async (u, o) => typeof u === "string" && N[u] ? new Response(Uint8Array.from(atob(N[u]), c => c.charCodeAt(0))) : grab.call(window, u, o); }\n' % json.dumps(new) + js; print('包進 game.js 的音檔', *new)
(o.parent / 'game.js').write_text(js, encoding='utf-8'); (o.parent / 'index.html').write_text(rd(H / 'shell.html').replace('/*V*/0', str(v)), encoding='utf-8'); (o.parent / 'v.txt').write_text(str(v))
print(o, f'{o.stat().st_size / 1e6:.2f} MB')
