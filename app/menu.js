/* Laylaps menu window: draws the item tree it is sent and reports clicks. Text only (textContent), nothing from outside. */
(function(){
'use strict';
var root=document.getElementById('m');
function st(k,v){try{if(v===undefined)return localStorage.getItem('nmscm_'+k);localStorage.setItem('nmscm_'+k,v);}catch(e){}return null;}
function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!==undefined&&x!==null)e.textContent=x;return e;}
var fl=null,flRow=null,maxH=900;
function closeFly(){if(fl){fl.remove();fl=null;}if(flRow){flRow.classList.remove('flo');flRow=null;}}
function placeFly(){if(!fl||!flRow)return;var mt=root.getBoundingClientRect().top,top=Math.max(0,flRow.getBoundingClientRect().top-mt-6);
  fl.style.marginTop=top+'px';var fh=fl.getBoundingClientRect().height;if(top+fh>maxH-12)fl.style.marginTop=Math.max(0,maxH-12-fh)+'px';}
function report(){var m=root.getBoundingClientRect(),w=m.width+12,h=m.height+12;
  if(fl){var f=fl.getBoundingClientRect();w+=f.width+4;h=Math.max(h,f.bottom+6);}window.nmscMenu.size(w,h);}
// a side panel: opens beside the main panel, on the side away from Laylaps
function openFly(row,title,tone,items,path){
  if(flRow===row){closeFly();report();return;}closeFly();
  flRow=row;row.classList.add('flo');
  fl=el('div','fly');var s=el('div','sec '+(tone||'')+' open');var h=el('div','hd',title);h.onclick=function(){closeFly();report();};
  s.appendChild(h);var b=el('div','bd');fill(b,items,path);s.appendChild(b);fl.appendChild(s);document.body.appendChild(fl);
  placeFly();requestAnimationFrame(function(){placeFly();report();});}
function send(n){if(n.id)window.nmscMenu.pick(n.id,!!n.keep);else if(!n.keep)window.nmscMenu.close();}

function row(n,sibs){
  var r=el('div','row'+(n.type==='checkbox'&&n.checked?' on':'')+(n.type==='radio'&&n.checked?' sel':'')+(n.enabled===false?' dis':''));
  r.appendChild(el('span','lb',n.label));if(n.hint)r.appendChild(el('span','ht',n.hint));
  if(n.type==='checkbox')r.appendChild(el('i','sw'));
  if(n.type==='radio')r.appendChild(el('i','rd'));
  r.onclick=function(){if(n.enabled===false)return;
    if(n.type==='checkbox'){n.checked=!n.checked;r.classList.toggle('on',n.checked);}
    send(n);};
  return r;
}
function chip(n,group){
  var c=el('div','chip'+(n.checked?(n.type==='radio'?' sel':' on'):''),n.label);
  c.onclick=function(){if(n.enabled===false)return;
    if(n.type==='checkbox'){n.checked=!n.checked;c.classList.toggle('on',n.checked);}
    else if(n.type==='radio'){group.forEach(function(x){x.n.checked=false;x.c.classList.remove('sel');});n.checked=true;c.classList.add('sel');}
    send(n);};
  return c;
}
function closeSibs(w){var p=w.parentNode;if(!p)return;Array.prototype.forEach.call(p.children,function(x){if(x!==w&&x.classList.contains('subw')&&x.classList.contains('open')){x.classList.remove('open');var c=x.querySelector('.chev');if(c)c.textContent='+';}});}
function oneOpen(p){var f=false;Array.prototype.forEach.call(p.children,function(x){if(!x.classList.contains('subw')||!x.classList.contains('open'))return;if(f){x.classList.remove('open');var c=x.querySelector('.chev');if(c)c.textContent='+';}else f=true;});}
function sub(n,path){
  var w=el('div','subw'),open=st('s:'+path)==='1';if(open)w.classList.add('open');
  var h=el('div','row sub');h.appendChild(el('span','lb',n.label));var ch=el('span','chev',open?'−':'+');h.appendChild(ch);
  h.onclick=function(){var o=!w.classList.contains('open');if(o)closeSibs(w);w.classList.toggle('open',o);ch.textContent=o?'−':'+';st('s:'+path,o?'1':'0');report();};
  w.appendChild(h);var b=el('div','subbd');fill(b,n.items||[],path+'/'+n.label);w.appendChild(b);return w;
}
function flySec(n,path){
  var s=el('div','sec fs'+(n.tone?' '+n.tone:'')),h=el('div','hd');h.appendChild(document.createTextNode(n.label));if(n.hint)h.appendChild(el('span','h',n.hint));
  h.onclick=function(){openFly(h,n.label,n.tone,n.items||[],path+'/'+n.label);};s.appendChild(h);if(n.open)setTimeout(function(){try{h.onclick();}catch(e){}},160);return s;}
function flySub(n,path,tone){
  var r=el('div','row sub');r.appendChild(el('span','lb',n.label));r.appendChild(el('span','chev','\u203a'));
  r.onclick=function(){openFly(r,n.label,tone,n.items||[],path+'/'+n.label);};return r;}
function sec(n,path){
  var open=st('c:'+n.label);open=open===null?!!n.open:open==='1';
  var s=el('div','sec'+(n.tone?' '+n.tone:'')+(open?' open':''));
  var h=el('div','hd');h.appendChild(document.createTextNode(n.label));if(n.hint)h.appendChild(el('span','h',n.hint));
  h.onclick=function(){var o=!s.classList.contains('open');s.classList.toggle('open',o);st('c:'+n.label,o?'1':'0');report();};
  s.appendChild(h);var b=el('div','bd');fill(b,n.items||[],path+'/'+n.label,{fly:true,tone:n.tone});s.appendChild(b);return s;
}
function fill(parent,items,path,o){
  var radios=[];
  items.forEach(function(n){
    var k=n.kind;
    if(k==='sep'){parent.appendChild(el('div','sep'));}
    else if(k==='banner'){var u=el('div','upd');u.appendChild(el('span','',n.label));u.appendChild(el('span','','›'));u.onclick=function(){send(n);};parent.appendChild(u);}
    else if(k==='sec'){parent.appendChild(n.fly?flySec(n,path):sec(n,path));}
    else if(k==='sub'){parent.appendChild(o&&o.fly?flySub(n,path,o.tone):sub(n,path));}
    else if(k==='grid'||k==='seg'||k==='foot'){
      var g=el('div',k==='grid'?'grid':k==='seg'?'seg':'foot'),grp=[];
      (n.items||[]).forEach(function(c){var e=chip(c,grp);grp.push({n:c,c:e});g.appendChild(e);});parent.appendChild(g);
    } else {
      var r=row(n);
      if(n.type==='radio'){radios.push({n:n,c:r});r.onclick=function(){if(n.enabled===false)return;radios.forEach(function(x){x.n.checked=false;x.c.classList.remove('sel');});n.checked=true;r.classList.add('sel');send(n);};}
      parent.appendChild(r);
    }
  });
  oneOpen(parent);
}
window.nmscMenu.onInit(function(d){
  closeFly();maxH=d.maxH;document.body.classList.toggle('l',d.dir==='l');root.style.setProperty('--mh',(d.maxH-12)+'px');
  root.textContent='';fill(root,d.items||[],'');
  requestAnimationFrame(function(){requestAnimationFrame(report);});
});
document.addEventListener('keydown',function(e){if(e.key==='Escape')window.nmscMenu.close();});
document.addEventListener('contextmenu',function(e){e.preventDefault();});
})();
