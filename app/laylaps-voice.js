/* Laylaps voice: offline voice commands (Vosk, runs on this computer, audio never leaves the device).
   Push-to-talk (Alt+Shift+L / menu) and an optional always-listening "Hey Laylaps" mode (off by default). */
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
  stop:['stop listening','stop','cancel','never mind'],
  help:['what can i say','what can you do','help','help me']
};
var CMDS=[];Object.keys(PHRASES).forEach(function(k){PHRASES[k].forEach(function(p){CMDS.push(p);});});
var GRAM_PTT=['[unk]'].concat(CMDS);
/* wake: "hey" or "okay" then the name (heard as lay laps, or as an unknown word) */
var WAKE=['hey [unk]','hey lay laps','hey lay lap','okay [unk]'];
var GRAM_ALW=['[unk]'].concat(CMDS,WAKE);WAKE.forEach(function(w){CMDS.forEach(function(c){GRAM_ALW.push(w+' '+c);});});
var WAKE_RE=/^(hey|okay)\s+(\[unk\]|lay laps?|lay lap)(\s|$)/;
var LISTEN_MS=8000,IDLE_FREE_MS=120000,HANG_MS=1200,THR=0.012;
var KEY='nmsc_voice_always';
var model=null,loading=null,sess=null,starting=false,armed=false,armT=0,armT2=0,freeT=0;
function lsGet(){try{return JSON.parse(localStorage.getItem(KEY)||'false')===true;}catch(e){return false;}}
function lsSet(v){try{localStorage.setItem(KEY,JSON.stringify(!!v));}catch(e){}}
function nm(){try{var s=JSON.parse(localStorage.getItem('nmsc_lay')||'{}');return (s.name||'').trim()||'Traveller';}catch(e){return 'Traveller';}}
function rnd(a){return a[Math.random()*a.length|0];}
function comp(){return document.body.classList.contains('comp');}
function say(t){try{window.__stick=false;sentBubble('',t);}catch(e){}}
function clean(t){return String(t||'').replace(/\[unk\]/g,' ').replace(/\s+/g,' ').trim();}
function css(){if(document.getElementById('lvCss'))return;var s=document.createElement('style');s.id='lvCss';
  s.textContent='@keyframes lvPulse{0%,100%{filter:drop-shadow(0 0 4px rgba(89,227,255,.35));}50%{filter:drop-shadow(0 0 16px rgba(89,227,255,.95));}}'+
  '@keyframes lvIdle{0%,100%{filter:drop-shadow(0 0 2px rgba(89,227,255,.15));}50%{filter:drop-shadow(0 0 7px rgba(89,227,255,.5));}}'+
  'body.lvalways:not(.lvoice) #sent{animation:lvIdle 3.4s ease-in-out infinite;}'+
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
function freeSoon(){clearTimeout(freeT);if(sess)return;freeT=setTimeout(function(){if(!sess&&model){try{model.terminate();}catch(e){}model=null;}},IDLE_FREE_MS);}
function endSession(s){
  if(!s||s.dead)return;s.dead=true;
  try{if(s.proc){s.proc.onaudioprocess=null;s.proc.disconnect();}}catch(e){}
  try{if(s.src)s.src.disconnect();}catch(e){}
  try{if(s.stream)s.stream.getTracks().forEach(function(t){t.stop();});}catch(e){}
  try{if(s.ctx)s.ctx.close();}catch(e){}
  try{if(s.rec)s.rec.remove();}catch(e){}
  if(sess===s)sess=null;
  disarm();freeSoon();
}
function disarm(){armed=false;clearTimeout(armT);clearTimeout(armT2);document.body.classList.remove('lvoice');window.__stick=false;}
function arm(ms){
  armed=true;document.body.classList.add('lvoice');bubbleLive('Listening');
  clearTimeout(armT);clearTimeout(armT2);
  armT=setTimeout(function(){
    if(!armed)return;
    try{if(sess&&sess.rec)sess.rec.retrieveFinalResult();}catch(e){}
    armT2=setTimeout(function(){
      if(!armed)return;
      var s=sess;disarm();say('I heard nothing, '+nm()+'.');
      if(s&&!s.always)endSession(s);
    },900);
  },ms);
}
function match(text){
  var t=(' '+clean(text)+' ');
  if(!t.trim())return null;
  var order=['help','stop','sleep','wake','dial','atlas','note','exp','tip','lore','thx','hi'];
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
    case 'help':say('Here is what you can say, '+n+'.');setTimeout(help,900);break;
  }
}
function help(){
  if(document.querySelector('[data-lvhelp]'))return;
  if(comp()){say('You can say: go to sleep, wake up, what is the expedition, open the dialer, open the atlas, open the catalogue, tell me a tip, tell me something, hello, thank you, stop listening. English only for now.');return;}
  var L=[['go to sleep','wake up'],['what is the expedition'],['open the dialer','open the atlas','open the catalogue'],['tell me a tip','tell me something'],['hello','thank you','stop listening','what can I say']];
  var w=document.createElement('div');w.id='layWiz';w.setAttribute('data-lvhelp','1');
  var p=document.createElement('div');p.className='panel';
  p.innerHTML='<div class="kick al">WHAT YOU CAN SAY</div><div class="src">Press Alt+Shift+L, or say Hey Laylaps first if Always listening is on.</div>';
  var ul=document.createElement('ul');ul.style.cssText='margin:8px 0 0 18px;padding:0;font-size:14px;line-height:1.5';
  L.forEach(function(g){var li=document.createElement('li');li.textContent=g.join(' \u00b7 ');ul.appendChild(li);});p.appendChild(ul);
  var n=document.createElement('div');n.className='src';n.style.marginTop='8px';n.textContent='English only for now. Voice runs on your computer and nothing is recorded or sent.';p.appendChild(n);
  var bt=document.createElement('div');bt.className='btns';var b=document.createElement('button');b.className='btn';b.textContent='ACKNOWLEDGED';b.onclick=function(){window.layScan?layScan.close(w):w.remove();};bt.appendChild(b);p.appendChild(bt);w.appendChild(p);
  var show=function(){window.layScan?layScan.open(w):document.body.appendChild(w);};
  if(comp()&&window.fxAlert)window.fxAlert(show);else show();
}
function finish(s,txt,cmd){
  disarm();bubbleHeard(txt);
  setTimeout(function(){act(cmd);},900);
  if(!s.always)endSession(s);
}
function onResult(s,raw){
  raw=String(raw||'').trim();if(!raw||s.dead)return;
  var w=s.always?WAKE_RE.exec(raw):null;
  if(w){var rest=clean(raw.slice(w[0].length));var c=match(rest);if(c)finish(s,rest,c);else arm(LISTEN_MS);return;}
  if(!armed)return;
  var t=clean(raw);if(!t)return;
  var cmd=match(t);
  if(cmd)finish(s,t,cmd);
  else{disarm();say(rnd(['I did not catch that, '+nm()+'.','Say that again, '+nm()+'?']));if(!s.always)endSession(s);}
}
function onPartial(s,raw){
  if(!armed||s.dead)return;
  var t=String(raw||'').replace(/^(hey|okay)\s+(\[unk\]|lay laps?|lay lap)\s*/,'');t=clean(t);
  if(t)bubbleHeard(t);
}
async function startSession(always){
  var m=await ensureModel();
  var ok=await B.invoke('voice-mic');
  if(ok===false)throw new Error('nomic');
  var stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true}});
  var AC=window.AudioContext||window.webkitAudioContext;
  var ctx=new AC(),src=ctx.createMediaStreamSource(stream);
  var rec=new m.KaldiRecognizer(ctx.sampleRate,JSON.stringify(always?GRAM_ALW:GRAM_PTT));
  var s={always:always,stream:stream,ctx:ctx,src:src,rec:rec,proc:null,last:0,prev:null,dead:false};
  rec.on('partialresult',function(e){onPartial(s,e&&e.result&&e.result.partial);});
  rec.on('result',function(e){onResult(s,e&&e.result&&e.result.text);});
  var proc=ctx.createScriptProcessor(4096,1,1);s.proc=proc;
  proc.onaudioprocess=function(ev){
    if(s.dead)return;
    try{
      if(!always){rec.acceptWaveform(ev.inputBuffer);return;}
      /* always-on: only feed the recogniser while there is sound (plus a short tail), so silence costs almost nothing */
      var d=ev.inputBuffer.getChannelData(0),sum=0,i;for(i=0;i<d.length;i++)sum+=d[i]*d[i];
      var now=performance.now();if(Math.sqrt(sum/d.length)>THR)s.last=now;
      if(now-s.last<HANG_MS){if(s.prev){rec.acceptWaveformFloat(s.prev,ctx.sampleRate);s.prev=null;}rec.acceptWaveform(ev.inputBuffer);}
      else s.prev=new Float32Array(d);
    }catch(e){}
  };
  src.connect(proc);proc.connect(ctx.destination);
  return s;
}
function fail(e){
  var why=String(e&&e.message||e);
  if(sess)endSession(sess);disarm();
  if(why==='nomodel')say('My hearing module is not part of this build yet, '+nm()+'.');
  else if(why==='nomic'||/Permission|NotAllowed|NotFound/i.test(why))say('I cannot reach a microphone, '+nm()+'. Check the microphone is allowed for this app.');
  else say('My ears failed to start, '+nm()+'.');
}
async function listen(){
  if(starting||!comp())return;
  css();
  if(sess){if(sess.always)arm(LISTEN_MS);return;}
  starting=true;
  try{
    bubbleLive(model?'Listening':'Waking my ears');document.body.classList.add('lvoice');
    sess=await startSession(false);
    starting=false;arm(LISTEN_MS);
  }catch(e){starting=false;fail(e);}
}
async function startAlways(first){
  if(sess&&sess.always)return;
  if(starting||!comp())return;
  if(sess)endSession(sess);
  css();starting=true;
  try{
    sess=await startSession(true);starting=false;
    if(first)say('I am listening for Hey Laylaps, '+nm()+'. Nothing is recorded.');
  }catch(e){starting=false;lsSet(false);document.body.classList.remove('lvalways');fail(e);}
}
async function setAlways(v){
  v=!!v;lsSet(v);css();document.body.classList.toggle('lvalways',v);
  if(v)await startAlways(true);
  else{if(sess&&sess.always)endSession(sess);say('Always listening is off, '+nm()+'.');}
}
function always(){return lsGet();}
window.LAYVOICE={listen:listen,match:match,grammar:GRAM_PTT,setAlways:setAlways,always:always,help:help};
try{B.on('gs',function(a){if(a==='Alt+Shift+L')listen();});Promise.resolve(B.invoke('gs-register','Alt+Shift+L')).then(function(ok){var e=document.getElementById('stKey3');if(ok&&e){e.textContent='ON';e.className='ok';if(window.dfSummary)dfSummary();}}).catch(function(){});}catch(e){}
/* privacy: the always-on microphone only runs while Laylaps is visible on screen */
try{B.on('win-vis',function(vis){if(!lsGet())return;if(!vis){if(sess&&sess.always)endSession(sess);}else setTimeout(function(){startAlways(false);},400);});}catch(e){}
try{new MutationObserver(function(){if(!lsGet())return;if(!comp()&&sess&&sess.always)endSession(sess);}).observe(document.body,{attributes:true,attributeFilter:['class']});}catch(e){}
if(lsGet()){document.body.classList.add('lvalways');setTimeout(function(){css();startAlways(false);},4500);}
})();
