// Mouse and touch input, charts, panels, buttons, and the main loop.
/* ---------- layout ---------- */
// Desktop shows two columns. Phone and tablet show one, with the mission card and Systems right under the plant.
const wide=matchMedia('(min-width:980px)');
const placeControls=()=>{if(wide.matches)$('side').prepend($('controls'));else $('deck').append($('controls'))};
placeControls();wide.addEventListener('change',placeControls);
function scrollToPanel(id){const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;$(id).scrollIntoView({behavior:calm?'auto':'smooth',block:'start'})}
const onScreen=(el,top=0)=>{const r=el.getBoundingClientRect();return r.top>=top&&r.bottom<=innerHeight};
function showPlant(){if(!onScreen(cv)||!onScreen($('sys')))scrollToPanel('deck')}
// True while a finger or a mouse button is down, so the page never moves under it.
// Touch events, not pointer events: the browser sends pointercancel when a finger starts to scroll.
let fingerDown=false,mouseDown=false;
// ui() can replace the touched row mid-swipe. A removed row still hears its own touchend, but the document doesn't,
// so listen on the row too. Adding the same function twice to one element has no effect, so listeners don't pile up.
function trackFingers(e){fingerDown=e.touches.length>0;
if(e.targetTouches.length)for(const type of ['touchend','touchcancel'])e.target.addEventListener(type,trackFingers,{passive:true,once:true})}
for(const type of ['touchstart','touchend','touchcancel'])document.addEventListener(type,trackFingers,{passive:true});
for(const type of ['mousedown','mousemove','mouseup'])document.addEventListener(type,e=>{mouseDown=e.buttons>0});
// When a mission ends, bring the result into view, but only for a player who is watching the plant and can't see a result yet.
function showResult(){if(fingerDown||mouseDown)return;
const view=cv.getBoundingClientRect(),middle=(view.top+view.bottom)/2;if(middle<0||middle>innerHeight)return;
const stage=document.querySelector('.stage'),sticky=getComputedStyle(stage).position==='sticky',covered=sticky?Math.max(0,stage.getBoundingClientRect().bottom):0;
if(!onScreen($('mtime'),covered)&&!onScreen($('lt'),covered))scrollToPanel(sticky?'deck':'mcard')}

/* ---------- input ---------- */
const ptrs=new Map();let down0=null,moved=false,pinch=null;
const rel=(e,el)=>{const r=(el||cv).getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top}};
const pinfo=()=>{const a=[...ptrs.values()];return{d:Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y)||1,x:(a[0].x+a[1].x)/2,y:(a[0].y+a[1].y)/2}};
cv.addEventListener('pointerdown',e=>{try{cv.setPointerCapture(e.pointerId)}catch(_){}const p=rel(e);ptrs.set(e.pointerId,p);if(ptrs.size===1){down0=p;moved=false}else if(ptrs.size===2){pinch=pinfo();moved=true}});
cv.addEventListener('pointermove',e=>{if(!ptrs.has(e.pointerId))return;const p=rel(e),q=ptrs.get(e.pointerId);ptrs.set(e.pointerId,p);
if(ptrs.size===1){if(!moved&&Math.hypot(p.x-down0.x,p.y-down0.y)>6)moved=true;if(moved){V.ox+=p.x-q.x;V.oy+=p.y-q.y;fitted=false}}
else if(ptrs.size===2&&pinch){const n=pinfo();zoomAt(n.x,n.y,n.d/pinch.d);V.ox+=n.x-pinch.x;V.oy+=n.y-pinch.y;pinch=n}});
const up=e=>{if(!ptrs.has(e.pointerId))return;const p=rel(e);const single=ptrs.size===1;ptrs.delete(e.pointerId);if(ptrs.size<2)pinch=null;if(single&&!moved&&e.type==='pointerup'){tap(p.x,p.y);if(!wide.matches)scrollToPanel('learn')}};
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
cv.addEventListener('wheel',e=>{e.preventDefault();const p=rel(e);zoomAt(p.x,p.y,Math.exp(-e.deltaY*0.0015))},{passive:false});
function tap(sx,sy){const wx=(sx-V.ox)/V.s,wy=(sy-V.oy)/V.s;
const v=S.v.find(v=>Math.hypot(v.x-wx,v.y-wy)<26);if(v){selZone=null;show(CFG.deliv);ui();return}
if(Math.hypot(S.tech.x-wx,S.tech.y-wy)<22){selZone='maint';show('maint');ui();return}
const z=ZONES.find(q=>(!q.kit||CFG.deliv==='kit')&&wx>=q.x&&wx<=q.x+q.w&&wy>=q.y&&wy<=q.y+q.h);if(z){selZone=z.k;show(z.k==='insp'&&CFG.recv==='xdock'?'xdock':z.k)}else{selZone=null;show('intro')}ui()}
$('zin').onclick=()=>zoomAt(cw/2,ch/2,1.35);$('zout').onclick=()=>zoomAt(cw/2,ch/2,1/1.35);$('zfit').onclick=fit;

/* ---------- charts ---------- */
const CH=[['c1','thr','Units per hour',v=>String(v)],['c2','raw','Raw stock',v=>v+' units'],['c3','fg','Finished goods waiting',v=>v+' units']];
function drawChart(id,key,title,fmt){const svg=$(id),w=svg.clientWidth;if(!w)return;const h=96,L=4,Rp=4,top=26,bot=16;const D=S.hist;const t1=Math.max(SHIFT,S.t),t0=t1-SHIFT;
const xs=t=>L+(t-t0)/(t1-t0)*(w-L-Rp);const mx=Math.max(1,...D.map(d=>d[key]))*1.15;const ys=v=>top+(1-v/mx)*(h-top-bot);
let o='<line x1="'+L+'" x2="'+(w-Rp)+'" y1="'+ys(0)+'" y2="'+ys(0)+'" stroke="currentColor" stroke-opacity=".25"/>';
o+='<line x1="'+L+'" x2="'+(w-Rp)+'" y1="'+ys(mx/1.15)+'" y2="'+ys(mx/1.15)+'" stroke="currentColor" stroke-opacity=".08"/>';
for(const e of S.ev)if(e.t>=t0){const x=xs(e.t);o+='<line x1="'+x+'" x2="'+x+'" y1="'+(top-4)+'" y2="'+ys(0)+'" stroke="currentColor" stroke-opacity=".45" stroke-dasharray="3 3"/>'}
if(D.length>1)o+='<path d="'+D.map((d,i)=>(i?'L':'M')+xs(d.t).toFixed(1)+' '+ys(d[key]).toFixed(1)).join('')+'" fill="none" stroke="var(--line)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>';
let lab=D.length?fmt(D[D.length-1][key]):'-',sub='now';
if(HOVT!=null&&D.length){let bi=0;for(let i=1;i<D.length;i++)if(Math.abs(D[i].t-HOVT)<Math.abs(D[bi].t-HOVT))bi=i;const d=D[bi],x=xs(d.t);o+='<line x1="'+x+'" x2="'+x+'" y1="'+(top-4)+'" y2="'+ys(0)+'" stroke="currentColor" stroke-opacity=".6"/><circle cx="'+x+'" cy="'+ys(d[key])+'" r="4" fill="var(--line)" stroke="var(--pan)" stroke-width="2"/>';lab=fmt(d[key]);sub=hm(d.t);
const ne=S.ev.find(e=>Math.abs(e.t-d.t)<=5);if(ne)sub+=', '+ne.l.toLowerCase()}
o+='<text class="ct" x="'+L+'" y="14"></text><text class="cv" x="'+(w-Rp)+'" y="15" text-anchor="end"></text>';
o+='<text x="'+L+'" y="'+(h-2)+'">'+hm(t0)+'</text><text x="'+(w-Rp)+'" y="'+(h-2)+'" text-anchor="end">'+hm(t1)+'</text>';
svg.setAttribute('viewBox','0 0 '+w+' '+h);svg.style.color='var(--mut)';svg.innerHTML=o;svg.querySelector('.ct').textContent=title;svg.querySelector('.cv').textContent=lab+'  '+sub}
function charts(){for(const c of CH)drawChart(...c)}
for(const c of CH){const svg=$(c[0]);const mv=e=>{const p=rel(e,svg),w=svg.clientWidth;const t1=Math.max(SHIFT,S.t);HOVT=t1-SHIFT+Math.max(0,Math.min(1,(p.x-4)/(w-8)))*SHIFT;charts()};svg.addEventListener('pointermove',mv);svg.addEventListener('pointerdown',mv);svg.addEventListener('pointerleave',()=>{HOVT=null;charts()})}
const chObs=new ResizeObserver(()=>charts());chObs.observe($('c1'));
function chartTable(){const D=S.hist.filter((d,i)=>i%6===0||i===S.hist.length-1).slice(-17);$('ctab').innerHTML='<tr><th>Time</th><th>Units/hr</th><th>Raw stock</th><th>Finished goods</th></tr>'+D.map(d=>'<tr><td>'+hm(d.t)+'</td><td>'+d.thr+'</td><td>'+d.raw+'</td><td>'+d.fg+'</td></tr>').join('')}

/* ---------- panels ---------- */
function show(k){const L=LEARN[k]||LEARN.intro;$('lt').textContent=L.t;$('lb').innerHTML=L.b}
$('designs').innerHTML=DESIGNS.map(d=>'<button data-d="'+d.id+'" aria-pressed="false"><b>'+d.n+'</b><span>'+d.d+'</span></button>').join('');
$('missions').innerHTML=MISSIONS.map(m=>'<button data-m="'+m.id+'" aria-pressed="false"><b>'+m.n+'</b><span>'+m.d+'</span></button>').join('');
$('dis').innerHTML=DIS.map(d=>'<button data-a="'+d[0]+'"><b'+(d[0]==='break'?' id="brk"':'')+'>'+d[1]+'</b><span>'+d[2]+'</span></button>').join('');
$('sys').innerHTML=SYS.map(g=>'<div class="sg"><span>'+g.l+'</span><div class="seg" data-k="'+g.k+'">'+g.o.map(o=>'<button data-v="'+o[0]+'" aria-pressed="false">'+o[1]+'</button>').join('')+'</div></div>').join('');
$('spd').innerHTML=[1,2,4,8].map(n=>'<button data-sp="'+n+'" aria-pressed="false" aria-label="Sim speed '+n+'x">'+n+'x</button>').join(' ');
const MT=[['thr','Units per hour'],['fill','Orders filled'],['starve','Line starved for parts'],['wip','Units on the line'],['raw','Raw stock'],['fg','Finished goods waiting'],['d2s','Dock to stock'],['exp','Expired stock, units'],['def','Failed test'],['prem','Premium freight']];
$('board').innerHTML=MT.map(m=>'<div id="m_'+m[0]+'"><b>-</b><span>'+m[1]+'</span></div>').join('');
const tab=d=>{$('tabD').setAttribute('aria-selected',String(d));$('tabM').setAttribute('aria-selected',String(!d));$('designs').hidden=!d;$('missions').hidden=d};
$('tabD').onclick=()=>tab(true);$('tabM').onclick=()=>tab(false);
function applyDesign(id){const d=DESIGNS.find(x=>x.id===id);Object.assign(CFG,d.c);init();selZone=null;setTimeout(humLevel,0)}
function startMission(id){const M=MISSIONS.find(m=>m.id===id);applyDesign(M.design);M.ev.forEach(e=>{e.f=false});S.mis={def:M,done:false};running=true;$('lt').textContent='Mission: '+M.n;$('lb').innerHTML=M.brief+'<p class="w">Goals by 14:00</p><ul>'+M.goals.map(g=>'<li>'+g.l+'</li>').join('')+'</ul><p>Use the Systems panel to change how the plant runs. Speed up the clock if you like.</p>';ui()}
$('designs').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;applyDesign(b.dataset.d);running=true;show('d_'+b.dataset.d);ui();if(!wide.matches)showPlant()});
$('missions').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;startMission(b.dataset.m);showPlant()});
$('mretry').onclick=()=>{if(S.mis){startMission(S.mis.def.id);showPlant()}};
$('mexit').onclick=()=>{if(S.mis){S.mis=null;running=true;show('intro');ui()}};
$('dis').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;toggleDis(b.dataset.a);ui()});
$('sys').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const k=b.parentNode.dataset.k,raw=b.dataset.v,v=(k==='rate'||(k==='inbound'&&raw!=='vmi'))?+raw:raw;if(CFG[k]===v)return;
const old=CFG[k];CFG[k]=v;
if(k==='deliv'){const kitBefore=old==='kit',kitNow=v==='kit';for(const veh of S.v)for(let p=0;p<3;p++)S.bins[p].q+=veh.cargo[p];
if(kitNow&&!kitBefore){const n=Math.min(S.bins[0].q,S.bins[1].q,S.bins[2].q);S.bins.forEach((b,p)=>{b.q=p===0?n:0})}else if(kitBefore&&!kitNow){const n=S.bins[0].q+S.kits;S.kits=0;S.bins.forEach(b=>{b.q=Math.min(CAP,n)})}
S.bins.forEach(b=>{b.pend=0});S.rq=[0,0,0];S.queue=[];mkV();log('Line delivery switched to '+b.textContent.toLowerCase()+'.','info')}
else if(k==='repl'){S.rq=[0,0,0];S.queue=[];S.nextPush=S.t;log('Replenishment switched to '+b.textContent.toLowerCase()+'.','info')}
else if(k==='inbound'){if(v==='vmi'){S.vmiDue=null}else{if(old==='vmi'){S.nextIn=S.vmiDue!=null?Math.min(S.vmiDue,S.t+v):S.t+5;S.vmiDue=null}else if(!S.late)S.nextIn=Math.min(S.nextIn,S.t+v)}log('Inbound switched to '+b.textContent.toLowerCase()+'.','info')}
else log(SYS.find(g=>g.k===k).l+' set to '+b.textContent+'.','info');
show(k==='rate'?'rate':k==='inbound'?(v==='vmi'?'vmi':'inbound'):v);ui()});
$('spd').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;CFG.speed=+b.dataset.sp;ui()});
$('play').onclick=()=>{running=!running;humLevel();ui()};
let unlockEl=null;
function silentWav(){const sr=8000,n=sr/2,b=new ArrayBuffer(44+n*2),v=new DataView(b);const w=(o,s)=>{for(let i=0;i<s.length;i++)v.setUint8(o+i,s.charCodeAt(i))};w(0,'RIFF');v.setUint32(4,36+n*2,true);w(8,'WAVE');w(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,sr,true);v.setUint32(28,sr*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);w(36,'data');v.setUint32(40,n*2,true);return URL.createObjectURL(new Blob([b],{type:'audio/wav'}))}
function unlockAudio(){try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch(_){}
try{if(!unlockEl){unlockEl=new Audio(silentWav());unlockEl.loop=true;unlockEl.setAttribute('playsinline','')}const pr=unlockEl.play();if(pr&&pr.catch)pr.catch(()=>{})}catch(_){}
try{const b=AC.createBuffer(1,1,22050),s=AC.createBufferSource();s.buffer=b;s.connect(AC.destination);s.start(0)}catch(_){}}
function setSound(on){soundOn=on&&audioInit();if(soundOn){unlockAudio();const go=()=>{humLevel();sfx('on')};if(AC.state!=='running')AC.resume().then(go).catch(go);else go()}else if(unlockEl){try{unlockEl.pause()}catch(_){}}humLevel();$('snd').textContent=soundOn?'Sound on':'Sound off';$('snd').setAttribute('aria-pressed',String(soundOn));try{localStorage.setItem('dts-sound',soundOn?'1':'0')}catch(_){}}
$('snd').onclick=()=>setSound(!soundOn);
let wantSound=false;try{wantSound=localStorage.getItem('dts-sound')==='1'}catch(_){}
if(wantSound){$('snd').textContent='Sound on (tap)';document.addEventListener('pointerdown',function first(e){document.removeEventListener('pointerdown',first,true);if(e.target.id!=='snd')setSound(true)},true)}
document.addEventListener('click',e=>{if(e.target.closest('#dis button,#designs button,#missions button,.seg button,#spd button'))sfx('click')});
$('reset').onclick=()=>{if(S.mis&&!S.mis.done)startMission(S.mis.def.id);else{init();running=true;ui()}};

function ui(){
humLevel();
$('clk').textContent=fmtT(S.t);$('play').textContent=running?'Pause':'Play';$('play').setAttribute('aria-pressed',String(!running));
document.querySelectorAll('#spd button').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.sp===CFG.speed)));
document.querySelectorAll('.seg').forEach(g=>{const k=g.dataset.k;g.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(String(CFG[k])===b.dataset.v)))});
document.querySelectorAll('#designs button').forEach(b=>{const d=DESIGNS.find(x=>x.id===b.dataset.d);b.setAttribute('aria-pressed',String(Object.keys(d.c).every(k=>CFG[k]===d.c[k])))});
document.querySelectorAll('#missions button').forEach(b=>b.setAttribute('aria-pressed',String(!!S.mis&&S.mis.def.id===b.dataset.m)));
$('brk').textContent=selUp()?'Break S'+(+selZone[1]+1):ACTIVE.break()?'Fix broken machines':'Break a machine';
document.querySelectorAll('#dis button').forEach((b,i)=>{const a=b.dataset.a,on=ACTIVE[a]()&&!(a==='break'&&selUp());b.setAttribute('aria-pressed',String(on));b.querySelector('span').textContent=on?(S.mis&&!S.mis.done?'Active. Clearing is off during missions.':disInfo(a)):DIS[i][2]});
const m=S.m,fill=m.dem?m.ship/m.dem:1,d2s=m.d2s.length?Math.round(m.d2s.reduce((a,b)=>a+b,0)/m.d2s.length):null;
const vals={thr:[S.t<10?'-':Math.round(m.made.length/Math.min(60,S.t)*60),false],fill:[m.dem?Math.round(fill*100)+'%':'-',fill<0.95],starve:[Math.round(m.sv*100)+'%',m.sv>0.15],wip:[wipN(),false],raw:[rawUnits(),false],fg:[CFG.mix==='single'?fgT():S.fgA+' A, '+S.fgB+' B',fgT()>40],d2s:[d2s==null?'-':d2s+' min',d2s>20],exp:[m.exp,m.exp>0],def:[m.def,false],prem:[money(m.prem),m.prem>0]};
for(const k in vals){const el=$('m_'+k);el.firstChild.textContent=vals[k][0];el.classList.toggle('bad',!!vals[k][1])}
const P=pnl(),hrs=S.t/60;$('pl').innerHTML=P.rows.map(r=>'<tr><td>'+r[0]+'</td><td class="'+(r[1]<0?'neg':'')+'">'+money(r[1])+'</td></tr>').join('')+'<tr class="tot'+(P.profit<0?' bad':'')+'"><td>Shift profit</td><td>'+money(P.profit)+'</td></tr><tr><td>Per hour</td><td>'+(hrs>0.2?money(P.profit/hrs):'-')+'</td></tr>';
let ki=0;for(let i=1;i<4;i++)if(S.util[i]>S.util[ki])ki=i;
$('bal').innerHTML=S.st.map((st,i)=>'<div class="'+(i===ki?'k':'')+'"><b>S'+(i+1)+'</b><span><i style="width:'+Math.max(2,Math.round(S.util[i]*100))+'%"></i></span><em>'+Math.round(S.util[i]*100)+'%</em></div>').join('')+'<p>Bars show the share of the last hour each station spent working. '+(S.t>20?'The busiest station, S'+(ki+1)+', is most likely the constraint right now: a minute lost there is a minute lost for the whole line.':'Give it a few minutes to settle.')+'</p>';
const M=S.mis;$('mcard').hidden=!M;
if(M){const won=M.done?M.res.filter(r=>r.ok).length:0,allWon=M.done&&won===M.res.length,left=Math.max(0,SHIFT-S.t);
$('mname').textContent=M.def.n;
$('mtime').textContent=M.done?(allWon?'Mission passed':'Mission failed'):Math.floor(left/60)+'h '+String(Math.floor(left%60)).padStart(2,'0')+'m left';
$('mtime').className='mt'+(M.done?(allWon?' pass':' fail'):'');
$('msub').textContent=M.done?won+' of '+M.res.length+' goals met. Results under '+(wide.matches?'the plant':'Systems')+'.':'Goals by 14:00';
$('mbrief').textContent=M.def.brief.replace(/<[^>]*>/g,'');
$('mgoals').innerHTML=M.def.goals.map(()=>'<li><span></span><span class="st"></span><small></small></li>').join('');
$('mgoals').querySelectorAll('li').forEach((li,i)=>{const g=M.def.goals[i],ok=M.done?M.res[i].ok:pass(g);li.children[0].textContent=g.l;const st=li.children[1];st.textContent=M.done?(ok?'Pass':'Fail'):(ok?'On track':'Off track');st.className='st '+(ok?'on':'off');li.children[2].textContent='Now: '+GFMT[g.k](M.done?M.res[i].v:GM[g.k]())});
if(M.done&&!M.shown){M.shown=true;showResult()}}
$('log').innerHTML=S.log.slice(0,14).map(l=>'<li class="'+l.k+'"><time>'+hm(l.t)+'</time><span></span></li>').join('');
$('log').querySelectorAll('li span').forEach((sp,i)=>{sp.textContent=S.log[i].msg});
charts();chartTable();
}

init();show('intro');ui();
let last=performance.now(),lastUI=0;
function frame(now){const dtr=Math.min(0.1,(now-last)/1000);last=now;
if(running){let dt=dtr*CFG.speed;while(dt>1e-6&&running){const h=Math.min(dt,0.2);step(h);dt-=h}}
draw();if(now-lastUI>400){ui();lastUI=now}requestAnimationFrame(frame)}
requestAnimationFrame(frame);
