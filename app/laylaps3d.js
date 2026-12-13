// 3D Laylaps (trial): draws the real 3D sentinel on a canvas over the normal picture. Off switch: Laylaps menu > 3D Laylaps.
(function(){
  'use strict';
  var DSH={y:.43,x:.36,px:0,py:.45,pz:-.1,rx:0,ry:.24,rz:.15},RY=null,RV=null,RN3=null,RQ=null,RN=4,KEY='nmsc_3d',cv=null,ren=null,scene,cam,holder,flames=[],dish=null,rings=[],ready=false,loading=false,running=false,aim=1,yaw=0,pit=0,last=0,sent=null,sz=0;
  function enabled(){try{var v=localStorage.getItem(KEY);return v==null?true:JSON.parse(v)!==false;}catch(e){return true;}}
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
    var bin=atob(window.LAYLAPS_GLB),u=new Uint8Array(bin.length);for(var i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);
    window.LAYLAPS_GLB=null;
    new THREE.GLTFLoader().parse(u.buffer,'',function(g){
      var m=g.scene;RY=new THREE.Vector3(0,1,0);RV=new THREE.Vector3();RN3=new THREE.Vector3(0,.55,.84).normalize();RQ=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,0,1),RN3);
      m.traverse(function(o){if(o.isMesh){var x=o.material;x.metalness=Math.min(x.metalness,.25);x.roughness=Math.max(x.roughness,.55);if(x.map&&x.emissive){x.emissiveMap=x.map;x.emissive.setRGB(.5,.5,.5)}x.needsUpdate=true}});
      var b=new THREE.Box3().setFromObject(m),c=b.getCenter(new THREE.Vector3()),z=b.getSize(new THREE.Vector3()).length();
      m.position.sub(c);holder.add(m);holder.scale.setScalar(2.1/z*.95);holder.position.y=.18;
      var gc=document.createElement('canvas');gc.width=64;gc.height=128;var gx=gc.getContext('2d'),id=gx.createImageData(64,128);
      for(var yy=0;yy<128;yy++){var v=yy/127,wd=.7+.5*v;for(var xx=0;xx<64;xx++){var uu=(xx-31.5)/32/wd,h=Math.exp(-uu*uu*2.1)*Math.pow(Math.max(0,1-Math.pow((xx-31.5)/32,2)),2),fade=Math.pow(1-v,1.7),al=h*fade*Math.min(1,v/.18);
        var k=(yy*64+xx)*4;id.data[k]=5+45*Math.pow(1-v,4)*h;id.data[k+1]=60+95*Math.pow(1-v,2.8);id.data[k+2]=255;id.data[k+3]=Math.min(255,al*235)}}
      gx.putImageData(id,0,0);var ftex=new THREE.CanvasTexture(gc);
      var rc=document.createElement('canvas');rc.width=rc.height=64;var rx=rc.getContext('2d'),rg=rx.createRadialGradient(32,32,0,32,32,32);
      rg.addColorStop(0,'rgba(140,210,255,1)');rg.addColorStop(.2,'rgba(50,140,255,.9)');rg.addColorStop(.55,'rgba(25,90,255,.45)');rg.addColorStop(1,'rgba(20,70,255,0)');rx.fillStyle=rg;rx.fillRect(0,0,64,64);
      var gtex=new THREE.CanvasTexture(rc);
      [[-.452,-.94],[-.014,-.87],[.458,-.94]].forEach(function(p,i){
        var mat=new THREE.MeshBasicMaterial({map:ftex,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,depthTest:false,side:THREE.DoubleSide});
        var f=new THREE.Group(),p1=new THREE.Mesh(new THREE.PlaneGeometry(.66,.6),mat),p2=new THREE.Mesh(new THREE.PlaneGeometry(.66,.6),mat);p2.rotation.y=Math.PI/2;f.add(p1,p2);f.renderOrder=10;f.position.set(p[0],p[1]-.36,0);m.add(f);
        var sp=new THREE.Sprite(new THREE.SpriteMaterial({map:gtex,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,depthTest:false}));sp.renderOrder=11;sp.scale.setScalar(.3);sp.position.set(p[0],p[1]-.02,0);m.add(sp);
        flames.push({f:f,sp:sp,y:p[1],ph:i*2.1});
      });
      // the dish is part of the one baked mesh: cut the triangles that sit wholly up there into their own mesh so it can turn on its stalk
      var bm=null;try{m.traverse(function(o){if(o.isMesh&&!bm)bm=o});var g0=bm.geometry,ps=g0.attributes.position,ix=g0.index;
        if(ix){var A=ix.array,dn=[],bn=[],q,k,ok;for(q=0;q<A.length;q+=3){ok=true;for(k=0;k<3;k++){var vv=A[q+k];if(ps.getY(vv)<DSH.y||Math.abs(ps.getX(vv))>DSH.x){ok=false;break;}}if(ok)dn.push(A[q],A[q+1],A[q+2]);else bn.push(A[q],A[q+1],A[q+2]);}
          if(dn.length>600){var D=g0.clone();D.setIndex(dn);D.translate(-DSH.px,-DSH.py,-DSH.pz);g0.setIndex(bn);dish=new THREE.Mesh(D,bm.material);dish.position.set(DSH.px,DSH.py,DSH.pz);bm.add(dish);}}}catch(e){dish=null;}
      // signal rings: small to large, leaving the dish one after another
      var gr=document.createElement('canvas');gr.width=gr.height=128;var gq=gr.getContext('2d');gq.lineWidth=7;gq.strokeStyle='rgba(120,235,255,1)';gq.shadowColor='rgba(0,214,238,1)';gq.shadowBlur=10;gq.beginPath();gq.arc(64,64,52,0,Math.PI*2);gq.stroke();
      var rtex=new THREE.CanvasTexture(gr);
      for(var ri=0;ri<RN;ri++){var rs=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:rtex,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));rs.renderOrder=12;rs.visible=false;(dish&&bm?bm:m).add(rs);rings.push(rs);}
      ready=true;loading=false;document.body.classList.add('l3d');
    },function(){loading=false;});
  }
  function start(){
    if(ready||loading||!enabled())return;loading=true;
    Promise.resolve().then(function(){return window.THREE?0:load('vendor/three.min.js');})
      .then(function(){return THREE.GLTFLoader?0:load('vendor/GLTFLoader.js');})
      .then(function(){return window.LAYLAPS_GLB?0:load('vendor/laylaps-glb.js');})
      .then(build).catch(function(){}); /* no 3D on this computer: stay with the picture, do not retry */
  }
  function frame(t){
    requestAnimationFrame(frame);
    if(!ready||!enabled()||!inComp()||document.hidden)return;
    if(t-last<33)return;var dt=Math.min(100,t-last);last=t;
    var sleep=document.body.classList.contains('lsleep');
    var S=Math.max(64,Math.round((sent.clientWidth||150)*Math.min(window.devicePixelRatio||1,2)));
    if(S!==sz){sz=S;ren.setPixelRatio(1);ren.setSize(S,S,false);}
    var ty=aim*.75+.05*Math.sin(t/1700),tp=sleep?.28:.04*Math.sin(t/900);
    var k=1-Math.pow(.0015,dt/1000);yaw+=(ty-yaw)*k;pit+=(tp-pit)*k;
    holder.rotation.set(pit,yaw,.03*Math.sin(t/1300),'YXZ');
    holder.position.y=.18+(sleep?-.05:.04*Math.sin(t/600));
    for(var i=0;i<flames.length;i++){var q=flames[i],L=(sleep?.3:1.0)+(sleep?0:.1*Math.sin(t/70+q.ph)+.06*Math.sin(t/31+q.ph*2));
      q.f.scale.set(1+.08*Math.sin(t/55+q.ph),L,1+.08*Math.sin(t/63+q.ph));q.f.position.y=q.y-.02-L*.3;q.sp.scale.setScalar(.28+.03*Math.sin(t/40+q.ph));}
    if(dish){dish.rotation.y=sleep?0:.95*Math.sin(t/1500);}
    for(var ri=0;ri<rings.length;ri++){var rg=rings[ri],ph=((t-ri*260)%5200)/1700;if(sleep||!dish||ph<0||ph>1||t<ri*260){rg.visible=false;continue;}
      // each ring leaves along the way the dish was pointing when it was sent, then keeps going that way
      var a0=.95*Math.sin((t-ph*1700)/1500),dd=.05+.7*ph;RV.set(DSH.rx,DSH.ry,DSH.rz).addScaledVector(RN3,dd).applyAxisAngle(RY,a0);
      rg.position.set(DSH.px+RV.x,DSH.py+RV.y,DSH.pz+RV.z);rg.quaternion.setFromAxisAngle(RY,a0).multiply(RQ);
      rg.scale.setScalar(2*(.12+.4*ph));rg.visible=true;rg.material.opacity=Math.pow(1-ph,1.3)*.95;}
    ren.render(scene,cam);
  }
  function sync(){
    var cl=document.body.classList,has=cl.contains('l3d');
    if(!enabled()){if(has)cl.remove('l3d');return;}
    if(ready){if(!has)cl.add('l3d');}else if(inComp())start();
  }
  window.L3D={aim:function(d){aim=d>0?1:-1;},sync:sync,isOn:function(){return ready&&enabled();}};
  new MutationObserver(sync).observe(document.body,{attributes:true,attributeFilter:['class']});
  requestAnimationFrame(frame);
  if(document.readyState!=='loading')sync();else document.addEventListener('DOMContentLoaded',sync);
})();
