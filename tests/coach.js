await T.rdy; const out = []; const say = (n, v) => out.push((v ? 'OK ' : 'NG ') + n);
const key = k => { const e = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }); dispatchEvent(e); dispatchEvent(new KeyboardEvent('keyup', { key: k, bubbles: true })); return e; };
const box = () => { const c = document.querySelector('.coach'); return c && c.style.display !== 'none' ? c.innerText : ''; };
/* 探索：第一步要真的走；說明步驟攔住移動；視窗打開時收起 */
G.Meta.d.tips = { battle: 1 }; await T.delve({ party: 'fighter,rogue,wizard', seed: 'co1', floor: 1, biome: 'crypt' }); await T.until(() => box()); const run = T.r;
say('滑動畫面不會被瀏覽器搶去捲頁', [...document.querySelectorAll('.zn')].every(z => getComputedStyle(z).touchAction === 'none')); say('第一步可操作', !G.coach.block() && /1／3/.test(box())); say('提示只給照亮的東西', !G.coach.sees(document.querySelector('.hts,.pcs,.lgt') || document.body));
G.settings({ run }); await T.wait(200); say('開視窗時收起', !box() && !G.coach.on); G.ui.modals.slice().forEach(m => m.close(null)); await T.wait(400); say('關視窗後回來', /1／3/.test(box()));
const s0 = run.steps; for (const k of ['w', 'd', 's', 'a']) { if (run.steps > s0) break; key(k); await T.wait(900); } await T.until(() => /2／3/.test(box()) || G.app.name !== 'delve'); say('走一步後前進', /2／3/.test(box()));
const s1 = run.steps, p1 = JSON.stringify(run.pos); for (const k of ['w', 'a', 's', 'd', 'q', 'm', 'p', '1']) key(k); await T.wait(700); say('說明時攔住按鍵', run.steps === s1 && JSON.stringify(run.pos) === p1 && !G.ui.modals.length && /2／3/.test(box()));
/* 中途換場景：中斷並記下進度 */
await G.app.go('hub', {}, { cut: 1 }); await T.wait(200); say('換場景就收掉', !document.querySelector('.coach')); say('記住學到一半', G.Meta.d.tips.delve === .5);
await T.delve({ party: 'fighter,rogue,wizard', seed: 'co1', floor: 1, biome: 'crypt' }); await T.until(() => box()); say('下次從第二步開始', /2／3/.test(box())); key('Enter'); await T.wait(100); say('Enter 下一步', /3／3/.test(box())); key('Escape'); await T.wait(100); say('Esc 略過', !document.querySelector('.coach') && G.Meta.d.tips.delve === 1 && !G.ui.modals.length);
/* 戰鬥 */
const bt = () => G.app.bt, tips = () => G.Meta.d.tips, acts = () => bt().C.round + ':' + bt().C.heroes.map(h => h.acts).join(), calm = () => T.until(() => !bt().busy, 60000), fight = seed => T.battle({ party: 'fighter,rogue,wizard', seed, floor: 1, biome: 'crypt', g: 'crypt_g2' }); /* 指定編隊，以後加新編隊才不會換成別的對手 */
/* 說明框蓋住骰子的面積（百分比） */
const over = () => { const c = document.querySelector('.cbox'), s = document.querySelector('.slots'); if (!box()) return -1; if (!s || !s.children.length) return 0; const a = c.getBoundingClientRect(), q = s.getBoundingClientRect(); return Math.round(100 * Math.max(0, Math.min(a.right, q.right) - Math.max(a.left, q.left)) * Math.max(0, Math.min(a.bottom, q.bottom) - Math.max(a.top, q.top)) / (q.width * q.height)); };
/* 每個人都用第一招，把這一回合打完，跳出說明就先停；再換敵人動 */
const spend = async () => { for (let i = 0; i < 12 && bt().C.phase === 'player' && bt().left() && !box(); i++) { while (!bt().C.get(bt().sel.h).acts) { key('e'); await T.wait(60); } if (bt().sel.s !== 0) key('1'); await T.wait(300); if (box()) return; key('1'); await T.wait(60); await calm(); await T.wait(200); } await T.wait(700); }, turn = async () => { bt().end(); await T.wait(60); await calm(); };
G.Meta.d.tips = { delve: 1 }; await fight('co2'); await T.until(() => box()); say('戰鬥教學只有兩步', /1／2/.test(box())); say('第一步沒蓋住骰子', over() === 0); await T.until(() => !bt().busy); key('1'); await T.until(() => /2／2/.test(box())); say('選了技能就到出手', /2／2/.test(box()) && !!document.querySelector('.hint .led')); await T.wait(300); say('第二步沒蓋住骰子', over() === 0);
/* 再點一次技能會取消選取：退回第一步，不可以停在「點敵人」 */ await T.wait(200); document.querySelector('.skb').click(); await T.wait(300); say('取消選取就退回第一步', bt().sel.s == null && /1／2/.test(box())); document.querySelector('.skb').click(); await T.wait(300); say('重選又到第二步', bt().sel.s != null && /2／2/.test(box())); const n0 = acts(); key('1'); await T.wait(60); await calm(); await T.wait(900); say('同一個數字再按一次就出手', acts() !== n0); say('兩步就結束', !box() && tips().battle === 1 && tips().later.length === 5);
const tip = async () => { const t = box().split('\n')[0]; if (t) { seenTips.push(t + over()); await T.wait(500); key('Enter'); await T.wait(100); } return t; }, seenTips = [];
for (let i = 0; i < 6 && bt().C.round === 1; i++) { await spend(); if (!await tip()) break; } say('第一回合只在卡住時多教換人與結束回合', seenTips.join() === '輪到誰0,結束回合0');
let most = 0; for (let r = 0; r < 9 && tips().later.length && bt().C.phase === 'player'; r++) { await turn(); if (bt().C.phase !== 'player') break; for (const f of bt().C.live()) f.hp = f.maxHp = 9999; for (const h of bt().C.heroes) h.hp = h.maxHp; let n = 0; await T.wait(900); n += !!await tip(); for (let i = 0; i < 4; i++) { await spend(); if (!await tip()) break; n++; } most = Math.max(most, n); }
out.push('  ' + seenTips.join('、')); say('五則各出現一次，都沒蓋住骰子，後面一回合最多一則', seenTips.length === 5 && new Set(seenTips).size === 5 && seenTips.every(x => /[^\d]0$/.test(x)) && most === 1 && !tips().later.length);
/* 略過的人、以前就看過的人都不會再被教；打到一半離開的下次重來 */
G.Meta.d.tips = { delve: 1 }; await fight('co3'); await T.until(() => box()); await G.app.go('hub', {}, { cut: 1 }); await T.wait(200); say('沒學完就離開，下次重來', !document.querySelector('.coach') && !tips().battle);
await fight('co3'); await T.until(() => box()); [...document.querySelectorAll('.cbox .leave')][0].click(); await T.wait(100); await spend(); await T.wait(900); await turn(); await T.wait(900); say('略過以後都不出現', !box() && tips().battle === 1 && !tips().later);
G.Meta.d.tips = { battle: 1, delve: 1 }; await fight('co4'); await T.wait(900); await turn(); await T.wait(900); say('看過舊教學的人不再出現', !box());
out.push('errs ' + JSON.stringify(errs.concat(G.app.errs || []))); out.join('\n')
