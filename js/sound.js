// Sound effects made with the Web Audio API. There are no sound files.
/* ---------- sound (synthesized with Web Audio, no files) ---------- */
let AC=null,MG=null,HUM=null,soundOn=false;const LAST={};
const GAP={on:0,cycle:280,reject:300,andon:900,fix:500,truckIn:700,ship:600,short:600,expire:500,vdown:800,alert:600,horn:900,chirp:350,click:60,pass:0,fail:0};
function audioInit(){if(AC)return true;try{const A=window.AudioContext||window.webkitAudioContext;if(!A)return false;AC=new A();MG=AC.createGain();MG.gain.value=2.4;const comp=AC.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=6;MG.connect(comp);comp.connect(AC.destination);
const len=AC.sampleRate*2,buf=AC.createBuffer(1,len,AC.sampleRate),d=buf.getChannelData(0);let b=0;for(let i=0;i<len;i++){b=(b+0.02*(Math.random()*2-1))/1.02;d[i]=b*3.5}
const src=AC.createBufferSource();src.buffer=buf;src.loop=true;const lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=260;const o=AC.createOscillator();o.frequency.value=58;const og=AC.createGain();og.gain.value=0.12;
HUM=AC.createGain();HUM.gain.value=0;const bp=AC.createBiquadFilter();bp.type='bandpass';bp.frequency.value=700;bp.Q.value=0.7;const bg=AC.createGain();bg.gain.value=0.35;const o2=AC.createOscillator();o2.type='sawtooth';o2.frequency.value=120;const lp2=AC.createBiquadFilter();lp2.type='lowpass';lp2.frequency.value=600;const og2=AC.createGain();og2.gain.value=0.05;
src.connect(lp);lp.connect(HUM);src.connect(bp);bp.connect(bg);bg.connect(HUM);o.connect(og);og.connect(HUM);o2.connect(lp2);lp2.connect(og2);og2.connect(HUM);HUM.connect(MG);src.start();o.start();o2.start();return true}catch(_){AC=null;return false}}
function humLevel(){if(!AC||!HUM)return;HUM.gain.setTargetAtTime(soundOn&&running?0.12:0,AC.currentTime,0.25)}
function tone(f,dur,type,vol,at,f2){const t=AC.currentTime+(at||0),o=AC.createOscillator(),g=AC.createGain();o.type=type||'sine';o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+dur);g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+0.01);g.gain.exponentialRampToValueAtTime(0.0001,t+dur);o.connect(g);g.connect(MG);o.start(t);o.stop(t+dur+0.05)}
function noise(dur,ft,fq,vol,at){const t=AC.currentTime+(at||0),n=Math.floor(AC.sampleRate*dur),buf=AC.createBuffer(1,n,AC.sampleRate),d=buf.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;const s=AC.createBufferSource();s.buffer=buf;const f=AC.createBiquadFilter();f.type=ft;f.frequency.value=fq;const g=AC.createGain();g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(0.0001,t+dur);s.connect(f);f.connect(g);g.connect(MG);s.start(t)}
const V2=2.2;const SFX={
on:()=>{tone(523,0.15,'triangle',0.09*V2);tone(784,0.25,'triangle',0.09*V2,0.13)},
cycle:()=>{noise(0.05,'highpass',3500,0.05*V2);tone(1180,0.06,'triangle',0.035*V2)},
reject:()=>{tone(220,0.18,'square',0.03*V2,0,160)},
andon:()=>{for(let k=0;k<3;k++){tone(880,0.14,'square',0.05*V2,k*0.32);tone(660,0.14,'square',0.05*V2,k*0.32+0.16)}},
fix:()=>{tone(523,0.12,'sine',0.07*V2);tone(784,0.2,'sine',0.07*V2,0.11)},
truckIn:()=>{tone(68,0.6,'sawtooth',0.04*V2,0,52);noise(0.45,'bandpass',2400,0.09*V2,0.35)},
ship:()=>{[660,880,1320].forEach((f,i)=>tone(f,0.22,'sine',0.05*V2,i*0.08))},
short:()=>{tone(140,0.4,'sawtooth',0.05*V2,0,110)},
expire:()=>{tone(95,0.35,'sine',0.12*V2,0,48);noise(0.2,'lowpass',400,0.08*V2)},
vdown:()=>{tone(620,0.5,'triangle',0.06*V2,0,280)},
alert:()=>{tone(740,0.16,'triangle',0.06*V2);tone(554,0.22,'triangle',0.06*V2,0.17)},
horn:()=>{tone(415,0.16,'square',0.025*V2);tone(494,0.16,'square',0.02*V2)},
chirp:()=>{tone(1400,0.07,'sine',0.03*V2,0,1900)},
click:()=>{tone(1300,0.025,'triangle',0.025*V2)},
pass:()=>{[523,659,784,1047].forEach((f,i)=>tone(f,0.3,'triangle',0.07*V2,i*0.13))},
fail:()=>{[392,330,262].forEach((f,i)=>tone(f,0.35,'triangle',0.07*V2,i*0.18))}
};
function sfx(n){if(!soundOn||!AC||AC.state==='closed')return;const now=performance.now();if(now-(LAST[n]||0)<(GAP[n]||200))return;LAST[n]=now;try{SFX[n]()}catch(_){}}
