const {contextBridge,ipcRenderer}=require('electron');
// Widget windows only: close themselves, open an https link, be dragged. Nothing else.
contextBridge.exposeInMainWorld('nmscW',Object.freeze({
  close:()=>ipcRenderer.invoke('widget-close'),
  open:u=>ipcRenderer.invoke('widget-open',String(u).slice(0,300)),
  moveTo:(x,y)=>ipcRenderer.send('widget-move',Math.round(+x)||0,Math.round(+y)||0),
  resize:(sx,sy)=>ipcRenderer.send('widget-resize',Math.round(+sx)||0,Math.round(+sy)||0),
  launcherMenu:()=>ipcRenderer.send('launcher-menu'),
  launcherToggle:()=>ipcRenderer.send('launcher-toggle'),
  launcherDragStart:()=>ipcRenderer.send('launcher-dragstart'),
  launcherMove:(x,y)=>ipcRenderer.send('launcher-move',Math.round(+x)||0,Math.round(+y)||0),
  launcherDrop:()=>ipcRenderer.send('launcher-drop'),
  pin:()=>ipcRenderer.send('widget-pin'),
  onFlag:f=>{if(typeof f==='function')ipcRenderer.on('wflag',(_e,o)=>f({fold:!!(o&&o.fold),pinned:!!(o&&o.pinned)}));},
  expand:()=>ipcRenderer.send('widget-expand'),
  onMode:f=>{if(typeof f==='function')ipcRenderer.on('wmode',(_e,m)=>f(m==='icon'?'icon':'full'));},
  dropped:()=>ipcRenderer.send('widget-dropped')
}));
