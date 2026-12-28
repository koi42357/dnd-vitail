"""把公開的樂器錄音做成遊戲用的取樣：抓原始檔 → 剪短 → 長音做循環 → 對齊音量 → 壓成 MP3。

    pip install numpy scipy soundfile        （另外要有 curl 與 ffmpeg）
    python tools/samples/make.py             產生 audio/*.mp3 與 src/audio/samples.js
    python tools/samples/make.py --all 目錄  全部樂器都做，輸出到別的目錄（遊戲只放曲譜用到的）

原始錄音只從官方壓縮檔裡抓需要的幾個檔案，快取在 out/samples/，不進版控。來源與授權見 audio/README.md。
要加樂器：在下面的 battle1() 這類函式加一段，並在 ALT 指定替身（錄音沒載到時頂上的合成樂器）。"""
import os
os.environ['OPENBLAS_NUM_THREADS'] = '1'   # 矩陣很小，多執行緒反而會互相搶，慢上幾十倍
import io, json, pathlib, re, subprocess, sys, zipfile
from concurrent.futures import ThreadPoolExecutor
import numpy as np, soundfile as sf
from scipy.signal import fftconvolve, lfilter, resample_poly

ROOT = pathlib.Path(__file__).resolve().parents[2]; RAW = ROOT / 'out/samples'; SR = 44100
VSCO = 'https://s3.amazonaws.com/VersilianStudios/VSCO-2.1-XRNI-20170216.zip'
VCSL = 'https://www.dropbox.com/s/t9i75ur4i0x0n1j/VCSL-1.2.2-RC.zip?dl=1'

# 樂器：(替身, 起音秒, 收音秒)。RING：短音敲完後幾秒開始收，沒列的整段放完
RING = dict(xDum=.45, xTai=.8, xTimp=.6, xBrs=.5, xOst=.3, xMar=.5, xAnv=.9)
ALT = dict(xPad=('str', .12, .5), xVln=('viol', .03, .25), xVc=('viol', .05, .3), xFl=('flute', .03, .18), xHn=('choirO', .05, .45), xGls=('glass', .12, .8), xHarp=('lute', 0, .4), xGlk=('gbell', 0, .5), xBell=('bell', 0, 1.5),
           xBass=('bass', 0, .2), xOst=('strS', 0, .16), xBrs=('brS', 0, .25), xDum=('dum', 0, .3), xTak=('tak', 0, .2), xKah=('kah', 0, .15), xTai=('taiko', 0, .5), xShk=('shaker', 0, .1), xRise=('rise', 0, .1),
           xHps=('hpsi', 0, .2), xOrgS=('organS', .06, .4), xOrgF=('organF', .03, .3), xTimp=('timp', 0, .5), xAnv=('anvil', 0, .3),
           xLow=('str', .15, .5), xTrem=('strT', .1, .4), xPiz=('pizz', 0, .25), xBra=('brass', .04, .25), xLut=('lute', 0, .35), xMar=('bub', 0, .2), xKal=('kali', 0, .4), xWood=('wood', 0, .1), xStk=('stick', 0, .1), xTam=('tamb', 0, .15), xCym=('cym', 0, .8))


# ---------- 遠端壓縮檔：只下載要用的部分 ----------
class Remote(io.RawIOBase):
    def __init__(self, url):
        head = subprocess.run(['curl', '-sL', '-m', '60', '-r', '0-0', '-D', '-', '-o', os.devnull, url], capture_output=True, text=True).stdout
        self.url = url; self.pos = 0; self.size = int(re.findall(r'(?i)content-range: bytes 0-0/(\d+)', head)[-1])
    def readable(self): return True
    def seekable(self): return True
    def tell(self): return self.pos
    def seek(self, o, w=0): self.pos = [o, self.pos + o, self.size + o][w]; return self.pos
    def readinto(self, b):
        if self.pos >= self.size: return 0
        end = min(self.size, self.pos + len(b)) - 1
        for _ in range(3):
            d = subprocess.run(['curl', '-sL', '-m', '90', '-r', f'{self.pos}-{end}', self.url], capture_output=True).stdout
            if len(d) == end - self.pos + 1: break
        else: raise IOError('下載中斷：' + self.url)
        b[:len(d)] = d; self.pos += len(d); return len(d)


_zip = {}
def remote(url, match, name):
    """壓縮檔裡第一個符合 match 的檔案，存進快取後回傳路徑"""
    p = RAW / name
    if not p.exists():
        if url not in _zip: _zip[url] = zipfile.ZipFile(io.BufferedReader(Remote(url), 1 << 20))
        d = _zip[url].read(next(n for n in _zip[url].namelist() if match(n))); p.parent.mkdir(parents=True, exist_ok=True); p.write_bytes(d)
    return p


def read(src):
    x, sr = sf.read(src, always_2d=True); assert sr in (44100, 48000)
    return (x if sr == SR else resample_poly(x, 147, 160, axis=0)).astype(np.float64)


def vcsl(name):
    """VCSL 的一個檔案（檔名）"""
    return read(remote(VCSL, lambda n: n.endswith('/' + name), 'vcsl/' + name.replace('#', 's')))


def vsco(kit, note, tag=''):
    """VSCO 2 的一個音：樂器、MIDI 音高、檔名要包含的字"""
    z = zipfile.ZipFile(remote(VSCO, lambda n: n == kit + '.xrni', f'vsco/{kit}.xrni')); xml = z.read('Instrument.xml').decode()
    notes = re.findall(r'<Sample>.*?<Name>(.*?)</Name>.*?<BaseNote>(\d+)</BaseNote>', xml, re.S)
    hit = sorted((nm, i) for i, (nm, b) in enumerate(notes) if int(b) == note and tag in nm)[0]
    return read(io.BytesIO(z.read(next(n for n in z.namelist() if n.startswith(f'SampleData/Sample{hit[1]:02d}')))))


# ---------- 聲音處理 ----------
def coef(kind, f, q, g):
    A = 10 ** (g / 40); w = 2 * np.pi * f / SR; c = np.cos(w); a = np.sin(w) / 2 / q
    if kind == 'hp': b, d = [(1 + c) / 2, -(1 + c), (1 + c) / 2], [1 + a, -2 * c, 1 - a]
    else:
        s = 2 * np.sqrt(A) * a
        b = [A * ((A + 1) + (A - 1) * c + s), -2 * A * ((A - 1) + (A + 1) * c), A * ((A + 1) + (A - 1) * c - s)]; d = [(A + 1) - (A - 1) * c + s, 2 * ((A - 1) - (A + 1) * c), (A + 1) - (A - 1) * c - s]
    return np.array(b) / d[0], np.array(d) / d[0]


def loud(x, win):
    """和 dsp.js 的 loud 相同：K 加權後，最響的 win 秒的均方根"""
    e = sum(lfilter(*coef('hp', 50, .5, 0), lfilter(*coef('hs', 1500, .707, 4), c)) ** 2 for c in x.T)
    W = int(win * SR); s = np.concatenate([[0], np.cumsum(e)]); k = min(W, len(e)); return np.sqrt((s[k:] - s[:-k]).max() / W)


mono = lambda x: x.mean(1, keepdims=True)
lowcut = lambda x: lfilter(*coef('hp', 30, .7, 0), x, axis=0)
smooth = lambda x, w: fftconvolve(x, w / w.sum(), 'same')
rms = lambda m, w: np.sqrt(np.maximum(1e-14, smooth(m * m, w)))
pitched = lambda x, k: np.interp(np.arange(int(len(x) / k)) * k, np.arange(len(x)), x[:, 0])[:, None]


def fade(x, a=60, b=0):
    x = x.copy(); x[:a] *= np.linspace(0, 1, a)[:, None]
    if b: x[-b:] *= (np.cos(np.linspace(0, np.pi, b)) / 2 + .5)[:, None]
    return x


def pitch(x, near):
    """在 near（MIDI）附近 ±90 音分量出實際音高"""
    m = x[:, 0]; e = np.abs(m); s = np.argmax(e > e.max() * .3); y = m[s + int(.08 * SR):][:int(1.6 * SR)]; n = 1 << 18
    S = np.abs(np.fft.rfft(y * np.hanning(len(y)), n)); c = np.arange(-90, 91); g = 440 * 2 ** ((near + c / 100 - 69) / 12)
    return near + c[sum(np.sqrt(S[(g * h * n / SR + .5).astype(int)]) / h ** .3 for h in range(1, 7)).argmax()] / 100


def shot(x, d, on=.12, tail=None):
    """短音：對齊起音，留 d 秒"""
    x = lowcut(x); e = np.abs(x.mean(1)); i = max(0, np.argmax(e > on * e.max()) - int(.004 * SR)); return fade(x[i:i + int(d * SR)], 40, int((tail or d * .35) * SR))


def loop(x, start=.75, length=2.2, cross=.4, on=.3, flat=.5):
    """長音：保留起音，後面接一段聽不出接縫的循環。回傳 (波形, 循環起點秒, 循環終點秒)"""
    x = lowcut(x); e = rms(x.mean(1), np.ones(882)); x = x[max(0, np.argmax(e > on * np.median(e[SR // 2:4 * SR])) - int(.012 * SR)):]
    e = rms(x.mean(1), np.hanning(int(flat * SR))); a, n, xf = int(start * SR), int(length * SR), int(cross * SR)
    g = np.ones(len(x)); g[a:] = np.clip(e[a:a + 2 * n].mean() / e[a:], .5, 2); g[:a] = np.linspace(1, g[a], a); x = x * g[:, None]; m = x.mean(1)   # 音量起伏拉平
    ref = m[a - xf:a]; lo = a + n - SR // 4; w = m[lo - xf:min(a + n + SR // 4, len(m) - xf - 4000)]; q = np.cumsum(np.concatenate([[0], w * w])); q = q[xf:] - q[:-xf]
    c = fftconvolve(w, ref[::-1], 'valid') / np.sqrt((ref @ ref) * q + 1e-12); b = lo + int(c.argmax()); like = np.clip(c.max(), 0, 1)               # 波形最像的接點
    P = int(.08 * SR); y = x[:b + P].copy(); u = np.linspace(0, np.pi / 2, xf)[:, None]; p, r = np.cos(u), np.sin(u); y[b - xf:b] = (x[b - xf:b] * p + x[a - xf:a] * r) / np.sqrt(p * p + r * r + 1.2 * like * p * r)
    z = np.concatenate([y[a:b]] * 3); q = rms(z.mean(1), np.hanning(int(.12 * SR)))[b - a:2 * (b - a)]; k = np.clip(.6 * np.median(q) / q, 1, 2.5)
    y[a:b] *= smooth(np.concatenate([k] * 3), np.hanning(2205))[b - a:2 * (b - a), None]; y[b:b + P] = y[a:a + P]                                    # 接縫附近互相抵消的凹陷補回來；尾巴多留 80 毫秒給解碼誤差
    return fade(y, 300), a / SR, b / SR


# ---------- 樂器清單 ----------
OUT = {}; INFO = {}
def add(inst, z, v, x, root, win=.25, ls=None, le=None, q=4): OUT.setdefault(inst, []).append(dict(z=z, v=v, x=x * (.1 / loud(x, win)), root=root, ls=ls, le=le, q=q))
def sustain(inst, zones, stereo=False, q=4, near=None, **k):
    for z, x, base in zones: x = x if stereo else mono(x); r = pitch(mono(x), base); y, a, b = loop(x, **k); add(inst, z, 0, y, r, 1, a, b, q)
def struck(inst, zones, d, on=.12):
    for z, x in zones: y = shot(mono(x), d, on=on); add(inst, z, 0, y, pitch(y, z))
def drum(inst, hits, d, q=4, **k):
    for v, mix in enumerate(hits): n = 4 * SR; add(inst, 0, v, shot(sum(g * np.pad(mono(vcsl(f))[:n], ((0, max(0, n - len(vcsl(f)))), (0, 0))) for f, g in mix), d, **k), 60, q=q)


def battle1():
    C, A, N = 'CelloEnsSusVib', 'ViolaEnsSusVib', 'ViolinEnsSusVib'
    sustain('xPad', [(z, vsco(k, b, 'v1'), b) for z, k, b in ((53, C, 53), (57, A, 59), (62, A, 62), (66, N, 66), (69, N, 69), (73, N, 72), (79, N, 79), (84, N, 83))], stereo=True, q=5)
    sustain('xVln', [(b, vsco('SViolinVib', b, '_f'), b) for b in (60, 64, 67, 72, 76, 81, 84)], length=2.4)
    sustain('xVc', [(b, vsco(C, b, 'v1'), b) for b in (50, 53, 57, 60, 64, 67, 71)], length=2)
    sustain('xFl', [(b, vsco('FluteSusVib', b, 'v1_1'), b) for b in (64, 69, 72, 76, 81, 84, 88)], length=2)
    sustain('xHn', [(b, vsco('FHornSus', b, '_v1' if b == 74 else '_v2'), b) for b in (50, 53, 57, 60, 74)], length=1.8)
    sustain('xGls', [(round(b), vcsl(f)[2 * SR:], b) for b, f in ((75.33, 'glass1_D#4_Slow_1_Main.wav'), (77.89, 'glass2_F#4_Slow_1_Main.wav'), (82.54, 'glass3_A#4_Slow_1_Main.wav'), (86.05, 'glass4_D5_Slow_2_Main.wav'))], q=5, length=2.4, on=.2, flat=.25)
    struck('xHarp', [(b, vcsl(f'EWHarp_Normal_{n}_v3_RR1.wav')) for b, n in ((40, 'E1'), (46, 'A#1'), (50, 'D2'), (54, 'F#2'), (58, 'A#2'), (62, 'D3'), (66, 'F#3'), (70, 'A#3'), (74, 'D4'), (78, 'F#4'), (84, 'C5'), (90, 'F#5'))], 1.9)
    struck('xGlk', [(b, vcsl(f'glock_soft_{n}.wav')) for b, n in ((79, 'G4_01'), (84, 'C5_02'), (91, 'G5_01'), (96, 'C6_01'))], 2.2)
    cello = (36, 40, 43, 47, 50, 53, 57, 60, 64)
    for b in (28, 31, 34, 38, 42, 45, 49, 52):   # 低音提琴撥奏，疊一層高八度的大提琴撥奏，手機喇叭才聽得到
        x = mono(vsco('ContrabassPizz', b, 'rr1')); r = pitch(x, b); h = min(cello, key=lambda k: abs(k - b - 12)); y = mono(vsco('CelloEnsPizz', h, '_v1_rr1')); x = shot(x, 1.4); y = shot(pitched(y, 2 ** ((r + 12 - pitch(y, h)) / 12)), 1.4)
        n = min(len(x), len(y)); add('xBass', b, 0, fade(x[:n] / loud(x, .25) + .75 * y[:n] / loud(y, .25), 40, 12000), r)
    for b, k, t in [(31, 'ContrabassSpic', '_v3')] + [(b, 'CelloEnsSpic', '_v2') for b in (36, 40, 43, 47, 50, 53, 57)] + [(b, 'ViolaEnsSpic', '_v2') for b in (62, 69)] + [(b, 'ViolinEnsSpic', '_v2') for b in (76, 83)]:
        for v in (0, 1): x = mono(vsco(k, b, f'{t}_rr{v + 1}')); add('xOst', b, v, shot(x, .5, on=.25, tail=.25), pitch(x, b))
    for z, t, h in ((47, 46, 46), (50, 53, 50), (53, 53, 53), (58, 58, 57), (62, 62, 60), (66, 65, 60)):   # 長號加法國號
        a, c = (shot(pitched(x, 2 ** ((z - pitch(x, b)) / 12)), 1.1, on=.2) for x, b in ((mono(vsco('TromboneStac', t, '_v3_rr1')), t), (mono(vsco('FHornStac', h, '_v3_rr1')), h))); n = min(len(a), len(c))
        add('xBrs', z, 0, fade(a[:n] / loud(a, .25) + .8 * c[:n] / loud(c, .25), 40, 8000), z)
    drum('xDum', [one(f'HDrumL_Hit_v3_rr{k}_Sum.wav') for k in (1, 2)], 1.1); drum('xTak', [one(f'Darbuka_2_hit_vl2_rr{k}.wav') for k in (1, 2)], .4); drum('xKah', [one(f'HDrumS_HitMuted_v3_rr{k}_Sum.wav') for k in (1, 2)], .35)
    drum('xTai', [[(f'BDrumNew_hit_v7_rr{k}_Sum.wav', 1), (f'TomH_HitM_v4_rr{k}_Mid.wav', .6)] for k in (1, 2)], 1.8)
    drum('xShk', [one(f'Mid_Shaker{f}.wav') for f in ('HighFaster_Up_rr1', 'HighFaster_Up_rr2', 'LowFaster_Up_rr1')], .14, q=3, on=.03, tail=.04)
    x = mono(vcsl('susCymb1_cresc_2s.wav')); k = int(rms(x[:, 0], np.ones(2205)).argmax()); x = fade(x[:k + int(2.5 * SR)], 2000, 60000)
    add('xRise', 0, 0, np.pad(x, ((max(0, int(2.2 * SR) - k), 0), (0, 0)))[max(0, k - int(2.2 * SR)):], 60, .5); INFO['xRise'] = dict(keep=1)   # 最響的時間對齊 2.2 秒，和合成的 rise 一樣，落在下一小節第一拍
    for z, f in ((48, 'C3_f_rr1'), (54, 'F#3_fff_rr1'), (60, 'C4_ff_rr2'), (64, 'E4_ff_rr2')): add('xBell', z, 0, shot(mono(vcsl(f'chimes_{f}.wav')), 5), z)   # 管鐘的敲擊音高來自一串泛音，量不準，直接用標示的音高（低一個八度，聽起來才像大鐘）


def others():
    struck('xHps', [(b, vcsl(f'Harpsi2_Normal_{n}_rr1_Main.wav')) for b, n in ((44, 'G#1'), (50, 'D2'), (54, 'F#2'), (58, 'A#2'), (62, 'D3'), (66, 'F#3'), (70, 'A#3'), (74, 'D4'), (78, 'F#4'), (84, 'C5'))], 1)
    for inst, f in (('xOrgS', 'NT5_Man3Quiet_{}_rr1.wav'), ('xOrgF', 'Rode_Man3Open_{}.wav')): sustain(inst, [(b, vcsl(f.format(n)), b) for b, n in ((36, 'C1'), (48, 'C2'), (57, 'A2'), (63, 'D#3'), (69, 'A3'), (75, 'D#4'), (84, 'C5'))], length=1.8, start=.6, flat=.8)
    for b in (42, 46):   # 定音鼓：泛音不整齊，直接取最響的那條
        x = mono(vsco('Timpani', b, '_v3_rr1')); y = x[int(.06 * SR):][:SR, 0]; S = np.abs(np.fft.rfft(y * np.hanning(len(y)), 1 << 18)); m = 69 + 12 * np.log2(np.maximum(np.arange(len(S)) * SR / (1 << 18), 1) / 440); k = np.where(abs(m - b) < 1.6)[0]; add('xTimp', b, 0, shot(x, 1.8), m[k[S[k].argmax()]])
    drum('xAnv', [[(f'Anvil_Hit{k}_v3_rr1_Mid.wav', 1)] for k in (2, 1)], 1.3)
    sustain('xLow', [(b, vsco('ContrabassSusVB', b, 'v1'), b) for b in (31, 36)] + [(b, vsco('CelloEnsSusVib', b, 'v1'), b) for b in (40, 43, 47, 50)], length=2)
    sustain('xTrem', [(b, vsco(k, b, 'v1'), b) for k, b in [('CelloEnsTrem', b) for b in (50, 57)] + [('ViolaEnsTrem', 62)] + [('ViolinEnsTrem', b) for b in (69, 76, 83)]], length=1.8, start=.5)
    struck('xPiz', [(b, vsco('ContrabassPizz', b, 'rr1')) for b in (31, 34)] + [(b, vsco('CelloEnsPizz', b, '_v1_rr1')) for b in (40, 47, 53)] + [(b, vsco('ViolaEnsPizz', b, '_v1_rr1')) for b in (59, 65)] + [(b, vsco('ViolinEnsPizz', b, '_v1_rr1')) for b in (69, 76)], 1)
    sustain('xBra', [(b, vsco('TubaSus', b, '_v2'), b) for b in (34, 39)] + [(b, vsco('TromboneSus', b, '_v3'), b) for b in (46, 50, 53, 60, 65)] + [(b, vsco('TrumpetSus', b, '_v3'), b) for b in (70, 74)], length=1.8, start=.6)
    struck('xLut', [(b, vcsl(f'Strumstick_Finger_{n}_vl2_rr{k}.wav')) for b, n, k in ((50, 'Str1_Main_D2', 1), (55, 'Str1_Main_G2', 1), (59, 'Str2_Main_B2', 1), (62, 'Str2_Main_D3', 1), (67, 'Str3_Main_G3', 1), (71, 'Str3_Main_B3', 1), (74, 'Str3_Main_D4', 1), (79, 'Str3_Main_G4', 2))], 1.8)
    struck('xMar', [(b, vcsl(f'Marimba_hit_Outrigger_{n}_med_01.wav')) for b, n in ((59, 'B2'), (65, 'F3'), (72, 'C4'), (79, 'G4'))], .8)
    struck('xKal', [(b, vcsl(f'MBira3_pluck_Main_{n}_50_100_rr2.wav')) for b, n in ((70, 'A#3_k18'), (74, 'D4_k19'), (79, 'G4_k22'), (85, 'C#5_k24'), (92, 'G#5_k26'))], 1)
    drum('xWood', [one('wood_click_f_rr1.wav'), one('wood_click_f_rr2.wav')], .35); drum('xStk', [one('Claves2_Hit_v2_rr1_Mid.wav'), one('Claves2_Hit_v3_rr1_Mid.wav')], .2)
    drum('xTam', [one('Tamb1_Hit_v2_rr1_Mid.wav'), one('Tamb1_Hit_v1_rr1_Mid.wav')], .4); drum('xCym', [one('cymbal_crash1_ff2.wav')], 3.5, tail=2.5)


one = lambda f: [(f, 1)]
SETS = [battle1, others]


# ---------- 輸出 ----------
def mp3(d):
    d['g'] = max(1, np.abs(d['x']).max() / .95); b = io.BytesIO(); sf.write(b, d['x'] / d['g'], SR, format='WAV', subtype='PCM_24')
    return subprocess.run(['ffmpeg', '-v', 'error', '-i', 'pipe:0', '-codec:a', 'libmp3lame', '-q:a', str(d['q']), '-f', 'mp3', 'pipe:1'], input=b.getvalue(), capture_output=True, check=True).stdout


def main():
    every = '--all' in sys.argv; base = pathlib.Path(sys.argv[sys.argv.index('--all') + 1]).resolve() if every else ROOT
    for f in SETS: f()
    (base / 'audio').mkdir(parents=True, exist_ok=True); (base / 'src/audio').mkdir(parents=True, exist_ok=True); S = {}; size = mem = 0; used = set(re.findall(r"'(x[A-Z]\w+)'", (ROOT / 'src/audio/tracks.js').read_text()))   # 遊戲只放曲譜用到的樂器
    if not every: [f.unlink() for f in (base / 'audio').glob('x*.mp3') if f.stem not in used]
    num = lambda x, n=3: float(round(float(x), n))
    with ThreadPoolExecutor(4) as pool:
        for inst, L in OUT.items():
            if not every and inst not in used: continue
            alt, a, r = ALT[inst]; at = 0; seg = []; parts = list(pool.map(mp3, L))
            for d, p in zip(L, parts): seg.append(dict(z=d['z'], v=d['v'], root=num(d['root']), g=num(d['g']), at=at, len=len(p), **({'ls': num(d['ls'], 5), 'le': num(d['le'], 5)} if d['le'] else {}))); at += len(p); mem += d['x'].size * 48000 * 4 / SR
            (base / 'audio' / f'{inst}.mp3').write_bytes(b''.join(parts)); S[inst] = dict(alt=alt, a=a, r=r, **({'ring': RING[inst]} if inst in RING else {}), **INFO.get(inst, {}), seg=seg); size += at; print(f'{inst:7} {len(L):3} 段 {at / 1e3:5.0f} KB')
    rows = ',\n'.join(f'    {i}: ' + re.sub(r'"(\w+)":', r'\1:', json.dumps(s, separators=(', ', ': '))).replace('"', "'") for i, s in S.items())
    (base / 'src/audio/samples.js').write_text(f'''/* 樂器錄音的對照表：由 tools/samples/make.py 產生，不要手改。錄音在 audio/<名稱>.mp3，來源與授權見 audio/README.md
   alt 替身：錄音還沒載到時改用的合成樂器；a、r 起音與收音秒數；ring 短音敲完後幾秒開始收（同 dsp.js 的 ring，沒有就整段放完）；keep 開頭的空白是刻意留的，不要裁
   seg 每一段：z 代表的 MIDI 音高、v 第幾種敲法、root 實際音高（MIDI，可有小數）、g 解碼後要乘回的音量、at 與 len 在檔案裡的位元組位置（每段是獨立的 MP3）、ls 與 le 循環起點與終點（秒，沒有就是不循環） */
(function (G) {{
  'use strict';
  G.audioSamples = {{
{rows}
  }};
}})(globalThis.G);
''', encoding='utf-8')
    print(f'合計 {size / 1e6:.2f} MB，解碼後約 {mem / 1e6:.0f} MB')


if __name__ == '__main__': main()
