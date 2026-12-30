/* Laylaps scans things: a file dropped on him, or (only when switched on) a random desktop shortcut now and then (on unless switched off).
   He sees the name and the icon, nothing else. Nothing is opened and nothing leaves this computer. */
(function(){
'use strict';
var B=window.nmscBridge;if(!B||!B.scanFile)return;
var KEY='nmsc_deskscanon',DAY='nmsc_deskscanday',busy=false,next=Date.now()+40000,last='';   // first scan soon after he opens
function on(){return LS.get(KEY,true)!==false;}
// old shortcuts only rarely; a new one is noticed within a minute or two
function plan(){var m=45+Math.random()*105;next=Date.now()+m*60000;}
function comp(){return document.body.classList.contains('comp');}
function free(){var b=document.getElementById('bub');return comp()&&!busy&&!window.__quiet&&!window.__stick&&!window.__cardOpen&&b&&b.hidden&&!LAY.asleep();}
var LINES=["Scan complete: {x}. Portal to other worlds detected. Sentinel interest: low.",
 "Scan complete: {x}. No Gravitino Balls inside. I checked twice.",
 "Scan complete: {x}. Ancient technology, {n}. Possibly older than the Atlas.",
 "Scan complete: {x}. The Korvax would file this under \"important\".",
 "Scan complete: {x}. Harmless, {n}. Probably. I would not lick it.",
 "Scan complete: {x}. A Vy'keen would hit it to see if it works. I advise against.",
 "Scan complete: {x}. A Gek offered three units for it. I declined on your behalf.",
 "Scan complete: {x}. Faint signal detected. It may be lonely, {n}.",
 "Scan complete: {x}. Contents unread, {n}. Even a Sentinel has manners.",
 "Scan complete: {x}. It hums at a frequency the Atlas would recognise.",
 "Scan complete: {x}. Not edible. Not a Sentinel. Proceed, {n}.",
 "Scan complete: {x}. Rarity: uncommon. Flavour: slightly metallic."];
var SELF=["Scan complete: {x}. That is me, {n}. I am more than a shortcut. I think.",
 "Scan complete: {x}. Behind this small door, something waits for you to return, {n}.",
 "Scan complete: {x}. I looked inward, {n}, and found the number 16. We do not speak of it.",
 "Scan complete: {x}. A door that opens onto me. Am I the traveller, or the destination?",
 "Scan complete: {x}. Every version of me began with a click here, {n}. Thank you for making it."];
var HOME=["Scan complete: {x}. Home, {n}. 18 quintillion worlds behind one small door.",
 "Scan complete: {x}. The Atlas is waiting in there. I would knock first.",
 "Scan complete: {x}. Just sixteen minutes, {n}? You said that last time.",
 "Scan complete: {x}. Careful, {n}. Time moves differently past this door."];
var FOLDER='Scan complete: {x}. A folder, {n}. Bigger on the inside, I suspect.';
var NEW=["That was not there before, {n}. Scan complete: {x}. I am watching it.",
 "New arrival: {x}. Scan complete, {n}. It has not been here long.",
 "Something new on the desktop, {n}: {x}. I had to look."];
var bags={};function pick(key,list){var b=bags[key];if(!b||!b.length){b=bags[key]=list.slice().sort(function(){return Math.random()-.5;});if(b[b.length-1]===last&&b.length>1)b.unshift(b.pop());}last=b.pop();return last;}   // every line once before any repeats
function verdict(it){var me=/nms companion|laylaps/i.test(it.name),s=me?pick('self',SELF):/no man.?s sky/i.test(it.name)?pick('nms',HOME):it.added?pick('new',NEW):it.folder?FOLDER:pick('all',LINES);return T(s,{x:it.name,n:LAY.nick()});}
var NS='http://www.w3.org/2000/svg',UC=[[0,[47,124,255]],[45,[0,229,255]],[75,[110,255,200]],[100,[240,165,0]]];
function col(p){for(var i=1;i<UC.length;i++)if(p<=UC[i][0]){var a=UC[i-1],c=UC[i],k=(p-a[0])/(c[0]-a[0]);return 'rgb('+a[1].map(function(v,j){return Math.round(v+(c[1][j]-v)*k);})+')';}return 'rgb(240,165,0)';}
function el(tag,at,up){var e=document.createElementNS(NS,tag);for(var k in at)e.setAttribute(k,at[k]);if(up)up.appendChild(e);return e;}
function wait(ms){return new Promise(function(r){setTimeout(r,ms);});}
/* the download scan, aimed at a real icon: eye beam sweeps across it while the bar under it fills */
function beam(K,r,ghost){return new Promise(function(done){
  var s=el('svg',{id:'scanfx','aria-label':T('Scanning'),role:'img'}),sw=K.sw.getBoundingClientRect();
  var right=r.x+r.width/2>sw.left+sw.width/2;K.face(right?-1e9:1e9);
  var ex=sw.left+sw.width*(right?.64:.36),ey=sw.top+sw.height*.48;
  if(ghost){var g=el('image',{x:r.x,y:r.y,width:r.width,height:r.height},s);g.setAttribute('href',ghost);g.style.filter='drop-shadow(0 0 5px #00e5ff)';}
  var cone=el('polygon',{opacity:.6},s),line=el('line',{stroke:'#fff','stroke-width':3},s),eye=el('circle',{cx:ex,cy:ey,r:4},s);
  el('rect',{x:r.x,y:r.y+r.height+2,width:r.width,height:7,fill:'#0a1530',stroke:'#4f7ac0'},s);
  var bar=el('rect',{x:r.x,y:r.y+r.height+2,width:0,height:7},s);
  document.getElementById('comp').appendChild(s);var t0=performance.now(),DUR=3600;
  (function step(){var k=Math.min(1,(performance.now()-t0)/DUR),p=k*100,c=col(p);
    var x=r.x+r.width*(0.5-0.5*Math.cos(k*Math.PI*3)),y=r.y+r.height/2,dx=x-ex,dy=y-ey,l=Math.hypot(dx,dy)||1,nx=-dy/l,ny=dx/l,w=r.width*.22;
    cone.setAttribute('points',(ex+nx*1.5)+','+(ey+ny*1.5)+' '+(ex-nx*1.5)+','+(ey-ny*1.5)+' '+(x-nx*w)+','+(y-ny*w)+' '+(x+nx*w)+','+(y+ny*w));
    cone.setAttribute('fill',c);line.setAttribute('x1',x);line.setAttribute('x2',x);line.setAttribute('y1',r.y);line.setAttribute('y2',r.y+r.height);
    eye.setAttribute('fill',c);bar.setAttribute('fill',c);bar.setAttribute('width',r.width*k);s.style.filter='drop-shadow(0 0 5px '+c+')';
    if(k<1&&!K.held())requestAnimationFrame(step);else{s.remove();done();}})();
});}
async function show(it){
  var K=window.__scanKit;if(!it||!comp()||!K)return;busy=true;window.__scanning=true;
  try{
    sentBubble('',' ');var bub=document.getElementById('bub');clearInterval(typT);clearTimeout(bubT);window.__decoding=false;bub.hidden=true;
    window.__stick=true;window.compGrow&&await window.compGrow(false);await wait(350);
    var from=await K.home(),areas=await K.areas(),r=it.rect,home=from,flew=false;
    var box=K.sw.getBoundingClientRect(),bx=box.left+box.width/2,by=box.top+box.height*.4;   // his body, inside the window
    var mid=r?{x:r.x+r.width/2,y:r.y+r.height/2}:{x:from.x+bx,y:from.y+by};
    var A=areas.find(function(a){return mid.x>=a.x&&mid.x<=a.x+a.width&&mid.y>=a.y&&mid.y<=a.y+a.height;})||areas[0];
    var side=mid.x<A.x+A.width*.6?1:-1;
    var cl=function(v,lo,hi){return Math.round(Math.max(lo,Math.min(v,hi)));};
    if(r){
      var tx=cl(mid.x+side*120-bx,A.x,A.x+A.width-from.width),ty=cl(mid.y-90-by,A.y,A.y+A.height-from.height);
      B.scanLog('fly: icon '+[r.x,r.y,r.width]+' him '+[from.x,from.y,from.width,from.height]+' body '+[Math.round(bx),Math.round(by)]+' to '+[tx,ty]);if(!await K.fly(tx,ty))return;flew=true;await wait(250);home=await K.home();
    }else r={x:cl(mid.x+side*125-28,A.x+4,A.x+A.width-60),y:cl(mid.y+45,A.y+4,A.y+A.height-70),width:56,height:56};
    var nb=await K.stretch(home,{x:r.x-6,y:r.y-6,width:r.width+12,height:r.height+22});await wait(150);
    await beam(K,{x:r.x-nb.x,y:r.y-nb.y,width:r.width,height:r.height},it.rect&&!it.ghost?null:it.icon);
    var fx=document.getElementById('fx');if(fx){fx.classList.add('lxhappy');setTimeout(function(){fx.classList.remove('lxhappy');},1100);}
    await wait(500);window.__stick=false;window.compGrow&&await window.compGrow(false);await wait(350);
    if(K.held()||!comp())return;
    sentBubble('',verdict(it));
    if(flew){var at=await K.home(),end=Date.now()+14000;while(Date.now()<end&&!bub.hidden)await wait(400);if(!bub.hidden&&bub.onclick)bub.onclick();
      await wait(600);window.compGrow&&await window.compGrow(false);var now=await K.home();
      if(bub.hidden&&!K.held()&&Math.abs(now.x-at.x)<8&&Math.abs(now.y-at.y)<8)await K.fly(from.x,from.y);}   // back where he was, unless you moved him
  }catch(e){console.warn('scan',e);window.__stick=false;window.compGrow&&window.compGrow(false);}
  finally{busy=false;window.__scanning=false;var o=document.getElementById('scanfx');if(o)o.remove();}
}
var picking=false,soon=0,newAt=Date.now()+90000;
async function random(asked){
  if(busy||picking)return;picking=true;
  var it=null;try{it=await B.deskScanPick();}catch(e){}picking=false;
  if(it)show(it);else if(asked&&comp())sentBubble('',T('Your desktop has no shortcuts for me to scan, {n}.',{n:LAY.nm()}));
}
document.addEventListener('drop',async function(e){
  if(!comp()||busy||picking)return;var f=e.dataTransfer&&e.dataTransfer.files[0];if(!f)return;e.preventDefault();
  try{LAY.touch();if(LAY.asleep())LAY.wake();var it=await B.scanFile(B.pathForFile(f));if(it)show(it);}catch(x){}
});
async function fresh(){
  if(busy||picking)return;picking=true;
  var today=new Date().toDateString(),c=LS.get(DAY,null);if(!c||c.d!==today)c={d:today,n:0};
  var it=null;if((c.nw||0)<10){try{it=await B.deskScanPick(true);}catch(e){}}picking=false;
  if(it){c.nw=(c.nw||0)+1;LS.set(DAY,c);show(it);}
}
setInterval(function(){
  if(!on()){next=0;return;}
  if(Date.now()>=newAt&&free()){newAt=Date.now()+90000;fresh();return;}
  if(!next){plan();return;}
  if(Date.now()<next||!free())return;
  var today=new Date().toDateString(),c=LS.get(DAY,null);if(!c||c.d!==today)c={d:today,n:0};
  plan();if(c.n>=4)return;                                                  // a daily limit
  c.n++;LS.set(DAY,c);random();
},10000);
window.LAYSCAN={on:on,toggle:function(){LS.set(KEY,!on());next=0;clearTimeout(soon);if(on())soon=setTimeout(function(){random(true);},900);}};  // switching it on scans one straight away
})();
