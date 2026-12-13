// Better ears: Whisper speech to text (sherpa-onnx, Apache 2.0), run in its own process so the window never freezes.
// Audio arrives from the app, is turned into text here and is dropped. Nothing is saved or sent.
'use strict';
const path=require('path');
let rec=null,recKey='';
function recogniser(dir,lang){
  const key=dir+'|'+lang;
  if(rec&&recKey===key)return rec;
  const s=require('sherpa-onnx-node');
  rec=new s.OfflineRecognizer({featConfig:{sampleRate:16000,featureDim:80},modelConfig:{
    whisper:{encoder:path.join(dir,'whisper-encoder.onnx'),decoder:path.join(dir,'whisper-decoder.onnx'),language:lang,task:'transcribe'},
    tokens:path.join(__dirname,'app','whisper-tokens.txt').replace(/app\.asar(?=[\\/])/,'app.asar.unpacked'),numThreads:Math.max(1,Math.min(4,require('os').cpus().length-1)),provider:'cpu',debug:0}});
  recKey=key;return rec;
}
// the recogniser is weak on the game's name, so put it right
const fixNames=t=>t.replace(/\b(?:no[ -]?man['’]?s?|noman['’]?s?|norman['’]?s?|normand|norma and|normal)[ -]sk(?:y|ye|ies)\b/gi,"No Man's Sky");
function transcribe(dir,lang,samples,rate){
  let peak=0;for(let i=0;i<samples.length;i++){const a=Math.abs(samples[i]);if(a>peak)peak=a;}
  if(peak<0.004||samples.length<rate*0.3)return ''; // silence: Whisper invents words if asked
  const g=Math.min(30,0.9/peak),x=new Float32Array(samples.length);for(let i=0;i<x.length;i++)x[i]=samples[i]*g; // quiet microphones
  const r=recogniser(dir,lang),step=rate*28,out=[];
  for(let at=0;at<x.length;at+=step){
    const st=r.createStream();st.acceptWaveform({sampleRate:rate,samples:x.slice(at,at+step)});r.decode(st);
    const t=String(r.getResult(st).text||'').trim();if(t)out.push(t);
  }
  return fixNames(out.join(' '));
}
if(process.parentPort)process.parentPort.on('message',e=>{
  const m=e.data||{};
  try{process.parentPort.postMessage({id:m.id,text:transcribe(m.dir,m.lang,m.samples,m.rate)});}
  catch(x){process.parentPort.postMessage({id:m.id,error:String(x&&x.message||x)});}
});
module.exports={transcribe,fixNames};
