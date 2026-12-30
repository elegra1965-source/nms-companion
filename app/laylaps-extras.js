/* Laylaps extras: knows when No Man's Sky is running, a box to type questions, spoken answers,
   portal addresses you copy, and starting with the computer. Everything stays on this computer. */
(function(){
'use strict';
var B=window.nmscBridge;if(!B||!B.gameRunning)return;
var get=function(k,d){return LS.get(k,d);},set=function(k,v){LS.set(k,v);};
function T2(s,v){try{if(window.NMSI)return NMSI.T(s,v);}catch(e){}return v?s.replace(/\{(\w+)\}/g,function(m,k){return v[k];}):s;}
function comp(){return document.body.classList.contains('comp');}
function say(s,v){if(!comp())return;try{window.__stick=false;var t=T2(s,Object.assign({n:LAY.nm()},v||{}));sentBubble('',t);clipText(t);speak(t);}catch(e){}}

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
/* out of the way while playing: glide to a corner of the screen he is on, and back again afterwards */
function corner(){return get('nmsc_corner','tr');}
function spotFor(b,area,c){var m=6;return {x:c.charAt(1)==='l'?area.x+m:area.x+area.width-b.width-m,y:c.charAt(0)==='t'?area.y+m:area.y+area.height-b.height-m,width:b.width,height:b.height};}
async function glide(from,to){
  var t0=performance.now(),dur=900;
  await new Promise(function(done){var step=async function(){var k=Math.min(1,(performance.now()-t0)/dur),e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;
    var nb={x:Math.round(from.x+(to.x-from.x)*e),y:Math.round(from.y+(to.y-from.y)*e),width:from.width,height:from.height};
    try{await desktop.window.setBounds(nb);if(window.compSet)window.compSet(nb);}catch(x){done();return;}if(k>=1)done();else setTimeout(step,30);};step();});
  try{L3D&&L3D.aim(to.x+to.width/2<(screen.availLeft||0)+screen.availWidth/2?1:-1);}catch(e){}
}
async function settle(){
  /* close anything open first, so it is him being moved and not a speech bubble */
  try{window.__qClose&&window.__qClose(true);}catch(e){}closeCard();var bub=$('#bub');if(!bub.hidden){bub.hidden=true;window.__stick=false;}
  if(window.compGrow)await window.compGrow(false);
  return desktop.window.getBounds();
}
async function toCorner(){
  var c=corner();if(!comp()||c==='stay')return null;
  try{var b=await settle(),areas=await desktop.window.getAreas(),cx=b.x+b.width/2,cy=b.y+b.height/2;
    var area=areas.filter(function(r){return cx>=r.x&&cx<r.x+r.width&&cy>=r.y&&cy<r.y+r.height;})[0]||areas[0];
    var to=spotFor(b,area,c);await glide(b,to);return {from:{x:b.x,y:b.y},to:{x:to.x,y:to.y}};}catch(e){return null;}
}
async function goHome(move){
  if(!move||!comp())return;
  try{var b=await settle();if(Math.abs(b.x-move.to.x)>40||Math.abs(b.y-move.to.y)>40)return; /* you moved him: he stays */
    await glide(b,{x:move.from.x,y:move.from.y,width:b.width,height:b.height});}catch(e){}
}
async function setCorner(c){
  set('nmsc_corner',c);var rec=get(GAME,null);if(!game||!rec)return;
  if(c==='stay'){await goHome(rec.move);rec.move=null;}else{var mv=await toCorner();if(mv)rec.move={from:rec.move?rec.move.from:mv.from,to:mv.to};}
  set(GAME,rec);
}
async function poll(){
  if(polling)return;polling=true;
  try{
    var r=autoOn()?(await B.gameRunning())===true:false,now=Date.now(),rec=get(GAME,null);
    game=r;window.__inGame=r;
    if(r){
      if(!rec||now-rec.last>18e4){rec={since:now,last:now,br:0};applyQuiet();try{if(LAY.asleep())LAY.wake();}catch(e){}try{if(LAY.asleep())LAY.wake();}catch(e){}rec.move=await toCorner();set(GAME,rec);say("No Man's Sky is running, {n}. I will keep quiet. Good hunting.");}
      rec.last=now;
      var br=Math.floor((now-rec.since)/72e5);
      if(br>rec.br){rec.br=br;say('{t} in the cockpit, {n}. Stretch your legs.',{t:dur(br*72e5)});}
      set(GAME,rec);
    }else if(rec&&now-rec.last>18e4){set(GAME,null); /* stale: the app was closed when the game ended */
    }else if(rec){
      set(GAME,null);
      var ms=rec.last-rec.since;applyQuiet();await goHome(rec.move);
      if(ms>=3e5&&autoOn()){
        var log=(get(LOG,[])||[]).filter(function(x){return now-x.end<6048e5;});log.push({end:now,ms:ms});set(LOG,log.slice(-60));
        var mem=get('nmsc_mem',{})||{};if(!mem.longest||ms>mem.longest.ms){mem.longest={end:now,ms:ms};set('nmsc_mem',mem);}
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

/* ---- spoken answers: his own computer voice (made on this computer), or the computer's offline voice ---- */
var STYLES=[['off','No voice (text only)'],['retro','Retro computer'],['shipai','Ship AI'],['droid','Droid'],['sentinel','Sentinel'],['ship','Ship computer'],['atlas','Atlas (British voice)'],['system',"My computer's voice"]]; /* the in-game suit voice test option is not listed in builds shared with testers (its clips are not in the repo) */
var seq=0,spT=0,ac=null,src=null,ownLJ=false,ownK=false,getting=false,gettingAt=false,dlPct=0;
function rdy(){return style()==='atlas'?ownK:ownLJ;}
function big(){return style()==='atlas';}
function speakOn(){return get('nmsc_speak',false)===true&&style()!=='off';}
function style(){var v=get('nmsc_voice','retro');return STYLES.some(function(x){return x[0]===v;})?v:'retro';}
/* his own voice speaks English; other languages use the computer's voice (answers from the wiki are always English) */
function english(t){var l=(window.NMSI&&NMSI.lang())||'en';return l==='en'||/No Man's Sky Wiki/.test(t||'');}
function ownFits(){return style()!=='system'&&english('');}
function voiceFor(){
  try{var l=(window.NMSI&&NMSI.lang())||'en',b=l.split('-')[0],all=speechSynthesis.getVoices().filter(function(v){return v.localService&&v.lang.replace('_','-').toLowerCase().indexOf(b)===0;});
    return all.filter(function(v){return v.lang.replace('_','-').toLowerCase()===l.toLowerCase();})[0]||all[0]||null;}catch(e){return null;}
}
function hush(){seq++;window.__speaking=false;clearTimeout(spT);try{speechSynthesis.cancel();}catch(e){}try{src&&src.stop();}catch(e){}src=null;}
function finished(my){if(my!==seq)return;clearTimeout(spT);spT=setTimeout(function(){if(my===seq)window.__speaking=false;},400);}
function systemSpeak(t,my){
  var v=window.speechSynthesis&&voiceFor();if(!v){finished(my);return;}
  var u=new SpeechSynthesisUtterance(t);u.voice=v;u.lang=v.lang;u.pitch=.8;u.onend=u.onerror=function(){finished(my);};
  spT=setTimeout(function(){finished(my);},4000+t.length*120);speechSynthesis.speak(u);
}
async function ownSpeak(t,my){
  var r=null;try{r=await B.sayText({text:t,style:style()==='suit'?'retro':style()});}catch(e){}
  if(my!==seq)return;
  if(!r||!r.samples){systemSpeak(t,my);return;}
  var wait=Math.max(0,(window.__beepEnd||0)-Date.now()); /* his beep first, then the words */
  if(wait)await new Promise(function(o){setTimeout(o,Math.min(wait,2500));});
  if(my!==seq)return;
  try{
    ac=ac||new (window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')await ac.resume();
    var buf=ac.createBuffer(1,r.samples.length,r.rate);buf.getChannelData(0).set(r.samples);
    src=ac.createBufferSource();src.buffer=buf;src.connect(ac.destination);src.onended=function(){finished(my);};
    spT=setTimeout(function(){finished(my);},2000+r.samples.length/r.rate*1000);src.start();
  }catch(e){systemSpeak(t,my);}
}
/* TEST BUILD (git-ignored files): pre-made suit-voice lines from app/suitvoice/gen/, listed in manifest.js. Anything not listed falls back to Retro. */
var genAu=null;
function genPlay(f){try{hush();window.__speaking=true;if(genAu)genAu.pause();genAu=new Audio('suitvoice/gen/'+f);genAu.volume=.85;genAu.onended=genAu.onerror=function(){window.__speaking=false;};genAu.play().catch(function(){window.__speaking=false;});return true;}catch(e){return false;}}
try{var gs=document.createElement('script');gs.src='suitvoice/gen/manifest.js';gs.onerror=function(){};document.head.appendChild(gs);}catch(e){}
function speak(t){
  if(!speakOn())return;
  if(window.__decoding&&!window.__spkNow){window.__pend=function(){window.__spkNow=1;try{speak(t);}finally{window.__spkNow=0;}};return;} /* wait until the bubble text has finished deciphering */
  if(style()==='suit'&&Date.now()-(window.__clipAt||0)<2500)return; /* a real clip is covering this moment */t=String(t||'').slice(0,600);if(!t)return;
  if(style()==='suit'&&window.LAYGEN&&window.LAYGEN[t]&&genPlay(window.LAYGEN[t]))return; /* test build: a pre-made suit-voice line, otherwise Retro below */
  hush();var my=seq;window.__speaking=true;
  if(rdy()&&style()!=='system'&&english(t)&&B.sayText)ownSpeak(t,my);else systemSpeak(t,my);
}
window.LAYSPEAK=speak;
/* In-game suit voice (local testing only, clips are not in git): real recordings from app/suitvoice/, one clip at the right moment. */
var CLIPS={wake:'user_initialisation_sequence_complete',sleep:'technology_offline',first:'commencing_atlas_system_suit_initialisation',back:'base_computer_online',hit:'damage_sustained',newexp:'alert_navigational_data',expend:'warning1',upd:'new_technology_discovered',cupd:'component_repaired','break':'life_support_power_low',storm:'weather_warning_incoming_storm',clear:'weather_update_storm_clearing',heat:'extreme_heat_damage_detected',cold:'extreme_cold_damage_detected',tox:'extreme_toxicity_detected',rad:'extreme_radiation_detected',hazard:'extreme_hazard_planet',portal:'warp_engaged',timer:'objective_complete',cat:['discovery_uploaded1','discovery_uploaded2','discovery_uploaded3','discovery_uploaded4']};
var clipHave=false,clipAu=null;
function clipProbe(){try{var a=new Audio();a.preload='metadata';a.onloadedmetadata=function(){clipHave=true;if(!STYLES.some(function(x){return x[0]==='suit';})){STYLES.push(['suit','In-game suit voice']);try{paint();}catch(e){}}};a.onerror=function(){};a.src='suitvoice/warning1.mp3';}catch(e){}}
function clip(k){
  if(style()!=='suit'||!speakOn())return;var f=CLIPS[k];if(!f)return;window.__clipAt=Date.now();if(Array.isArray(f))f=f[Math.random()*f.length|0];
  var wait=Math.max(0,Math.min(2500,(window.__beepEnd||0)-Date.now())); /* his beep first, then the clip */
  setTimeout(function(){try{if(clipAu)clipAu.pause();clipAu=new Audio('suitvoice/'+f+'.mp3');clipAu.volume=.8;clipAu.play().catch(function(){});}catch(e){}},wait);
}
function clipText(t){t=String(t||'');
  if(/^Welcome back/.test(t))clip('back');else if(/in the cockpit/.test(t))clip('break');else if(/^Greetings, Traveller/.test(t))clip('first');else if(/^Please stop/.test(t))clip('hit');}
window.LAYCLIP=clip;window.LAYCLIPTXT=function(title,body){clipText(body);};
clipProbe();
function sample(){say('This is how I sound, {n}.');}
async function getVoice(){
  var at=big();if(rdy()||getting||!(at?B.kokGet:B.sayGet))return;getting=true;gettingAt=at;dlPct=0;paint();
  say(at?'I am downloading my voice, {n}. About 350 MB, one time.':'I am downloading my voice, {n}. About 65 MB, one time.');
  try{var ok=(await (at?B.kokGet():B.sayGet()))===true;if(at)ownK=ok;else ownLJ=ok;}catch(e){if(at)ownK=false;else ownLJ=false;}
  getting=false;paint();try{window.__voiceDlEnd&&window.__voiceDlEnd();}catch(e){}
  if(rdy()){set('nmsc_speak',true);paint();sample();}else say('My voice did not download. I will use your computer\'s voice.');
}
if(B.on)B.on('say-dl',function(d){var e=document.getElementById('layVoiceGet');if(d&&d.pct!=null)dlPct=d.pct;if(e&&d&&d.pct!=null)e.textContent=T2('Downloading my voice ({p}%)',{p:d.pct});});
/* ask before the download */
function offerVoice(){
  if(rdy()||getting)return;
  if(!comp()){paint();return;} /* the full window has its own button, with the size on it */
  openCard(function(c){
    c.appendChild(el('div','k',T2('My own voice')));
    c.appendChild(el('div','n',T2(big()?'To speak in my own voice, {n}, I need a download. About 350 MB, one time.':'To speak in my own voice, {n}, I need a download. About 65 MB, one time.',{n:LAY.nm()})));
    var r=el('div','r'),go=el('button',null,T2('DOWNLOAD')),no=el('button',null,T2('NOT NOW'));r.appendChild(go);r.appendChild(no);c.appendChild(r);
    go.onclick=function(){closeCard();getVoice();};no.onclick=function(){closeCard();sample();};
  });
}
function toggleSpeak(){
  var was=speakOn();if(!was&&style()==='off')set('nmsc_voice','retro');
  set('nmsc_speak',!was);
  if(!speakOn()){hush();return;}
  setTimeout(function(){
    if(ownFits()&&!rdy()){offerVoice();return;}
    if(!(rdy()&&ownFits())&&!voiceFor()){say('Your computer has no offline voice for this language, {n}. I will keep writing.');return;}
    say('I will speak my answers, {n}.');
  },300);
}
function setStyle(v){
  set('nmsc_voice',v);set('nmsc_speak',v!=='off');paint();
  if(v==='off'){hush();return;}
  setTimeout(function(){if(ownFits()&&!rdy())offerVoice();else sample();},300);
}
var ownReady=B.sayStatus?B.sayStatus().then(function(v){ownLJ=v===true;paint();}).catch(function(){}):Promise.resolve();
if(B.kokStatus)B.kokStatus().then(function(v){ownK=v===true;paint();}).catch(function(){});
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
  '#lcard .g{display:grid;grid-template-columns:repeat(12,1fr);gap:2px}#lcard .g img{width:100%;height:auto;aspect-ratio:1}'+
  '#lcard .n{font-size:11px;line-height:1.3;text-align:center;margin-top:5px;color:#9fd6e6}'+
  '#lcard .h{font:700 14px Orbitron,sans-serif;letter-spacing:.14em;text-align:center;margin-top:6px;color:#fff}';
  document.head.appendChild(s);
}
function closeCard(){
  clearTimeout(cardT);if(!card)return;card.remove();card=null;window.__cardOpen=false;window.__bubMax=0;
  if(window.compGrow&&$('#bub').hidden)window.compGrow(false);
}
async function openCard(build){
  closeCard();try{window.__qClose&&window.__qClose(true);}catch(e){}
  try{clearInterval(typT);clearTimeout(bubT);}catch(e){} /* the old bubble must not shrink the window later */
  var b=$('#bub');if(!b.hidden){b.hidden=true;window.__stick=false;}
  css();var c=document.createElement('div');c.id='lcard';c.setAttribute('role','dialog');build(c);
  /* measure first: some languages need more lines */
  var at=$('#qm');c.style.visibility='hidden';at.parentNode.insertBefore(c,at);var h=c.offsetHeight+10;
  card=c;window.__cardOpen=true;window.__bubH=h;window.__bubMax=h;window.__panelW=284;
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
var CL='nmsc_clip',seen=null,seenImg=null,reading=false,ticks=0;
function clipOn(){return get(CL,false)===true;}
function showAddr(hex,pic,title,gal,line,extra){
  var gn=gal!=null&&GN[gal]?(+gal+1)+' · '+GN[gal]:'';
  openCard(function(c){
    c.appendChild(el('div','k',title||T2('Portal address spotted')));
    if(line){var say=el('div','n',line);say.style.cssText='font-size:13px;color:#fff;margin:0 0 8px';c.appendChild(say);}
    if(pic){var p=new Image();p.src=pic.crop;p.alt=T2('Your picture');p.style.cssText='display:block;width:100%;height:auto;margin-bottom:5px';p.style.aspectRatio=pic.ratio;c.appendChild(p);}
    var g=el('div','g');hex.split('').forEach(function(h){var im=new Image();im.src=A.g[h];im.alt='Glyph '+h;g.appendChild(im);});c.appendChild(g);
    c.appendChild(el('div','h',hex));
    if(gn)c.appendChild(el('div','n',gn));
    (extra||[]).forEach(function(t){var d=el('div','n',t);d.style.color='#eaf8ff';c.appendChild(d);});
    if(pic){c.appendChild(el('div','n',pic.gal>=0?T2('Galaxy read from the picture: {g}.',{g:(pic.gal+1)+' · '+GN[pic.gal]}):T2('No galaxy name found in the picture.')));
      c.appendChild(el('div','n',T2('Check the glyphs against your picture. Small pictures can fool me.')));}
    var r=el('div','r'),go=el('button',null,T2('DIAL IT')),no=el('button',null,T2('CLOSE'));r.appendChild(go);r.appendChild(no);c.appendChild(r);
    go.onclick=function(){closeCard();if(pic&&pic.gal>=0)set('nmsc_gal',pic.gal);else if(gn)set('nmsc_gal',+gal);dial(hex);};no.onclick=closeCard;
  });
  cardT=setTimeout(closeCard,pic?60000:line?45000:25000);
}
/* Small glyphs (a snip of the corner of a screenshot) fool the main reader. Each one is checked again at its
   real size against softened copies of the 16 glyphs. */
var TPL=null;
function canv(w,h){var c=document.createElement('canvas');c.width=Math.max(1,w);c.height=Math.max(1,h);return c;}
function grey(c){var d=c.getContext('2d').getImageData(0,0,c.width,c.height).data,o={w:c.width,h:c.height,a:new Float32Array(c.width*c.height)};for(var i=0;i<o.a.length;i++)o.a[i]=.299*d[i*4]+.587*d[i*4+1]+.114*d[i*4+2];return o;}
function cut(g,x,y,w,h){var o={w:w,h:h,a:new Float32Array(w*h)};for(var j=0;j<h;j++)for(var i=0;i<w;i++)o.a[j*w+i]=g.a[(y+j)*g.w+x+i];return o;}
function tight(g,t){var x0=g.w,y0=g.h,x1=-1,y1=-1;for(var y=0;y<g.h;y++)for(var x=0;x<g.w;x++)if(g.a[y*g.w+x]>t){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;}return x1<0?null:cut(g,x0,y0,x1-x0+1,y1-y0+1);}
/* shrink by averaging whole areas, stretch by blending neighbours */
function line(n,m){var out=[],k=n/m,i,j;for(i=0;i<m;i++){var p=[];if(k>1){var lo=i*k,hi=lo+k;for(j=Math.floor(lo);j<Math.min(n,Math.ceil(hi));j++)p.push([j,(Math.min(hi,j+1)-Math.max(lo,j))/k]);}else{var c=Math.max(0,Math.min(n-1,(i+.5)*k-.5)),f=Math.floor(c),t=c-f;p.push([f,1-t]);if(t>0)p.push([f+1,t]);}out.push(p);}return out;}
function size(g,w,h){var X=line(g.w,w),Y=line(g.h,h),o={w:w,h:h,a:new Float32Array(w*h)};for(var y=0;y<h;y++)for(var x=0;x<w;x++){var v=0;Y[y].forEach(function(q){X[x].forEach(function(p){v+=g.a[q[0]*g.w+p[0]]*p[1]*q[1];});});o.a[y*w+x]=v;}return o;}
function soft(g,sg){var r=Math.ceil(sg*3),k=[],sum=0,i;for(i=-r;i<=r;i++){var v=Math.exp(-i*i/(2*sg*sg));k.push(v);sum+=v;}
  var pass=function(src,dx,dy){var o={w:src.w,h:src.h,a:new Float32Array(src.a.length)};for(var y=0;y<src.h;y++)for(var x=0;x<src.w;x++){var s=0;for(var n=-r;n<=r;n++){var xx=Math.max(0,Math.min(src.w-1,x+n*dx)),yy=Math.max(0,Math.min(src.h-1,y+n*dy));s+=src.a[yy*src.w+xx]*k[n+r];}o.a[y*src.w+x]=s/sum;}return o;};
  return pass(pass(g,1,0),0,1);}
function unit(g){var v=size(g,24,24).a,m=0,n=0,i;for(i=0;i<v.length;i++)m+=v[i];m/=v.length;for(i=0;i<v.length;i++){v[i]-=m;n+=v[i]*v[i];}n=Math.sqrt(n)||1;for(i=0;i<v.length;i++)v[i]/=n;return v;}
async function templates(){
  if(TPL)return TPL;var out=[];
  for(var i=0;i<16;i++){var k='0123456789ABCDEF'[i],im=new Image();im.src=A.g[k];await im.decode();
    var c=canv(im.naturalWidth,im.naturalHeight),x=c.getContext('2d');x.fillStyle='#000';x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0);
    out.push({k:k,g:tight(grey(c),60)});}
  TPL=out;return out;
}
async function smallRead(im,boxes,scale){
  var tpl=await templates(),W=im.naturalWidth,H=im.naturalHeight;
  var full=canv(W,H);full.getContext('2d').drawImage(im,0,0);
  var nb=boxes.map(function(q){return [q[0]/scale,q[1]/scale,q[2]/scale,q[3]/scale];}).sort(function(a,b){return a[0]-b[0];});
  /* the middle top and bottom of the row: text under the glyphs must not stretch it */
  var mid=function(k){return nb.map(function(b){return b[k];}).sort(function(a,b){return a-b;})[6];};
  /* the glyphs are evenly spaced: a box that came out as a speck (scenery behind the row) is put back where it belongs */
  var wd=nb.map(function(b){return b[2]-b[0];}).sort(function(a,b){return a-b;})[6],ok=[];
  nb.forEach(function(b,n){if(b[2]-b[0]>wd*.55)ok.push([n,(b[0]+b[2])/2]);});
  if(ok.length<8)return null;
  var mn=0,mc=0;ok.forEach(function(q){mn+=q[0];mc+=q[1];});mn/=ok.length;mc/=ok.length;var a1=0,a2=0;ok.forEach(function(q){a1+=(q[0]-mn)*(q[1]-mc);a2+=(q[0]-mn)*(q[0]-mn);});var step=a1/a2;
  nb=nb.map(function(b,n){if(b[2]-b[0]>wd*.55)return b;var c=mc+step*(n-mn);return [c-wd/2-1,mid(1),c+wd/2+1,mid(3)];});
  var pad=Math.max(1,Math.round((mid(3)-mid(1))*.12));
  var rx=Math.max(0,Math.floor(nb[0][0])-2),ry=Math.max(0,Math.floor(mid(1))-pad);
  var rw=Math.min(W,Math.ceil(nb[11][2])+2)-rx,rh=Math.min(H,Math.ceil(mid(3))+pad)-ry;
  var part=canv(rw,rh);part.getContext('2d').drawImage(full,rx,ry,rw,rh,0,0,rw,rh);
  var row=grey(part),srt=Array.from(row.a).sort(function(a,b){return a-b;}),bg=srt[srt.length>>1],top=srt[Math.floor(srt.length*.995)],i;
  if(top-bg<=40)return null;
  for(i=0;i<row.a.length;i++)row.a[i]=Math.max(0,Math.min(1,(row.a[i]-bg)/(top-bg)))*255;
  var hex='';
  for(i=0;i<12;i++){
    /* a few slightly different cuts round each glyph vote together: one pixel matters at this size */
    var total={},done=0;
    [[0,1,0],[0,0,0],[1,1,0],[0,1,1],[1,0,1]].forEach(function(v){
      var x0=Math.max(0,Math.round(nb[i][0]-rx)-v[0]),x1=Math.min(rw,Math.round(nb[i][2]-rx)+v[1]),y0=v[2];
      var cell=tight(cut(row,x0,y0,x1-x0,rh-2*y0),60);if(!cell)return;done++;
      var cv=unit(cell),score={};
      tpl.forEach(function(t){var small=size(t.g,cell.w,cell.h),bend=Math.abs(Math.log((t.g.w/t.g.h)/(cell.w/cell.h)))*.25;
        [.36,.6,.9].forEach(function(sg){var tv=unit(soft(small,sg)),sc=-bend,j;for(j=0;j<cv.length;j++)sc+=cv[j]*tv[j];if(score[t.k]==null||sc>score[t.k])score[t.k]=sc;});});
      for(var k in score)total[k]=(total[k]||0)+score[k];
    });
    if(!done)return null;
    hex+=Object.keys(total).sort(function(a,b){return total[b]-total[a];})[0];
  }
  return hex;
}

/* a real address picture is a tidy row (or two) of 12 similar, evenly spaced symbols. Text and charts are not. */
function glyphShape(r){
  var bx=r&&r.boxes;if(!bx||bx.length!==12)return false;
  var hs=bx.map(function(q){return q[3]-q[1];}).slice().sort(function(a,b){return a-b;}),mh=hs[6]||1;
  for(var i=0;i<12;i++){var w=bx[i][2]-bx[i][0],h=bx[i][3]-bx[i][1];if(h<mh*.6||h>mh*1.5||w<mh*.35||w>mh*1.6)return false;}
  var cs=bx.map(function(q){return{x:(q[0]+q[2])/2,y:(q[1]+q[3])/2};}).sort(function(a,b){return a.y-b.y;});
  var rows=[[cs[0]]];for(i=1;i<12;i++){if(cs[i].y-cs[i-1].y>mh*.8)rows.push([]);rows[rows.length-1].push(cs[i]);}
  if(rows.length>2)return false;
  for(var k=0;k<rows.length;k++){var rw=rows[k].sort(function(a,b){return a.x-b.x;});if(rw.length<2)return false;
    var d=[];for(i=1;i<rw.length;i++)d.push(rw[i].x-rw[i-1].x);var m=d.reduce(function(a,b){return a+b;},0)/d.length;
    var v=Math.sqrt(d.reduce(function(a,b){return a+(b-m)*(b-m);},0)/d.length)/m;if(v>.4)return false;
    var ys=rw.map(function(q){return q.y;}),ym=ys.reduce(function(a,b){return a+b;},0)/ys.length;
    for(i=0;i<ys.length;i++)if(Math.abs(ys[i]-ym)>mh*.45)return false;}
  var cf=r.glyphs?r.glyphs.reduce(function(a,g){return a+(g.conf||0);},0)/r.glyphs.length:1;
  var lowN=r.glyphs?r.glyphs.filter(function(g){return (g.conf||0)<.4;}).length:0;
  return cf>=.62&&lowN<=2;
}
/* look for 12 glyphs in a picture, on this computer. Small snips are enlarged first */
async function readPicture(data){
  var R=window.NMSGlyphReader;if(!R)return null;
  var im=new Image();im.src=data;await im.decode();await R.loadTemplates('');
  var W=im.naturalWidth,H=im.naturalHeight,tries=[];
  var big=function(k){var c=document.createElement('canvas');c.width=W*k;c.height=H*k;var x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(im,0,0,c.width,c.height);return c;};
  if(W<700){var k=Math.min(6,Math.max(2,Math.round(1400/W)));tries.push([big(k),3000]);}
  tries.push([big(1),1400],[big(1),2000]);
  var best=null;
  for(var i=0;i<tries.length;i++){
    var bm=await createImageBitmap(tries[i][0]),src=R.imageToData(bm,tries[i][1]),r=R.read(src.data,{});
    if(!r||r.score<0.74||!r.hex||r.hex.length!==12)continue;
    if(!glyphShape(r))continue; /* text, charts and waveforms are not portal glyphs */
    var low=r.glyphs.filter(function(g){return g.conf<0.5;}).length;
    if(!best||low<best.low||(low===best.low&&r.score>best.r.score))best={r:r,low:low,canvas:src.canvas,scale:src.canvas.width/W};
    if(!best.low&&best.r.score>0.85)break;
  }
  if(!best)return null;
  var b=[1e9,1e9,-1,-1];best.r.boxes.forEach(function(q){b=[Math.min(b[0],q[0]),Math.min(b[1],q[1]),Math.max(b[2],q[2]),Math.max(b[3],q[3])];});
  var m=Math.round((b[3]-b[1])*.4),x0=Math.max(0,b[0]-m),y0=Math.max(0,b[1]-m),w=Math.min(best.canvas.width,b[2]+m)-x0,h=Math.min(best.canvas.height,b[3]+m)-y0;
  var cr=document.createElement('canvas');cr.width=504;cr.height=Math.max(1,Math.round(504*h/w));cr.getContext('2d').drawImage(best.canvas,x0,y0,w,h,0,0,cr.width,cr.height);
  var gal=-1;try{gal=await Promise.race([R.readGalaxy(best.canvas,b,GN),new Promise(function(o){setTimeout(function(){o(-1);},15000);})]);}catch(e){}
  var hex=best.r.hex;
  var tall=best.r.boxes.map(function(q){return q[3]-q[1];}).sort(function(a,b){return a-b;})[6]/best.scale;
  if(tall<34&&best.r.boxes.length===12){try{hex=(await smallRead(im,best.r.boxes,best.scale))||hex;}catch(e){}}
  return {hex:hex,crop:cr.toDataURL('image/png'),ratio:cr.width/cr.height,gal:gal};
}
async function picturePoll(){
  if(reading)return;reading=true;
  try{
    var r=await B.clipImage(seenImg||'');
    if(seenImg===null){seenImg=r.id;}
    else if(r.id!==seenImg){seenImg=r.id;if(r.data){var p=await readPicture(r.data);if(p&&clipOn()&&!card)showAddr(p.hex,p);}}
  }catch(e){}finally{reading=false;}
}
async function clipPoll(){
  if(!clipOn()||!comp())return;
  if(B.clipImage&&(ticks++%2===0||seenImg===null))picturePoll();
  try{var h=await B.clipPortal();if(seen===null){seen=h;return;}if(h===seen)return;seen=h;if(h&&!card)showAddr(h);}catch(e){}
}
function toggleClip(){
  set(CL,!clipOn());seen=null;seenImg=null;
  if(clipOn()){clipPoll();say('Copy a portal address, or snip a picture of its glyphs, {n}, and I will show you the address.');}else closeCard();
}
function dial(hex){set('nmsc_dialpend',hex);if(comp()&&window.__openView)window.__openView('dial');setTimeout(applyDial,700);}
function applyDial(){var h=get('nmsc_dialpend',null);if(!h||comp())return;set('nmsc_dialpend',null);try{var g=get('nmsc_gal',null);if(g!=null)$('#gal').value=g;tab('dial');setAddr(h);}catch(e){}}

/* ---- start with the computer ---- */
var startOn=false,startOk=false;
function readStart(){B.startupGet().then(function(v){startOk=v!==null;startOn=v===true;paint();}).catch(function(){});}
function toggleStart(){B.startupSet(!startOn).then(function(v){startOn=v===true;paint();}).catch(function(){});}

/* ---- back to Laylaps once an answer he sent you to the Atlas for has been read (or read out) ---- */
var backT=0,busyAt=0;
function dropBack(){clearInterval(backT);backT=0;set('nmsc_back',null);}
function answered(text){
  var at=get('nmsc_back',null);if(!at||comp()||Date.now()-at>3e5){set('nmsc_back',null);return;}
  clearInterval(backT);var t0=Date.now(),len=String(text||'').length,read=Math.min(60000,Math.max(12000,len*65)),spoke=0,quietAt=0;busyAt=0;
  backT=setInterval(function(){
    var now=Date.now(),talking=!!window.__speaking;try{talking=talking||speechSynthesis.speaking;}catch(e){}
    /* some computers never say speech has ended: stop believing it after the time it could possibly take */
    if(talking&&now-t0<15000+len*110){spoke=1;quietAt=now;return;}
    /* read out loud: go a few seconds after he finishes. Silent: give time to read */
    if(spoke?now-quietAt<6000:now-t0<read)return;
    if(now-busyAt<8000)return; /* still scrolling or pointing: wait */
    dropBack();try{window.__setMode('comp');}catch(e){}
  },1000);
}
/* reading keeps the window for a little longer */
document.addEventListener('mousemove',function(e){if(e.movementX||e.movementY)busyAt=Date.now();},{passive:true});
document.addEventListener('wheel',function(){busyAt=Date.now();},{capture:true,passive:true});
/* typing, or using a button or list, means you want to stay. STOP VOICE only silences him */
function stay(e){if(!backT)return;busyAt=Date.now();var t=e.target&&e.target.closest&&e.target.closest('button,input,textarea,select');if(t&&t.id!=='aStop')dropBack();}
['pointerdown','keydown'].forEach(function(n){document.addEventListener(n,stay,{capture:true,passive:true});});

/* ---- the switches in the full window ---- */
var SW=[['layGame',autoOn,toggleAuto],['layQuiet',manual,toggleQuiet],['laySpeak',speakOn,toggleSpeak],['layClip',clipOn,toggleClip],
  ['layStart',function(){return startOn;},toggleStart],['layHum',function(){return get('nmsc_lhum',false)===true;},function(){set('nmsc_lhum',!(get('nmsc_lhum',false)===true));try{lsSnd.stop();if(!window.__quiet)lsSnd.start();}catch(e){}}]];
function paint(){SW.forEach(function(x){var e=document.getElementById(x[0]);if(e)e.setAttribute('aria-checked',!!x[1]());});
  var v=document.getElementById('layVoice');if(v){v.value=style();var g=document.getElementById('layVoiceGet');if(g){g.hidden=rdy()||style()==='system'||style()==='off';g.disabled=getting;if(!getting)g.textContent=T2(big()?'DOWNLOAD VOICE (350 MB)':'DOWNLOAD VOICE (65 MB)');}}}
function voicePicker(){
  var v=document.getElementById('layVoice');if(!v)return;
  STYLES.forEach(function(x){var o=document.createElement('option');o.value=x[0];o.textContent=T2(x[1]);v.appendChild(o);});
  v.onchange=function(){var nv=v.value,prev=style();set('nmsc_voice',nv);if(nv==='off'){set('nmsc_speak',false);hush();paint();return;}if(prev==='off'){setStyle(nv);return;}paint();if(speakOn()&&(rdy()||!ownFits()))speak(T2('This is how I sound, {n}.',{n:LAY.nm()}));};
  var g=document.getElementById('layVoiceGet');if(g)g.onclick=function(){getVoice();};
}
/* from the tour: the size is written next to the tick box */
function wantSpeak(){if(style()==='off')set('nmsc_voice','retro');set('nmsc_speak',true);paint();if(ownFits()&&!rdy())getVoice();}
SW.forEach(function(x){var e=document.getElementById(x[0]);if(!e)return;e.setAttribute('role','switch');e.tabIndex=0;
  var go=function(){x[2]();paint();};e.onclick=go;e.onkeydown=function(k){if(k.key===' '||k.key==='Enter'){k.preventDefault();go();}};});

function voiceNote(id){
  if(id==='off'||id==='system')return '';
  var at=id==='atlas',ok=at?ownK:ownLJ;
  if(ok)return '';
  if(getting&&gettingAt===at)return '  (downloading '+dlPct+'%)';
  return '  (download '+(at?'350':'65')+' MB)';
}
window.LAYX={showAddr:showAddr,voiceNote:voiceNote,styles:STYLES,style:style,setStyle:setStyle,wantSpeak:wantSpeak,corner:corner,setCorner:setCorner,answered:answered,ask:ask,closeCard:closeCard,quiet:toggleQuiet,isManual:manual,auto:toggleAuto,autoOn:autoOn,speak:toggleSpeak,speakOn:speakOn,clip:toggleClip,clipOn:clipOn,start:toggleStart,startOn:function(){return startOn;},poll:poll,paint:paint,clipPoll:clipPoll,hush:hush};
voicePicker();applyQuiet();paint();readStart();applyDial();
setTimeout(poll,4000);setInterval(poll,20000);setInterval(clipPoll,1500);
})();
