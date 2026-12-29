# 樂器錄音

音樂用的樂器單音錄音，由 `tools/samples/make.py` 從下面兩包的官方壓縮檔做成，一個樂器一個 `.mp3`。整首做好的音樂不收。

| 錄音包 | 授權 | 授權寫在哪 | 官方下載 |
|---|---|---|---|
| VSCO 2 Community Edition（XRNI 轉檔版 2.1），Versilian Studios | CC0 | <https://versilian-studios.com/vsco-community/> | <https://s3.amazonaws.com/VersilianStudios/VSCO-2.1-XRNI-20170216.zip> |
| Versilian Community Sample Library（VCSL）1.2.2 | CC0 | 壓縮檔內的 `README.md`、<https://versilian-studios.com/vcsl/> | <https://www.dropbox.com/s/t9i75ur4i0x0n1j/VCSL-1.2.2-RC.zip> |

| 檔案 | 樂器 | 來自 |
|---|---|---|
| `xPad` | 弦樂群長音 | VSCO：CelloEnsSusVib、ViolaEnsSusVib、ViolinEnsSusVib |
| `xVln` | 小提琴獨奏 | VSCO：SViolinVib |
| `xVc` | 大提琴群長音 | VSCO：CelloEnsSusVib |
| `xFl` | 長笛 | VSCO：FluteSusVib |
| `xHn` | 法國號長音 | VSCO：FHornSus |
| `xGls` | 玻璃杯 | VCSL：Wine Glasses |
| `xHarp` | 民謠豎琴 | VCSL：Folk Harp |
| `xGlk` | 鐵琴 | VCSL：Glockenspiel |
| `xBell` | 管鐘 | VCSL：Tubular Bells 1 |
| `xBass` | 低音撥奏 | VSCO：ContrabassPizz、CelloEnsPizz |
| `xOst` | 短弓弦樂 | VSCO：ContrabassSpic、CelloEnsSpic、ViolaEnsSpic、ViolinEnsSpic |
| `xBrs` | 短音銅管 | VSCO：TromboneStac、FHornStac |
| `xDum`、`xKah` | 框鼓 | VCSL：Frame Drum |
| `xTak` | 達布卡鼓 | VCSL：Darbuka |
| `xTai` | 大鼓 | VCSL：Bass Drum 1、Tom 1 |
| `xShk` | 沙鈴 | VCSL：Shaker, Small |
| `xRise` | 吊鈸漸強 | VCSL：Suspended Cymbal 1 |
| `xTimp` | 定音鼓 | VSCO：Timpani |
| `xHps` | 大鍵琴 | VCSL：Harpsichord, French |
| `xOrgS`、`xOrgF` | 管風琴（輕、響） | VCSL：Pipe Organ Quiet、Loud |
| `xAnv` | 鐵砧 | VCSL：Anvil |

合唱沒有找到授權清楚的錄音，戰鬥曲改用法國號與長號。

每一段用了哪個原始檔，寫在 `tools/samples/make.py` 的 `battle1()` 和 `others()`。
