/* Laylaps voice: offline push-to-talk (Vosk, runs on this computer, audio never leaves the device) */
(function(){
'use strict';
var B=window.nmscBridge;
if(!B||!B.invoke)return;
var PHRASES={
  sleep:['go to sleep','sleep','good night','goodnight','time to sleep'],
  wake:['wake up','wake','good morning'],
  exp:['expedition','the expedition','what is the expedition','when does the expedition end','how long is left','how long left'],
  dial:['open the dialer','open dialer','portal dialer','the dialer','dialer'],
  atlas:['open atlas','open the atlas','ask the atlas','atlas'],
  note:['open the catalogue','open catalogue','the catalogue','catalogue','open the catalog','catalog'],
  tip:['tell me a tip','give me a tip','a tip','tip'],
  lore:['tell me something','tell me a story','tell me lore','say something','talk to me'],
  hi:['hello','hi','hey','hello there','are you there'],
  thx:['thank you','thanks'],
  stop:['stop listening','stop','cancel','never mind']
};
var GRAMMAR=['[unk]'];Object.keys(PHRASES).forEach(function(k){PHRASES[k].forEach(function(p){GRAMMAR.push(p);});});
var LISTEN_MS=8000,IDLE_FREE_MS=120000;
var model=null,loading=null,rec=null,ctx=null,stream=null,proc=null,src=null,busy=false,stopT=0,freeT=0,done=false;
function nm(){try{var s=JSON.parse(localStorage.getItem('nmsc_lay')||'{}');return (s.name||'').trim()||'Traveller';}catch(e){return 'Traveller';}}
function rnd(a){return a[Math.random()*a.length|0];}
function comp(){return document.body.classList.contains('comp');}
function say(t){try{window.__stick=false;sentBubble('',t);}catch(e){}}
function css(){if(document.getElementById('lvCss'))return;var s=document.createElement('style');s.id='lvCss';
  s.textContent='@keyframes lvPulse{0%,100%{filter:drop-shadow(0 0 4px rgba(89,227,255,.35));}50%{filter:drop-shadow(0 0 16px rgba(89,227,255,.95));}}'+
  'body.lvoice #sent{animation:lvPulse 1s ease-in-out infinite;}'+
  '@keyframes lvDots{0%{content:"";}25%{content:".";}50%{content:"..";}75%{content:"...";}}'+
  'body.lvoice #bub .al2.lvl::after{content:"";animation:lvDots 1.2s steps(1) infinite;}';
  document.head.appendChild(s);}
function bubbleLive(t){try{window.__stick=true;sentBubble('',t,true);var b=document.querySelector('#bub .al2');if(b){try{clearInterval(typT);}catch(e){}b.textContent=t;b.classList.add('lvl');}}catch(e){}}
function bubbleHeard(t){try{var b=document.querySelector('#bub .al2');if(b){try{clearInterval(typT);}catch(e){}b.classList.remove('lvl');b.textContent='“'+t+'”';}}catch(e){}}
async function ensureModel(){
  if(model)return model;
  if(loading)return loading;
  loading=(async function(){
    var url=await B.invoke('voice-model-url');
    if(!url)throw new Error('nomodel');
    if(!window.Vosk)throw new Error('novosk');
    var m=await window.Vosk.createModel(url);
    model=m;return m;
  })();
  try{return await loading;}finally{loading=null;}
}
function freeSoon(){clearTimeout(freeT);freeT=setTimeout(function(){if(!busy&&model){try{model.terminate();}catch(e){}model=null;}},IDLE_FREE_MS);}
function cleanup(){
  clearTimeout(stopT);
  try{if(proc){proc.onaudioprocess=null;proc.disconnect();}}catch(e){}
  try{if(src)src.disconnect();}catch(e){}
  try{if(stream)stream.getTracks().forEach(function(t){t.stop();});}catch(e){}
  try{if(ctx)ctx.close();}catch(e){}
  try{if(rec)rec.remove();}catch(e){}
  proc=src=stream=ctx=rec=null;
  document.body.classList.remove('lvoice');
  window.__stick=false;busy=false;freeSoon();
}
function match(text){
  var t=(' '+String(text||'').replace(/\[unk\]/g,' ').replace(/\s+/g,' ').trim()+' ');
  if(!t.trim())return null;
  var order=['stop','sleep','wake','dial','atlas','note','exp','tip','lore','thx','hi'];
  for(var i=0;i<order.length;i++){var ps=PHRASES[order[i]];for(var j=0;j<ps.length;j++){if(t.indexOf(' '+ps[j]+' ')>-1)return order[i];}}
  return null;
}
function expText(){
  try{var l=data&&data.live;if(!l)return 'No expedition is live right now, '+nm()+'.';
    var ms=l.end-nowMs();if(ms<=0)return l.name+' has ended, '+nm()+'.';
    var d=Math.floor(ms/864e5),h=Math.floor(ms%864e5/36e5),m=Math.floor(ms%36e5/6e4);
    return l.name+' ends in '+(d?d+' day'+(d===1?'':'s')+' ':'')+h+' hour'+(h===1?'':'s')+(d?'':' '+m+' min')+', '+nm()+'.';
  }catch(e){return 'I cannot read the expedition clock just now.';}
}
function openV(v){try{if(window.__openView)window.__openView(v);else if(typeof tab==='function')tab(v);}catch(e){}}
function act(cmd){
  var n=nm();
  switch(cmd){
    case 'sleep':say(rnd(['Goodnight, '+n+'. I will dream of portals.','Resting my sensors, '+n+'. Call me when you need me.']));setTimeout(function(){try{LAY.sleepNow();}catch(e){}},2600);break;
    case 'wake':if(LAY.asleep())LAY.wake();else say(rnd(['I am awake, '+n+'.','Already awake and scanning, '+n+'.']));break;
    case 'exp':say(expText());break;
    case 'dial':say('Opening the Portal Dialer.');openV('dial');break;
    case 'atlas':say('Opening the Atlas.');openV('atlas');break;
    case 'note':say('Opening your Catalogue.');openV('note');break;
    case 'tip':case 'lore':if(LAY.asleep())LAY.wake();else{try{LAY.say();}catch(e){}}break;
    case 'hi':say(rnd(['Hello, '+n+'. I am listening.','Hello, '+n+'. Ready when you are.','Traveller '+n+'. Good to hear you.']));break;
    case 'thx':say(rnd(['Any time, '+n+'.','My pleasure, '+n+'.']));break;
    case 'stop':say('Listening stopped.');break;
  }
}
async function listen(){
  if(busy)return;
  if(!comp())return;
  css();busy=true;done=false;
  try{
    if(LAY.asleep()){/* a sleeping Laylaps hears you and wakes */}
    bubbleLive(model?'Listening':'Waking my ears');
    document.body.classList.add('lvoice');
    var m=await ensureModel();
    var ok=await B.invoke('voice-mic');
    if(ok===false)throw new Error('nomic');
    stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true}});
    var AC=window.AudioContext||window.webkitAudioContext;
    ctx=new AC();src=ctx.createMediaStreamSource(stream);
    rec=new m.KaldiRecognizer(ctx.sampleRate,JSON.stringify(GRAMMAR));
    bubbleLive('Listening');
    rec.on('partialresult',function(e){if(done)return;var p=e&&e.result&&e.result.partial;if(p&&p.replace(/\[unk\]/g,'').trim())bubbleHeard(p.replace(/\[unk\]/g,'').trim());});
    rec.on('result',function(e){
      if(done)return;var txt=e&&e.result&&e.result.text;if(!txt)return;
      var cmd=match(txt);done=true;cleanup();
      if(cmd){bubbleHeard(txt.replace(/\[unk\]/g,'').trim());setTimeout(function(){act(cmd);},900);}
      else say(rnd(['I did not catch that, '+nm()+'.','Say that again, '+nm()+'?']));
    });
    proc=ctx.createScriptProcessor(4096,1,1);
    proc.onaudioprocess=function(ev){try{if(rec&&!done)rec.acceptWaveform(ev.inputBuffer);}catch(e){}};
    src.connect(proc);proc.connect(ctx.destination);
    stopT=setTimeout(function(){if(done)return;try{rec.retrieveFinalResult();}catch(e){}
      setTimeout(function(){if(done)return;done=true;cleanup();say('I heard nothing, '+nm()+'.');},900);},LISTEN_MS);
  }catch(e){
    var why=String(e&&e.message||e);cleanup();
    if(why==='nomodel')say('My hearing module is not part of this build yet, '+nm()+'.');
    else if(why==='nomic'||/Permission|NotAllowed|NotFound/i.test(why))say('I cannot reach a microphone, '+nm()+'. Check the microphone is allowed for this app.');
    else say('My ears failed to start, '+nm()+'.');
  }
}
window.LAYVOICE={listen:listen,match:match,grammar:GRAMMAR};
try{B.on('gs',function(a){if(a==='Alt+Shift+L')listen();});B.invoke('gs-register','Alt+Shift+L');}catch(e){}
})();
