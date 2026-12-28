/* window.__src（src/ui/cloud.js 的原始碼）由 run.py 放進來 */
await T.rdy; const out=[], ok=(c,t)=>out.push((c?'OK ':'NG ')+t), W=T.wait, M=G.Meta;
/* 假的雲端：server 是所有裝置共用的文件；每台裝置各有自己的 localStorage */
const server={v:null,n:0,on:0,subs:new Set(),fail:[]}; const clone=x=>x==null?x:Object.freeze(JSON.parse(JSON.stringify(x)));
const mk=me=>({use:async n=>{await W(60);return n==='db'?{doc:p=>{if(p.split('/').length%2)throw new TypeError('path '+p);server.path=p;const on=server.on;return{async set(b){await W(30);if(on!==server.on)return new Promise(()=>{});if(server.fail.length){const c=server.fail.shift();if(c)throw{code:c,message:'x'}}if(JSON.stringify(b).length>262144)throw{code:'invalid_argument'};server.v=clone(b);server.n++;for(const f of server.subs)f()},onSnapshot(f,err){let first=1;const go=()=>f({exists:!!server.v,data:()=>server.v||undefined,metadata:{fromCache:false,hasPendingWrites:false}});if(server.cacheFirst)setTimeout(()=>f({exists:false,data:()=>undefined,metadata:{fromCache:true,hasPendingWrites:false}}),10);setTimeout(go,120);server.subs.add(go);server.err=err;return()=>server.subs.delete(go)}}}}:n==='user'?{id:async()=>me}:null}});
/* 等到條件成立就往下走；上限放寬，沒有顯示卡的機器才來得及 */
const wait=async(f,ms)=>{const t=performance.now();while(!f()&&performance.now()-t<(ms||15000))await W(20);return !!f()};
/* 守窗人說新台詞時會存檔，時間不固定，測試時請他安靜 */ G.KEEPER.length=0;
/* 換裝置：清空本機資料並重新載入模組狀態。on 是現在開著的裝置，前一台關掉以後就不能再寫入 */
const boot=async(store)=>{server.on++;server.subs.clear();localStorage.clear();for(const k in store||{})localStorage.setItem(k,store[k]);M.load();if(!localStorage.getItem('vitrail.meta'))M.d=M.fresh();(0,eval)(window.__src.replace('GAP = 15000','GAP = 60'));G.cloud.start()};
const dump=()=>{const o={};for(const k of ['vitrail.meta','vitrail.run','vitrail.cloud','vitrail.backup']){const v=localStorage.getItem(k);if(v!=null)o[k]=v}return o};
const L=()=>JSON.parse(localStorage.getItem('vitrail.cloud')||'{}');
G.app.go('hub',{},{cut:1});await W(300);
if(!window.__src)out.push('NG 沒有原始碼');
/* 1. 沒有 claude：完全不啟動 */
delete window.claude;await boot();ok(G.cloud.state==='off'&&G.cloud.text()===''&&G.cloud.label()===null,'本機開啟時不啟動');
/* 2. 全新玩家、雲端是空的：不寫入空存檔 */
window.claude=mk('u1');server.cacheFirst=1;await boot();await wait(()=>G.cloud.state==='on');await W(300);ok(server.n===0&&server.v===null,'全新玩家不寫入空存檔');ok(server.path==='data/users/u1/save','路徑 '+server.path);
/* 3. 有進度後自動上傳 */
M.d.runs=3;M.d.wins=1;M.d.total=500;M.d.shards=120;M.d.nodes=['r1_a','r1_b'];M.save();await wait(()=>server.n>0,20000);ok(server.v&&JSON.parse(server.v.m).shards===120&&!L().dirty&&L().tok===server.v.tok,'有進度後上傳　'+G.cloud.text());const devA=dump(),n1=server.n;await W(400);ok(server.n===n1,'沒有變動就不再寫入');
/* 4. 新裝置：自動接上 */
await boot();await wait(()=>M.d.shards===120);ok(M.d.shards===120&&M.d.runs===3&&!L().dirty,'新裝置自動接上雲端');await wait(()=>!G.app.going);
/* 5. 這台（B）前進；A 回來時沒有新進度 → 直接接上 */
M.d.runs=4;M.d.shards=200;M.d.total=580;M.save();await wait(()=>JSON.parse(server.v.m).shards===200,20000);const devB=dump();await boot(devA);M.d.set.music=.1;M.d.said.x=1;M.save();await wait(()=>M.d.shards===200);ok(M.d.shards===200&&!G.ui.modals.length,'另一台較新、這台只調過音量：直接接上');await wait(()=>!G.app.going);
/* 6. 兩邊都前進 → 詢問；選雲端會留備份 */
await boot(devB);await wait(()=>G.cloud.state==='on');await W(200);M.d.runs=6;M.d.shards=300;M.d.total=700;M.save();await wait(()=>JSON.parse(server.v.m).shards===300,20000);const oldA=Object.assign({},devA);{const m=JSON.parse(oldA['vitrail.meta']);m.runs=5;m.shards=77;m.total=600;oldA['vitrail.meta']=JSON.stringify(m)}const n6=server.n;await boot(oldA);M.save();await wait(()=>G.ui.modals.length>0);ok(G.ui.modals.length===1&&/兩份不同的進度/.test(G.ui.modals[0].el.innerText),'兩邊都有新進度時詢問');ok(server.n===n6,'詢問期間不覆寫雲端');ok(document.activeElement===document.body||!G.ui.modals[0].el.contains(document.activeElement),'沒有預先選好按鈕');window.__shot=1;
[...G.ui.modals[0].el.querySelectorAll('.btn')].find(b=>/接續雲端/.test(b.innerText)).click();await wait(()=>M.d.shards===300);ok(M.d.shards===300&&JSON.parse(G.cloud.backup().m).shards===77,'選雲端：換上雲端、本機那份留成備份');await wait(()=>!G.app.going);
/* 7. 再一次，選這台裝置 */
await boot(oldA);M.save();await wait(()=>G.ui.modals.length>0);[...G.ui.modals[0].el.querySelectorAll('.btn')].find(b=>/這台裝置/.test(b.innerText)).click();await wait(()=>JSON.parse(server.v.m).shards===77,20000);ok(JSON.parse(server.v.m).shards===77&&JSON.parse(G.cloud.backup().m).shards===300&&M.d.shards===77,'選這台裝置：覆寫雲端、雲端那份留成備份');
/* 8. 冒險中不打斷 */
const run=T.run({party:'fighter,rogue,wizard',seed:'cl',floor:1,biome:'crypt'});M.saveRun(run);await wait(()=>server.v.r&&JSON.parse(server.v.r).seed==='cl',20000);ok(!!server.v.r,'進行中的冒險也會上傳');G.Meta.d.tips={battle:1,delve:1};await T.delve({party:'fighter,rogue,wizard',seed:'cl2',floor:1,biome:'crypt'});G.app.save(T.r);
server.v=clone(Object.assign({},server.v,{tok:'zzz',dev:'other',m:JSON.stringify(Object.assign(JSON.parse(server.v.m),{shards:999,runs:9}))}));for(const f of server.subs)f();await W(1200);ok(G.ui.modals.length===0&&G.app.name==='delve'&&G.cloud.state==='clash','冒險途中不跳出詢問　'+G.cloud.text());const n8=server.n;G.app.save(T.r);await W(400);ok(server.n===n8,'未決定前不覆寫雲端');G.app.go('hub',{},{cut:1});await wait(()=>G.ui.modals.length>0,5000);ok(G.ui.modals.length===1,'回到聖堂才詢問');[...G.ui.modals[0].el.querySelectorAll('.btn')].find(b=>/接續雲端/.test(b.innerText)).click();await wait(()=>M.d.shards===999);ok(M.d.shards===999,'接續雲端');await wait(()=>!G.app.going);
/* 9. 暫時失敗會重試、額度滿了就停 */
M.d.shards=1000;server.fail=['quota_exceeded'];M.save();await wait(()=>G.cloud.state==='err',20000);ok(G.cloud.state==='err'&&M.d.shards===1000&&JSON.parse(localStorage.getItem('vitrail.meta')).shards===1000&&L().dirty===1,'寫入被拒：停止同步，本機進度不受影響　'+G.cloud.text());const devC=dump();
await boot(devC);await wait(()=>JSON.parse(server.v.m).shards===1000,20000);ok(JSON.parse(server.v.m).shards===1000,'下次開啟會補上傳');
/* 10. 沒登入／不提供 */
window.claude={use:async()=>null};await boot(devC);await W(200);ok(G.cloud.state==='off'&&G.cloud.text()==='','未提供時安靜退出');window.claude=mk(null);await boot(devC);await W(300);ok(G.cloud.state==='off','沒有身分時安靜退出');
/* 11. 雲端資料壞掉：不採用也不清空 */
window.claude=mk('u1');server.v=clone({tok:'bad',dev:'x',m:'{oops',r:''});const n11=server.n;await boot(devC);await wait(()=>G.cloud.state==='err');await W(400);ok(M.d.shards===1000&&server.n===n11&&G.cloud.state==='err','雲端資料損壞時不採用、不覆寫');
/* 12. 清除進度 */
server.v=null;await boot(devC);await wait(()=>server.v,20000);M.wipe();await wait(()=>JSON.parse(server.v.m).runs===0,20000);ok(JSON.parse(server.v.m).runs===0&&!server.v.r,'清除進度會同步到雲端');
ok(errs.length===0,'errs '+JSON.stringify(errs));out.join('\n')
