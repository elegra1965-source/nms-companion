/* Laylaps extras: knows when No Man's Sky is running, a box to type questions, spoken answers,
   portal addresses you copy, and starting with the computer. Everything stays on this computer. */
(function(){
'use strict';
var B=window.nmscBridge;if(!B||!B.gameRunning)return;
var get=function(k,d){return LS.get(k,d);},set=function(k,v){LS.set(k,v);};
function T2(s,v){try{if(window.NMSI)return NMSI.T(s,v);}catch(e){}return v?s.replace(/\{(\w+)\}/g,function(m,k){return v[k];}):s;}
function comp(){return document.body.classList.contains('comp');}
function say(s,v){if(!comp())return;try{window.__stick=false;var t=T2(s,Object.assign({n:LAY.nm()},v||{}));sentBubble('',t);}catch(e){}}

/* ---- game companion ---- */
var GAME='nmsc_game',LOG='nmsc_gamelog',game=false,polling=false;
function autoOn(){return get('nmsc_gameauto',true)!==false;}
function manual(){return get('nmsc_quiet',false)===true;}
function applyQuiet(){
  var q=manual()||(autoOn()&&game);if(q===!!window.__quiet)return;
  window.__quiet=q;document.body.classList.toggle('lquiet',q);
  try{if(window.lsSnd){if(q)lsSnd.stop();else lsSnd.start();}}catch(e){}
}
function dur(ms){var m=Math.max(1,Math.round(ms/6e4)),h=Math.floor(m/60);m%=60;return h?T2('{h} h {m} min',{h:h,m:m}):T2('{m} min',{m:m});}
async function poll(){
  if(polling)return;polling=true;
  try{
    var r=autoOn()?(await B.gameRunning())===true:false,now=Date.now(),rec=get(GAME,null);
    game=r;
    if(r){
      if(!rec||now-rec.last>18e4){rec={since:now,last:now,br:0};applyQuiet();try{if(LAY.asleep())LAY.wake();}catch(e){}setTimeout(function(){say("No Man's Sky is running, {n}. I will keep quiet. Good hunting.");},1200);}
      rec.last=now;
      var br=Math.floor((now-rec.since)/72e5);
      if(br>rec.br){rec.br=br;say('{t} in the cockpit, {n}. Stretch your legs.',{t:dur(br*72e5)});}
      set(GAME,rec);
    }else if(rec&&now-rec.last>18e4){set(GAME,null); /* stale: the app was closed when the game ended */
    }else if(rec){
      set(GAME,null);
      var ms=rec.last-rec.since;applyQuiet();
      if(ms>=3e5&&autoOn()){
        var log=(get(LOG,[])||[]).filter(function(x){return now-x.end<6048e5;});log.push({end:now,ms:ms});set(LOG,log.slice(-60));
        var week=log.reduce(function(a,x){return a+x.ms;},0);
        if(log.length>1)say('Welcome back, {n}. {t} out there this time, {w} this week.',{t:dur(ms),w:dur(week)});
        else say('Welcome back, {n}. You were out there for {t}.',{t:dur(ms)});
      }
    }
    applyQuiet();
  }catch(e){}finally{polling=false;}
}
function toggleQuiet(){set('nmsc_quiet',!manual());applyQuiet();say(manual()?'Quiet mode on, {n}. Alerts and reminders only.':'Quiet mode off, {n}.');}
function toggleAuto(){set('nmsc_gameauto',!autoOn());if(!autoOn()){game=false;set(GAME,null);}applyQuiet();poll();}

/* ---- spoken answers (the computer's own voices, only ones that work offline) ---- */
var seq=0,spT=0;
function speakOn(){return get('nmsc_speak',false)===true;}
function voiceFor(){
  try{var l=(window.NMSI&&NMSI.lang())||'en',b=l.split('-')[0],all=speechSynthesis.getVoices().filter(function(v){return v.localService&&v.lang.replace('_','-').toLowerCase().indexOf(b)===0;});
    return all.filter(function(v){return v.lang.replace('_','-').toLowerCase()===l.toLowerCase();})[0]||all[0]||null;}catch(e){return null;}
}
function hush(){seq++;window.__speaking=false;clearTimeout(spT);try{speechSynthesis.cancel();}catch(e){}}
function speak(t){
  if(!speakOn()||!window.speechSynthesis)return;var v=voiceFor();if(!v)return;
  hush();var my=seq,u=new SpeechSynthesisUtterance(String(t).slice(0,600));u.voice=v;u.lang=v.lang;u.pitch=.8;
  var done=function(){if(my!==seq)return;clearTimeout(spT);spT=setTimeout(function(){if(my===seq)window.__speaking=false;},400);};
  u.onend=u.onerror=done;window.__speaking=true;spT=setTimeout(done,4000+u.text.length*120);
  speechSynthesis.speak(u);
}
window.LAYSPEAK=speak;
function toggleSpeak(){
  set('nmsc_speak',!speakOn());
  if(!speakOn()){hush();return;}
  setTimeout(function(){
    if(!voiceFor()){say('Your computer has no offline voice for this language, {n}. I will keep writing.');return;}
    var t=T2('I will speak my answers, {n}.',{n:LAY.nm()});say('I will speak my answers, {n}.');speak(t);
  },300);
}
try{speechSynthesis.getVoices();}catch(e){}
document.addEventListener('click',function(e){if(e.target.closest&&e.target.closest('#bub'))hush();},true);

/* ---- small cards under Laylaps: ask box and portal address ---- */
var card=null,cardT=0;
function css(){
  if(document.getElementById('lxCss'))return;var s=document.createElement('style');s.id='lxCss';
  s.textContent='#lcard{position:absolute;left:50%;top:6px;width:272px;margin-left:-136px;z-index:7;-webkit-app-region:no-drag;app-region:no-drag;background:rgba(4,16,26,.96);border:1px solid rgba(0,229,255,.42);box-shadow:0 0 18px rgba(0,229,255,.25);padding:9px;box-sizing:border-box;color:#cfeaf2;font-size:13px}'+
  'body.bubbelow #lcard{top:auto;bottom:6px}'+
  '#lcard .k{font:600 10px/1.2 Orbitron,Rajdhani,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#59e3ff;margin-bottom:7px}'+
  '#lcard input{width:100%;box-sizing:border-box;background:#06121c;border:1px solid rgba(0,229,255,.35);color:#eaf8ff;padding:8px;font-size:13px;outline:0}'+
  '#lcard .r{display:flex;gap:6px;margin-top:7px}'+
  '#lcard button{flex:1;background:none;border:1px solid rgba(0,229,255,.45);color:#eaf8ff;padding:8px 4px;font:600 10px/1 Orbitron,Rajdhani,sans-serif;letter-spacing:.12em;text-transform:uppercase;cursor:pointer}'+
  '#lcard button:hover,#lcard button:focus-visible{background:rgba(0,229,255,.14)}'+
  '#lcard .g{display:grid;grid-template-columns:repeat(12,1fr);gap:2px}#lcard .g img{width:100%;height:auto}'+
  '#lcard .h{font:700 14px Orbitron,sans-serif;letter-spacing:.14em;text-align:center;margin-top:6px;color:#fff}';
  document.head.appendChild(s);
}
function closeCard(){
  clearTimeout(cardT);if(!card)return;card.remove();card=null;window.__cardOpen=false;window.__bubMax=0;
  if(window.compGrow&&$('#bub').hidden)window.compGrow(false);
}
async function openCard(build){
  closeCard();try{window.__qClose&&window.__qClose(true);}catch(e){}
  var b=$('#bub');if(!b.hidden){b.hidden=true;window.__stick=false;}
  css();var c=document.createElement('div');c.id='lcard';c.setAttribute('role','dialog');build(c);
  /* measure first: some languages need more lines */
  var at=$('#qm');c.style.visibility='hidden';at.parentNode.insertBefore(c,at);var h=c.offsetHeight+10;
  card=c;window.__cardOpen=true;window.__bubH=h;window.__bubMax=h;
  if(window.compGrow)await window.compGrow(true);
  if(card!==c){c.remove();return;}c.style.visibility='';
}
function el(tag,cls,text){var d=document.createElement(tag);if(cls)d.className=cls;if(text!=null)d.textContent=text;return d;}
function ask(){
  if(!comp()){tab('atlas');var a=$('#aIn');if(a)a.focus();return;}
  openCard(function(c){
    c.appendChild(el('div','k',T2('Ask Laylaps')));
    var i=el('input');i.type='text';i.maxLength=200;i.placeholder=T2('Type a question or a command');i.setAttribute('aria-label',T2('Ask Laylaps'));c.appendChild(i);
    var r=el('div','r'),go=el('button',null,T2('ASK')),no=el('button',null,T2('CLOSE'));r.appendChild(go);r.appendChild(no);c.appendChild(r);
    var send=function(){var v=i.value.trim();if(!v)return;closeCard();setTimeout(function(){
      var cmd=window.LAYVOICE&&LAYVOICE.match(v);if(cmd)LAYVOICE.run(cmd);else if(window.__layAsk)window.__layAsk(v);},250);};
    go.onclick=send;no.onclick=closeCard;i.onkeydown=function(e){if(e.key==='Enter')send();else if(e.key==='Escape')closeCard();};
    setTimeout(function(){i.focus();},350);
  });
}
window.addEventListener('blur',function(){var i=card&&card.querySelector('input');if(i&&!i.value)closeCard();});

/* ---- portal addresses you copy (off until switched on) ---- */
var CL='nmsc_clip',seen=null;
function clipOn(){return get(CL,false)===true;}
function showAddr(hex){
  openCard(function(c){
    c.appendChild(el('div','k',T2('Portal address spotted')));
    var g=el('div','g');hex.split('').forEach(function(h){var im=new Image();im.src=A.g[h];im.alt='Glyph '+h;g.appendChild(im);});c.appendChild(g);
    c.appendChild(el('div','h',hex));
    var r=el('div','r'),go=el('button',null,T2('DIAL IT')),no=el('button',null,T2('CLOSE'));r.appendChild(go);r.appendChild(no);c.appendChild(r);
    go.onclick=function(){closeCard();dial(hex);};no.onclick=closeCard;
  });
  cardT=setTimeout(closeCard,25000);
}
async function clipPoll(){
  if(!clipOn()||!comp())return;
  try{var h=await B.clipPortal();if(seen===null){seen=h;return;}if(h===seen)return;seen=h;if(h&&!card)showAddr(h);}catch(e){}
}
function toggleClip(){
  set(CL,!clipOn());seen=null;
  if(clipOn()){clipPoll();say('Copy a portal address anywhere, {n}, and I will show you its glyphs.');}else closeCard();
}
function dial(hex){set('nmsc_dialpend',hex);if(comp()&&window.__openView)window.__openView('dial');setTimeout(applyDial,700);}
function applyDial(){var h=get('nmsc_dialpend',null);if(!h||comp())return;set('nmsc_dialpend',null);try{tab('dial');setAddr(h);}catch(e){}}

/* ---- start with the computer ---- */
var startOn=false,startOk=false;
function readStart(){B.startupGet().then(function(v){startOk=v!==null;startOn=v===true;paint();}).catch(function(){});}
function toggleStart(){B.startupSet(!startOn).then(function(v){startOn=v===true;paint();}).catch(function(){});}

/* ---- the switches in the full window ---- */
var SW=[['layGame',autoOn,toggleAuto],['layQuiet',manual,toggleQuiet],['laySpeak',speakOn,toggleSpeak],['layClip',clipOn,toggleClip],
  ['layStart',function(){return startOn;},toggleStart],['layHum',function(){return get('nmsc_lhum',false)===true;},function(){set('nmsc_lhum',!(get('nmsc_lhum',false)===true));try{lsSnd.stop();if(!window.__quiet)lsSnd.start();}catch(e){}}]];
function paint(){SW.forEach(function(x){var e=document.getElementById(x[0]);if(e)e.setAttribute('aria-checked',!!x[1]());});}
SW.forEach(function(x){var e=document.getElementById(x[0]);if(!e)return;e.setAttribute('role','switch');e.tabIndex=0;
  var go=function(){x[2]();paint();};e.onclick=go;e.onkeydown=function(k){if(k.key===' '||k.key==='Enter'){k.preventDefault();go();}};});

window.LAYX={ask:ask,closeCard:closeCard,quiet:toggleQuiet,isManual:manual,auto:toggleAuto,autoOn:autoOn,speak:toggleSpeak,speakOn:speakOn,clip:toggleClip,clipOn:clipOn,start:toggleStart,startOn:function(){return startOn;},poll:poll,paint:paint,clipPoll:clipPoll,hush:hush};
applyQuiet();paint();readStart();applyDial();
setTimeout(poll,4000);setInterval(poll,20000);setInterval(clipPoll,1500);
})();
