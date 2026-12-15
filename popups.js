// Laylaps' own menu: one dark panel in the family look, shared by his tap/right-click menu and the tray icon.
// The Windows menu can't be coloured or grouped, so this draws it in a small frameless window instead.
const {BrowserWindow,ipcMain,screen}=require('electron');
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
  const sub=Array.isArray(i.items)?i.items:i.submenu;
  if(Array.isArray(sub)&&(d||0)<4)o.items=cleanRich(sub,(d||0)+1);
  return o;}).filter(Boolean);

module.exports=function setup(ctx){
  // ctx: {getWin:()=>BrowserWindow, send:(ch,data)=>void, trusted:e=>bool, setMenuOpen:b=>void}
  let mw=null,ready=false,isOpen=false,closedAt=0,pending=null,anchor=null,wh={w:240,h:200};

  const place=()=>{
    if(!mw||mw.isDestroyed())return;
    let a=anchor;const wn=ctx.getWin();
    if(!a){const c=screen.getCursorScreenPoint();a={x:c.x,y:c.y,w:0,h:0};}
    const d=screen.getDisplayNearestPoint({x:a.x+Math.round(a.w/2),y:a.y+Math.round(a.h/2)}).workArea;
    const w=Math.min(wh.w,d.width),h=Math.min(wh.h,d.height);
    let x=a.x+a.w+4;if(x+w>d.x+d.width)x=a.x-w-4;x=Math.max(d.x,Math.min(x,d.x+d.width-w));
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
  const push=items=>{try{const d=screen.getDisplayNearestPoint(anchor?{x:anchor.x,y:anchor.y}:screen.getCursorScreenPoint()).workArea;mw.webContents.send('menu-init',{items,maxH:Math.max(160,d.height-8)});}catch(_){}};
  const guard=e=>mw&&!mw.isDestroyed()&&e.sender===mw.webContents&&ownMenuUrl(e.senderFrame&&e.senderFrame.url);

  ipcMain.handle('menu-size',(e,w,h)=>{if(!guard(e))return false;if(w>0&&h>0){wh={w:Math.min(w,700),h:Math.min(h,2000)};place();
      if(isOpen&&!mw.isVisible()){mw.showInactive();mw.focus();}}return true;});
  ipcMain.handle('menu-pick',(e,id,keep)=>{if(!guard(e))return false;ctx.send('menu-click',id);if(!keep)close();return true;});
  ipcMain.handle('menu-close',e=>{if(!guard(e))return false;close();return true;});

  return{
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
};
