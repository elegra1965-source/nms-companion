const {contextBridge,ipcRenderer,webUtils}=require('electron');
// Narrow, named API only. The page can call these functions and nothing else (no generic channel access).
const inv=(c)=>(...a)=>ipcRenderer.invoke(c,...a);
const EVENTS=new Set(['menu-click','gs','win-vis','voice-dl','ears-dl','say-dl','app-upd']);
contextBridge.exposeInMainWorld('nmscBridge',Object.freeze({
  winSet:inv('win-set'),winPlace:inv('win-place'),winGet:inv('win-get'),winAreas:inv('win-areas'),winSetB:inv('win-setb'),winHide:inv('win-hide'),winShow:inv('win-show'),winIgnore:inv('win-ignore'),cursorPos:inv('cursor-pos'),
  gameRunning:inv('game-running'),scanFile:inv('scan-file'),scanLog:inv('scan-log'),deskScanPick:inv('desk-scan-pick'),isTest:inv('is-test'),pathForFile:f=>webUtils.getPathForFile(f),clipPortal:inv('clip-portal'),clipImage:inv('clip-image'),startupGet:inv('startup-get'),startupSet:inv('startup-set'),
  sysIdle:inv('sys-idle'),appQuit:inv('app-quit'),appUpdate:inv('app-update'),appDownload:inv('app-download'),appInstall:inv('app-install'),appUninstall:inv('app-uninstall'),petsData:inv('pets-data'),
  voiceModelUrl:inv('voice-model-url'),voiceMic:inv('voice-mic'),earsStatus:inv('ears-status'),earsGet:inv('ears-get'),earsText:inv('ears-text'),sayStatus:inv('say-status'),sayGet:inv('say-get'),kokStatus:inv('kok-status'),kokGet:inv('kok-get'),sayText:inv('say-text'),
  menuPopup:inv('menu-popup'),widgetsGet:inv('widgets-get'),widgetSet:inv('widget-set'),widgetsAll:inv('widgets-all'),widgetsScale:inv('widgets-scale'),widgetsShape:inv('widgets-shape'),widgetsArrange:inv('widgets-arrange'),widgetsFoldLayout:inv('widgets-foldlayout'),widgetsPref:inv('widgets-pref'),widgetsHidden:inv('widgets-hidden'),traySet:inv('tray-set'),gsRegister:inv('gs-register'),notify:inv('notify'),ai:inv('ai'),
  fsMkdir:inv('fs-mkdir'),fsWrite:inv('fs-write'),fsAppend:inv('fs-append'),fsRead:inv('fs-read'),openPath:inv('open-path'),
  on:(c,f)=>{if(typeof c!=='string'||!EVENTS.has(c)||typeof f!=='function')return;ipcRenderer.on(c,(_e,d)=>f(d));}
}));
