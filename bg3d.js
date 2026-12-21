/* STORYLAND: a real-time 3D dreamy night-sky journey (Three.js).
   The camera flies forward from chapter to chapter (one per milestone); every chapter is a new little world
   with its own animations. Drawn behind the milestone map and the photo slideshow.
   No WebGL = nothing happens and the flat CSS background stays. */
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

  const NZ=(window.MILESTONES&&MILESTONES.length)||18, SP=46, FOV=50, CAMZ=30;
  const scene=new T.Scene();
  (function(){
    const c=document.createElement('canvas'); c.width=4; c.height=256; const g=c.getContext('2d'), gr=g.createLinearGradient(0,0,0,256);
    gr.addColorStop(0,'#08204f'); gr.addColorStop(.4,'#0c4a78'); gr.addColorStop(.72,'#15808f'); gr.addColorStop(1,'#0e4f7c');
    g.fillStyle=gr; g.fillRect(0,0,4,256); const tex=new T.CanvasTexture(c); tex.encoding=T.sRGBEncoding; scene.background=tex;
  })();
  scene.fog=new T.Fog(0x0c4a78,110,380);
  const camera=new T.PerspectiveCamera(FOV,1,.5,1200);
  const hemi=new T.HemisphereLight(0xbfe6ff,0x2a5a8a,.85); scene.add(hemi);
  const key=new T.DirectionalLight(0xfff0dd,.55); scene.add(key);
  const warm1=new T.PointLight(0xffc766,1.4,60,2), warm2=new T.PointLight(0xffc766,1.2,60,2); scene.add(warm1,warm2);

  const M=(c,o)=>new T.MeshStandardMaterial(Object.assign({color:c,roughness:.7,metalness:0},o||{}));
  const MB=c=>new T.MeshBasicMaterial({color:c});
  const rnd=(a,b)=>a+Math.random()*(b-a), pick=a=>a[Math.random()*a.length|0];
  const gold=M(0xe8b94a,{metalness:.65,roughness:.35,emissive:0x3a2200,emissiveIntensity:.4});
  const mkTex=(w,h,fn)=>{ const c=document.createElement('canvas'); c.width=w; c.height=h; fn(c.getContext('2d'),w,h); const t=new T.CanvasTexture(c); t.encoding=T.sRGBEncoding; return t; };
  const glowTex=mkTex(128,128,(g)=>{ const gr=g.createRadialGradient(64,64,2,64,64,64); gr.addColorStop(0,'rgba(255,236,170,1)'); gr.addColorStop(.35,'rgba(255,205,110,.45)'); gr.addColorStop(1,'rgba(255,190,90,0)'); g.fillStyle=gr; g.fillRect(0,0,128,128); });
  const softTex=mkTex(128,128,(g)=>{ const gr=g.createRadialGradient(64,64,0,64,64,64); gr.addColorStop(0,'rgba(255,255,255,1)'); gr.addColorStop(1,'rgba(255,255,255,0)'); g.fillStyle=gr; g.fillRect(0,0,128,128); });
  const starTex=mkTex(64,64,(g)=>{ const gr=g.createRadialGradient(32,32,0,32,32,32); gr.addColorStop(0,'rgba(255,255,255,1)'); gr.addColorStop(.25,'rgba(255,255,255,.8)'); gr.addColorStop(1,'rgba(255,255,255,0)'); g.fillStyle=gr; g.fillRect(0,0,64,64); });
  const glow=(size,op,col)=>{ const s=new T.Sprite(new T.SpriteMaterial({map:glowTex,transparent:true,opacity:op==null?1:op,depthWrite:false,blending:T.AdditiveBlending,fog:false,color:col==null?0xffffff:col})); s.scale.set(size,size,1); return s; };

  /* ---------- zones (one chapter per milestone), built lazily ---------- */
  const zones=[], anchored=[], anims=[]; let aspect=16/9, ZG=null, MIR=1, ZI=0;
  const halfW=z=>Math.tan(FOV*Math.PI/360)*(CAMZ-z)*aspect;
  const applyLayout=o=>{ o.position.x=o.userData.fx*halfW(o.position.z); const s=Math.min(1,.55+aspect*.25); o.scale.setScalar((o.userData.sc||1)*s); };
  const place=(obj,fx,y,z)=>{ obj.position.set(0,y,z); Object.assign(obj.userData,{fx:fx*MIR,baseY:y,zone:ZI}); ZG.add(obj); anchored.push(obj); applyLayout(obj); return obj; };
  const anim=fn=>anims.push({z:ZI,fn});
  const bob=(o,amp,sp)=>{ const ph=Math.random()*6; anim(t=>{ o.position.y=o.userData.baseY+Math.sin(t*sp+ph)*amp; }); };

  /* ---------- helpers: clouds ---------- */
  const cloudGeo=new T.IcosahedronGeometry(1,2);
  const cloudMats=[0xfff3f8,0xefe6ff,0xffffff,0xe3f1ff].map(c=>new T.MeshStandardMaterial({color:c,roughness:1,emissive:c,emissiveIntensity:.28}));
  const makeCloud=(w,tint)=>{
    const g=new T.Group(), m=cloudMats[tint==null?Math.random()*4|0:tint], n=Math.max(5,Math.round(w/2.6));
    for(let i=0;i<n;i++){ const r=rnd(.18,.34)*w*(1-Math.abs(i/(n-1)-.5)*.9), s=new T.Mesh(cloudGeo,m);
      s.scale.set(r,r*.8,r); s.position.set((i/(n-1)-.5)*w,rnd(-.04,.1)*w+r*.2,rnd(-.12,.12)*w); g.add(s); }
    return g;
  };
  const addCloud=(w,fx,y,z,tint)=>{ const c=makeCloud(w,tint); place(c,fx,y,z); bob(c,.9,.45); return c; };
  const banks=()=>{ [[22,-1.0,-31,-26],[30,-.3,-34,-32],[30,.4,-33,-32],[24,.98,-28,-24]].forEach(a=>addCloud(...a));
    [[14,-.95,20,-32],[12,.75,23,-38],[10,.05,8,-48]].forEach(a=>addCloud(...a)); };
  const onCloud=(obj,w,tint,dy)=>{ const g=new T.Group(); const c=makeCloud(w,tint); c.position.y=dy==null?-3:dy; g.add(c,obj); return g; };

  /* ---------- helpers: shapes ---------- */
  const starShape=(r)=>{ const sh=new T.Shape(); for(let i=0;i<10;i++){ const a=i/10*Math.PI*2+Math.PI/2, rr=i%2?r*.45:r; (i?sh.lineTo:sh.moveTo).call(sh,Math.cos(a)*rr,Math.sin(a)*rr); } sh.closePath(); return sh; };
  const makeStar=(r,col)=>{ const g=new T.ExtrudeGeometry(starShape(r),{depth:r*.35,bevelEnabled:true,bevelThickness:r*.12,bevelSize:r*.12,bevelSegments:2}); g.center();
    const grp=new T.Group(); grp.add(new T.Mesh(g,M(col||0xffd23f,{emissive:0xffa800,emissiveIntensity:.7,roughness:.35,metalness:.2}))); grp.add(glow(r*5,.8)); return grp; };
  const crescent=(R,thick)=>{ const sh=new T.Shape(), ang=.9; sh.absarc(0,0,R,ang,Math.PI*2-ang,false); sh.absarc(R*.42,0,R*.82,Math.PI*2-ang*1.05,ang*1.05,true);
    const g=new T.ExtrudeGeometry(sh,{depth:thick,bevelEnabled:true,bevelThickness:.25,bevelSize:.25,bevelSegments:2}); g.center();
    const grp=new T.Group(); grp.add(new T.Mesh(g,M(0xffe7a8,{emissive:0xffc766,emissiveIntensity:.8,roughness:.4}))); grp.add(glow(R*4,.6)); return grp; };
  const heartShape=(s)=>{ const sh=new T.Shape(); sh.moveTo(0,-s); sh.bezierCurveTo(-s*1.6,-s*.1,-s*.9,s*1.1,0,s*.45); sh.bezierCurveTo(s*.9,s*1.1,s*1.6,-s*.1,0,-s); return sh; };
  const spinStar=(r,fx,y,z,col)=>{ const s=makeStar(r,col); place(s,fx,y,z); const ph=Math.random()*6; anim(t=>{ s.position.y=s.userData.baseY+Math.sin(t*.9+ph)*1.1; s.rotation.y=t*.9+ph; s.children[1].material.opacity=.6+.3*Math.sin(t*2+ph); }); return s; };
  const faceMat=(txt,bg)=>new T.MeshStandardMaterial({roughness:.7,map:mkTex(128,128,(g)=>{ g.fillStyle=bg; g.fillRect(0,0,128,128); g.strokeStyle='#fff'; g.lineWidth=8; g.strokeRect(6,6,116,116); g.fillStyle='#fff'; g.font='bold 74px Trebuchet MS,Nirmala UI,Arial'; g.textAlign='center'; g.textBaseline='middle'; g.fillText(txt,64,70); })});
  const cube=(letters,cols)=>new T.Mesh(new T.BoxGeometry(3.4,3.4,3.4),letters.map((l,i)=>faceMat(l,cols[i%cols.length])));
  const floatSpin=(o,fx,y,z,amp,rs)=>{ place(o,fx,y,z); const ph=Math.random()*6; anim((t,dt)=>{ o.position.y=o.userData.baseY+Math.sin(t*.9+ph)*(amp||1.2); o.rotation.y+=dt*(rs||.6); o.rotation.x=Math.sin(t*.5+ph)*.35; }); return o; };

  /* ---------- helpers: scenery pieces ---------- */
  const lanternProfile=[[0,-2.4],[1.0,-2.2],[1.5,-1.4],[1.7,-.2],[1.5,1.2],[1.1,2],[.5,2.5],[0,2.6]].map(a=>new T.Vector2(a[0],a[1]));
  const makeLantern=(len)=>{
    const root=new T.Group(), pend=new T.Group(); root.add(pend);
    const str=new T.Mesh(new T.CylinderGeometry(.06,.06,len,4),M(0xd9b45a,{emissive:0x553300,emissiveIntensity:.4})); str.position.y=-len/2; pend.add(str);
    const lan=new T.Group(); pend.add(lan);
    const inner=new T.Mesh(new T.SphereGeometry(1.5,14,12),MB(0xffdf8a)); inner.scale.set(1,1.4,1); lan.add(inner);
    lan.add(new T.Mesh(new T.LatheGeometry(lanternProfile,8),M(0xe8b94a,{metalness:.5,roughness:.4,transparent:true,opacity:.55,emissive:0x6a4200,emissiveIntensity:.5,side:T.DoubleSide})));
    for(let i=0;i<4;i++){ const b=new T.Mesh(new T.CylinderGeometry(.09,.09,5,5),gold); const a=i/4*Math.PI*2; b.position.set(Math.cos(a)*1.55,0,Math.sin(a)*1.55); lan.add(b); }
    const cap=new T.Mesh(new T.ConeGeometry(1.5,1.4,8),gold); cap.position.y=3.2; lan.add(cap);
    const ring=new T.Mesh(new T.TorusGeometry(.4,.1,6,12),gold); ring.position.y=4.1; lan.add(ring);
    const base=new T.Mesh(new T.ConeGeometry(.9,1.2,8),gold); base.position.y=-3.1; base.rotation.x=Math.PI; lan.add(base);
    lan.add(glow(11,.95)); lan.position.y=-len-2.6;
    const ph=Math.random()*6; anim(t=>{ pend.rotation.z=Math.sin(t*.8+ph)*.06; pend.rotation.x=Math.cos(t*.6+ph)*.03; });
    return root;
  };
  const hangLantern=(fx,len,z,s)=>{ const l=makeLantern(len); l.userData.sc=s||1; place(l,fx,30,z); return l; };
  const makeTree=(canopy,fruit)=>{ const g=new T.Group(); const tr=new T.Mesh(new T.CylinderGeometry(.6,.9,5,7),M(0x8a5a2b)); tr.position.y=2.5; g.add(tr);
    [[0,7,3.4],[-2,5.8,2.4],[2,5.8,2.4],[0,9.4,2.2]].forEach(a=>{ const s=new T.Mesh(new T.IcosahedronGeometry(a[2],1),M(canopy,{flatShading:true})); s.position.set(a[0],a[1],0); g.add(s); });
    for(let i=0;i<9;i++){ const f=new T.Mesh(new T.SphereGeometry(.4,8,6),M(fruit,{emissive:fruit,emissiveIntensity:.15})); f.position.set(rnd(-3.4,3.4),rnd(5,10),rnd(1.5,3)); g.add(f); } return g; };
  const hotBalloon=(cols)=>{ const g=new T.Group();
    const tex=mkTex(256,64,(c)=>{ cols.forEach((col,i)=>{ c.fillStyle=col; c.fillRect(i*256/cols.length,0,256/cols.length+1,64); }); });
    const b=new T.Mesh(new T.SphereGeometry(4,20,16),new T.MeshStandardMaterial({map:tex,roughness:.6})); b.scale.y=1.2; g.add(b);
    const basket=new T.Mesh(new T.BoxGeometry(1.8,1.3,1.8),M(0x9a6a3a)); basket.position.y=-6.6; g.add(basket);
    [[-.8,-.8],[.8,-.8],[-.8,.8],[.8,.8]].forEach(a=>{ const r=new T.Mesh(new T.CylinderGeometry(.04,.04,2.4,4),M(0x555555)); r.position.set(a[0]*1.6,-4.9,a[1]*1.6); g.add(r); });
    const fl=glow(4,.8,0xffaa44); fl.position.y=-4.2; g.add(fl); return g; };
  const airplane=()=>{ const g=new T.Group();
    const f=new T.Mesh(new T.CylinderGeometry(.8,.8,7,12),M(0xffffff)); f.rotation.z=Math.PI/2; g.add(f);
    const nose=new T.Mesh(new T.SphereGeometry(.8,12,8),M(0xe8564a)); nose.position.x=3.5; g.add(nose);
    const w=new T.Mesh(new T.BoxGeometry(1.8,.15,9),M(0xe8564a)); w.position.x=.3; g.add(w);
    const tail=new T.Mesh(new T.BoxGeometry(1.2,1.8,.15),M(0xe8564a)); tail.position.set(-3.2,1,0); g.add(tail);
    const tw=new T.Mesh(new T.BoxGeometry(1,.12,3.2),M(0xe8564a)); tw.position.set(-3.2,.2,0); g.add(tw);
    const prop=new T.Mesh(new T.BoxGeometry(.1,3.4,.3),M(0x333333)); prop.position.x=4.3; g.add(prop); g.userData.prop=prop; return g; };
  const rainbow=(R)=>{ const g=new T.Group(); ['#ff5d5d','#ff9f43','#ffd23f','#6bd34a','#4aa8ff','#8e5bd6'].forEach((c,i)=>{ g.add(new T.Mesh(new T.TorusGeometry(R-i*1.1,.55,8,40,Math.PI),new T.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:.35,roughness:.6,transparent:true,opacity:.9}))); }); return g; };
  const heart=(s,col)=>{ const g=new T.ExtrudeGeometry(heartShape(s),{depth:s*.5,bevelEnabled:true,bevelThickness:s*.2,bevelSize:s*.2,bevelSegments:3}); g.center(); const m=new T.Mesh(g,M(col||0xff4d6d,{emissive:col||0xff4d6d,emissiveIntensity:.35,roughness:.4})); const grp=new T.Group(); grp.add(m,glow(s*5,.5,0xff6a88)); return grp; };
  const cross=(s,col)=>{ const g=new T.Group(); const m=M(col||0xffffff,{emissive:col||0xffffff,emissiveIntensity:.3}); g.add(new T.Mesh(new T.BoxGeometry(s,s*.34,s*.34),m),new T.Mesh(new T.BoxGeometry(s*.34,s,s*.34),m)); return g; };
  const globe=(r)=>{ const g=new T.Group(); const s=new T.Mesh(new T.SphereGeometry(r,24,18),M(0x3a8ee0,{roughness:.5})); g.add(s);
    for(let i=0;i<9;i++){ const p=new T.Mesh(new T.SphereGeometry(r*rnd(.18,.3),8,6),M(0x4cc06a)); const a=rnd(0,6.28), b=rnd(-1.2,1.2); p.position.set(Math.cos(a)*Math.cos(b),Math.sin(b),Math.sin(a)*Math.cos(b)).multiplyScalar(r*.95); p.lookAt(0,0,0); p.scale.set(1,1,.35); s.add(p); }
    const ring=new T.Mesh(new T.TorusGeometry(r*1.5,.12,6,40),gold); ring.rotation.x=1.2; g.add(ring); g.userData.spin=s; return g; };
  const bulb=()=>{ const g=new T.Group(); const b=new T.Mesh(new T.SphereGeometry(2.2,16,12),new T.MeshStandardMaterial({color:0xfff3a0,emissive:0xffe066,emissiveIntensity:1,transparent:true,opacity:.9})); b.position.y=2; g.add(b);
    const base=new T.Mesh(new T.CylinderGeometry(1,1.1,1.6,10),M(0x9aa3ad,{metalness:.5})); base.position.y=-.4; g.add(base); const gl=glow(16,.7); gl.position.y=2; g.add(gl); return g; };
  const trophy=()=>{ const g=new T.Group(); const prof=[[0,0],[2,0],[2,.6],[.8,1.2],[.6,3],[1.2,3.6],[3,6],[3.4,8.5],[0,8.5]].map(a=>new T.Vector2(a[0],a[1]));
    g.add(new T.Mesh(new T.LatheGeometry(prof,20),gold));
    [-1,1].forEach(s=>{ const h=new T.Mesh(new T.TorusGeometry(1.5,.28,8,16,Math.PI),gold); h.position.set(s*3.2,6.4,0); h.rotation.z=s>0?-Math.PI/2:Math.PI/2; g.add(h); });
    const base=new T.Mesh(new T.BoxGeometry(5,1.2,3.4),M(0x6c4320)); base.position.y=-.6; g.add(base);
    const st=makeStar(1.3); st.position.set(0,5,3.4); g.add(st); g.add(glow(18,.35)); return g; };
  const blackboard=()=>{ const g=new T.Group(); g.add(new T.Mesh(new T.BoxGeometry(11,7,.6),M(0x8a5a2b)));
    const tex=mkTex(512,320,(c,w,h)=>{ c.fillStyle='#1f4d3d'; c.fillRect(0,0,w,h); c.fillStyle='#f4f1e2'; c.font='bold 90px Trebuchet MS,Arial'; c.textAlign='center'; c.fillText('A B C',w/2,110); c.font='bold 84px Nirmala UI,Arial'; c.fillText('ক খ গ',w/2,210); c.font='bold 70px Arial'; c.fillText('1 2 3',w/2,290); });
    const bd=new T.Mesh(new T.PlaneGeometry(10,6),new T.MeshStandardMaterial({map:tex,roughness:.9})); bd.position.z=.32; g.add(bd); return g; };
  const butterfly=(c1,c2)=>{ const g=new T.Group(); const mk=s=>{ const p=new T.Group(); const w=new T.Mesh(new T.CircleGeometry(1.5,10),new T.MeshStandardMaterial({color:c1,emissive:c1,emissiveIntensity:.3,side:T.DoubleSide})); w.position.x=s*1.4; w.scale.set(1,1.2,1); const w2=new T.Mesh(new T.CircleGeometry(.9,8),new T.MeshStandardMaterial({color:c2,side:T.DoubleSide})); w2.position.set(s*1.1,-1,.02); p.add(w,w2); g.add(p); return p; };
    g.userData.l=mk(1); g.userData.r=mk(-1); g.add(new T.Mesh(new T.CylinderGeometry(.12,.12,1.8,6),M(0x333333))); return g; };
  const bookOpenFlip=()=>{ const g=new T.Group(); const mk=s=>{ const p=new T.Group(); const pg=new T.Mesh(new T.BoxGeometry(3.4,.22,4.4),M(0xfff6df)); pg.position.x=s*1.7; const cv=new T.Mesh(new T.BoxGeometry(3.5,.14,4.5),M(0x1d5fbf)); cv.position.set(s*1.7,-.18,0); p.add(pg,cv); g.add(p); return p; };
    g.userData.l=mk(1); g.userData.r=mk(-1); const flip=new T.Mesh(new T.BoxGeometry(3.3,.08,4.3),M(0xfffaf0)); flip.geometry.translate(1.65,0,0); g.add(flip); g.userData.flip=flip; return g; };
  const balloon=(c)=>{ const g=new T.Group(); const b=new T.Mesh(new T.SphereGeometry(1.7,12,10),M(c,{roughness:.35})); b.scale.y=1.18; g.add(b); const k=new T.Mesh(new T.ConeGeometry(.35,.6,6),M(c)); k.position.y=-2.2; k.rotation.x=Math.PI; g.add(k);
    const s=new T.Mesh(new T.CylinderGeometry(.04,.04,4,4),M(0x888888)); s.position.y=-4.3; g.add(s); return g; };
  const risingBalloon=(c,fx,z,sp)=>{ const b=balloon(c); place(b,fx,-12,z); const ph=Math.random(); anim(t=>{ const a=((t*sp+ph)%1); b.position.y=-18+a*52; b.position.x=b.userData.fx*halfW(z)+Math.sin(t*.7+ph*6)*2.5; b.rotation.z=Math.sin(t+ph*6)*.12; }); return b; };
  const fruit=(type)=>{ const g=new T.Group();
    if(type==='apple'){ const a=new T.Mesh(new T.SphereGeometry(1.5,14,12),M(0xff4d4d,{roughness:.35})); a.scale.y=.92; g.add(a); const st=new T.Mesh(new T.CylinderGeometry(.08,.08,.8,5),M(0x6b4a2b)); st.position.y=1.5; g.add(st); const lf=new T.Mesh(new T.SphereGeometry(.5,8,6),M(0x6bd34a)); lf.scale.set(1.4,.3,.8); lf.position.set(.5,1.6,0); g.add(lf); }
    else if(type==='orange'){ g.add(new T.Mesh(new T.SphereGeometry(1.5,14,12),M(0xff9f1c,{roughness:.5}))); const lf=new T.Mesh(new T.SphereGeometry(.45,8,6),M(0x4cc06a)); lf.scale.set(1.4,.3,.8); lf.position.y=1.5; g.add(lf); }
    else if(type==='melon'){ const o=new T.Mesh(new T.SphereGeometry(2,16,10,0,Math.PI*2,0,Math.PI/2),M(0x2f9e4f)); o.rotation.x=Math.PI; g.add(o); const i=new T.Mesh(new T.CircleGeometry(2,20),M(0xff5d73,{side:T.DoubleSide})); i.rotation.x=-Math.PI/2; g.add(i);
      for(let k=0;k<7;k++){ const sd=new T.Mesh(new T.SphereGeometry(.12,5,4),M(0x222222)); const a=k/7*6.28; sd.position.set(Math.cos(a)*1.1,.04,Math.sin(a)*1.1); g.add(sd); } }
    else if(type==='banana'){ g.add(new T.Mesh(new T.TorusGeometry(1.7,.38,8,16,2.2),M(0xffd93d,{roughness:.5}))); }
    else if(type==='pine'){ const b=new T.Mesh(new T.SphereGeometry(1.3,12,10),M(0xf2b01e)); b.scale.y=1.4; g.add(b); for(let i=0;i<6;i++){ const c=new T.Mesh(new T.ConeGeometry(.25,1.6,5),M(0x3fa352)); const a=i/6*6.28; c.position.set(Math.cos(a)*.35,2.3,Math.sin(a)*.35); c.rotation.set(Math.sin(a)*.5,0,-Math.cos(a)*.5); g.add(c); } }
    else { for(let i=0;i<10;i++){ const s=new T.Mesh(new T.SphereGeometry(.55,8,6),M(0x8e5bd6)); s.position.set(rnd(-.9,.9),-i*.18+rnd(-.2,.2)+.8,rnd(-.7,.7)); g.add(s); } }
    return g; };
  const bunting=(z,y,w)=>{ const g=new T.Group(), cols=[0xff5d5d,0xffd23f,0x4cc06a,0x4aa8ff,0xb48cff,0xff9f43];
    const n=22; for(let i=0;i<n;i++){ const x=(i/(n-1)-.5)*w, yy=-Math.sin(i/(n-1)*Math.PI)*8; const f=new T.Mesh(new T.ConeGeometry(1.3,2.6,3),M(cols[i%6],{emissive:cols[i%6],emissiveIntensity:.25})); f.rotation.z=Math.PI; f.position.set(x,yy-1.2,0); g.add(f); }
    g.position.set(0,y,z); ZG.add(g);
    const ph=Math.random()*6; anim(t=>{ g.rotation.z=Math.sin(t*.6+ph)*.015; g.children.forEach((c,i)=>{ c.rotation.x=Math.sin(t*2+i)*.25; }); }); return g; };
  const fireworks=(fx,y,z)=>{ const N=70, geo=new T.BufferGeometry(); const pos=new Float32Array(N*3); geo.setAttribute('position',new T.BufferAttribute(pos,3));
    const mat=new T.PointsMaterial({map:starTex,size:3.2,color:0xffd23f,transparent:true,depthWrite:false,fog:false,blending:T.AdditiveBlending}); const pts=new T.Points(geo,mat); pts.frustumCulled=false;
    const root=new T.Group(); root.add(pts); place(root,fx,y,z); const vel=[]; let born=-99;
    const burst=(t)=>{ born=t; mat.color.setHex(pick([0xffd23f,0xff6b81,0x7fe0ff,0xb48cff,0x9dff9d])); for(let i=0;i<N;i++){ const a=Math.random()*6.28, b=Math.acos(rnd(-1,1)), s=rnd(5,13); vel[i]=[Math.sin(b)*Math.cos(a)*s,Math.sin(b)*Math.sin(a)*s,Math.cos(b)*s]; } };
    let next=rnd(0,2); anim(t=>{ if(t>next){ burst(t); next=t+rnd(2.4,3.8); } const age=t-born;
      if(age<1.8){ for(let i=0;i<N;i++){ pos[i*3]=vel[i][0]*age; pos[i*3+1]=vel[i][1]*age-age*age*2.2; pos[i*3+2]=vel[i][2]*age; } geo.attributes.position.needsUpdate=true; mat.opacity=1-age/1.8; pts.visible=true; } else pts.visible=false; }); return root; };
  const mosque=(sc)=>{ const g=new T.Group(); const cl=makeCloud(34,0); cl.position.y=-3.5; g.add(cl);
    const wall=M(0x9fe0d0,{emissive:0x2a6a6a,emissiveIntensity:.2}), teal=M(0x2bbfa6,{roughness:.35,metalness:.2,emissive:0x0b5a52,emissiveIntensity:.25});
    const b=new T.Mesh(new T.BoxGeometry(14,6,6),wall); b.position.y=3; g.add(b);
    const drum=new T.Mesh(new T.CylinderGeometry(3.4,3.6,2,20),wall); drum.position.y=7; g.add(drum);
    const dome=new T.Mesh(new T.SphereGeometry(4,24,14,0,Math.PI*2,0,Math.PI/2),teal); dome.position.y=8; g.add(dome);
    const fin=new T.Mesh(new T.CylinderGeometry(.1,.1,2.4,6),gold); fin.position.y=13; g.add(fin);
    const cr=crescent(.8,.2); cr.position.y=14.7; cr.children[1].visible=false; g.add(cr);
    [-5.5,5.5].forEach(x=>{ const d=new T.Mesh(new T.SphereGeometry(1.8,16,10,0,Math.PI*2,0,Math.PI/2),teal); d.position.set(x,6,0); g.add(d); });
    [-8.2,8.2].forEach(x=>{ const m=new T.Mesh(new T.CylinderGeometry(.7,.9,13,10),wall); m.position.set(x,6.5,0); g.add(m);
      const bal=new T.Mesh(new T.CylinderGeometry(1.1,1.1,.4,10),gold); bal.position.set(x,10.5,0); g.add(bal);
      const tip=new T.Mesh(new T.ConeGeometry(.95,3.4,10),teal); tip.position.set(x,14.2,0); g.add(tip);
      const f=new T.Mesh(new T.SphereGeometry(.25,6,6),gold); f.position.set(x,16.2,0); g.add(f); });
    const door=new T.Mesh(new T.BoxGeometry(2.6,3.6,.3),MB(0xffd98a)); door.position.set(0,1.9,3.1); g.add(door);
    const arch=new T.Mesh(new T.CylinderGeometry(1.3,1.3,.3,16,1,false,0,Math.PI),MB(0xffd98a)); arch.rotation.x=Math.PI/2; arch.position.set(0,3.7,3.1); g.add(arch);
    [-4.4,4.4].forEach(x=>{ const w=new T.Mesh(new T.BoxGeometry(1.2,2.2,.3),MB(0xffe3a0)); w.position.set(x,3.4,3.1); g.add(w); });
    const gl=glow(22,.35); gl.position.set(0,3,4); g.add(gl); g.userData.sc=sc||.95; return g; };
  const quran=()=>{ const g=new T.Group(); const cl=makeCloud(16,2); cl.position.y=-3.2; g.add(cl);
    const wood=M(0x8a5a2b,{roughness:.6}), wood2=M(0x6c4320);
    const leg=(rz)=>{ const b=new T.Mesh(new T.BoxGeometry(.7,7.5,.7),wood); b.rotation.z=rz; b.position.y=.8; return b; };
    const l1=leg(.5), l2=leg(-.5); l1.position.z=1; l2.position.z=-1; g.add(l1,l2);
    const tray=new T.Mesh(new T.BoxGeometry(9.6,.6,5.4),wood2); tray.position.y=3.6; tray.rotation.x=-.38; g.add(tray);
    const book=new T.Group(); book.position.set(0,4.15,.2); book.rotation.x=-.38; g.add(book);
    const mk=s=>{ const p=new T.Group(); const cv=new T.Mesh(new T.BoxGeometry(4.4,.3,5),M(0x2f7d5b)); cv.position.set(s*2.3,-.1,0); p.add(cv);
      const pg=new T.Mesh(new T.BoxGeometry(4.1,.4,4.7),M(0xfff3d2,{emissive:0xffe8b0,emissiveIntensity:.15})); pg.position.set(s*2.2,.15,0); p.add(pg);
      for(let i=0;i<7;i++){ const ln=new T.Mesh(new T.BoxGeometry(3.2,.04,.1),M(0x9a7a3a)); ln.position.set(s*2.2,.38,-1.7+i*.55); p.add(ln); }
      p.rotation.z=-s*.1; book.add(p); };
    mk(1); mk(-1); const st=makeStar(1.7); st.position.set(0,11,1); g.add(st); const gl=glow(18,.4); gl.position.set(0,5,1); g.add(gl); return g; };
  const girl=()=>{ const g=new T.Group(); const cl=makeCloud(15,1); cl.position.y=-5.6; g.add(cl);
    const skin=M(0xf6cba0,{roughness:.6}), pink=M(0xf0709f,{roughness:.55}), teal=M(0x4ac1b5,{roughness:.6}), dark=M(0x2a1a10);
    const bodyM=new T.Mesh(new T.CylinderGeometry(1.5,2.6,4.2,14),teal); bodyM.position.y=1.2; g.add(bodyM);
    const pants=new T.Mesh(new T.CylinderGeometry(1.2,1.2,2,10),M(0xe0608a)); pants.position.y=-1.6; g.add(pants);
    const head=new T.Group(); head.position.y=4.8; g.add(head);
    const hij=new T.Mesh(new T.SphereGeometry(2.45,20,16),pink); hij.scale.set(1,1.08,.98); head.add(hij);
    const scarf=new T.Mesh(new T.CylinderGeometry(2.3,2.9,2,16),pink); scarf.position.y=-2; head.add(scarf);
    const face=new T.Mesh(new T.SphereGeometry(1.75,20,16),skin); face.position.set(0,-.05,.95); face.scale.set(1,1.05,.8); head.add(face);
    const inner=new T.Mesh(new T.TorusGeometry(1.75,.22,8,24),M(0xfff4f4)); inner.position.set(0,-.05,1.12); inner.scale.set(1,1.05,.8); head.add(inner);
    [-.62,.62].forEach(x=>{ const e=new T.Mesh(new T.SphereGeometry(.26,10,8),dark); e.position.set(x,.15,2.0); e.scale.set(.85,1.2,.6); head.add(e);
      const sp=new T.Mesh(new T.SphereGeometry(.08,6,6),MB(0xffffff)); sp.position.set(x+.08,.28,2.15); head.add(sp);
      const ch=new T.Mesh(new T.SphereGeometry(.3,8,6),M(0xff9db0)); ch.position.set(x*1.55,-.55,1.85); ch.scale.set(1,.6,.4); head.add(ch); });
    const sm=new T.Mesh(new T.TorusGeometry(.4,.07,6,12,Math.PI),M(0xb04a4a)); sm.position.set(0,-.75,2.05); sm.rotation.z=Math.PI; head.add(sm);
    const armR=new T.Group(); armR.position.set(2,3,0); g.add(armR);
    const ua=new T.Mesh(new T.CylinderGeometry(.5,.45,2.8,8),teal); ua.position.y=1.3; armR.add(ua); const hand=new T.Mesh(new T.SphereGeometry(.6,10,8),skin); hand.position.y=2.9; armR.add(hand);
    const armL=new T.Mesh(new T.CylinderGeometry(.5,.45,3,8),teal); armL.position.set(-2.1,2,.3); armL.rotation.z=.5; g.add(armL);
    const hl=new T.Mesh(new T.SphereGeometry(.6,10,8),skin); hl.position.set(-3.1,.6,.3); g.add(hl);
    g.userData.sc=1.1; anim(t=>{ armR.rotation.z=-2.3+Math.sin(t*4)*.35; head.rotation.z=Math.sin(t*1.2)*.06; }); return g; };

  /* ---------- the nine chapters (repeat, mirrored, for 18 milestones) ---------- */
  const NEB=[0x2fd4c4,0x5aa8ff,0xffa94d,0xff7aa8,0x7fe0ff,0xb48cff,0xffcf5a,0x4fe0ff,0x6fe08c];
  const CH=[
    function(){ // Home: lanterns, moons, Quran, mosque, girl
      [[-.8,12,-22,1],[.16,8,-30,.85],[.93,14,-26,.95]].forEach(a=>hangLantern(a[0],a[1],a[2],a[3]));
      [[-.56,-17,-36,4.2]].forEach(a=>{ const m=crescent(a[3],.9); place(m,a[0],a[1],a[2]); const ph=Math.random()*6; anim(t=>{ m.position.y=m.userData.baseY+Math.sin(t*.7+ph)*.8; m.rotation.z=Math.sin(t*.5+ph)*.1; }); });
      [[-.74,2,-26,2.4],[.5,10,-44,1.5],[.9,22,-34,1.6]].forEach(a=>spinStar(a[3],a[0],a[1],a[2]));
      const q=quran(); place(q,-.7,-7,-28); bob(q,.9,.45);
      const m=mosque(.95); place(m,.68,-13,-42); bob(m,.9,.4);
      const gl=girl(); place(gl,.84,7,-24); bob(gl,.9,.45); },
    function(){ // School life: flipping book, ABC cubes, blackboard, globe, pencils
      const b=bookOpenFlip(); b.scale.setScalar(1.7); const bc=onCloud(b,16,2,-4); place(bc,-.68,-6,-27); bob(bc,.9,.45);
      anim(t=>{ const a=.25+.7*(.5+.5*Math.sin(t*1.6)); b.userData.l.rotation.z=a*.35; b.userData.r.rotation.z=-a*.35; b.userData.flip.rotation.z=-Math.PI*(.5+.5*Math.sin(t*1.6)); });
      const bb=blackboard(); bb.position.y=2.5; const bbc=onCloud(bb,18,0,-5); place(bbc,.7,-4,-30); bob(bbc,.8,.4);
      floatSpin(cube(['A','B','C','D','E','F'],['#e8564a','#1d9fe0','#f2a200','#3aa55d']),-.9,14,-30,1.4,.7);
      floatSpin(cube(['১','২','৩','৪','৫','৬'],['#14a39a','#8e5bd6','#e8564a','#f2a200']),.9,16,-32,1.4,.6);
      
      const gb=globe(3.2); place(gb,.35,12,-40); anim((t,dt)=>{ gb.userData.spin.rotation.y+=dt*.5; gb.position.y=gb.userData.baseY+Math.sin(t*.8)*1; });
      [[.55,8,-46]].forEach(a=>{ const p=new T.Group(); const bd=new T.Mesh(new T.CylinderGeometry(.45,.45,5,6),M(0xffd23f)); const tip=new T.Mesh(new T.ConeGeometry(.45,1.1,6),M(0xf4c995)); tip.position.y=-3.05; tip.rotation.x=Math.PI; const er=new T.Mesh(new T.CylinderGeometry(.47,.47,.7,6),M(0xff8fa3)); er.position.y=2.85; p.add(bd,tip,er); p.rotation.z=.9; p.userData.sc=1.4; place(p,a[0],a[1],a[2]); bob(p,1.2,.8); });
      hangLantern(.92,16,-28,.9); },
    function(){ // Fruit festival: fruit trees, floating fruits, bunting
      const t1=onCloud(makeTree(0x3fa352,0xff5d5d),16,1,-3); place(t1,-.72,-8,-28); bob(t1,.8,.4);
      const t2=onCloud(makeTree(0x4fb35f,0xffa24c),16,2,-3); place(t2,.74,-8,-30); bob(t2,.8,.45);
      bunting(-30,26,150);
      ['apple','orange','melon','banana','grapes'].forEach((f,i)=>{ const o=fruit(f); o.userData.sc=1.2; floatSpin(o,[-.9,-.45,.1,.55,.9][i],[12,24,28,22,12][i],-26-i*3,1.6,.8); });
      
      hangLantern(.9,12,-26,.9); },
    function(){ // Health: big heart, red cross, floating hearts and crosses
      const h=heart(3.6); h.position.y=2; const hc=onCloud(h,16,0,-6); hc.userData.sc=1.1; place(hc,-.7,-6,-28); anim(t=>{ h.scale.setScalar(1+.2*Math.pow(Math.max(0,Math.sin(t*3.2)),2)); }); bob(hc,.7,.4);
      const cr=cross(7,0xe63946), crw=cross(8,0xffffff); crw.position.z=-.4; const cg=new T.Group(); cg.add(crw,cr); cg.position.y=2; const cc=onCloud(cg,16,2,-6); place(cc,.72,-4,-30); anim(t=>{ cg.rotation.y=Math.sin(t*.6)*.5; }); bob(cc,.8,.45);
      for(let i=0;i<3;i++){ const c=cross(rnd(1.6,2.6),pick([0xff6b81,0x7fe0ff,0xffffff,0x6bd34a])); floatSpin(c,rnd(-.9,.9),rnd(4,30),rnd(-26,-46),1.4,.9); }
      for(let i=0;i<2;i++){ const hh=heart(rnd(.9,1.4),pick([0xff6b81,0xff9db0,0xffd23f])); floatSpin(hh,rnd(-.85,.85),rnd(8,28),rnd(-28,-44),1.2,.7); }
      hangLantern(.92,14,-26,.9); },
    function(){ // Excursion: hot-air balloons, airplane, rainbow, tent + campfire, butterflies
      [[-.62,12,-30,['#ff5d5d','#ffd23f','#4aa8ff','#4cc06a']],[.62,18,-38,['#b48cff','#ff9f43','#ffffff','#14a39a']]].forEach((a,i)=>{ const b=hotBalloon(a[3]); place(b,a[0],a[1],a[2]); const ph=i*2; anim(t=>{ b.position.y=b.userData.baseY+Math.sin(t*.5+ph)*2.2; b.rotation.z=Math.sin(t*.4+ph)*.05; }); });
      const rb=rainbow(18); rb.userData.sc=1.3; place(rb,.2,-16,-60);
      const pl=airplane(); place(pl,0,22,-34); anim(t=>{ const a=(t*.08)%1; pl.position.x=(-1.4+a*2.8)*halfW(-34); pl.position.y=pl.userData.baseY+Math.sin(a*12)*2; pl.rotation.z=Math.cos(a*12)*.1; pl.userData.prop.rotation.x=t*30; });
      const tent=new T.Group(); const tp=new T.Mesh(new T.ConeGeometry(4.6,5.2,4),M(0xe8564a)); tp.rotation.y=Math.PI/4; tp.position.y=2.6; tent.add(tp); const dr=new T.Mesh(new T.PlaneGeometry(2,3),MB(0x4a2a12)); dr.position.set(0,1.2,3.3); tent.add(dr);
      const fire=new T.Mesh(new T.ConeGeometry(.9,2,6),MB(0xffaa33)); fire.position.set(6,1,1); tent.add(fire); const fg=glow(9,.8,0xff9944); fg.position.set(6,1.5,1); tent.add(fg);
      const tc=onCloud(tent,18,1,-1.5); place(tc,-.72,-9,-28); bob(tc,.7,.4); anim(t=>{ fire.scale.y=1+Math.sin(t*14)*.18; fg.material.opacity=.7+Math.sin(t*11)*.12; });
      for(let i=0;i<3;i++){ const b=butterfly(pick([0xffd23f,0xff7aa8,0x7fe0ff]),0xffffff); place(b,rnd(-.9,.9),rnd(2,26),rnd(-26,-44)); const ph=Math.random()*6; anim(t=>{ const w=Math.sin(t*9+ph)*.9; b.userData.l.rotation.y=w; b.userData.r.rotation.y=-w; b.position.y=b.userData.baseY+Math.sin(t*.8+ph)*2; b.position.x=b.userData.fx*halfW(b.position.z)+Math.sin(t*.5+ph)*5; }); }
      hangLantern(.93,11,-26,.85); },
    function(){ // Celebration: trophy, medals, fireworks, falling stars
      const tr=trophy(); const tc=onCloud(tr,20,0,-4); tc.userData.sc=1.05; place(tc,-.62,-9,-28); bob(tc,.7,.4); anim((t,dt)=>{ tr.rotation.y+=dt*.6; });
      [[.72,-4,-30],[.4,8,-38]].forEach((a,i)=>{ const md=new T.Group(); const disc=new T.Mesh(new T.CylinderGeometry(2.2,2.2,.5,24),gold); disc.rotation.x=Math.PI/2; md.add(disc); const rib=new T.Mesh(new T.BoxGeometry(1.5,3,.2),M(i?0xe8564a:0x1d9fe0)); rib.position.y=3.2; md.add(rib); const s=makeStar(1.2); s.position.z=.5; md.add(s); md.userData.sc=1.2; floatSpin(md,a[0],a[1],a[2],1.4,.7); });
      fireworks(-.3,22,-52); fireworks(.6,18,-52);
      for(let i=0;i<5;i++){ const st=makeStar(rnd(.5,.9),pick([0xffd23f,0xff7aa8,0x7fe0ff,0xb48cff])); place(st,rnd(-.95,.95),rnd(0,32),rnd(-24,-44)); const ph=Math.random()*6, sp=rnd(.1,.2); anim(t=>{ st.position.y=st.userData.baseY-((t*sp*40+ph*6)%60)+20; st.rotation.y=t*2+ph; st.rotation.z=t+ph; }); }
      hangLantern(.92,13,-26,.9); },
    function(){ // Hifz / Quran: glowing book with rays, mosque, lantern swarm, big crescent
      const m=mosque(1); place(m,.66,-13,-38); bob(m,.9,.4);
      const bk=bookOpenFlip(); bk.scale.setScalar(2); bk.userData.flip.visible=false; const rays=new T.Group(); for(let i=0;i<7;i++){ const r=new T.Mesh(new T.ConeGeometry(.9,12,8,1,true),new T.MeshBasicMaterial({color:0xffe08a,transparent:true,opacity:.18,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide})); r.position.y=6; r.rotation.z=(i-3)*.28; rays.add(r); }
      const bg=new T.Group(); bg.add(bk,rays); const bcl=onCloud(bg,16,2,-3); place(bcl,-.68,-8,-28); bob(bcl,.8,.45);
      anim(t=>{ const a=.3+.4*(.5+.5*Math.sin(t*1.2)); bk.userData.l.rotation.z=a*.3; bk.userData.r.rotation.z=-a*.3; rays.children.forEach((r,i)=>{ r.material.opacity=.12+.1*Math.sin(t*2+i); }); });
      for(let i=0;i<4;i++) hangLantern(-.9+i*.6,rnd(8,24),rnd(-24,-40),rnd(.7,.9));
      const cr=crescent(6,1); place(cr,-.15,12,-56); const ph=Math.random()*6; anim(t=>{ cr.rotation.z=Math.sin(t*.4+ph)*.12; });
      for(let i=0;i<2;i++) spinStar(rnd(.9,1.6),rnd(-.9,.9),rnd(0,30),rnd(-30,-48)); },
    function(){ // Knowledge: globe, big light-bulb, orbiting satellites, letter cubes
      const gb=globe(5); gb.position.y=2; const gc=onCloud(gb,16,1,-7); place(gc,-.68,-3,-30); anim((t,dt)=>{ gb.userData.spin.rotation.y+=dt*.4; }); bob(gc,.8,.4);
      const bl=bulb(); bl.scale.setScalar(1.7); const blc=onCloud(bl,14,2,-2); place(blc,.7,-7,-28); bob(blc,.7,.45); anim(t=>{ bl.children[0].material.emissiveIntensity=.8+.3*Math.sin(t*3); });
      for(let i=0;i<3;i++){ const sat=new T.Group(); sat.add(new T.Mesh(new T.BoxGeometry(1.2,1.2,1.2),M(0xdddddd,{metalness:.6})),new T.Mesh(new T.BoxGeometry(4,.1,1.4),M(0x2a5fb0))); place(sat,0,14,-34); const ph=i*1.26, R=rnd(.55,.9); anim(t=>{ const a=t*.35+ph; sat.position.x=Math.cos(a)*R*halfW(-34); sat.position.y=sat.userData.baseY+Math.sin(a)*10+i*2; sat.rotation.y=a; }); }
      floatSpin(cube(['ع','ل','م','٢','٣','٤'],['#14a39a','#e8564a','#1d9fe0','#f2a200']),-.9,22,-34,1.4,.7);
      floatSpin(cube(['E','=','m','c','²','+'],['#8e5bd6','#3aa55d','#e8564a','#1d9fe0']),.9,24,-36,1.4,.6);
      
      hangLantern(.92,12,-26,.9); },
    function(){ // Garden: rainbow, fruit trees, butterflies, flowers
      const rb=rainbow(22); rb.userData.sc=1.4; place(rb,-.1,-20,-62);
      [-.7,.72].forEach((fx,i)=>{ const tr=makeTree(i?0x4fb35f:0x3fa352,i?0xff7aa8:0xffd23f); const tc=onCloud(tr,16,i?2:1,-3); place(tc,fx,-8,-28-i*2); bob(tc,.8,.4+i*.05); });
      for(let i=0;i<4;i++){ const b=butterfly(pick([0xffd23f,0xff7aa8,0x7fe0ff,0xb48cff,0xff9f43]),0xffffff); place(b,rnd(-.9,.9),rnd(0,28),rnd(-26,-46)); const ph=Math.random()*6; anim(t=>{ const w=Math.sin(t*9+ph)*.9; b.userData.l.rotation.y=w; b.userData.r.rotation.y=-w; b.position.y=b.userData.baseY+Math.sin(t*.8+ph)*2.5; b.position.x=b.userData.fx*halfW(b.position.z)+Math.sin(t*.45+ph)*5; }); }
      for(let i=0;i<4;i++){ const fl=new T.Group(); const c=pick([0xff7aa8,0xffd23f,0xffffff,0xb48cff]); for(let k=0;k<6;k++){ const p=new T.Mesh(new T.SphereGeometry(.7,8,6),M(c)); const a=k/6*6.28; p.position.set(Math.cos(a)*1,Math.sin(a)*1,0); p.scale.z=.4; fl.add(p); } fl.add(new T.Mesh(new T.SphereGeometry(.55,8,6),M(0xffa500))); fl.userData.sc=1.3; floatSpin(fl,rnd(-.9,.9),rnd(2,30),rnd(-26,-48),1.5,.6); }
      risingBalloon(0xffd23f,-.3,-30,.035);
      hangLantern(.92,14,-26,.9); }
  ];
  const ZONES=CH.length;

  /* ---------- global night sky: follows the camera ---------- */
  const sky=new T.Group(); scene.add(sky);
  const twinkles=[];
  for(let L=0;L<3;L++){
    const n=200, pos=new Float32Array(n*3);
    for(let i=0;i<n;i++){ pos[i*3]=rnd(-260,260); pos[i*3+1]=rnd(-120,140); pos[i*3+2]=rnd(-190,-100); }
    const g=new T.BufferGeometry(); g.setAttribute('position',new T.BufferAttribute(pos,3));
    const p=new T.Points(g,new T.PointsMaterial({map:starTex,size:[2.2,3.2,4.5][L],color:[0xffffff,0xcfe8ff,0xfff0c0][L],transparent:true,depthWrite:false,fog:false})); p.userData.ph=L*2.1; p.frustumCulled=false; sky.add(p); twinkles.push(p);
  }
  [[[-70,34,-120],[-58,40,-120],[-50,30,-120],[-38,36,-120],[-30,24,-120]],[[24,-22,-120],[34,-14,-120],[46,-24,-120],[56,-12,-120],[48,-4,-120]],[[-8,38,-125],[2,30,-125],[12,36,-125],[6,22,-125]],[[72,30,-125],[82,38,-125],[92,28,-125]]].forEach(c=>{
    const lp=[]; for(let i=0;i<c.length-1;i++) lp.push(...c[i],...c[i+1]);
    const lg=new T.BufferGeometry(); lg.setAttribute('position',new T.Float32BufferAttribute(lp,3)); sky.add(new T.LineSegments(lg,new T.LineBasicMaterial({color:0xbfe2ff,transparent:true,opacity:.45,fog:false})));
    const pg=new T.BufferGeometry(); pg.setAttribute('position',new T.Float32BufferAttribute(c.flat(),3)); sky.add(new T.Points(pg,new T.PointsMaterial({map:starTex,size:5,color:0xffffff,transparent:true,depthWrite:false,fog:false})));
  });
  const nebs=[]; for(let i=0;i<3;i++){ const s=new T.Sprite(new T.SpriteMaterial({map:softTex,transparent:true,opacity:.22,depthWrite:false,blending:T.AdditiveBlending,fog:false,color:0x2fd4c4})); s.scale.set(190,120,1); s.position.set([-70,60,-10][i],[10,-8,30][i],-150); sky.add(s); nebs.push(s); }
  const motes=(()=>{ const n=50, pos=new Float32Array(n*3), seed=[]; for(let i=0;i<n;i++){ pos[i*3]=rnd(-50,50); pos[i*3+1]=rnd(-28,28); pos[i*3+2]=rnd(-70,10); seed.push(Math.random()*6); }
    const g=new T.BufferGeometry(); g.setAttribute('position',new T.BufferAttribute(pos,3)); const p=new T.Points(g,new T.PointsMaterial({map:starTex,size:1.6,color:0xffeeb0,transparent:true,opacity:.9,depthWrite:false,blending:T.AdditiveBlending,fog:false})); p.frustumCulled=false; scene.add(p); return {p,pos,seed,g}; })();
  const shoots=[]; for(let i=0;i<2;i++){ const m=new T.Mesh(new T.PlaneGeometry(16,.5),new T.MeshBasicMaterial({map:mkTex(128,8,(g,w,h)=>{ const gr=g.createLinearGradient(0,0,w,0); gr.addColorStop(0,'rgba(255,255,255,0)'); gr.addColorStop(1,'rgba(255,255,255,1)'); g.fillStyle=gr; g.fillRect(0,0,w,h); }),transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false})); m.visible=false; m.frustumCulled=false; scene.add(m); shoots.push({m,t0:-99,next:rnd(2,6),x:0,y:0}); }

  /* ---------- zone builder ---------- */
  function ensureZone(k){
    k=Math.max(0,Math.min(NZ-1,k)); if(zones[k]) return zones[k];
    const g=new T.Group(); g.position.z=-k*SP; scene.add(g); zones[k]=g; ZG=g; ZI=k; MIR=(Math.floor(k/ZONES)%2)?-1:1;
    const nb=new T.Sprite(new T.SpriteMaterial({map:softTex,transparent:true,opacity:.1,depthWrite:false,blending:T.AdditiveBlending,fog:false,color:NEB[k%ZONES]})); nb.scale.set(150,90,1); nb.position.set(0,2,-75); g.add(nb);
    banks(); CH[k%ZONES]();
    return g;
  }

  /* ---------- loop ---------- */
  let W=0,H=0;
  function resize(){ W=innerWidth; H=innerHeight; renderer.setSize(W,H,false); aspect=W/H; camera.aspect=aspect; camera.updateProjectionMatrix(); anchored.forEach(applyLayout); }
  addEventListener('resize',resize);
  ensureZone(0); ensureZone(1); resize();
  let mx=0,my=0; addEventListener('pointermove',e=>{ mx=e.clientX/innerWidth-.5; my=e.clientY/innerHeight-.5; },{passive:true});
  let target=0, camZ=CAMZ, vel=0, t=0, last=performance.now(), running=false, raf=0, camZone=0;
  const look=new T.Vector3(), tint=new T.Color(), tint2=new T.Color();
  function frame(now){
    raf=0; if(!running) return;
    const dt=Math.min(.05,(now-last)/1000); last=now;
    if(!body.classList.contains('paused')) t+=dt;
    const goal=CAMZ-target*SP, prev=camZ; camZ+=(goal-camZ)*(1-Math.exp(-dt*1.5)); vel+=((camZ-prev)/Math.max(dt,.001)-vel)*Math.min(1,dt*6);
    const speed=Math.min(1,Math.abs(vel)/70);
    camera.fov=FOV+speed*9; camera.updateProjectionMatrix();
    const cz=(CAMZ-camZ)/SP; camZone=cz;
    ensureZone(Math.round(cz)); ensureZone(Math.round(cz)+1); ensureZone(Math.round(cz)+2);
    camera.position.set(Math.sin(t*.13)*3.2+mx*3.5, Math.sin(t*.1)*1.4-my*2.2, camZ+Math.sin(t*.07)*2);
    look.set(Math.sin(t*.09)*2,-1+Math.sin(t*.11),camZ-60); camera.lookAt(look); camera.rotation.z=Math.sin(t*.12)*.012+speed*.01;
    sky.position.set(camera.position.x*.5,camera.position.y*.5,camZ*.9);
    twinkles.forEach(p=>{ p.material.opacity=.55+.45*Math.sin(t*(1.1+p.userData.ph*.35)+p.userData.ph); });
    const zi=Math.max(0,Math.min(NZ-1,cz)), a=Math.floor(zi), f=zi-a, c1=NEB[a%ZONES], c2=NEB[Math.min(NZ-1,a+1)%ZONES];
    tint.setHex(c1); tint2.setHex(c2); tint.lerp(tint2,f); nebs.forEach((n,i)=>{ n.material.color.copy(tint); n.material.opacity=.09+.04*Math.sin(t*.4+i*2); });
    warm1.position.set(-36,4,camZ-48); warm2.position.set(46,-14,camZ-54); key.position.set(-20,30,camZ+40);
    warm1.intensity=1.3+Math.sin(t*3)*.15; warm2.intensity=1.1+Math.sin(t*2.6+1)*.15;
    const mp=motes.pos; for(let i=0;i<mp.length/3;i++){ mp[i*3+1]+=Math.sin(t*.6+motes.seed[i])*.01+.004; mp[i*3]+=Math.cos(t*.4+motes.seed[i])*.01; if(mp[i*3+1]>30) mp[i*3+1]=-30; }
    motes.g.attributes.position.needsUpdate=true; motes.p.position.set(camera.position.x,camera.position.y,camZ-30);
    shoots.forEach(s=>{ if(t>s.next&&s.t0<0){ s.t0=t; s.x=camera.position.x+rnd(-55,10); s.y=camera.position.y+rnd(8,26); s.next=t+rnd(4,9); }
      if(s.t0>=0){ const age=t-s.t0; if(age>1.1){ s.t0=-99; s.m.visible=false; } else { s.m.visible=true; s.m.position.set(s.x+age*60,s.y-age*22,camZ-70); s.m.rotation.z=Math.atan2(-22,60); s.m.material.opacity=1-age/1.1; } } });
    zones.forEach((g,k)=>{ if(g) g.visible=Math.abs(k-cz)<1.7; });
    for(let i=0;i<anims.length;i++){ const A=anims[i]; if(Math.abs(A.z-cz)<2.2) A.fn(t,dt); }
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
  window.GL3D={ shot:i=>{ target=Math.max(0,Math.min(NZ-1,i||0)); }, _dbg:()=>({camZone,zones:zones.filter(Boolean).length,anims:anims.length}) };
})();
