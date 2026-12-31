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

曲子裡不用人聲（原本合成的合唱已換成 `xPad` 弦樂和 `xHn` 法國號）。碎玻璃（`crash`）沒有合適的錄音，仍是 `src/audio/dsp.js` 合成的。

每一段用了哪個原始檔，寫在 `tools/samples/make.py` 的 `battle1()` 和 `others()`。

# 實錄音效

打擊、受傷、叫聲、探索與環境聲的實錄，由 `tools/samples/foley.py` 從 [freesound.org](https://freesound.org) 的預覽檔做成：音效全部接在 `fx.mp3`，環境聲每個地點一個 `amb_<地點>.mp3`。每一個都在它的 freesound 頁面標示 CC0。介面、法術這類現實裡沒有的聲音，是幾段錄音疊起來的（`foley.py` 的 `MIX`），裡面的音符用上面的樂器錄音。介面、法術這類現實裡沒有的聲音，是幾段錄音疊起來的（`foley.py` 的 `MIX`），裡面的音符用上面的樂器錄音。介面、法術這類現實裡沒有的聲音，是幾段錄音疊起來的（`foley.py` 的 `MIX`），裡面的音符用上面的樂器錄音。介面、法術這類現實裡沒有的聲音，是幾段錄音疊起來的（`foley.py` 的 `MIX`），裡面的音符用上面的樂器錄音。介面、法術這類現實裡沒有的聲音，是幾段錄音疊起來的（`foley.py` 的 `MIX`），裡面的音符用上面的樂器錄音。介面、法術這類現實裡沒有的聲音，是幾段錄音疊起來的（`foley.py` 的 `MIX`），裡面的音符用上面的樂器錄音。

| 來源 | 作者 | 原標題 | 用在 |
|---|---|---|---|
| <https://freesound.org/s/441666/> | ethanchase7744 | sword slash.wav | `fx_slash`、`slash`、`fx_whirl`、`fx_execute` |
| <https://freesound.org/s/323526/> | Kreastricon62 | Bloody Blade 2.wav | `fx_slash`、`slash`、`stab`、`fx_sweep`、`fx_whirl`、`fx_lust`、`fx_axe`、`claw` |
| <https://freesound.org/s/414296/> | ThefitzyG | goreSplat.wav | `fx_heavy`、`fx_execute`、`bite`、`fx_chop` |
| <https://freesound.org/s/276600/> | insanity54 | body_hit.wav | `fx_heavy`、`heavy`、`blunt`、`fx_sweep`、`fx_impact`、`fx_dive`、`hand_break` |
| <https://freesound.org/s/733887/> | velcronator | Sword Impact | `fx_mace`、`heavy`、`crit` |
| <https://freesound.org/s/321482/> | dslrguide | Metal Hit 2 | `fx_mace` |
| <https://freesound.org/s/517744/> | danlucaz | Punch | `fx_punch`、`punch`、`fx_flurry` |
| <https://freesound.org/s/564230/> | njjjjjjjjjjjjjjjjjjjjjjjj | Huge Slap in the Face | `fx_punch` |
| <https://freesound.org/s/522169/> | magnuswaker | Gut Rip (L to R) | `fx_claw` |
| <https://freesound.org/s/51755/> | erkanozan | Whip 01.wav | `fx_whip`、`sw_whip`、`whip` |
| <https://freesound.org/s/72191/> | snowflakes | whip03.wav | `fx_whip` |
| <https://freesound.org/s/205938/> | Twisted_Euphoria | Arrow Impact | `fx_arrow`、`trap_arrow` |
| <https://freesound.org/s/161098/> | braqoon | arrow_damage.wav | `fx_arrow`、`trap_arrow` |
| <https://freesound.org/s/370203/> | nekoninja | shield guard | `block`、`fx_impact` |
| <https://freesound.org/s/138487/> | JustInvoke | Shield Hit | `block` |
| <https://freesound.org/s/515624/> | mrickey13 | PlayerHurt2 | `hurt` |
| <https://freesound.org/s/416838/> | tonsil5 | Grunt2 - Death Pain.wav | `hurt_big` |
| <https://freesound.org/s/13789/> | wingz | growl.wav | `foe_growl` |
| <https://freesound.org/s/342204/> | Christopherderp | Beast Snarling | `foe_growl`、`sw_beast`、`bite` |
| <https://freesound.org/s/332176/> | ivolipa | Dog_Bark_Agressive.wav | `foe_bark` |
| <https://freesound.org/s/420447/> | Mrthenoronha | Barking 4.wav | `foe_bark` |
| <https://freesound.org/s/540162/> | schreibsel | Snake hissing.mp3 | `foe_hiss` |
| <https://freesound.org/s/553374/> | xoiziox | Snake Hiss | `foe_hiss` |
| <https://freesound.org/s/445968/> | Breviceps | So slimy! | `foe_squish` |
| <https://freesound.org/s/445109/> | Breviceps | Mud Splat | `foe_squish` |
| <https://freesound.org/s/202091/> | spookymodem | Falling Bones.wav | `foe_bone`、`hand_break`、`rise_laid` |
| <https://freesound.org/s/134025/> | danielrutterfilms | Necksnap_build.wav | `foe_bone` |
| <https://freesound.org/s/85568/> | JoelAudio | DRAGON_ROAR.wav | `boss_dragon` |
| <https://freesound.org/s/442964/> | qubodup | Dragon Roar | `boss_dragon` |
| <https://freesound.org/s/221528/> | unfa | Glass Break | `glass_shatter`、`fx_nova`、`hero_down` |
| <https://freesound.org/s/156578/> | SpliceSound | Picture frame dropped on wood floor, shatters.wav | `glass_shatter` |
| <https://freesound.org/s/125957/> | Ryding | Opening a creaking door | `door_open` |
| <https://freesound.org/s/402465/> | LampEight | Door Open Close Heavy Wooden Hard Loud Creak Seal Theatre | `door_open` |
| <https://freesound.org/s/197780/> | sgossner | Footstep on Stone 3 | `step_stone`、`sw_step` |
| <https://freesound.org/s/390764/> | d00121058 | FX_005_footstep_stone_l.wav | `step_stone` |
| <https://freesound.org/s/17502/> | Jace | Coin dropping.wav | `coin`、`sell`、`merchant_hi` |
| <https://freesound.org/s/338260/> | PhilSavlem | Money Bag | `coin`、`sell` |
| <https://freesound.org/s/179222/> | Mixedupmoviestuff | Knife Stab.wav | `fx_stab`、`stab`、`fx_rapier`、`fx_backstab`、`fx_envenom`、`fx_knife`、`fx_fan` |
| <https://freesound.org/s/344404/> | jawbutch | Knife Stab Melon.wav | `fx_stab` |
| <https://freesound.org/s/348112/> | LilMati | Crunch | `fx_bite` |
| <https://freesound.org/s/392883/> | clif_creates | Hard Candy / Bone Crunch | `fx_bite` |
| <https://freesound.org/s/332056/> | qubodup | Fast Collision | `fx_kick`、`heavy`、`blunt`、`fx_smash`、`song`、`turn_enemy`、`fx_chop` |
| <https://freesound.org/s/348242/> | newagesoup | PUNCH-BOXING-03.wav | `fx_kick`、`punch`、`fx_palm`、`fx_flurry`、`bite`、`chop_leap` |
| <https://freesound.org/s/270588/> | michorvath | Anvil Hit 2 | `fx_hammer`、`fx_wrath`、`fx_brand`、`guard` |
| <https://freesound.org/s/270589/> | michorvath | Anvil Hit 1 | `fx_hammer` |
| <https://freesound.org/s/367182/> | GaussTheWizard | swing.mp3 | `sw_blade` |
| <https://freesound.org/s/60024/> | qubodup | swosh swinging sword 37.flac | `sw_blade`、`slash` |
| <https://freesound.org/s/475135/> | bolkmar | FX - Swoosh - Low Pitch | `sw_heavy`、`sweep`、`sw_wide`、`sw_swing`、`fx_sweep`、`chop_raise`、`chop_swing` |
| <https://freesound.org/s/485279/> | Joao_Janz | Wooden Stick Swing 1_4 | `sw_heavy` |
| <https://freesound.org/s/536068/> | EminYILDIRIM | Bow Release Hit | `sw_bow`、`trap_arrow`、`arrow` |
| <https://freesound.org/s/394179/> | saturdaysoundguy | Longbow Release 2.wav | `sw_bow` |
| <https://freesound.org/s/389634/> | _stubb | Wing Flap 1.wav | `sw_wing` |
| <https://freesound.org/s/240476/> | Godowan | wings.wav | `sw_wing` |
| <https://freesound.org/s/580775/> | jvmyka@gmail.com | evil fairy screech.wav | `foe_shriek` |
| <https://freesound.org/s/427412/> | Mega-X-stream | Monster Scream | `foe_shriek` |
| <https://freesound.org/s/616492/> | Empiremonkey | clank.wav | `foe_clank` |
| <https://freesound.org/s/176226/> | markgia | Clanks.wav | `foe_clank` |
| <https://freesound.org/s/202096/> | spookymodem | Goblin Cackle.wav | `foe_cackle`、`fx_sound` |
| <https://freesound.org/s/205751/> | scorpion67890 | Imp Laugh | `foe_cackle` |
| <https://freesound.org/s/175228/> | MinigunFiend | creatures-scuttle-01.wav | `foe_skitter` |
| <https://freesound.org/s/125648/> | tec_studio | insect_noise_011.wav | `foe_skitter` |
| <https://freesound.org/s/347149/> | Mediaman57 | Stone,Block,Drag,Wood,Grind.wav | `foe_rock`、`secret`、`fx_stone`、`hand_rise` |
| <https://freesound.org/s/530987/> | patchytherat | stone door close.wav | `foe_rock`、`secret` |
| <https://freesound.org/s/533203/> | untamed12 | Deep voice_01.mp3 | `foe_chant` |
| <https://freesound.org/s/559558/> | ChuckChuckGoof | Zombie Groan | `boss_bonelord` |
| <https://freesound.org/s/188384/> | wubitog | Slime attack or movement | `boss_mother`、`fx_engulf`、`gate_fungal` |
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
| <https://freesound.org/s/418846/> | KieranKeegan | Key Twist in lock | `unlock`、`disarm` |
| <https://freesound.org/s/147347/> | fuzzpapi | unlock_door.wav | `unlock` |
| <https://freesound.org/s/443806/> | Deathscyp | Spiketrap.wav | `trap_spikes` |
| <https://freesound.org/s/766480/> | rtyrtyrtyrtyrtyrtyrtyrty | Knife Slash Spike Trap sharp sound 4 | `trap_spikes` |
| <https://freesound.org/s/397548/> | LilMati | Page Turn 01 | `page` |
| <https://freesound.org/s/346835/> | yatoimtop | PageTurn.wav | `page`、`card_pick` |
| <https://freesound.org/s/177958/> | Sclolex | Water Dripping in Cave.wav | 環境聲 `crypt` |
| <https://freesound.org/s/363092/> | TheWoodlandNomad | Fire Crackle and Flames 002 | 環境聲 `sanctum`、`camp_fire` |
| <https://freesound.org/s/175020/> | sengjinn | AMBIENCE NIGHT FIELD CRICKET 01.wav | 環境聲 `garden` |
| <https://freesound.org/s/69512/> | audible-edge | Winter wind whistling through window.mp3 | 環境聲 `frost` |
| <https://freesound.org/s/553080/> | Nox_Sound | Ambiance_Atmosphere_Cave_Loop_Stereo.ogg | 環境聲 `fungal` |
| <https://freesound.org/s/173991/> | iankath | Furnace.WAV | 環境聲 `foundry` |
| <https://freesound.org/s/451924/> | kyles | room tone large room church basement heavy deep ventilation or furnace hum.flac | 環境聲 `cathedral` |
| <https://freesound.org/s/262958/> | Unicornaphobist | Glass Tap.wav | `ui_hover`、`ui_click`、`ui_back`、`ui_confirm`、`card_pick` |
| <https://freesound.org/s/321083/> | BenjaminNelan | Wooden Click | `ui_click`、`die_land`、`die_pick`、`die_swap` |
| <https://freesound.org/s/104815/> | TheWah | clinking glass.aiff | `ui_open` |
| <https://freesound.org/s/426596/> | MootMcnoodles | clink.wav | `ui_close`、`ui_confirm`、`disarm`、`die_change` |
| <https://freesound.org/s/218461/> | thomasjaunism | wood block | `ui_error`、`die_land`、`nat1`、`fx_axe` |
| <https://freesound.org/s/320144/> | OwlStorm | Blanket Movement 6 | `turn`、`chop_leap`、`guard` |
| <https://freesound.org/s/334219/> | WasabiWielder | Clothes Rustling 1 | `turn`、`sw_fist`、`sw_leap` |
| <https://freesound.org/s/457741/> | Osiruswaltz | Wall Bump 1.wav | `bump` |
| <https://freesound.org/s/447922/> | Breviceps | Thud / Falling on wooden floor / Snapping, breaking neck | `bump`、`die_land`、`blunt`、`fx_stone`、`guard` |
| <https://freesound.org/s/376749/> | ZenithInfinitiveStudios | Fantasy_ui_Button_5.wav | `secret`、`fx_missile`、`fx_prism`、`cast`、`soul_out` |
| <https://freesound.org/s/370362/> | devilqube | Match Lighting Candle | `candle_light`、`camp_fire` |
| <https://freesound.org/s/155660/> | the_semen_incident | cig_extinguish.wav | `light_low`、`fx_brand`、`poison`、`debuff`、`dot_fire`、`soul_out`、`soul_burn` |
| <https://freesound.org/s/242867/> | Reitanna | blowing out candle.wav | `light_low`、`soul_out` |
| <https://freesound.org/s/878614/> | Qvantor | Gem Sparkle | `shard_get`、`nat20`、`arcane`、`gate_open` |
| <https://freesound.org/s/378799/> | kgeshev | BELL.wav | `seal_get`、`fx_wrath`、`bell`、`boss_die`、`nat20` |
| <https://freesound.org/s/235960/> | mffm | Chains Rattling.wav | `chop_raise` |
| <https://freesound.org/s/512389/> | Kievinay | Bass Impact - Ki_01.mp3 | `trap_rune`、`crit`、`fx_smash`、`fx_palm`、`fx_eldritch`、`fx_wave`、`fx_nova`、`boss_die`、`fx_chop`、`gate_crypt`、`gate_cathedral`、`levelup` |
| <https://freesound.org/s/233065/> | LukeUPF | Stairs.wav | `stairs` |
| <https://freesound.org/s/447931/> | Breviceps | Unfold a map | `map` |
| <https://freesound.org/s/321087/> | BenjaminNelan | Door Locked | `chest_locked` |
| <https://freesound.org/s/162900/> | qubodup | Scissors Snap | `lock_fail` |
| <https://freesound.org/s/381854/> | sqeeeek | suitcase_click_open_sqeeeek.wav | `lock_fail`、`die_flip` |
| <https://freesound.org/s/395422/> | jdagenet | Gong Drone.wav | `chest_curse`、`shadow`、`curse`、`boss_intro`、`dot_dark`、`dread` |
| <https://freesound.org/s/438989/> | Magnesus | Demonic Whisper | `chest_curse`、`fx_whisper`、`curse`、`dot_dark` |
| <https://freesound.org/s/60004/> | qubodup | Fast Sword Swing Sound | `trap_blade`、`whoosh`、`sw_fence`、`claw` |
| <https://freesound.org/s/107589/> | Qat | unsheath_sword.wav | `trap_blade`、`fx_rapier`、`chop_raise` |
| <https://freesound.org/s/275159/> | Bird_man | Sword Clash.wav | `trap_blade` |
| <https://freesound.org/s/442671/> | qubodup | Steam | `trap_gas` |
| <https://freesound.org/s/136542/> | JoelAudio | ELECTRIC_ZAP_001.wav | `trap_rune`、`trap_glass`、`fx_eldritch`、`fx_beam`、`bolt` |
| <https://freesound.org/s/567249/> | iwanPlays | Bricks/Stones/Rocks/Gravel Falling | `trap_pit`、`fx_smash`、`quake`、`hand_rise`、`chop_ground`、`hand_break`、`rise_all` |
| <https://freesound.org/s/449996/> | DJT4NN3R | whoosh_short_mid.wav | `trap_pit`、`sweep`、`sw_smoke`、`sw_leap`、`fx_nova`、`buff`、`chop_swing` |
| <https://freesound.org/s/504626/> | leonelmail | BODY FALL - V HVY - DIRT | `trap_pit`、`fx_trip`、`hero_down`、`chop_ground` |
| <https://freesound.org/s/842099/> | Benthran | Eating a Wet Food | `trap_web`、`gate_fungal` |
| <https://freesound.org/s/473583/> | Nox_Sound | Foley_Whoosh_Rope_Mono.wav | `trap_web`、`sw_whip` |
| <https://freesound.org/s/536763/> | egomassive | Glass.ogg | `trap_glass`、`glass_shatter_big`、`boss_phase`、`boss_die` |
| <https://freesound.org/s/278205/> | IanStarGem | Switch Flip #1 | `disarm`、`bite`、`gate_garden` |
| <https://freesound.org/s/71512/> | philberts | trash_fall.wav | `item` |
| <https://freesound.org/s/434627/> | Dr.%20Macak | ding.wav | `item`、`stun` |
| <https://freesound.org/s/271370/> | inoshirodesign | singing bowl strike sound | `relic`、`fx_beam`、`revive` |
| <https://freesound.org/s/452379/> | steffcaffrey | Small Bell #2 | `reward`、`bless`、`stun` |
| <https://freesound.org/s/163450/> | LeMudCrab | Money Drop | `buy` |
| <https://freesound.org/s/506914/> | schoman3 | Dice_Roll.mp3 | `die_roll` |
| <https://freesound.org/s/162456/> | Kastenfrosch | Dice.mp3 | `die_roll`、`hand_grab` |
| <https://freesound.org/s/629982/> | Flem0527 | Dice Rolling on Table | `die_roll_multi` |
| <https://freesound.org/s/529816/> | mackxd | dice_shake.wav | `die_roll_multi`、`reroll` |
| <https://freesound.org/s/389590/> | Jofae | Swing Woosh | `die_swap`、`whoosh`、`miss`、`counter`、`sw_beast`、`sw_thrust`、`sw_fist`、`fx_trip` |
| <https://freesound.org/s/877966/> | Qvantor | Reverse Swell 2.5s | `nat20`、`shadow`、`mind`、`boss_phase`、`levelup` |
| <https://freesound.org/s/522091/> | magnuswaker | Pound of Flesh 1 | `stab`、`fx_backstab`、`dot_bleed`、`claw` |
| <https://freesound.org/s/196563/> | kylepyke | Knife throw 2.aif | `throw`、`fx_knife`、`fx_fan` |
| <https://freesound.org/s/706676/> | Sadiquecat | Whoosh Bamboo 1 | `throw`、`arrow`、`fx_dive`、`fx_guide` |
| <https://freesound.org/s/418194/> | deleted_user_3656686 | Hard Glass Impact | `crit`、`fx_execute`、`glass_crack` |
| <https://freesound.org/s/37596/> | hello_flowers | Sword.wav | `counter` |
| <https://freesound.org/s/719638/> | zapsplat.com | Lasso rope being spun, spinning through air then throw | `sw_spin`、`fx_whirl`、`fx_axe` |
| <https://freesound.org/s/394186/> | saturdaysoundguy | Slingshot Fly by 2.wav | `sw_thrust` |
| <https://freesound.org/s/90143/> | pengo_au | steam_burst.wav | `sw_smoke`、`fx_smoke` |
| <https://freesound.org/s/504383/> | Joao_Janz | Boots Gravel Feet Slide  1_5 | `sw_step`、`sw_slide`、`rise_all` |
| <https://freesound.org/s/195952/> | minian89 | swing_blood_splatter.mp3 | `fx_lust`、`dot_bleed` |
| <https://freesound.org/s/22440/> | Lunardrive | Single Heartbeat Clean HQ_BeatSmith.wav | `fx_lust` |
| <https://freesound.org/s/202094/> | spookymodem | Acid Bubbling.wav | `fx_envenom`、`fx_acid` |
| <https://freesound.org/s/259563/> | nicktermer | knife throw.wav | `fx_fan` |
| <https://freesound.org/s/260554/> | LookIMadeAThing | Basic Fire whoosh | `fx_missile`、`fx_fireball`、`fire`、`drain`、`dot_fire`、`soul_light` |
| <https://freesound.org/s/683096/> | florianreichelt | Woosh | `fx_wave`、`cast` |
| <https://freesound.org/s/431174/> | Blankened | Fireball Explosion.wav | `fx_fireball`、`fire`、`soul_light` |
| <https://freesound.org/s/244926/> | hnhnh | fire-whoosh.wav | `fx_breath`、`soul_burn`、`lamp_drain`、`gate_foundry` |
| <https://freesound.org/s/271634/> | carmsie | Shadows | `fx_souls`、`whisper` |
| <https://freesound.org/s/82901/> | oworm | Klangschale2.wav | `fx_souls`、`holy`、`mystery` |
| <https://freesound.org/s/326301/> | Wagna | sandfall3.wav | `fx_dust`、`hand_open` |
| <https://freesound.org/s/459999/> | florianreichelt | Swoosh | `fx_petal` |
| <https://freesound.org/s/361470/> | Jofae | Crow Caw | `fx_crow` |
| <https://freesound.org/s/398032/> | swordofkings128 | Splash | `fx_acid` |
| <https://freesound.org/s/609207/> | helloIJustWantSomeSounds | Blop sound | `fx_engulf` |
| <https://freesound.org/s/262635/> | j_p_higgins | Ice Crack 1 | `ice`、`dot_cold`、`gate_frost` |
| <https://freesound.org/s/396447/> | hz37 | Freezing HZA | `ice` |
| <https://freesound.org/s/188767/> | vonz | Thunder (Kraków, Poland, 20.05.2013) | `bolt` |
| <https://freesound.org/s/51745/> | erkanozan | Bubbles.wav | `poison`、`dot_poison` |
| <https://freesound.org/s/392172/> | random_intruder | AHHHH | `holy`、`boss_phase`、`boss_die` |
| <https://freesound.org/s/539956/> | adharca | war horn.wav | `song` |
| <https://freesound.org/s/521831/> | joelcarrsound | Middle Ages War Cry 3.wav | `song` |
| <https://freesound.org/s/467762/> | SGAK | lion.wav | `roar`、`boss_roar` |
| <https://freesound.org/s/420466/> | tahirahg1991 | Roar.m4a | `roar`、`boss_roar` |
| <https://freesound.org/s/431859/> | cheetahzbrain | quake and break.wav | `quake` |
| <https://freesound.org/s/65619/> | otherthings | Exhale_10115a.wav | `drain`、`rise_laid`、`soul_light` |
| <https://freesound.org/s/419594/> | djlprojects | Mystical Wind Chimes Transition FX | `revive` |
| <https://freesound.org/s/18654/> | nkuitse | gong.aiff | `summon`、`turn_enemy` |
| <https://freesound.org/s/169855/> | GnoteSoundz | Wind Chime (G-003) +.wav | `summon` |
| <https://freesound.org/s/856174/> | brktkrgll | Subterranean Deep Sub-Bass Rumble Drop | `summon`、`glass_shatter_big`、`boss_intro`、`boss_roar`、`boss_phase`、`boss_die`、`chop_ground` |
| <https://freesound.org/s/212698/> | dasebr | Breaking a glass bottle | `glass_crack` |
| <https://freesound.org/s/336425/> | 221Beimesche | Glass Shattering and Falling | `glass_shatter_big`、`boss_die` |
| <https://freesound.org/s/121800/> | BOSS%20MUSIC | gong.WAV | `boss_intro` |
| <https://freesound.org/s/269583/> | deleted_user_3854053 | Bubble | `dot_poison` |
| <https://freesound.org/s/138484/> | JustInvoke | Chill Hit | `dot_cold`、`freeze` |
| <https://freesound.org/s/170768/> | esperar | Hmm question.wav | `merchant_hi` |
| <https://freesound.org/s/519112/> | trimono | approving hm.wav | `merchant_hi` |
| <https://freesound.org/s/368817/> | mahakush | male_hum.wav | `keeper` |
| <https://freesound.org/s/116642/> | Woodingp | HeartBeatNEW.aif | `dread`、`boss_phase` |
| <https://freesound.org/s/215140/> | Firestorm002 | Bones Cracking | `hand_rise`、`hand_break`、`rise_all` |
| <https://freesound.org/s/202102/> | spookymodem | Rattling Bones.wav | `hand_rise`、`hand_open`、`rise_all`、`gate_crypt` |
| <https://freesound.org/s/344004/> | Reitanna | heavy grunt.wav | `chop_leap` |
| <https://freesound.org/s/452554/> | kyles | axe chop into wood little debris.wav | `fx_chop` |
| <https://freesound.org/s/332058/> | qubodup | Collision | `chop_ground` |
| <https://freesound.org/s/475965/> | borq1 | knuckles cracking | `hand_grab`、`rise_all` |
| <https://freesound.org/s/217656/> | Reitanna | knuckles cracking.wav | `hand_grab`、`rise_all` |
| <https://freesound.org/s/48980/> | Lunardrive | Metal Door Slam_SoundSmith.wav | `hand_break` |
| <https://freesound.org/s/104347/> | RutgerMuller | Glass Windows Shaking.aif | `lamp_drain`、`gate_open`、`gate_cathedral` |
| <https://freesound.org/s/273466/> | jemburyturner | Big door creak.wav | `gate_open` |
| <https://freesound.org/s/457529/> | Breviceps | Opening the sarcophagus | `gate_crypt` |
| <https://freesound.org/s/501015/> | Crinkem | Leather Stress 1 (Short) | `gate_fungal`、`guard` |
| <https://freesound.org/s/360795/> | dutchlady | snijden_champignons_1.wav | `gate_fungal` |
| <https://freesound.org/s/336888/> | Omnisis | Gate-Heavy-OpenClose-WAV.wav | `gate_foundry` |
| <https://freesound.org/s/452645/> | kyles | ice grinding cracking freezing designed.wav | `gate_frost`、`freeze` |
| <https://freesound.org/s/73678/> | daytripper | TollBell.wav | `gate_frost` |
| <https://freesound.org/s/530988/> | patchytherat | moving stone platform.wav | `gate_cathedral` |
| <https://freesound.org/s/682776/> | thomasanthony321 | Metal gate opening.WAV | `gate_garden` |
| <https://freesound.org/s/106114/> | j1987 | bushmovement.wav | `gate_garden` |
| <https://freesound.org/s/76405/> | dsp9000 | Old Church Bell.wav | `levelup`、`heal` |
| <https://freesound.org/s/274121/> | bone666138 | Choir of Voices - Single Chord | `heal` |
| <https://freesound.org/s/342546/> | timbreknight | Ice cracking | `freeze` |
