const {contextBridge,ipcRenderer}=require('electron');
// Widget windows only: close themselves, open an https link, be dragged. Nothing else.
contextBridge.exposeInMainWorld('nmscW',Object.freeze({
  close:()=>ipcRenderer.invoke('widget-close'),
  open:u=>ipcRenderer.invoke('widget-open',String(u).slice(0,300)),
  moveTo:(x,y)=>ipcRenderer.send('widget-move',Math.round(+x)||0,Math.round(+y)||0),
  resize:(sx,sy)=>ipcRenderer.send('widget-resize',Math.round(+sx)||0,Math.round(+sy)||0),
  dropped:()=>ipcRenderer.send('widget-dropped')
}));
