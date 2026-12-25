/* Real-time 3D dreamy Islamic night-sky world (Three.js): stars, constellations, fluffy clouds,
   glowing lanterns, crescent moon, a mosque and an open Quran on clouds, and a waving girl.
   Drawn behind the milestone map and the photo slideshow. No WebGL = nothing happens and the flat CSS background stays. */
(function(){
  if(!window.THREE) return;
  const cvs=document.getElementById('gl'); if(!cvs) return;
  const T=THREE, body=document.body;
  if(T.ColorManagement) T.ColorManagement.legacyMode=false;
  let renderer;
  try{ renderer=new T.WebGLRenderer({canvas:cvs,antialias:true,powerPreference:'default'}); }catch(e){ return; }
  if(!renderer.getContext()) return;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
  renderer.outputEncoding=T.sRGBEncoding;

  const scene=new T.Scene();
  (function(){   // deep navy -> teal -> navy sky
    const c=document.createElement('canvas'); c.width=4; c.height=256; const g=c.getContext('2d'), gr=g.createLinearGradient(0,0,0,256);
    gr.addColorStop(0,'#08204f'); gr.addColorStop(.4,'#0c4a78'); gr.addColorStop(.72,'#15808f'); gr.addColorStop(1,'#0e4f7c');
    g.fillStyle=gr; g.fillRect(0,0,4,256); const tex=new T.CanvasTexture(c); tex.encoding=T.sRGBEncoding; scene.background=tex;
  })();
  scene.fog=new T.Fog(0x0c4a78,90,330);

  const FOV=50, CAMZ=30;
  const camera=new T.PerspectiveCamera(FOV,1,.5,900);
  scene.add(new T.HemisphereLight(0xbfe6ff,0x2a5a8a,.85));
  const key=new T.DirectionalLight(0xfff0dd,.55); key.position.set(-20,30,40); scene.add(key);
  const warm1=new T.PointLight(0xffc766,1.4,60,2); warm1.position.set(-36,4,-18); scene.add(warm1);
  const warm2=new T.PointLight(0xffc766,1.2,60,2); warm2.position.set(46,-14,-24); scene.add(warm2);

  const M=(c,o)=>new T.MeshStandardMaterial(Object.assign({color:c,roughness:.7,metalness:0},o||{}));
  const rnd=(a,b)=>a+Math.random()*(b-a);
  const glowTex=(()=>{ const c=document.createElement('canvas'); c.width=c.height=128; const g=c.getContext('2d'), gr=g.createRadialGradient(64,64,2,64,64,64);
    gr.addColorStop(0,'rgba(255,236,170,1)'); gr.addColorStop(.35,'rgba(255,205,110,.45)'); gr.addColorStop(1,'rgba(255,190,90,0)'); g.fillStyle=gr; g.fillRect(0,0,128,128); const t=new T.CanvasTexture(c); t.encoding=T.sRGBEncoding; return t; })();
  const glow=(size,op)=>{ const s=new T.Sprite(new T.SpriteMaterial({map:glowTex,transparent:true,opacity:op==null?1:op,depthWrite:false,blending:T.AdditiveBlending,fog:false})); s.scale.set(size,size,1); return s; };

  /* positions that follow the screen edges, whatever the window shape */
  const anchored=[]; let aspect=16/9;
  const halfW=z=>Math.tan(FOV*Math.PI/360)*(CAMZ-z)*aspect;
  const place=(obj,fx,y,z)=>{ obj.position.set(0,y,z); obj.userData.fx=fx; obj.userData.baseY=y; anchored.push(obj); scene.add(obj); return obj; };
  const layout=()=>anchored.forEach(o=>{ o.position.x=o.userData.fx*halfW(o.position.z); const s=Math.min(1,.55+aspect*.25); o.scale.setScalar((o.userData.sc||1)*s); });

  /* ---------- stars + constellations ---------- */
  const starTex=(()=>{ const c=document.createElement('canvas'); c.width=c.height=64; const g=c.getContext('2d'), gr=g.createRadialGradient(32,32,0,32,32,32);
    gr.addColorStop(0,'rgba(255,255,255,1)'); gr.addColorStop(.25,'rgba(255,255,255,.8)'); gr.addColorStop(1,'rgba(255,255,255,0)'); g.fillStyle=gr; g.fillRect(0,0,64,64); return new T.CanvasTexture(c); })();
  const twinkles=[];
  for(let L=0;L<3;L++){
    const n=300, pos=new Float32Array(n*3);
    for(let i=0;i<n;i++){ pos[i*3]=rnd(-230,230); pos[i*3+1]=rnd(-110,130); pos[i*3+2]=rnd(-160,-90); }
    const g=new T.BufferGeometry(); g.setAttribute('position',new T.BufferAttribute(pos,3));
    const m=new T.PointsMaterial({map:starTex,size:[2.2,3.2,4.5][L],color:[0xffffff,0xcfe8ff,0xfff0c0][L],transparent:true,depthWrite:false,fog:false,sizeAttenuation:true});
    const p=new T.Points(g,m); p.userData.ph=L*2.1; scene.add(p); twinkles.push(p);
  }
  const constellations=[
    [[-70,34,-110],[-58,40,-110],[-50,30,-110],[-38,36,-110],[-30,24,-110]],
    [[24,-22,-110],[34,-14,-110],[46,-24,-110],[56,-12,-110],[48,-4,-110]],
    [[-8,38,-115],[2,30,-115],[12,36,-115],[6,22,-115]],
    [[72,30,-115],[82,38,-115],[92,28,-115]]
  ];
  constellations.forEach(c=>{
    const lp=[]; for(let i=0;i<c.length-1;i++){ lp.push(...c[i],...c[i+1]); }
    const lg=new T.BufferGeometry(); lg.setAttribute('position',new T.Float32BufferAttribute(lp,3));
    scene.add(new T.LineSegments(lg,new T.LineBasicMaterial({color:0xbfe2ff,transparent:true,opacity:.45,fog:false})));
    const pg=new T.BufferGeometry(); pg.setAttribute('position',new T.Float32BufferAttribute(c.flat(),3));
    scene.add(new T.Points(pg,new T.PointsMaterial({map:starTex,size:5,color:0xffffff,transparent:true,depthWrite:false,fog:false})));
  });

  /* ---------- fluffy clouds ---------- */
  const cloudMats=[0xfff3f8,0xefe6ff,0xffffff,0xe3f1ff].map(c=>new T.MeshStandardMaterial({color:c,roughness:1,emissive:c,emissiveIntensity:.28}));
  const makeCloud=(w,tint)=>{
    const g=new T.Group(), m=cloudMats[tint==null?Math.random()*4|0:tint], n=Math.max(5,Math.round(w/2.6));
    for(let i=0;i<n;i++){ const r=rnd(.18,.34)*w*(1-Math.abs(i/(n-1)-.5)*.9), s=new T.Mesh(new T.IcosahedronGeometry(r,2),m);
      s.position.set((i/(n-1)-.5)*w,rnd(-.04,.1)*w+r*.2,rnd(-.12,.12)*w); s.scale.y=.8; g.add(s); }
    return g;
  };
  const clouds=[];
  const addCloud=(w,fx,y,z,tint)=>{ const c=makeCloud(w,tint); c.userData.ph=Math.random()*6; c.userData.sc=1; place(c,fx,y,z); clouds.push(c); return c; };
  [[22,-1.0,-31,-26],[26,-.6,-33,-30],[30,-.15,-34,-34],[26,.35,-33,-30],[28,.85,-31,-28],[16,1.02,-26,-22],[18,-.95,-24,-22]].forEach(a=>addCloud(...a));
  [[16,-.95,19,-30],[14,.72,22,-36],[12,.1,26,-50],[10,-.35,8,-46],[9,.35,-6,-50],[12,-.6,-10,-44],[10,.55,14,-52]].forEach(a=>addCloud(...a));

  /* ---------- hanging lanterns ---------- */
  const lanternProfile=[[0,-2.4],[1.0,-2.2],[1.5,-1.4],[1.7,-.2],[1.5,1.2],[1.1,2],[.5,2.5],[0,2.6]].map(a=>new T.Vector2(a[0],a[1]));
  const gold=M(0xe8b94a,{metalness:.65,roughness:.35,emissive:0x3a2200,emissiveIntensity:.4});
  const lanterns=[];
  const makeLantern=(len,s)=>{
    const root=new T.Group(), pend=new T.Group(); root.add(pend);
    const str=new T.Mesh(new T.CylinderGeometry(.06,.06,len,4),M(0xd9b45a,{emissive:0x553300,emissiveIntensity:.4})); str.position.y=-len/2; pend.add(str);
    const lan=new T.Group(); pend.add(lan);
    const inner=new T.Mesh(new T.SphereGeometry(1.5,14,12),new T.MeshBasicMaterial({color:0xffdf8a})); inner.scale.set(1,1.4,1); lan.add(inner);
    const frame=new T.Mesh(new T.LatheGeometry(lanternProfile,8),M(0xe8b94a,{metalness:.5,roughness:.4,transparent:true,opacity:.55,emissive:0x6a4200,emissiveIntensity:.5,side:T.DoubleSide})); lan.add(frame);
    for(let i=0;i<4;i++){ const b=new T.Mesh(new T.CylinderGeometry(.09,.09,5,5),gold); const a=i/4*Math.PI*2; b.position.set(Math.cos(a)*1.55,0,Math.sin(a)*1.55); lan.add(b); }
    const cap=new T.Mesh(new T.ConeGeometry(1.5,1.4,8),gold); cap.position.y=3.2; lan.add(cap);
    const ring=new T.Mesh(new T.TorusGeometry(.4,.1,6,12),gold); ring.position.y=4.1; lan.add(ring);
    const base=new T.Mesh(new T.ConeGeometry(.9,1.2,8),gold); base.position.y=-3.1; base.rotation.x=Math.PI; lan.add(base);
    lan.add(glow(11,.95));
    lan.position.y=-len-2.6;   // lantern hangs at the end of the string (pivot = top)
    root.userData.pend=pend; root.userData.ph=Math.random()*6; root.userData.sc=s||1; return root;
  };
  [[-.8,30,-22,12,1.0],[-.55,30,-26,24,.9],[.16,30,-30,8,.85],[.5,30,-34,19,.8],[.93,30,-26,14,.95],[-.3,30,-40,5,.7]].forEach(a=>{
    const l=makeLantern(a[3],a[4]); place(l,a[0],a[1],a[2]); lanterns.push(l); });

  /* ---------- crescent moons + gold stars ---------- */
  const crescent=(R,thick)=>{ const sh=new T.Shape(), ang=.9; sh.absarc(0,0,R,ang,Math.PI*2-ang,false); sh.absarc(R*.42,0,R*.82,Math.PI*2-ang*1.05,ang*1.05,true);
    const g=new T.ExtrudeGeometry(sh,{depth:thick,bevelEnabled:true,bevelThickness:.25,bevelSize:.25,bevelSegments:2}); g.center();
    const m=new T.Mesh(g,M(0xffe7a8,{emissive:0xffc766,emissiveIntensity:.8,roughness:.4})); const grp=new T.Group(); grp.add(m); grp.add(glow(R*4,.6)); return grp; };
  const moons=[]; [[-.56,-17,-36,4.2],[-.12,-24,-32,2.6],[.92,16,-60,3]].forEach(a=>{ const m=crescent(a[3],.9); m.userData.ph=Math.random()*6; place(m,a[0],a[1],a[2]); moons.push(m); });
  const starShape=(r)=>{ const sh=new T.Shape(); for(let i=0;i<10;i++){ const a=i/10*Math.PI*2+Math.PI/2, rr=i%2?r*.45:r; (i?sh.lineTo:sh.moveTo).call(sh,Math.cos(a)*rr,Math.sin(a)*rr); } sh.closePath(); return sh; };
  const goldStars=[];
  const makeStar=(r)=>{ const g=new T.ExtrudeGeometry(starShape(r),{depth:r*.35,bevelEnabled:true,bevelThickness:r*.12,bevelSize:r*.12,bevelSegments:2}); g.center();
    const grp=new T.Group(); grp.add(new T.Mesh(g,M(0xffd23f,{emissive:0xffa800,emissiveIntensity:.7,roughness:.35,metalness:.2}))); grp.add(glow(r*5,.8)); return grp; };
  [[-.74,2,-26,2.4],[-.6,14,-40,1.4],[.5,2,-44,1.5],[.9,22,-34,1.6],[.1,30,-44,1.2],[-.2,-12,-40,1.1],[.62,-3,-48,1.2]].forEach(a=>{ const s=makeStar(a[3]); s.userData.ph=Math.random()*6; place(s,a[0],a[1],a[2]); goldStars.push(s); });

  /* ---------- open Quran on a stand (on a cloud) ---------- */
  {
    const g=new T.Group();
    const cl=makeCloud(16,2); cl.position.y=-3.2; g.add(cl);
    const wood=M(0x8a5a2b,{roughness:.6}), wood2=M(0x6c4320);
    const leg=(rz)=>{ const b=new T.Mesh(new T.BoxGeometry(.7,7.5,.7),wood); b.rotation.z=rz; b.position.y=.8; return b; };
    const l1=leg(.5), l2=leg(-.5); l1.position.z=1; l2.position.z=-1; g.add(l1,l2);
    const tray=new T.Mesh(new T.BoxGeometry(9.6,.6,5.4),wood2); tray.position.y=3.6; tray.rotation.x=-.38; g.add(tray);
    const book=new T.Group(); book.position.set(0,4.15,.2); book.rotation.x=-.38; g.add(book);
    const mk=s=>{ const p=new T.Group(); const cv=new T.Mesh(new T.BoxGeometry(4.4,.3,5),M(0x2f7d5b)); cv.position.set(s*2.3,-.1,0); p.add(cv);
      const pg=new T.Mesh(new T.BoxGeometry(4.1,.4,4.7),M(0xfff3d2,{emissive:0xffe8b0,emissiveIntensity:.15})); pg.position.set(s*2.2,.15,0); p.add(pg);
      for(let i=0;i<7;i++){ const ln=new T.Mesh(new T.BoxGeometry(3.2,.04,.1),M(0x9a7a3a)); ln.position.set(s*2.2,.38,-1.7+i*.55); p.add(ln); }
      p.rotation.z=-s*.1; book.add(p); return p; };
    mk(1); mk(-1);
    const st=makeStar(1.7); st.position.set(0,11,1); g.add(st);
    const gl=glow(18,.4); gl.position.set(0,5,1); g.add(gl);
    g.userData.sc=1.0; place(g,-.7,-7,-28); g.userData.ph=1; clouds.push(g);
  }

  /* ---------- mosque on a cloud ---------- */
  {
    const g=new T.Group();
    const cl=makeCloud(34,0); cl.position.y=-3.5; g.add(cl);
    const wall=M(0x9fe0d0,{emissive:0x2a6a6a,emissiveIntensity:.2}), teal=M(0x2bbfa6,{roughness:.35,metalness:.2,emissive:0x0b5a52,emissiveIntensity:.25});
    const body_=new T.Mesh(new T.BoxGeometry(14,6,6),wall); body_.position.y=3; g.add(body_);
    const drum=new T.Mesh(new T.CylinderGeometry(3.4,3.6,2,20),wall); drum.position.y=7; g.add(drum);
    const dome=new T.Mesh(new T.SphereGeometry(4,24,14,0,Math.PI*2,0,Math.PI/2),teal); dome.position.y=8; g.add(dome);
    const fin=new T.Mesh(new T.CylinderGeometry(.1,.1,2.4,6),gold); fin.position.y=13; g.add(fin);
    const cr=crescent(.8,.2); cr.position.y=14.7; cr.children[1].visible=false; g.add(cr);
    [-5.5,5.5].forEach(x=>{ const d=new T.Mesh(new T.SphereGeometry(1.8,16,10,0,Math.PI*2,0,Math.PI/2),teal); d.position.set(x,6,0); g.add(d); });
    [-8.2,8.2].forEach(x=>{ const m=new T.Mesh(new T.CylinderGeometry(.7,.9,13,10),wall); m.position.set(x,6.5,0); g.add(m);
      const bal=new T.Mesh(new T.CylinderGeometry(1.1,1.1,.4,10),gold); bal.position.set(x,10.5,0); g.add(bal);
      const tip=new T.Mesh(new T.ConeGeometry(.95,3.4,10),teal); tip.position.set(x,14.2,0); g.add(tip);
      const f=new T.Mesh(new T.SphereGeometry(.25,6,6),gold); f.position.set(x,16.2,0); g.add(f); });
    const door=new T.Mesh(new T.BoxGeometry(2.6,3.6,.3),new T.MeshBasicMaterial({color:0xffd98a})); door.position.set(0,1.9,3.1); g.add(door);
    const arch=new T.Mesh(new T.CylinderGeometry(1.3,1.3,.3,16,1,false,0,Math.PI),new T.MeshBasicMaterial({color:0xffd98a})); arch.rotation.x=Math.PI/2; arch.position.set(0,3.7,3.1); g.add(arch);
    [-4.4,4.4].forEach(x=>{ const w=new T.Mesh(new T.BoxGeometry(1.2,2.2,.3),new T.MeshBasicMaterial({color:0xffe3a0})); w.position.set(x,3.4,3.1); g.add(w); });
    const gl=glow(22,.35); gl.position.set(0,3,4); g.add(gl);
    g.userData.sc=.95; place(g,.68,-13,-42); g.userData.ph=2; clouds.push(g);
  }

  /* ---------- waving girl on a cloud ---------- */
  let girlArm=null, girlHead=null;
  {
    const g=new T.Group();
    const cl=makeCloud(15,1); cl.position.y=-5.6; g.add(cl);
    const skin=M(0xf6cba0,{roughness:.6}), pink=M(0xf0709f,{roughness:.55}), teal=M(0x4ac1b5,{roughness:.6}), dark=M(0x2a1a10);
    const bodyM=new T.Mesh(new T.CylinderGeometry(1.5,2.6,4.2,14),teal); bodyM.position.y=1.2; g.add(bodyM);
    const pants=new T.Mesh(new T.CylinderGeometry(1.2,1.2,2,10),M(0xe0608a)); pants.position.y=-1.6; g.add(pants);
    const head=new T.Group(); head.position.y=4.8; g.add(head); girlHead=head;
    const hij=new T.Mesh(new T.SphereGeometry(2.45,20,16),pink); hij.scale.set(1,1.08,.98); head.add(hij);
    const scarf=new T.Mesh(new T.CylinderGeometry(2.3,2.9,2,16),pink); scarf.position.y=-2; head.add(scarf);
    const face=new T.Mesh(new T.SphereGeometry(1.75,20,16),skin); face.position.set(0,-.05,.95); face.scale.set(1,1.05,.8); head.add(face);
    const inner=new T.Mesh(new T.TorusGeometry(1.75,.22,8,24),M(0xfff4f4)); inner.position.set(0,-.05,1.12); inner.scale.set(1,1.05,.8); head.add(inner);
    [-.62,.62].forEach(x=>{ const e=new T.Mesh(new T.SphereGeometry(.26,10,8),dark); e.position.set(x,.15,2.0); e.scale.set(.85,1.2,.6); head.add(e);
      const sp=new T.Mesh(new T.SphereGeometry(.08,6,6),new T.MeshBasicMaterial({color:0xffffff})); sp.position.set(x+.08,.28,2.15); head.add(sp);
      const ch=new T.Mesh(new T.SphereGeometry(.3,8,6),M(0xff9db0)); ch.position.set(x*1.55,-.55,1.85); ch.scale.set(1,.6,.4); head.add(ch); });
    const sm=new T.Mesh(new T.TorusGeometry(.4,.07,6,12,Math.PI),M(0xb04a4a)); sm.position.set(0,-.75,2.05); sm.rotation.z=Math.PI; head.add(sm);
    const armR=new T.Group(); armR.position.set(2,3,0); g.add(armR); girlArm=armR;
    const ua=new T.Mesh(new T.CylinderGeometry(.5,.45,2.8,8),teal); ua.position.y=1.3; armR.add(ua); const hand=new T.Mesh(new T.SphereGeometry(.6,10,8),skin); hand.position.y=2.9; armR.add(hand);
    const armL=new T.Mesh(new T.CylinderGeometry(.5,.45,3,8),teal); armL.position.set(-2.1,2,.3); armL.rotation.z=.5; g.add(armL);
    const hl=new T.Mesh(new T.SphereGeometry(.6,10,8),skin); hl.position.set(-3.1,.6,.3); g.add(hl);
    g.userData.sc=1.1; place(g,.84,7,-24); g.userData.ph=3; clouds.push(g);
  }

  /* ---------- loop ---------- */
  let W=0,H=0;
  function resize(){ W=innerWidth; H=innerHeight; renderer.setSize(W,H,false); aspect=W/H; camera.aspect=aspect; camera.updateProjectionMatrix(); layout(); }
  addEventListener('resize',resize); resize();
  let mx=0,my=0; addEventListener('pointermove',e=>{ mx=e.clientX/innerWidth-.5; my=e.clientY/innerHeight-.5; },{passive:true});
  let shot=0, shotCur=0, t=0, last=performance.now(), running=false, raf=0;
  const look=new T.Vector3();
  function frame(now){
    raf=0; if(!running) return;
    const dt=Math.min(.05,(now-last)/1000); last=now;
    if(!body.classList.contains('paused')) t+=dt;
    shotCur+=(shot-shotCur)*Math.min(1,dt*1.2);
    camera.position.set(Math.sin(t*.13)*3.2+Math.sin(shotCur*.8)*4+mx*3.5, Math.sin(t*.1)*1.4+Math.cos(shotCur*.6)*1.5-my*2.2, CAMZ+Math.sin(t*.07)*2.2);
    look.set(Math.sin(t*.09)*2+Math.sin(shotCur*.8)*-2,-1+Math.sin(t*.11),-30); camera.lookAt(look);
    camera.rotation.z=Math.sin(t*.12)*.012;
    twinkles.forEach(p=>{ p.material.opacity=.55+.45*Math.sin(t*(1.1+p.userData.ph*.35)+p.userData.ph); });
    clouds.forEach(c=>{ const u=c.userData; c.position.y=u.baseY+Math.sin(t*.45+u.ph)*.9; });
    lanterns.forEach(l=>{ const u=l.userData; u.pend.rotation.z=Math.sin(t*.8+u.ph)*.06; u.pend.rotation.x=Math.cos(t*.6+u.ph)*.03; });
    moons.forEach(m=>{ m.position.y=m.userData.baseY+Math.sin(t*.7+m.userData.ph)*.8; m.rotation.z=Math.sin(t*.5+m.userData.ph)*.1; });
    goldStars.forEach(s=>{ s.position.y=s.userData.baseY+Math.sin(t*.9+s.userData.ph)*1.1; s.rotation.y=t*.9+s.userData.ph; s.children[1].material.opacity=.6+.3*Math.sin(t*2+s.userData.ph); });
    if(girlArm) girlArm.rotation.z=-2.3+Math.sin(t*4)*.35;
    if(girlHead) girlHead.rotation.z=Math.sin(t*1.2)*.06;
    warm1.intensity=1.3+Math.sin(t*3)*.15; warm2.intensity=1.1+Math.sin(t*2.6+1)*.15;
    renderer.render(scene,camera);
    raf=requestAnimationFrame(frame);
  }
  function sync(){
    const v=body.dataset.view, on=(v==='map'||v==='scene')&&!document.hidden;
    if(on&&!running){ running=true; last=performance.now(); if(!raf) raf=requestAnimationFrame(frame); }
    else if(!on){ running=false; }
  }
  new MutationObserver(sync).observe(body,{attributes:true,attributeFilter:['data-view']});
  document.addEventListener('visibilitychange',sync);
  body.classList.add('gl3d');
  running=true; frame(performance.now()); running=false; sync();
  window.GL3D={ shot:i=>{ shot=i||0; } };
})();
