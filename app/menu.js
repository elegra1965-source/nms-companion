/* Laylaps menu window: draws the item tree it is sent and reports clicks. Text only (textContent), nothing from outside. */
(function(){
'use strict';
var root=document.getElementById('m');
function st(k,v){try{if(v===undefined)return localStorage.getItem('nmscm_'+k);localStorage.setItem('nmscm_'+k,v);}catch(e){}return null;}
function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!==undefined&&x!==null)e.textContent=x;return e;}
function report(){var m=root.getBoundingClientRect();window.nmscMenu.size(m.width+12,m.height+12);}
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
function sub(n,path){
  var w=el('div','subw'),open=st('s:'+path)==='1';if(open)w.classList.add('open');
  var h=el('div','row sub');h.appendChild(el('span','lb',n.label));var ch=el('span','chev',open?'−':'+');h.appendChild(ch);
  h.onclick=function(){var o=!w.classList.contains('open');w.classList.toggle('open',o);ch.textContent=o?'−':'+';st('s:'+path,o?'1':'0');report();};
  w.appendChild(h);var b=el('div','subbd');fill(b,n.items||[],path+'/'+n.label);w.appendChild(b);return w;
}
function sec(n,path){
  var open=st('c:'+n.label);open=open===null?!!n.open:open==='1';
  var s=el('div','sec'+(n.tone?' '+n.tone:'')+(open?' open':''));
  var h=el('div','hd');h.appendChild(document.createTextNode(n.label));if(n.hint)h.appendChild(el('span','h',n.hint));
  h.onclick=function(){var o=!s.classList.contains('open');s.classList.toggle('open',o);st('c:'+n.label,o?'1':'0');report();};
  s.appendChild(h);var b=el('div','bd');fill(b,n.items||[],path+'/'+n.label);s.appendChild(b);return s;
}
function fill(parent,items,path){
  var radios=[];
  items.forEach(function(n){
    var k=n.kind;
    if(k==='sep'){parent.appendChild(el('div','sep'));}
    else if(k==='banner'){var u=el('div','upd');u.appendChild(el('span','',n.label));u.appendChild(el('span','','›'));u.onclick=function(){send(n);};parent.appendChild(u);}
    else if(k==='sec'){parent.appendChild(sec(n,path));}
    else if(k==='sub'){parent.appendChild(sub(n,path));}
    else if(k==='grid'||k==='seg'||k==='foot'){
      var g=el('div',k==='grid'?'grid':k==='seg'?'seg':'foot'),grp=[];
      (n.items||[]).forEach(function(c){var e=chip(c,grp);grp.push({n:c,c:e});g.appendChild(e);});parent.appendChild(g);
    } else {
      var r=row(n);
      if(n.type==='radio'){radios.push({n:n,c:r});r.onclick=function(){if(n.enabled===false)return;radios.forEach(function(x){x.n.checked=false;x.c.classList.remove('sel');});n.checked=true;r.classList.add('sel');send(n);};}
      parent.appendChild(r);
    }
  });
}
window.nmscMenu.onInit(function(d){
  root.style.setProperty('--mh',(d.maxH-12)+'px');
  root.textContent='';fill(root,d.items||[],'');
  requestAnimationFrame(function(){requestAnimationFrame(report);});
});
document.addEventListener('keydown',function(e){if(e.key==='Escape')window.nmscMenu.close();});
document.addEventListener('contextmenu',function(e){e.preventDefault();});
})();
