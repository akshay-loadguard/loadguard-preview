/* LoadGuard - scroll-driven 3D journey (Three.js r128 + GLTFLoader).
   MAINTAIN: edit STAGES[] for the storyline; the const block (X0/X1/PORT1/PORT2/heights/camOff)
   for layout & camera; the load('assets/*.glb',...) calls for models; frame() for motion.
   REQUIRES serving over HTTP(S): GLTFLoader fetches .glb and file:// is blocked by CORS.
   GUARDS: no-op if THREE/WebGL missing; each model falls back if it fails to load; resize-safe;
   ?p=0..1 or ?stage=N renders a single point full-screen for previews. */
const STAGES=[
 {label:'Leaving the packing house',docs:['Device installed & linked to container|verify','Packing list','Phytosanitary certificate','Artificial-nose baseline scent']},
 {label:'On the road',docs:['Operation history & records verified|verify','Cargo-theft watch armed|theft','Chain-of-custody handoff','Transport documents']},
 {label:'Loading at the port',docs:['Export clearance','Customs filing','Container seal record']},
 {label:'At sea',docs:['Onboard voyage log','Carrier position & ETA','Route-deviation alerts|theft','Cargo-theft watch: no unauthorized access|theft']},
 {label:'Transshipment',docs:['Transshipment record','Re-seal integrity check']},
 {label:'Arriving — final port',docs:['Import customs clearance','Arrival & discharge record']},
 {label:'Distribution Centre',docs:['Arrived at distribution centre','Complete case file · claim-ready report','Device cycled back to us — prepaid return label|verify','Reconditioned &amp; reused next shipment']},
];
const NS=STAGES.length;
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}}),{threshold:.15});
document.querySelectorAll('.reveal').forEach(el=>io.observe(el));

/* Vectr-style scroll-scrubbed reveal: items inside any .seq group slide in ONE-BY-ONE, tied to
   scroll position, as the group travels from ~86% to ~36% of the viewport. Each item (and any .fic
   icon it holds) eases up independently and sequentially. Reduced-motion CSS (!important) overrides. */
(function(){
  const groups=[...document.querySelectorAll('.seq')];if(!groups.length)return;
  const cl=t=>t<0?0:t>1?1:t, ease=t=>1-Math.pow(1-t,3);
  function upd(){
    const vh=innerHeight;
    for(const g of groups){
      const top=g.getBoundingClientRect().top;
      const p=cl((vh*0.95-top)/(vh*0.7));              // reveal spread over ~0.7 viewport of scroll
      const items=g.children, n=items.length;
      const span=0.2;                                  // how long ONE item takes (short → it finishes fast)
      const step=Math.min(0.3,(1-span)/Math.max(1,n-1)); // gap between item starts > span ⇒ one truly finishes before the next begins
      for(let i=0;i<n;i++){
        const it=items[i];
        const e=ease(cl((p-i*step)/span));
        it.style.opacity=e.toFixed(3);
        it.style.transform='translateY('+((1-e)*50).toFixed(1)+'px)';
        const ic=it.querySelector('.fic');
        if(ic){const ie=ease(cl((p-i*step-0.03)/span));
          ic.style.opacity=ie.toFixed(3);
          ic.style.transform='translateY('+((1-ie)*16).toFixed(1)+'px) scale('+(0.86+0.14*ie).toFixed(3)+')';}
      }
    }
  }
  let tick=false;
  addEventListener('scroll',()=>{if(!tick){tick=true;requestAnimationFrame(()=>{tick=false;upd();});}},{passive:true});
  addEventListener('resize',upd); upd();
})();

/* Pinned crisp section: it stays fixed (sticky over a tall track) while you scroll, and the headline +
   each column reveal step-by-step with a reading HOLD between them — so every scroll earns one item and
   nothing is rushed (Vectr-style pinned process). Driven by scroll progress through .crisp-track. */
(function(){
  const track=document.querySelector('.crisp-track');if(!track)return;
  const h2=track.querySelector('h2'), cols=[...track.querySelectorAll('.pin4>*')];
  const cl=t=>t<0?0:t>1?1:t, ease=t=>1-Math.pow(1-t,3);
  function upd(){
    const total=Math.max(1,track.offsetHeight-innerHeight);
    const p=cl(-track.getBoundingClientRect().top/total,0,1);    // 0 = pin start, 1 = pin end
    if(h2){const e=ease(cl(p/0.06,0,1));h2.style.opacity=e.toFixed(3);h2.style.transform='translateY('+((1-e)*30).toFixed(1)+'px)';}
    const n=cols.length, start=0.1, end=0.97, slice=(end-start)/n, anim=0.34;  // each column: anim portion slides in, the rest is reading hold
    for(let i=0;i<n;i++){
      const e=ease(cl((p-(start+i*slice))/(slice*anim),0,1));
      const f=cols[i];
      f.style.opacity=e.toFixed(3);
      f.style.transform='translateY('+((1-e)*52).toFixed(1)+'px)';
      const ic=f.querySelector('.fic');
      if(ic){ic.style.opacity=e.toFixed(3);ic.style.transform='translateY('+((1-e)*16).toFixed(1)+'px) scale('+(0.86+0.14*e).toFixed(3)+')';}
    }
  }
  let t2=false;
  addEventListener('scroll',()=>{if(!t2){t2=true;requestAnimationFrame(()=>{t2=false;upd();});}},{passive:true});
  addEventListener('resize',upd); upd();
})();
const sprog=document.getElementById('sprog');const dots=STAGES.map(()=>{const i=document.createElement('i');sprog.appendChild(i);return i;});

(function(){
  const cv=document.getElementById('cv'),scrolly=document.getElementById('scrolly'),sticky=scrolly.firstElementChild;
  const steps=document.getElementById('steps');
  const heroover=document.getElementById('heroover');
  if(typeof THREE==='undefined'){scrolly.style.height='auto';sticky.style.position='static';return;}
  let W=sticky.clientWidth,H=sticky.clientHeight;
  const renderer=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(W,H,false);
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  renderer.outputEncoding=THREE.sRGBEncoding;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.04;
  const scene=new THREE.Scene();   // no fog — it misted out the ship at the far (zoomed-out) sea view
  const camera=new THREE.PerspectiveCamera(33,W/H,0.1,300);  // low FOV → near-isometric, less cartoon distortion
  scene.add(new THREE.HemisphereLight(0xffffff,0xccd7e1,.5));
  const dl=new THREE.DirectionalLight(0xffffff,1.55);dl.position.set(14,24,12);dl.castShadow=true;
  dl.shadow.mapSize.set(2048,2048);dl.shadow.camera.near=1;dl.shadow.camera.far=95;
  dl.shadow.camera.left=-30;dl.shadow.camera.right=30;dl.shadow.camera.top=24;dl.shadow.camera.bottom=-24;dl.shadow.bias=-0.0003;scene.add(dl);
  const mat=(c,r,m)=>new THREE.MeshStandardMaterial({color:c,roughness:r==null?.6:r,metalness:m||0});

  // ground + water — HUGE & blended so edges never show (airy, like the reference); no hard road slabs
  const land=new THREE.Mesh(new THREE.PlaneGeometry(800,500),mat(0xeef3f8,1));land.rotation.x=-Math.PI/2;land.receiveShadow=true;scene.add(land);
  const water=new THREE.Mesh(new THREE.PlaneGeometry(600,44),mat(0x6fa8d6,.5,.1));water.rotation.x=-Math.PI/2;water.position.set(0,0.02,-25);water.receiveShadow=true;scene.add(water);
  // dock quays at the two ports
  const quayMat=mat(0xdfe4ea,.95);
  [-18,18].forEach(px=>{const q=new THREE.Mesh(new THREE.BoxGeometry(9,0.3,8),quayMat);q.position.set(px,0.14,-4.5);q.receiveShadow=true;scene.add(q);});

  // ---------- real 3D models (.glb) via GLTFLoader, with graceful fallback ----------
  const loader=THREE.GLTFLoader?new THREE.GLTFLoader():null;
  // Normalize any model: scale so its largest dimension = `size`, recenter on x/z, sit on ground
  // (or centerY for the moving container). rotY makes a model face +x (the travel direction) —
  // tweak per asset if one points the wrong way.
  function norm(scn,size,opt){opt=opt||{};
    scn.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;
      if(opt.tint!=null)o.material=new THREE.MeshStandardMaterial({color:new THREE.Color(opt.tint),roughness:opt.rough==null?.72:opt.rough,metalness:opt.metal==null?.08:opt.metal});}});
    const box=new THREE.Box3().setFromObject(scn),s=new THREE.Vector3(),c=new THREE.Vector3();box.getSize(s);box.getCenter(c);
    const k=size/Math.max(s.x,s.y,s.z);scn.scale.setScalar(k);
    scn.position.x=-c.x*k;scn.position.z=-c.z*k;
    scn.position.y=opt.centerY?-c.y*k:(s.y/2-c.y)*k;
    if(opt.rotY)scn.rotation.y=opt.rotY;
    const w=new THREE.Group();w.add(scn);return w;}
  function load(url,size,opt){return new Promise(r=>{if(!loader){r(null);return;}loader.load(url,g=>r(norm(g.scene,size,opt||{})),undefined,()=>r(null));});}

  // Clean procedural truck (cab + flatbed trailer + wheels) — fully controlled so the container sits exactly on the bed.
  function buildTruck(){
    const g=new THREE.Group();
    const white=new THREE.MeshStandardMaterial({color:0xeef1f4,roughness:.4,metalness:.05});
    const chrome=new THREE.MeshStandardMaterial({color:0xc7d0d8,roughness:.25,metalness:.8});
    const dark=new THREE.MeshStandardMaterial({color:0x8a929b,roughness:.55});
    const glass=new THREE.MeshStandardMaterial({color:0xaebfcf,roughness:.15,metalness:.5});
    // low flatbed trailer (the 40ft container rides here) on SMALL wheels — real container-rig proportions
    const bed=new THREE.Mesh(new THREE.BoxGeometry(4.1,0.14,1.7),dark);bed.position.set(-0.1,0.46,0);g.add(bed);
    const chassis=new THREE.Mesh(new THREE.BoxGeometry(2.0,0.12,1.4),dark);chassis.position.set(2.5,0.4,0);g.add(chassis);
    const blue=new THREE.MeshStandardMaterial({color:0x2f6fb0,roughness:.45,metalness:.1});
    const cab=new THREE.Mesh(new THREE.BoxGeometry(1.15,1.15,1.55),blue);cab.position.set(2.55,1.0,0);g.add(cab);
    const win=new THREE.Mesh(new THREE.BoxGeometry(0.06,0.42,1.36),glass);win.position.set(3.2,1.12,0);g.add(win);     // just ahead of the cab face (no coplanar overlap)
    const hood=new THREE.Mesh(new THREE.BoxGeometry(0.7,0.6,1.5),white);hood.position.set(3.62,0.55,0);g.add(hood);    // lower nose, fully in FRONT of the blue cab
    const grille=new THREE.Mesh(new THREE.BoxGeometry(0.1,0.5,1.4),chrome);grille.position.set(4.0,0.52,0);g.add(grille);
    [0.62,-0.62].forEach(z=>{const st=new THREE.Mesh(new THREE.CylinderGeometry(0.05,0.05,1.0,10),chrome);st.position.set(2.0,1.35,z);g.add(st);});
    const wheel=(x,z)=>{const w=new THREE.Mesh(new THREE.CylinderGeometry(0.2,0.2,0.16,24),dark);w.rotation.x=Math.PI/2;w.position.set(x,0.2,z);g.add(w);
      const h=new THREE.Mesh(new THREE.CylinderGeometry(0.07,0.07,0.18,12),chrome);h.rotation.x=Math.PI/2;h.position.set(x,0.2,z);g.add(h);};
    wheel(3.35,0.78);wheel(3.35,-0.78);                      // steer
    [2.55,2.1].forEach(x=>{wheel(x,0.78);wheel(x,-0.78);});  // drive tandem
    [-1.7,-2.2].forEach(x=>{wheel(x,0.78);wheel(x,-0.78);}); // trailer tandem (rear)
    g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
    return g;
  }

  // Procedural gantry crane with a movable trolley + spreader + cables (rigged so it actually picks & places).
  function buildCrane(){
    const g=new THREE.Group();const beamH=13, legA=0.5, legB=-4, boomZ=-13.5, boomY=13.6;
    const steel=new THREE.MeshStandardMaterial({color:0xd9dee3,roughness:.55,metalness:.2});
    const dark=new THREE.MeshStandardMaterial({color:0x9aa3ac,roughness:.6});
    const red=new THREE.MeshStandardMaterial({color:0xcf4636,roughness:.5});
    const bm=(w,h,d,x,y,z,mat)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat||steel);m.position.set(x,y,z);g.add(m);};
    // 4 portal legs standing ON THE QUAY (on the ground, land side)
    [[-3.5,legA],[3.5,legA],[-3.5,legB],[3.5,legB]].forEach(p=>bm(0.45,beamH,0.45,p[0],beamH/2,p[1]));
    bm(0.45,0.45,legA-legB,-3.5,beamH,(legA+legB)/2); bm(0.45,0.45,legA-legB,3.5,beamH,(legA+legB)/2);
    bm(7.45,0.45,0.45,0,beamH,legA); bm(7.45,0.45,0.45,0,beamH,legB);
    // high boom/truss cantilevering OUT over the ship (two side rails + tip)
    bm(0.4,0.4,legA-boomZ,-3.5,boomY,(legA+boomZ)/2,red); bm(0.4,0.4,legA-boomZ,3.5,boomY,(legA+boomZ)/2,red);
    bm(7.45,0.35,0.35,0,boomY,boomZ,red);
    bm(0.4,3.0,0.4,0,beamH+1.6,legB,red);              // apex mast (top truss in the reference)
    bm(0.5,0.5,boomZ+1.5-legB,0,beamH+1.6,(boomZ+1.5+legB)/2,red);  // stay from mast out toward the boom tip
    const trolley=new THREE.Mesh(new THREE.BoxGeometry(1.1,0.5,1.7),dark);trolley.position.set(0,boomY-0.4,boomZ+3);g.add(trolley);
    const spreader=new THREE.Mesh(new THREE.BoxGeometry(3.2,0.22,1.9),dark);spreader.position.set(0,boomY-3,boomZ+3);g.add(spreader);
    const cables=[];for(let i=0;i<4;i++){const c=new THREE.Mesh(new THREE.CylinderGeometry(0.04,0.04,1,6),dark);g.add(c);cables.push(c);}
    g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
    g.userData={trolley,spreader,cables,boomY};
    return g;
  }
  function driveCrane(cr,portX){
    const u=cr.userData, reach=3.2, topY=u.boomY-0.4;
    const dx=container.position.x-portX;
    cr.visible=Math.abs(dx)<11; if(!cr.visible)return;             // crane only appears at its own dock (no mid-sea clipping)
    let lx,spY,cz;
    if(Math.abs(dx)>reach+1.5){ lx=0; spY=u.boomY-3; cz=-4.5; }    // idle: trolley parked over the quay
    else { lx=Math.max(-reach,Math.min(reach,dx)); spY=container.position.y+CONT_TOP+0.12; cz=container.position.z; } // carrying the box across
    u.trolley.position.set(lx,topY,cz);
    u.spreader.position.set(lx,spY,cz);
    const len=Math.max(0.05,topY-spY), midY=(topY+spY)/2;
    u.cables.forEach((c,i)=>{c.position.set(lx+((i%2?1:-1)*1.18),midY,cz+((i<2?1:-1)*0.78));c.scale.y=len;});
  }

  // moving objects — a placeholder container shows instantly; the model swaps in when loaded
  let container=(function(){const m=new THREE.Mesh(new THREE.BoxGeometry(3,1.4,1.4),mat(0x1f6fb2,.5,.15));const w=new THREE.Group();w.add(m);return w;})();
  scene.add(container);
  let truck=null, ship=null;

  // relative scale must read true: container (small) < truck < ship (clearly the largest).
  // Unified matte palette — only the hero CONTAINER keeps brand colour; everything else neutral steel/grey (serious, not cartoonish).
  load('assets/container.glb',3.0,{centerY:true,rotY:0,tint:0xcc3322,rough:.55,metal:.05}).then(m=>{if(m){scene.remove(container);container=m;scene.add(container);}});
  truck=buildTruck();truck.visible=false;scene.add(truck);   // procedural cab+flatbed (reliable container placement)
  load('assets/ship.glb',30,{rotY:Math.PI/2,tint:0x7d93ab}).then(m=>{ship=m;if(m){m.visible=false;scene.add(m);}});   // slate-blue hull
  load('assets/warehouse.glb',12,{rotY:0,tint:0xe4dccb}).then(m=>{if(m){m.position.set(-42,0,5);scene.add(m);const dc=m.clone();dc.position.set(42,0,5);dc.rotation.y=Math.PI;scene.add(dc);}});  // warm sandstone buildings
  load('assets/forklift.glb',2.6,{rotY:Math.PI/2,tint:0xf2c14e}).then(m=>{if(m){[-18,18].forEach(x=>{const c=m.clone();c.position.set(x,0,3.0);scene.add(c);});}});  // yellow port equipment
  // semi-urban skyline on the LAND at each end (packing house & distribution centre); the middle stays pure open sea
  (function(){const cols=[0x9fc1d4,0xe3c9a8,0xb9cdb5,0xd8b6a8,0xb8c4d6,0xccd8c2];const put=cx=>{for(let i=0;i<18;i++){const w=1.5+(i*0.7%3.2),d=1.5+(i*0.5%2.6),h=2.5+(i*1.7%9);const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial({color:cols[i%6],roughness:.9}));b.position.set(cx+((i*5.3)%30-15),h/2,5+((i*3.7)%19));b.castShadow=true;b.receiveShadow=true;scene.add(b);}};put(-38);put(38);})();
  const CRANES=[];[-18,18].forEach(px=>{const cr=buildCrane();cr.position.set(px,0,0);scene.add(cr);CRANES.push({cr,px});});

  const X0=-42,X1=42;                        // travel range — locations FAR apart (only one in view at a time)
  const PORT1=-18,PORT2=18;                  // the two ports; ship sails between them
  const TRUCK_Y=1.0, SHIP_Y=6.3, TRANSFER_Y=8.6, SHIP_SCALE=0.78;   // carrier heights, crane transfer height, on-ship size factor
  const SHIP_Z=-9, DECK_Z=-10.4, SHIP_DX=3.2;   // ship on water at SHIP_Z; box inboard at DECK_Z; SHIP_DX shifts the ship so the box lands in an empty deck slot
  const TRUCK_LEAD=0;
  const CONT_TOP=0.55;
  let contY=TRUCK_Y, contZ=0, contScale=1, contRot=0, lastStage=-1;
  const camOff=new THREE.Vector3(8,14,14);   // high bird's-eye isometric (vectr-style)
  const cl=(v,a,b)=>Math.max(a,Math.min(b,v));
  // glowing flow-line accent along the route (vectr-style) + a pulse that rides with the container
  // faint full route + a bright progress line that DRAWS/COMPLETES behind the container as it travels
  const pathLine=new THREE.Mesh(new THREE.BoxGeometry(X1-X0+8,0.04,0.18),new THREE.MeshStandardMaterial({color:0xbcd0e0,roughness:.6}));pathLine.position.set((X0+X1)/2,0.06,0);scene.add(pathLine);
  const progLine=new THREE.Mesh(new THREE.BoxGeometry(1,0.05,0.24),new THREE.MeshStandardMaterial({color:0x1f88d8,emissive:0x1f88d8,emissiveIntensity:.85,roughness:.4}));progLine.position.set(0,0.075,0);scene.add(progLine);

  let sfillEl=null;   // the active step's filling progress bar — updated every frame in frame()
  function renderDocs(stage){
    steps.innerHTML=STAGES.map((s,i)=>{
      const on=i===stage;
      const num='<span class="snum">'+('0'+(i+1)).slice(-2)+'</span>';
      let body='';
      if(on){
        const docs=s.docs.map(d=>{const[t,ty]=d.split('|');
          return '<div class="srdoc '+(ty||'')+'"><span class="tk">'+(ty==='theft'?'🛡':ty==='verify'?'🔎':'✓')+'</span>'+t+'</div>';}).join('');
        body='<div class="sbodywrap"><div class="strack"><i class="sfill"></i></div><div class="sbody">'+docs+'</div></div>';
      }
      return '<div class="srow'+(on?' on':'')+'">'+num+'<div class="scol"><div class="stitle">'+s.label+'</div>'+body+'</div></div>';
    }).join('');
    dots.forEach((d,j)=>d.classList.toggle('on',j===stage));
    sfillEl=steps.querySelector('.sfill');
  }
  function resize(){W=sticky.clientWidth;H=sticky.clientHeight;renderer.setSize(W,H,false);camera.aspect=W/H;camera.updateProjectionMatrix();}
  addEventListener('resize',resize);

  let prog=0;
  // debug preview: ?stage=N renders that stage full-screen (hero hidden) for screenshots
  const _pm=location.search.match(/[?&]p=([0-9.]+)/);
  const _sm=location.search.match(/[?&]stage=([0-9]+)/);
  const OV=_pm?Math.max(0,Math.min(1,+_pm[1])):(_sm?Math.max(0,Math.min(NS-1,+_sm[1]))/(NS-1):null);
  if(OV!==null){if(heroover)heroover.style.display='none';scrolly.style.height='100vh';prog=OV;
    const x0=X0+(X1-X0)*OV,os=x0>PORT1&&x0<PORT2;contY=os?SHIP_Y:TRUCK_Y;contZ=os?DECK_Z:0;contScale=os?SHIP_SCALE:1;}  // snap eases for accurate preview
  function frame(){
    requestAnimationFrame(frame);
    const r=scrolly.getBoundingClientRect();
    const total=scrolly.offsetHeight-window.innerHeight;
    const target=OV!==null?OV:cl(-r.top/total,0,1);
    prog+=(target-prog)*0.075;                       // eased scrubbing → smooth, weighty motion (vectr-style)
    const p=prog;
    const stage=Math.min(NS-1,Math.round(p*(NS-1)));
    if(stage!==lastStage){lastStage=stage;renderDocs(stage);}
    // fill the active step's vertical progress bar = how far through THIS stage's window we've scrolled
    const fpos=p*(NS-1); let lo=stage-0.5,hi=stage+0.5; if(stage===0)lo=0; if(stage===NS-1)hi=NS-1;
    if(sfillEl)sfillEl.style.height=(cl((fpos-lo)/(hi-lo),0,1)*100).toFixed(1)+'%';
    const x=X0+(X1-X0)*p;
    const onShip=(x>PORT1 && x<PORT2);
    const np=Math.min(Math.abs(x-PORT1),Math.abs(x-PORT2));
    if(truck)truck.visible=!onShip||np<4;            // overlap at docks → no visible "skip"
    if(ship)ship.visible=onShip||np<4;
    const ss=v=>{v=cl(v,0,1);return v*v*(3-2*v);};   // smoothstep
    const arcN=cx=>{const d=Math.abs(x-cx);return d>=3?0:ss(1-d/3);};
    // height / depth / scale are SMOOTH FUNCTIONS of position (no lagging per-frame eases, no boolean snap) → no choppiness
    const s=ss((x-(PORT1-3))/6)*(1-ss((x-(PORT2-3))/6));  // shipness 0..1, smooth ramp across each dock
    const lift=Math.max(arcN(PORT1),arcN(PORT2));        // crane hoist arc, peaks at each dock
    const cyBase=TRUCK_Y+(SHIP_Y-TRUCK_Y)*s;
    const cy=cyBase*(1-lift)+TRANSFER_Y*lift;            // rise to a fixed height below the crane beam, then settle
    container.position.set(x,cy,DECK_Z*s);
    container.scale.setScalar(1+(SHIP_SCALE-1)*s);
    container.rotation.y=(Math.PI/2)*s;   // rotate to sit aligned/perpendicular on the ship's deck stack
    progLine.scale.x=Math.max(0.01,x-X0); progLine.position.x=(X0+x)/2;
    if(truck&&!onShip)truck.position.set(x+TRUCK_LEAD,0.06,0);
    if(ship)ship.position.set((onShip?x:(x<=PORT1?PORT1:PORT2))+SHIP_DX,0,SHIP_Z);   // ship on its water channel, shifted so the box lands in a deck gap
    CRANES.forEach(o=>driveCrane(o.cr,o.px));
    // bird's-eye; near a dock the camera eases OUT from the truck and pans onto the ship (no jump)
    const t=np<7?1-np/7:0;
    const zoom=onShip?3.4:1.0+t*1.9;
    const ly=onShip?5.0:1.3+t*2.2;
    const lz=onShip?-6:t*-4;
    const look=new THREE.Vector3(x,ly,lz);
    camera.position.lerp(look.clone().add(camOff.clone().multiplyScalar(zoom)),0.05);
    camera.lookAt(look);
    // vectr-style: ONE continuous pinned scene — the hero title slides up & fades as you scroll,
    // the 3D persists the whole time, and the journey labels fade in after the title clears.
    if(OV===null){
      const h=Math.max(0,1-p/0.06);                              // hero overlay: visible at start, gone by ~6%
      if(heroover){heroover.style.opacity=h;heroover.style.transform='translateY('+(-(1-h)*34)+'px)';}
      const fin=Math.max(0,Math.min(1,(p-0.06)/0.05));           // labels fade in after the title clears
      const fout=p>0.95?Math.max(0,(1-p)/0.05):1;                // everything eases out at the very end
      const a=fin*fout;
      if(steps)steps.style.opacity=a; sprog.style.opacity=a;
      cv.style.opacity=fout;                                     // the 3D is present from the top, fades only at the end
    }
    renderer.render(scene,camera);
  }
  renderDocs(0);requestAnimationFrame(frame);
})();
