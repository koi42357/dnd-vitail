"""把 freesound 上的 CC0 實錄做成遊戲音效：抓預覽檔 → 剪段 → 響度對齊原本的合成音 → 壓成 MP3。

    pip install numpy scipy              （另外要有 curl 與 ffmpeg）
    python tools/samples/foley.py        產生 audio/fx.mp3、audio/amb_*.mp3 與 src/audio/foley.js

原始檔快取在 out/samples/foley/，不進版控。來源與授權見 audio/README.md。
音效 id 要和 src/audio/sfx.js 一樣（合成音就是它的替身）；同一個 id 有兩段時遊戲會輪流播。"""
import re, json, pathlib, subprocess
import numpy as np
from scipy.signal import butter, sosfilt

ROOT = pathlib.Path(__file__).resolve().parents[2]; TABLE = None
RAW = ROOT / 'out/samples/foley'; SR = 44100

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
def L(n, a, b, at=0, db=0, rate=1, lp=0, flutter=0, hp=0, fade=0):   # 素材的一段：起秒、迄秒、幾秒後進來、音量 dB、播放速度（負的＝倒放）、低通 Hz、抖幾下／秒（邊抖邊縮小）、高通 Hz（拿掉手機放不出來的悶響）
    return (n, a, b, at, db, rate, lp, flutter, hp, fade)


def N(inst, midi, at=0, db=0, dur=.9):   # audio/ 裡的樂器錄音彈一個音（和曲子用的是同一套）
    return (inst, midi, dur, at, db, 1)


# 素材（名稱 → freesound 預覽檔）
SRC = {
    'icecrk3': '342/342546_3562222',
    'chord': '274/274121_285997',
    'oldbell': '76/76405_1020096',
    'icegrind': '452/452645_612689',
    'sarco': '457/457529_9159316',
    'stonemove': '530/530988_5911297',
    'hgate': '336/336888_5817955',
    'irongate': '682/682776_14662423',
    'bush': '106/106114_367313',
    'bigdoor': '273/273466_3417777',
    'leatherst': '501/501015_3544425',
    'mcut': '360/360795_6606253',
    'toll': '73/73678_796067',
    'gtap': '262/262958_4932087',
    'wtick': '321/321083_1196020',
    'gclink': '104/104815_1657980',
    'gclink2': '426/426596_7231443',
    'wblock': '218/218461_3344538',
    'cloth2': '320/320144_140737',
    'cloth': '334/334219_4290188',
    'wall': '457/457741_4574070',
    'woodthud': '447/447922_9159316',
    'grind': '347/347149_5501146',
    'sdoor': '530/530987_5911297',
    'sparkle2': '376/376749_5968849',
    'match': '370/370362_4502575',
    'sizzle': '155/155660_60744',
    'blow': '242/242867_950925',
    'sparkle': '878/878614_19512113',
    'cbell': '378/378799_7025952',
    'chain': '235/235960_3840145',
    'boom2': '512/512389_3997858',
    'stairs': '233/233065_4207519',
    'paper': '447/447931_9159316',
    'locked': '321/321087_1196020',
    'snap': '162/162900_71257',
    'latch2': '381/381854_4277312',
    'drone': '395/395422_3336062',
    'whisp': '438/438989_2008500',
    'swoosh2': '60/60004_71257',
    'unsheath': '107/107589_1855536',
    'clash2': '275/275159_4745081',
    'steam2': '442/442671_71257',
    'zap': '136/136542_1206321',
    'bowrel': '536/536068_10912485',
    'arrow': '205/205938_3842302',
    'arrow2': '161/161098_1350353',
    'rocks': '567/567249_7108319',
    'wwhoosh': '449/449996_3217484',
    'bodyfall': '504/504626_4437257',
    'sticky': '842/842099_12872294',
    'ropew': '473/473583_9250976',
    'gbig': '536/536763_1415754',
    'latch': '278/278205_4965320',
    'key': '418/418846_6616210',
    'bag': '71/71512_835438',
    'ding2': '434/434627_1848520',
    'bowl2': '271/271370_5159066',
    'harpg': '878/878598_19512113',
    'sbell': '452/452379_1844073',
    'page': '346/346835_2816123',
    'money': '163/163450_2263027',
    'mbag': '338/338260_4136102',
    'coins': '17/17502_60285',
    'die1': '506/506914_4129624',
    'dice2': '162/162456_311243',
    'dice': '629/629982_12715066',
    'dshake': '529/529816_10736948',
    'swoosh': '389/389590_6512973',
    'cym': '877/877966_19512113',
    'sl2': '323/323526_4336114',
    'swing2': '60/60024_71257',
    'sl1': '441/441666_3928631',
    'body': '276/276600_464940',
    'impact': '733/733887_6703998',
    'collide': '332/332056_71257',
    'stab': '179/179222_3337554',
    'flesh': '522/522091_11537497',
    'punch': '517/517744_9996727',
    'kick': '348/348242_4067257',
    'lowsw': '475/475135_2927958',
    'kthrow': '196/196563_1510982',
    'flyby': '706/706676_5287430',
    'shield2': '138/138487_758593',
    'gcrack': '418/418194_3656686',
    'clash': '37/37596_199517',
    'spin': '719/719638_15601358',
    'snarl': '342/342204_3908740',
    'flyby2': '394/394186_7280678',
    'steam': '90/90143_793892',
    'slide': '504/504383_9961300',
    'stone': '197/197780_2475994',
    'whip': '51/51755_616218',
    'gore': '414/414296_6629239',
    'blood': '195/195952_2467357',
    'heart': '22/22440_120830',
    'acid': '202/202094_3756348',
    'shield': '370/370203_4682356',
    'anvil': '270/270588_3094998',
    'kthrow2': '259/259563_2316086',
    'fwhoosh': '260/260554_3968707',
    'wwhoosh2': '683/683096_6253486',
    'gbreak': '221/221528_1038806',
    'fburst': '431/431174_6512859',
    'fwhoosh2': '244/244926_3983630',
    'whisp2': '271/271634_2878551',
    'bowl': '82/82901_1324468',
    'goblin': '202/202096_3756348',
    'sand': '326/326301_3271346',
    'leaves': '459/459999_6253486',
    'crow': '361/361470_6512973',
    'splash': '398/398032_7586736',
    'slime': '188/188384_3501487',
    'blop': '609/609207_13200904',
    'icecrk': '262/262635_3175560',
    'freeze': '396/396447_123355',
    'thunder': '188/188767_3381483',
    'bubbles': '51/51745_616218',
    'choir': '392/392172_7387785',
    'horn': '539/539956_4366671',
    'cry': '521/521831_3718141',
    'lion': '467/467762_371166',
    'lion2': '420/420466_8379536',
    'quake': '431/431859_4434681',
    'exhale': '65/65619_271450',
    'chimes': '419/419594_7062176',
    'icecrk2': '422/422623_8455865',
    'gong2': '18/18654_4494',
    'chimes2': '169/169855_3126007',
    'boom': '856/856174_18901108',
    'gcrack2': '212/212698_2585359',
    'gfall': '336/336425_4663534',
    'gong': '121/121800_1525789',
    'bubble': '269/269583_3854053',
    'chill': '138/138484_758593',
    'fire_loop': '363/363092_6612464',
    'hm2': '170/170768_377731',
    'hm': '519/519112_8351379',
    'hum': '368/368817_6397583',
    'heart2': '116/116642_596857',
    'rattleb': '202/202102_3756348',
    'fallb': '202/202091_3756348',
    'crackb': '215/215140_2734595',
    'grunt': '344/344004_950925',
    'slam': '504/504626_4437257',
    'axechop': '452/452554_612689',
    'crash': '332/332058_71257',
    'knk1': '475/475965_10146737',
    'knk2': '217/217656_950925',
    'winglass': '104/104347_179538',
    'mslam': '48/48980_120830',
}
# 疊出來的音效：id → (原本合成音的音量 dB, [第一段, (第二段)])，每段是幾層聲音疊在一起
MIX = {
    'ui_hover': (-18.71, [[L('gtap', 0, 0.07, rate=1.7)]]),
    'ui_click': (-18.19, [[L('wtick', 0, 0.08), L('gtap', 0, 0.12, db=-7, rate=1.35)]]),
    'ui_back': (-17.97, [[L('gtap', 0, 0.16, rate=0.82)]]),
    'ui_open': (-18.41, [[L('gclink', 0.22, 0.55, rate=1.12)]]),
    'ui_close': (-18.6, [[L('gclink2', 0.2, 0.44, rate=0.82)]]),
    'ui_error': (-19.22, [[L('wblock', 0, 0.12, rate=0.72), L('wblock', 0, 0.12, at=0.11, rate=0.66)]]),
    'ui_confirm': (-17.84, [[L('gclink2', 0.2, 0.44), L('gtap', 0, 0.16, at=0.07, db=-4, rate=1.5)]]),
    'turn': (-18.93, [[L('cloth2', 0.12, 0.5, rate=1.15)], [L('cloth', 0, 0.38, rate=1.1)]]),
    'bump': (-18.02, [[L('wall', 0.4, 0.9)], [L('woodthud', 0.09, 0.28, rate=0.82)]]),
    'secret': (-18.28, [[L('grind', 0.1, 0.65, rate=0.8), L('sdoor', 0, 1.1, at=0.2, db=-4), L('sparkle2', 0, 0.76, at=0.75, db=-6)]]),
    'candle_light': (-19.42, [[L('match', 0, 0.42)]]),
    'light_low': (-17.0, [[L('sizzle', 0, 0.5, db=-6), L('blow', 0.26, 0.42, at=0.18)]]),
    'shard_get': (-15.73, [[N('xGls', 84, 0, 0, 0.9), N('xGls', 91, 0.11, 0, 0.9), L('sparkle', 0, 0.9, at=0.05, db=-9)]]),
    'seal_get': (-17.24, [[L('cbell', 0.12, 2.2), N('xGls', 72, 0.1, -5, 1.6), N('xGls', 79, 0.26, -5, 1.6), N('xGls', 84, 0.42, -5, 1.6)]]),
    'gate_open': (-17.0, [[L('bigdoor', 1.0, 2.9, fade=.7), L('winglass', .7, 2.3, at=.12, db=-11, fade=.6), L('sparkle', 0, 1, at=.55, db=-15)]]),
    'gate_crypt': (-17.0, [[L('sarco', 5.78, 6.72, rate=.85), L('sarco', 2.9, 3.8, at=.55, rate=.8, db=-3, fade=.4), L('rattleb', .95, 1.7, at=.2, db=-10), L('boom2', 0, 1.0, db=-9, lp=500, fade=.6)]]),
    'gate_fungal': (-17.6, [[L('leatherst', .46, 1.2, rate=.6, db=-3), L('mcut', 1.04, 1.45, at=.05, rate=.65), L('sticky', .5, 1.1, at=.2, rate=.8, db=-4), L('mcut', 4.2, 4.55, at=.55, rate=.6, db=-3), L('slime', .15, .45, at=.85, db=-7)]]),
    'gate_foundry': (-16.8, [[L('hgate', 5.5, 6.7, fade=.5), L('hgate', 1.0, 2.2, at=.22, db=-5, fade=.3), L('fwhoosh2', .2, 2.1, at=.35, db=-6, fade=.9)]]),
    'gate_frost': (-17.0, [[L('icecrk', .1, .4, db=-3), L('icegrind', 3.82, 5.4, at=.08, rate=.85, db=-2, fade=.5), L('toll', 0, 2.4, at=.15, rate=.85, db=-4, fade=1.3)]]),
    'gate_cathedral': (-17.0, [[L('stonemove', .04, 1.4, rate=.85, db=-2), L('winglass', .7, 2.1, at=.18, db=-6, fade=.5), N('xGls', 62, .25, -9, 1.6), N('xGls', 69, .55, -10, 1.3), L('boom2', 0, 1.2, db=-10, lp=600, fade=.7)]]),
    'gate_garden': (-17.4, [[L('latch', 0, .3, db=-7), L('irongate', .4, 2.0, at=.08, fade=.5), L('bush', .02, 1.6, at=.2, db=-8, fade=.6)]]),
    'stairs': (-17.13, [[L('stairs', 0.04, 1.7)]]),
    'map': (-20.91, [[L('paper', 0.38, 1.08)]]),
    'chest_locked': (-17.57, [[L('locked', 0, 0.44)]]),
    'lock_fail': (-19.62, [[L('snap', 0.03, 0.12), L('latch2', 0.06, 0.34, at=0.08, db=-3, rate=0.9)]]),
    'chest_curse': (-18.89, [[L('drone', 0, 2.2), L('whisp', 0, 1.7, at=0.15, db=-6, rate=0.82)]]),
    'trap_blade': (-17.84, [[L('swoosh2', 0.02, 0.24, rate=0.6), L('unsheath', 0, 0.5, at=0.04, db=-4), L('clash2', 0, 0.5, at=0.2, db=-3)]]),
    'trap_gas': (-19.76, [[L('steam2', 0, 1.15)]]),
    'trap_rune': (-16.83, [[L('zap', 0, 0.66), L('boom2', 0.04, 0.88, at=0.05, db=-3, rate=1.1), N('xGls', 78, 0, -8, 0.9), N('xGls', 84, 0.02, -8, 0.9)]]),
    'trap_arrow': (-17.44, [[L('bowrel', 0.035, 0.2), L('arrow', 0.08, 0.5, at=0.09), L('arrow2', 0.04, 0.29, at=0.24, db=-4)]]),
    'trap_pit': (-16.06, [[L('rocks', 0, 1.8, db=-3), L('wwhoosh', 0.08, 0.46, db=-6, rate=0.8), L('bodyfall', 0.36, 0.76, at=1.05)]]),
    'trap_web': (-18.49, [[L('sticky', 0.54, 1.32), L('ropew', 0.06, 0.28, db=-3, rate=0.75)]]),
    'trap_glass': (-16.57, [[L('gbig', 0, 1.3), L('zap', 0, 0.4, db=-10)]]),
    'disarm': (-18.99, [[L('latch', 0, 0.1), L('key', 0.25, 0.65, at=0.12), L('gclink2', 0.2, 0.44, at=0.42, db=-9)]]),
    'item': (-17.94, [[L('bag', 0, 0.5), L('ding2', 0, 0.5, at=0.18, db=-9)]]),
    'relic': (-17.3, [[L('bowl2', 0, 2), N('xGls', 79, 0.08, -6, 1.5), N('xGls', 86, 0.26, -6, 1.5)]]),
    'levelup': (-15.3, [[L('cym', 2.25, 2.8, db=-11, fade=.16), L('boom2', 0, 1.3, at=.42, db=-4, lp=900, fade=.7), N('xTimp', 38, .42, -5, 1.2), N('xHn', 50, .42, -1, 1.7), N('xHn', 57, .46, -3, 1.7), N('xHn', 66, .52, -6, 1.6), L('oldbell', 0, 2.0, at=.44, db=-10, fade=1.2)]]),
    'reward': (-17.0, [[N('xGlk', 76, 0, 0, 0.9), N('xGlk', 80, 0.085, 0, 0.9), N('xGlk', 83, 0.17, 0, 0.9), N('xGlk', 88, 0.255, 0, 0.9), L('sbell', 0, 0.36, at=0.34, db=-6)]]),
    'card_pick': (-18.23, [[L('page', 0.06, 0.35), L('gtap', 0, 0.16, at=0.09, db=-6)]]),
    'buy': (-18.39, [[L('money', 0.3, 1.2)]]),
    'sell': (-19.82, [[L('mbag', 0.27, 0.9), L('coins', 0.25, 0.7, at=0.2, db=-3)]]),
    'die_roll': (-19.56, [[L('die1', 0.06, 0.64)], [L('dice2', 0.16, 0.7)]]),
    'die_roll_multi': (-17.87, [[L('dice', 0.1, 1.02)], [L('dshake', 0.02, 0.99)]]),
    'die_land': (-17.59, [[L('woodthud', 0, 0.14, rate=1.5), L('wblock', 0, 0.12, db=-6)], [L('wblock', 0, 0.12, rate=1.2), L('wtick', 0, 0.08, db=-4)]]),
    'die_pick': (-18.45, [[L('wtick', 0, 0.08, rate=1.25)]]),
    'die_change': (-19.34, [[L('gclink2', 0.2, 0.34, rate=1.45)]]),
    'die_flip': (-19.94, [[L('latch2', 0.06, 0.28, rate=1.15)]]),
    'die_swap': (-20.13, [[L('swoosh', 0.04, 0.18), L('wtick', 0, 0.08, at=0.09, db=-3), L('wtick', 0, 0.08, at=0.16, db=-3, rate=1.2)]]),
    'reroll': (-19.16, [[L('dshake', 0.02, 0.62)]]),
    'nat20': (-15.45, [[L('cbell', .1, 1.9, fade=1.1), N('xGlk', 91, 0.09, -9, 0.9), N('xGlk', 96, 0.17, -9, 0.9), L('sparkle', 0, 1, at=0.2, db=-8), L('cym', 1.16, 2.28, db=-13, fade=.45)]]),
    'nat1': (-17.17, [[N('xVc', 50, 0, 0, 0.35), N('xVc', 44, 0.22, 0, 0.8), L('wblock', 0, 0.12, db=-6, rate=0.6)]]),
    'success': (-17.29, [[N('xGls', 81, 0, 0, 0.6), N('xGls', 88, 0.09, 0, 0.8)]]),
    'fail': (-16.15, [[N('xVc', 52, 0, 0, 0.25), N('xVc', 47, 0.15, 0, 0.55)]]),
    'slash': (-15.59, [[L('sl2', 0.08, 0.5)], [L('swing2', 0.08, 0.3, db=-4), L('sl1', 0.03, 0.42, at=0.06)]]),
    'heavy': (-15.13, [[L('body', 0.2, 0.66), L('impact', 0, 0.4, db=-5)], [L('collide', 0, 0.28), L('body', 0.2, 0.6, db=-3, rate=0.85)]]),
    'stab': (-15.44, [[L('stab', 0.14, 0.52)], [L('sl2', 0.1, 0.3, db=-3, rate=1.25), L('flesh', 0.02, 0.3, at=0.04)]]),
    'punch': (-15.21, [[L('punch', 0.46, 0.74)], [L('kick', 0, 0.24, rate=1.1)]]),
    'blunt': (-15.61, [[L('woodthud', 0, 0.28, rate=0.8), L('body', 0.2, 0.5, db=-4)], [L('collide', 0, 0.28, rate=0.85)]]),
    'sweep': (-17.1, [[L('lowsw', 0.12, 0.45, rate=1.1), L('wwhoosh', 0.08, 0.46, db=-3)]]),
    'whoosh': (-18.81, [[L('swoosh', 0.02, 0.2)], [L('swoosh2', 0.02, 0.2)]]),
    'throw': (-19.69, [[L('kthrow', 0.2, 0.48), L('flyby', 0.1, 0.48, at=0.04, db=-8, rate=1.2)], [L('flyby', 0.1, 0.48, rate=1.2)]]),
    'arrow': (-18.34, [[L('bowrel', 0.035, 0.2), L('flyby', 0.1, 0.4, at=0.06, db=-5, rate=1.3)]]),
    'miss': (-19.5, [[L('swoosh', 0.02, 0.2, rate=0.82)]]),
    'guard': (-17.0, [[L('cloth2', 0, .62, db=-7), L('leatherst', .46, .84, at=.02, db=-7), L('woodthud', 0, .39, at=.13, rate=.85), L('anvil', .38, .75, at=.14, db=-11, rate=.7, lp=2200)]]),
    'crit': (-14.18, [[L('impact', 0, 0.6), L('gcrack', 0, 0.18, at=0.01, db=-3), L('boom2', 0.04, 0.7, db=-6)]]),
    'counter': (-16.75, [[L('swoosh', 0.02, 0.18, db=-6), L('clash', 0.02, 0.42, at=0.08)]]),
    'sw_wide': (-18.88, [[L('lowsw', 0.12, 0.45, rate=0.9)]]),
    'sw_spin': (-19.47, [[L('spin', 0.04, 0.8)]]),
    'sw_beast': (-18.2, [[L('snarl', 0.1, 0.6), L('swoosh', 0.02, 0.18, at=0.1, db=-5)]]),
    'sw_thrust': (-18.96, [[L('swoosh', 0.02, 0.18, rate=1.25), L('flyby2', 0.02, 0.1, at=0.05, db=-5)]]),
    'sw_fence': (-19.75, [[L('swoosh2', 0.02, 0.18, rate=1.45), L('swoosh2', 0.02, 0.18, at=0.1, db=-2, rate=1.7)]]),
    'sw_smoke': (-18.35, [[L('steam', 0, 0.5), L('wwhoosh', 0.08, 0.46, db=-4)]]),
    'sw_step': (-19.22, [[L('slide', 0.06, 0.36), L('stone', 0.04, 0.34, at=0.02, db=-4)]]),
    'sw_slide': (-19.82, [[L('slide', 0.06, 0.82)]]),
    'sw_swing': (-17.78, [[L('lowsw', 0.12, 0.5, rate=0.68)]]),
    'sw_fist': (-18.62, [[L('swoosh', 0.02, 0.18, rate=0.9), L('cloth', 0, 0.2, db=-7)]]),
    'sw_leap': (-18.68, [[L('cloth', 0, 0.3, db=-3), L('wwhoosh', 0.08, 0.46, at=0.05)]]),
    'sw_whip': (-17.56, [[L('ropew', 0.06, 0.28), L('whip', 0.02, 0.3, at=0.08)]]),
    'fx_sweep': (-18.22, [[L('lowsw', 0.12, 0.45), L('sl2', 0.08, 0.5, at=0.1), L('body', 0.2, 0.5, at=0.13, db=-7)]]),
    'fx_whirl': (-16.57, [[L('spin', 0.04, 0.7, db=-3), L('sl1', 0.03, 0.4, at=0.14), L('sl2', 0.08, 0.5, at=0.34)]]),
    'fx_execute': (-15.31, [[L('sl1', 0.03, 0.65, rate=0.8), L('gore', 0, 0.4, at=0.06), L('gcrack', 0, 0.18, at=0.12, db=-4)]]),
    'fx_lust': (-16.72, [[L('sl2', 0.08, 0.5), L('blood', 0, 0.4, at=0.05, db=-3), L('heart', 0, 0.46, at=0.1, db=-5)]]),
    'fx_rapier': (-17.77, [[L('unsheath', 0, 0.2, db=-4, rate=1.6), L('stab', 0.14, 0.45, at=0.06, rate=1.2)]]),
    'fx_backstab': (-15.86, [[L('stab', 0.14, 0.52, rate=0.9), L('flesh', 0.02, 0.44, at=0.03)]]),
    'fx_envenom': (-16.13, [[L('stab', 0.14, 0.45), L('acid', 0.18, 0.62, at=0.05, db=-4)]]),
    'fx_impact': (-15.04, [[L('shield', 0, 0.5), L('body', 0.2, 0.55, db=-2)]]),
    'fx_trip': (-17.91, [[L('swoosh', 0.02, 0.18, db=-4, rate=0.8), L('bodyfall', 0.36, 0.76, at=0.12)]]),
    'fx_smash': (-14.57, [[L('collide', 0, 0.28), L('rocks', 0, 0.8, at=0.02, db=-5), L('boom2', 0.04, 0.88, db=-3)]]),
    'fx_wrath': (-17.29, [[L('anvil', 0.41, 1.3, rate=0.8), L('cbell', 0.12, 1.4, db=-11)]]),
    'fx_dive': (-15.18, [[L('flyby', 0.1, 0.66, rate=0.7), L('body', 0.2, 0.66, at=0.32)]]),
    'fx_palm': (-15.87, [[L('kick', 0, 0.3, rate=0.85), L('boom2', 0.04, 0.5, db=-8)]]),
    'fx_flurry': (-16.38, [[L('punch', 0.46, 0.6), L('kick', 0, 0.16, at=0.09, rate=1.2), L('punch', 0.46, 0.72, at=0.18, rate=0.9)]]),
    'fx_knife': (-16.43, [[L('kthrow', 0.2, 0.36, db=-4), L('stab', 0.14, 0.45, at=0.1, rate=1.1)]]),
    'fx_fan': (-16.38, [[L('kthrow', 0.2, 0.4), L('kthrow2', 0.03, 0.17, at=0.06), L('kthrow', 0.2, 0.4, at=0.12, rate=1.2), L('stab', 0.14, 0.4, at=0.2, db=-5)]]),
    'fx_axe': (-15.82, [[L('spin', 0.04, 0.34), L('sl2', 0.08, 0.45, at=0.24), L('wblock', 0, 0.12, at=0.27, rate=0.7)]]),
    'fx_missile': (-15.97, [[L('fwhoosh', 0.06, 0.55, rate=1.45), L('sparkle2', 0, 0.6, at=0.1, db=-5)]]),
    'fx_eldritch': (-15.36, [[L('boom2', 0.04, 0.22, db=-4, rate=-1), L('zap', 0, 0.6, at=0.1, rate=0.6), L('boom2', 0.04, 0.88, at=0.14)]]),
    'fx_beam': (-17.22, [[L('bowl2', 0, 0.9, rate=1.3), L('zap', 0, 0.66, db=-9, rate=1.2)]]),
    'fx_prism': (-18.17, [[N('xGls', 84, 0, 0, 0.8), N('xGls', 88, 0.05, 0, 0.8), N('xGls', 91, 0.1, 0, 0.8), L('sparkle2', 0, 0.76, at=0.08, db=-4)]]),
    'fx_wave': (-17.46, [[L('wwhoosh2', 0.24, 1.1, rate=0.8), L('boom2', 0.04, 0.7, at=0.2, db=-4)]]),
    'fx_nova': (-17.93, [[L('boom2', 0.04, 0.88), L('gbreak', 0.32, 1, at=0.04, db=-9), L('wwhoosh', 0.08, 0.46, db=-5)]]),
    'fx_fireball': (-16.15, [[L('fburst', 0, 0.4), L('fwhoosh', 0.06, 0.8, at=0.05, db=-3)]]),
    'fx_breath': (-18.65, [[L('fwhoosh2', 0.1, 1.5)]]),
    'fx_guide': (-16.09, [[L('flyby', 0.1, 0.5, rate=1.25), N('xGls', 88, 0.14, -3, 0.7)]]),
    'fx_brand': (-15.51, [[L('sizzle', 0, 0.8), L('anvil', 0.41, 0.9, db=-8)]]),
    'fx_souls': (-16.36, [[L('whisp2', 2.2, 3.7), L('bowl', 0, 1.4, db=-9, rate=1.2)]]),
    'fx_whisper': (-17.44, [[L('whisp', 0, 1.6)]]),
    'fx_sound': (-16.05, [[L('goblin', 0.4, 1.3, rate=0.82)]]),
    'fx_stone': (-17.83, [[L('grind', 0.1, 0.65), L('woodthud', 0, 0.28, at=0.3, rate=0.6)]]),
    'fx_smoke': (-18.28, [[L('steam', 0, 0.62, rate=0.78)]]),
    'fx_dust': (-21.8, [[L('sand', 0.3, 1.2)]]),
    'fx_petal': (-21.19, [[L('leaves', 0.1, 0.85, rate=1.25)]]),
    'fx_crow': (-17.58, [[L('crow', 0.08, 0.36, rate=0.92), L('crow', 0.08, 0.36, at=0.17, db=-3, rate=1.05)]]),
    'fx_acid': (-17.51, [[L('splash', 0.04, 0.55, db=-2), L('acid', 0.18, 1.1, at=0.08)]]),
    'fx_engulf': (-16.22, [[L('slime', 0.2, 1.1, rate=0.75), L('blop', 0.03, 0.15, at=0.55, rate=0.6)]]),
    'fire': (-18.42, [[L('fwhoosh', 0.06, 1.05)], [L('fburst', 0, 0.4, rate=0.9)]]),
    'ice': (-16.7, [[L('icecrk', 0.12, 0.62), L('freeze', 0.1, 0.9, db=-5)]]),
    'bolt': (-17.47, [[L('zap', 0, 0.66), L('thunder', 0.06, 1.3, at=0.02, db=-3)]]),
    'poison': (-16.06, [[L('bubbles', 0.06, 1.05), L('sizzle', 0, 0.7, db=-9)]]),
    'holy': (-17.48, [[L('bowl', 0, 2), L('choir', 0.06, 2, db=-9), N('xGls', 79, 0.05, -6, 1.6), N('xGls', 86, 0.17, -6, 1.6)]]),
    'shadow': (-18.49, [[L('drone', 0, 1.3, rate=0.8), L('cym', 1.16, 2.28, db=-7, rate=-1)]]),
    'arcane': (-17.61, [[N('xGls', 74, 0, 0, 1.1), N('xGls', 81, 0.09, 0, 1.1), L('sparkle', 0, 0.9, at=0.04, db=-5)]]),
    'mind': (-17.06, [[L('cym', 1.16, 2, db=-5, rate=-1.2), N('xGls', 87, 0.2, 0, 1), N('xGls', 86, 0.27, 0, 1)]]),
    'song': (-17.93, [[L('horn', 0.04, 1.4), L('collide', 0, 0.28, db=-4, rate=0.6), L('cry', 0.04, 1, at=0.1, db=-9)]]),
    'roar': (-16.69, [[L('lion', 0, 1.08)], [L('lion2', 0.1, 1.45)]]),
    'quake': (-18.75, [[L('quake', 0, 2.2), L('rocks', 0, 1.6, at=0.1, db=-7)]]),
    'drain': (-17.15, [[L('fwhoosh', 0.06, 0.9, rate=-1), L('exhale', 0.22, 0.8, at=0.4, db=-4)]]),
    'bless': (-18.14, [[N('xHarp', 72, 0, 0, 1.2), N('xHarp', 76, 0.07, 0, 1.2), N('xHarp', 79, 0.14, 0, 1.2), L('sbell', 0, 0.36, at=0.2, db=-7)]]),
    'curse': (-18.39, [[L('drone', 0, 1.5), L('whisp', 0, 1.2, db=-4, rate=0.7)]]),
    'heal': (-18.2, [[L('chord', .26, 2.3, fade=.9, lp=5500), L('oldbell', 0, 1.9, at=.04, db=-13, fade=1.1)]]),
    'heal_bard': (-18.21, [[N('xHarp', 67, 0, 0, 1.3), N('xHarp', 71, 0.08, 0, 1.3), N('xHarp', 74, 0.16, 0, 1.3), N('xHarp', 79, 0.24, 0, 1.3), L('chimes', 0.08, 1.5, db=-10)]]),   # 原本的治療聲（豎琴和風鈴），留給以後吟遊詩人的治療
    'buff': (-16.3, [[N('xGlk', 72, 0, 0, 0.9), N('xGlk', 79, 0.09, 0, 0.9), L('wwhoosh', 0.08, 0.46, db=-11, rate=1.3)]]),
    'debuff': (-17.8, [[N('xVc', 55, 0, 0, 0.25), N('xVc', 50, 0.13, 0, 0.5), L('sizzle', 0, 0.35, db=-12, rate=0.8)]]),
    'stun': (-16.34, [[L('sbell', 0, 0.36, rate=1.2), L('ding2', 0, 0.3, at=0.12, db=-4, rate=1.35), L('ding2', 0, 0.3, at=0.24, db=-6, rate=1.2)]]),
    'freeze': (-16.6, [[L('chill', 0, .55, db=-9), L('icegrind', .1, .95, db=-1, rate=1.25, fade=.2), L('icecrk3', 3.92, 4.4, at=.5, db=1, fade=.25), L('icecrk3', 1.3, 1.72, at=.52, db=-6, rate=.8, fade=.25)]]),
    'summon': (-17.48, [[L('gong2', 0, 1.2, db=-6, rate=-1), L('chimes2', 0, 0.8, at=0.7, db=-5), L('boom', 0, 1.4, at=1.05)]]),
    'glass_crack': (-18.34, [[L('gcrack', 0, 0.18)], [L('gcrack2', 0.5, 0.68)]]),
    'glass_shatter_big': (-15.43, [[L('gbig', 0, 2.2), L('gfall', 0, 2, at=0.05, db=-3), L('boom', 0.95, 2.15, db=-6)]]),
    'hero_down': (-16.75, [[L('bodyfall', 0.36, 1.25), L('gbreak', 0.32, 1.2, at=0.1, db=-5)]]),
    'revive': (-16.71, [[L('bowl2', 0, 1, db=-6, rate=-1), L('chimes', 0.08, 1.6, at=0.8, db=-8), N('xGls', 67, 0.7, -2, 1.6), N('xGls', 72, 0.84, -2, 1.6), N('xGls', 76, 0.98, -2, 1.6), N('xGls', 79, 1.12, -2, 1.6)]]),
    'turn_player': (-17.77, [[N('xGls', 79, 0, 0, 0.7), N('xGls', 86, 0.1, 0, 0.9)]]),
    'turn_enemy': (-17.56, [[L('collide', 0, 0.28, rate=0.55), L('gong2', 0, 1.2, db=-7, rate=0.8)]]),
    'boss_intro': (-16.64, [[L('gong', 0.14, 3.2), L('drone', 0, 3, db=-7, rate=0.75), L('boom', 0, 2, db=-3)]]),
    'dot_fire': (-19.32, [[L('sizzle', 0, 0.45), L('fwhoosh', 0.06, 0.4, db=-6, rate=1.35)]]),
    'dot_poison': (-18.21, [[L('bubble', 0.15, 0.23), L('bubbles', 0.06, 0.5, at=0.05, db=-4)]]),
    'dot_bleed': (-17.89, [[L('blood', 0, 0.4, rate=1.1)], [L('flesh', 0.02, 0.34, rate=1.15)]]),
    'dot_cold': (-19.77, [[L('chill', 0, 0.28), L('icecrk', 0.5, 0.62, at=0.06, db=-4)]]),
    'dot_dark': (-16.96, [[L('whisp', 0.1, 0.7, rate=0.7), L('drone', 0, 0.6, db=-7, rate=1.2)]]),
    'bell': (-17.63, [[L('cbell', 0.12, 2.4)]]),
    'camp_fire': (-19.48, [[L('match', 0, 0.4, db=-4), L('fire_loop', 5, 7, at=0.2)]]),
    'merchant_hi': (-16.97, [[L('hm2', 0.1, 0.66), L('coins', 0.25, 0.7, at=0.45, db=-12)], [L('hm', 0.3, 0.6), L('coins', 0.5, 0.9, at=0.3, db=-12)]]),
    'keeper': (-18.28, [[L('hum', 0.1, 1.7)]]),
    'mystery': (-20.72, [[L('bowl', 0, 2, db=-3, rate=0.8), N('xGls', 80, 0.1, -4, 1.6), N('xGls', 83, 0.32, -4, 1.6)]]),
    'whisper': (-20.45, [[L('whisp2', 1.12, 2.7)]]),
    'dread': (-19.51, [[L('drone', 0, 3, rate=0.9), L('heart2', 0.2, 1, at=0.2, db=-4), L('heart2', 0.2, 1, at=1.2, db=-6)]]),
    'claw': (-15.81, [[L('swoosh2', 0.02, 0.18, db=-6), L('sl2', 0.08, 0.3, at=0.04, rate=1.3), L('sl2', 0.08, 0.3, at=0.085, db=-2, rate=1.5), L('sl2', 0.08, 0.3, at=0.13, db=-4, rate=1.2), L('flesh', 0.02, 0.34, at=0.09, db=-3)]]),
    'bite': (-15.46, [[L('snarl', 0.1, 0.34, db=-7), L('latch', 0, 0.08, at=0.06, rate=0.7), L('gore', 0, 0.34, at=0.065), L('kick', 0, 0.2, at=0.06, db=-4)]]),
    'whip': (-16.05, [[L('whip', 0, 0.5)]]),
    'cast': (-19.17, [[L('wwhoosh2', 0.24, 0.8, rate=1.2), N('xGls', 74, 0.1, -4, 1), N('xGls', 81, 0.16, -4, 1), N('xGls', 86, 0.22, -4, 1), L('sparkle2', 0, 0.6, at=0.2, db=-8)]]),
    'boss_roar': (-17.53, [[L('lion2', 0.1, 1.45, rate=0.68), L('lion', 0, 1.08, at=0.12, db=-4, rate=0.8), L('boom', 0, 2, db=-7)]]),
    'boss_phase': (-17.28, [[L('heart2', 0.2, 1), L('heart2', 0.2, 1, at=0.42), L('cym', 1.16, 2.28, db=-6, rate=-1), L('boom', 0.95, 2.35, at=0.84), L('gbig', 0, 1.6, at=0.84, db=-5), L('choir', 0.06, 1.8, at=0.84, db=-8, rate=0.8)]]),
    'boss_die': (-16.58, [[L('gbig', 0, 2.6), L('gfall', 0, 2, at=0.15, db=-3), L('boom', 0.95, 3.45, db=-2), L('boom2', 0.04, 0.88, at=0.5, db=-5, rate=0.7), L('cbell', 0.12, 2.36, at=0.9, db=-10, rate=0.75), L('choir', 0.06, 4.2, at=1, db=-9)]]),
    'hand_rise': (-17.19, [[L('rocks', 0, 0.8, db=-4), L('grind', 0.1, 0.6, db=-5, rate=0.8), L('crackb', 0.2, 0.52, at=0.05, db=-3), L('rattleb', 2.38, 2.98, at=0.18)]]),
    'hand_grab': (-16.65, [[L('dice2', 0.168, 0.25, db=-4, lp=4000), L('knk1', 0.355, 0.66, at=0.01, lp=4200), L('knk2', 0.37, 0.45, at=0.37, rate=0.7, lp=4000), L('knk2', 0.172, 0.32, at=0.39, db=-4, rate=0.65, lp=3500)]]),
    'hand_break': (-17.8, [[L('mslam', 0.04, 0.4, db=-8, lp=3000, hp=120), L('crackb', 0.2, 0.52, rate=0.84, lp=6500), L('fallb', 0.74, 1.6, at=0.07, db=-2, rate=0.92, lp=6500), L('rocks', 0, 0.5, at=0.09, db=-14, lp=2800, hp=150)], [L('body', 0.2, 0.45, db=-8, lp=3000, hp=120), L('crackb', 0.68, 0.86, rate=0.82, lp=6500), L('crackb', 1.06, 1.2, at=0.02, db=-3, rate=0.8, lp=6500), L('fallb', 1.77, 2.4, at=0.07, db=-2, rate=0.9, lp=6500), L('rocks', 0.5, 0.95, at=0.09, db=-14, lp=2800, hp=150)]]),
    'hand_open': (-21.54, [[L('rattleb', 1.12, 2.22, rate=0.85), L('sand', 0.3, 1.1, at=0.5, db=-7)]]),
    'rise_all': (-16.66, [[L('slide', 0.06, 0.82, at=0.05, rate=0.6, lp=2600), L('rocks', 0, 1.05, at=0.12, db=-5, rate=0.85, lp=2200), L('rattleb', 3.15, 4.1, at=0.15, db=-4, rate=0.8, lp=3800), L('knk2', 0.17, 0.25, at=0.45, rate=0.7, lp=3800), L('crackb', 0.68, 0.8, at=0.62, db=-2, rate=0.8, lp=3800), L('knk1', 0.43, 0.52, at=0.8, rate=0.7, lp=3800), L('knk2', 0.37, 0.45, at=0.97, rate=0.62, lp=3500), L('crackb', 0.32, 0.5, at=1.25, db=4, rate=0.72, lp=3800)]]),
    'rise_laid': (-20.84, [[L('fallb', 0.74, 1.6, db=-3, rate=-1), L('exhale', 0.22, 0.78, at=0.85, db=-8, rate=0.85), L('fallb', 1.24, 2.22, at=1.45, db=-5, rate=0.9)]]),
    'soul_light': (-19.9, [[L('fwhoosh', 0.06, 0.95, rate=0.62, lp=1600, hp=170), L('fburst', 0, 0.4, rate=0.55, lp=900, db=-5, hp=150), L('exhale', 0.22, 0.8, at=0.08, db=-6, rate=0.8, lp=1800, hp=200)]]),
    'soul_burn': (-21.22, [[L('fwhoosh2', 0.12, 0.6, rate=0.72, lp=1500, hp=220), L('sizzle', 0, 0.3, db=-11, rate=0.6, lp=1700, hp=250)]]),
    'soul_out': (-21.62, [[L('blow', 0.26, 0.42), L('sizzle', 0, 0.36, at=0.05, db=-6, rate=1.2), L('sparkle2', 0, 0.5, at=0.1, db=-13)]]),
    'lamp_drain': (-21.69, [[L('fwhoosh2', 0.35, 1.15, rate=0.75, lp=2000, flutter=11, hp=180), L('winglass', 0.5, 1.15, db=-6, lp=3200, flutter=9, hp=200)]]),
    'chop_leap': (-17.5, [[L('grunt', 0.04, 0.46, db=-2, rate=0.8), L('kick', 0, 0.2, db=-4, rate=0.8), L('cloth2', 0.12, 0.6, at=0.04, db=-5)]]),
    'chop_raise': (-21, [[L('lowsw', 0.12, 0.5, rate=0.6), L('chain', 0.86, 1.4, db=-7, rate=0.8), L('unsheath', 0, 0.4, at=0.05, db=-10, rate=0.6)]]),
    'chop_swing': (-15.5, [[L('lowsw', 0.12, 0.45, rate=0.85), L('wwhoosh', 0.08, 0.46, at=0.04, db=-4)]]),
    'fx_chop': (-12.8, [[L('axechop', 0.04, 0.6, rate=0.82), L('collide', 0, 0.28, db=-2, rate=0.85), L('gore', 0, 0.4, at=0.01, db=-4), L('boom2', 0.04, 0.4, db=-3)]]),
    'chop_ground': (-12.8, [[L('boom', 0.95, 2.15), L('slam', 0.36, 1.2, db=-1), L('rocks', 0, 1.1, at=0.03, db=-5), L('crash', 0.22, 0.9, db=-8, rate=0.8)]]),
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


def note(inst, midi, dur):   # audio/<樂器>.mp3 裡挑最近的一段，變速到指定音高
    global TABLE
    if TABLE is None:
        TABLE = (ROOT / 'src/audio/samples.js').read_text(encoding='utf-8')
    line = re.search(r'\b%s: \{.*' % inst, TABLE).group(0)
    z, root, g, at, n = min((tuple(float(v) for v in m) for m in re.findall(r'\{z: (\d+), v: \d+, root: ([\d.]+), g: ([\d.]+), at: (\d+), len: (\d+)', line)), key=lambda s: abs(s[0] - midi))
    blob = (ROOT / 'audio' / f'{inst}.mp3').read_bytes()[int(at):int(at + n)]
    x = g * np.frombuffer(subprocess.run(['ffmpeg', '-v', 'quiet', '-f', 'mp3', '-i', '-', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], input=blob, capture_output=True, check=True).stdout, np.float32).astype(float)
    x = x[max(0, int(np.argmax(np.abs(x) > .004)) - int(.003 * SR)):]
    return speed(x, 2 ** ((midi - root) / 12))[:int(dur * SR)]


def speed(x, rate):   # 變速（音高跟著變）；負的＝倒放
    if rate < 0: x, rate = x[::-1], -rate
    return x if rate == 1 else np.interp(np.arange(0, len(x) - 1, rate), np.arange(len(x)), x)


def layer(n, a, b, at, db, rate, lp=0, flutter=0, hp=0, fade=0):
    if n.startswith('x'):
        x = note(n, a, b); fo = int(len(x) * .5)
    else:
        x = speed(sosfilt(butter(2, 50, 'hp', fs=SR, output='sos'), load(SRC[n])[int(a * SR):int(b * SR)]), rate)
        if rate > 0: x = x[max(0, int(np.argmax(np.abs(x) > np.abs(x).max() * .1)) - int(.004 * SR)):]   # 裁掉開頭的空白，才對得上畫面
        fo = min(int((fade or .08) * SR), len(x) // (1 if fade else 3))
        if lp: x = sosfilt(butter(4, lp, 'lp', fs=SR, output='sos'), x)
        if hp: x = sosfilt(butter(4, hp, 'hp', fs=SR, output='sos'), x)
        if flutter:
            t = np.arange(len(x)) / SR; x = x * (.35 + .65 * np.abs(np.sin(np.pi * flutter * t + 1.7 * np.sin(2 * np.pi * 2.3 * t)))) * np.linspace(1, .12, len(x))
    x = x.copy(); fi = min(int(.002 * SR), len(x)); x[:fi] *= np.linspace(0, 1, fi); x[-fo:] *= np.linspace(1, 0, fo) ** 2
    return int(at * SR), x * (10 ** (db / 20) * .1 / loud(x))   # 每一層先拉到一樣響，db 才是彼此的比例


def mix(L, db):
    P = [layer(*l) for l in L]; y = np.zeros(max(k + len(x) for k, x in P))
    for k, x in P: y[k:k + len(x)] += x
    y = y[:np.flatnonzero(np.abs(y) > np.abs(y).max() * .002)[-1] + 1]; fo = min(int(.03 * SR), len(y) // 4); y[-fo:] *= np.linspace(1, 0, fo)
    for _ in range(3): y = limit(y * min(30, 10 ** (db / 20) / loud(y)))
    return y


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
    for k, (db, V) in MIX.items():
        sfx[k] = []
        for L in V:
            m = mp3(mix(L, db), '80k'); sfx[k].append([len(blob), len(m)]); blob += m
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
