/* The one small button the widgets fold into. Click to fan them out or fold them back, drag to move it. */
(function(){
'use strict';
var n=new URLSearchParams(location.search).get('n')||'';document.getElementById('n').textContent=n;
var dg=null,moved=false,sx=0,sy=0;
document.addEventListener('pointerdown',function(e){if(e.button!==0)return;dg={ox:e.screenX-window.screenX,oy:e.screenY-window.screenY};sx=e.screenX;sy=e.screenY;moved=false;try{document.body.setPointerCapture(e.pointerId);}catch(x){}});
document.addEventListener('pointermove',function(e){if(!dg)return;
  if(!moved&&Math.hypot(e.screenX-sx,e.screenY-sy)>4){moved=true;try{window.nmscW.launcherDragStart();}catch(x){}}
  if(moved)try{window.nmscW.launcherMove(e.screenX-dg.ox,e.screenY-dg.oy);}catch(x){}});
document.addEventListener('pointerup',function(){if(!dg)return;try{if(moved)window.nmscW.launcherDrop();else window.nmscW.launcherToggle();}catch(x){}dg=null;});
document.addEventListener('dragstart',function(e){e.preventDefault();});
document.addEventListener('contextmenu',function(e){e.preventDefault();try{window.nmscW.launcherMenu();}catch(x){}});
})();
