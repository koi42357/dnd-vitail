"""產生可以直接放上網站的版本：site/ 資料夾。
用法：python tools/site.py <網站網址> [--art]
例如：python tools/site.py https://帳號.github.io/vitrail/
會先重新打包 index.html，再加上網站才需要的東西：搜尋與分享用的說明、分享預覽圖、分頁圖示、加入手機主畫面的設定。
產生後把 site/ 裡的檔案原封不動傳上去就能玩，放在子目錄也沒問題。圖片只有第一次會畫；美術改過之後加 --art 重畫。
網址只用在分享預覽圖（社群網站規定要寫完整網址），遊戲本身搬到哪裡都能跑。"""
import asyncio, base64, io, json, pathlib, re, shutil, subprocess, sys
import cdp
ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'site'
NAME, FULL = '萬獸聖窗', '萬獸聖窗 VITRAIL'
DESC = '彩繪玻璃風格的迷宮探索 Roguelite RPG。帶領三位獸人英雄走進每次都不同的聖窗異界，親手分配每一顆 d20，打倒首領，帶回碎片修復大教堂的玫瑰花窗。免安裝，打開網頁就能玩。'
READY = 'await new Promise(r=>{const f=()=>window.G&&G.app&&G.app.ready?r():setTimeout(f,80);f()});'


async def draw():
    """分享預覽圖取自標題畫面；圖示取自玫瑰花窗的中心"""
    from PIL import Image, ImageDraw
    png = lambda d: Image.open(io.BytesIO(base64.b64decode(d)))

    async def cover(p):
        await p.js(READY + "document.querySelectorAll('.press,.ver,.beta').forEach(e=>e.style.display='none');for(let i=0;i<600&&!(parseFloat(document.querySelector('.lgw').style.getPropertyValue('--x'))>1.04);i++)await new Promise(r=>setTimeout(r,100));await new Promise(r=>setTimeout(r,1200));0")   # 等骰子滾到底，四個字都亮了再拍
        return (await p.send('Page.captureScreenshot', format='png'))['data']
    png(await cdp.with_page(cover, 'index.html', 1200, 630, 2)).convert('RGB').resize((1200, 630), Image.LANCZOS).save(OUT / 'cover.jpg', quality=88, optimize=True, progressive=True)

    rose = png((await cdp.with_page(lambda p: p.js(READY + "G.roseCanvas('icon',3,()=>true,true).toDataURL('image/png')"), 'index.html', 800, 600)).split(',')[1]).convert('RGBA')
    c = rose.width / 2

    def cut(r):
        r *= rose.width; q = rose.crop(tuple(round(v) for v in (c - r, c - r, c + r, c + r))); bg = Image.new('RGBA', q.size, (8, 6, 12, 255)); bg.alpha_composite(q); return bg
    full = cut(.19).convert('RGB')
    for n in (180, 192, 512): full.resize((n, n), Image.LANCZOS).save(OUT / f'icon-{n}.png', optimize=True)
    disc = cut(.179); mask = Image.new('L', disc.size, 0); ImageDraw.Draw(mask).ellipse((0, 0, *disc.size), fill=255); disc.putalpha(mask); disc.resize((64, 64), Image.LANCZOS).save(OUT / 'favicon.png', optimize=True)


def head(url):
    esc = lambda s: s.replace('&', '&amp;').replace('"', '&quot;')
    og = {'og:type': 'website', 'og:site_name': FULL, 'og:title': FULL, 'og:description': DESC, 'og:url': url, 'og:image': url + 'cover.jpg', 'og:image:width': '1200', 'og:image:height': '630', 'og:image:alt': '獸人英雄們站在彩繪玻璃的玫瑰花窗前', 'og:locale': 'zh_TW'}
    return '\n'.join([f'<meta name="description" content="{esc(DESC)}">', *(f'<meta property="{k}" content="{esc(v)}">' for k, v in og.items()), '<meta name="twitter:card" content="summary_large_image">', f'<link rel="canonical" href="{esc(url)}">',
                      '<meta name="theme-color" content="#08060c">', '<link rel="icon" type="image/png" href="favicon.png">', '<link rel="apple-touch-icon" href="icon-180.png">', '<link rel="manifest" href="manifest.webmanifest">',
                      '<meta name="mobile-web-app-capable" content="yes">', '<meta name="apple-mobile-web-app-capable" content="yes">', '<meta name="apple-mobile-web-app-status-bar-style" content="black">', f'<meta name="apple-mobile-web-app-title" content="{NAME}">'])


README = """# {full}

{desc}

> 目前是 Alpha 封測。暫不提供登入，存檔可能會重置，請見諒。

**▶ 直接玩：<{url}>**

![標題畫面]({url}cover.jpg)

- 電腦：滑鼠點選，或用 WASD／方向鍵走動、空白鍵調查。
- 手機、平板：直接用手指點，直拿橫拿都可以；從瀏覽器選單「加入主畫面」就能全螢幕玩。
- 進度存在你自己的瀏覽器裡，不會上傳。換裝置或清除瀏覽資料前，請先到「設定」複製存檔碼。

{made}

## 更新日誌

{news}
"""


MADE = ('所有插圖、特效、音樂與音效都由程式即時產生，整個遊戲就是一個 `index.html`。', '所有插圖、特效與曲譜都由程式即時產生。樂器與音效的錄音全部是 CC0，來源列在 [audio/README.md](audio/README.md)。')


def news():
    """更新日誌：和遊戲裡看到的是同一份（src/content/news.js）"""
    s = (ROOT / 'src/content/news.js').read_text(encoding='utf-8'); L = re.findall(r"\bv: '([^']+)', d: '([^']+)', t: '([^']+)'.*?\bL: \[(.*?)\n      \]", s, re.S)
    if len(L) != s.count("\n      v: '"): raise SystemExit('更新日誌有一筆讀不懂，請照 src/content/news.js 開頭的格式寫')
    return '\n\n'.join(f'### {v}　{t}\n\n{d}\n\n' + '\n'.join('- ' + x for x in re.findall(r"\['[^']+', '[^']+', '([^']+)'\]", b)) for v, d, t, b in L)


def main():
    sys.stdout.reconfigure(encoding='utf-8'); a = sys.argv[1:]; art = '--art' in a; a = [x for x in a if x != '--art']
    if not a or not a[0].startswith('http'): raise SystemExit(__doc__)
    url = a[0].rstrip('/') + '/'; subprocess.run([sys.executable, str(ROOT / 'tools' / 'build.py')], check=True); OUT.mkdir(exist_ok=True)
    if art or not all((OUT / f).exists() for f in ('cover.jpg', 'favicon.png', 'icon-180.png', 'icon-192.png', 'icon-512.png')): cdp.start(); asyncio.run(draw())
    html = (ROOT / 'index.html').read_text(encoding='utf-8'); i = html.index('<meta name="claude:search"'); j = html.index('\n', i)  # 這一行是給 claude.ai 用的，換成一般網站的說明
    html = html[:i] + head(url) + html[j:]; html = html.replace(f'<title>{NAME}</title>', f'<title>{FULL}</title>', 1); write = lambda f, s: (OUT / f).write_text(s, encoding='utf-8', newline='\n')
    write('index.html', html); write('README.md', README.format(full=FULL, desc=DESC, url=url, news=news(), made=MADE[(ROOT / 'audio').is_dir()])); write('.nojekyll', '')
    shutil.rmtree(OUT / 'audio', ignore_errors=True)   # 樂器錄音：進遊戲後才載入，放在 index.html 旁邊
    if (ROOT / 'audio').is_dir(): shutil.copytree(ROOT / 'audio', OUT / 'audio')
    write('manifest.webmanifest', json.dumps({'name': FULL, 'short_name': NAME, 'description': DESC, 'lang': 'zh-Hant-TW', 'start_url': './', 'scope': './', 'display': 'fullscreen', 'display_override': ['fullscreen', 'standalone'], 'orientation': 'any', 'background_color': '#08060c', 'theme_color': '#08060c', 'categories': ['games'],
                                               'icons': [{'src': f'icon-{n}.png', 'sizes': f'{n}x{n}', 'type': 'image/png', 'purpose': p} for n in (192, 512) for p in ('any', 'maskable')]}, ensure_ascii=False, indent=1))
    print('site/ 完成：' + '、'.join(f'{f.name} {f.stat().st_size / 1024:.0f} KB' for f in sorted(OUT.iterdir()) if f.is_file()))


main()
