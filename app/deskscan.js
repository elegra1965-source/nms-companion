/* Laylaps scans things: a file dropped on him, or (only when switched on) a random desktop shortcut now and then.
   He sees the name and the icon, nothing else. Nothing is opened and nothing leaves this computer. */
(function(){
'use strict';
var B=window.nmscBridge;if(!B||!B.scanFile)return;
var KEY='nmsc_deskscan',DAY='nmsc_deskscanday',busy=false,next=0,last='';
function on(){return LS.get(KEY,false)===true;}
function plan(){next=Date.now()+(45+Math.random()*105)*60000;}            // 45 minutes to 2.5 hours apart
function comp(){return document.body.classList.contains('comp');}
function free(){var b=document.getElementById('bub');return comp()&&!busy&&!window.__quiet&&!window.__stick&&!window.__cardOpen&&b&&b.hidden&&!LAY.asleep();}
var LINES=['Scan complete: {x}. Portal to other worlds detected. Sentinel interest: low.',
 'Scan complete: {x}. No Gravitino Balls inside. I checked twice.',
 'Scan complete: {x}. Ancient technology, {n}. Possibly older than the Atlas.',
 'Scan complete: {x}. The Korvax would file this under "important".'];
var FOLDER='Scan complete: {x}. A folder, {n}. Bigger on the inside, I suspect.';
function verdict(it){var n=LAY.nm(),s;if(it.folder)s=FOLDER;else{do{s=LINES[Math.random()*LINES.length|0];}while(s===last);last=s;}return T(s,{x:it.name,n:n});}
function show(it){
  if(!it||!comp())return;busy=true;
  var b=document.getElementById('bub');sentBubble('',' ');b.onclick=null;   // closes any menu or card, then the hologram takes the bubble
  clearInterval(typT);clearTimeout(bubT);window.__decoding=false;
  var d=document.createElement('div');d.className='holo';
  var pic=document.createElement('div');pic.className='hi';
  if(it.icon){var im=document.createElement('img');im.src=it.icon;im.alt=it.name;pic.append(im);}
  var name=document.createElement('div');name.className='hn';name.textContent=it.name;
  var st=document.createElement('div');st.className='hs';st.textContent=T('Scanning');
  d.append(pic,name,st);b.textContent='';b.append(d);window.__stick=true;b.hidden=false;
  var h=b.offsetHeight;window.__panelW=400;window.__bubH=h;window.__bubMax=h;window.compGrow&&window.compGrow(true);
  setTimeout(function(){window.__stick=false;window.__bubMax=0;busy=false;if(comp())sentBubble('',verdict(it));},3400);
}
async function random(){
  var it=null;try{it=await B.deskScanPick();}catch(e){}
  if(it)show(it);else if(comp())sentBubble('',T('Your desktop has no shortcuts for me to scan, {n}.',{n:LAY.nm()}));
}
document.addEventListener('drop',async function(e){
  if(!comp()||busy)return;var f=e.dataTransfer&&e.dataTransfer.files[0];if(!f)return;e.preventDefault();
  try{LAY.touch();if(LAY.asleep())LAY.wake();var it=await B.scanFile(B.pathForFile(f));if(it)show(it);}catch(x){}
});
setInterval(function(){
  if(!on()){next=0;return;}
  if(!next){plan();return;}
  if(Date.now()<next||!free())return;
  var today=new Date().toDateString(),c=LS.get(DAY,null);if(!c||c.d!==today)c={d:today,n:0};
  plan();if(c.n>=4)return;                                                  // a few a day at most
  c.n++;LS.set(DAY,c);random();
},60000);
window.LAYSCAN={on:on,toggle:function(){LS.set(KEY,!on());next=0;if(on())setTimeout(random,900);}};  // switching it on scans one straight away
})();
