// Laylaps' own voice: speech made on this computer (sherpa-onnx, Apache 2.0, with eSpeak NG, GPL 3.0, inside it) from the
// public-domain LJ Speech voice, then given a computer sound. Runs in its own process. Nothing is saved or sent.
'use strict';
let tts=null,ttsDir='';
function engine(dir,kind){
  if(tts&&ttsDir===dir)return tts;
  if(kind==='kokoro'){process.chdir(dir);const s=require('sherpa-onnx');tts=s.createOfflineTts({offlineTtsModelConfig:{offlineTtsKokoroModelConfig:{model:'model.onnx',voices:'voices.bin',tokens:'tokens.txt',dataDir:'espeak-ng-data',dictDir:'dict',lexicon:'lexicon-gb-en.txt'},numThreads:2,debug:0,provider:'cpu'},maxNumSentences:1});ttsDir=dir;return tts;}
  process.chdir(dir); // relative file names work the same on every system
  const s=require('sherpa-onnx');
  tts=s.createOfflineTts({offlineTtsModelConfig:{offlineTtsVitsModelConfig:{model:'en_US-ljspeech-medium.onnx',tokens:'tokens.txt',dataDir:'espeak-ng-data',lexicon:'',noiseScale:.667,noiseScaleW:.8,lengthScale:1},numThreads:2,debug:0,provider:'cpu'},maxNumSentences:1});
  ttsDir=dir;return tts;
}
/* ---- the sounds ---- */
const peak=x=>{let m=1e-6;for(let i=0;i<x.length;i++){const a=Math.abs(x[i]);if(a>m)m=a;}return m;};
const level=(x,to)=>{const k=(to||1)/peak(x),y=new Float32Array(x.length);for(let i=0;i<x.length;i++)y[i]=x[i]*k;return y;};
const pitch=(x,f)=>{const n=Math.floor(x.length/f),y=new Float32Array(n),k=(x.length-1)/Math.max(1,n-1);for(let i=0;i<n;i++){const p=i*k,a=Math.floor(p),t=p-a;y[i]=x[a]*(1-t)+x[Math.min(x.length-1,a+1)]*t;}return y;};
const echo=(x,rate,ms,g)=>{const d=Math.floor(rate*ms/1000),y=Float32Array.from(x);for(let i=d;i<x.length;i++)y[i]+=g*x[i-d];return y;};
const ring=(x,rate,hz,mix)=>{const y=new Float32Array(x.length);for(let i=0;i<x.length;i++)y[i]=(1-mix)*x[i]+mix*x[i]*Math.sin(2*Math.PI*hz*i/rate);return y;};
const crush=(x,bits,down)=>{const s=2**(bits-1),y=new Float32Array(x.length);for(let i=0;i<x.length;i++)y[i]=Math.round(x[i-i%down]*s)/s;return y;};
function fft(re,im){const n=re.length;for(let i=1,j=0;i<n;i++){let b=n>>1;for(;j&b;b>>=1)j^=b;j^=b;if(i<j){let t=re[i];re[i]=re[j];re[j]=t;t=im[i];im[i]=im[j];im[j]=t;}}
  for(let len=2;len<=n;len<<=1){const a=-2*Math.PI/len,wr=Math.cos(a),wi=Math.sin(a);for(let i=0;i<n;i+=len){let cr=1,ci=0;for(let k=0;k<len/2;k++){const p=i+k,q=p+len/2,vr=re[q]*cr-im[q]*ci,vi=re[q]*ci+im[q]*cr;re[q]=re[p]-vr;im[q]=im[p]-vi;re[p]+=vr;im[p]+=vi;const t=cr*wr-ci*wi;ci=cr*wi+ci*wr;cr=t;}}}}
/* the classic computer voice: every slice keeps its sounds but loses its natural rise and fall */
function robot(x,win,hop){
  const src=new Float32Array(x.length+win);src.set(x);
  const w=new Float32Array(win),y=new Float32Array(src.length),n=new Float32Array(src.length);for(let i=0;i<win;i++)w[i]=.5-.5*Math.cos(2*Math.PI*i/(win-1));
  const re=new Float64Array(win),im=new Float64Array(win);
  for(let at=0;at+win<=src.length;at+=hop){
    for(let i=0;i<win;i++){re[i]=src[at+i]*w[i];im[i]=0;}fft(re,im);
    for(let i=0;i<win;i++){re[i]=Math.hypot(re[i],im[i]);im[i]=0;}fft(re,im); // magnitudes mirror each other, so this turns them back into sound
    for(let i=0;i<win;i++){const v=re[(i+win/2)%win]/win;y[at+i]+=v*w[i];n[at+i]+=w[i]*w[i];}
  }
  const out=new Float32Array(x.length);for(let i=0;i<x.length;i++)out[i]=y[i]/Math.max(n[i],.3);return out;
}
const STYLES={
  retro:{speed:.98,fx:(x,r)=>echo(level(robot(level(x),1024,200)),r,6,.3)},
  shipai:{speed:.95,fx:(x,r)=>{const a=level(x),b=level(robot(a,512,128)),m=new Float32Array(a.length);for(let i=0;i<a.length;i++)m[i]=.55*a[i]+.55*b[i];return echo(m,r,11,.35);}},
  droid:{speed:.95,fx:(x,r)=>crush(level(echo(ring(pitch(level(x),1.12),r,95,.45),r,5,.5)),6,2)},
  sentinel:{speed:.93,fx:(x,r)=>ring(echo(echo(pitch(x,1.07),r,7,.55),r,13,.25),r,55,.22)},
  ship:{speed:1,fx:(x,r)=>echo(x,r,24,.2)}
};
function speak(dir,text,style,kind){
  if(kind==='kokoro'){const a=engine(dir,'kokoro').generate({text,sid:22,speed:1});return {samples:level(Float32Array.from(a.samples),.85),rate:a.sampleRate};}
  const st=STYLES[style]||STYLES.retro,a=engine(dir).generate({text,sid:0,speed:st.speed});
  return {samples:level(st.fx(Float32Array.from(a.samples),a.sampleRate),.85),rate:a.sampleRate};
}
if(process.parentPort)process.parentPort.on('message',e=>{
  const m=e.data||{};
  try{const r=speak(m.dir,m.text,m.style,m.kind);process.parentPort.postMessage({id:m.id,samples:r.samples,rate:r.rate});}
  catch(x){process.parentPort.postMessage({id:m.id,error:String(x&&x.message||x)});}
});
module.exports={speak,STYLES};
