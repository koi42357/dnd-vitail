"""角色與怪物總覽頁：每一張插圖照同一個比例站成一排，會動，點開可以看出招、受傷、倒下，也能切換「拿掉黑線之前」的樣子。
圖、骨架和動作全部從 src/ 抓，遊戲改了重跑一次就會更新。

用法（在專案根目錄）：
  python tools/figures.py
產生 out/figures/ 的 index.html、data.json、anim.js、img/。瀏覽器不讓網頁直接讀旁邊的檔案，在自己電腦看要先執行
  python -m http.server -d out/figures"""
import sys, json, base64, asyncio, pathlib, shutil
import cdp

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'out' / 'figures'
# 事件裡沒有出現、所以抓不到名字的
NAME = dict(p_chest='寶箱', p_chest_open='打開的寶箱', p_chest_empty='空寶箱', p_chest_cursed='受詛咒的寶箱', p_lamp='立燈', p_lamp_off='熄滅的立燈', p_shard='碎片', p_gate='大門', p_stairs='樓梯', p_camp='營火', p_vigil='躺好的骨兵', p_door='門', p_merchant='商人',
            p_keeper='守窗人', p_gambler='賭徒', p_ghost='幽魂', p_smith='鐵匠', s_glass='玻璃', s_shelf='書架', s_fly='飛蟲')
LIST = r'''await (async () => { while (document.title !== 'ready') await new Promise(r => setTimeout(r, 50)); const o = [], F = G.art.figures, ev = {};
  for (const e of [...G.all('event'), ...G.all('trap')]) if (e.art) (ev[e.art] = ev[e.art] || []).push(e.name);
  for (const id in F) { if (id.startsWith('pane:')) continue; const c = G.has('class', id) && G.get('class', id), m = G.has('monster', id) && G.get('monster', id), f = F[id];
    o.push({ id, g: c ? 'hero' : m ? m.boss ? 'boss' : 'foe' : id.startsWith('p_trap') ? 'trap' : 'prop', t: m ? m.tier : 0, n: c ? c.hero : m ? m.name : '', ev: ev[id] || [], w: f.w, h: f.h, gy: f.gy || f.h, top: f.top || 60, rig: f.rig || 'float', idle: f.idle || {}, acts: f.acts || {} }); }
  return JSON.stringify({ v: G.VERSION || G.version || '', o }); })()'''
# 四張插圖拼成一張大圖，網頁要載的檔案才不會太多
DRAW = r'''await (async () => { const A = G.art, r = { f: {} };
  for (const c of [1, 0]) { A.clear = c; const L = IDS.map(id => { const f = A.figures[id]; A.cache.clear(); delete f._rec; return A.atlas(id, Math.max(.62, Math.min(1.25, 720 / ((f.gy || f.h) - (f.top || 60))))); });
    const w = Math.max(...L.map(a => a.W)), P = []; let X = 0, Y = 0, h = 0, W = 0; for (const a of L) { if (X && X + a.W > w * 2) { X = 0; Y += h; h = 0; } P.push([X, Y]); X += a.W; W = Math.max(W, X); h = Math.max(h, a.H); }
    const v = document.createElement('canvas'); v.width = W; v.height = Y + h; const x = v.getContext('2d'); L.forEach((a, i) => { x.drawImage(a.color, ...P[i]); (r.f[a.id] = r.f[a.id] || {})[c] = a.parts.map(p => [p.id, p.par || '', p.pv.map(v => +v.toFixed(1)), [p.x0, p.y0, p.x1, p.y1].map(v => +v.toFixed(1)), [P[i][0] + p.u0 * a.W, P[i][1] + p.v0 * a.H, (p.u1 - p.u0) * a.W, (p.v1 - p.v0) * a.H].map(Math.round)]); });
    r[c] = v.toDataURL('image/webp', .86); for (const id of IDS) delete A.figures[id]._rec; A.cache.clear(); }
  A.clear = 1; return JSON.stringify(r); })()'''


def main():
    shutil.rmtree(OUT, ignore_errors=True); (OUT / 'img').mkdir(parents=True)

    async def go(p):
        r = await p.js(LIST)
        if r.startswith('JS ERROR'): sys.exit(r)
        d = json.loads(r)
        L = d['o']
        for i in range(0, len(L), 4):
            a = await p.js(f'const IDS={json.dumps([f["id"] for f in L[i:i + 4]])};' + DRAW)
            if a.startswith('JS ERROR'): sys.exit(a)
            a = json.loads(a)
            for f in L[i:i + 4]:
                f['now'], f['old'] = a['f'][f['id']]['1'], a['f'][f['id']]['0']; f['s'] = i // 4; f['n'] = f['n'] or NAME.get(f['id']) or '、'.join(dict.fromkeys(f.pop('ev')))
                f.pop('ev', 0)
                if not f['n']: print('沒有名字：', f['id'])
            for k, n in (('1', 'now'), ('0', 'old')): (OUT / 'img' / f'{n}-{i // 4}.webp').write_bytes(base64.b64decode(a[k].split(',')[1]))
        return d
    cdp.start(); d = asyncio.run(cdp.with_page(go, 'tools/gallery.html?fig=fighter&s=.1'))
    (OUT / 'data.json').write_text(json.dumps(d['o'], ensure_ascii=False, separators=(',', ':')).replace('},{"id"', '},\n{"id"'), encoding='utf-8')
    shutil.copy(ROOT / 'src/gfx/anim.js', OUT / 'anim.js'); shutil.copy(ROOT / 'tools/figures.html', OUT / 'index.html')
    print(len(d['o']), '張', sum(p.stat().st_size for p in OUT.rglob('*.*')) // 1024, 'KB')


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8'); main()
