const T0=Date.now();const lg=m=>{try{console.log('[start +'+(Date.now()-T0)+'ms] '+m);}catch(_){}};
const {app,BrowserWindow,Menu,Tray,Notification,globalShortcut,ipcMain,nativeImage,shell,screen,systemPreferences,session,utilityProcess,clipboard}=require('electron');
const path=require('path'),fs=require('fs'),os=require('os'),{fileURLToPath}=require('url');
app.setAppUserModelId('app.nomansskyhub.companion');
// Electron 38+ starts natively on Wayland, where apps may not position windows or stay on top (float mode needs both): ask for X11/XWayland instead. NMSC_WAYLAND=1 opts out.
if(process.platform==='linux'&&!process.env.NMSC_WAYLAND)app.commandLine.appendSwitch('ozone-platform-hint','x11');
if(!app.requestSingleInstanceLock()){app.quit();}
let trayItems=[];let win=null,tray=null,opts={width:460,height:760,minWidth:380,minHeight:560,frame:true,alwaysOnTop:false,transparent:false,resizable:true,hasShadow:true};
const send=(c,d)=>{if(win&&!win.isDestroyed())win.webContents.send(c,d);};
const fitB=(b,o)=>{try{const d=screen.getDisplayMatching(b).workArea;let{x,y,width,height}=b;const ov=o&&o.transparent&&o.frame===false;
  if(ov){x=Math.max(Math.round(d.x-width/2),Math.min(x,Math.round(d.x+d.width-width/2)));y=Math.max(Math.round(d.y-height/2),Math.min(y,Math.round(d.y+d.height-height/2)));}
  else{width=Math.min(width,d.width);height=Math.min(height,d.height);x=Math.max(d.x,Math.min(x,d.x+d.width-width));y=Math.max(d.y,Math.min(y,d.y+d.height-height));}
  return{x,y,width,height};}catch(_){return b;}};
const refit=()=>{try{if(win&&!win.isDestroyed()&&win.isVisible())win.setBounds(fitB(win.getBounds(),opts));}catch(_){}};
const home=p=>{if(typeof p!=='string')return p;if(p.startsWith('~/Documents'))return path.join(app.getPath('documents'),p.slice(11));if(p.startsWith('~'))return path.join(os.homedir(),p.slice(1));return p;};

// ---- who may talk to the main process: only our own page (app/index.html) in the app window ----
const APPDIR=path.join(__dirname,'app');
const ownUrl=u=>{try{if(typeof u!=='string'||u.indexOf('file:')!==0)return false;const f=path.resolve(fileURLToPath(u)),r=path.relative(APPDIR,f);return !r.startsWith('..')&&!path.isAbsolute(r);}catch(_){return false;}};
const trusted=e=>{try{return !!win&&!win.isDestroyed()&&e.sender===win.webContents&&e.senderFrame===e.sender.mainFrame&&ownUrl(e.senderFrame.url);}catch(_){return false;}};
const retired=new WeakSet();
const handle=(ch,fn)=>ipcMain.handle(ch,(e,...a)=>{if(retired.has(e.sender))return new Promise(()=>{});if(!trusted(e))throw new Error('not allowed');return fn(e,...a);});
const num=(v,lo,hi)=>{v=+v;return Number.isFinite(v)?Math.min(hi,Math.max(lo,Math.round(v))):undefined;};
const str=(v,n)=>typeof v==='string'?v.slice(0,n):'';
const winOpts=o=>{o=(o&&typeof o==='object')?o:{};const r={};
  for(const k of ['width','height','minWidth','minHeight']){const v=num(o[k],0,10000);if(v!==undefined)r[k]=v;}
  for(const k of ['x','y']){const v=num(o[k],-20000,20000);if(v!==undefined)r[k]=v;}
  for(const k of ['frame','transparent','alwaysOnTop','resizable','hasShadow']){if(o[k]!==undefined)r[k]=!!o[k];}
  return r;};
const cleanMenu=(items,d)=>(Array.isArray(items)?items.slice(0,60):[]).map(i=>{if(!i||typeof i!=='object')return null;
  const t=['normal','separator','radio','checkbox'].includes(i.type)?i.type:'normal';
  if(t==='separator')return{type:'separator'};
  const o={label:str(i.label,200),type:t};if(typeof i.id==='string'&&i.id.length<=60)o.id=i.id;
  if(i.checked!==undefined)o.checked=!!i.checked;if(i.enabled!==undefined)o.enabled=!!i.enabled;
  if(Array.isArray(i.submenu)&&(d||0)<2){o.submenu=cleanMenu(i.submenu,(d||0)+1);o.type='submenu';}return o;}).filter(Boolean);
const ACCEL=/^(?:(?:Ctrl|Control|Alt|Shift|Command|Cmd|CommandOrControl|CmdOrCtrl|Super|Meta)\+){1,3}(?:[A-Za-z0-9]|F\d{1,2})$/;
// right-click in a text box (or on selected text): Electron has no menu of its own, so paste did nothing
async function editMenu(w,p){
  if(!p.isEditable&&!(p.selectionText||'').trim())return;
  let l=['Cut','Copy','Paste','Select all'];
  try{l=await w.webContents.executeJavaScript("['Cut','Copy','Paste','Select all'].map(s=>window.NMSI?window.NMSI.T(s):s)");}catch(_){}
  if(w.isDestroyed())return;const f=p.editFlags||{};
  const t=p.isEditable?[{role:'cut',label:l[0],enabled:!!f.canCut},{role:'copy',label:l[1],enabled:!!f.canCopy},{role:'paste',label:l[2],enabled:!!f.canPaste},{type:'separator'},{role:'selectAll',label:l[3]}]:[{role:'copy',label:l[1]}];
  Menu.buildFromTemplate(t).popup({window:w});
}
function create(o,bounds){
  const old=win;
  const w=new BrowserWindow({width:o.width,height:o.height,minWidth:o.minWidth,minHeight:o.minHeight,frame:o.frame,alwaysOnTop:!!o.alwaysOnTop,transparent:!!o.transparent,resizable:o.resizable!==false,hasShadow:o.hasShadow!==false,
    backgroundColor:o.transparent?'#00000000':'#05090f',autoHideMenuBar:true,icon:path.join(__dirname,'build','icon.png'),show:false,
    ...(bounds?(()=>{const f=fitB({x:bounds.x,y:bounds.y,width:o.width,height:o.height},o);return{x:f.x,y:f.y};})():{}),
    webPreferences:{preload:path.join(__dirname,'preload.js'),contextIsolation:true,nodeIntegration:false,sandbox:true,backgroundThrottling:false,autoplayPolicy:'no-user-gesture-required'}});
  if(o.alwaysOnTop)w.setAlwaysOnTop(true,'screen-saver');
  w.setMenuBarVisibility(false);
  w.loadFile(path.join(__dirname,'app','index.html'));
  w.once('ready-to-show',()=>{lg('window shown');w.show();if(old&&!old.isDestroyed()){old.removeAllListeners('closed');old.destroy();}});
  w.on('hide',()=>{try{w.webContents.send('win-vis',false);}catch(_){}});w.on('show',()=>{try{w.webContents.send('win-vis',true);}catch(_){}});
  w.on('close',e=>{if(!app.quitting&&tray){e.preventDefault();w.hide();}});
  w.webContents.on('context-menu',(_e,p)=>editMenu(w,p));
  w.webContents.setWindowOpenHandler(({url})=>{if(/^https:/.test(url))shell.openExternal(url);return {action:'deny'};});
  w.webContents.on('will-navigate',(e,url)=>{e.preventDefault();if(/^https:/.test(url))shell.openExternal(url);});
  try{const wc=w.webContents;wc.on('dom-ready',()=>lg('dom-ready'));wc.on('did-finish-load',()=>lg('page finished loading'));wc.on('render-process-gone',(_e,d)=>lg('RENDERER GONE '+(d&&d.reason)));w.on('unresponsive',()=>lg('window UNRESPONSIVE'));w.on('responsive',()=>lg('window responsive again'));}catch(_){}
  if(old&&!old.isDestroyed())retired.add(old.webContents);
  win=w;opts=o;
  try{fs.writeFileSync(path.join(app.getPath('userData'),'win-opts.json'),JSON.stringify({frame:o.frame,transparent:o.transparent,alwaysOnTop:o.alwaysOnTop,resizable:o.resizable,hasShadow:o.hasShadow,width:o.width,height:o.height,minWidth:o.minWidth,minHeight:o.minHeight}));}catch(_){}
}
app.on('second-instance',(_e,argv)=>{if(argv&&argv.indexOf('--quit')>=0){app.quitting=true;try{if(tray)tray.destroy();}catch(_){}app.quit();return;}if(win&&!win.isDestroyed()){centerWin();win.show();win.focus();}else if(app.isReady()){create(opts);}});
app.on('before-quit',()=>{app.quitting=true;});

// ---- permissions: only what the app uses (microphone for Laylaps voice, clipboard for pasting a screenshot), only for our own page ----
function setupPermissions(){
  const ses=session.defaultSession;
  const ok=(perm,url,det)=>{if(!ownUrl(url))return false;
    if(perm==='media'){const mt=(det&&(det.mediaTypes||(det.mediaType?[det.mediaType]:[])))||[];return mt.length>0&&mt.every(t=>t==='audio');}
    return perm==='clipboard-read'||perm==='clipboard-sanitized-write';};
  ses.setPermissionRequestHandler((wc,perm,cb,det)=>{let u='';try{u=(det&&det.requestingUrl)||wc.getURL();}catch(_){}cb(ok(perm,u,det));});
  ses.setPermissionCheckHandler((wc,perm,origin,det)=>{let u=origin;try{u=(det&&det.requestingUrl)||(wc&&wc.getURL())||origin;}catch(_){}return ok(perm,u,det);});
}
app.whenReady().then(()=>{lg('electron ready');try{if(process.platform==='win32')app.setUserTasks([{program:process.execPath,arguments:(process.defaultApp?'"'+app.getAppPath()+'" ':'')+'--quit',iconPath:process.execPath,iconIndex:0,title:'Quit NMS Companion',description:'Close NMS Companion completely'}]);}catch(_){}try{if(process.platform==='win32')app.setUserTasks([{program:process.execPath,arguments:(process.defaultApp?'"'+app.getAppPath()+'" ':'')+'--quit',iconPath:process.execPath,iconIndex:0,title:'Quit NMS Companion',description:'Close NMS Companion completely'}]);}catch(_){}setupPermissions();try{const sv=JSON.parse(fs.readFileSync(path.join(app.getPath('userData'),'win-opts.json'),'utf8'));opts=winOpts({...opts,...sv});opts={...{minWidth:100,minHeight:100},...opts};lg('starting in saved window style: frame='+opts.frame+' transparent='+opts.transparent);}catch(_){}create(opts);let wr=false;const rw=()=>{if(wr)return;wr=true;try{popups.widgets.restore();lg('widgets restored');}catch(_){}};try{win.webContents.once('did-finish-load',()=>{lg('main page loaded');setTimeout(rw,1500);});}catch(_){}setTimeout(rw,9000);['display-removed','display-metrics-changed','display-added'].forEach(e=>screen.on(e,()=>setTimeout(refit,400)));});
app.on('window-all-closed',()=>{});
// Windows can quietly drop a window from "always on top": put it back. Not while it has focus (it is already in front,
// and raising it would cover its own drop-down lists) or while its menu is open.
let menuOpen=false;
const popups=require('./popups')({getWin:()=>win,send,handle,setMenuOpen:v=>{menuOpen=!!v;}});
const keepTop=()=>{try{if(win&&!win.isDestroyed()&&opts.alwaysOnTop&&win.isVisible()&&!win.isMinimized()&&!win.isFocused()&&!menuOpen){win.setAlwaysOnTop(true,'screen-saver');win.moveTop();}}catch(_){}};
app.whenReady().then(()=>setInterval(keepTop,1000));
app.on('will-quit',()=>globalShortcut.unregisterAll());

// ---- desktop API shim backends ----
const mkMenu=items=>Menu.buildFromTemplate((items||[]).map(i=>{const o={...i};if(i.id){o.click=()=>send('menu-click',i.id);}if(i.type==='radio'||i.type==='checkbox'){o.checked=!!i.checked;}if(Array.isArray(i.submenu))o.submenu=mkMenu(i.submenu);delete o.id;return o;}));
handle('win-set',async(_e,o)=>{o=winOpts(o);const b=win.getBounds();const n={...opts,...o};
  const flagsChanged=['frame','transparent','alwaysOnTop','resizable','hasShadow'].some(k=>!!n[k]!==!!opts[k]&&!(k==='resizable'&&n[k]===undefined)&&!(k==='hasShadow'&&n[k]===undefined));
  if(flagsChanged){lg('window re-created: frame='+n.frame+' transparent='+n.transparent);const dw=screen.getDisplayMatching(b).workArea,nw=n.width||b.width,nh=n.height||b.height;const ctr=n.frame!==false&&!n.transparent;create(n,ctr?{x:Math.round(dw.x+(dw.width-nw)/2),y:Math.round(dw.y+(dw.height-nh)/2)}:{x:b.x,y:b.y});return true;}
  opts=n;win.setMinimumSize(n.minWidth||100,n.minHeight||100);if(n.width&&n.height){win.setSize(n.width,n.height);refit();}return true;});
handle('win-place',async(_e,o)=>{o=winOpts(o);const b=win.getBounds();const w=o.width||b.width,h=o.height||b.height;win.setMinimumSize(Math.min(w,100),Math.min(h,100));win.setBounds(fitB({x:b.x,y:b.y,width:w,height:h},opts));return true;});
handle('win-get',async()=>win.getBounds());
handle('win-areas',async()=>screen.getAllDisplays().map(d=>d.workArea));
handle('win-setb',async(_e,b)=>{b=winOpts(b);const c=win.getBounds();win.setBounds(fitB({x:b.x!==undefined?b.x:c.x,y:b.y!==undefined?b.y:c.y,width:b.width||c.width,height:b.height||c.height},opts));return true;});
// is No Man's Sky running? Only the list of running programs is checked, on this computer
/* Laylaps scans things: name and icon only, nothing is opened or sent */
const scanInfo=async p=>{
  const st=await fs.promises.stat(p),ext=path.extname(p).toLowerCase();let target=p;
  if(process.platform==='win32'&&ext==='.lnk'){try{const t=shell.readShortcutLink(p).target;if(t&&fs.existsSync(t))target=t;}catch(_){}}
  let icon='';try{const i=await app.getFileIcon(target,{size:process.platform==='darwin'?'normal':'large'});if(!i.isEmpty())icon=i.toDataURL();}catch(_){}
  const hide=['.lnk','.url','.exe','.desktop','.app','.appref-ms'].includes(ext);
  return{name:(hide?path.basename(p,path.extname(p)):path.basename(p)).slice(0,60),icon,folder:st.isDirectory()&&ext!=='.app'};};
/* where the desktop icons are on screen (Windows only, read through UI Automation; nothing is changed) */
const ICON_PS=String.raw`$ErrorActionPreference='Stop'
[Console]::OutputEncoding=[Text.Encoding]::UTF8
Add-Type -TypeDefinition @'
using System;
using System.Collections.Generic;
using System.Runtime.InteropServices;
public static class Desk {
  [StructLayout(LayoutKind.Sequential)] public struct POINT { public int X; public int Y; }
  [ComImport, Guid("85CB6900-4D95-11CF-960C-0080C7F4EE85"), InterfaceType(ComInterfaceType.InterfaceIsDual)]
  public interface IShellWindows {
    void a1(); void a2(); void a3(); void a4(); void a5(); void a6(); void a7(); void a8();
    [return: MarshalAs(UnmanagedType.IDispatch)] object FindWindowSW([MarshalAs(UnmanagedType.Struct)] ref object loc, [MarshalAs(UnmanagedType.Struct)] ref object root, int swClass, out int hwnd, int options);
  }
  [ComImport, Guid("6D5140C1-7436-11CE-8034-00AA006009FA"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  public interface IServiceProvider { [return: MarshalAs(UnmanagedType.IUnknown)] object QueryService(ref Guid service, ref Guid riid); }
  [ComImport, Guid("000214E2-0000-0000-C000-000000000046"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  public interface IShellBrowser {
    void b1(); void b2(); void b3(); void b4(); void b5(); void b6(); void b7(); void b8(); void b9(); void b10(); void b11(); void b12();
    [return: MarshalAs(UnmanagedType.IUnknown)] object QueryActiveShellView();
  }
  [ComImport, Guid("cde725b0-ccc9-4519-917e-325d72fab4ce"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  public interface IFolderView {
    void c1(); void c2();
    [return: MarshalAs(UnmanagedType.IUnknown)] object GetFolder(ref Guid riid);
    IntPtr Item(int index);
    int ItemCount(uint flags);
    void c6(); void c7(); void c8();
    POINT GetItemPosition(IntPtr pidl);
  }
  [ComImport, Guid("000214E6-0000-0000-C000-000000000046"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  public interface IShellFolder {
    void d1(); void d2(); void d3(); void d4(); void d5(); void d6(); void d7(); void d8();
    void GetDisplayNameOf(IntPtr pidl, uint flags, IntPtr strret);
  }
  [DllImport("user32.dll")] static extern bool SetProcessDPIAware();
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern IntPtr FindWindowEx(IntPtr p, IntPtr a, string c, string t);
  [DllImport("user32.dll")] static extern IntPtr WindowFromPoint(POINT pt);
  [DllImport("user32.dll")] static extern bool ClientToScreen(IntPtr h, ref POINT p);
  [DllImport("user32.dll")] static extern uint GetDpiForWindow(IntPtr h);
  [DllImport("shlwapi.dll", CharSet = CharSet.Unicode)] static extern int StrRetToBSTR(IntPtr strret, IntPtr pidl, [MarshalAs(UnmanagedType.BStr)] out string name);
  public class Icon { public string p; public int x; public int y; public int s; public bool v; }
  public static List<Icon> List(int iconSize) {
    SetProcessDPIAware();
    IShellWindows windows = (IShellWindows)Activator.CreateInstance(Type.GetTypeFromCLSID(new Guid("9BA05972-F6A8-11CF-A442-00A0C90A8F39")));
    object loc = 0, root = null; int hwnd;
    object disp = windows.FindWindowSW(ref loc, ref root, 8, out hwnd, 1);
    Guid sid = new Guid("4C96BE40-915C-11CF-99D3-00AA004AE837"), iidBrowser = new Guid("000214E2-0000-0000-C000-000000000046"), iidFolder = new Guid("000214E6-0000-0000-C000-000000000046");
    IShellBrowser browser = (IShellBrowser)((IServiceProvider)disp).QueryService(ref sid, ref iidBrowser);
    IFolderView view = (IFolderView)browser.QueryActiveShellView();
    IShellFolder folder = (IShellFolder)view.GetFolder(ref iidFolder);
    IntPtr def = FindWindowEx(new IntPtr(hwnd), IntPtr.Zero, "SHELLDLL_DefView", null);
    IntPtr worker = IntPtr.Zero;
    if (def == IntPtr.Zero) def = FindWindowEx(FindWindowEx(IntPtr.Zero, IntPtr.Zero, "Progman", null), IntPtr.Zero, "SHELLDLL_DefView", null);
    while (def == IntPtr.Zero) { worker = FindWindowEx(IntPtr.Zero, worker, "WorkerW", null); if (worker == IntPtr.Zero) break; def = FindWindowEx(worker, IntPtr.Zero, "SHELLDLL_DefView", null); }
    IntPtr list = FindWindowEx(def, IntPtr.Zero, "SysListView32", null);
    int size = (int)Math.Round(iconSize * GetDpiForWindow(list) / 96.0);
    List<Icon> found = new List<Icon>();
    int count = view.ItemCount(2);
    IntPtr ret = Marshal.AllocCoTaskMem(544);
    for (int i = 0; i < count; i++) {
      IntPtr pidl = view.Item(i);
      try {
        folder.GetDisplayNameOf(pidl, 0x8000, ret);
        string name; StrRetToBSTR(ret, pidl, out name);
        POINT at = view.GetItemPosition(pidl);
        ClientToScreen(list, ref at);
        POINT mid = new POINT(); mid.X = at.X + size / 2; mid.Y = at.Y + size / 2;
        Icon icon = new Icon(); icon.p = name; icon.x = at.X; icon.y = at.Y; icon.s = size; icon.v = WindowFromPoint(mid) == list;
        found.Add(icon);
      } finally { Marshal.FreeCoTaskMem(pidl); }
    }
    Marshal.FreeCoTaskMem(ret);
    return found;
  }
}
'@
$size=48
try{$v=(Get-ItemProperty 'HKCU:\Software\Microsoft\Windows\Shell\Bags\1\Desktop' -Name IconSize).IconSize;if($v -gt 0){$size=$v}}catch{}
ConvertTo-Json -Compress -InputObject @([Desk]::List($size) | Select-Object p,x,y,s,v)`;
const scanLog=t=>{if(!app.isPackaged)try{fs.appendFileSync(path.join(app.getAppPath(),'scan-log.txt'),new Date().toISOString()+' '+t+'\n');}catch(_){}};
const deskIcons=()=>new Promise(ok=>{if(process.platform!=='win32')return ok([]);
  try{const f=path.join(app.getPath('userData'),'desk-icons.ps1');fs.writeFileSync(f,ICON_PS);
    require('child_process').execFile('powershell.exe',['-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File',f],{windowsHide:true,timeout:9000,maxBuffer:4e6},(err,out,se)=>{
      try{if(err)throw err;const l=[].concat(JSON.parse(out.trim()||'[]'));scanLog('icons found '+l.length+', uncovered '+l.filter(i=>i.v).length);ok(l);}catch(e){scanLog('icon lookup failed: '+String(se||e.message).slice(0,600));ok([]);}});
  }catch(e){scanLog('icon lookup failed: '+e.message);ok([]);}});
/* the picture part of a desktop item, in the same units as the window */
const iconRect=(list,file)=>{const f=file.toLowerCase(),i=list.find(x=>x.v&&x.p&&x.p.toLowerCase()===f);if(!i)return null;
  const r={x:i.x,y:i.y,width:i.s,height:i.s};try{return screen.screenToDipRect(null,r);}catch(_){return r;}};
handle('scan-file',async(_e,p)=>{if(typeof p!=='string'||!path.isAbsolute(p))return null;
  try{const it=await scanInfo(p);const desk=[app.getPath('desktop'),path.join(process.env.PUBLIC||'',"Desktop")].map(d=>d.toLowerCase());
    if(desk.includes(path.dirname(p).toLowerCase()))it.rect=iconRect(await deskIcons(),p);return it;}catch(_){return null;}});
// the taskbar, for when windows cover the desktop: its buttons (name and position only, via Windows UI Automation)
const TASK_PS=String.raw`$ErrorActionPreference='Stop'
[Console]::OutputEncoding=[Text.Encoding]::UTF8
Add-Type -TypeDefinition 'using System.Runtime.InteropServices; public static class Dpi { [DllImport("user32.dll")] public static extern bool SetProcessDPIAware(); }'
[void][Dpi]::SetProcessDPIAware()
Add-Type -AssemblyName UIAutomationClient,UIAutomationTypes
$A=[System.Windows.Automation.AutomationElement]
$tray=$A::RootElement.FindFirst([System.Windows.Automation.TreeScope]::Children,(New-Object System.Windows.Automation.PropertyCondition($A::ClassNameProperty,'Shell_TrayWnd')))
$all=$tray.FindAll([System.Windows.Automation.TreeScope]::Descendants,(New-Object System.Windows.Automation.PropertyCondition($A::ControlTypeProperty,[System.Windows.Automation.ControlType]::Button)))
$out=@();foreach($b in $all){$r=$b.Current.BoundingRectangle;if($r.Width -gt 0 -and -not [double]::IsInfinity($r.X)){$out+=[pscustomobject]@{n=$b.Current.Name;x=[int]$r.X;y=[int]$r.Y;w=[int]$r.Width;h=[int]$r.Height}}}
ConvertTo-Json -Compress -InputObject @($out)`;
const taskButtons=()=>new Promise(ok=>{
  try{const f=path.join(app.getPath('userData'),'task-buttons.ps1');fs.writeFileSync(f,TASK_PS);
    require('child_process').execFile('powershell.exe',['-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File',f],{windowsHide:true,timeout:9000,maxBuffer:1e6},(err,out,se)=>{
      try{if(err)throw err;ok([].concat(JSON.parse(out.trim()||'[]')));}catch(e){scanLog('taskbar lookup failed: '+String(se||e.message).slice(0,600));ok([]);}});
  }catch(e){scanLog('taskbar lookup failed: '+e.message);ok([]);}});
const squareIn=r=>{const s=Math.round(Math.min(r.width,r.height)*.65);return{x:Math.round(r.x+(r.width-s)/2),y:Math.round(r.y+(r.height-s)/2),width:s,height:s};};   // about the icon, leaving room for the bar
const taskRect=(list,file)=>{const n=path.basename(file).replace(/\.[^.]+$/,'').toLowerCase();
  const b=list.find(x=>{const m=String(x.n||'').toLowerCase().replace(/\s+-\s+\d+ running windows?.*$/,'').replace(/\s+pinned$/,'').trim();return m===n||(m.length>3&&n.length>3&&(m.startsWith(n+' ')||n.startsWith(m+' ')));});
  if(!b)return null;const r={x:b.x,y:b.y,width:b.w,height:b.h};try{return squareIn(screen.screenToDipRect(null,r));}catch(_){return squareIn(r);}};
/* a spot on the taskbar, whichever edge it is on (hidden taskbar: the bottom) */
const taskSpot=()=>{const d=screen.getPrimaryDisplay(),b=d.bounds,w=d.workArea;
  const t=w.y-b.y,l=w.x-b.x,r=b.width-w.width-l,u=b.height-w.height-t,max=Math.max(t,l,r,u),th=max>8?max:48,s=Math.max(20,Math.min(34,th-14)),k=.3+Math.random()*.4,in_=Math.round((th-s)/2);
  const edge=max<=8||u===max?'bottom':t===max?'top':l===max?'left':'right';
  if(edge==='bottom'||edge==='top')return{edge,x:Math.round(b.x+b.width*k),y:edge==='top'?b.y+in_:b.y+b.height-th+in_,width:s,height:s};
  return{edge,x:edge==='left'?b.x+in_:b.x+b.width-th+in_,y:Math.round(b.y+b.height*k),width:s,height:s};};
const scanned=[];
handle('is-test',async()=>!app.isPackaged);
// shortcut names he has already seen, so a new one gets noticed first. Kept only in this app's own folder
const knownF=()=>path.join(app.getPath('userData'),'desk-known.json');
const knownRead=()=>{try{return new Set(JSON.parse(fs.readFileSync(knownF(),'utf8')));}catch(_){return null;}};
const knownWrite=s=>{try{fs.writeFileSync(knownF(),JSON.stringify([...s]));}catch(_){}};
handle('desk-scan-pick',async(_e,onlyNew)=>{
  const dirs=[app.getPath('desktop')];if(process.platform==='win32'&&process.env.PUBLIC)dirs.push(path.join(process.env.PUBLIC,'Desktop'));
  const all=[];let readAll=true;for(const d of dirs){try{for(const f of await fs.promises.readdir(d))if(/\.(lnk|url|exe|desktop|app|appref-ms)$/i.test(f)){const p=path.join(d,f),st=await fs.promises.stat(p).catch(()=>null);
      if(st&&(st.size>0||st.isDirectory()))all.push(p);}} /* Windows' wizard leaves an empty "New shortcut" file until you finish */ catch(_){readAll=false;}}
  let known=knownRead();if(!known){known=new Set(all);knownWrite(known);}
  else if(readAll){const here=new Set(all),kept=[...known].filter(x=>here.has(x));if(kept.length!==known.size){known=new Set(kept);knownWrite(known);}}
  const added=all.filter(x=>!known.has(x));
  const only=(process.env.NMSC_SCANONLY||'').toLowerCase().replace(/[^a-z0-9]/g,'');   // test/filming: scan just the shortcut with this name
  if(only){const m=all.filter(f=>path.basename(f).replace(/\.[^.]+$/,'').toLowerCase().replace(/[^a-z0-9]/g,'')===only);scanLog('scan only '+only+', found '+m.length);all.splice(0,all.length,...m);}
  if(!all.length||(onlyNew===true&&!added.length))return null;const list=await deskIcons(),seen=all.filter(f=>iconRect(list,f));
  // desktop covered (Windows): go to the taskbar instead, to the program's own button when it has one
  const covered=!seen.length&&process.platform==='win32',btns=covered?await taskButtons():[],barred=covered?all.filter(f=>taskRect(btns,f)):[];
  const pool=seen.length?seen:barred.length?barred:all,fresh=pool.filter(x=>!scanned.includes(x)),from=fresh.length?fresh:pool,f=added.length?added[0]:from[Math.random()*from.length|0];
  if(added.length){known.add(f);knownWrite(known);}
  scanned.push(f);if(scanned.length>6)scanned.shift();   // not the same one again for a while
  scanLog('shortcuts '+all.length+', with a visible icon '+seen.length+(covered?', taskbar buttons '+btns.length+', matched '+barred.length:''));
  try{const it=await scanInfo(f);it.added=added.includes(f);it.rect=iconRect(list,f);
    if(!it.rect&&covered){it.rect=taskRect(btns,f);if(!it.rect){const p=taskSpot();scanLog('taskbar spot, '+p.edge);it.rect={x:p.x,y:p.y,width:p.width,height:p.height};it.ghost=true;}}
    return it;}catch(_){return null;}});
handle('scan-log',(_e,t)=>{scanLog(String(t).slice(0,400));return true;});
handle('game-running',async()=>new Promise(ok=>{const {execFile}=require('child_process'),o={windowsHide:true,timeout:8000};
  try{
    if(process.platform==='win32')execFile(path.join(process.env.SystemRoot||'C:\\Windows','System32','tasklist.exe'),['/FI','IMAGENAME eq NMS.exe','/NH','/FO','CSV'],o,(e,out)=>ok(!e&&/"NMS\.exe"/i.test(out||'')));
    else if(process.platform==='darwin')execFile('/usr/bin/pgrep',['-f',"No Man's Sky.app/Contents/MacOS"],o,e=>ok(!e));
    else execFile('pgrep',['-f','[\\\\/]NMS\\.exe'],o,e=>ok(!e)); // Proton
  }catch(_){ok(false);}
}));
// a portal address on the clipboard (only when switched on): nothing but the 12 characters ever reaches the page
handle('clip-portal',async()=>{try{const t=String((await clipboard.readText())||'').trim();if(!t||t.length>300)return '';
  const m=t.match(/(?<![0-9A-Za-z-])[0-6][0-9A-Fa-f]{11}(?![0-9A-Za-z-])/);if(!m)return '';
  return(/[A-Fa-f]/.test(m[0])||t===m[0])?m[0].toUpperCase():'';}catch(_){return '';}});
// a copied or snipped picture (only when the spotter is switched on): handed to our own page, which looks for glyphs
handle('clip-image',async(_e,last)=>{try{
  if(!(await clipboard.has('image/png')))return {id:''};
  const item=(await clipboard.read()).find(i=>i.types.includes('image/png'));if(!item)return {id:''};
  const buf=Buffer.from(await (await item.getType('image/png')).arrayBuffer());
  if(!buf.length||buf.length>25*1024*1024)return {id:''};
  const id=require('crypto').createHash('sha1').update(buf).digest('hex');
  return id===last?{id}:{id,data:'data:image/png;base64,'+buf.toString('base64')};}catch(_){return {id:''};}});
// ---- Laylaps' own voice (voice.js). One download of about 65 MB from the sherpa-onnx project on GitHub, checked by SHA-256 ----
const SAY_NAME='vits-piper-en_US-ljspeech-medium';
const SAY_URL='https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/'+SAY_NAME+'.tar.bz2';
const SAY_SHA='3dfb4b759d8be032a4903a9538d128b0fda2a06ab1de6cbc2d93a97e2dd83dba';
const sayRoot=()=>path.join(app.getPath('userData'),'voice','say');
const sayDir=()=>path.join(sayRoot(),SAY_NAME);
const sayReady=()=>{try{return fs.statSync(path.join(sayDir(),'en_US-ljspeech-medium.onnx')).size===63531507&&fs.existsSync(path.join(sayDir(),'espeak-ng-data','phondata'));}catch(e){return false;}};
let sGetting=null,sProc=null,sSeq=0,sIdle=0;const sWait=new Map();
async function sayDownload(){
  const file=path.join(sayRoot(),SAY_NAME+'.tar.bz2');
  try{
    await vDl(SAY_URL,file,pc=>send('say-dl',{pct:pc}),0,1e6);
    if(await sha(file)!==SAY_SHA)throw new Error('hash');
    const tar=process.platform==='win32'?path.join(process.env.SystemRoot||'C:\\Windows','System32','tar.exe'):'tar';
    await new Promise((ok,no)=>require('child_process').execFile(tar,['-xjf',path.basename(file)],{cwd:sayRoot(),windowsHide:true,timeout:180000},e=>e?no(e):ok()));
  }finally{try{fs.unlinkSync(file);}catch(e){}}
  return sayReady();
}
handle('say-status',async()=>sayReady());
handle('say-get',async()=>{if(sayReady())return true;if(!sGetting)sGetting=sayDownload().catch(()=>false).finally(()=>{sGetting=null;});return sGetting;});
// ---- the Atlas voice (Kokoro, Apache 2.0): about 350 MB, one download from the sherpa-onnx project on GitHub, checked by SHA-256 ----
const KOK_NAME='kokoro-multi-lang-v1_0';
const KOK_URL='https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/'+KOK_NAME+'.tar.bz2';
const KOK_SHA='60703707bc05ccd48d60e1eb723f38b07d6e474795a0b6a588d7220400e0f7a4';
const kokDir=()=>path.join(sayRoot(),KOK_NAME);
const kokReady=()=>{try{return fs.statSync(path.join(kokDir(),'model.onnx')).size===325560556&&fs.statSync(path.join(kokDir(),'voices.bin')).size===28200960&&fs.existsSync(path.join(kokDir(),'espeak-ng-data','phondata'));}catch(e){return false;}};
let kGetting=null;
async function kokDownload(){
  const file=path.join(sayRoot(),KOK_NAME+'.tar.bz2');
  try{
    await vDl(KOK_URL,file,pc=>send('say-dl',{pct:pc}),0,1e6);
    if(await sha(file)!==KOK_SHA)throw new Error('hash');
    const tar=process.platform==='win32'?path.join(process.env.SystemRoot||'C:\\Windows','System32','tar.exe'):'tar';
    await new Promise((ok,no)=>require('child_process').execFile(tar,['-xjf',path.basename(file)],{cwd:sayRoot(),windowsHide:true,timeout:300000},e=>e?no(e):ok()));
  }finally{try{fs.unlinkSync(file);}catch(e){}}
  return kokReady();
}
handle('kok-status',async()=>kokReady());
handle('kok-get',async()=>{if(kokReady())return true;if(!kGetting)kGetting=kokDownload().catch(()=>false).finally(()=>{kGetting=null;});return kGetting;});

function sayChild(){
  if(sProc)return sProc;
  const p=sProc=utilityProcess.fork(path.join(__dirname,'voice.js'),[],{serviceName:'NMS Companion voice'});
  p.on('message',m=>{const w=sWait.get(m.id);if(w){sWait.delete(m.id);w(m);}});
  p.on('exit',()=>{if(sProc===p)sProc=null;sWait.forEach(w=>w({error:'exit'}));sWait.clear();});
  return p;
}
const sayStop=()=>{clearTimeout(sIdle);if(sProc){try{sProc.kill();}catch(e){}sProc=null;}};
handle('say-text',async(_e,o)=>{
  o=(o&&typeof o==='object')?o:{};const text=str(o.text,600).trim(),style=str(o.style,20);
  const atlas=style==='atlas';if(!text||!(atlas?kokReady():sayReady()))return null;
  clearTimeout(sIdle);const id=++sSeq;
  const m=await new Promise(ok=>{const t=setTimeout(()=>{sWait.delete(id);ok({error:'timeout'});sayStop();},40000);sWait.set(id,r=>{clearTimeout(t);ok(r);});
    try{sayChild().postMessage({id,dir:atlas?kokDir():sayDir(),kind:atlas?'kokoro':'vits',text,style});}catch(e){sWait.delete(id);clearTimeout(t);ok({error:'fork'});}});
  sIdle=setTimeout(sayStop,180000); // give the memory back when he has been quiet for a while
  return m.error?null:{samples:m.samples,rate:m.rate};
});
// start with the computer (off until the Traveller switches it on)
const loginOpts=()=>process.platform==='win32'?{path:process.env.PORTABLE_EXECUTABLE_FILE||process.execPath,args:app.isPackaged?[]:[__dirname]}:{};
const deskF=()=>path.join(process.env.XDG_CONFIG_HOME||path.join(os.homedir(),'.config'),'autostart','nms-companion.desktop');
const startGet=()=>{try{return process.platform==='linux'?fs.existsSync(deskF()):app.getLoginItemSettings(loginOpts()).openAtLogin===true;}catch(_){return null;}};
handle('startup-get',async()=>startGet());
handle('startup-set',async(_e,on)=>{try{
  if(process.platform==='linux'){
    if(on){const q=x=>'"'+String(x).replace(/(["\\`$])/g,'\\$1')+'"';const exe=process.env.APPIMAGE||process.execPath;
      fs.mkdirSync(path.dirname(deskF()),{recursive:true});fs.writeFileSync(deskF(),'[Desktop Entry]\nType=Application\nName=NMS Companion\nExec='+q(exe)+(app.isPackaged?'':' '+q(__dirname))+'\nTerminal=false\n');}
    else if(fs.existsSync(deskF()))fs.unlinkSync(deskF());
  }else app.setLoginItemSettings({...loginOpts(),openAtLogin:!!on});
}catch(_){}return startGet();});
handle('sys-idle',async()=>require('electron').powerMonitor.getSystemIdleTime());
const centerWin=()=>{try{if(!win||win.isDestroyed()||win.isVisible())return;const b=win.getBounds();const d=screen.getDisplayNearestPoint(screen.getCursorScreenPoint()).workArea;win.setBounds({x:Math.round(d.x+(d.width-b.width)/2),y:Math.round(d.y+(d.height-b.height)/2),width:b.width,height:b.height});}catch(_){}};
// ---- Laylaps voice: serve the bundled offline speech model to the page on localhost only ----
let vSrv=null,vPort=0;const vMap={};
const VBASE='https://github.com/elegra1965-source/nms-companion/releases/download/voice-models/voice-';
const VLANGS=['pt-BR','es','de','nl','pl','fr','it','ru','uk','zh-CN','ja','ko'];
const vFile=l=>path.join(app.getPath('userData'),'voice',l+'.tar.gz');
const vDl=(url,dest,prog,hops,min)=>new Promise((ok,no)=>{
  if((hops||0)>6)return no(new Error('redirects'));
  const https=require('https');
  const rq=https.get(url,{headers:{'user-agent':'nms-companion'}},res=>{
    if(res.statusCode>=300&&res.statusCode<400&&res.headers.location){res.resume();return vDl(new URL(res.headers.location,url).toString(),dest,prog,(hops||0)+1,min).then(ok,no);}
    if(res.statusCode!==200){res.resume();return no(new Error('http '+res.statusCode));}
    const tot=+res.headers['content-length']||0;let got=0,last=-1;
    fs.mkdirSync(path.dirname(dest),{recursive:true});
    const part=dest+'.part',out=fs.createWriteStream(part);
    res.on('data',c=>{got+=c.length;if(tot){const pc=Math.floor(got*100/tot);if(pc!==last&&pc%2===0){last=pc;try{prog(pc);}catch(e){}}}});
    res.pipe(out);
    out.on('finish',()=>{try{if(fs.statSync(part).size<(min||1e6)){fs.unlinkSync(part);return no(new Error('small'));}fs.renameSync(part,dest);ok();}catch(e){no(e);}});
    out.on('error',no);res.on('error',no);
  });
  rq.setTimeout(30000,()=>rq.destroy(new Error('timeout')));rq.on('error',no);
});
handle('voice-model-url',async(_e,lang)=>{try{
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
      const org=req.headers.origin;if((org!==undefined&&org!=='null')||req.headers.host!=='127.0.0.1:'+vPort||req.method!=='GET'){res.writeHead(403);return res.end();}
      const m=/^\/([A-Za-z-]+)\.tar\.gz$/.exec((req.url||'').split('?')[0]);const f=m&&vMap[m[1]];
      if(!f){res.writeHead(404);return res.end();}
      res.writeHead(200,{'Content-Type':'application/gzip','Content-Length':fs.statSync(f).size,'Access-Control-Allow-Origin':'null','Cache-Control':'no-store'});fs.createReadStream(f).pipe(res);});
    await new Promise((ok2,no2)=>{vSrv.once('error',no2);vSrv.listen(0,'127.0.0.1',ok2);});
    vPort=vSrv.address().port;
  }
  return 'http://127.0.0.1:'+vPort+'/'+key+'.tar.gz';
}catch(e){return null;}});
// ---- Better ears: Whisper on this computer (ears.js). The model is one download of about 150 MB, checked by SHA-256 ----
const EARS=[ // [file, bytes, sha256, name at the source]
  ['whisper-encoder.onnx',29120534,'0b8fb1304b6109976038efff5ace81720e00386f3ff6b54ee8c75291ca0a1e11','base-encoder.int8.onnx'],
  ['whisper-decoder.onnx',130672026,'9759d217388a01b3a4c7c15533201067b48ae819c4daafc8624e64b9409dc02d','base-decoder.int8.onnx']];
const EBASE='https://huggingface.co/csukuangfj/sherpa-onnx-whisper-base/resolve/main/';
const ELANGS=['en','pt','es','de','nl','pl','fr','it','ru','uk','zh','ja','ko'];
const eDir=()=>path.join(app.getPath('userData'),'voice','ears');
const earsReady=()=>EARS.every(([n,size])=>{try{return fs.statSync(path.join(eDir(),n)).size===size;}catch(e){return false;}});
const sha=f=>new Promise((ok,no)=>{const h=require('crypto').createHash('sha256');fs.createReadStream(f).on('data',c=>h.update(c)).on('error',no).on('end',()=>ok(h.digest('hex')));});
let eGetting=null,eProc=null,eSeq=0,eIdle=0;const eWait=new Map();
async function earsDownload(){
  const total=EARS.reduce((a,e)=>a+e[1],0);let done=0,last=-1;
  for(const [n,size,hash,remote] of EARS){
    const dest=path.join(eDir(),n);
    if(!(fs.existsSync(dest)&&fs.statSync(dest).size===size)){
      await vDl(EBASE+remote,dest,pc=>{const all=Math.floor((done+size*pc/100)*100/total);if(all!==last){last=all;send('ears-dl',{pct:all});}},0,1e5);
      if(await sha(dest)!==hash){fs.unlinkSync(dest);throw new Error('hash');}
    }
    done+=size;
  }
  return true;
}
handle('ears-status',async()=>earsReady());
handle('ears-get',async()=>{if(earsReady())return true;if(!eGetting)eGetting=earsDownload().catch(()=>false).finally(()=>{eGetting=null;});return eGetting;});
const earsStop=()=>{clearTimeout(eIdle);if(eProc){try{eProc.kill();}catch(e){}eProc=null;}};
function earsChild(){
  if(eProc)return eProc;
  const p=eProc=utilityProcess.fork(path.join(__dirname,'ears.js'),[],{serviceName:'NMS Companion ears'});
  p.on('message',m=>{const w=eWait.get(m.id);if(w){eWait.delete(m.id);w(m);}});
  p.on('exit',()=>{if(eProc===p)eProc=null;eWait.forEach(w=>w({error:'exit'}));eWait.clear();});
  return p;
}
// samples in, text out. null means "could not", so the page falls back to the small speech model
handle('ears-text',async(_e,o)=>{
  o=(o&&typeof o==='object')?o:{};
  const s=o.samples,rate=Math.round(+o.rate),lang=String(o.lang||'en');
  if(!(s instanceof Float32Array)||!s.length||s.length>rate*130||!(rate>=8000&&rate<=192000)||!ELANGS.includes(lang)||!earsReady())return null;
  clearTimeout(eIdle);
  const id=++eSeq;
  const m=await new Promise(ok=>{const t=setTimeout(()=>{eWait.delete(id);ok({error:'timeout'});earsStop();},45000);eWait.set(id,r=>{clearTimeout(t);ok(r);});
    try{earsChild().postMessage({id,dir:eDir(),lang,samples:s,rate});}catch(e){eWait.delete(id);clearTimeout(t);ok({error:'fork'});}});
  eIdle=setTimeout(earsStop,180000); // give the memory back when voice is not in use
  return m.error?null:String(m.text||'').slice(0,2000);
});
handle('voice-mic',async()=>{try{if(process.platform==='darwin'&&systemPreferences.askForMediaAccess)return await systemPreferences.askForMediaAccess('microphone');}catch(e){}return true;});
handle('app-quit',async()=>{app.quitting=true;try{if(tray)tray.destroy();}catch(_){}app.quit();return true;});
handle('win-ignore',async(_e,on)=>{if(!win)return false;try{win.setIgnoreMouseEvents(!!on,on&&process.platform!=='linux'?{forward:true}:undefined);}catch(_){}return true;}); // Linux cannot forward mouse moves: the page watches the pointer instead
handle('cursor-pos',async()=>screen.getCursorScreenPoint());
handle('win-hide',async()=>{win.hide();return true;});
handle('win-show',async()=>{if(!win.isVisible())centerWin();win.show();win.focus();return true;});
handle('menu-popup',async(_e,items)=>popups.open(items));
handle('tray-set',async(_e,o)=>{o=(o&&typeof o==='object')?o:{};o={title:str(o.title,100),toolTip:str(o.toolTip,100),menu:cleanMenu(o.menu)};
  const img=nativeImage.createFromPath(path.join(__dirname,'build','tray.png'));
  if(!tray){tray=new Tray(img);tray.on('click',()=>{if(win){centerWin();win.show();win.focus();}});tray.on('right-click',()=>{try{const b=tray.getBounds();popups.open([{kind:'sec',label:'NMS Companion',tone:'aq',open:true,items:trayItems}],b&&b.width?{x:b.x,y:b.y,w:b.width,h:b.height}:null);}catch(_){}});}else tray.setImage(img);
  tray.setToolTip((o.toolTip||'NMS Companion')+(o.title?'  ·  '+o.title:''));trayItems=o.menu;return true;});
handle('gs-register',async(_e,acc)=>{if(typeof acc!=='string'||!ACCEL.test(acc))return false;try{globalShortcut.unregister(acc);return globalShortcut.register(acc,()=>send('gs',acc));}catch(e){return false;}});
handle('notify',async(_e,o)=>{o=(o&&typeof o==='object')?o:{};try{const n=new Notification({title:str(o.title,120)||'NMS Companion',body:str(o.body,400),silent:false});
    // unsigned macOS builds can be refused by the system: the alert is already in the app's log, so just get the user's attention
    n.on('failed',()=>{try{if(process.platform==='darwin'&&app.dock)app.dock.bounce('informational');else if(win&&!win.isDestroyed())win.flashFrame(true);}catch(_){}});
    n.show();}catch(e){}return true;});
// ---- files: only the NMS Companion data folder (Documents/NMS Companion), only the files the app itself uses ----
const dataBase=()=>path.join(app.getPath('documents'),'NMS Companion');
const ci=process.platform==='win32'||process.platform==='darwin';
const sameP=(a,b)=>ci?a.toLowerCase()===b.toLowerCase():a===b;
const within=(root,p)=>{const r=path.relative(root,p);return r===''||(!r.startsWith('..')&&!path.isAbsolute(r));};
const SHOT_EXT=/^(png|jpe?g|jfif|webp|gif|bmp|avif|heic|heif|tiff?)$/;
function dataPath(p,kind){
  if(typeof p!=='string'||p.length>400||p.indexOf('\0')>=0)throw new Error('bad path');
  const base=dataBase(),full=path.resolve(home(p));
  if(!within(base,full))throw new Error('outside data folder');
  const q=path.relative(base,full).split(path.sep).filter(Boolean);
  const ok=kind==='dir'
    ?(q.length===0||(q[0]==='Notebook'&&(q.length===1||(q.length===2&&q[1]==='Screenshots'))))
    :((q.length===1&&q[0]==='Transmission Log.md')||(q.length===2&&q[0]==='Notebook'&&(q[1]==='notebook.json'||q[1]==='notebook.md'))||(q.length===3&&q[0]==='Notebook'&&q[1]==='Screenshots'&&/^[A-Za-z0-9_-]{1,40}\.[A-Za-z0-9]{1,5}$/.test(q[2])&&SHOT_EXT.test(q[2].split('.').pop().toLowerCase())));
  if(!ok)throw new Error('path not allowed');
  return full;
}
function noLink(full){ // a link inside the data folder must not lead out of it
  const b=dataBase();let t=full;
  while(!fs.existsSync(t)){const u=path.dirname(t);if(u===t)return;t=u;}
  if(!within(b,t))return;
  if(!within(fs.realpathSync(b),fs.realpathSync(t)))throw new Error('link outside data folder');
  if(t===full&&fs.lstatSync(full).isSymbolicLink())throw new Error('link not allowed');
}
const MAXF=30*1024*1024;
handle('fs-mkdir',async(_e,p)=>{const f=dataPath(p,'dir');noLink(f);fs.mkdirSync(f,{recursive:true});return true;});
handle('fs-write',async(_e,p,d)=>{const f=dataPath(p,'file');noLink(f);const b=typeof d==='string'?Buffer.from(d,'utf8'):Buffer.from(d);if(b.length>MAXF)throw new Error('too big');fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,b);return true;});
handle('fs-append',async(_e,p,d)=>{const f=dataPath(p,'file');noLink(f);if(typeof d!=='string'||d.length>2e6)throw new Error('bad data');fs.mkdirSync(path.dirname(f),{recursive:true});fs.appendFileSync(f,d,'utf8');return true;});
handle('fs-read',async(_e,p)=>{const f=dataPath(p,'file');noLink(f);if(fs.statSync(f).size>MAXF)throw new Error('too big');return fs.readFileSync(f,'utf8');});
handle('pets-data',async()=>{try{const r=await fetch('https://atlas.nomansskyhub.app/assets/nms-pets.json',{headers:{'user-agent':'nms-companion'}});if(!r.ok)return null;const j=await r.json();return(j&&Array.isArray(j.p)&&Array.isArray(j.t)&&j.g)?j:null;}catch(_){return null;}});
handle('open-path',async(_e,p)=>{ // only the data folder, its Notebook folders and the Transmission Log (never an arbitrary file: openPath would run it)
  if(typeof p!=='string'||p.length>400||p.indexOf('\0')>=0)throw new Error('bad path');
  const b=dataBase(),full=path.resolve(home(p));
  if(![b,path.join(b,'Notebook'),path.join(b,'Notebook','Screenshots'),path.join(b,'Transmission Log.md')].some(x=>sameP(x,full)))throw new Error('path not allowed');
  if(!fs.existsSync(full))throw new Error('missing');noLink(full);
  const r=await shell.openPath(full);if(r)throw new Error(r);return true;});
const REL='https://github.com/elegra1965-source/nms-companion/releases/latest/download/';
const dlName=()=>process.platform==='win32'?'NMS-Companion-Setup.exe':process.platform==='darwin'?('NMS-Companion-Mac-'+(process.arch==='arm64'?'arm64':'x64')+'.dmg'):'NMS-Companion-Linux.AppImage';
const pendF=()=>path.join(app.getPath('userData'),'pending-update.json');
const pendRead=()=>{try{const o=JSON.parse(fs.readFileSync(pendF(),'utf8'));return o;}catch(_){return null;}};
handle('app-update',async()=>{const version=app.getVersion();let blocked=null;
  if(!app.isPackaged)return{version,latest:version,blocked:null}; // run from source: never offer to update
  const pd=pendRead();
  if(pd&&pd.to){const cmp=(a,b)=>{const x=String(a).split('.').map(Number),y=String(b).split('.').map(Number);for(let i=0;i<3;i++){if((x[i]||0)!==(y[i]||0))return(x[i]||0)>(y[i]||0)?1:-1;}return 0;};
    if(cmp(version,pd.to)>=0){try{fs.unlinkSync(pendF());}catch(_){}}else if(Date.now()-pd.at<14*864e5)blocked=pd.to;}
  try{const r=await fetch('https://api.github.com/repos/elegra1965-source/nms-companion/releases/latest',{headers:{'user-agent':'nms-companion'}});if(!r.ok){try{const q=await fetch('https://github.com/elegra1965-source/nms-companion/releases/latest',{redirect:'manual',headers:{'user-agent':'nms-companion'}});const loc=q.headers.get('location')||'';const m=loc.match(/\/tag\/v?([0-9.]+)$/);if(m)return {version,blocked,latest:m[1],major:''};}catch(_){}return {version,blocked,error:r.status};}const j=await r.json();return {version,blocked,latest:String(j.tag_name||'').replace(/^v/,''),major:((String(j.body||'').match(/^MAJOR:\s*(.+)$/m)||[])[1]||'').trim()};}catch(e){return {version,blocked,error:1};}});
let updReady=null,updBusy=false;
handle('app-download',async(e)=>{
  const send=o=>{try{e.sender.send('app-upd',o);}catch(_){}};
  if(process.platform==='win32'&&app.isPackaged&&!process.env.PORTABLE_EXECUTABLE_DIR){
    if(updReady){send({k:'ready'});return true;}
    if(updBusy)return true;updBusy=true;
    const fail=er=>{try{fs.appendFileSync(path.join(app.getPath('documents'),'NMS Companion','update.log'),new Date().toISOString()+' '+String(er&&er.stack||er)+'\n');}catch(_){}if(!updBusy)return;updBusy=false;send({k:'fail'});shell.openExternal(REL+dlName());};
    try{const {autoUpdater}=require('electron-updater');autoUpdater.autoDownload=false;autoUpdater.autoInstallOnAppQuit=false;
      autoUpdater.removeAllListeners();
      autoUpdater.on('download-progress',p=>send({k:'progress',p:p.percent,bps:p.bytesPerSecond}));
      autoUpdater.on('update-downloaded',inf=>{updBusy=false;updReady={version:inf&&inf.version};send({k:'ready'});});
      autoUpdater.on('error',fail);
      send({k:'start'});
      const r=await autoUpdater.checkForUpdates();if(!r||!r.updateInfo){updBusy=false;send({k:'browser'});shell.openExternal(REL+dlName());return true;}
      await autoUpdater.downloadUpdate();return true;
    }catch(err){fail(err);return true;}
  }
  send({k:'browser'});shell.openExternal(REL+dlName());return true;});
// the installer only opens when the page asks: after its countdown or its button
handle('app-install',async()=>{if(!updReady)return false;
  try{fs.writeFileSync(pendF(),JSON.stringify({to:updReady.version,at:Date.now()}));}catch(_){}
  const {autoUpdater}=require('electron-updater');app.quitting=true;setTimeout(()=>autoUpdater.quitAndInstall(false,true),1500);return true;});
handle('app-uninstall',async()=>{
  if(process.platform==='win32'){shell.openExternal('ms-settings:appsfeatures');return 'Windows Settings opened: find NMS Companion in the list and choose Uninstall. If you use the portable version, just delete the file. Your saved files stay in Documents/NMS Companion.';}
  if(process.platform==='darwin')return 'Drag NMS Companion from Applications to the Bin. Your saved files stay in Documents/NMS Companion.';
  return 'Delete the AppImage file. Your saved files stay in Documents/NMS Companion.';});
// Atlas with the user's own Claude key (one request per call, no server of ours involved)
handle('ai',async(_e,a)=>{const key=a&&a.key,body=a&&a.body;if(typeof key!=='string'||key.length<8||key.length>300||/\s/.test(key)||!body||typeof body!=='object'||Array.isArray(body)||JSON.stringify(body).length>400000)return {ok:false,status:0,text:'bad request'};
  const models=['claude-haiku-4-5-20251001','claude-sonnet-4-6'];let last={status:0,text:''};
  for(const m of models){
    try{const r=await fetch('https://api.anthropic.com/v1/messages',{method:'POST',headers:{'content-type':'application/json','x-api-key':key,'anthropic-version':'2023-06-01'},body:JSON.stringify({...body,model:m})});
      const t=await r.text();if(r.ok)return {ok:true,json:JSON.parse(t)};last={status:r.status,text:t.slice(0,300)};if(r.status===401||r.status===429)break;}
    catch(e){last={status:0,text:String(e).slice(0,200)};}
  }
  return {ok:false,...last};});
