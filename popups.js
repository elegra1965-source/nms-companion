// Laylaps' own menu: one dark panel in the family look, shared by his tap/right-click menu and the tray icon.
// The Windows menu can't be coloured or grouped, so this draws it in a small frameless window instead.
const {BrowserWindow,ipcMain,screen,globalShortcut}=require('electron');
const path=require('path'),{fileURLToPath}=require('url');
const APPDIR=path.join(__dirname,'app');
const ownMenuUrl=u=>{try{return typeof u==='string'&&u.indexOf('file:')===0&&path.resolve(fileURLToPath(u))===path.join(APPDIR,'menu.html');}catch(_){return false;}};
const str=(v,n)=>typeof v==='string'?v.slice(0,n):'';

// items -> a plain, size-limited tree (labels, ticks, sections). Anything unknown is dropped.
const TONES=/^(aq|am|st|gr|gy)$/;
const cleanRich=(items,d)=>(Array.isArray(items)?items.slice(0,80):[]).map(i=>{
  if(!i||typeof i!=='object')return null;
  if(i.type==='separator')return{kind:'sep'};
  const kind=['sec','grid','seg','foot','banner','sub'].includes(i.kind)?i.kind:'item';
  const o={kind,label:str(i.label,200),type:['radio','checkbox'].includes(i.type)?i.type:'normal'};
  if(typeof i.id==='string'&&i.id.length<=60)o.id=i.id;
  if(i.checked!==undefined)o.checked=!!i.checked;
  if(i.enabled!==undefined)o.enabled=!!i.enabled;
  if(i.keep)o.keep=true;
  if(i.hint)o.hint=str(i.hint,40);
  if(i.tone&&TONES.test(i.tone))o.tone=i.tone;
  if(i.open!==undefined)o.open=!!i.open;
  if(i.fly)o.fly=true;
  const sub=Array.isArray(i.items)?i.items:i.submenu;
  if(Array.isArray(sub)&&(d||0)<4)o.items=cleanRich(sub,(d||0)+1);
  return o;}).filter(Boolean);


// ---------- desktop widgets: one small frameless window each, remembered position, on/off from the menu ----------
const fs=require('fs');
const WSIZE={status:[260,280],exp:[260,280],weather:[260,280],home:[260,280],pet:[260,280],planet:[260,280],clock:[260,260],timer:[260,300]};
const FREE=['status','exp','weather','home','pet','planet'];
const WORDER=['status','exp','weather','home','pet','planet','clock','timer'];
function widgets(ctx,electron){
  const {app,shell}=electron;
  const file=()=>path.join(app.getPath('userData'),'widgets.json');
  let st={on:{},pos:{},size:{},scale:1,shape:'square',arrange:'free',foldLayout:'stack',fpos:null,onTop:false,fade:false,hideGame:false};let hiddenMan=false,gameOn=false,gameTimer=null,foldOpen=false,lw=null,animT=null,ex={},slot={},pin={};
  try{const j=JSON.parse(fs.readFileSync(file(),'utf8'));if(j&&typeof j==='object'){st.on=j.on||{};st.pos=j.pos||{};st.size=j.size||{};st.shape=['square','wide','tall'].includes(j.shape)?j.shape:'square';st.arrange=['free','right','left','top','bottom','folder'].includes(j.arrange)?j.arrange:'free';st.foldLayout=['stack','radial','arc','grid'].includes(j.foldLayout)?j.foldLayout:'stack';st.fpos=j.fpos&&typeof j.fpos.x==='number'?{x:j.fpos.x,y:j.fpos.y}:null;st.onTop=!!j.onTop;st.fade=!!j.fade;st.hideGame=!!j.hideGame;st.scale=[.8,1,1.3].includes(j.scale)?j.scale:1;}}catch(_){}
  const save=()=>{try{fs.writeFileSync(file(),JSON.stringify(st));}catch(_){}};
  const wins={};
  const byContents=wc=>WORDER.find(id=>wins[id]&&!wins[id].isDestroyed()&&wins[id].webContents===wc);
  const okUrl=e=>{try{return typeof e.senderFrame.url==='string'&&e.senderFrame.url.indexOf('file:')===0&&path.basename(fileURLToPath(e.senderFrame.url))==='widget.html';}catch(_){return false;}};
  const open=id=>{
    if(!WSIZE[id]||(wins[id]&&!wins[id].isDestroyed()))return;
    const [bw,bh]=WSIZE[id];let w=Math.round(bw*st.scale),h=Math.round(bh*st.scale);if(FREE.includes(id)){if(st.shape==='wide'){w=Math.round(w*1.7);h=Math.round(h*.85);}else if(st.shape==='tall'){w=Math.round(w*.8);h=Math.round(h*1.25);}}const z=st.size[id];if(z&&z.w>=120&&z.w<=900){w=Math.round(z.w);h=FREE.includes(id)&&z.h>=120&&z.h<=900?Math.round(z.h):Math.round(z.w*bh/bw);}
    if(st.arrange==='folder'){[w,h]=ex[id]?SMALLSZ[id]:[ICON,ICON];}
    let p=st.pos[id];
    if(!p||typeof p.x!=='number'){const wa=screen.getPrimaryDisplay().workArea,i=Math.max(0,WORDER.indexOf(id));p={x:wa.x+wa.width-w-24-(Math.floor(i/3)*(w+14)),y:wa.y+40+(i%3)*(h+14)};}
    const d=screen.getDisplayMatching({x:p.x,y:p.y,width:w,height:h}).workArea;
    const x=Math.max(d.x,Math.min(p.x,d.x+d.width-w)),y=Math.max(d.y,Math.min(p.y,d.y+d.height-h));
    const b=new BrowserWindow({width:w,height:h,x,y,show:false,frame:false,transparent:true,resizable:false,skipTaskbar:true,alwaysOnTop:!!st.onTop,hasShadow:false,fullscreenable:false,minimizable:false,maximizable:false,backgroundColor:'#00000000',
      webPreferences:{preload:path.join(__dirname,'widget-preload.js'),contextIsolation:true,nodeIntegration:false,sandbox:true,backgroundThrottling:true}});
    if(st.onTop)b.setAlwaysOnTop(true,'floating');b.setMenuBarVisibility(false);
    b.webContents.setWindowOpenHandler(()=>({action:'deny'}));b.webContents.on('will-navigate',e=>e.preventDefault());b.webContents.on('context-menu',e=>e.preventDefault());
    b.once('ready-to-show',()=>{try{if(!hideFor(id))b.showInactive();}catch(_){}});
    b.on('closed',()=>{delete wins[id];});
    b.__sz=[w,h];
    wins[id]=b;applyTop();b.loadFile(path.join(APPDIR,'widget.html'),{query:{w:id,fade:st.fade?'1':'0',ico:st.arrange==='folder'&&!ex[id]?'1':'0',fold:st.arrange==='folder'?'1':'0',pin:pin[id]?'1':'0'}});
  };
  const close=id=>{const b=wins[id];if(b&&!b.isDestroyed())b.destroy();delete wins[id];};
  const ICON=64;
  const SMALLSZ={status:[140,150],exp:[140,150],weather:[140,150],home:[140,150],pet:[140,150],planet:[140,150],clock:[140,140],timer:[140,164]};
  const hideFor=id=>hiddenMan||gameOn||(st.arrange==='folder'&&!foldOpen&&!pin[id]);
  // while the folder is open its icons and cards sit above other windows (so clicking elsewhere does not bury them); a pinned card stays above too
  const applyTop=()=>WORDER.forEach(id=>{const b=wins[id];if(b&&!b.isDestroyed())try{b.setAlwaysOnTop(!!(st.onTop||(st.arrange==='folder'&&(foldOpen||pin[id]))),'floating');}catch(_){}});
  const flag=id=>{const b=wins[id];if(b&&!b.isDestroyed())try{b.webContents.send('wflag',{fold:st.arrange==='folder',pinned:!!pin[id]});}catch(_){}};
  // line the switched-on widgets up along one screen edge at the small size, wrapping to a second line when the edge is full
  const arrangeNow=()=>{
    const mode=st.arrange;if(mode==='free'||mode==='folder')return;
    const ids=WORDER.filter(id=>st.on[id]);if(!ids.length)return;
    const wa=screen.getPrimaryDisplay().workArea,M=16,G=10,W0=140,H0=164;
    let line=0,pos=0;
    ids.forEach(id=>{const [w,h]=SMALLSZ[id];let x,y;
      if(mode==='right'||mode==='left'){
        if(pos+h>wa.height-2*M&&pos>0){line++;pos=0;}
        y=wa.y+M+pos;x=mode==='right'?wa.x+wa.width-M-W0-line*(W0+G):wa.x+M+line*(W0+G);pos+=h+G;
      }else{
        if(pos+w>wa.width-2*M&&pos>0){line++;pos=0;}
        x=wa.x+M+pos;y=mode==='top'?wa.y+M+line*(H0+G):wa.y+wa.height-M-h-line*(H0+G);pos+=w+G;
      }
      st.pos[id]={x:Math.round(x),y:Math.round(y)};st.size[id]={w,h};
      const b=wins[id];if(b&&!b.isDestroyed()){b.__sz=[w,h];try{b.setBounds({x:Math.round(x),y:Math.round(y),width:w,height:h});}catch(_){}}
    });
  };
  const vis=()=>{WORDER.forEach(id=>{const b=wins[id],hide=hideFor(id);if(b&&!b.isDestroyed()){try{if(hide)b.hide();else b.showInactive();}catch(_){}}});refreshLauncher();};
  // ---- folder mode: every switched-on widget folds into one small button; a click fans them out ----
  const onIds=()=>WORDER.filter(id=>st.on[id]);
  const refreshLauncher=()=>{
    const n=onIds().length,want=st.arrange==='folder'&&n>0&&!hiddenMan&&!gameOn;
    if(!want){if(lw&&!lw.isDestroyed())lw.destroy();lw=null;return;}
    if(lw&&!lw.isDestroyed()){if(lw.__n!==n){lw.__n=n;lw.loadFile(path.join(APPDIR,'launcher.html'),{query:{n:String(n)}});}return;}
    const S=58,wa=screen.getPrimaryDisplay().workArea,p=st.fpos||{x:wa.x+wa.width-S-30,y:wa.y+wa.height-S-30},d=screen.getDisplayMatching({x:p.x,y:p.y,width:S,height:S}).workArea;
    lw=new BrowserWindow({width:S,height:S,x:Math.max(d.x,Math.min(p.x,d.x+d.width-S)),y:Math.max(d.y,Math.min(p.y,d.y+d.height-S)),show:false,frame:false,transparent:true,resizable:false,skipTaskbar:true,alwaysOnTop:true,hasShadow:false,fullscreenable:false,minimizable:false,maximizable:false,backgroundColor:'#00000000',
      webPreferences:{preload:path.join(__dirname,'widget-preload.js'),contextIsolation:true,nodeIntegration:false,sandbox:true,backgroundThrottling:true}});
    lw.setAlwaysOnTop(true,'floating');lw.setMenuBarVisibility(false);lw.__n=n;
    lw.webContents.setWindowOpenHandler(()=>({action:'deny'}));lw.webContents.on('will-navigate',e=>e.preventDefault());lw.webContents.on('context-menu',e=>e.preventDefault());
    lw.once('ready-to-show',()=>{try{lw.showInactive();}catch(_){}});
    lw.on('closed',()=>{lw=null;});
    lw.loadFile(path.join(APPDIR,'launcher.html'),{query:{n:String(n)}});
  };
  let lastHub=null;
  // slot centres for the fan: small crystal icons laid out as a stack, wheel, arc or grid around the button
  const fanTargets=ids=>{
    const lb=lw.getBounds(),c={x:lb.x+lb.width/2,y:lb.y+lb.height/2},wa=screen.getDisplayMatching(lb).workArea,mx=wa.x+wa.width/2,my=wa.y+wa.height/2,sx=c.x<=mx?1:-1,sy=c.y<=my?1:-1,n=ids.length,out={},H=ICON/2,G=ICON+14;
    const fits=(x,y)=>x-H>=wa.x+4&&y-H>=wa.y+4&&x+H<=wa.x+wa.width-4&&y+H<=wa.y+wa.height-4;
    const L=st.foldLayout,SP=ICON+4,cheb=(p,q)=>Math.max(Math.abs(p.x-q.x),Math.abs(p.y-q.y));
    lastHub=null;
    if(L==='grid'){// the button is one cell of a tidy block: 8 widgets + the button = 3 x 3
      const cols=n+1>6?3:n+1>4?3:2,rows=Math.ceil((n+1)/cols),bc=sx<0?cols-1:0,br=sy<0?rows-1:0;let k=0;
      for(let r=0;r<rows&&k<n;r++)for(let q=0;q<cols&&k<n;q++){if(q===bc&&r===br)continue;out[ids[k++]]={x:c.x+(q-bc)*G,y:c.y+(r-br)*G};}}
    else if(L==='stack'){const ST=34;// a short pile: each icon half covers the one before it
      ids.forEach((id,i)=>{out[id]={x:c.x,y:c.y+sy*(50+H+i*ST)};});if(!fits(out[ids[n-1]].x,out[ids[n-1]].y)){ids.forEach((id,i)=>{out[id]={x:c.x+sx*(50+H+i*ST),y:c.y};});}}
    else if(L==='radial'){// a full wheel with the button as its hub; near an edge the whole wheel (hub too) slides inward
      let R=90;const ang=i=>-Math.PI/2+2*Math.PI*i/n,spread=r=>{let m=1e9;for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)m=Math.min(m,cheb({x:r*Math.cos(ang(i)),y:r*Math.sin(ang(i))},{x:r*Math.cos(ang(j)),y:r*Math.sin(ang(j))}));return m;};
      while(n>1&&R<260&&spread(R)<SP)R+=4;
      const m=R+H+6,cx=Math.max(wa.x+m,Math.min(c.x,wa.x+wa.width-m)),cy=Math.max(wa.y+m,Math.min(c.y,wa.y+wa.height-m));
      ids.forEach((id,i)=>{out[id]={x:cx+R*Math.cos(ang(i)),y:cy+R*Math.sin(ang(i))};});lastHub={x:cx,y:cy};}
    else{// arc: tidy curved rows (like 2, 3, 3) opening towards the middle of the screen
      const rowsN=Math.ceil(n/3),cnt=[];let left=n;for(let r=0;r<rowsN;r++){const m=Math.ceil(left/(rowsN-r));cnt.push(m);left-=m;}cnt.reverse();
      const toC0=Math.atan2(my-c.y,mx-c.x);let best=null;
      for(let off=0;off<=Math.PI&&!best;off+=.05)for(const sg of(off?[1,-1]:[1])){if(best)break;const toC=toC0+sg*off,pts=[];let ok=true;
        for(let r=0;r<rowsN&&ok;r++){const R=105+r*78,da=82/R;for(let j=0;j<cnt[r];j++){const a=toC+(j-(cnt[r]-1)/2)*da,p={x:c.x+R*Math.cos(a),y:c.y+R*Math.sin(a)};if(!fits(p.x,p.y)||cheb(p,c)<H+lb.width/2+4){ok=false;break;}pts.push(p);}}
        if(ok&&pts.every((p,i)=>pts.every((q,j)=>j<=i||cheb(p,q)>=SP-6)))best=pts;}
      ids.forEach((id,i)=>{out[id]=best?best[i]:{x:c.x+sx*(50+H+(i%4)*G),y:c.y+sy*(50+H+Math.floor(i/4)*G)};});}
    ids.forEach(id=>{const o=out[id];o.x=Math.max(wa.x+H+4,Math.min(o.x,wa.x+wa.width-H-4));o.y=Math.max(wa.y+H+4,Math.min(o.y,wa.y+wa.height-H-4));});
    return out;};
  const moveAll=(targets,done)=>{
    if(animT)clearInterval(animT);const ids=Object.keys(targets),from={};ids.forEach(id=>{const b=wins[id];if(b&&!b.isDestroyed())from[id]=b.getBounds();});
    let f=0;const N=9;animT=setInterval(()=>{f++;const t=1-Math.pow(1-f/N,3);
      ids.forEach(id=>{const b=wins[id];if(!b||b.isDestroyed()||!from[id])return;const a=from[id],g=targets[id],w=b.__sz[0],h=b.__sz[1],gx=g.x-w/2,gy=g.y-h/2;try{b.setBounds({x:Math.round(a.x+(gx-a.x)*t),y:Math.round(a.y+(gy-a.y)*t),width:w,height:h});}catch(_){}});
      if(f>=N){clearInterval(animT);animT=null;if(done)done();}},16);};
  const setMode=(id,m)=>{const b=wins[id];if(b&&!b.isDestroyed())try{b.webContents.send('wmode',m);}catch(_){}};
  const glide=(id,tx,ty,w,h,done)=>{const b=wins[id];if(!b||b.isDestroyed())return;const a=b.getBounds(),gx=tx-w/2,gy=ty-h/2;if(b.__g)clearInterval(b.__g);let f=0;const N=8;
    b.__g=setInterval(()=>{f++;const t=1-Math.pow(1-f/N,3);try{b.setBounds({x:Math.round(a.x+(gx-a.x)*t),y:Math.round(a.y+(gy-a.y)*t),width:w,height:h});}catch(_){}if(f>=N){clearInterval(b.__g);b.__g=null;if(done)done();}},16);};
  // a clear spot beside the fan (the side with most room) where a card can be dragged from; each further card is nudged along
  const awaySpot=id=>{const wa=screen.getPrimaryDisplay().workArea,ids=onIds(),pts=ids.map(i=>slot[i]).filter(Boolean);if(lw&&!lw.isDestroyed()){const lb=lw.getBounds();pts.push({x:lb.x+lb.width/2,y:lb.y+lb.height/2});}
    const [w,h]=SMALLSZ[id],M=ICON/2+10,x0=Math.min(...pts.map(p=>p.x))-M,x1=Math.max(...pts.map(p=>p.x))+M,y0=Math.min(...pts.map(p=>p.y))-M,y1=Math.max(...pts.map(p=>p.y))+M,sl=slot[id]||pts[0],k=Object.keys(ex).length;
    const opts=[{s:'l',room:x0-wa.x,need:w},{s:'r',room:wa.x+wa.width-x1,need:w},{s:'u',room:y0-wa.y,need:h},{s:'d',room:wa.y+wa.height-y1,need:h}].sort((p,q)=>(q.room>=q.need+8)-(p.room>=p.need+8)||q.room-p.room);
    const o=opts[0];let x,y;
    if(o.s==='l'){x=x0-w/2-6;y=sl.y+k*30;}else if(o.s==='r'){x=x1+w/2+6;y=sl.y+k*30;}else if(o.s==='u'){x=sl.x+k*30;y=y0-h/2-6;}else{x=sl.x+k*30;y=y1+h/2+6;}
    return{x:Math.max(wa.x+w/2+4,Math.min(x,wa.x+wa.width-w/2-4)),y:Math.max(wa.y+h/2+4,Math.min(y,wa.y+wa.height-h/2-4))};};
  const toIcon=(id,still)=>{const b=wins[id];if(!b||b.isDestroyed())return;const o=b.getBounds(),cx=o.x+o.width/2,cy=o.y+o.height/2,sp=slot[id];delete ex[id];if(b.__g){clearInterval(b.__g);b.__g=null;}
    b.__sz=[ICON,ICON];b.setBounds({x:Math.round(cx-ICON/2),y:Math.round(cy-ICON/2),width:ICON,height:ICON});setMode(id,'icon');if(sp&&!still)glide(id,sp.x,sp.y,ICON,ICON);};
  const toCard=id=>{const b=wins[id];if(!b||b.isDestroyed()||ex[id])return;const o=b.getBounds(),[w,h]=SMALLSZ[id],cx=o.x+o.width/2,cy=o.y+o.height/2,sp=awaySpot(id);
    ex[id]=true;b.__sz=[w,h];b.setBounds({x:Math.round(cx-w/2),y:Math.round(cy-h/2),width:w,height:h});setMode(id,'full');try{b.moveTop();}catch(_){}try{if(lw&&!lw.isDestroyed())lw.moveTop();}catch(_){}glide(id,sp.x,sp.y,w,h);};
  const homeLauncher=()=>{if(lw&&!lw.isDestroyed()&&lw.__home){try{lw.setBounds(lw.__home);}catch(_){}lw.__home=null;}};
  const openFan=()=>{
    if(!lw||lw.isDestroyed())return;homeLauncher();foldOpen=true;const ids=onIds(),tg=fanTargets(ids),hub=lastHub,keep={};slot=tg;ids.forEach(id=>{if(pin[id]&&ex[id]&&wins[id]&&!wins[id].isDestroyed())keep[id]=true;});ex=keep;Object.keys(pin).forEach(id=>{if(!keep[id]){delete pin[id];flag(id);}});
    if(hub){lw.__home=lw.getBounds();try{lw.setBounds({x:Math.round(hub.x-29),y:Math.round(hub.y-29),width:58,height:58});}catch(_){}}
    const lb=lw.getBounds(),cx=lb.x+lb.width/2,cy=lb.y+lb.height/2;
    ids.forEach(id=>{if(keep[id])return;const b=wins[id];if(!b||b.isDestroyed())return;b.__sz=[ICON,ICON];b.setBounds({x:Math.round(cx-ICON/2),y:Math.round(cy-ICON/2),width:ICON,height:ICON});setMode(id,'icon');});
    applyTop();vis();ids.forEach(id=>{try{wins[id]&&wins[id].moveTop();}catch(_){}});Object.keys(keep).forEach(id=>delete tg[id]);moveAll(tg);try{lw.moveTop();}catch(_){}};
  const closeFan=snap=>{
    if(!foldOpen)return;foldOpen=false;if(snap){if(animT){clearInterval(animT);animT=null;}homeLauncher();applyTop();vis();return;}
    const lb=lw.getBounds(),cx=lb.x+lb.width/2,cy=lb.y+lb.height/2,tg={};
    onIds().forEach(id=>{if(pin[id]&&ex[id])return;if(ex[id])toIcon(id,true);tg[id]={x:cx,y:cy};});moveAll(tg,()=>{const k={};Object.keys(ex).forEach(id=>{if(pin[id])k[id]=true;});ex=k;Object.keys(pin).forEach(id=>{if(!k[id]){delete pin[id];flag(id);}});homeLauncher();applyTop();vis();});};
  const okLaunch=e=>{try{return lw&&!lw.isDestroyed()&&e.sender===lw.webContents&&path.basename(fileURLToPath(e.senderFrame.url))==='launcher.html';}catch(_){return false;}};
  ipcMain.on('launcher-menu',e=>{if(!okLaunch(e)||!ctx.openMenu)return;const b=lw.getBounds();
    ctx.openMenu([{kind:'sec',label:'Widgets button',tone:'am',open:true,items:[
      {label:foldOpen?'Fold all':'Open all',id:'wl:toggle'},{label:'Hide button (Alt+Shift+W shows it)',id:'wl:hide'},{label:'Back to free placement',id:'wl:free'},{label:'Turn all widgets off',id:'wl:off'}]}],{x:b.x,y:b.y,w:b.width,h:b.height});});
  ipcMain.on('widget-pin',e=>{if(!okUrl(e))return;const id=byContents(e.sender);if(!id||st.arrange!=='folder'||!ex[id])return;if(pin[id])delete pin[id];else pin[id]=true;flag(id);applyTop();if(!foldOpen)vis();});
  ipcMain.on('widget-expand',e=>{if(!okUrl(e))return;const id=byContents(e.sender);if(id&&st.arrange==='folder'&&foldOpen)toCard(id);});
  ipcMain.on('launcher-toggle',e=>{if(!okLaunch(e))return;if(foldOpen)closeFan();else openFan();});
  ipcMain.on('launcher-dragstart',e=>{if(!okLaunch(e))return;closeFan(true);});
  ipcMain.on('launcher-move',(e,x,y)=>{if(!okLaunch(e))return;try{lw.setBounds({x,y,width:58,height:58});}catch(_){}});
  ipcMain.on('launcher-drop',e=>{if(!okLaunch(e))return;try{const b=lw.getBounds();st.fpos={x:b.x,y:b.y};save();}catch(_){}});
  const checkGame=()=>{const {execFile}=require('child_process'),o={windowsHide:true,timeout:8000},done=r=>{if(r!==gameOn){gameOn=r;vis();}};
    try{if(process.platform==='win32')execFile(path.join(process.env.SystemRoot||'C:\\Windows','System32','tasklist.exe'),['/FI','IMAGENAME eq NMS.exe','/NH','/FO','CSV'],o,(e,out)=>done(!e&&/"NMS\.exe"/i.test(out||'')));
      else if(process.platform==='darwin')execFile('/usr/bin/pgrep',['-f',"No Man's Sky.app/Contents/MacOS"],o,e=>done(!e));
      else execFile('pgrep',['-f','[\\\\/]NMS\\.exe'],o,e=>done(!e));}catch(_){}};
  const gameWatch=()=>{if(gameTimer){clearInterval(gameTimer);gameTimer=null;}if(st.hideGame){checkGame();gameTimer=setInterval(checkGame,20000);}else if(gameOn){gameOn=false;vis();}};
  const setOn=(id,on,quiet)=>{if(!WSIZE[id])return;st.on[id]=!!on;if(!quiet){arrangeNow();save();}if(on)open(id);else close(id);if(st.arrange==='folder'&&!quiet){if(foldOpen){foldOpen=false;openFan();}else vis();}};
  const stateOut=()=>({on:Object.assign({},st.on),scale:st.scale,shape:st.shape,arrange:st.arrange,foldLayout:st.foldLayout,onTop:st.onTop,fade:st.fade,hideGame:st.hideGame,hidden:hiddenMan});
  ctx.handle('widgets-get',async()=>stateOut());
  ctx.handle('widget-set',async(_e,id,on)=>{setOn(String(id),!!on);return stateOut();});
  ctx.handle('widgets-all',async(_e,on)=>{if(on&&st.arrange==='free')st.arrange='right';WORDER.forEach(id=>{st.on[id]=!!on;});arrangeNow();save();WORDER.forEach(id=>{if(on)open(id);else close(id);});if(st.arrange==='folder'){if(foldOpen){foldOpen=false;openFan();}else vis();}return stateOut();});
  ctx.handle('widgets-arrange',async(_e,m)=>{if(!['free','right','left','top','bottom','folder'].includes(m))return stateOut();
    if(animT){clearInterval(animT);animT=null;}const wasFold=st.arrange==='folder';foldOpen=false;ex={};pin={};homeLauncher();st.arrange=m;
    if(wasFold&&m!=='folder')onIds().forEach(id=>{const b=wins[id];if(b&&!b.isDestroyed()){const [w,h]=SMALLSZ[id];b.__sz=[w,h];try{const o=b.getBounds();b.setBounds({x:o.x,y:o.y,width:w,height:h});}catch(_){}setMode(id,'full');}});
    if(m==='folder'){onIds().forEach(id=>{const b=wins[id];if(b&&!b.isDestroyed()){b.__sz=[ICON,ICON];try{const o=b.getBounds();b.setBounds({x:o.x,y:o.y,width:ICON,height:ICON});}catch(_){}setMode(id,'icon');}});}
    else arrangeNow();
    save();vis();WORDER.forEach(flag);return stateOut();});
  ctx.handle('widgets-foldlayout',async(_e,l)=>{if(!['stack','radial','arc','grid'].includes(l))return stateOut();st.foldLayout=l;save();if(foldOpen){foldOpen=false;openFan();}return stateOut();});
  ctx.handle('widgets-pref',async(_e,k,v)=>{v=!!v;
    if(k==='onTop'){st.onTop=v;applyTop();}
    else if(k==='fade'){st.fade=v;WORDER.forEach(id=>{if(wins[id]){close(id);open(id);}});}
    else if(k==='hideGame'){st.hideGame=v;gameWatch();}
    save();return stateOut();});
  ctx.handle('widgets-hidden',async(_e,v)=>{hiddenMan=!!v;vis();return stateOut();});
  ctx.handle('widgets-shape',async(_e,s)=>{if(!['square','wide','tall'].includes(s))return stateOut();st.shape=s;st.arrange='free';st.size={};save();WORDER.forEach(id=>{if(st.on[id]){close(id);open(id);}});return stateOut();});
  ctx.handle('widgets-scale',async(_e,s)=>{s=+s;if(![.8,1,1.3].includes(s))return stateOut();st.scale=s;st.arrange='free';st.size={};save();WORDER.forEach(id=>{if(st.on[id]){close(id);open(id);}});return stateOut();});
  ipcMain.handle('widget-close',e=>{if(!okUrl(e))return false;const id=byContents(e.sender);if(id){if(st.arrange==='folder'&&ex[id]){if(pin[id]){delete pin[id];flag(id);applyTop();}if(foldOpen)toIcon(id);else{toIcon(id,true);vis();}}else setOn(id,false);}return true;});
  ipcMain.handle('widget-open',(e,u)=>{if(!okUrl(e))return false;if(typeof u==='string'&&/^https:\/\//.test(u))shell.openExternal(u);return true;});
  ipcMain.on('widget-move',(e,x,y)=>{if(!okUrl(e))return;const id=byContents(e.sender);if(id)try{const sz=wins[id].__sz;wins[id].setBounds({x,y,width:sz[0],height:sz[1]});}catch(_){}});
  ipcMain.on('widget-resize',(e,sx,sy)=>{if(!okUrl(e))return;const id=byContents(e.sender);if(!id)return;try{const b=wins[id].getBounds(),[bw,bh]=WSIZE[id];let w=Math.max(130,Math.min(900,sx-b.x)),h;
    if(FREE.includes(id)){h=Math.max(130,Math.min(900,sy-b.y));const asp=w/h;if(asp>2.4)h=Math.round(w/2.4);else if(asp<.6)w=Math.round(h*.6);}else h=Math.round(w*bh/bw);
    wins[id].__sz=[w,h];wins[id].setBounds({x:b.x,y:b.y,width:w,height:h});}catch(_){}});
  ipcMain.on('widget-dropped',e=>{if(!okUrl(e))return;const id=byContents(e.sender);if(!id)return;try{const b=wins[id].getBounds(),sz=wins[id].__sz,pp=st.pos[id];wins[id].setBounds({x:b.x,y:b.y,width:sz[0],height:sz[1]});if(st.arrange==='folder')return;if(st.arrange!=='folder'&&pp&&(Math.abs(pp.x-b.x)>3||Math.abs(pp.y-b.y)>3))st.arrange='free';st.pos[id]={x:b.x,y:b.y};st.size[id]={w:sz[0],h:sz[1]};save();}catch(_){}});
  const menu=id=>{if(id==='wl:toggle'){if(foldOpen)closeFan();else openFan();}else if(id==='wl:hide'){hiddenMan=true;vis();}else if(id==='wl:free'){foldOpen=false;ex={};pin={};homeLauncher();st.arrange='free';onIds().forEach(i=>{const b=wins[i];if(b&&!b.isDestroyed()){const [w,h]=SMALLSZ[i];b.__sz=[w,h];try{const o=b.getBounds();b.setBounds({x:o.x,y:o.y,width:w,height:h});}catch(_){}setMode(i,'full');}});save();vis();WORDER.forEach(flag);}else if(id==='wl:off'){WORDER.forEach(i=>{st.on[i]=false;close(i);});foldOpen=false;ex={};homeLauncher();save();vis();}};
  return{menu,restore:()=>{WORDER.forEach(id=>{if(st.on[id])open(id);});refreshLauncher();try{globalShortcut.register('Alt+Shift+W',()=>{hiddenMan=!hiddenMan;vis();});}catch(_){}gameWatch();}};
}

module.exports=function setup(ctx){
  // ctx: {getWin:()=>BrowserWindow, send:(ch,data)=>void, trusted:e=>bool, setMenuOpen:b=>void}
  let mw=null,ready=false,isOpen=false,closedAt=0,pending=null,anchor=null,wh={w:240,h:200};

  // which side the panel (and its side-flyout) opens on: right of Laylaps if the main panel plus a flyout fit, otherwise left
  const dirOf=()=>{let a=anchor;if(!a){const c=screen.getCursorScreenPoint();a={x:c.x,y:c.y,w:0,h:0};}
    const d=screen.getDisplayNearestPoint({x:a.x+Math.round(a.w/2),y:a.y+Math.round(a.h/2)}).workArea;
    return a.x+a.w+4+476<=d.x+d.width?'r':'l';};
  const place=()=>{
    if(!mw||mw.isDestroyed())return;
    let a=anchor;const wn=ctx.getWin();
    if(!a){const c=screen.getCursorScreenPoint();a={x:c.x,y:c.y,w:0,h:0};}
    const d=screen.getDisplayNearestPoint({x:a.x+Math.round(a.w/2),y:a.y+Math.round(a.h/2)}).workArea;
    const w=Math.min(wh.w,d.width),h=Math.min(wh.h,d.height);
    let x=dirOf()==='r'?a.x+a.w+4:a.x-w-4;x=Math.max(d.x,Math.min(x,d.x+d.width-w));
    let y=a.y;y=Math.max(d.y,Math.min(y,d.y+d.height-h));
    mw.setBounds({x:Math.round(x),y:Math.round(y),width:Math.round(w),height:Math.round(h)});
  };
  const close=()=>{
    if(!isOpen)return;isOpen=false;closedAt=Date.now();ctx.setMenuOpen(false);
    try{if(mw&&!mw.isDestroyed())mw.hide();}catch(_){}
  };
  const make=()=>{
    mw=new BrowserWindow({width:240,height:200,show:false,frame:false,transparent:true,resizable:false,skipTaskbar:true,alwaysOnTop:true,hasShadow:false,fullscreenable:false,minimizable:false,maximizable:false,backgroundColor:'#00000000',
      webPreferences:{preload:path.join(__dirname,'menu-preload.js'),contextIsolation:true,nodeIntegration:false,sandbox:true,backgroundThrottling:false}});
    mw.setAlwaysOnTop(true,'screen-saver');mw.setMenuBarVisibility(false);
    mw.webContents.setWindowOpenHandler(()=>({action:'deny'}));
    mw.webContents.on('will-navigate',e=>e.preventDefault());
    mw.webContents.on('context-menu',e=>e.preventDefault());
    mw.on('blur',()=>setTimeout(close,0));
    mw.on('closed',()=>{mw=null;ready=false;isOpen=false;ctx.setMenuOpen(false);});
    mw.webContents.once('did-finish-load',()=>{ready=true;if(pending){const p=pending;pending=null;push(p);}});
    mw.loadFile(path.join(APPDIR,'menu.html'));
  };
  const push=items=>{try{const d=screen.getDisplayNearestPoint(anchor?{x:anchor.x,y:anchor.y}:screen.getCursorScreenPoint()).workArea;mw.webContents.send('menu-init',{items,dir:dirOf(),maxH:Math.max(160,d.height-8)});}catch(_){}};
  const guard=e=>mw&&!mw.isDestroyed()&&e.sender===mw.webContents&&ownMenuUrl(e.senderFrame&&e.senderFrame.url);

  ipcMain.handle('menu-size',(e,w,h)=>{if(!guard(e))return false;if(w>0&&h>0){wh={w:Math.min(w,760),h:Math.min(h,2000)};place();
      if(isOpen&&!mw.isVisible()){mw.showInactive();mw.focus();}}return true;});
  ipcMain.handle('menu-pick',(e,id,keep)=>{if(!guard(e))return false;if(typeof id==='string'&&id.indexOf('wl:')===0){try{if(wd)wd.menu(id);}catch(_){}}else ctx.send('menu-click',id);if(!keep)close();return true;});
  ipcMain.handle('menu-close',e=>{if(!guard(e))return false;close();return true;});

  const wd=ctx.handle?widgets(ctx,require('electron')):null;
  const api={
    widgets:wd,
    isOpen:()=>isOpen,
    close,
    // returns true when it opened (or toggled closed)
    open(items,anch){
      if(isOpen){close();return true;}
      if(Date.now()-closedAt<280)return true;          // the click that just closed it (click-away) must not reopen it
      const wn=ctx.getWin();
      anchor=anch||null;
      if(!anchor&&wn&&!wn.isDestroyed()){const b=wn.getBounds();if(b.width<=700)anchor={x:b.x,y:b.y,w:b.width,h:b.height};}
      const list=cleanRich(items,0);
      isOpen=true;ctx.setMenuOpen(true);
      if(!mw||mw.isDestroyed()){make();pending=list;}else if(ready){push(list);}else pending=list;
      return true;
    }
  };
  ctx.openMenu=(i,a)=>api.open(i,a);
  return api;
};
