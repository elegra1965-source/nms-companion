const {contextBridge,ipcRenderer}=require('electron');
// Menu window only: it can show the items it is given and report a click. Nothing else.
contextBridge.exposeInMainWorld('nmscMenu',Object.freeze({
  pick:(id,keep)=>ipcRenderer.invoke('menu-pick',String(id).slice(0,60),!!keep),
  size:(w,h)=>ipcRenderer.invoke('menu-size',Math.round(+w)||0,Math.round(+h)||0),
  close:()=>ipcRenderer.invoke('menu-close'),
  onInit:f=>{if(typeof f==='function')ipcRenderer.on('menu-init',(_e,d)=>f(d));}
}));
