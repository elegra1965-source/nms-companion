/* NMS Companion desktop widgets: the phone widgets' art cards, drawn the same way (same layout rules as the Android app). One window per widget. */
(function(){
'use strict';
var Q=new URLSearchParams(location.search),ID=Q.get('w')||'status';
var LW=260,LH=280;                                  // logical card size; the window scales it
var cv=document.getElementById('c'),ctx=cv.getContext('2d');
var AMBER='#e6a817',CYAN='#00e5ff',WHITE='#eaf4ff',DIM='rgba(234,244,255,.8)';
function ls(k,d){try{var v=localStorage.getItem(k);return v==null?d:JSON.parse(v);}catch(e){return d;}}
function lss(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}}
var imgs={};function img(src){if(imgs[src])return imgs[src];return imgs[src]=new Promise(function(ok){var i=new Image();i.onload=function(){ok(i);};i.onerror=function(){ok(null);};i.src=src;});}
function fit(){['tm','form'].forEach(function(i){var e=document.getElementById(i);if(!e)return;var k=Math.min(window.innerWidth/260,window.innerHeight/(i==='tm'?300:280));e.style.inset='auto';e.style.left='0';e.style.top='0';e.style.width=(window.innerWidth/k)+'px';e.style.height=(window.innerHeight/k)+'px';e.style.transform='scale('+k+')';});var r=window.devicePixelRatio||1,w=window.innerWidth,h=window.innerHeight;cv.width=Math.max(1,Math.round(w*r));cv.height=Math.max(1,Math.round(h*r));}
function chamfer(c,l,t,r,b,k){c.beginPath();c.moveTo(l+k,t);c.lineTo(r,t);c.lineTo(r,b-k);c.lineTo(r-k,b);c.lineTo(l,b);c.lineTo(l,t+k);c.closePath();}
function cover(c,im,w,h){if(!im)return;var k=Math.max(w/im.width,h/im.height),aw=im.width*k,ah=im.height*k;c.drawImage(im,(w-aw)/2,(h-ah)/2,aw,ah);}

/* the card: art, dark shade, cut corners, cyan brackets. Same as Card.java. */
function Card(art,bottom){
  var h=LH,r=cv.height/LH,w=cv.width/r;
  ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,cv.width,cv.height);ctx.setTransform(r,0,0,r,0,0);
  this.w=w;this.h=h;
  ctx.save();chamfer(ctx,1,1,w-1,h-1,18);ctx.clip();
  ctx.fillStyle='#050b12';ctx.fillRect(0,0,w,h);
  cover(ctx,art,w,h);
  var g=bottom?ctx.createLinearGradient(0,h*.22,0,h*.72):ctx.createLinearGradient(w*.32,0,w*.8,0);
  g.addColorStop(0,bottom?'rgba(3,8,16,0)':'rgba(3,8,16,.9)');g.addColorStop(1,bottom?'rgba(3,8,16,.95)':'rgba(3,8,16,0)');
  ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
  ctx.restore();
  Card.edge(1,1,w-1,h-1,18);
}
Card.edge=function(l,t,r,b,k){
  ctx.lineWidth=1;ctx.strokeStyle='rgba(0,229,255,.47)';chamfer(ctx,l,t,r,b,k);ctx.stroke();
  ctx.lineWidth=3;ctx.strokeStyle='#00e5ff';var n=k*2.2;ctx.beginPath();
  ctx.moveTo(l,t+k);ctx.lineTo(l+k,t);ctx.lineTo(l+n,t);ctx.moveTo(r,b-k);ctx.lineTo(r-k,b);ctx.lineTo(r-n,b);ctx.stroke();
};
Card.prototype.text=function(t,x,y,size,col,al,maxW){
  ctx.font='700 '+size+'px Orbitron,sans-serif';ctx.letterSpacing=(size*.1)+'px';ctx.textBaseline='alphabetic';ctx.textAlign='left';
  var tw=ctx.measureText(t).width;
  if(tw>maxW){size=size*maxW/tw;ctx.font='700 '+size+'px Orbitron,sans-serif';ctx.letterSpacing=(size*.1)+'px';tw=ctx.measureText(t).width;}
  ctx.shadowColor='#000';ctx.shadowBlur=4;ctx.shadowOffsetY=1;ctx.fillStyle=col;
  ctx.fillText(t,al==='r'?x-tw:x,y);ctx.shadowColor='transparent';ctx.shadowBlur=0;ctx.shadowOffsetY=0;return tw;
};
Card.prototype.box=function(l,t,r,b,col){ctx.fillStyle=col;ctx.fillRect(l,t,r-l,b-t);};
Card.prototype.cell=function(l,t,cw,ht,col){var s=ht*.22;ctx.fillStyle=col;ctx.beginPath();ctx.moveTo(l+s,t);ctx.lineTo(l+cw+s,t);ctx.lineTo(l+cw,t+ht);ctx.lineTo(l,t+ht);ctx.closePath();ctx.fill();};
Card.prototype.glyphs=function(hex,x,y,span,max){var s=Math.min(max,span/12);var self=this;
  return Promise.all(hex.split('').map(function(c){return img('widgets/g_'+c.toLowerCase()+'.png');})).then(function(a){a.forEach(function(g,i){if(g)ctx.drawImage(g,x+i*s,y,s*.96,s*.96);});});};

function small(){return Math.min(window.innerWidth,window.innerHeight)<200;}
if(Q.get('fade')==='1')document.body.classList.add('fade');
function act(url){try{if(url)window.nmscW.open(url);}catch(e){}}
var current=null; // {draw:fn, dbl:fn}
function every(ms,fn){return setInterval(function(){if(!document.hidden)fn();},ms);}

/* ---------- EXOSUIT: the computer's battery and connection ---------- */
var bat=null;
function exoInit(){
  if(navigator.getBattery)navigator.getBattery().then(function(b){bat=b;['levelchange','chargingchange'].forEach(function(e){b.addEventListener(e,exoDraw);});exoDraw();}).catch(function(){});
  every(15000,exoDraw);window.addEventListener('online',exoDraw);window.addEventListener('offline',exoDraw);
}
async function exoDraw(){
  var art=await img('widgets/art_exo.jpg');var k=new Card(art,false);
  var pc=bat?Math.round(bat.level*100):100,ch=bat?bat.charging:false,w=k.w,h=k.h,inn=16,u=Math.min(h,w*.72),top=(h-u)/2,span=w-2*inn;
  var low=pc<=20&&!ch,main=low?'#ff5a4f':CYAN,sm=small(),wide=w>h*1.5&&!sm;if(wide)span=w*.56;
  var now=new Date(),hm=('0'+now.getHours()).slice(-2)+':'+('0'+now.getMinutes()).slice(-2);
  k.text('EXOSUIT',inn,top+u*.2,u*.085,AMBER,'l',w*.35);
  if(!sm)k.text(navigator.onLine?'ONLINE':'OFFLINE',w-inn,top+u*.2,u*.075,WHITE,'r',w*.5);
  if(!sm&&!wide)k.text(hm,w-inn,top+u*.69,u*.08,WHITE,'r',w*.25);
  if(wide){var cn=navigator.connection||{},q=cn.effectiveType==='4g'?'GOOD':cn.effectiveType==='3g'?'FAIR':cn.effectiveType?'POOR':'--',tl='--',tt=bat?(ch?bat.chargingTime:bat.dischargingTime):Infinity;
    if(isFinite(tt)&&tt>0)tl=Math.floor(tt/3600)+'H '+('0'+Math.floor(tt%3600/60)).slice(-2)+'M';
    var cx=w*.64,cw=w-cx-inn,rows=[['NETWORK',q+(cn.downlink?' \u00b7 ~'+cn.downlink+' MBPS':'')],['LATENCY',cn.rtt!=null?cn.rtt+' MS':'--'],[ch?'FULL IN':'TIME LEFT',tl],['DATE',now.toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'}).replace(/,/g,'').toUpperCase()+' \u00b7 '+hm]];
    rows.forEach(function(r,i){var y=top+u*(.3+i*.17);k.text(r[0],cx,y,u*.05,AMBER,'l',cw);k.text(r[1],cx,y+u*.08,u*.075,WHITE,'l',cw);});}
  k.text(pc+'%',inn-2,top+u*.55,u*.31,WHITE,'l',span);
  if(!sm)k.text(ch?'CHARGING':low?'LOW POWER':'LIFE SUPPORT',inn,top+u*.69,u*.08,main,'l',span);
  var n=14,lit=Math.max(pc>0?1:0,Math.round(pc*n/100)),step=span/n,ct=top+u*.75,cht=u*.14;
  for(var i=0;i<n;i++)k.cell(inn+i*step,ct,step*.8,cht,i<lit?main:'rgba(255,255,255,.2)');
}

/* ---------- EXPEDITION: same live schedule as the Hub family ---------- */
var EXP_SRC='https://map.nomansskyhub.app/.netlify/functions/expedition',expPatch=null,expPatchUrl='';
async function expLoad(force){
  var c=ls('nmsw_exp',null),stale=!c||Date.now()-c.at>=3600000;
  if(stale||force){try{var r=await fetch(EXP_SRC,{cache:'no-store'});if(r.ok){var j=await r.json();if(j&&j.ok&&j.runs&&j.runs.length){c={json:j,at:Date.now()};lss('nmsw_exp',c);}}}catch(e){}}
  expDraw();
}
async function expDraw(){
  var c=ls('nmsw_exp',null),now=Date.now(),live=null,next=null,old=!c||now-c.at>48*3600000;
  if(c&&!old)c.json.runs.forEach(function(r){var s=r.start,e=r.end||0;if(s<=now&&(!e||now<e)){if(!live||s>live.start)live=r;}else if(s>now){if(!next||s<next.start)next=r;}});
  var show=live||next,target=show?(live?show.end:show.start)||0:0,on=show&&target>now,left=on?target-now:0,days=Math.floor(left/864e5),hours=Math.floor(left%864e5/36e5);
  var patch=null;if(on&&show.art&&/^https:/.test(show.art)){if(expPatchUrl!==show.art){expPatchUrl=show.art;expPatch=await img(show.art);}patch=expPatch;}
  var art=await img('widgets/art_exp.jpg');var k=new Card(art,false),w=k.w,h=k.h,inn=16,square=true;
  var u=Math.min(h,w*.8),top=(h-u)/2;if(patch){u=Math.min(h*.78,w*.8);top=Math.max(2,h*.02);}
  var mw=w-2*inn,wide=w>h*1.5&&patch,bigP=wide?Math.min(h*.7,w*.3):0;
  if(wide){mw=w-3*inn-bigP;var bx=w-inn-bigP,by=(h-bigP)/2,sc0=bigP/Math.max(patch.width,patch.height);ctx.drawImage(patch,bx+(bigP-patch.width*sc0)/2,by+(bigP-patch.height*sc0)/2,patch.width*sc0,patch.height*sc0);}
  var sm=small();
  if(on&&sm){k.text('EXPEDITION '+(show.num>0?show.num:''),inn,top+u*.2,u*.075,AMBER,'l',mw);k.text(String(show.title||'').toUpperCase(),inn,top+u*.45,u*.14,WHITE,'l',mw);k.text(days+'d '+('0'+hours).slice(-2)+'h',inn-1,top+u*.8,u*.22,WHITE,'l',mw);}
  else if(on){
    var sub=(show.num>0?'EXPEDITION '+show.num:'EXPEDITION')+(show.redux?' · REDUX':'')+(!live?' · NEXT':'');
    k.text(sub,inn,top+u*.175,u*.068,AMBER,'l',mw);
    k.text(String(show.title||'').toUpperCase(),inn,top+u*.37,u*.155,WHITE,'l',mw);
    k.text(days+'d '+('0'+hours).slice(-2)+'h',inn-1,top+u*.66,u*.21,WHITE,'l',mw);
    var barT=top+u*.73,barH=Math.max(4,u*.03),full=mw;
    if(live&&show.end>show.start){var gone=Math.max(.03,Math.min(1,(now-show.start)/(show.end-show.start)));k.box(inn,barT,inn+full,barT+barH,'rgba(255,255,255,.22)');k.box(inn,barT,inn+full*gone,barT+barH,AMBER);}
    var low=barT+barH,room=h-low-8,ps=patch&&!wide?Math.min(room,w*.36):0;
    var until=(live?'ENDS ':'STARTS ')+new Date(target).toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'}).replace(/,/g,'').toUpperCase();
    if(ps>24){var px=inn,py=low+(h-low-ps)/2,sc=ps/Math.max(patch.width,patch.height),pw=patch.width*sc,ph=patch.height*sc;ctx.drawImage(patch,px+(ps-pw)/2,py+(ps-ph)/2,pw,ph);
      var tx=inn+ps+8,tw=w-tx-inn,ty=low+(h-low)/2,cut=until.indexOf(' ');
      k.text(until.slice(0,cut),tx,ty-u*.02,u*.065,AMBER,'l',tw);k.text(until.slice(cut+1),tx,ty+u*.1,u*.085,CYAN,'l',tw);}
    else{k.text(until,inn,top+u*.86,u*.068,CYAN,'l',mw);}
  }else{
    k.text('EXPEDITION',inn,top+u*.175,u*.068,AMBER,'l',mw);
    k.text(old?'CHECKING...':'NO DATES YET',inn,top+u*.5,u*.12,WHITE,'l',mw);
    if(old)k.text('NEEDS INTERNET',inn,top+u*.68,u*.065,CYAN,'l',mw);
  }
  current.url=on?show.url:'';
}
function expInit(){expLoad(false);every(60000,expDraw);every(30*60000,function(){expLoad(true);});}

/* ---------- WEATHER SCAN: the town set in Laylaps setup, with the Weather Station's planet types ---------- */
function wxPlace(){var s=ls('nmsc_lay',{});return s&&s.place&&s.place.lat!=null?s.place:null;}
async function wxLoad(){
  var p=wxPlace();if(!p){wxDraw();return;}
  var c=ls('nmsw_wx',null);
  if(!c||c.key!==p.lat+','+p.lon||c.cur.sr===undefined||Date.now()-c.at>=1800000){
    try{var u='https://api.open-meteo.com/v1/forecast?latitude='+p.lat+'&longitude='+p.lon+'&current=temperature_2m,apparent_temperature,relative_humidity_2m,is_day,weather_code,wind_speed_10m,wind_gusts_10m&daily=uv_index_max,sunrise,sunset,temperature_2m_max,temperature_2m_min&forecast_days=2&timezone=auto';
      var r=await fetch(u);var j=await r.json(),cur=j.current;try{cur.uv=j.daily.uv_index_max[0]||0;cur.sr=String(j.daily.sunrise[0]).slice(11,16);cur.ss=String(j.daily.sunset[0]).slice(11,16);cur.hi=Math.round(j.daily.temperature_2m_max[1]);cur.lo=Math.round(j.daily.temperature_2m_min[1]);}catch(e){cur.uv=cur.uv||0;}
      var aq=0;try{var a=await(await fetch('https://air-quality-api.open-meteo.com/v1/air-quality?latitude='+p.lat+'&longitude='+p.lon+'&current=european_aqi')).json();aq=Math.round(a.current.european_aqi)||0;}catch(e){}
      cur.aqi=aq;c={key:p.lat+','+p.lon,cur:cur,at:Date.now()};lss('nmsw_wx',c);}catch(e){}
  }
  wxDraw();
}
function wxBiome(w){var code=w.weather_code,temp=Math.round(w.temperature_2m),day=w.is_day===1,storm=code>=95,snow=(code>=71&&code<=77)||code===85||code===86,rain=(code>=51&&code<=67)||(code>=80&&code<=82),fog=code===45||code===48;
  if(storm||w.wind_gusts_10m>=75)return['volcanic','EXTREME','#ff5a4f'];
  if(snow||temp<=0)return['frozen','COLD','#7fd4ff'];
  if(w.aqi>=60)return['toxic','TOXIC','#b6f04a'];
  if(rain||fog)return['marsh','LOW',CYAN];
  if(temp>=30)return['scorched','HEAT','#ff9a3c'];
  if(day&&w.uv>=8)return['radioactive','RADIATION',AMBER];
  if(!day)return['dead','CALM',CYAN];
  return['lush','LOW',CYAN];}
async function wxDraw(){
  var p=wxPlace(),c=ls('nmsw_wx',null),w=null,town=p?String(p.name||'').split(',')[0]:null;
  if(p&&c&&c.key===p.lat+','+p.lon&&Date.now()-c.at<3*3600000)w=c.cur;
  var b=w?wxBiome(w):['lush','',CYAN],art=await img('widgets/bio_'+b[0]+'.jpg'),k=new Card(art,false);
  var wd=k.w,h=k.h,inn=16,u=Math.min(h,wd*.72),top=(h-u)/2,span=wd-2*inn,temp=w?Math.round(w.temperature_2m):0,code=w?w.weather_code:0,fog=code===45||code===48;
  var cond=!w?'':code===0?'CLEAR SKIES':code<=2?'LIGHT CLOUD':code===3?'OVERCAST':fog?'DENSE FOG':code<=57?'DRIZZLE':code<=67?'RAINSTORMS':code<=77?'SNOWFALL':code<=82?'HEAVY SHOWERS':code<=86?'SNOWSTORM':'ELECTRICAL STORM';
  k.text('WEATHER SCAN',inn,top+u*.18,u*.08,AMBER,'l',wd-2*inn);
  if(town)k.text(town.toUpperCase(),inn,top+u*.30,u*.07,WHITE,'l',wd-2*inn);
  k.text(w?temp+'°':!town?'SET TOWN':'NO SCAN',inn-1,top+u*.57,u*(w?.28:.17),WHITE,'l',span);
  k.text(w?cond:!town?'SET IT IN LAYLAPS SETUP':'CHECKING...',inn,top+u*.69,u*.08,WHITE,'l',span);
  var sm=small();
  if(w&&!sm&&wd>h*1.5){var cx=wd*.5,cw=wd*.22,c2=wd*.75,rows=[['FEELS LIKE',Math.round(w.apparent_temperature)+'\u00b0'],['WIND',Math.round(w.wind_speed_10m)+' KM/H'],['UV INDEX',String(Math.round(w.uv||0))],['AIR QUALITY',String(w.aqi||0)]],r2=[['HUMIDITY',w.relative_humidity_2m!=null?Math.round(w.relative_humidity_2m)+'%':'--'],['SUNRISE',w.sr||'--'],['SUNSET',w.ss||'--'],['TOMORROW',w.hi!==undefined?w.hi+'\u00b0 / '+w.lo+'\u00b0':'--']];
    rows.forEach(function(r,i){var y=top+u*(.3+i*.17);k.text(r[0],cx,y,u*.05,AMBER,'l',cw);k.text(r[1],cx,y+u*.08,u*.08,WHITE,'l',cw);});
    r2.forEach(function(r,i){var y=top+u*(.3+i*.17);k.text(r[0],c2,y,u*.05,AMBER,'l',cw);k.text(r[1],c2,y+u*.08,u*.08,WHITE,'l',cw);});}
  if(w&&!sm){k.text('HAZARD: '+b[1],inn,top+u*.84,u*.09,b[2],'l',span);
    if(wd<=h*1.5){var d=new Date(c.at);k.text('SCANNED '+('0'+d.getHours()).slice(-2)+':'+('0'+d.getMinutes()).slice(-2),wd-inn,top+u*.95,u*.055,DIM,'r',wd*.4);}}
}
function wxInit(){wxLoad();every(5*60000,wxLoad);window.addEventListener('storage',wxLoad);}

/* ---------- HOME PLANET: the glyphs and name the user enters ---------- */
var GAL=['Euclid','Hilbert Dimension','Calypso','Hesperius Dimension','Hyades','Ickjamatew','Budullangr','Kikolgallr','Eltiensleen','Eissentam'];
var BIOMES=['lush','volcanic','frozen','toxic','marsh','scorched','radioactive','dead'];
async function homeDraw(){
  var s=ls('nmsw_home',{}),hex=String(s.hex||'').toUpperCase(),set=/^[0-9A-F]{12}$/.test(hex),name=String(s.name||'HOME'),bio=BIOMES.indexOf(s.biome)>=0?s.biome:'lush',gal=GAL[Math.max(0,Math.min(GAL.length-1,s.galaxy|0))];
  var art=await img('widgets/bio_'+bio+'.jpg'),k=new Card(art,false),w=k.w,h=k.h,inn=16,u=Math.min(h,w*.8),top=(h-u)/2,span=w-2*inn;
  if(set)k.box(0,top+u*.46,w,top+u*.93,'rgba(3,8,16,.65)');
  k.text('HOME PLANET',inn,top+u*.17,u*.075,AMBER,'l',span);
  k.text(set?name.toUpperCase():'SET HOME',inn,top+u*.38,u*.14,WHITE,'l',span);
  if(set){await k.glyphs(hex,inn,top+u*.5,span,u*.2);if(!small()){k.text(hex,inn,top+u*.87,u*.1,CYAN,'l',span*.55);k.text(gal.toUpperCase(),w-inn,top+u*.87,u*.065,WHITE,'r',span*.4);}}
  else k.text('DOUBLE-CLICK TO ENTER YOUR GLYPHS',inn,top+u*.6,u*.065,CYAN,'l',span);
}
function homeForm(){
  var f=document.getElementById('form'),s=ls('nmsw_home',{});
  f.innerHTML='<div style="color:#00e5ff">HOME PLANET</div><label>NAME</label><input id="hn" maxlength="24"><label>PORTAL ADDRESS (12 HEX)</label><input id="hx" maxlength="12"><label>PLANET TYPE</label><select id="hb"></select><label>GALAXY</label><select id="hg"></select><div class="err" id="he"></div><button id="hs">SAVE</button><button id="hc">CANCEL</button>';
  var hb=f.querySelector('#hb'),hg=f.querySelector('#hg');BIOMES.forEach(function(b){var o=document.createElement('option');o.value=b;o.textContent=b.toUpperCase();hb.appendChild(o);});GAL.forEach(function(g,i){var o=document.createElement('option');o.value=i;o.textContent=g.toUpperCase();hg.appendChild(o);});
  f.querySelector('#hn').value=s.name||'';f.querySelector('#hx').value=s.hex||'';hb.value=s.biome||'lush';hg.value=s.galaxy|0;
  f.style.display='block';
  f.querySelector('#hc').onclick=function(){f.style.display='none';};
  f.querySelector('#hs').onclick=function(){var hx=f.querySelector('#hx').value.trim().toUpperCase();if(!/^[0-9A-F]{12}$/.test(hx)){f.querySelector('#he').textContent='12 characters, 0-9 and A-F';return;}
    lss('nmsw_home',{name:f.querySelector('#hn').value.trim()||'HOME',hex:hx,biome:hb.value,galaxy:+hg.value});f.style.display='none';homeDraw();};
}

/* ---------- COMPANION OF THE DAY: one rare Xenodex pet, same pick as the Theme site ---------- */
var petRow=null,petT=[],petG={};
async function petLoad(){
  try{var c=ls('nmsw_pets',null);var j=null;
    if(!c||!c.t||Date.now()-c.at>864e5){var r=await fetch('https://atlas.nomansskyhub.app/assets/nms-pets.json');if(r.ok){j=await r.json();if(j&&j.p&&j.p.length){c={p:j.p,t:j.t||[],g:j.g||{},at:Date.now()};lss('nmsw_pets',c);}}}
    if(c&&c.p){petT=c.t||[];petG=c.g||{};var o=c.p.slice().sort(function(a,b){return((a[0]*2654435761)%4294967296)-((b[0]*2654435761)%4294967296);});petRow=o[Math.floor(Date.now()/864e5)%o.length];}
  }catch(e){}
  petDraw();
}
async function petDraw(){
  if(!petRow){var k0=new Card(null,true);k0.text('COMPANION OF THE DAY',16,40,13,AMBER,'l',228);k0.text('NEEDS INTERNET',16,70,14,CYAN,'l',228);return;}
  var num=petRow[0],name=String(petRow[1]),type=String(petT[petRow[2]]||''),hex=String(petRow[4]).toUpperCase(),gname=String(petG[petRow[3]]||'Euclid'),robo=type==='Mechanical';
  var photo=await img('https://map.nomansskyhub.app/pets/'+num+'.webp'),k=new Card(photo,true),w=k.w,h=k.h,inn=12,span=w-2*inn,u=Math.min(h,w*.95),y=h-inn;
  var sm=small();k.text(sm?'XENODEX':'PHOTO: XENODEX',w-inn,y,u*.046,DIM,'r',span*.5);
  if(!sm){k.text(hex,inn,y,u*.06,CYAN,'l',span*.46);y-=u*.085;
  await k.glyphs(hex,inn,y-u*.08,span,u*.09);y-=u*.12;
  k.text('BRING '+(robo?'ION BATTERY':'CREATURE PELLETS'),inn,y,u*.058,WHITE,'l',span);y-=u*.12;}
  else y-=u*.1;
  k.text('SSS · '+type.toUpperCase()+' · '+gname.toUpperCase(),inn,y,u*.06,AMBER,'l',span);y-=u*.09;
  k.text(name.toUpperCase(),inn,y,u*.11,'#fff','l',span);
  if(!sm){var s1=u*.055,s2=u*.042;ctx.font='700 '+s1+'px Orbitron,sans-serif';ctx.letterSpacing=(s1*.1)+'px';var m1=ctx.measureText('COMPANION OF THE DAY').width;ctx.font='700 '+s2+'px Orbitron,sans-serif';ctx.letterSpacing=(s2*.1)+'px';var m2=ctx.measureText('DOUBLE-CLICK FOR XENODEX').width;
  var bw=Math.min(span,Math.max(m1,m2))+16;ctx.fillStyle='rgba(3,8,16,.72)';ctx.fillRect(inn-8,inn-4,bw,u*.2);ctx.fillStyle='rgba(0,229,255,.55)';ctx.fillRect(inn-8,inn-4,2,u*.2);
  k.text('COMPANION OF THE DAY',inn,inn+u*.07,s1,AMBER,'l',span);k.text('DOUBLE-CLICK FOR XENODEX',inn,inn+u*.14,s2,CYAN,'l',span);}
  current.url='https://xenodexnomanssky.fun/?tab=pets&id='+num+'&ref=nmshub-map';
}
function petInit(){petLoad();every(30*60000,petLoad);}


/* ---------- PLANET OF THE DAY: Voyager's Haven picks the world (same pick as the Hub family), NMS Almanac gives the info and picture ---------- */
var HAVEN='https://weather.nomansskyhub.app/data/haven-worlds.json',ALM='https://map.nomansskyhub.app/.netlify/functions/almanac',PORDER=['Lush','Frozen','Toxic','Scorched','Radioactive','Volcanic','Dead','Marsh'],haven=null,almB=null,almKey='',disc=null;
function pPool(){var c=ls('nmsw_wx',null);if(c&&Date.now()-c.at<3*3600000&&c.cur){var b=wxBiome(c.cur)[0];return b.charAt(0).toUpperCase()+b.slice(1);}return 'Lush';}
function pPick(){
  if(!haven)return null;var all=haven.P,day=Math.floor(Date.now()/864e5),pool=pPool(),used={},found=null;
  PORDER.forEach(function(nm,k){var rows=all[nm];if(!rows||!rows.length)return;var n=rows.length,start=(day+k*5)%n,p=rows[start];
    for(var t=0;t<n;t++){var x=rows[(start+t)%n];if(!used[x[0]]){p=x;break;}}used[p[0]]=1;if(nm===pool)found=p;});
  if(!found)return null;var s=haven.sys[found[0]];
  return{pool:pool,name:String(found[1]),raw:String(found[2]),weather:String(found[3]),by:String(found[7]),galaxy:String(s[1]),glyph:String(s[2]).toUpperCase(),g:(haven.meta&&haven.meta.galaxies&&haven.meta.galaxies[s[1]])|0};
}
async function planetLoad(){
  try{var c=ls('nmsw_haven',null);
    if(c&&c.j&&Date.now()-c.at<864e5)haven=c.j;
    else{var r=await fetch(HAVEN);if(r.ok){var j=await r.json();if(j&&j.P){haven=j;lss('nmsw_haven',{j:j,at:Date.now()});}}}
    if(!haven&&c&&c.j)haven=c.j;
  }catch(e){if(!haven){var c2=ls('nmsw_haven',null);if(c2&&c2.j)haven=c2.j;}}
  var p=pPick();
  if(p){var key=p.g+'-'+p.glyph.slice(1)+'-'+p.name;var ca=ls('nmsw_alm',null);
    if(ca&&ca.key===key){almB=ca.b;almKey=key;}
    else{try{var d=await(await fetch(ALM+'?addr='+p.glyph+'&galaxy='+p.g)).json(),b=null;
        if(d&&d.ok&&d.found&&d.bodies)for(var i=0;i<d.bodies.length;i++){var x=d.bodies[i];if(String(x.name).toLowerCase()===p.name.toLowerCase()||String(x.gameName).toLowerCase()===p.name.toLowerCase()){b=x;break;}}
        if(d&&d.ok){almB=b?{portal:b.portal,weather:b.weather,sentinels:b.sentinels,disc:b.discSmall||b.disc||''}:null;almKey=key;lss('nmsw_alm',{key:key,b:almB});}}catch(e){}}
    var du=almB&&almB.disc&&/^https:/.test(almB.disc)?almB.disc:'';disc=du?await img(du):null;}
  planetDraw();
}
async function planetDraw(){
  var p=pPick();
  if(!p){var k0=new Card(null,true);k0.text('PLANET OF THE DAY',16,40,13,AMBER,'l',228);k0.text('NEEDS INTERNET',16,70,14,CYAN,'l',228);return;}
  var key=p.g+'-'+p.glyph.slice(1)+'-'+p.name,a=almKey===key?almB:null,glyph=p.glyph,weather=p.weather,sent='';
  if(a){if(a.portal&&String(a.portal).length===12)glyph=String(a.portal).toUpperCase();if(a.weather)weather=String(a.weather);if(a.sentinels)sent=String(a.sentinels);}
  var art=await img('widgets/bio_'+p.pool.toLowerCase()+'.jpg'),k=new Card(art,true),w=k.w,h=k.h,inn=12,span=w-2*inn,u=Math.min(h,w*.95);
  var sm=small();k.text(sm?'PLANET':'PLANET OF THE DAY',inn,inn+u*.07,u*.055,AMBER,'l',span-(a&&disc?u*.3:0));
  if(a&&disc){var ds=u*.26,tp=inn+u*.11;ctx.drawImage(disc,w-inn-ds,tp,ds,ds);}
  var y=h-inn,credit=a?'HAVEN · NMS ALMANAC':"DATA: VOYAGER'S HAVEN";
  k.text(sm?(a?'NMS ALMANAC':'HAVEN'):credit,w-inn,y,u*.046,DIM,'r',span);y-=u*.085;
  if(!sm){k.text(glyph,inn,y,u*.065,CYAN,'l',span);y-=u*.09;
  await k.glyphs(glyph,inn,y-u*.08,span,u*.09);y-=u*.13;}
  if(!sm){k.text(p.galaxy.toUpperCase()+(sent?' · SENTINELS: '+sent.toUpperCase():''),inn,y,u*.052,WHITE,'l',span);y-=u*.085;}
  k.text((p.raw+' · '+weather).toUpperCase(),inn,y,u*.058,AMBER,'l',span);y-=u*.09;
  k.text(p.name.toUpperCase(),inn,y,u*.11,'#fff','l',span);
  current.url=a?'https://nmsalmanac.com/planet/'+p.galaxy.toLowerCase().replace(/[\s']+/g,'-')+'/'+glyph+'?ref=nmshub-map':'';
}
function planetInit(){planetLoad();every(30*60000,planetLoad);window.addEventListener('storage',planetDraw);}

/* ---------- PORTAL CLOCK: the phone's glyph ring with lit hour and minute glyphs and moving hands ---------- */
function clockInit(){
  cv.style.display='none';var e=document.getElementById('clk');e.style.display='block';
  e.innerHTML='<img class="sw" src="widgets/clock/swirl.png" alt=""><img src="widgets/clock/ring.png" alt="NMS portal clock"><img id="lh" alt="Hour glyph"><img id="lm" alt="Minute glyph"><img id="hh" src="widgets/clock/clock_hour.png" alt=""><img id="hm" src="widgets/clock/clock_min.png" alt=""><img id="hs" src="widgets/clock/clock_sec.png" alt="">';
  var lh=document.getElementById('lh'),lm=document.getElementById('lm'),hh=document.getElementById('hh'),hm=document.getElementById('hm'),hs=document.getElementById('hs'),lastH=-1,lastM=-1;
  function tick(){var d=new Date(),h=d.getHours()%12,m=d.getMinutes(),s=d.getSeconds()+d.getMilliseconds()/1000,mi=Math.floor(((m+2)/5))%12;
    if(h!==lastH){lh.src='widgets/clock/lit_h'+h+'.png';lastH=h;}if(mi!==lastM){lm.src='widgets/clock/lit_m'+mi+'.png';lastM=mi;}
    hh.style.transform='rotate('+((h+m/60)*30)+'deg)';hm.style.transform='rotate('+((m+s/60)*6)+'deg)';hs.style.transform='rotate('+(s*6)+'deg)';}
  tick();setInterval(function(){if(!document.hidden)tick();},250);
}

/* ---------- PORTAL TIMER: countdown with the portal ring, same buttons as the Dialer widget ---------- */
function timerInit(){
  /* same behaviour as the Android Portal countdown: the ring lights a glyph a second, the gate opens over the last 16 seconds
     (amber, red for the last 5), then ARRIVED with lightning. Picture changes daily and when the gate is tapped. */
  cv.style.display='none';var t=document.getElementById('tm');t.style.display='block';
  var OPEN=16000,LAST=5000,FR='widgets/timer/';
  var st=ls('nmsw_tm2',{dur:300000,run:false,end:0,left:300000,up:false,win:OPEN,bg:0});
  var $=function(i){return document.getElementById(i);},tt=$('tmt'),tn=$('tmn'),go=$('tmgo'),sw=$('tmswirl'),shut=$('tmshut'),step=$('tmstep'),dn=$('tmdone'),fx=$('tmfx'),bgi=$('tmbg'),snb=$('tmsnd');
  function save(){lss('nmsw_tm2',st);}
  function leftMs(){return st.run?Math.max(0,st.end-Date.now()):st.left;}
  function fmt(ms){var s=Math.floor(ms/1000);return s>=3600?Math.floor(s/3600)+':'+('0'+Math.floor(s/60)%60).slice(-2)+':'+('0'+s%60).slice(-2):('0'+Math.floor(s/60)).slice(-2)+':'+('0'+s%60).slice(-2);}
  var SND=[{k:'portal',n:'Portal chime'},{k:'digital',n:'Digital alarm'},{k:'bell',n:'Bell'},{k:'sonar',n:'Sonar'},{k:'klaxon',n:'Klaxon'},{k:'off',n:'Silent'}],snd=ls('nmsw_tmsnd','portal');
  /* the real in-game voice clip appears in the list only when the clip is on this computer (local testing, not in git) */
  try{var pr=new Audio();pr.preload='metadata';pr.onloadedmetadata=function(){if(!SND.some(function(x){return x.k==='suit';})){SND.splice(SND.length-1,0,{k:'suit',n:'Suit voice'});if(ls('nmsw_tmsnd','portal')==='suit'){snd='suit';sndUi();}}};pr.onerror=function(){};pr.src='suitvoice/objective_complete.mp3';}catch(e){}
  if(snd!=='suit'&&!SND.some(function(x){return x.k===snd;}))snd='portal';
  var ac=null,ringT=null,ringStop=null;
  /* every alarm is made in the browser's own audio, so they sound clearly different and need no files. [start ms, length ms, Hz, wave, volume] */
  var TUNES={
    portal:[[0,60,660,'sine',.35],[240,80,740,'sine',.35],[450,110,830,'sine',.35],[650,700,1040,'sine',.35]],
    digital:[[0,110,1500,'square',.12],[180,110,1500,'square',.12],[360,110,1500,'square',.12],[540,110,1500,'square',.12],[900,110,1500,'square',.12],[1080,110,1500,'square',.12]],
    bell:[[0,1400,880,'sine',.4],[0,1400,1760,'sine',.15],[0,1000,2640,'sine',.08]],
    sonar:[[0,900,1200,'sine',.4],[0,900,1204,'sine',.2]],
    klaxon:[[0,420,330,'sawtooth',.2],[450,420,440,'sawtooth',.2],[900,420,330,'sawtooth',.2],[1350,420,440,'sawtooth',.2]]};
  var GAP={portal:2200,digital:1800,bell:2200,sonar:2400,klaxon:2000};
  function playOne(k){if(k==='suit'){try{var sa=new Audio('suitvoice/objective_complete.mp3');sa.volume=.8;sa.play().catch(function(){});}catch(e){}return;}if(k==='off'||!TUNES[k])return;try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();TUNES[k].forEach(function(x){var o=ac.createOscillator(),g=ac.createGain(),at=ac.currentTime+x[0]/1000,d=x[1]/1000;o.type=x[3];o.frequency.value=x[2];g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(x[4],at+.012);g.gain.setValueAtTime(x[4],at+Math.max(.02,d-.05));g.gain.exponentialRampToValueAtTime(.001,at+d+(k==='bell'||k==='sonar'?.4:.06));o.connect(g);g.connect(ac.destination);o.start(at);o.stop(at+d+.5);});}catch(e){}}
  function stopAlarm(){if(ringT){clearInterval(ringT);ringT=null;}if(ringStop){clearTimeout(ringStop);ringStop=null;}}
  function startAlarm(){stopAlarm();if(snd==='off')return;playOne(snd);if(snd==='suit')return; /* a notification voice plays once, not on repeat */ringT=setInterval(function(){playOne(snd);},GAP[snd]||2000);ringStop=setTimeout(stopAlarm,60000);}
  function sndUi(){snb.classList.toggle('off',snd==='off');snb.title='Alarm sound: '+(SND.filter(function(x){return x.k===snd;})[0]||{n:'Suit voice'}).n+' (click to change)';}
  snb.onclick=function(){stopAlarm();var i=0;SND.forEach(function(x,j){if(x.k===snd)i=j;});snd=SND[(i+1)%SND.length].k;lss('nmsw_tmsnd',snd);sndUi();playOne(snd);flash='ALARM: '+(SND.filter(function(x){return x.k===snd;})[0]||{n:'Suit voice'}).n.toUpperCase();flashUntil=Date.now()+1600;draw();};
  var flash='',flashUntil=0,lastBg=-1,lastSrc={};
  function setSrc(el,key,src,show){if(src&&lastSrc[key]!==src){lastSrc[key]=src;el.src=src;}el.style.display=show?'':'none';}
  function bgIdx(){return(((Math.floor(Date.now()/86400000)+3+(st.bg||0))%10)+10)%10;}
  function draw(){
    var l=leftMs();
    if(st.run&&l<=0){st.run=false;st.up=true;st.left=0;save();startAlarm();try{new Notification('Time up',{body:'You have arrived',silent:true});}catch(e){}l=0;}
    var run=st.run,up=!run&&st.up,opening=run&&l<=OPEN+300,red=opening&&l<=LAST+300,secs=Math.ceil(l/1000);
    var b=bgIdx();if(b!==lastBg){lastBg=b;bgi.src=FR+'pbg_'+b+'.webp';}
    tt.textContent=run?fmt(l+999):fmt(up?0:st.left+999);
    tt.style.color=opening?(red?'#ff5a45':'#ffb830'):'#eaf4ff';
    var two=function(n){return('0'+n).slice(-2);};
    if(up){sw.style.animationDuration='1.3s';shut.style.display='none';setSrc(step,'st','',false);setSrc(dn,'dn',FR+'pt_done.png',true);setSrc(fx,'fx',FR+'fx'+(Math.floor(Date.now()/120)%8)+'.png',true);}
    else if(opening){sw.style.animationDuration='3.5s';shut.style.display='none';setSrc(dn,'dn',FR+'pt_done.png',false);fx.style.display='none';
      var win=Math.max(1000,st.win||OPEN),k=Math.max(0,Math.min(15,Math.floor((win-l+150)*16/win)));setSrc(step,'st',FR+(red?'pt_red':'pt_open')+two(k)+'.png',true);}
    else{sw.style.animationDuration='9s';shut.style.display='';setSrc(dn,'dn',FR+'pt_done.png',false);fx.style.display='none';
      if(run)setSrc(step,'st',FR+'pt_run'+two((((16-secs)%16)+16)%16)+'.png',true);else setSrc(step,'st','',false);}
    var txt,col='#00e5ff';
    if(up)txt='ARRIVED';else if(opening){var w=Math.max(0,Math.min(15,16-secs));txt=w<11?'PORTAL OPENING':'PORTAL OPENING IN '+(16-w);col=w<11?'#ffb830':'#ff5a45';}else txt=run?'COUNTDOWN':'PORTAL READY';
    if(Date.now()<flashUntil){txt=flash;col='#00e5ff';}
    tn.textContent=txt;tn.style.color=col;go.textContent=run?'PAUSE':'START';
  }
  function press(k){stopAlarm();var now=Date.now();
    if(k==='go'){if(st.run){st.left=Math.max(0,st.end-now);st.run=false;}else{var l=st.left;if(l<=0)l=st.dur;if(l>0){st.run=true;st.up=false;st.end=now+l;st.win=Math.min(OPEN,l);}}}
    else if(k==='reset'){st.run=false;st.up=false;st.left=st.dur;}
    else if(k==='zero'){st.run=false;st.up=false;st.dur=0;st.left=0;}
    else{var add=(+k)*1000;if(st.run){st.end+=add;st.win=Math.min(OPEN,st.end-now);}else{var d=Math.max(0,st.left)+add;st.up=false;st.dur=d;st.left=d;}}
    save();draw();}
  t.querySelectorAll('.b div[data-k]').forEach(function(b){b.onclick=function(){press(b.dataset.k);};});
  go.onclick=function(){press('go');};$('tmrs').onclick=function(){press('reset');};$('tmzero').onclick=function(){press('zero');};
  var gd=null;$('tmgate').addEventListener('pointerdown',function(e){gd={x:e.screenX,y:e.screenY};});
  $('tmgate').addEventListener('pointerup',function(e){if(gd&&Math.abs(e.screenX-gd.x)<5&&Math.abs(e.screenY-gd.y)<5){stopAlarm();st.bg=(st.bg||0)+1;save();draw();}gd=null;});
  sndUi();draw();setInterval(draw,100);
}

/* ---------- start ---------- */
document.getElementById('x').onclick=function(){try{window.nmscW.close();}catch(e){}};
window.addEventListener('resize',function(){fit();if(current&&current.draw)current.draw();});
document.body.addEventListener('dblclick',function(e){if(e.target.closest('#form,.x,.pin,.snd,.rz,.tm .b'))return;if(ID==='home')homeForm();else if(current&&current.url)act(current.url);});
(function(){var dg=null;
  document.addEventListener('pointerdown',function(e){if(e.button!==0||e.target.closest('#form,.x,.pin,.snd,.rz,.tm .b'))return;dg={ox:e.screenX-window.screenX,oy:e.screenY-window.screenY};try{document.body.setPointerCapture(e.pointerId);}catch(x){}});
  document.addEventListener('pointermove',function(e){if(!dg)return;try{window.nmscW.moveTo(e.screenX-dg.ox,e.screenY-dg.oy);}catch(x){}});
  document.addEventListener('pointerup',function(){if(dg){dg=null;try{window.nmscW.dropped();}catch(x){}}});
})();
document.addEventListener('dragstart',function(e){e.preventDefault();});
(function(){var r=document.getElementById('rz'),on=false;
  r.addEventListener('pointerdown',function(e){e.stopPropagation();e.preventDefault();on=true;r.setPointerCapture(e.pointerId);});
  r.addEventListener('pointermove',function(e){if(on)try{window.nmscW.resize(e.screenX,e.screenY);}catch(x){}});
  r.addEventListener('pointerup',function(){if(on){on=false;try{window.nmscW.dropped();}catch(x){}}});
})();
/* one-button mode: a widget can sit as a small crystal icon; a click turns it into the real card */
(function(){var ic=document.getElementById('ic'),im=document.getElementById('icimg'),sx=0,sy=0,dn=false;
  im.src='widgets/ic_'+ID+'.png';im.alt=ID+' widget';
  if(Q.get('ico')==='1')document.body.classList.add('ico');
  var NM={status:'Exosuit',exp:'Expedition',weather:'Weather scan',home:'Home planet',pet:'Companion of the day',planet:'Planet of the day',clock:'Portal clock',timer:'Portal timer'},pn=document.getElementById('pin');
  document.getElementById('lb').textContent=NM[ID]||ID;ic.title=NM[ID]||ID;
  function flags(o){document.body.classList.toggle('fold',!!o.fold);pn.classList.toggle('on',!!o.pinned);pn.title=o.pinned?'Pinned: stays when the folder closes. Click to unpin':'Keep this card on screen when the folder closes';}
  flags({fold:Q.get('fold')==='1',pinned:Q.get('pin')==='1'});
  try{window.nmscW.onFlag(flags);}catch(e){}
  pn.onclick=function(e){e.stopPropagation();try{window.nmscW.pin();}catch(x){}};
  try{window.nmscW.onMode(function(m){var on=m==='icon';document.body.classList.toggle('ico',on);if(!on){fit();if(current&&current.draw)current.draw();}});}catch(e){}
  ic.addEventListener('pointerdown',function(e){if(e.button===0){dn=true;sx=e.screenX;sy=e.screenY;}});
  document.addEventListener('pointerup',function(e){if(dn&&document.body.classList.contains('ico')&&Math.hypot(e.screenX-sx,e.screenY-sy)<5)try{window.nmscW.expand();}catch(x){}dn=false;});
})();
fit();
var defs={status:[exoInit,exoDraw],exp:[expInit,expDraw],weather:[wxInit,wxDraw],home:[function(){homeDraw();},homeDraw],pet:[petInit,petDraw],planet:[planetInit,planetDraw],clock:[clockInit,null],timer:[timerInit,null]};
var d=defs[ID]||defs.status;current={draw:d[1],url:''};
(document.fonts&&document.fonts.load?document.fonts.load('700 20px Orbitron'):Promise.resolve()).catch(function(){}).then(function(){d[0]();});
})();
