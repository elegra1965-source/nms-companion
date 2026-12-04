const {app,BrowserWindow,Menu,Tray,Notification,globalShortcut,ipcMain,nativeImage,shell,screen,systemPreferences}=require('electron');
const path=require('path'),fs=require('fs'),os=require('os');
app.setAppUserModelId('app.nomansskyhub.companion');
if(!app.requestSingleInstanceLock()){app.quit();}
let win=null,tray=null,opts={width:460,height:760,minWidth:380,minHeight:560,frame:true,alwaysOnTop:false,transparent:false,resizable:true,hasShadow:true};
const send=(c,d)=>{if(win&&!win.isDestroyed())win.webContents.send(c,d);};
const fitB=(b,o)=>{try{const d=screen.getDisplayMatching(b).workArea;let{x,y,width,height}=b;const ov=o&&o.transparent&&o.frame===false;
  if(ov){x=Math.max(Math.round(d.x-width/2),Math.min(x,Math.round(d.x+d.width-width/2)));y=Math.max(Math.round(d.y-height/2),Math.min(y,Math.round(d.y+d.height-height/2)));}
  else{width=Math.min(width,d.width);height=Math.min(height,d.height);x=Math.max(d.x,Math.min(x,d.x+d.width-width));y=Math.max(d.y,Math.min(y,d.y+d.height-height));}
  return{x,y,width,height};}catch(_){return b;}};
const refit=()=>{try{if(win&&!win.isDestroyed()&&win.isVisible())win.setBounds(fitB(win.getBounds(),opts));}catch(_){}};
const home=p=>{if(typeof p!=='string')return p;if(p.startsWith('~/Documents'))return path.join(app.getPath('documents'),p.slice(11));if(p.startsWith('~'))return path.join(os.homedir(),p.slice(1));return p;};
function create(o,bounds){
  const old=win;
  const w=new BrowserWindow({width:o.width,height:o.height,minWidth:o.minWidth,minHeight:o.minHeight,frame:o.frame,alwaysOnTop:!!o.alwaysOnTop,transparent:!!o.transparent,resizable:o.resizable!==false,hasShadow:o.hasShadow!==false,
    backgroundColor:o.transparent?'#00000000':'#05090f',autoHideMenuBar:true,icon:path.join(__dirname,'build','icon.png'),show:false,
    ...(bounds?(()=>{const f=fitB({x:bounds.x,y:bounds.y,width:o.width,height:o.height},o);return{x:f.x,y:f.y};})():{}),
    webPreferences:{preload:path.join(__dirname,'preload.js'),contextIsolation:true,nodeIntegration:false,backgroundThrottling:false,autoplayPolicy:'no-user-gesture-required'}});
  if(o.alwaysOnTop)w.setAlwaysOnTop(true,'screen-saver');
  w.setMenuBarVisibility(false);
  w.loadFile(path.join(__dirname,'app','index.html'));
  w.once('ready-to-show',()=>{w.show();if(old&&!old.isDestroyed()){old.removeAllListeners('closed');old.destroy();}});
  w.on('hide',()=>{try{w.webContents.send('win-vis',false);}catch(_){}});w.on('show',()=>{try{w.webContents.send('win-vis',true);}catch(_){}});
  w.on('close',e=>{if(!app.quitting&&tray){e.preventDefault();w.hide();}});
  w.webContents.setWindowOpenHandler(({url})=>{if(/^https:/.test(url))shell.openExternal(url);return {action:'deny'};});
  w.webContents.on('will-navigate',(e,url)=>{if(!url.startsWith('file:')){e.preventDefault();if(/^https:/.test(url))shell.openExternal(url);}});
  win=w;opts=o;
}
app.on('second-instance',()=>{if(win&&!win.isDestroyed()){centerWin();win.show();win.focus();}else if(app.isReady()){create(opts);}});
app.on('before-quit',()=>{app.quitting=true;});
app.whenReady().then(()=>{create(opts);['display-removed','display-metrics-changed','display-added'].forEach(e=>screen.on(e,()=>setTimeout(refit,400)));});
app.on('window-all-closed',()=>{});
app.on('will-quit',()=>globalShortcut.unregisterAll());

// ---- desktop API shim backends ----
const mkMenu=items=>Menu.buildFromTemplate((items||[]).map(i=>{const o={...i};if(i.id){o.click=()=>send('menu-click',i.id);}if(i.type==='radio'||i.type==='checkbox'){o.checked=!!i.checked;}delete o.id;return o;}));
ipcMain.handle('win-set',async(_e,o)=>{const b=win.getBounds();const n={...opts,...o};
  const flagsChanged=['frame','transparent','alwaysOnTop','resizable','hasShadow'].some(k=>!!n[k]!==!!opts[k]&&!(k==='resizable'&&n[k]===undefined)&&!(k==='hasShadow'&&n[k]===undefined));
  if(flagsChanged){const dw=screen.getDisplayMatching(b).workArea,nw=n.width||b.width,nh=n.height||b.height;const ctr=n.frame!==false&&!n.transparent;create(n,ctr?{x:Math.round(dw.x+(dw.width-nw)/2),y:Math.round(dw.y+(dw.height-nh)/2)}:{x:b.x,y:b.y});return true;}
  opts=n;win.setMinimumSize(n.minWidth||100,n.minHeight||100);if(n.width&&n.height){win.setSize(n.width,n.height);refit();}return true;});
ipcMain.handle('win-place',async(_e,o)=>{const b=win.getBounds();const w=o.width||b.width,h=o.height||b.height;win.setMinimumSize(Math.min(w,100),Math.min(h,100));win.setBounds(fitB({x:b.x,y:b.y,width:w,height:h},opts));return true;});
ipcMain.handle('win-get',async()=>win.getBounds());
ipcMain.handle('win-areas',async()=>screen.getAllDisplays().map(d=>d.workArea));
ipcMain.handle('win-setb',async(_e,b)=>{win.setBounds(fitB(b,opts));return true;});
ipcMain.handle('sys-idle',async()=>require('electron').powerMonitor.getSystemIdleTime());
const centerWin=()=>{try{if(!win||win.isDestroyed()||win.isVisible())return;const b=win.getBounds();const d=screen.getDisplayNearestPoint(screen.getCursorScreenPoint()).workArea;win.setBounds({x:Math.round(d.x+(d.width-b.width)/2),y:Math.round(d.y+(d.height-b.height)/2),width:b.width,height:b.height});}catch(_){}};
// ---- Laylaps voice: serve the bundled offline speech model to the page on localhost only ----
let vSrv=null,vPort=0;const vMap={};
const VBASE='https://github.com/elegra1965-source/nms-companion/releases/download/voice-models/voice-';
const VLANGS=['pt-BR','es','de','nl','pl','fr','it'];
const vFile=l=>path.join(app.getPath('userData'),'voice',l+'.tar.gz');
const vDl=(url,dest,prog,hops)=>new Promise((ok,no)=>{
  if((hops||0)>6)return no(new Error('redirects'));
  const https=require('https');
  const rq=https.get(url,{headers:{'user-agent':'nms-companion'}},res=>{
    if(res.statusCode>=300&&res.statusCode<400&&res.headers.location){res.resume();return vDl(new URL(res.headers.location,url).toString(),dest,prog,(hops||0)+1).then(ok,no);}
    if(res.statusCode!==200){res.resume();return no(new Error('http '+res.statusCode));}
    const tot=+res.headers['content-length']||0;let got=0,last=-1;
    fs.mkdirSync(path.dirname(dest),{recursive:true});
    const part=dest+'.part',out=fs.createWriteStream(part);
    res.on('data',c=>{got+=c.length;if(tot){const pc=Math.floor(got*100/tot);if(pc!==last&&pc%2===0){last=pc;try{prog(pc);}catch(e){}}}});
    res.pipe(out);
    out.on('finish',()=>{try{if(fs.statSync(part).size<1e6){fs.unlinkSync(part);return no(new Error('small'));}fs.renameSync(part,dest);ok();}catch(e){no(e);}});
    out.on('error',no);res.on('error',no);
  });
  rq.setTimeout(30000,()=>rq.destroy(new Error('timeout')));rq.on('error',no);
});
ipcMain.handle('voice-model-url',async(_e,lang)=>{try{
  lang=String(lang||'en');
  let key='en',file;
  if(lang==='en'||!VLANGS.includes(lang)){file=path.join(__dirname,'app','model','model.tar.gz');}
  else{
    key=lang;file=vFile(lang);
    if(!fs.existsSync(file)||fs.statSync(file).size<1e6){
      await vDl(VBASE+lang+'.tar.gz',file,pc=>{try{win.webContents.send('voice-dl',{pct:pc,lang});}catch(e){}});
    }
  }
  if(!fs.existsSync(file))return null;
  const size=fs.statSync(file).size;if(size<1e6)return null;
  vMap[key]=file;
  if(!vSrv){
    vSrv=require('http').createServer((req,res)=>{
      const m=/^\/([A-Za-z-]+)\.tar\.gz/.exec(req.url||'');const f=m&&vMap[m[1]];
      if(!f){res.writeHead(404);return res.end();}
      res.writeHead(200,{'Content-Type':'application/gzip','Content-Length':fs.statSync(f).size,'Access-Control-Allow-Origin':'*','Cache-Control':'no-store'});fs.createReadStream(f).pipe(res);});
    await new Promise((ok2,no2)=>{vSrv.once('error',no2);vSrv.listen(0,'127.0.0.1',ok2);});
    vPort=vSrv.address().port;
  }
  return 'http://127.0.0.1:'+vPort+'/'+key+'.tar.gz';
}catch(e){return null;}});
ipcMain.handle('voice-mic',async()=>{try{if(process.platform==='darwin'&&systemPreferences.askForMediaAccess)return await systemPreferences.askForMediaAccess('microphone');}catch(e){}return true;});
ipcMain.handle('app-quit',async()=>{app.quitting=true;try{if(tray)tray.destroy();}catch(_){}app.quit();return true;});
ipcMain.handle('win-hide',async()=>{win.hide();return true;});
ipcMain.handle('win-show',async()=>{if(!win.isVisible())centerWin();win.show();win.focus();return true;});
ipcMain.handle('menu-popup',async(_e,items)=>{mkMenu(items).popup({window:win});return true;});
ipcMain.handle('tray-set',async(_e,o)=>{
  const img=nativeImage.createFromPath(path.join(__dirname,'build','tray.png'));
  if(!tray){tray=new Tray(img);tray.on('click',()=>{if(win){centerWin();win.show();win.focus();}});}else tray.setImage(img);
  tray.setToolTip((o.toolTip||'NMS Companion')+(o.title?'  ·  '+o.title:''));tray.setContextMenu(mkMenu(o.menu));return true;});
ipcMain.handle('gs-register',async(_e,acc)=>{try{globalShortcut.unregister(acc);return globalShortcut.register(acc,()=>send('gs',acc));}catch(e){return false;}});
ipcMain.handle('notify',async(_e,o)=>{try{new Notification({title:o.title||'NMS Companion',body:o.body||'',silent:false}).show();}catch(e){}return true;});
ipcMain.handle('fs',async(_e,{op,p,data,enc,rec})=>{p=home(p);
  if(op==='mkdir'){fs.mkdirSync(p,{recursive:true});return true;}
  if(op==='write'){fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,typeof data==='string'?data:Buffer.from(data));return true;}
  if(op==='append'){fs.mkdirSync(path.dirname(p),{recursive:true});fs.appendFileSync(p,data,'utf8');return true;}
  if(op==='read'){return fs.readFileSync(p,'utf8');}
  throw new Error('bad op');});
ipcMain.handle('pets-data',async()=>{try{const r=await fetch('https://atlas.nomansskyhub.app/assets/nms-pets.json',{headers:{'user-agent':'nms-companion'}});if(!r.ok)return null;const j=await r.json();return(j&&Array.isArray(j.p)&&Array.isArray(j.t)&&j.g)?j:null;}catch(_){return null;}});
ipcMain.handle('open-path',async(_e,p)=>{p=home(p);if(!fs.existsSync(p))throw new Error('missing');const r=await shell.openPath(p);if(r)throw new Error(r);return true;});
const REL='https://github.com/elegra1965-source/nms-companion/releases/latest/download/';
const dlName=()=>process.platform==='win32'?'NMS-Companion-Setup.exe':process.platform==='darwin'?('NMS-Companion-Mac-'+(process.arch==='arm64'?'arm64':'x64')+'.dmg'):'NMS-Companion-Linux.AppImage';
const pendF=()=>path.join(app.getPath('userData'),'pending-update.json');
const pendRead=()=>{try{const o=JSON.parse(fs.readFileSync(pendF(),'utf8'));return o;}catch(_){return null;}};
ipcMain.handle('app-update',async()=>{const version=app.getVersion();let blocked=null;const pd=pendRead();
  if(pd&&pd.to){const cmp=(a,b)=>{const x=String(a).split('.').map(Number),y=String(b).split('.').map(Number);for(let i=0;i<3;i++){if((x[i]||0)!==(y[i]||0))return(x[i]||0)>(y[i]||0)?1:-1;}return 0;};
    if(cmp(version,pd.to)>=0){try{fs.unlinkSync(pendF());}catch(_){}}else if(Date.now()-pd.at<14*864e5)blocked=pd.to;}
  try{const r=await fetch('https://api.github.com/repos/elegra1965-source/nms-companion/releases/latest',{headers:{'user-agent':'nms-companion'}});if(!r.ok){try{const q=await fetch('https://github.com/elegra1965-source/nms-companion/releases/latest',{redirect:'manual',headers:{'user-agent':'nms-companion'}});const loc=q.headers.get('location')||'';const m=loc.match(/\/tag\/v?([0-9.]+)$/);if(m)return {version,blocked,latest:m[1],major:''};}catch(_){}return {version,blocked,error:r.status};}const j=await r.json();return {version,blocked,latest:String(j.tag_name||'').replace(/^v/,''),major:((String(j.body||'').match(/^MAJOR:\s*(.+)$/m)||[])[1]||'').trim()};}catch(e){return {version,blocked,error:1};}});
ipcMain.handle('app-download',async(e)=>{
  const send=t=>{try{e.sender.send('app-upd',t);}catch(_){}};
  if(process.platform==='win32'&&app.isPackaged&&!process.env.PORTABLE_EXECUTABLE_DIR){
    try{const {autoUpdater}=require('electron-updater');autoUpdater.autoDownload=false;autoUpdater.autoInstallOnAppQuit=false;
      autoUpdater.removeAllListeners();
      const t0=Date.now();autoUpdater.on('download-progress',p=>send(Date.now()-t0>4000?'Downloading '+Math.round(p.percent)+'%':'Downloading...'));
      autoUpdater.on('update-downloaded',inf=>{try{fs.writeFileSync(pendF(),JSON.stringify({to:inf&&inf.version,at:Date.now()}));}catch(_){}send('Opening the installer, click through it to finish...');setTimeout(()=>{app.quitting=true;autoUpdater.quitAndInstall(false,true);},4000);});
      autoUpdater.on('error',er=>{try{fs.appendFileSync(path.join(app.getPath('documents'),'NMS Companion','update.log'),new Date().toISOString()+' '+String(er&&er.stack||er)+'\n');}catch(_){}send('Update failed, opening the download instead.');shell.openExternal(REL+dlName());});
      const r=await autoUpdater.checkForUpdates();if(!r||!r.updateInfo){shell.openExternal(REL+dlName());return true;}
      send('Downloading...');await autoUpdater.downloadUpdate();return true;
    }catch(err){send('Update failed, opening the download instead.');}
  }
  shell.openExternal(REL+dlName());return true;});
ipcMain.handle('app-uninstall',async()=>{
  if(process.platform==='win32'){shell.openExternal('ms-settings:appsfeatures');return 'Windows Settings opened: find NMS Companion in the list and choose Uninstall. If you use the portable version, just delete the file. Your saved files stay in Documents/NMS Companion.';}
  if(process.platform==='darwin')return 'Drag NMS Companion from Applications to the Bin. Your saved files stay in Documents/NMS Companion.';
  return 'Delete the AppImage file. Your saved files stay in Documents/NMS Companion.';});
// Atlas with the user's own Claude key (one request per call, no server of ours involved)
ipcMain.handle('ai',async(_e,{key,body})=>{
  const models=['claude-haiku-4-5-20251001','claude-sonnet-4-6'];let last={status:0,text:''};
  for(const m of models){
    try{const r=await fetch('https://api.anthropic.com/v1/messages',{method:'POST',headers:{'content-type':'application/json','x-api-key':key,'anthropic-version':'2023-06-01'},body:JSON.stringify({...body,model:m})});
      const t=await r.text();if(r.ok)return {ok:true,json:JSON.parse(t)};last={status:r.status,text:t.slice(0,300)};if(r.status===401||r.status===429)break;}
    catch(e){last={status:0,text:String(e).slice(0,200)};}
  }
  return {ok:false,...last};});
