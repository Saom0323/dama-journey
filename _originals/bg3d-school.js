/* Real-time 3D storybook-school world (Three.js).
   Drawn behind the milestone map and the photo slideshow. If WebGL is not available,
   nothing happens and the flat CSS background (#story) stays. */
(function(){
  if(!window.THREE) return;
  const cvs=document.getElementById('gl'); if(!cvs) return;
  const T=THREE, body=document.body;
  if(T.ColorManagement) T.ColorManagement.legacyMode=false;   // correct (non-washed) colours
  let renderer;
  try{ renderer=new T.WebGLRenderer({canvas:cvs,antialias:true,powerPreference:'default'}); }catch(e){ return; }
  if(!renderer.getContext()) return;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
  renderer.outputEncoding=T.sRGBEncoding;

  const scene=new T.Scene();
  // sky gradient
  (function(){
    const c=document.createElement('canvas'); c.width=4; c.height=256; const g=c.getContext('2d'), gr=g.createLinearGradient(0,0,0,256);
    gr.addColorStop(0,'#4fb0f0'); gr.addColorStop(.5,'#9fd9fb'); gr.addColorStop(.85,'#fff0cf'); gr.addColorStop(1,'#ffe3a6');
    g.fillStyle=gr; g.fillRect(0,0,4,256); const tex=new T.CanvasTexture(c); tex.encoding=T.sRGBEncoding; scene.background=tex;
  })();
  scene.fog=new T.Fog(0xcfe8fb,140,420);

  const camera=new T.PerspectiveCamera(52,1,.5,700);
  scene.add(new T.HemisphereLight(0xffffff,0x7fbf80,.8));
  const sun=new T.DirectionalLight(0xfff0c8,.95); sun.position.set(-40,70,30); scene.add(sun);

  const M=(c,o)=>new T.MeshStandardMaterial(Object.assign({color:c,flatShading:true,roughness:.85,metalness:0},o||{}));
  const rnd=(a,b)=>a+Math.random()*(b-a);
  const SX=0, SZ=-24;                                   // school position

  /* ---------- ground ---------- */
  const groundY=(x,z)=>{
    const d=Math.hypot(x-SX,z-SZ), f=Math.min(1,Math.max(0,(d-26)/34));
    return (Math.sin(x*.045)*3.2+Math.cos(z*.05)*3+Math.sin((x+z)*.11)*1.4+Math.cos(x*.13-z*.09)*.8)*f;
  };
  {
    const geo=new T.PlaneGeometry(520,520,110,110); geo.rotateX(-Math.PI/2);
    const p=geo.attributes.position, col=new Float32Array(p.count*3), c1=new T.Color(0x3f9f4e), c2=new T.Color(0x2f8a40), c3=new T.Color(0x57b961), t=new T.Color();
    for(let i=0;i<p.count;i++){
      const x=p.getX(i), z=p.getZ(i), y=groundY(x,z); p.setY(i,y);
      const k=(Math.sin(x*.3)+Math.cos(z*.27))*.25+.5; t.copy(c1).lerp(k>.55?c3:c2,Math.abs(k-.5)*1.6+.1);
      col.set([t.r,t.g,t.b],i*3);
    }
    geo.setAttribute('color',new T.BufferAttribute(col,3)); geo.computeVertexNormals();
    scene.add(new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:1})));
  }

  /* ---------- winding path to the school door ---------- */
  const curve=new T.CatmullRomCurve3([[2,0,70],[-14,0,52],[12,0,38],[-10,0,24],[8,0,10],[-4,0,-2],[0,0,-12.5]].map(a=>new T.Vector3(a[0],0,a[2])));
  const pathPts=curve.getSpacedPoints(160);
  {
    const pos=[],idx=[],W=2.6;
    pathPts.forEach((pt,i)=>{
      const n=pathPts[Math.min(i+1,pathPts.length-1)].clone().sub(pathPts[Math.max(i-1,0)]); const nx=-n.z, nz=n.x, l=Math.hypot(nx,nz)||1;
      const ax=pt.x+nx/l*W, az=pt.z+nz/l*W, bx=pt.x-nx/l*W, bz=pt.z-nz/l*W;
      pos.push(ax,groundY(ax,az)+.12,az, bx,groundY(bx,bz)+.12,bz);
      if(i<pathPts.length-1){ const k=i*2; idx.push(k,k+2,k+1,k+1,k+2,k+3); }
    });
    const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(pos,3)); g.setIndex(idx); g.computeVertexNormals();
    scene.add(new T.Mesh(g,M(0xe2c27c,{side:T.DoubleSide})));
  }
  const nearPath=(x,z,r)=>pathPts.some(p=>Math.hypot(p.x-x,p.z-z)<r);

  /* ---------- the school ---------- */
  const school=new T.Group(); school.position.set(SX,0,SZ); scene.add(school);
  const box=(w,h,d,c,x,y,z,parent)=>{ const m=new T.Mesh(new T.BoxGeometry(w,h,d),M(c)); m.position.set(x,y,z); (parent||school).add(m); return m; };
  const roof=(len,hw,h,c,x,y,z)=>{ const sh=new T.Shape(); sh.moveTo(-hw,0); sh.lineTo(hw,0); sh.lineTo(0,h); sh.closePath(); const g=new T.ExtrudeGeometry(sh,{depth:len,bevelEnabled:false}); g.translate(0,0,-len/2); g.rotateY(Math.PI/2); const m=new T.Mesh(g,M(c)); m.position.set(x,y,z); school.add(m); return m; };
  box(22,8,9,0xffe3b0,0,4,0);                                   // main block
  box(10,5.5,8,0xffd6a0,-16,2.75,.5); box(10,5.5,8,0xffd6a0,16,2.75,.5);   // wings
  roof(23,5.4,3.4,0xe8564a,0,8,0.0); roof(11,4.6,2.8,0xe8564a,-16,5.5,.5); roof(11,4.6,2.8,0xe8564a,16,5.5,.5);
  box(6,7,6,0xfff0c8,0,11.5,1);                                 // clock tower
  { const c=new T.Mesh(new T.ConeGeometry(4.6,4.5,4),M(0xe8564a)); c.rotation.y=Math.PI/4; c.position.set(0,17.2,1); school.add(c); }
  { const g=new T.Mesh(new T.CircleGeometry(1.9,32),new T.MeshBasicMaterial({color:0xffffff})); g.position.set(0,12.2,4.02); school.add(g);
    const rim=new T.Mesh(new T.RingGeometry(1.9,2.2,32),new T.MeshBasicMaterial({color:0x3a2a10})); rim.position.set(0,12.2,4.03); school.add(rim);
    const hand=(len,w)=>{ const h=new T.Mesh(new T.BoxGeometry(w,len,.1),new T.MeshBasicMaterial({color:0x3a2a10})); h.geometry.translate(0,len/2,0); h.position.set(0,12.2,4.08); school.add(h); return h; };
    school.userData.hm=hand(1.4,.16); school.userData.hh=hand(.95,.22); }
  box(4.2,5,.5,0x8b5a2b,0,2.5,4.6); box(.3,.3,.3,0xffd23f,1.4,2.5,4.95);
  box(7,.5,2,0xcfcfcf,0,.25,6); box(6,.5,1.4,0xdddddd,0,.75,5.5);   // steps
  const win=(x,y,z)=>{ box(2.2,2.6,.4,0x7fd6ff,x,y,z); box(.2,2.6,.45,0xffffff,x,y,z); box(2.2,.2,.45,0xffffff,x,y,z); };
  [-8,-4.6,4.6,8].forEach(x=>win(x,4.6,4.6)); [-18,-14,14,18].forEach(x=>win(x,3,4.6));
  // flag
  box(.18,9,.18,0x3a2a10,0,23,1);
  const flagGeo=new T.PlaneGeometry(5,3,16,1); flagGeo.translate(2.5,0,0);
  const flag=new T.Mesh(flagGeo,M(0x14a39a,{side:T.DoubleSide,flatShading:false})); flag.position.set(.1,25.5,1); school.add(flag);
  const fbase=flagGeo.attributes.position.array.slice();
  // grass patch + fence in front
  for(let i=-5;i<=5;i++){ if(Math.abs(i)<1) continue; box(.3,2,.3,0xffffff,i*3.6,1,12,school); }
  box(40,.3,.3,0xffffff,0,1.6,12); box(40,.3,.3,0xffffff,0,.8,12);

  /* ---------- trees ---------- */
  const trees=[];
  const makeTree=(s)=>{
    const g=new T.Group(); const trunk=new T.Mesh(new T.CylinderGeometry(.5,.7,3.2,6),M(0x8b5a2b)); trunk.position.y=1.6; g.add(trunk);
    const colr=[0x4fb35f,0x5cc46c,0x3fa352][Math.random()*3|0];
    if(Math.random()<.5){ [[3.2,4,3.4],[2.5,3.4,5.6],[1.7,2.8,7.5]].forEach(a=>{ const c=new T.Mesh(new T.ConeGeometry(a[0],a[1],7),M(colr)); c.position.y=a[2]; g.add(c); }); }
    else { const b=new T.Mesh(new T.IcosahedronGeometry(3.2,0),M(colr)); b.position.y=5.2; g.add(b); const b2=new T.Mesh(new T.IcosahedronGeometry(2.2,0),M(colr)); b2.position.set(1.8,4.2,.6); g.add(b2);
      if(Math.random()<.6) for(let i=0;i<4;i++){ const f=new T.Mesh(new T.SphereGeometry(.28,6,6),M(0xff5d5d)); f.position.set(rnd(-2.4,2.4),rnd(3.8,6.2),rnd(2.2,3)); g.add(f); } }
    g.scale.setScalar(s); return g;
  };
  let tries=0;
  while(trees.length<46&&tries++<800){
    const a=Math.random()*Math.PI*2, r=rnd(20,150), x=SX+Math.cos(a)*r*1.1, z=SZ+Math.sin(a)*r*.9+Math.random()*30;
    if(Math.hypot(x-SX,z-SZ)<24||nearPath(x,z,6)||z>85) continue;
    const t=makeTree(rnd(.8,1.7)); t.position.set(x,groundY(x,z),z); t.userData.ph=Math.random()*6; scene.add(t); trees.push(t);
  }
  // flowers
  {
    const n=260, im=new T.InstancedMesh(new T.IcosahedronGeometry(.32,0),new T.MeshStandardMaterial({flatShading:true}),n), d=new T.Object3D(), cols=[0xff8fa3,0xffffff,0xffd23f,0xb48cff].map(c=>new T.Color(c));
    for(let i=0,k=0;i<n&&k<2000;k++){
      const x=rnd(-90,90), z=rnd(-70,70); if(nearPath(x,z,4)||Math.hypot(x-SX,z-SZ)<14) continue;
      d.position.set(x,groundY(x,z)+.35,z); d.updateMatrix(); im.setMatrixAt(i,d.matrix); im.setColorAt(i,cols[i%4]); i++;
    }
    scene.add(im);
  }

  /* ---------- sun, clouds ---------- */
  const sunMesh=new T.Mesh(new T.SphereGeometry(9,24,16),new T.MeshBasicMaterial({color:0xffe45c,fog:false})); sunMesh.position.set(-90,78,-190); scene.add(sunMesh);
  {
    const c=document.createElement('canvas'); c.width=c.height=128; const g=c.getContext('2d'), gr=g.createRadialGradient(64,64,4,64,64,64);
    gr.addColorStop(0,'rgba(255,240,150,.95)'); gr.addColorStop(.4,'rgba(255,230,120,.35)'); gr.addColorStop(1,'rgba(255,230,120,0)'); g.fillStyle=gr; g.fillRect(0,0,128,128);
    const sp=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c),fog:false,depthWrite:false})); sp.scale.set(70,70,1); sp.position.copy(sunMesh.position); scene.add(sp);
  }
  const clouds=[];
  for(let i=0;i<12;i++){
    const g=new T.Group(), cm=new T.MeshStandardMaterial({color:0xffffff,flatShading:true,roughness:1,emissive:0x9fb8d0,emissiveIntensity:.25});
    const n=4+(Math.random()*3|0);
    for(let k=0;k<n;k++){ const s=new T.Mesh(new T.IcosahedronGeometry(rnd(3,6),1),cm); s.position.set((k-n/2)*4.2+rnd(-1,1),rnd(-1,1.5),rnd(-2,2)); s.scale.y=.75; g.add(s); }
    g.position.set(rnd(-170,170),rnd(34,62),rnd(-150,10)); g.userData.sp=rnd(1.2,3); scene.add(g); clouds.push(g);
  }

  /* ---------- floating school things ---------- */
  const face=(txt,bg)=>{ const c=document.createElement('canvas'); c.width=c.height=128; const g=c.getContext('2d'); g.fillStyle=bg; g.fillRect(0,0,128,128);
    g.strokeStyle='#fff'; g.lineWidth=8; g.strokeRect(6,6,116,116); g.fillStyle='#fff'; g.font='bold 78px Trebuchet MS,Arial'; g.textAlign='center'; g.textBaseline='middle'; g.fillText(txt,64,70);
    const t=new T.CanvasTexture(c); t.encoding=T.sRGBEncoding; return new T.MeshStandardMaterial({map:t,roughness:.7}); };
  const toys=[];
  const addToy=(obj,x,y,z,o)=>{ obj.position.set(x,y,z); Object.assign(obj.userData,{bx:x,by:y,bz:z,ph:Math.random()*6.28,amp:rnd(.8,2.2),rs:rnd(.3,.9)},o||{}); scene.add(obj); toys.push(obj); return obj; };
  const abcCube=(letters,cols)=>{ const g=new T.BoxGeometry(3.4,3.4,3.4); return new T.Mesh(g,letters.map((l,i)=>face(l,cols[i%cols.length]))); };
  const bookClosed=(c)=>{ const g=new T.Group(); const cover=new T.Mesh(new T.BoxGeometry(3,4,.9),M(c)); g.add(cover); const pages=new T.Mesh(new T.BoxGeometry(2.7,3.7,.7),M(0xfff6df)); pages.position.set(.15,0,0); g.add(pages); const lab=new T.Mesh(new T.BoxGeometry(1.4,1,.05),M(0xffe38a)); lab.position.set(0,.8,.48); g.add(lab); return g; };
  const bookOpen=()=>{ const g=new T.Group(); const mk=s=>{ const p=new T.Group(); const pg=new T.Mesh(new T.BoxGeometry(2.4,.18,3.2),M(0xfff6df)); pg.position.x=s*1.2; const cv=new T.Mesh(new T.BoxGeometry(2.5,.12,3.3),M(0x1d5fbf)); cv.position.set(s*1.2,-.14,0); p.add(pg,cv); g.add(p); return p; };
    g.userData.l=mk(1); g.userData.r=mk(-1); return g; };
  const pencil=()=>{ const g=new T.Group(); const b=new T.Mesh(new T.CylinderGeometry(.45,.45,5,6),M(0xffd23f)); g.add(b); const tip=new T.Mesh(new T.ConeGeometry(.45,1.1,6),M(0xf4c995)); tip.position.y=-3.05; tip.rotation.x=Math.PI; g.add(tip); const lead=new T.Mesh(new T.ConeGeometry(.16,.4,6),M(0x333333)); lead.position.y=-3.5; lead.rotation.x=Math.PI; g.add(lead); const er=new T.Mesh(new T.CylinderGeometry(.47,.47,.7,6),M(0xff8fa3)); er.position.y=2.85; g.add(er); return g; };
  const balloon=(c)=>{ const g=new T.Group(); const b=new T.Mesh(new T.SphereGeometry(1.7,12,10),M(c,{flatShading:false,roughness:.35})); b.scale.y=1.18; g.add(b); const k=new T.Mesh(new T.ConeGeometry(.35,.6,6),M(c)); k.position.y=-2.2; k.rotation.x=Math.PI; g.add(k);
    const s=new T.Mesh(new T.CylinderGeometry(.04,.04,4,4),M(0x555555)); s.position.y=-4.3; g.add(s); return g; };
  const plane=()=>{ const g=new T.Group(); g.scale.setScalar(.8); const sh=new T.Shape(); sh.moveTo(0,2.6); sh.lineTo(1.6,-1.6); sh.lineTo(0,-.7); sh.lineTo(-1.6,-1.6); sh.closePath();
    const m=new T.Mesh(new T.ExtrudeGeometry(sh,{depth:.12,bevelEnabled:false}),M(0xffffff,{side:T.DoubleSide})); m.rotation.x=-Math.PI/2; g.add(m); return g; };
  const star=()=>new T.Mesh(new T.OctahedronGeometry(1.5,0),M(0xffd23f,{emissive:0xffa800,emissiveIntensity:.35}));
  const bird=()=>{ const g=new T.Group(); const mk=s=>{ const p=new T.Group(); const w=new T.Mesh(new T.BoxGeometry(1.8,.08,.7),M(0x3a2a10)); w.position.x=s*.9; p.add(w); g.add(p); return p; };
    const body=new T.Mesh(new T.SphereGeometry(.4,6,6),M(0x3a2a10)); body.scale.z=1.6; g.add(body); g.userData.wl=mk(1); g.userData.wr=mk(-1); return g; };

  addToy(abcCube(['A','B','C','D','E','F'],['#e8564a','#1d9fe0','#f2a200','#3aa55d']),-26,16,30,{spin:1});
  addToy(abcCube(['1','2','3','4','5','6'],['#14a39a','#8e5bd6','#e8564a','#f2a200']),30,20,22,{spin:1});
  addToy(abcCube(['ক','খ','গ','ঘ','ঙ','চ'],['#e8564a','#1d9fe0','#3aa55d','#8e5bd6']),-44,24,0,{spin:1});
  addToy(abcCube(['أ','ب','ت','ث','ج','ح'],['#14a39a','#f2a200','#e8564a','#1d9fe0']),46,26,-4,{spin:1});
  addToy(bookClosed(0xe8564a),-18,12,18,{spin:1}); addToy(bookClosed(0x1d9fe0),22,10,12,{spin:1}); addToy(bookClosed(0x3aa55d),-36,18,-18,{spin:1}); addToy(bookClosed(0x8e5bd6),38,16,-20,{spin:1});
  [[-10,18,34],[14,22,26],[-52,20,-8],[54,22,8],[0,34,-8]].forEach(p=>{ const b=bookOpen(); b.scale.setScalar(1.5); addToy(b,p[0],p[1],p[2],{flap:1}); });
  [[-30,14,6],[28,12,-10],[-4,26,16],[50,14,30]].forEach(p=>{ const q=pencil(); q.scale.setScalar(1.3); addToy(q,p[0],p[1],p[2],{tilt:1}); });
  [[-22,2,40,0xff6b81],[20,0,34,0x4aa8ff],[-40,0,20,0xffd23f],[44,0,14,0x6bd34a],[8,0,46,0xb48cff],[-8,0,-40,0xff9f43]].forEach(p=>addToy(balloon(p[3]),p[0],p[1],p[2],{rise:1,ry:p[1]}));
  [[0,52,40],[-12,46,20]].forEach((p,i)=>addToy(plane(),p[0],p[1],p[2],{fly:1,r:115+i*25,h:p[1],sp:.25+i*.08,off:i*3}));
  [[18,9,40],[-24,8,38],[34,22,-30],[-30,28,-40],[0,40,-60]].forEach(p=>addToy(star(),p[0],p[1],p[2],{twirl:1}));
  for(let i=0;i<6;i++) addToy(bird(),0,rnd(26,44),0,{birdly:1,r:rnd(45,90),sp:rnd(.12,.22),off:rnd(0,6),h:rnd(26,44),wing:rnd(7,11)});

  /* ---------- loop ---------- */
  let W=0,H=0;
  function resize(){ W=innerWidth; H=innerHeight; renderer.setSize(W,H,false); camera.aspect=W/H; camera.updateProjectionMatrix(); }
  addEventListener('resize',resize); resize();
  let mx=0,my=0; addEventListener('pointermove',e=>{ mx=e.clientX/innerWidth-.5; my=e.clientY/innerHeight-.5; },{passive:true});
  let shot=0, shotCur=0, t=0, last=performance.now(), running=false, raf=0;
  const look=new T.Vector3(), up=new T.Vector3();
  function frame(now){
    raf=0; if(!running) return;
    const dt=Math.min(.05,(now-last)/1000); last=now;
    if(!body.classList.contains('paused')) t+=dt;
    shotCur+=(shot-shotCur)*Math.min(1,dt*1.2);
    // camera: slow cinematic fly-around, different angle for each milestone
    const ang=Math.sin(t*.07)*.55+shotCur*.42, rad=62+Math.sin(t*.09)*9+Math.sin(shotCur*.7)*6, hgt=17+Math.sin(t*.12)*4+Math.cos(shotCur*.5)*3;
    camera.position.set(SX+Math.sin(ang)*rad+mx*5,hgt-my*3,SZ+Math.cos(ang)*rad);
    look.set(SX+Math.sin(ang*.5)*-6,10+Math.sin(t*.1)*1.5,SZ+8); camera.lookAt(look);
    camera.rotation.z=Math.sin(t*.15)*.015;
    // school
    const d=new Date(); school.userData.hm.rotation.z=-d.getMinutes()/60*6.2832; school.userData.hh.rotation.z=-((d.getHours()%12)+d.getMinutes()/60)/12*6.2832;
    const fp=flagGeo.attributes.position; for(let i=0;i<fp.count;i++){ const x=fbase[i*3]; fp.setZ(i,Math.sin(x*1.4-t*5)*.45*(x/5)); fp.setY(i,fbase[i*3+1]+Math.sin(x*1.1-t*4)*.12*(x/5)); } fp.needsUpdate=true;
    trees.forEach(tr=>{ tr.rotation.z=Math.sin(t*1.1+tr.userData.ph)*.025; tr.rotation.x=Math.cos(t*.9+tr.userData.ph)*.02; });
    clouds.forEach(c=>{ c.position.x+=c.userData.sp*dt*3; if(c.position.x>200) c.position.x=-200; });
    toys.forEach(o=>{ const u=o.userData;
      if(u.fly){ const a=t*u.sp+u.off; o.position.set(Math.cos(a)*u.r,u.h+Math.sin(a*2)*3,SZ+Math.sin(a)*u.r*.7); o.rotation.set(0,-a+Math.PI,Math.sin(a*3)*.3); }
      else if(u.birdly){ const a=t*u.sp+u.off; o.position.set(Math.cos(a)*u.r,u.h+Math.sin(a*3)*1.5,SZ+Math.sin(a)*u.r*.6); o.rotation.y=-a-Math.PI/2; const w=Math.sin(t*u.wing)*.7; u.wl.rotation.z=w; u.wr.rotation.z=-w; }
      else if(u.rise){ const a=(t*.045+u.ph)%1; o.position.set(u.bx+Math.sin(t*.6+u.ph)*3,groundY(u.bx,u.bz)+a*62,u.bz); o.rotation.z=Math.sin(t+u.ph)*.12; }
      else { o.position.set(u.bx+Math.sin(t*.4+u.ph)*u.amp,u.by+Math.sin(t*.9+u.ph)*u.amp,u.bz+Math.cos(t*.35+u.ph)*u.amp);
        if(u.spin){ o.rotation.y+=dt*u.rs; o.rotation.x=Math.sin(t*.5+u.ph)*.4; }
        if(u.twirl){ o.rotation.y+=dt*1.6; o.rotation.z=Math.sin(t+u.ph)*.3; }
        if(u.tilt){ o.rotation.z=.9+Math.sin(t*.7+u.ph)*.25; o.rotation.y+=dt*.5; }
        if(u.flap){ const a=.2+.75*(.5+.5*Math.sin(t*2.4+u.ph)); u.l.rotation.z=a; u.r.rotation.z=-a; o.rotation.y+=dt*.35; o.rotation.x=.35; } }
    });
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
  // draw one frame at once so the canvas is never empty
  running=true; frame(performance.now()); running=false; sync();
  window.GL3D={ shot:i=>{ shot=i||0; } };
})();
