// The simulation: trucks, racks, deliveries, stations, missions, and the shift P&L.
let S,running=true,selZone=null,HOVT=null;
const money=v=>(v<0?'-$':'$')+Math.abs(Math.round(v)).toLocaleString();
function fmtT(t){const m=Math.floor(360+t),d=Math.floor(m/1440)+1,h=Math.floor(m/60)%24,mm=m%60;return 'Day '+d+' '+String(h).padStart(2,'0')+':'+String(mm).padStart(2,'0')}
const hm=t=>fmtT(t).slice(-5);
function log(msg,k){S.log.unshift({t:S.t,msg,k:k||'info'});if(S.log.length>40)S.log.pop()}
function shortLog(p,msg){if(S.t-S.short[p]>30){S.short[p]=S.t;log(msg,'warn')}}
function rackUnits(p){return S.rack[p].reduce((a,x)=>a+(x?x.qty:0),0)}
function stagedPals(){const R=S.rc;const a=R.iq.concat(R.pq);if(R.insp)a.push(R.insp.pal);if(R.unl)a.push(R.unl.pal);if(R.put)a.push(R.put.pal);return a}
function stockP(p){let n=rackUnits(p);for(const pl of stagedPals())if(pl.p===p)n+=pl.qty;for(const k of S.inT)for(const pl of k.pallets)if(pl.p===p)n+=pl.qty;return n}
const rawUnits=()=>stockP(0)+stockP(1)+stockP(2)+S.kits*3;
const fgT=()=>S.fgA+S.fgB;
const wipN=()=>S.buf.reduce((a,b)=>a+b.length,0)+S.st.filter(x=>x.busy||x.hold).length;
const binN=()=>S.bins.reduce((a,b)=>a+b.q+b.pend,0);
const slotsOK=()=>CFG.recv==='xdock'?2:8;
function nextPick(p){const r=S.rack[p];let bi=-1;for(let i=0;i<r.length;i++){if(!r[i])continue;if(bi<0||(CFG.store==='fifo'?r[i].born<r[bi].born:r[i].born>r[bi].born))bi=i}return bi}
function pick(p,n){let got=0;while(got<n){const bi=nextPick(p);if(bi<0)break;const pal=S.rack[p][bi],k=Math.min(n-got,pal.qty);pal.qty-=k;got+=k;if(pal.qty<=0)S.rack[p][bi]=null}return got}
function nextModel(){const i=S.seq++;if(CFG.mix==='single')return 'A';if(CFG.mix==='level')return 'AABAABA'[i%7];return (i%42)<30?'A':'B'}

function init(){
const xd=CFG.recv==='xdock',kit=CFG.deliv==='kit',mix=CFG.mix!=='single';
S={t:0,rack:[0,1,2].map(p=>{const r=Array(8).fill(null);(xd?[-100,-40]:[-220,-130,-40]).forEach((b,i)=>{r[i]={p,qty:14,born:b}});return r}),
inT:[],out:[],rc:{unl:null,insp:null,put:null,iq:[],pq:[],used:Array(10).fill(false)},
bins:[0,1,2].map(p=>({q:kit?(p===0?12:0):12,pend:0})),rq:[0,0,0],queue:[],nextPush:0,kits:kit?6:0,kitT:0,
st:STN.map(()=>({busy:false,hold:false,prog:0,ct:BASE,co:0,down:false,repair:false,state:'idle',why:'',forParts:false,model:'A',last:null})),
buf:[['A'],['A'],['A']],fgA:mix?4:6,fgB:mix?2:0,seq:0,rw:[],tq:[],tech:{k:'tech',x:170,y:660,spd:150,jobs:[],down:0},
nextIn:8,nextOut:45,late:false,hot:null,rush:false,abs:null,qs:null,vmiDue:null,vmiP:null,vmiLate:false,
util:[0,0,0,0],hist:[],ev:[],nextH:0,mis:null,
m:{made:[],dem:0,ship:0,shipA:0,shipB:0,shortU:0,exp:0,def:0,d2s:[],prem:0,sv:0,stCum:0,rawCum:0,trucks:0,repairs:0,cLab:0,cHand:0,cInsp:0,cCarry:0},log:[],short:[-99,-99,-99],v:[]};
mkV();log('Shift starts. First inbound truck due in a few minutes.','info');
}
function mkV(){S.v=[];const d=CFG.deliv;
if(d==='tugger')S.v.push({k:'tug',route:ROUTE,x:PK.x,y:PK.y,spd:86,jobs:[],cargo:[0,0,0],down:0,dir:0});
else if(d==='kit')S.v.push({k:'kit',route:KROUTE,x:KT.x,y:KT.y,spd:86,jobs:[],cargo:[0,0,0],down:0,dir:Math.PI});
else if(d==='fork')for(let i=0;i<2;i++)S.v.push({k:'fork',hx:540+i*50,x:540+i*50,y:RL,spd:110,jobs:[],cargo:[0,0,0],down:0,dir:Math.PI});
else for(let i=0;i<4;i++)S.v.push({k:'amr',i,hx:500+i*36,x:500+i*36,y:RL,spd:115,jobs:[],cargo:[0,0,0],down:0,bat:0.55+0.45*Math.random(),dir:0,charging:false});
}
function drop(v,p){const b=S.bins[p];b.q+=v.cargo[p];b.pend=Math.max(0,b.pend-v.cargo[p]);v.cargo[p]=0}
function loadTug(v){sfx('horn');for(let p=0;p<3;p++){const b=S.bins[p];const totes=CFG.repl==='kanban'?Math.max(0,Math.min(2,Math.floor((CAP-b.q-b.pend)/5))):1;if(!totes)continue;const n=pick(p,totes*5);v.cargo[p]+=n;b.pend+=n;if(n<totes*5)shortLog(p,'Rack is out of '+PARTS[p].n.toLowerCase()+'. The tugger leaves short.')}}
function loadKit(v){sfx('horn');const b=S.bins[0];const need=CFG.repl==='kanban'?Math.max(0,Math.min(10,CAP-b.q-b.pend)):3;const n=Math.min(need,S.kits);S.kits-=n;v.cargo[0]+=n;b.pend+=n;if(n<need)shortLog(0,'Kitting is behind. The kit cart leaves short.')}
function planTug(v){for(const w of v.route){v.jobs.push({go:1,x:w.x,y:w.y});if(w.a==='load')v.jobs.push({d:2,start:v.k==='kit'?loadKit:loadTug});else if(typeof w.a==='number'){const p=w.a;v.jobs.push({d:1,done:vv=>drop(vv,p)})}}}
function planOD(v){
if(v.k==='amr'&&v.bat<0.25){const px=258+v.i*22;v.jobs.push({go:1,x:v.x,y:RL},{go:1,x:330,y:RL},{go:1,x:330,y:600},{go:1,x:px,y:655},{d:14,start:vv=>{vv.charging=true},done:vv=>{vv.bat=1;vv.charging=false}},{go:1,x:330,y:600},{go:1,x:330,y:RL},{go:1,x:v.hx,y:RL});return}
if(!S.queue.length){if(Math.abs(v.x-v.hx)>1||Math.abs(v.y-RL)>1)v.jobs.push({go:1,x:v.x,y:RL},{go:1,x:v.hx,y:RL});return}
const p=S.queue.shift(),bx=STN[p].x,unit=v.k==='fork'?10:5;
v.jobs.push({go:1,x:v.x,y:RL},{go:1,x:PK.x,y:RL},{d:v.k==='fork'?1.5:0.7,start:vv=>{if(vv.k==='amr')sfx('chirp');S.rq[p]=Math.max(0,S.rq[p]-1);const n=pick(p,unit);vv.cargo[p]=n;S.bins[p].pend+=n;if(!n){shortLog(p,'Rack is out of '+PARTS[p].n.toLowerCase()+'. Delivery request cannot be filled.');vv.jobs.length=0;vv.jobs.push({go:1,x:vv.hx,y:RL})}}},{go:1,x:bx,y:RL},{go:1,x:bx,y:DL+10},{d:1,done:vv=>drop(vv,p)},{go:1,x:bx,y:RL},{go:1,x:v.hx,y:RL});
}
function runV(v,dt){
if(v.down>S.t)return;
if(!v.jobs.length){if(v.route)planTug(v);else if(v.k==='fork'||v.k==='amr')planOD(v);if(!v.jobs.length)return}
const j=v.jobs[0];
if(j.go){const dx=j.x-v.x,dy=j.y-v.y,d=Math.hypot(dx,dy),s=v.spd*dt;if(v.bat!=null&&d>0)v.bat=Math.max(0,v.bat-dt/90);if(d<=s){v.x=j.x;v.y=j.y;v.jobs.shift()}else{v.x+=dx/d*s;v.y+=dy/d*s;v.dir=Math.atan2(dy,dx)}}
else{if(j.end==null){j.end=S.t+j.d;if(j.start)j.start(v)}if(v.jobs[0]===j&&S.t>=j.end){v.jobs.shift();if(j.done)j.done(v)}}
}
function requests(){
const d=CFG.deliv;if(d==='tugger'||d==='kit')return;
if(CFG.repl==='kanban'){for(let p=0;p<3;p++){const b=S.bins[p];
if(d==='fork'){if(S.rq[p]===0&&b.q+b.pend<=7){S.queue.push(p);S.rq[p]++}}
else{const need=Math.floor((CAP-b.q-b.pend)/5)-S.rq[p];for(let k=0;k<need;k++){S.queue.push(p);S.rq[p]++}}}}
else if(S.t>=S.nextPush){for(let p=0;p<3;p++){S.queue.push(p);S.rq[p]++}S.nextPush=S.t+(d==='fork'?40:20)}
}
function kitting(dt){if(CFG.deliv!=='kit'||S.kits>=12)return;if([0,1,2].some(p=>rackUnits(p)<1)){S.kitT=0;return}S.kitT+=dt;if(S.kitT>=1.1){S.kitT=0;for(let p=0;p<3;p++)pick(p,1);S.kits++}}
function task(T){const f=Math.min(1,(S.t-T.t0)/T.d);T.pal.x=T.fx+(T.tx-T.fx)*f;T.pal.y=T.fy+(T.ty-T.fy)*f;return f>=1}
function spawnIn(hot,counts){const door=[0,1,2].find(d=>!S.inT.some(k=>k.door===d));if(door==null)return false;const pallets=[];(counts||[1,1,1]).forEach((n,p)=>{for(let i=0;i<n;i++)pallets.push({p,qty:14,born:S.t,x:0,y:0})});S.inT.push({door,y:DIN[door],x:-120,st:'in',hot,pallets});if(!hot)S.m.trucks++;return true}
function lateArrived(){if(S.late){S.late=false;S.hot=null;log('The late supplier truck finally arrives.','good')}}
function receiving(dt){
const R=S.rc,t=S.t;
if(CFG.inbound==='vmi'){
if(S.vmiDue==null){const st=[0,1,2].map(stockP);if(Math.min(...st)<30){S.vmiP=st.map(x=>Math.max(0,Math.min(3,Math.ceil((60-x)/14))));S.vmiDue=t+40+(S.vmiLate?150:0);if(S.vmiLate){S.vmiLate=false;S.late=true}log('Supplier sees low stock and dispatches a truck (VMI), '+S.vmiP.reduce((a,b)=>a+b,0)+' pallets.','info')}}
else if(t>=S.vmiDue){if(spawnIn(false,S.vmiP)){S.vmiDue=null;lateArrived()}else S.vmiDue=t+2}}
else if(t>=S.nextIn){if(spawnIn(false)){lateArrived();S.nextIn=t+CFG.inbound}else S.nextIn=t+2}
if(S.late&&S.hot==null&&[0,1,2].some(p=>stockP(p)<12)){S.hot=t+30;S.m.prem+=1500;log('Planner orders premium freight for $1,500. Arrives in 30 minutes.','warn')}
if(S.hot>0&&t>=S.hot&&spawnIn(true)){S.hot=-1;log('Expedited truck is at the dock.','good')}
for(const k of S.inT){if(k.st==='in'){k.x=Math.min(15,k.x+70*dt);if(k.x>=15){k.st='dock';k.arr=t;sfx('truckIn')}}else if(k.st==='dock'){if(!k.pallets.length&&!(R.unl&&R.unl.k===k))k.st='out'}else k.x-=70*dt}
S.inT=S.inT.filter(k=>k.x>-140);
if(R.unl&&task(R.unl)){(CFG.recv==='xdock'?R.pq:R.iq).push(R.unl.pal);R.unl=null}
if(!R.unl){const k=S.inT.find(k=>k.st==='dock'&&k.pallets.length),sp=R.used.indexOf(false);if(k&&sp>=0){const pal=k.pallets.shift();pal.arr=k.arr;pal.spot=sp;R.used[sp]=true;R.unl={pal,k,fx:112,fy:k.y,tx:SPOTS[sp].x,ty:SPOTS[sp].y,t0:t,d:2.5}}}
if(R.insp&&t>=R.insp.end){R.pq.push(R.insp.pal);R.insp=null}
if(!R.insp&&R.iq.length)R.insp={pal:R.iq.shift(),t0:t,end:t+2};
if(R.put&&task(R.put)){const p=R.put.pal;S.rack[p.p][R.put.slot]=p;S.m.d2s.push(t-p.arr);if(S.m.d2s.length>12)S.m.d2s.shift();R.put=null}
if(!R.put){const lim=slotsOK();for(let i=0;i<R.pq.length;i++){const pal=R.pq[i],sl=S.rack[pal.p].slice(0,lim).indexOf(null);if(sl>=0){R.pq.splice(i,1);R.used[pal.spot]=false;const to=slotXY(pal.p,sl);R.put={pal,slot:sl,fx:pal.x,fy:pal.y,tx:to.x,ty:to.y,t0:t,d:CFG.recv==='xdock'?1.5:2.5};break}else if(S.t-(pal.full||-99)>45){pal.full=S.t;log((CFG.recv==='xdock'?'Flow lane':'Rack row')+' for '+PARTS[pal.p].n.toLowerCase()+' is full. Pallets wait in staging.','warn')}}}
for(const pal of R.iq.concat(R.pq,R.insp?[R.insp.pal]:[])){pal.x=SPOTS[pal.spot].x;pal.y=SPOTS[pal.spot].y}
for(let p=0;p<3;p++)for(let i=0;i<8;i++){const pal=S.rack[p][i];if(pal&&t-pal.born>SHELF){S.m.exp+=pal.qty;S.rack[p][i]=null;sfx('expire');log('A pallet of '+PARTS[p].n.toLowerCase()+' expired in the rack. '+pal.qty+' units scrapped.','bad')}}
}
const defP=()=>S.qs&&S.t<S.qs.until?0.3:0.02*CFG.rate**1.5;
const absMult=()=>!S.abs?1:(S.t<S.abs.t0+30?1.8:1.2);
function breakSt(i){const s=S.st[i];if(s.down)return;s.down=true;s.repair=false;S.tq.push(i);S.m.repairs++;sfx('andon');log(STN[i].n+' broke down. Andon on, maintenance called.','bad')}
function addFG(m){if(m==='B')S.fgB++;else S.fgA++;S.m.made.push(S.t)}
function outSt(i){const s=S.st[i];if(i<3){if(S.buf[i].length<3){S.buf[i].push(s.model);return true}return false}
if(Math.random()<defP()){S.rw.push({t:S.t+20,m:s.model});S.m.def++;sfx('reject')}else{addFG(s.model);sfx('cycle')}return true}
function stations(dt){
const kit=CFG.deliv==='kit';
for(let i=3;i>=0;i--){const s=S.st[i];
if(s.down){s.state='down';continue}
if(s.busy){s.prog+=dt;if(s.prog>=s.ct){s.busy=false;s.hold=true}else{s.state=s.prog<s.co?'change':'work';if(Math.random()<dt*CFG.rate**2/1500)breakSt(i);continue}}
if(s.hold){if(outSt(i))s.hold=false;else{s.state='blocked';s.why='Blocked: buffer full';continue}}
const up=i===0||S.buf[i-1].length>0,pt=kit?(i===0?0:-1):STN[i].p,has=pt<0||S.bins[pt].q>=1;
if(up&&has){s.model=i===0?nextModel():S.buf[i-1].shift();if(pt>=0)S.bins[pt].q--;
let co=0;if(i===2&&CFG.mix!=='single'&&s.last&&s.last!==s.model){co=CFG.mix==='batch'?15:0.5;if(co>1)log('S3 changeover to model '+s.model+': 15 minutes of tooling change.','info')}if(i===2)s.last=s.model;
s.co=co;s.busy=true;s.prog=0;s.ct=co+BASE/CFG.rate*(0.85+Math.random()*0.3)*(i===1?absMult():1)*(i===2&&s.model==='B'?1.125:1);s.state=co?'change':'work';s.forParts=false}
else{s.state='starved';s.forParts=up&&!has;s.why=!up?'Starved: no upstream':'Starved: no '+(kit?'kits':PARTS[pt].n.toLowerCase())}}
while(S.rw.length&&S.rw[0].t<=S.t)addFG(S.rw.shift().m);
}
function techs(dt){const T=S.tech;
if(!T.jobs.length&&S.tq.length){const i=S.tq.shift(),x=STN[i].x,nm=STN[i].n.split(' ')[0];
T.jobs.push({go:1,x:T.x,y:676},{go:1,x:x+46,y:676},{go:1,x:x+46,y:LY-34},{d:20+Math.random()*15,start:()=>{S.st[i].repair=true;log('Tech arrives at '+nm+' and starts the repair.','info')},done:()=>{S.st[i].down=false;S.st[i].repair=false;log(nm+' repaired and running.','good');sfx('fix');if(S.tq.length)T.jobs.length=0}},{go:1,x:x+46,y:676},{go:1,x:170,y:676},{go:1,x:170,y:660})}
runV(T,dt)}
function outbound(dt){
if(S.t>=S.nextOut){const door=[0,1].find(d=>!S.out.some(k=>k.door===d));if(door!=null){const f=S.rush?1.6:1,mix=CFG.mix!=='single';const dA=Math.round((mix?9:13)*f),dB=mix?Math.round(4*f):0;S.out.push({door,y:DOUT[door],x:1240,st:'in',dA,dB,lA:0,lB:0,acc:0,rush:S.rush});S.rush=false;S.nextOut=S.t+60}else S.nextOut=S.t+2}
for(const k of S.out){if(k.st==='in'){k.x=Math.max(1113,k.x-70*dt);if(k.x<=1113){k.st='dock';k.t0=S.t}}
else if(k.st==='dock'){k.acc=Math.min(0.5,k.acc+dt);while(k.acc>=0.25){let ok=false;if(k.lA<k.dA&&S.fgA>0){S.fgA--;k.lA++;ok=true}else if(k.lB<k.dB&&S.fgB>0){S.fgB--;k.lB++;ok=true}if(!ok)break;k.acc-=0.25}
const dem=k.dA+k.dB,ld=k.lA+k.lB;
if(ld>=dem||S.t-k.t0>=6){k.st='out';S.m.dem+=dem;S.m.ship+=ld;S.m.shipA+=k.lA;S.m.shipB+=k.lB;S.m.shortU+=dem-ld;
sfx(ld<dem?'short':'ship');if(ld<dem)log('Customer truck left short: '+ld+' of '+dem+' units'+(k.dB?' ('+k.lA+'/'+k.dA+' A, '+k.lB+'/'+k.dB+' B)':'')+'.','bad');else log('Customer truck shipped full: '+dem+' units.','good')}}
else k.x+=70*dt}
S.out=S.out.filter(k=>k.x<1280)}
function upkeep(dt){
if(S.abs){if(!S.abs.fl&&S.t>=S.abs.t0+30){S.abs.fl=true;log('A cross-trained floater steps in at S2. Still about 20% slow.','good')}if(S.t>=S.abs.until){S.abs=null;log('The regular S2 operator is back. Full speed.','good')}}
if(S.qs){if(!S.qs.c&&S.t>=S.qs.t0+20){S.qs.c=true;log('Root cause found: a torque tool out of calibration.','warn')}if(S.t>=S.qs.until){S.qs=null;log('Tool recalibrated. Test results back to normal.','good')}}
for(const v of S.v)if(v.dl&&S.t>=v.down){v.dl=false;log(VNAME[v.k]+' is back in service.','good')}
let c=0;for(let i=0;i<3;i++)if(S.st[i].state==='starved'&&S.st[i].forParts)c++;
const a=1-Math.exp(-dt/60),m=S.m;m.sv+=a*(c/3-m.sv);m.stCum+=c/3*dt;
for(let i=0;i<4;i++)S.util[i]+=a*((S.st[i].state==='work'?1:0)-S.util[i]);
const raw=rawUnits();m.rawCum+=raw*dt;
m.cLab+=C.labor*Math.max(0.75,CFG.rate)*dt/60;m.cHand+=HAND[CFG.deliv]*dt/60;if(CFG.recv==='inspect')m.cInsp+=C.insp*dt/60;
m.cCarry+=(raw+binN()+wipN()+fgT())*C.carry*dt/60;
while(m.made.length&&m.made[0]<S.t-60)m.made.shift();
if(S.t>=S.nextH){S.hist.push({t:S.t,thr:S.t<10?0:Math.round(m.made.length/Math.min(60,S.t)*60),raw,fg:fgT()});S.nextH+=5;const lim=S.t-SHIFT-10;while(S.hist.length&&S.hist[0].t<lim)S.hist.shift()}
}
function mission(){const M=S.mis;if(!M||M.done)return;
for(const e of M.def.ev)if(!e.f&&S.t>=e.t){e.f=true;fire(e.a,true)}
if(S.t>=SHIFT){M.done=true;running=false;M.res=M.def.goals.map(g=>({g,v:GM[g.k](),ok:pass(g)}));const n=M.res.filter(r=>r.ok).length,all=n===M.res.length;
sfx(all?'pass':'fail');humLevel();log('Shift over. Mission '+(all?'passed':'failed')+': '+n+' of '+M.res.length+' goals.',all?'good':'bad');
$('lt').textContent=(all?'Mission passed: ':'Mission failed: ')+M.def.n;
$('lb').innerHTML='<ul>'+M.res.map(r=>'<li><span class="'+(r.ok?'pass':'fail')+'">'+(r.ok?'Pass':'Fail')+'</span> '+r.g.l+' <span class="v"></span></li>').join('')+'</ul>'+M.def.lesson+'<p>Shift profit: <b class="pf"></b></p>';
$('lb').querySelectorAll('.v').forEach((el,i)=>{el.textContent='(you: '+GFMT[M.res[i].g.k](M.res[i].v)+')'});$('lb').querySelector('.pf').textContent=money(pnl().profit)}}
function step(dt){S.t+=dt;receiving(dt);kitting(dt);requests();for(const v of S.v)runV(v,dt);stations(dt);techs(dt);outbound(dt);upkeep(dt);mission()}

function pnl(){const m=S.m,rows=[['Revenue',m.shipA*C.revA+m.shipB*C.revB],['Line labor',-m.cLab],['Material handling',-m.cHand],['Receiving inspection',-m.cInsp],['Inbound freight',-m.trucks*C.truck],['Premium freight',-m.prem],['Inventory carrying',-m.cCarry],['Scrap and rework',-(m.exp*C.scrap+m.def*C.rework)],['Repairs',-m.repairs*C.repair],['Short-shipment penalties',-m.shortU*C.short]];return{rows,profit:rows.reduce((a,r)=>a+r[1],0)}}
const GM={fill:()=>S.m.dem?S.m.ship/S.m.dem:1,exp:()=>S.m.exp,pnl:()=>pnl().profit,fg:()=>fgT(),starve:()=>S.t?S.m.stCum/S.t:0,raw:()=>S.t?S.m.rawCum/S.t:rawUnits()};
const GFMT={fill:v=>Math.round(v*1000)/10+'%',exp:v=>v+' units',pnl:money,fg:v=>v+' units',starve:v=>Math.round(v*1000)/10+'%',raw:v=>Math.round(v)+' units'};
const pass=g=>{const v=GM[g.k]();return g.op==='>='?v>=g.v:v<=g.v};

const ACT={
break(){let i=selZone&&/^s[0-3]$/.test(selZone)?+selZone[1]:-1;if(i<0||S.st[i].down){const c=[0,1,2,3].filter(k=>!S.st[k].down);if(!c.length)return;i=c[Math.floor(Math.random()*c.length)]}breakSt(i)},
late(){if(S.late||S.vmiLate){log('A supplier truck is already running late.','info');return false}
if(CFG.inbound==='vmi'){if(S.vmiDue!=null){S.vmiDue+=150;S.late=true}else S.vmiLate=true}else{S.nextIn=Math.max(S.nextIn,S.t)+150;S.late=true}S.hot=null;log('Supplier calls: the next inbound truck is 2.5 hours late.','bad')},
vdown(){const c=S.v.filter(v=>v.down<=S.t);if(!c.length)return false;const v=c[Math.floor(Math.random()*c.length)];v.down=S.t+40;v.dl=true;
log(v.route?VNAME[v.k]+' has a flat. Line-side deliveries stop for 40 minutes.':v.k==='fork'?'A forklift is down for 40 minutes. The other one has to cover.':'One robot faulted and is out for 40 minutes. Three are still running.','bad')},
quality(){S.qs={t0:S.t,until:S.t+45,c:false};log('Test failures spike: 30% of units are failing at S4.','bad')},
absent(){S.abs={t0:S.t,until:S.t+120,fl:false};log('The S2 operator called in sick. Engine install is running 80% slower.','bad')},
rush(){S.rush=true;log('Customer adds a rush order: the next truck wants 60% more.','warn')}
};
const ACTIVE={break:()=>S.st.some(s=>s.down),late:()=>S.late||S.vmiLate,vdown:()=>S.v.some(v=>v.down>S.t),quality:()=>!!S.qs,absent:()=>!!S.abs,rush:()=>S.rush};
const selUp=()=>selZone&&/^s[0-3]$/.test(selZone)&&!S.st[+selZone[1]].down;
function disInfo(a){switch(a){
case 'break':return S.st.map((s,i)=>s.down?'S'+(i+1):null).filter(Boolean).join(', ')+' down. Tap to fix now.';
case 'late':return (CFG.inbound==='vmi'?(S.vmiDue!=null?'Truck due '+hm(S.vmiDue):'Next VMI truck will be late'):'Truck due '+hm(S.nextIn))+'. Tap to clear.';
case 'vdown':return 'Back at '+hm(Math.max(...S.v.map(v=>v.down)))+'. Tap to clear.';
case 'quality':return 'Until '+hm(S.qs.until)+'. Tap to clear.';
case 'absent':return (S.abs.fl?'Floater covering':'S2 running slow')+' until '+hm(S.abs.until)+'. Tap to clear.';
case 'rush':return 'Next customer truck +60%. Tap to cancel.'}}
const CLR={
break(){S.st.forEach(s=>{if(s.down){s.down=false;s.repair=false}});S.tq=[];S.tech.jobs=[{go:1,x:S.tech.x,y:676},{go:1,x:170,y:676},{go:1,x:170,y:660}];log('Cleared: every machine is repaired and running.','good')},
late(){if(CFG.inbound==='vmi'){if(S.vmiDue!=null)S.vmiDue=Math.max(S.t+1,S.vmiDue-150)}else S.nextIn=Math.min(S.nextIn,S.t+1);S.vmiLate=false;S.late=false;log('Cleared: the late truck is on its way now.','good')},
vdown(){S.v.forEach(v=>{v.down=0})},
quality(){S.qs=null;log('Cleared: test results back to normal.','good')},
absent(){S.abs=null;log('Cleared: the regular S2 operator is back.','good')},
rush(){S.rush=false;log('Rush order cancelled.','info')}};
function toggleDis(a){if(ACTIVE[a]()&&!(a==='break'&&selUp())){if(S.mis&&!S.mis.done){log('Disruptions cannot be cleared during a mission. Exit the mission to clear them.','info');return}CLR[a]();sfx('fix')}else fire(a)}
function fire(a,quiet){if(ACT[a]()===false)return;if(a!=='break')sfx(a==='vdown'?'vdown':'alert');S.ev.push({t:S.t,l:DLAB[a]});if(!quiet)show(a)}
