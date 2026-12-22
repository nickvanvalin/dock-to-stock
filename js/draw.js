// Draws the plant floor on the canvas.
/* ---------- view ---------- */
const cv=$('cv'),ctx=cv.getContext('2d');
let dpr=1,cw=0,ch=0,V={s:1,ox:0,oy:0},fitted=true;
const FB={x:-20,y:22,w:1250,h:690};
const fitS=()=>Math.min(cw/FB.w,ch/FB.h);
function fit(){const s=fitS();V={s,ox:(cw-FB.w*s)/2-FB.x*s,oy:(ch-FB.h*s)/2-FB.y*s};fitted=true}
function resize(){const r=cv.getBoundingClientRect();cw=r.width;ch=r.height;dpr=Math.min(2,window.devicePixelRatio||1);cv.width=Math.round(cw*dpr);cv.height=Math.round(ch*dpr);if(fitted)fit()}
const cvObs=new ResizeObserver(resize);cvObs.observe(cv);
function zoomAt(x,y,f){const ns=Math.max(fitS()*0.8,Math.min(4,V.s*f)),k=ns/V.s;V.ox=x-(x-V.ox)*k;V.oy=y-(y-V.oy)*k;V.s=ns;fitted=false}
const mq=matchMedia('(prefers-color-scheme: dark)');
const isDark=()=>{const t=document.documentElement.dataset.theme;return t?t==='dark':mq.matches};

/* ---------- art ---------- */
const BG={k:null,c:null},BGR={x:-160,y:-80,w:1520,h:880,s:2};
function noiseTile(a){const c=document.createElement('canvas');c.width=c.height=96;const g=c.getContext('2d'),id=g.createImageData(96,96);for(let i=0;i<id.data.length;i+=4){const v=Math.random()>0.5?255:0;id.data[i]=id.data[i+1]=id.data[i+2]=v;id.data[i+3]=Math.floor(Math.random()*a)}g.putImageData(id,0,0);return c}
function rrp(g,x,y,w,h,r){g.beginPath();if(g.roundRect)g.roundRect(x,y,w,h,r);else g.rect(x,y,w,h)}
function buildBG(dk){
const c=document.createElement('canvas');c.width=BGR.w*BGR.s;c.height=BGR.h*BGR.s;const g=c.getContext('2d');
g.setTransform(BGR.s,0,0,BGR.s,-BGR.x*BGR.s,-BGR.y*BGR.s);
const fl=dk?['#3b4046','#33373d']:['#d9dbd5','#cbcec7'],noise=g.createPattern(noiseTile(dk?10:16),'repeat');
/* yard, landscaping, truck courts */
g.fillStyle='#2a2d31';g.fillRect(BGR.x,BGR.y,BGR.w,BGR.h);g.fillStyle=noise;g.fillRect(BGR.x,BGR.y,BGR.w,BGR.h);
g.fillStyle=dk?'#22301f':'#3e5a37';g.fillRect(BGR.x,BGR.y,BGR.w,70);g.fillRect(BGR.x,712,BGR.w,90);g.fillStyle=noise;g.fillRect(BGR.x,BGR.y,BGR.w,70);g.fillRect(BGR.x,712,BGR.w,90);
g.fillStyle='#4a4e54';g.fillRect(BGR.x,-12,BGR.w,6);g.fillRect(BGR.x,708,BGR.w,6);
g.strokeStyle='rgba(242,194,0,.45)';g.lineWidth=2;g.beginPath();for(const y of DIN){g.moveTo(-160,y-26);g.lineTo(88,y-26);g.moveTo(-160,y+26);g.lineTo(88,y+26)}for(const y of DOUT){g.moveTo(1118,y-26);g.lineTo(1360,y-26);g.moveTo(1118,y+26);g.lineTo(1360,y+26)}g.stroke();
/* building */
g.fillStyle='rgba(0,0,0,.45)';g.fillRect(103,50,1015,650);
const fg=g.createLinearGradient(95,40,1110,690);fg.addColorStop(0,fl[0]);fg.addColorStop(1,fl[1]);g.fillStyle=fg;g.fillRect(95,40,1015,650);g.fillStyle=noise;g.fillRect(95,40,1015,650);
for(let y=140;y<=640;y+=250)for(let x=200;x<=1000;x+=200){const r=g.createRadialGradient(x,y,0,x,y,150);r.addColorStop(0,dk?'rgba(255,240,200,.06)':'rgba(255,255,255,.35)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(x-150,y-150,300,300)}
g.strokeStyle=dk?'rgba(0,0,0,.35)':'rgba(0,0,0,.09)';g.lineWidth=1;g.beginPath();for(let x=195;x<1110;x+=100){g.moveTo(x,40);g.lineTo(x,690)}for(let y=140;y<690;y+=100){g.moveTo(95,y);g.lineTo(1110,y)}g.stroke();
/* zone floor paint */
const tint=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(x,y,w,h)};
tint(100,46,230,334,dk?'rgba(90,140,220,.07)':'rgba(60,110,190,.07)');
tint(380,520,540,150,dk?'rgba(80,200,130,.05)':'rgba(40,140,80,.06)');
tint(958,428,134,172,dk?'rgba(255,255,255,.04)':'rgba(255,255,255,.35)');
/* delivery lane */
g.fillStyle=dk?'rgba(0,0,0,.22)':'rgba(40,44,50,.09)';g.fillRect(355,384,595,76);
g.strokeStyle='#f2c200';g.lineWidth=4;g.beginPath();g.moveTo(355,384);g.lineTo(950,384);g.moveTo(355,460);g.lineTo(950,460);g.stroke();
g.lineWidth=3;g.setLineDash([18,12]);g.beginPath();g.moveTo(360,422);g.lineTo(950,422);g.stroke();g.setLineDash([]);
g.fillStyle='rgba(255,255,255,.55)';for(const x of [520,820]){g.beginPath();g.moveTo(x,401);g.lineTo(x+14,407);g.lineTo(x,413);g.fill();g.beginPath();g.moveTo(x+14,431);g.lineTo(x,437);g.lineTo(x+14,443);g.fill()}
/* pedestrian walkway with crosswalk */
g.fillStyle=dk?'rgba(76,194,126,.22)':'rgba(46,158,91,.28)';g.fillRect(100,690-22,860,16);
g.fillStyle='rgba(255,255,255,.7)';for(let x=104;x<956;x+=40)g.fillRect(x,690-15,18,2);
g.fillStyle=dk?'rgba(255,255,255,.18)':'rgba(255,255,255,.75)';for(let y=388;y<458;y+=10)g.fillRect(338,y,14,5);
/* tape zones with corner marks */
const tape=(x,y,w,h)=>{g.strokeStyle='#f2c200';g.lineWidth=3;g.strokeRect(x,y,w,h);g.fillStyle='#17191c';for(const [cx,cy] of [[x,y],[x+w,y],[x,y+h],[x+w,y+h]])g.fillRect(cx-3,cy-3,6,6)};
tape(232,86,96,290);tape(102,600,130,84);tape(240,600,104,84);tape(958,428,134,172);tape(958,618,134,66);
/* inspection tables */
for(let r=0;r<5;r++)for(let k=0;k<2;k++){g.strokeStyle=dk?'rgba(255,255,255,.12)':'rgba(0,0,0,.12)';g.lineWidth=1;g.strokeRect(258+k*42-15,116+r*50-15,30,30)}
g.fillStyle=dk?'#4b5158':'#9aa1a8';rrp(g,286,336,30,12,3);g.fill();
/* racking */
for(let p=0;p<3;p++){const y=118+p*92;
g.fillStyle='rgba(0,0,0,.25)';g.fillRect(417,y-26,246,58);
g.fillStyle=dk?'#5b6168':'#b9bdc2';for(let i=0;i<8;i++){const x=419+i*30;for(let k=0;k<6;k++)g.fillRect(x+2,y-24+k*9,24,1.5)}
g.fillStyle='#e8742a';g.fillRect(414,y-29,247,5);g.fillRect(414,y+24,247,5);
g.fillStyle='#2a5db0';for(let i=0;i<=8;i++){g.fillRect(414+i*30,y-31,5,62)}
g.fillStyle='rgba(255,255,255,.25)';g.fillRect(414,y-29,247,1.5);g.fillRect(414,y+24,247,1.5)}
/* line-side flow racks */
for(let p=0;p<3;p++){const x=STN[p].x;g.fillStyle='rgba(0,0,0,.22)';g.fillRect(x-30,BY-17,64,40);g.fillStyle=dk?'#4b5158':'#8f969d';g.fillRect(x-32,BY-20,64,4);g.fillRect(x-32,BY+17,64,4);g.fillRect(x-32,BY-20,4,41);g.fillRect(x+28,BY-20,4,41);
g.strokeStyle=dk?'rgba(255,255,255,.08)':'rgba(0,0,0,.12)';g.lineWidth=1;g.beginPath();for(let k=0;k<7;k++){g.moveTo(x-28,BY-14+k*5);g.lineTo(x+28,BY-14+k*5)}g.stroke()}
/* conveyor frame */
g.fillStyle='rgba(0,0,0,.3)';g.fillRect(392,LY-10,528,28);
g.fillStyle=dk?'#5b6168':'#7b8188';g.fillRect(388,LY-14,528,5);g.fillRect(388,LY+9,528,5);
g.fillStyle=dk?'#3b4046':'#5b6168';for(let x=396;x<916;x+=60){g.fillRect(x,LY-17,6,3);g.fillRect(x,LY+14,6,3)}
/* station footprints */
for(const s of STN){g.fillStyle='rgba(242,194,0,.85)';for(let k=0;k<6;k++){g.fillRect(s.x-42+k*14,LY+32,8,3)}}
/* FG pallet positions */
g.strokeStyle='rgba(242,194,0,.55)';g.lineWidth=1.5;for(let r=0;r<3;r++)for(let k=0;k<3;k++){const x=980+k*42,y=452+r*42;g.strokeRect(x-19,y-19,38,38)}
/* rework bench, maintenance crib, chargers */
g.fillStyle=dk?'#4b5158':'#9aa1a8';rrp(g,966,646,118,30,4);g.fill();g.fillStyle='rgba(255,255,255,.12)';g.fillRect(966,646,118,4);
g.fillStyle='#b03a2e';rrp(g,110,626,26,40,3);g.fill();g.fillStyle='#8d2c22';for(let k=0;k<4;k++)g.fillRect(112,630+k*9,22,2);
g.fillStyle=dk?'#4b5158':'#9aa1a8';rrp(g,142,628,56,18,3);g.fill();g.fillStyle=dk?'#2b2f35':'#6b7279';g.fillRect(150,632,10,6);g.fillRect(166,633,18,4);
for(let i=0;i<4;i++){g.fillStyle=dk?'#2b2f35':'#7b8188';rrp(g,250+i*22,644,17,22,3);g.fill();g.fillStyle='rgba(76,194,126,.9)';g.fillRect(255+i*22,648,7,2)}
/* walls, pilasters, dock doors */
g.strokeStyle=dk?'#15171a':'#3d4248';g.lineWidth=10;g.strokeRect(95,40,1015,650);
g.fillStyle=dk?'#15171a':'#3d4248';for(let x=195;x<1110;x+=100){g.fillRect(x-4,35,8,12);g.fillRect(x-4,683,8,12)}for(let y=140;y<690;y+=100){if(!DIN.some(d=>Math.abs(d-y)<30))g.fillRect(90,y-4,12,8);if(!DOUT.some(d=>Math.abs(d-y)<30))g.fillRect(1103,y-4,12,8)}
const door=(x,y,dir)=>{g.fillStyle='#202327';g.fillRect(x-6,y-22,12,44);g.fillStyle=dk?'#5b6168':'#8f969d';g.fillRect(dir>0?x+5:x-25,y-18,20,36);g.strokeStyle='rgba(0,0,0,.3)';g.lineWidth=1;g.beginPath();for(let k=0;k<5;k++){const yy=y-14+k*7;g.moveTo(dir>0?x+7:x-23,yy);g.lineTo(dir>0?x+23:x-7,yy)}g.stroke();g.fillStyle='#111';g.fillRect(x-(dir>0?10:-4),y-25,6,6);g.fillRect(x-(dir>0?10:-4),y+19,6,6);g.fillStyle='#f2c200';g.fillRect(dir>0?x+5:x-25,y-20,20,2);g.fillRect(dir>0?x+5:x-25,y+18,20,2)};
for(const y of DIN)door(95,y,1);for(const y of DOUT)door(1110,y,-1);
BG.c=c;BG.k=dk;
}

function draw(){
if(!cw)return;
const dk=isDark(),s=V.s,now=performance.now(),blink=Math.floor(now/450)%2===0,kit=CFG.deliv==='kit',xd=CFG.recv==='xdock',mix=CFG.mix!=='single';
const TX=dk?'#ecebe5':'#1f2226',MU=dk?'#b5b9bf':'#4a4f56',HALO=dk?'rgba(30,33,37,.85)':'rgba(221,223,217,.9)';
if(BG.k!==dk)buildBG(dk);
ctx.setTransform(dpr,0,0,dpr,0,0);ctx.fillStyle='#2a2d31';ctx.fillRect(0,0,cw,ch);
ctx.setTransform(dpr*s,0,0,dpr*s,dpr*V.ox,dpr*V.oy);ctx.imageSmoothingEnabled=true;
ctx.drawImage(BG.c,BGR.x,BGR.y,BGR.w,BGR.h);
const font=(z,w,cond)=>{ctx.font=(w||600)+' '+z+'px '+(cond?'"Barlow Condensed",':'')+'Barlow,sans-serif'};
const T=(txt,x,y,sz,o={})=>{if(o.det&&sz*s<7)return;font(sz,o.w,o.cond);ctx.textAlign=o.a||'left';ctx.textBaseline='middle';if(o.halo!==false){ctx.lineJoin='round';ctx.lineWidth=3;ctx.strokeStyle=o.dark?'rgba(0,0,0,.6)':HALO;ctx.strokeText(txt,x,y)}ctx.fillStyle=o.c||TX;ctx.fillText(txt,x,y)};
const rr=(x,y,w,h,r)=>{rrp(ctx,x,y,w,h,r);ctx.fill()};
const PILL=(txt,x,y,sz,o={})=>{const z=Math.min(sz*1.5,Math.max(sz,12/s));font(z,700,1);const w=ctx.measureText(txt).width,pad=z*0.38;const lx=o.a==='right'?x-w:o.a==='center'?x-w/2:x;ctx.fillStyle=o.bg||'rgba(23,25,28,.84)';rr(lx-pad,y-z*0.66,w+pad*2,z*1.32,z*0.32);ctx.fillStyle=o.c||'#f5f4ee';ctx.textAlign='left';ctx.textBaseline='middle';ctx.fillText(txt,lx,y+z*0.03)};
const shadow=(x,y,w,h,r)=>{ctx.fillStyle='rgba(0,0,0,.24)';rr(x+3,y+4,w,h,r)};
const pallet=(p,x,y,sz,qty,age)=>{const h=sz/2;shadow(x-h-2,y-h-2,sz+4,sz+4,2);
ctx.fillStyle='#a8814f';ctx.fillRect(x-h-2,y-h-2,sz+4,sz+4);ctx.fillStyle='#8a6439';for(let k=0;k<3;k++)ctx.fillRect(x-h-2,y-h-2+k*(sz+1)/2,sz+4,2);
const f=qty==null?1:Math.max(0,Math.min(1,qty/14));
if(f>0){ctx.fillStyle=PARTS[p].c;rr(x-h,y+h-sz*f,sz,sz*f,2);ctx.fillStyle='rgba(255,255,255,.2)';ctx.fillRect(x-h,y+h-sz*f,sz,Math.min(sz*f,sz*0.3));
ctx.strokeStyle='rgba(0,0,0,.28)';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x,y+h-sz*f);ctx.lineTo(x,y+h);if(f>0.5){ctx.moveTo(x-h,y);ctx.lineTo(x+h,y)}ctx.stroke();ctx.fillStyle='rgba(255,255,255,.55)';ctx.fillRect(x-1,y+h-sz*f,2,sz*f)}
if(qty!=null&&sz*s>=12)T(String(qty),x+h-1,y-h+1,sz*0.42,{a:'center',c:'#fff',w:700,dark:1});
if(age!=null){const a=Math.min(1,Math.max(0,age/SHELF));ctx.fillStyle='rgba(0,0,0,.3)';rr(x-h,y+h+5,sz,4,2);ctx.fillStyle=a<.6?'#3fbf73':a<.85?'#f0a020':'#ff4b3e';rr(x-h,y+h+5,Math.max(2,sz*a),4,2)}};
const unit=(x,y,stage,m)=>{ctx.fillStyle='rgba(0,0,0,.28)';rr(x-5,y-4,12,12,2);ctx.fillStyle='#474c53';rr(x-6,y-6,12,12,2);for(let k=0;k<stage;k++){ctx.fillStyle=PARTS[k].c;ctx.fillRect(x-5+k*3.4,y-5,3.4,10)}ctx.fillStyle='rgba(255,255,255,.22)';ctx.fillRect(x-6,y-6,12,3);if(m==='B'){ctx.strokeStyle='#f2c200';ctx.lineWidth=2;ctx.strokeRect(x-7,y-7,14,14)}};
const kitBox=(x,y,w,h)=>{for(let k=0;k<3;k++){ctx.fillStyle=PARTS[k].c;ctx.fillRect(x+k*w/3,y,w/3,h)}ctx.fillStyle='rgba(255,255,255,.2)';ctx.fillRect(x,y,w,Math.min(h,3))};
const person=(x,y,vest,hat,dir)=>{ctx.save();ctx.translate(x,y);ctx.rotate(dir||0);ctx.fillStyle='rgba(0,0,0,.25)';ctx.beginPath();ctx.ellipse(2,3,8,6,0,0,7);ctx.fill();ctx.fillStyle=vest;ctx.beginPath();ctx.ellipse(0,0,5,8,0,0,7);ctx.fill();ctx.fillStyle='rgba(255,255,255,.75)';ctx.fillRect(-1,-7,2,14);ctx.fillStyle='#e8c4a0';ctx.beginPath();ctx.arc(2,0,3.6,0,7);ctx.fill();ctx.fillStyle=hat||'#fafafa';ctx.beginPath();ctx.arc(1,0,3.4,Math.PI*0.5,Math.PI*1.5);ctx.fill();ctx.restore()};
const wheel=(x,y)=>{ctx.fillStyle='#16181b';rr(x,y,7,3.5,1.5)};
const truck=(x,y,cabRight,cab,hot)=>{const L=84;shadow(cabRight?x:x-26,y-17,L+26,34,4);
const wx=cabRight?[x+6,x+16]:[x+60,x+70];for(const xx of wx){wheel(xx,y-20);wheel(xx,y+16.5)}const cx=cabRight?x+L+2:x-26;wheel(cx+(cabRight?14:4),y-19);wheel(cx+(cabRight?14:4),y+15.5);
const tg=ctx.createLinearGradient(0,y-17,0,y+17);tg.addColorStop(0,'#f6f5f1');tg.addColorStop(0.5,'#e9e8e3');tg.addColorStop(1,'#d3d2cc');ctx.fillStyle=tg;rr(x,y-17,L,34,2);
ctx.strokeStyle='rgba(0,0,0,.07)';ctx.lineWidth=1;ctx.beginPath();for(let k=6;k<L;k+=7){ctx.moveTo(x+k,y-17);ctx.lineTo(x+k,y+17)}ctx.stroke();
ctx.fillStyle='rgba(0,0,0,.18)';ctx.fillRect(cabRight?x:x+L-3,y-17,3,34);
ctx.fillStyle=cab;rr(cx,y-15,24,30,5);const wg=ctx.createLinearGradient(cabRight?cx+24:cx,0,cabRight?cx+16:cx+8,0);wg.addColorStop(0,'#1d2b3a');wg.addColorStop(1,'#5d84a8');ctx.fillStyle=wg;ctx.fillRect(cabRight?cx+15:cx+3,y-12,6,24);
ctx.fillStyle='rgba(255,255,255,.25)';ctx.fillRect(cx+(cabRight?2:10),y-13,10,3);ctx.fillStyle='#111';ctx.fillRect(cabRight?cx+16:cx+6,y-18,3,3);ctx.fillRect(cabRight?cx+16:cx+6,y+15,3,3);
if(hot){ctx.fillStyle='#f2c200';ctx.fillRect(x+4,y-3,L-8,6)}};

/* rack pallets */
const lim=slotsOK();
for(let p=0;p<3;p++){const y=118+p*92;
if(lim<8){ctx.fillStyle=dk?'rgba(25,27,30,.72)':'rgba(205,208,201,.82)';ctx.fillRect(414+lim*30,y-31,248-lim*30,62);ctx.strokeStyle='rgba(120,124,130,.5)';ctx.lineWidth=1;ctx.beginPath();for(let k=414+lim*30;k<662;k+=10){ctx.moveTo(k,y-31);ctx.lineTo(k+10,y+31)}ctx.stroke()}
const np=nextPick(p);
for(let i=0;i<8;i++){const pl=S.rack[p][i];if(!pl)continue;const c=slotXY(p,i),age=S.t-pl.born;pallet(p,c.x+1,c.y-3,20,pl.qty,age);
if(age>SHELF*0.85&&blink){ctx.strokeStyle='#ff4b3e';ctx.lineWidth=2.5;ctx.strokeRect(c.x-12,c.y-16,26,34)}
if(i===np){ctx.strokeStyle='#f2c200';ctx.lineWidth=3;rrp(ctx,c.x-13,c.y-17,28,36,3);ctx.stroke()}}
T(PARTS[p].n,410,y,14,{det:1,w:700,a:'right'})}
if(s>0.5)T('Pickup',PK.x,PK.y+14,11,{det:1,a:'center',c:MU});

/* kitting */
if(kit){ctx.strokeStyle='#f2c200';ctx.lineWidth=3;ctx.strokeRect(682,256,96,100);shadow(694,284,72,26,4);ctx.fillStyle=dk?'#5b6168':'#9aa1a8';rr(694,284,72,26,4);
for(let k=0;k<Math.min(S.kits,12);k++)kitBox(698+(k%6)*11,287+Math.floor(k/6)*11,9,9);person(705,325,'#4fa3e0','#fafafa',-Math.PI/2);T(S.kits+' kits',722,326,12,{det:1,w:700})}

/* inbound trucks and receiving */
for(const k of S.inT){truck(k.x,k.y,false,k.hot?'#f2c200':'#c23b2f',k.hot);const n=k.pallets.length;k.pallets.slice(0,6).forEach((pl,i)=>pallet(pl.p,k.x+14+(i%3)*24,n>3?k.y-8+Math.floor(i/3)*16:k.y,n>3?11:16));if(k.hot)T('EXPEDITE',k.x+42,k.y-28,12,{a:'center',c:'#f2c200',w:700,det:1,dark:1})}
const R=S.rc;
for(const pl of R.iq.concat(R.pq))pallet(pl.p,pl.x,pl.y,20,pl.qty);
if(R.insp){const pl=R.insp.pal;pallet(pl.p,pl.x,pl.y,20,pl.qty);ctx.strokeStyle='#f2c200';ctx.lineWidth=3;ctx.beginPath();ctx.arc(pl.x,pl.y,18,-Math.PI/2,-Math.PI/2+Math.PI*2*Math.min(1,(S.t-R.insp.t0)/2));ctx.stroke()}
if(!xd)person(300,354,'#4fa3e0','#fafafa',-Math.PI/2);
const lift=(x,y,dir,cargoP)=>{ctx.save();ctx.translate(x,y);ctx.rotate(dir);ctx.fillStyle='rgba(0,0,0,.25)';rr(-13,-8,30,20,4);wheel(-10,-12);wheel(-10,8.5);wheel(4,-12);wheel(4,8.5);ctx.fillStyle='#d9a400';rr(-15,-10,10,20,5);ctx.fillStyle='#f2c200';rr(-8,-10,17,20,3);ctx.strokeStyle='#1f2226';ctx.lineWidth=1.5;ctx.strokeRect(-6,-8,12,16);ctx.fillStyle='#e8c4a0';ctx.beginPath();ctx.arc(-1,0,3.4,0,7);ctx.fill();ctx.fillStyle='#fafafa';ctx.beginPath();ctx.arc(-2,0,3.2,Math.PI*0.5,Math.PI*1.5);ctx.fill();ctx.fillStyle='#2b2e33';ctx.fillRect(9,-10,3,20);ctx.fillStyle='#8f969d';ctx.fillRect(12,-7,13,3);ctx.fillRect(12,4,13,3);if(cargoP!=null){ctx.fillStyle=PARTS[cargoP].c;rr(12,-8,14,16,2);ctx.fillStyle='rgba(255,255,255,.22)';ctx.fillRect(12,-8,14,4)}ctx.restore()};
for(const tk of [R.unl,R.put]){if(!tk)continue;const pl=tk.pal,dir=Math.atan2(tk.ty-tk.fy,tk.tx-tk.fx);lift(pl.x-Math.cos(dir)*18,pl.y-Math.sin(dir)*18,dir);pallet(pl.p,pl.x,pl.y,18,pl.qty)}

/* line-side bins */
for(let p=0;p<3;p++){const x=STN[p].x,b=S.bins[p];
if(kit&&p>0){T('Kitted',x,BY,13,{a:'center',det:1,c:MU});continue}
for(let k=0;k<3;k++){const tx=x-27+k*18,q=Math.max(0,Math.min(5,b.q-k*5)),fy=BY-15,th=30;
ctx.fillStyle=dk?'#25282c':'#eef0ec';rr(tx,fy,16,th,2);
if(q>0){const hh=th*q/5;if(kit)kitBox(tx+1,fy+th-hh,14,hh);else{ctx.fillStyle=PARTS[p].c;rr(tx+1,fy+th-hh,14,hh,2)}ctx.fillStyle='rgba(255,255,255,.2)';ctx.fillRect(tx+1,fy+th-hh,14,Math.min(3,hh))}
ctx.strokeStyle=b.q===0?'#f0a020':(dk?'#6b7279':'#7b8188');ctx.lineWidth=b.q===0?2.5:1.2;rrp(ctx,tx,fy,16,th,2);ctx.stroke()}
if(b.q>CAP){const ex=Math.min(3,Math.ceil((b.q-CAP)/5));for(let k=0;k<ex;k++){ctx.fillStyle=kit?'#6b5bd6':PARTS[p].c;rr(x-26+k*18,BY+22,16,10,2);ctx.strokeStyle='#ff4b3e';ctx.lineWidth=2;rrp(ctx,x-26+k*18,BY+22,16,10,2);ctx.stroke()}T('Overflow +'+(b.q-CAP),x,BY+42,12,{a:'center',c:'#d63a2f',det:1,w:700})}
else T(b.q+'/'+CAP,x+36,BY+15,11,{w:700,det:1,c:MU});
const cards=CFG.repl==='kanban'?(CFG.deliv==='tugger'?Math.max(0,Math.floor((CAP-b.q-b.pend)/5)):kit?Math.ceil(Math.max(0,CAP-b.q-b.pend)/5):S.rq[p]):0;
for(let k=0;k<Math.min(cards,4);k++){const cx=x+36+k*6,cy=BY-16+k*3;ctx.fillStyle='rgba(0,0,0,.25)';ctx.fillRect(cx+1,cy+2,11,15);ctx.fillStyle='#fff';ctx.fillRect(cx,cy,11,15);ctx.fillStyle='#d63a2f';ctx.fillRect(cx,cy,11,4)}}
T('Line-side bins',384,BY,13,{a:'right',det:1,c:MU,w:700});

/* conveyor belt, buffers, stations */
ctx.fillStyle=dk?'#1c1e21':'#30343a';ctx.fillRect(390,LY-9,524,18);
const off=running?(S.t*14)%14:0;ctx.strokeStyle='rgba(255,255,255,.09)';ctx.lineWidth=1.5;ctx.beginPath();for(let x=392+off;x<912;x+=14){ctx.moveTo(x,LY-6);ctx.lineTo(x+4,LY);ctx.lineTo(x,LY+6)}ctx.stroke();
for(let i=0;i<3;i++){const mx=(STN[i].x+STN[i+1].x)/2;S.buf[i].forEach((m,k)=>unit(mx-16+k*16,LY,i+1,m))}
let ki=0;for(let i=1;i<4;i++)if(S.util[i]>S.util[ki])ki=i;
for(let i=0;i<4;i++){const st=S.st[i],x=STN[i].x,c=COL[st.state];
if(st.state==='down'&&blink){const g=ctx.createRadialGradient(x,LY,10,x,LY,70);g.addColorStop(0,'rgba(255,60,48,.35)');g.addColorStop(1,'rgba(255,60,48,0)');ctx.fillStyle=g;ctx.fillRect(x-70,LY-70,140,140)}
shadow(x-34,LY-27,68,54,8);const hg=ctx.createLinearGradient(0,LY-27,0,LY+27);hg.addColorStop(0,dk?'#5a6067':'#6a7178');hg.addColorStop(1,dk?'#33373d':'#43484f');ctx.fillStyle=hg;rr(x-34,LY-27,68,54,8);
ctx.fillStyle=c;rr(x-28,LY-21,56,28,5);ctx.fillStyle='rgba(255,255,255,.18)';ctx.fillRect(x-28,LY-21,56,7);
font(20,700,1);ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#fff';ctx.fillText('S'+(i+1),x,LY-6);
ctx.fillStyle='rgba(0,0,0,.35)';rr(x-26,LY+13,52,7,3);if(st.busy&&!st.down){ctx.fillStyle='#fff';rr(x-26,LY+13,Math.max(3,52*Math.min(1,st.prog/st.ct)),7,3)}
if(mix&&st.busy&&st.model==='B'){ctx.strokeStyle='#f2c200';ctx.lineWidth=3;rrp(ctx,x-34,LY-27,68,54,8);ctx.stroke()}
const ac=st.state==='down'?(blink?'#ff3b30':'#5a1a16'):st.state==='work'||st.state==='change'?'#38c172':st.state==='idle'?'#999':'#f2a900';
ctx.fillStyle='#2b2e33';ctx.fillRect(x+25,LY-48,4,22);ctx.fillStyle=ac;ctx.beginPath();ctx.arc(x+27,LY-50,6,0,7);ctx.fill();if(st.state==='down'||st.state==='starved'){ctx.globalAlpha=.3;ctx.beginPath();ctx.arc(x+27,LY-50,11,0,7);ctx.fill();ctx.globalAlpha=1}
const bob=st.state==='work'?Math.sin(now/260+i)*1.2:0;person(x-12,LY-40+bob,'#c6e33b','#f2c200',Math.PI/2);
if(i===ki&&S.t>20)PILL('Constraint',x+8,LY-68,11,{a:'center',bg:'#f2c200',c:'#17191c'});
T(STN[i].n,x,LY+44,13,{a:'center',det:1,w:700});
const stx=st.state==='work'?(mix?'Running model '+st.model:'Running'):st.state==='change'?'Changeover':st.state==='down'?(st.repair?'Down: repairing':'Down: waiting for tech'):st.state==='idle'?'Idle':st.why;
T(stx,x,LY+60,12.5,{a:'center',det:1,c:st.state==='work'?MU:c,w:700})}

/* finished goods, rework */
const nA=Math.min(S.fgA,81),nB=Math.min(S.fgB,81-nA),tot=nA+nB;
for(let pi=0;pi<Math.ceil(tot/9);pi++){const px=980+(pi%3)*42,py=452+Math.floor(pi/3)*42;shadow(px-18,py-18,36,36,2);ctx.fillStyle='#a8814f';ctx.fillRect(px-18,py-18,36,36);ctx.fillStyle='#8a6439';for(let k=0;k<3;k++)ctx.fillRect(px-18,py-18+k*17,36,2);
for(let u=0;u<9;u++){const idx=pi*9+u;if(idx>=tot)break;unit(px-11+(u%3)*11,py-11+Math.floor(u/3)*11,3,idx<nA?'A':'B')}}
T(mix?'A '+S.fgA+'   B '+S.fgB:fgT()+' ready',964,580,14,{det:1,w:700});if(fgT()>40)PILL('Overproduction',1025,410,11,{a:'center',bg:'#d63a2f'});
S.rw.forEach((r,k)=>{if(k<8)unit(976+k*13,661,3,r.m)});if(S.rw.length)person(1060,690,'#4fa3e0','#fafafa',-Math.PI/2);

/* outbound trucks */
for(const k of S.out){truck(k.x,k.y,true,'#2c5aa0',false);
T(k.dB?k.lA+'/'+k.dA+' A':(k.lA+'/'+k.dA),k.x+42,k.dB?k.y-6:k.y,k.dB?12:14,{a:'center',det:1,c:'#1f2226',w:700,halo:false});if(k.dB)T(k.lB+'/'+k.dB+' B',k.x+42,k.y+8,12,{a:'center',det:1,c:'#1f2226',w:700,halo:false});
if(k.rush)PILL('Rush',k.x+42,k.y-30,11,{a:'center',bg:'#f2c200',c:'#17191c'})}

/* vehicles */
for(const v of S.v){const dn=v.down>S.t;ctx.save();ctx.translate(v.x,v.y);ctx.rotate(v.dir||0);
if(v.route){const nc=v.k==='kit'?1:3;for(let c=0;c<nc;c++){const cx=-36-c*25;ctx.strokeStyle='#2b2e33';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(cx+11,0);ctx.lineTo(cx+14,0);ctx.stroke();ctx.fillStyle='rgba(0,0,0,.25)';rr(cx-9,-7,22,18,3);wheel(cx-8,-11.5);wheel(cx+2,-11.5);wheel(cx-8,8);wheel(cx+2,8);ctx.fillStyle=dk?'#8a9098':'#6d747c';rr(cx-11,-9,22,18,3);ctx.fillStyle=dk?'#6d747c':'#565c63';ctx.fillRect(cx-9,-7,18,14);
if(v.k==='kit'){if(v.cargo[0]>0)kitBox(cx-8,-6,16,12)}else if(v.cargo[c]>0){ctx.fillStyle=PARTS[c].c;rr(cx-8,-6,16,12,2);ctx.fillStyle='rgba(255,255,255,.22)';ctx.fillRect(cx-8,-6,16,3)}}
ctx.fillStyle='rgba(0,0,0,.25)';rr(-11,-8,28,20,5);wheel(4,-13);wheel(4,9.5);wheel(-10,-13);wheel(-10,9.5);ctx.fillStyle='#f2c200';rr(-13,-10,27,20,6);ctx.fillStyle='#d9a400';rr(6,-9,7,18,3);ctx.fillStyle='#2b2e33';rr(-9,-6,10,12,3);ctx.fillStyle='#e8c4a0';ctx.beginPath();ctx.arc(-3,0,3.4,0,7);ctx.fill();ctx.fillStyle='#fafafa';ctx.beginPath();ctx.arc(-4,0,3.2,Math.PI*0.5,Math.PI*1.5);ctx.fill();ctx.fillStyle='#fffbe0';ctx.fillRect(13,-8,2,4);ctx.fillRect(13,4,2,4)}
else if(v.k==='fork'){ctx.restore();const cp=v.cargo.findIndex(q=>q>0);lift(v.x,v.y,v.dir||0,cp>=0?cp:null);ctx.save();ctx.translate(v.x,v.y)}
else{ctx.fillStyle='rgba(0,0,0,.28)';rr(-9,-8,22,22,6);const led=v.charging?'#3fbf73':dn?'#ff4b3e':'#4fc3f7';ctx.fillStyle='#2b2f35';rr(-11,-11,22,22,6);ctx.strokeStyle=led;ctx.lineWidth=2;rrp(ctx,-11,-11,22,22,6);ctx.stroke();ctx.globalAlpha=.25;ctx.lineWidth=5;rrp(ctx,-12,-12,24,24,7);ctx.stroke();ctx.globalAlpha=1;ctx.fillStyle='#454a51';rr(-7,-7,14,14,3);ctx.fillStyle=led;ctx.beginPath();ctx.arc(9,0,1.8,0,7);ctx.fill();
const cp=v.cargo.findIndex(q=>q>0);if(cp>=0){ctx.fillStyle=PARTS[cp].c;rr(-7,-7,14,14,2);ctx.fillStyle='rgba(255,255,255,.22)';ctx.fillRect(-7,-7,14,4)}}
ctx.restore();
if(dn){ctx.strokeStyle='#ff4b3e';ctx.lineWidth=3;ctx.setLineDash([6,4]);ctx.beginPath();ctx.arc(v.x,v.y,24,0,7);ctx.stroke();ctx.setLineDash([]);PILL('Down',v.x,v.y-34,11,{a:'center',bg:'#d63a2f'})}
if(v.k==='amr'&&(v.bat<0.5||v.charging)){ctx.fillStyle='rgba(0,0,0,.4)';rr(v.x-11,v.y+15,22,5,2);ctx.fillStyle=v.bat<0.25?'#ff4b3e':'#3fbf73';rr(v.x-11,v.y+15,Math.max(2,22*v.bat),5,2)}}
const TT=S.tech,jj=TT.jobs[0];person(TT.x,TT.y,'#ff7a1a','#fafafa',jj&&jj.go&&(jj.x!==TT.x||jj.y!==TT.y)?Math.atan2(jj.y-TT.y,jj.x-TT.x):-Math.PI/2);T('Tech',TT.x+11,TT.y-10,11,{det:1,w:700});

/* zone labels */
PILL('Receiving dock',106,58,14);
PILL(xd?'Inspection skipped':'Inspection',238,368,12,{bg:xd?'rgba(90,95,102,.85)':undefined});
PILL(xd?'Flow lanes (cross-dock)':'Raw material racking',414,58,14);
T(CFG.store==='fifo'?'Picking oldest first (FIFO)':'Picking newest first (LIFO)',414,80,12.5,{det:1,c:CFG.store==='lifo'?'#d63a2f':MU,w:700});
PILL('Assembly line',384,LY,13,{a:'right'});
PILL('Finished goods',962,414,13);PILL('Rework',964,630,12);PILL('Maintenance',106,612,12);PILL('Robot chargers',244,612,11);
if(kit)PILL('Kitting',686,268,12);
PILL('Shipping',1158,620,13,{a:'center'});PILL('Inbound',82,392,13,{a:'right'});
T('Delivery lane',944,412,12,{det:1,a:'right',c:MU,w:700});
if(CFG.inbound==='vmi')T(S.vmiDue!=null?'VMI truck due '+hm(S.vmiDue):'VMI: supplier watching stock',106,388,12,{det:1,c:MU,w:700});

const z=ZONES.find(q=>q.k===selZone);if(z){ctx.strokeStyle='rgba(242,194,0,.35)';ctx.lineWidth=Math.max(8,6/s);rrp(ctx,z.x-4,z.y-4,z.w+8,z.h+8,8);ctx.stroke();ctx.strokeStyle='#f2c200';ctx.lineWidth=Math.max(2.5,2/s);ctx.setLineDash([10,6]);rrp(ctx,z.x-4,z.y-4,z.w+8,z.h+8,8);ctx.stroke();ctx.setLineDash([])}

/* soft vignette */
ctx.setTransform(dpr,0,0,dpr,0,0);const vg=ctx.createRadialGradient(cw/2,ch/2,Math.min(cw,ch)*0.35,cw/2,ch/2,Math.max(cw,ch)*0.75);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,0,0,.28)');ctx.fillStyle=vg;ctx.fillRect(0,0,cw,ch);
}
