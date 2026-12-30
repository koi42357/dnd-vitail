"""把 freesound 上的 CC0 實錄做成遊戲音效：抓預覽檔 → 剪段 → 響度對齊原本的合成音 → 壓成 MP3。

    pip install numpy scipy              （另外要有 curl 與 ffmpeg）
    python tools/samples/foley.py        產生 audio/fx.mp3、audio/amb_*.mp3 與 src/audio/foley.js

原始檔快取在 out/samples/foley/，不進版控。來源與授權見 audio/README.md。
音效 id 要和 src/audio/sfx.js 一樣（合成音就是它的替身）；同一個 id 有兩段時遊戲會輪流播。"""
import json, pathlib, subprocess
import numpy as np
from scipy.signal import butter, sosfilt

ROOT = pathlib.Path(__file__).resolve().parents[2]; RAW = ROOT / 'out/samples/foley'; SR = 44100

# 音效 id: (原本合成音最響 100 毫秒的音量 dB, [(freesound 預覽檔, 起秒, 迄秒), …])
SFX = {
    'fx_slash': (-15.57, [('441/441666_3928631', .03, .75), ('323/323526_4336114', .08, .62)]),
    'fx_heavy': (-14.67, [('414/414296_6629239', 0, .6), ('276/276600_464940', .2, .66)]),
    'fx_mace': (-14.49, [('733/733887_6703998', 0, .7), ('321/321482_5485024', .17, 1.0)]),
    'fx_punch': (-15.74, [('517/517744_9996727', .46, .78), ('564/564230_10435241', .45, .82)]),
    'fx_claw': (-17.94, [('522/522169_11537497', .08, .55), ('522/522169_11537497', 1.9, 2.4)]),
    'fx_whip': (-17.11, [('51/51755_616218', .02, .3), ('72/72191_1070711', .02, .4)]),
    'fx_arrow': (-15.74, [('205/205938_3842302', .08, .5), ('161/161098_1350353', .04, .29)]),
    'block': (-14.82, [('370/370203_4682356', 0, .7), ('138/138487_758593', 0, .21)]),
    'hurt': (-15.18, [('515/515624_6769489', 0, .3)]),                     # 受傷固定同一個嗓音，不輪流
    'hurt_big': (-15.01, [('416/416838_8247784', .14, .85)]),
    'foe_growl': (-17.33, [('13/13789_4524', 0, 1.65), ('342/342204_3908740', .1, 1.8)]),
    'foe_bark': (-15.12, [('332/332176_3474310', .12, .92), ('420/420447_2402876', 0, .45)]),
    'foe_hiss': (-19.74, [('540/540162_7898982', .9, 2.4), ('553/553374_3940234', .35, 1.7)]),
    'foe_squish': (-18.59, [('445/445968_9159316', .13, .6), ('445/445109_9159316', 0, .36)]),
    'foe_bone': (-17.38, [('202/202091_3756348', .73, 1.7), ('134/134025_1911785', .53, 1.15)]),
    'boss_dragon': (-16.3, [('85/85568_1206321', 0, 1.9), ('442/442964_71257', 0, 3.05)]),
    'glass_shatter': (-15.6, [('221/221528_1038806', .32, 1.2), ('156/156578_1480854', 0, 1.1)]),
    'door_open': (-16.41, [('125/125957_981397', .25, 2.15), ('402/402465_706234', 0, 1.4)]),
    'step_stone': (-15.53, [('197/197780_2475994', .04, .34), ('390/390764_7350412', .03, .22)]),
    'coin': (-17.86, [('17/17502_60285', .25, 1.1), ('338/338260_4136102', .27, .9)]),
    # 第二批：其他打擊、叫聲、首領、腳步與探索
    'fx_stab': (-16.32, [('179/179222_3337554', 0.14, 0.55), ('344/344404_4986214', 0.35, 0.5)]),
    'fx_bite': (-15.92, [('348/348112_6142149', 0, 0.25), ('392/392883_3530854', 0, 0.6)]),
    'fx_kick': (-16.0, [('332/332056_71257', 0, 0.28), ('348/348242_4067257', 0, 0.4)]),
    'fx_hammer': (-15.48, [('270/270588_3094998', 0.41, 1.1), ('270/270589_3094998', 0.27, 1.1)]),
    'sw_blade': (-18.85, [('367/367182_5065048', 0.12, 0.45), ('60/60024_71257', 0.08, 0.4)]),
    'sw_heavy': (-17.16, [('475/475135_2927958', 0.12, 0.45), ('485/485279_9961300', 0.03, 0.25)]),
    'sw_bow': (-17.79, [('536/536068_10912485', 0.035, 0.2), ('394/394179_7280678', 0.09, 0.26)]),
    'sw_wing': (-17.09, [('389/389634_6068748', 0.12, 0.5), ('240/240476_1662097', 0.07, 0.6)]),
    'foe_shriek': (-17.77, [('580/580775_7802703', 0.92, 2.05), ('427/427412_4937681', 0, 1.3)]),
    'foe_clank': (-18.6, [('616/616492_702542', 0.1, 0.5), ('176/176226_409133', 0, 0.58)]),
    'foe_cackle': (-17.53, [('202/202096_3756348', 0.4, 1.9), ('205/205751_2389125', 0.03, 0.95)]),
    'foe_skitter': (-19.17, [('175/175228_197944', 0.25, 1.7), ('125/125648_1431924', 0, 1.05)]),
    'foe_rock': (-17.35, [('347/347149_5501146', 0.1, 0.65), ('530/530987_5911297', 0, 1.5)]),
    'foe_chant': (-18.74, [('533/533203_11319998', 0.4, 2)]),
    'boss_bonelord': (-18.03, [('559/559558_7817976', 0.2, 2.6)]),
    'boss_mother': (-17.78, [('188/188384_3501487', 0.2, 1.1)]),
    'boss_smith': (-16.55, [('267/267240_4450479', 0.6, 2.8)]),
    'boss_abbot': (-17.56, [('643/643741_12064174', 0.2, 3)]),
    'boss_queen': (-16.82, [('398/398278_5106192', 1.7, 3.8)]),
    'step_dirt': (-16.43, [('370/370367_6142149', 0.08, 0.28), ('487/487862_4763661', 0, 0.25)]),
    'step_metal': (-15.05, [('398/398554_7590843', 0, 0.2), ('397/397286_7575571', 0, 0.4)]),
    'step_ice': (-15.75, [('778/778568_8927049', 0, 0.35), ('384/384422_5450487', 0, 0.45)]),
    'step_grass': (-15.75, [('151/151235_140737', 0.08, 0.3), ('396/396016_5937039', 0, 0.35)]),
    'step_marble': (-15.55, [('390/390762_7350412', 0, 0.2), ('32/32646_280535', 0, 0.2)]),
    'chest_open': (-18.09, [('573/573654_6614920', 0.15, 1.6), ('377/377552_1196472', 0.03, 0.75)]),
    'unlock': (-17.43, [('418/418846_6616210', 0.25, 0.65), ('147/147347_1022869', 1.15, 2.2)]),
    'trap_spikes': (-17.15, [('443/443806_5701973', 0, 0.23), ('766/766480_11227086', 0.08, 0.6)]),
    'page': (-20.0, [('397/397548_6142149', 0.04, 0.42), ('346/346835_2816123', 0.06, 0.35)]),
}
# 環境聲（地點 → freesound 預覽檔）：取最平穩的一段做成循環
AMB = {'crypt': '177/177958_985466', 'sanctum': '363/363092_6612464', 'garden': '175/175020_2979997', 'frost': '69/69512_995351',
       'fungal': '553/553080_9250976', 'foundry': '173/173991_2022935', 'cathedral': '451/451924_612689'}
PAD = .5   # 循環檔頭尾多放半秒，遊戲只在中間繞，MP3 頭尾的空白不會聽到


def load(src):
    p = RAW / (src.split('/')[1] + '.mp3')
    if not p.exists():
        p.parent.mkdir(parents=True, exist_ok=True)
        subprocess.run(['curl', '-sfL', '-m', '90', '-A', 'Mozilla/5.0', '-o', str(p), f'https://cdn.freesound.org/previews/{src}-hq.mp3'], check=True)
    d = subprocess.run(['ffmpeg', '-v', 'quiet', '-i', str(p), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(d, np.float32).astype(float)


def weighted(x):   # 近似人耳：砍掉 100 Hz 以下、2 kHz 以上略加強
    y = sosfilt(butter(2, 100, 'hp', fs=SR, output='sos'), x); return y + .5 * sosfilt(butter(1, 2000, 'hp', fs=SR, output='sos'), y)


def loud(x):   # 最響的 100 毫秒
    n = int(SR * .1); y = weighted(x) ** 2; c = np.concatenate([[0], np.cumsum(y)]); m = min(len(y), n)
    return float(np.sqrt(max((c[m:] - c[:-m]).max() / n, 1e-12)))


def limit(x, top=.84):   # 超過上限的尖峰軟性壓下
    a = np.abs(x); k = top * .6; return np.where(a <= k, x, np.sign(x) * (k + (top - k) * np.tanh((a - k) / (top - k))))


def mp3(x, rate):
    return subprocess.run(['ffmpeg', '-v', 'quiet', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', rate, '-f', 'mp3', '-'],
                          input=x.astype(np.float32).tobytes(), capture_output=True, check=True).stdout


def clip(src, a, b, db):
    x = sosfilt(butter(2, 50, 'hp', fs=SR, output='sos'), load(src)[int(a * SR):int(b * SR)])
    fi, fo = int(.002 * SR), min(int(.06 * SR), len(x) // 3); x[:fi] *= np.linspace(0, 1, fi); x[-fo:] *= np.linspace(1, 0, fo) ** 2
    for _ in range(3): x = limit(x * min(30, 10 ** (db / 20) / loud(x)))
    return x


def loop(src):
    x = sosfilt(butter(2, 60, 'hp', fs=SR, output='sos'), load(src)); F = 2 * SR; D = min(20 * SR, len(x) - F - SR)
    rms = np.array([np.sqrt(np.mean(x[k:k + SR] ** 2)) for k in range(0, len(x) - SR, SR)]); W = D // SR + 2
    s0 = int(np.argmin([rms[k:k + W].max() / (np.median(rms[k:k + W]) + 1e-9) for k in range(len(rms) - W)])) if len(rms) > W else 0   # 避開突然的大聲
    seg = x[s0 * SR:s0 * SR + D + F]; r = np.linspace(0, 1, F); y = seg[:D].copy(); y[:F] = y[:F] * np.sin(r * np.pi / 2) + seg[D:D + F] * np.cos(r * np.pi / 2)
    y = limit(y * min(40, 10 ** (-30 / 20) / np.sqrt(np.mean(weighted(y) ** 2)))); n = int(PAD * SR)
    return np.concatenate([y[-n:], y, y[:n]]), len(y) / SR


def main():
    out = ROOT / 'audio'; out.mkdir(exist_ok=True); blob = b''; sfx = {}; amb = {}
    for k, (db, L) in SFX.items():
        sfx[k] = []
        for src, a, b in L:
            m = mp3(clip(src, a, b, db), '96k'); sfx[k].append([len(blob), len(m)]); blob += m
    (out / 'fx.mp3').write_bytes(blob)
    for k, src in AMB.items():
        y, d = loop(src); (out / f'amb_{k}.mp3').write_bytes(mp3(y, '80k')); amb[k] = [PAD, round(PAD + d, 5)]
    js = ('/* 實錄音效的對照表：由 tools/samples/foley.py 產生，不要手改。錄音在 audio/，來源與授權見 audio/README.md\n'
          '   sfx 音效 id：audio/fx.mp3 裡每一段的 [位元組起點, 長度]（每段是獨立的 MP3）；amb 地點：audio/amb_<地點>.mp3 的循環起點與終點（秒） */\n'
          "(function (G) {\n  'use strict';\n  G.audioFoley = {\n    sfx: {\n"
          + ',\n'.join(f'      {k}: {json.dumps(v, separators=(", ", ": "))}' for k, v in sfx.items())
          + '\n    },\n    amb: {' + ', '.join(f'{k}: {json.dumps(v)}' for k, v in amb.items()) + '}\n  };\n})(globalThis.G);\n')
    (ROOT / 'src/audio/foley.js').write_text(js, encoding='utf-8', newline='\n')
    print(f'fx.mp3 {len(blob) / 1024:.0f} KB，' + '、'.join(f'amb_{k} {(out / f"amb_{k}.mp3").stat().st_size / 1024:.0f} KB' for k in AMB))


main()
