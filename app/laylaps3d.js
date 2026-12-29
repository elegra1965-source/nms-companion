// 3D Laylaps (trial): draws the real 3D sentinel on a canvas over the normal picture. Off switch: Laylaps menu > 3D Laylaps.
(function(){
  'use strict';
  var DSH={px:0,py:.665,pz:.29,rx:0,ry:.2,rz:.28},RY=null,RV=null,RN3=null,RQ=null,RN=5,KEY='nmsc_3d',cv=null,ren=null,scene,cam,holder,dish=null,rings=[],ready=false,loading=false,running=false,aim=1,yaw=0,pit=0,last=0,sent=null,sz=0;
  // one drive jet at the back, as in the game: it burns only while he travels
  var rear=[],mx=null,my=null,mw=null,movedAt=-1e9,way=1;
  function bytes(t){var b=atob(t),u=new Uint8Array(b.length);for(var i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u;}
  function canvas(w,h,draw){var c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'));var t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;return t;}
  function paint(hex,o){var c=new THREE.MeshStandardMaterial(Object.assign({metalness:.25,roughness:.55,side:THREE.DoubleSide,flatShading:true},o||{}));c.color.setHex(hex).convertSRGBToLinear();c.emissive.copy(c.color).multiplyScalar(.1);return c;}
  function glow(hex){var c=new THREE.MeshBasicMaterial({side:THREE.DoubleSide});c.color.setHex(hex).convertSRGBToLinear();return c;}
  var BLUE=0x2257bf;
  // side flap decals, painted in game layout: dashed white stripe, small square mark, rivets, a little wear
  function flapTex(icon){return canvas(256,256,function(x){
    x.fillStyle='#2257bf';x.fillRect(0,0,256,256);var s=11,R=function(){return (s=(s*16807)%2147483647)/2147483647;};
    for(var i=0;i<260;i++){x.fillStyle=R()<.5?'rgba(255,255,255,.07)':'rgba(0,10,40,.10)';x.fillRect(R()*256,R()*256,1+R()*14,1+R()*2);}
    if(!icon){x.save();x.translate(128,128);x.rotate(-.22);x.fillStyle='#e8eef5';x.fillRect(-9,-92,18,22);for(var k=0;k<8;k++)x.fillRect(-9,-62+k*16,18,9);x.fillRect(-9,70,18,20);x.restore();}
    else{x.strokeStyle='#cfe0f5';x.lineWidth=4;x.strokeRect(52,168,34,34);x.strokeRect(61,177,16,16);x.fillStyle='#cfe0f5';x.fillRect(66,182,6,6);}
    x.fillStyle='#0b1c3a';[[22,22],[234,22],[22,234],[234,234]].forEach(function(p){x.beginPath();x.arc(p[0],p[1],5,0,7);x.fill();});
  });}
  function model(){
    var D=window.LAYLAPS_STL,P=new Float32Array(bytes(D.p).buffer),M=bytes(D.m),DI=bytes(D.d),C=D.c;
    var mats=[paint(BLUE),paint(0x1c1f25),paint(0x15171b,{metalness:.5,roughness:.4}),paint(0x1f7a55),paint(BLUE),glow(0x9fd8ff),glow(0x3fd2ff),paint(0x8b929b),
      paint(0xffffff,{vertexColors:true}),paint(0xc9ced6,{metalness:.5,roughness:.35}),null,paint(0x1a478f)];
    var group=new THREE.Group(),dg=new THREE.Group();dg.position.set(DSH.px,DSH.py,DSH.pz);group.add(dg);
    var bins={};
    for(var t=0;t<M.length;t++){var id=M[t],key=id+'_'+DI[t];
      if(id===10){var fz=(P[t*9+2]+P[t*9+5]+P[t*9+8])/3,side=P[t*9]>0?1:-1;key=(fz>.02?'f':'r')+(side>0?'R':'L');}
      (bins[key]=bins[key]||[]).push(t);}
    var front=flapTex(false),back=flapTex(true);
    Object.keys(bins).forEach(function(key){
      var T=bins[key],pos=new Float32Array(T.length*9),flap=key[0]==='f'||key[0]==='r',id=flap?10:+key.split('_')[0],isD=!flap&&key.split('_')[1]==='1';
      for(var i=0;i<T.length;i++)for(var k=0;k<9;k++)pos[i*9+k]=P[T[i]*9+k];
      var g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));
      var mat=mats[id];
      if(flap){ /* flat projection from the side, stretched over this flap */
        var a=[1e9,1e9],z=[-1e9,-1e9],uv=new Float32Array(T.length*6);
        for(var v=0;v<pos.length;v+=3){a[0]=Math.min(a[0],pos[v+2]);z[0]=Math.max(z[0],pos[v+2]);a[1]=Math.min(a[1],pos[v+1]);z[1]=Math.max(z[1],pos[v+1]);}
        for(var w=0,q=0;w<pos.length;w+=3,q+=2){var uu=(pos[w+2]-a[0])/(z[0]-a[0]);uv[q]=key[1]==='R'?1-uu:uu;uv[q+1]=(pos[w+1]-a[1])/(z[1]-a[1]);}
        g.setAttribute('uv',new THREE.BufferAttribute(uv,2));
        var tex=key[0]==='f'?front:back;mat=paint(0xffffff,{map:tex,emissiveMap:tex});mat.emissive.setRGB(.1,.1,.1);
      }
      if(id===8){var col=new Float32Array(T.length*9),c1=new THREE.Color(0x2257bf).convertSRGBToLinear(),c2=new THREE.Color(0x2fe0a0).convertSRGBToLinear(),cc=new THREE.Color();
        for(var n=0;n<pos.length;n+=3){cc.copy(c1).lerp(c2,Math.max(0,Math.min(1,.5+(pos[n]+pos[n+1]-C[1])*2.2)));col[n]=cc.r;col[n+1]=cc.g;col[n+2]=cc.b;}
        g.setAttribute('color',new THREE.BufferAttribute(col,3));mat.emissive.setRGB(.02,.08,.1);}
      g.computeVertexNormals();
      if(isD){g.translate(-DSH.px,-DSH.py,-DSH.pz);dg.add(new THREE.Mesh(g,mat));}else group.add(new THREE.Mesh(g,mat));
    });
    // the eye: concentric lens rings like the in-game camera
    var eye=canvas(256,256,function(x){[[128,'#0a2a66'],[108,'#39c8ff'],[92,'#0d47b0'],[70,'#8fe6ff'],[58,'#07245c'],[40,'#2aa8f0'],[22,'#ffffff']].forEach(function(r){x.fillStyle=r[1];x.beginPath();x.arc(128,128,r[0],0,7);x.fill();});});
    var em=new THREE.Mesh(new THREE.CircleGeometry(.15,40),new THREE.MeshBasicMaterial({map:eye}));em.position.set(0,0,.766);group.add(em);
    // small white marking on each upper plate
    var lab=canvas(128,64,function(x){x.fillStyle='#dbe8fa';[[8,10,34,8],[46,10,12,8],[62,10,40,8],[8,26,16,8],[28,26,52,8],[8,42,44,8],[58,42,10,8]].forEach(function(r){x.fillRect(r[0],r[1],r[2],r[3]);});});
    var ray=new THREE.Raycaster();
    [-.24,.24].forEach(function(px){ray.set(new THREE.Vector3(px*6,1.45,.33),new THREE.Vector3(-px*6,-1.45,0).normalize());group.updateMatrixWorld(true);
      var h=ray.intersectObjects(group.children,false)[0];if(!h||!h.face)return;var n=h.face.normal.clone();if(n.y<0)n.negate();
      var l=new THREE.Mesh(new THREE.PlaneGeometry(.14,.07),new THREE.MeshBasicMaterial({map:lab,transparent:true,opacity:.8,depthWrite:false}));
      l.position.copy(h.point).addScaledVector(n,.006);l.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),n);group.add(l);});
    dish=dg;return group;
  }
  function addJet(m){
    var fg=new THREE.Group();fg.position.set(0,-.17,-.725);fg.rotation.x=-Math.PI/2;m.add(fg);
    var cv2=document.createElement('canvas');cv2.width=cv2.height=256;var x=cv2.getContext('2d'),gr=x.createLinearGradient(0,0,0,256);
    gr.addColorStop(0,'rgba(255,255,225,1)');gr.addColorStop(.3,'rgba(255,236,70,.95)');gr.addColorStop(.65,'rgba(255,170,25,.6)');gr.addColorStop(1,'rgba(255,110,0,0)');x.fillStyle=gr;x.fillRect(0,0,256,256);
    x.globalCompositeOperation='destination-out';var seed=7,R=function(){return (seed=(seed*16807)%2147483647)/2147483647;};
    for(var k=0;k<60;k++){var px=R()*256,w=2+R()*7,y0=70+R()*150,q=x.createLinearGradient(0,y0,0,256);q.addColorStop(0,'rgba(0,0,0,0)');q.addColorStop(1,'rgba(0,0,0,.95)');x.fillStyle=q;x.fillRect(px,y0,w,256-y0);}
    var tex=new THREE.CanvasTexture(cv2);
    [[.085,.13,.42,.8],[.07,.085,.34,.9],[.05,.03,.24,1]].forEach(function(d){var ge=new THREE.CylinderGeometry(d[1],d[0],d[2],28,1,true),uv=ge.attributes.uv;for(var n=0;n<uv.count;n++)uv.setY(n,1-uv.getY(n));
      var c=new THREE.Mesh(ge,new THREE.MeshBasicMaterial({map:tex,transparent:true,opacity:d[3],depthWrite:false,side:THREE.DoubleSide}));c.position.y=d[2]/2;c.renderOrder=10;fg.add(c);});
    var rc2=document.createElement('canvas');rc2.width=rc2.height=64;var z=rc2.getContext('2d'),rg=z.createRadialGradient(32,32,0,32,32,32);rg.addColorStop(0,'rgba(255,245,170,.85)');rg.addColorStop(.45,'rgba(255,180,30,.35)');rg.addColorStop(1,'rgba(255,130,0,0)');z.fillStyle=rg;z.fillRect(0,0,64,64);
    var sp=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(rc2),transparent:true,depthWrite:false}));sp.scale.setScalar(.36);sp.position.y=.04;sp.renderOrder=11;fg.add(sp);
    fg.visible=false;rear.push(fg);
  }
  // has the window moved since the last frame? covers wandering, dragging, throwing and stepping aside
  function travel(t){
    var x=window.screenX,y=window.screenY,w=window.outerWidth;
    if(mx!==null&&w===mw&&Math.abs(x-mx)+Math.abs(y-my)>1){movedAt=t;if(Math.abs(x-mx)>1)way=x>mx?1:-1;}
    mx=x;my=y;mw=w;return t-movedAt<250;
  }
  // the dish listens at random: wait, swing to a new angle, settle, and only sometimes send a burst straight down that line
  // the dish sweeps the area without a break, then at a random moment eases to a stop; sometimes it pings while still
  var dA=0,dDir=1,dX=0,dQ=null,dPh=0,dSpd=0,dTop=.0015,dMode=0,dT0=-1,dDur=0,dPrev=0,pingAt=-1e9,pingN=0;
  function rnd(a,b){return a+Math.random()*(b-a);}
  function ease(k){return k*k*(3-2*k);}
  function dishReset(){dA=0;dX=0;dPh=0;dSpd=0;dT0=-1;dPrev=0;pingN=0;}
  function dishStep(t){
    var dt=dPrev?Math.min(100,t-dPrev):0;dPrev=t;
    if(dT0<0){dMode=0;dT0=t;dDur=900;dTop=rnd(.0012,.0018);}
    if(t-dT0>=dDur){
      dT0=t;dMode=(dMode+1)%4;
      if(dMode===0){dDir=Math.random()<.5?-1:1;dDur=900;dTop=rnd(.0012,.0018);pingN=0;}        // start moving
      else if(dMode===1){dDur=rnd(4000,14000);}                     // scan
      else if(dMode===2){dDur=900;}                                 // slow down
      else if(Math.random()<.65){pingAt=t+rnd(250,700);pingN=2+Math.floor(Math.random()*4);dDur=pingAt-t+(pingN-1)*260+1700+rnd(200,900);} // stop and ping
      else{pingN=0;dDur=rnd(500,2500);}                             // stop and listen
    }
    var k=Math.min(1,(t-dT0)/dDur);
    dSpd=dTop*(dMode===0?ease(k):dMode===1?1:dMode===2?1-ease(k):0);
    dPh+=dSpd*dt;dA=(dA+dDir*dSpd*dt)%(2*Math.PI);dX=.22*Math.sin(dPh*1.73+.6)-.12;return dA;
  }
  /* something catches his attention: the dish swings to it, holds, pings once, then he shakes it off */
  var nT=-1e9,nFrom=0,nTo=0;
  function noticeStep(t){
    var e=t-nT;if(e<0||e>=3600)return false;
    var k=ease(Math.min(1,e/300));dA=nFrom+(nTo-nFrom)*k;dX=-.12;dPrev=t;dT0=-1;
    return true;
  }
  function enabled(){try{var v=localStorage.getItem(KEY);return v==null?true:JSON.parse(v)!==false;}catch(e){return true;}}
  function inBar(){return !!(cv&&cv.closest&&cv.closest('.upd'));}
  function inComp(){var c=document.getElementById('comp');return !!c&&!c.hidden&&document.body.classList.contains('comp');}
  function load(src){return new Promise(function(ok,no){var s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=function(){no(new Error(src));};document.head.appendChild(s);});}
  function build(){
    sent=document.getElementById('sent');if(!sent)return;
    cv=document.createElement('canvas');cv.id='sent3d';cv.setAttribute('aria-hidden','true');sent.parentNode.insertBefore(cv,sent.nextSibling);
    ren=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:true});ren.outputEncoding=THREE.sRGBEncoding;
    scene=new THREE.Scene();
    scene.add(new THREE.HemisphereLight(0x9fc8ff,0x10141c,.95));
    var key=new THREE.DirectionalLight(0xffffff,1.15);key.position.set(2,3,3);scene.add(key);
    var rim=new THREE.DirectionalLight(0x3fb6ff,1.1);rim.position.set(-3,1,-2);scene.add(rim);
    cam=new THREE.PerspectiveCamera(30,1,.1,50);cam.position.set(0,.1,4.6);cam.lookAt(0,0,0);
    holder=new THREE.Group();scene.add(holder);
    Promise.resolve().then(function(){
      var m=model();RY=new THREE.Vector3(0,1,0);RV=new THREE.Vector3();RN3=new THREE.Vector3(0,.6,.8).normalize();RQ=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,0,1),RN3);
      window.LAYLAPS_STL=null;
      var b=new THREE.Box3().setFromObject(m),c=b.getCenter(new THREE.Vector3()),z=b.getSize(new THREE.Vector3()).length();
      m.position.sub(c);holder.add(m);holder.scale.setScalar(2.1/z*.95);holder.position.y=.18;
      addJet(m);
      // signal rings: small to large, leaving the dish one after another
      var gr=document.createElement('canvas');gr.width=gr.height=128;var gq=gr.getContext('2d');gq.lineWidth=7;gq.strokeStyle='rgba(120,235,255,1)';gq.shadowColor='rgba(0,214,238,1)';gq.shadowBlur=10;gq.beginPath();gq.arc(64,64,52,0,Math.PI*2);gq.stroke();
      var rtex=new THREE.CanvasTexture(gr);
      for(var ri=0;ri<RN;ri++){var rs=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:rtex,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));rs.renderOrder=12;rs.visible=false;m.add(rs);rings.push(rs);}
      ready=true;loading=false;document.body.classList.add('l3d');
    }).catch(function(){loading=false;});
  }
  function start(){
    if(ready||loading||!enabled())return;loading=true;
    Promise.resolve().then(function(){return window.THREE?0:load('vendor/three.min.js');})
      .then(function(){return window.LAYLAPS_STL?0:load('vendor/laylaps-stl.js');})
      .then(build).catch(function(){}); /* no 3D on this computer: stay with the picture, do not retry */
  }
  function frame(t){
    requestAnimationFrame(frame);
    if(!ready||!enabled()||!(inComp()||inBar())||document.hidden)return;
    if(t-last<14)return;var dt=Math.min(100,t-last);last=t;
    var sleep=document.body.classList.contains('lsleep');
    var S=Math.max(64,Math.round((sent.clientWidth||150)*Math.min(window.devicePixelRatio||1,2)));
    if(S!==sz){sz=S;ren.setPixelRatio(1);ren.setSize(S,S,false);}
    var go=!sleep&&!inBar()&&travel(t);
    var ne=t-nT,ty=(go?way*1.35:(inBar()?1:aim)*.75)+.05*Math.sin(t/1700)+(ne>200&&ne<2700?Math.sin(nTo)*.45:0)+(ne>2700&&ne<3400?.28*Math.sin((ne-2700)/55):0),tp=sleep?.28:.04*Math.sin(t/900);
    var k=1-Math.pow(go?.00002:.0015,dt/1000);yaw+=(ty-yaw)*k;pit+=(tp-pit)*k;
    holder.rotation.set(pit,yaw,.03*Math.sin(t/1300),'YXZ');
    holder.position.y=.18+(sleep?-.05:.04*Math.sin(t/600));
    for(var j=0;j<rear.length;j++){var fl=rear[j];fl.visible=go;if(go)fl.scale.set(1+.07*Math.sin(t/47),1+.12*Math.sin(t/63)+.08*Math.sin(t/29),1+.07*Math.sin(t/53));}
    if(sleep)dishReset();else if(!noticeStep(t))dishStep(t);if(dish){dish.rotation.set(dX,dA,0,'YXZ');dQ=dish.quaternion;}
    for(var ri=0;ri<rings.length;ri++){var rg=rings[ri],ph=(t-pingAt-ri*260)/1700;if(sleep||!dish||ri>=pingN||ph<0||ph>1){rg.visible=false;continue;}
      var dd=.05+.7*ph;RV.set(DSH.rx,DSH.ry,DSH.rz).addScaledVector(RN3,dd).applyQuaternion(dQ);
      rg.position.set(DSH.px+RV.x,DSH.py+RV.y,DSH.pz+RV.z);rg.quaternion.copy(dQ).multiply(RQ);
      rg.scale.setScalar(2*(.12+.4*ph));rg.visible=true;rg.material.opacity=Math.pow(1-ph,1.3)*.95;}
    ren.render(scene,cam);
  }
  function sync(){
    var cl=document.body.classList,has=cl.contains('l3d');
    if(!enabled()){if(has)cl.remove('l3d');return;}
    if(ready){if(!has)cl.add('l3d');}else if(inComp())start();
  }
  window.L3D={notice:function(){var t=performance.now();nT=t;nFrom=dA;nTo=dA+(Math.random()<.5?-1:1)*rnd(1,2.4);pingAt=t+700;pingN=2;},enabled:enabled,aim:function(d){aim=d>0?1:-1;},sync:sync,isOn:function(){return ready&&enabled();}};
  var sw3=document.getElementById('lay3d');if(sw3)sw3.setAttribute('aria-checked',enabled());
  new MutationObserver(sync).observe(document.body,{attributes:true,attributeFilter:['class']});
  requestAnimationFrame(frame);
  if(document.readyState!=='loading')sync();else document.addEventListener('DOMContentLoaded',sync);
})();
