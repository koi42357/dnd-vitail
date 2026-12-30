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
| `xLow` | 低音弦樂長音 | VSCO：ContrabassSusVB、CelloEnsSusVib |
| `xTrem` | 弦樂顫弓 | VSCO：CelloEnsTrem、ViolaEnsTrem、ViolinEnsTrem |
| `xPiz` | 弦樂撥奏 | VSCO：ContrabassPizz、CelloEnsPizz、ViolaEnsPizz、ViolinEnsPizz |
| `xBra` | 長音銅管 | VSCO：TubaSus、TromboneSus、TrumpetSus |
| `xTimp` | 定音鼓 | VSCO：Timpani |
| `xHps` | 大鍵琴 | VCSL：Harpsichord, French |
| `xOrgS`、`xOrgF` | 管風琴（輕、響） | VCSL：Pipe Organ Quiet、Loud |
| `xLut` | 撥弦琴（史特拉姆琴，替代魯特琴） | VCSL：Strumstick |
| `xMar` | 馬林巴木琴 | VCSL：Marimba |
| `xKal` | 拇指琴 | VCSL：Kalimba, Tanzania |
| `xAnv` | 鐵砧 | VCSL：Anvil |
| `xWood`、`xStk` | 木魚、響棒 | VCSL：Woodblock、Claves |
| `xTam` | 鈴鼓 | VCSL：Tambourine 1 |
| `xCym` | 鈸 | VCSL：Clash Cymbals 1 |

合唱（`choirA`、`choirO`）沒有找到授權清楚的錄音，仍是 `src/audio/dsp.js` 合成的；碎玻璃（`crash`）也是。

每一段用了哪個原始檔，寫在 `tools/samples/make.py` 的 `battle1()` 和 `others()`。

# 實錄音效

打擊、受傷、叫聲、探索與環境聲的實錄，由 `tools/samples/foley.py` 從 [freesound.org](https://freesound.org) 的預覽檔做成：音效全部接在 `fx.mp3`，環境聲每個地點一個 `amb_<地點>.mp3`。每一個都在它的 freesound 頁面標示 CC0。

| 來源 | 作者 | 原標題 | 用在 |
|---|---|---|---|
| <https://freesound.org/s/441666/> | ethanchase7744 | sword slash.wav | `fx_slash` |
| <https://freesound.org/s/323526/> | Kreastricon62 | Bloody Blade 2.wav | `fx_slash` |
| <https://freesound.org/s/414296/> | ThefitzyG | goreSplat.wav | `fx_heavy` |
| <https://freesound.org/s/276600/> | insanity54 | body_hit.wav | `fx_heavy` |
| <https://freesound.org/s/733887/> | velcronator | Sword Impact | `fx_mace` |
| <https://freesound.org/s/321482/> | dslrguide | Metal Hit 2  | `fx_mace` |
| <https://freesound.org/s/517744/> | danlucaz | Punch | `fx_punch` |
| <https://freesound.org/s/564230/> | njjjjjjjjjjjjjjjjjjjjjjjj | Huge Slap in the Face | `fx_punch` |
| <https://freesound.org/s/522169/> | magnuswaker | Gut Rip (L to R) | `fx_claw` |
| <https://freesound.org/s/51755/> | erkanozan | Whip 01.wav | `fx_whip` |
| <https://freesound.org/s/72191/> | snowflakes | whip03.wav | `fx_whip` |
| <https://freesound.org/s/205938/> | Twisted_Euphoria | Arrow Impact | `fx_arrow` |
| <https://freesound.org/s/161098/> | braqoon | arrow_damage.wav | `fx_arrow` |
| <https://freesound.org/s/370203/> | nekoninja | shield guard | `block` |
| <https://freesound.org/s/138487/> | JustInvoke | Shield Hit | `block` |
| <https://freesound.org/s/515624/> | mrickey13 | PlayerHurt2 | `hurt` |
| <https://freesound.org/s/416838/> | tonsil5 | Grunt2 - Death Pain.wav | `hurt_big` |
| <https://freesound.org/s/13789/> | wingz | growl.wav | `foe_growl` |
| <https://freesound.org/s/342204/> | Christopherderp | Beast Snarling | `foe_growl` |
| <https://freesound.org/s/332176/> | ivolipa | Dog_Bark_Agressive.wav | `foe_bark` |
| <https://freesound.org/s/420447/> | Mrthenoronha | Barking 4.wav | `foe_bark` |
| <https://freesound.org/s/540162/> | schreibsel | Snake hissing.mp3 | `foe_hiss` |
| <https://freesound.org/s/553374/> | xoiziox | Snake Hiss | `foe_hiss` |
| <https://freesound.org/s/445968/> | Breviceps | So slimy! | `foe_squish` |
| <https://freesound.org/s/445109/> | Breviceps | Mud Splat | `foe_squish` |
| <https://freesound.org/s/202091/> | spookymodem | Falling Bones.wav | `foe_bone` |
| <https://freesound.org/s/134025/> | danielrutterfilms | Necksnap_build.wav | `foe_bone` |
| <https://freesound.org/s/85568/> | JoelAudio | DRAGON_ROAR.wav | `boss_dragon` |
| <https://freesound.org/s/442964/> | qubodup | Dragon Roar | `boss_dragon` |
| <https://freesound.org/s/221528/> | unfa | Glass Break | `glass_shatter` |
| <https://freesound.org/s/156578/> | SpliceSound | Picture frame dropped on wood floor, shatters.wav | `glass_shatter` |
| <https://freesound.org/s/125957/> | Ryding | Opening a creaking door | `door_open` |
| <https://freesound.org/s/402465/> | LampEight | Door Open Close Heavy Wooden Hard Loud Creak Seal Theatre | `door_open` |
| <https://freesound.org/s/197780/> | sgossner | Footstep on Stone 3 | `step_stone` |
| <https://freesound.org/s/390764/> | d00121058 | FX_005_footstep_stone_l.wav | `step_stone` |
| <https://freesound.org/s/17502/> | Jace | Coin dropping.wav | `coin` |
| <https://freesound.org/s/338260/> | PhilSavlem | Money Bag | `coin` |
| <https://freesound.org/s/179222/> | Mixedupmoviestuff | Knife Stab.wav | `fx_stab` |
| <https://freesound.org/s/344404/> | jawbutch | Knife Stab Melon.wav | `fx_stab` |
| <https://freesound.org/s/348112/> | LilMati | Crunch | `fx_bite` |
| <https://freesound.org/s/392883/> | clif_creates | Hard Candy / Bone Crunch | `fx_bite` |
| <https://freesound.org/s/332056/> | qubodup | Fast Collision | `fx_kick` |
| <https://freesound.org/s/348242/> | newagesoup | PUNCH-BOXING-03.wav | `fx_kick` |
| <https://freesound.org/s/270588/> | michorvath | Anvil Hit 2 | `fx_hammer` |
| <https://freesound.org/s/270589/> | michorvath | Anvil Hit 1 | `fx_hammer` |
| <https://freesound.org/s/367182/> | GaussTheWizard | swing.mp3 | `sw_blade` |
| <https://freesound.org/s/60024/> | qubodup | swosh swinging sword 37.flac | `sw_blade` |
| <https://freesound.org/s/475135/> | bolkmar | FX - Swoosh - Low Pitch | `sw_heavy` |
| <https://freesound.org/s/485279/> | Joao_Janz | Wooden Stick Swing 1_4 | `sw_heavy` |
| <https://freesound.org/s/536068/> | EminYILDIRIM | Bow Release Hit | `sw_bow` |
| <https://freesound.org/s/394179/> | saturdaysoundguy | Longbow Release 2.wav | `sw_bow` |
| <https://freesound.org/s/389634/> | _stubb | Wing Flap 1.wav | `sw_wing` |
| <https://freesound.org/s/240476/> | Godowan | wings.wav | `sw_wing` |
| <https://freesound.org/s/580775/> | jvmyka@gmail.com | evil fairy screech.wav | `foe_shriek` |
| <https://freesound.org/s/427412/> | Mega-X-stream | Monster Scream | `foe_shriek` |
| <https://freesound.org/s/616492/> | Empiremonkey | clank.wav | `foe_clank` |
| <https://freesound.org/s/176226/> | markgia | Clanks.wav | `foe_clank` |
| <https://freesound.org/s/202096/> | spookymodem | Goblin Cackle.wav | `foe_cackle` |
| <https://freesound.org/s/205751/> | scorpion67890 | Imp Laugh | `foe_cackle` |
| <https://freesound.org/s/175228/> | MinigunFiend | creatures-scuttle-01.wav | `foe_skitter` |
| <https://freesound.org/s/125648/> | tec_studio | insect_noise_011.wav | `foe_skitter` |
| <https://freesound.org/s/347149/> | Mediaman57 | Stone,Block,Drag,Wood,Grind.wav | `foe_rock` |
| <https://freesound.org/s/530987/> | patchytherat | stone door close.wav | `foe_rock` |
| <https://freesound.org/s/533203/> | untamed12 | Deep voice_01.mp3 | `foe_chant` |
| <https://freesound.org/s/559558/> | ChuckChuckGoof | Zombie Groan | `boss_bonelord` |
| <https://freesound.org/s/188384/> | wubitog | Slime attack or movement | `boss_mother` |
| <https://freesound.org/s/267240/> | zerokingfull | Monster roar.mp3 | `boss_smith` |
| <https://freesound.org/s/643741/> | SnowFightStudios | Ghostly Moan.mp3 | `boss_abbot` |
| <https://freesound.org/s/398278/> | DRFX | Female Scream 2 | `boss_queen` |
| <https://freesound.org/s/370367/> | LilMati | Step On Dirt | `step_dirt` |
| <https://freesound.org/s/487862/> | BenDrain | Footsteps_Dirt_Single_05.wav | `step_dirt` |
| <https://freesound.org/s/398554/> | raceynovel | footstep_metal.ogg | `step_metal` |
| <https://freesound.org/s/397286/> | revolverssmoke | Step in metal 2 | `step_metal` |
| <https://freesound.org/s/778568/> | BlondPanda | Steps_Fine_Snow_Or_Sand_Strong_29 | `step_ice` |
| <https://freesound.org/s/384422/> | cabled_mess | Footstep in the snow_02 [RAW] | `step_ice` |
| <https://freesound.org/s/151235/> | OwlStorm | Grassy Footstep 4 | `step_grass` |
| <https://freesound.org/s/396016/> | morganpurkis | Rustling Grass 4.wav | `step_grass` |
| <https://freesound.org/s/390762/> | d00121058 | FX_007_footstep_tile_l.wav | `step_marble` |
| <https://freesound.org/s/32646/> | carrigsound | Step 9.wav | `step_marble` |
| <https://freesound.org/s/573654/> | The_Frisbee_of_Peace | Wooden Chest Open.wav | `chest_open` |
| <https://freesound.org/s/377552/> | Mafon2 | Wooden Creak | `chest_open` |
| <https://freesound.org/s/418846/> | KieranKeegan | Key Twist in lock | `unlock` |
| <https://freesound.org/s/147347/> | fuzzpapi | unlock_door.wav | `unlock` |
| <https://freesound.org/s/443806/> | Deathscyp | Spiketrap.wav | `trap_spikes` |
| <https://freesound.org/s/766480/> | rtyrtyrtyrtyrtyrtyrtyrty | Knife Slash Spike Trap sharp sound 4 | `trap_spikes` |
| <https://freesound.org/s/397548/> | LilMati | Page Turn 01 | `page` |
| <https://freesound.org/s/346835/> | yatoimtop | PageTurn.wav | `page` |
| <https://freesound.org/s/177958/> | Sclolex | Water Dripping in Cave.wav | 環境聲 `crypt` |
| <https://freesound.org/s/363092/> | TheWoodlandNomad | Fire Crackle and Flames 002 | 環境聲 `sanctum` |
| <https://freesound.org/s/175020/> | sengjinn | AMBIENCE NIGHT FIELD CRICKET 01.wav | 環境聲 `garden` |
| <https://freesound.org/s/69512/> | audible-edge | Winter wind whistling through window.mp3 | 環境聲 `frost` |
| <https://freesound.org/s/553080/> | Nox_Sound | Ambiance_Atmosphere_Cave_Loop_Stereo.ogg | 環境聲 `fungal` |
| <https://freesound.org/s/173991/> | iankath | Furnace.WAV | 環境聲 `foundry` |
| <https://freesound.org/s/451924/> | kyles | room tone large room church basement heavy deep ventilation or furnace hum.flac | 環境聲 `cathedral` |
