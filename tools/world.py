"""世界觀總覽頁：左邊是每一條設定，右邊是遊戲裡用到它的文字、機制、角色，和設定打架的、還是舊故事的會標出來。
字全部從 src/ 抓，遊戲改了重跑一次就會更新。設定與對照表不在這個專案裡，用資料夾告訴它。

用法（在專案根目錄）：
  python tools/world.py <資料夾>     資料夾裡要有 目前的底.md（設定）與 設定對照.json（每條設定要找哪些字、哪些算打架）
產生 out/world/ 的 index.html、data.json、art.webp、icon.webp。瀏覽器不讓網頁直接讀旁邊的檔案，在自己電腦看要先執行
  python -m http.server -d out/world

會另外列出：遊戲裡已經完全沒有的設定（不放上頁面）、設定的字和 目前的底.md 對不上的、對照表裡已經找不到東西的（多半是遊戲改好了，可以拿掉）。"""
import sys, re, json, base64, asyncio, pathlib
import cdp

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'out' / 'world'
KIND = {'英雄': '角色', '人物': '角色', '怪物': '角色', '首領': '角色', '營火對話': '角色', '遭遇': '文字', '事件': '文字', '機關': '文字', '地點': '文字', '陷阱': '文字', '寶箱': '文字', '畫面': '文字', '誓言': '文字'}
DRAW = r'''
await (async () => {
  const put = async (keys, W, H, N, paint) => { const c = document.createElement('canvas'); c.width = W * N; c.height = H * Math.ceil(keys.length / N); const x = c.getContext('2d'); let i = 0;
    for (const k of keys) { const im = await paint(k), s = Math.min((W - 4) / im.width, (H - 4) / im.height), w = im.width * s, h = im.height * s; x.drawImage(im, i % N * W + (W - w) / 2, Math.floor(i / N) * H + H - 2 - h, w, h); i++; } return c.toDataURL('image/webp', .9); };
  const art = await put(FIGS, 160, 192, 12, k => { const id = k.slice(2); if (k[0] === 'w') { const b = G.get('biome', id); return G.art.lancet(id, b.glass, b.win, .5); } const f = G.art.figures[id]; return G.art.still(id, { scale: Math.min(1, 300 / Math.max(f.w, f.h)), cache: false }); });
  const icon = await put(ICONS, 80, 80, 16, k => new Promise(r => { const [, n, c] = k.split(':'), im = new Image(); im.onload = () => r(im); im.src = 'data:image/svg+xml,' + encodeURIComponent(G.icon(n, c).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" ')); }));
  return JSON.stringify({ art, icon });
})()'''
squash = lambda s: re.sub(r'[\s>]+', '', s)
plain = lambda t: re.sub(r'\s*\n\s*', '\n', re.sub(r'<[^>]+>', ' ', t)).strip()
warn, gone = [], []


def cut(t, p):
    """介面的說明常常好幾句黏在一起，只留對到的那一句"""
    if len(t) < 70 or not p: return t, p
    a = max(t.rfind(x, 0, p[0]) + len(x) for x in ('。', '●', '\n', '  ', '：') if t.rfind(x, 0, p[0]) >= 0 or x == '。'); b = min([i for i in (t.find('。', p[1]) + 1, t.find('\n', p[1]), t.find('  ', p[1])) if i > 0] or [len(t)])
    while a < p[0] and t[a] in ' 。\n●': a += 1
    return t[a:b], [p[0] - a, p[1] - a]


class Rule:
    """對照表的一行。沒寫的條件就是不限"""
    def __init__(s, d):
        s.d, s.hit = d, 0; s.re, s.k, s.op = (re.compile(d[x]) if x in d else None for x in ('re', 'k', 'op')); s.ids, s.types = d.get('ids'), d.get('types'); s.tag, s.kind = d.get('tag', ''), d.get('kind', '')

    def card(s, c): return (not s.ids or c['id'] in s.ids or c['uid'] in s.ids) and (not s.types or c['type'] in s.types)

    def line(s, c, l):
        """回傳要亮起來的那一段 [起, 迄]；整句都算時是 []；不符合是 None"""
        if s.op or s.d.get('bar') or not s.card(c) or not (s.re or s.k or s.d.get('all')): return None
        if s.k and not s.k.search(l['k']) or s.d.get('head') and not l.get('head'): return None
        m = s.re.search(l['t']) if s.re else None
        if s.re and not m: return None
        return [m.start(), m.end()] if m and 1 < m.end() - m.start() < len(l['t']) else []

    def light(s, c, b):
        if not s.card(c) or not (s.op or s.re or s.ids) or s.k or s.d.get('all'): return False
        if s.op: return bool(s.op.search(b['name'])) and s.d.get('n', b['n']) == b['n']
        return not s.re or bool(s.re.search('\n'.join((b['name'], b['d'], b['t']))))


def build(raw, table, base):
    cards = raw['cards']; by = {}
    for c in cards:
        by[c['uid']] = c; seen = {}; L = [dict(k='', t=c['name'], at='', head=1)]
        for l in c['lines']:
            t = plain(l['t'])
            if t == c['name']: continue
            if (l['k'], t) not in seen: seen[l['k'], t] = dict(k=l['k'], t=t, at=l['at']); L.append(seen[l['k'], t])
            elif l['at'] and l['at'] not in seen[l['k'], t]['at']: seen[l['k'], t]['at'] += '、' + l['at'].split(':')[-1]  # 同一句出現在好幾行，行號都留著
        c['lines'] = L
    rows = [dict(r, m=[Rule(m) for m in r['m']]) for r in table['rows']]; old = {}
    for r in rows:
        if r['g'] in ('andy', 'try', 'shown', 'new') and any(squash(x) not in base for x in r['t'].split('\n')): warn.append(f"設定改過了，和 目前的底.md 對不上：{r['n']}")
        if r['g'] == 'void':
            for c in cards:
                for i, l in enumerate(c['lines']):
                    if any(m.line(c, l) is not None for m in r['m']): old.setdefault((id(c), i), r['n'])
    out = []; used = set()
    for r in rows:
        bars, uses, said = [], [], set(); void = r['g'] == 'void'
        for b in raw['light']:
            c = by[b['card']]; show = r.get('bars'); m = next((m for m in r['m'] if m.light(c, b)), None)
            if show: ok = (b['n'] > 0 or b['n'] == 0 and not b.get('info')) if show == '+' else b['n'] < 0 and b['card'] != '機制:step'
            else: ok = bool(m and m.d.get('bar'))
            if not ok or b['n'] == 0 and not (m and (m.tag or m.d.get('bar'))): continue
            if m: m.hit += 1
            i = next((i for i, l in enumerate(c['lines']) if l['t'] in (plain(b['t']), plain(b['name'])) and (id(c), i) in old), None)
            bars.append(dict(c=b['card'], n=b['n'], op='' if b['name'] == c['name'] else b['name'], k=b['k'] if b['k'] in ('失敗', '成功') else '', t=plain(b['t'] or b['d']), tag=m.tag if m else '', kind=(m.kind if m else '') or ('old' if i is not None else ''))); said |= {(b['card'], plain(b['t'])), (b['card'], plain(b['d'])), (b['card'], b['name'])}; used.add(b['card'])
        for c in cards:
            L = []
            for i, l in enumerate(c['lines']):
                if (c['uid'], l['t']) in said: continue
                for m in r['m']:
                    p = m.line(c, l)
                    if p is None: continue
                    m.hit += 1; was = old.get((id(c), i)); kind = 'old' if void else m.kind or ('old' if was else ''); tag = m.tag or (was if was and not void else '')
                    t, p = cut(l['t'], p); L.append([l['k'], t, p, tag or '', kind, l['at'], 1 if l.get('head') else 0]); break
            if L: uses.append(dict(c=c['uid'], L=L)); used.add(c['uid'])
        w = r.get('wall'); wall = None
        if w:
            ok = re.compile(w['ok']); wall = dict(tag=w['tag'], L=[[c['uid'], 1 if ok.search(c['name']) else 0] for c in cards if c['type'] == w['type'] and not c.get('slot')]); used |= {x[0] for x in wall['L']}
        lamp = r.get('lamp') and dict(tag=r['lamp'], L=[[c['uid'], c['lamp']] for c in cards if 'lamp' in c]); used |= {x[0] for x in (lamp or {}).get('L', [])}
        if not (uses or bars or wall or lamp): gone.append(r['n']); continue
        for m in r['m']:
            if not m.hit: warn.append(f"找不到東西：{r['n']}　{json.dumps(m.d, ensure_ascii=False)}")
        out.append(dict(id=r['id'], g=r['g'], n=r['n'], t=r['t'], bars=sorted(bars, key=lambda b: -b['n']) if r.get('bars') == '+' else sorted(bars, key=lambda b: b['n']), uses=uses, wall=wall, lamp=lamp))
    C = {i: dict(n=by[i]['name'], y=by[i]['type'], g=KIND.get(by[i]['type'], '機制'), s=by[i].get('sub', ''), f=by[i]['fig']) for i in used}
    return dict(version=raw['version'], total=[len(cards), sum(len(c['lines']) - 1 for c in cards)], rows=out, cards=C)


def main():
    if len(sys.argv) < 2: print(__doc__); return
    d = pathlib.Path(sys.argv[1]); base = squash((d / '目前的底.md').read_text(encoding='utf-8')); table = json.loads((d / '設定對照.json').read_text(encoding='utf-8'))
    src = {p.relative_to(ROOT).as_posix(): p.read_text(encoding='utf-8') for k in ('content', 'ui', 'rules') for p in sorted((ROOT / 'src' / k).rglob('*.js'))}

    intro = re.search(r'name="claude:search" content="([^"]*)', (ROOT / 'dev.html').read_text(encoding='utf-8')); intro = intro[1] if intro else ''

    async def go(p):
        r = await p.js(f'const SRC={json.dumps(src, ensure_ascii=False)},INTRO={json.dumps(intro, ensure_ascii=False)};\n' + (ROOT / 'tools/world.js').read_text(encoding='utf-8'))
        if r.startswith('JS ERROR'): sys.exit(r)
        data = build(json.loads(r), table, base); F = [f for c in data['cards'].values() for f in (c['f'] if isinstance(c['f'], list) else [c['f']]) if f]
        figs, icons = sorted({f for f in F if f[0] != 'i'}), sorted({f for f in F if f[0] == 'i'})
        a = await p.js(f'const FIGS={json.dumps(figs)},ICONS={json.dumps(icons)};' + DRAW)
        if a.startswith('JS ERROR'): sys.exit(a)
        data['figs'], data['icons'] = figs, icons; return data, json.loads(a)
    cdp.start(); data, a = asyncio.run(cdp.with_page(go, 'tools/icons.html?only=x')); OUT.mkdir(parents=True, exist_ok=True)
    for k in a: (OUT / f'{k}.webp').write_bytes(base64.b64decode(a[k].split(',')[1]))
    (OUT / 'data.json').write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')), encoding='utf-8'); (OUT / 'index.html').write_text((ROOT / 'tools/world.html').read_text(encoding='utf-8'), encoding='utf-8')
    for r in data['rows']:
        K = [l[4] for u in r['uses'] for l in u['L']] + [b['kind'] for b in r['bars']]; print(f"{r['n']}　{len(r['uses'])} 樣東西、{len(K)} 處　打架 {K.count('clash')}　舊故事 {K.count('old')}")
    if gone: print('遊戲裡已經沒有：' + '、'.join(gone))
    for w in warn: print('注意', w)


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8'); main()
