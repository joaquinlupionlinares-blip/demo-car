/* ============ DEMO-CAR · showroom 3D (three.js) ============ */
'use strict';
const Showroom=(()=>{
  const stage=$('#srStage'),canvas=$('#srCanvas');
  const COLORS=[['Rosso Corsa','#b5121b'],['Giallo Modena','#f2b705'],['Bianco Avus','#e9eaec'],['Nero Daytona','#08090b'],['Blu Pozzi','#1a3a8c'],['Verde British','#0f3a28'],['Grigio Titanio','#5f636b'],['Arancio Borealis','#ff5a1f']];
  const RIMS=[['Plata','#c9cbce',.25],['Negro brillo','#141414',.2],['Oro','#b8902f',.22],['Grafito','#3b3e44',.45]];
  const ENVS={estudio:{bg:'radial-gradient(ellipse at 50% 62%,#2a2e37 0%,#111318 45%,#07080a 80%)',exp:.95},atardecer:{bg:'radial-gradient(ellipse at 50% 70%,#7a3a1c 0%,#2b1610 45%,#0b0706 85%)',exp:1.05},noche:{bg:'radial-gradient(ellipse at 50% 68%,#132038 0%,#070b14 50%,#020306 85%)',exp:.55}};
  let sel={color:0,rim:0,env:'estudio'};
  let T,renderer,scene,camera,controls,body,details,glass,wheels=[],grid,lights={},model,emissives=[],started=false,ready=false,visible=false,spin=true,drive=false,camAnim=null,inside=false,fz=1,sx=1;
  $('#srColors').innerHTML=COLORS.map((c,i)=>`<button style="background:${c[1]}" data-c="${i}" class="${i?'':'on'}" title="${c[0]}" aria-label="${c[0]}"></button>`).join('');
  $('#srRims').innerHTML=RIMS.map((c,i)=>`<button style="background:${c[1]}" data-r="${i}" class="${i?'':'on'}" title="${c[0]}" aria-label="Llantas ${c[0]}"></button>`).join('');
  stage.style.background=ENVS.estudio.bg;stage.style.transition='background 1s';

  const obs=new IntersectionObserver(es=>{es.forEach(e=>{visible=e.isIntersecting;if(visible&&!started)start();});},{rootMargin:'300px'});
  obs.observe(stage);

  async function start(){
    started=true;
    try{await loadScript('assets/lib/three-bundle.js');await loadScript('assets/lib/car3d.js');}catch(e){$('#srLoading span').textContent='No se pudo cargar el showroom.';return;}
    T=DC3.THREE;
    try{renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});}catch(e){$('#srLoading span').textContent='Tu navegador no puede mostrar 3D.';return;}
    renderer.setPixelRatio(Math.min(devicePixelRatio||1,matchMedia('(pointer:coarse)').matches?1.5:2));
    renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=ENVS.estudio.exp;
    scene=new T.Scene();
    const pmrem=new T.PMREMGenerator(renderer);scene.environment=pmrem.fromScene(new DC3.RoomEnvironment(),.04).texture;
    camera=new T.PerspectiveCamera(38,1,.05,100);camera.position.set(4.6,1.5,-4.8);
    controls=new DC3.OrbitControls(camera,canvas);controls.enableDamping=true;controls.target.set(0,.5,0);controls.minDistance=3.2;controls.maxDistance=9;controls.maxPolarAngle=Math.PI/2.08;controls.autoRotate=true;controls.autoRotateSpeed=.9;controls.enablePan=false;
    controls.addEventListener('start',()=>{camAnim=null;$('#srHint').style.opacity=0;});
    grid=new T.GridHelper(24,48,0xffffff,0xffffff);grid.material.opacity=.08;grid.material.depthWrite=false;grid.material.transparent=true;scene.add(grid);
    /* suelo con brillo radial */
    const fc=document.createElement('canvas');fc.width=fc.height=256;const g=fc.getContext('2d');const rg=g.createRadialGradient(128,128,0,128,128,128);rg.addColorStop(0,'rgba(255,255,255,.16)');rg.addColorStop(.5,'rgba(255,255,255,.05)');rg.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=rg;g.fillRect(0,0,256,256);
    const floor=new T.Mesh(new T.PlaneGeometry(14,14),new T.MeshBasicMaterial({map:new T.CanvasTexture(fc),transparent:true,depthWrite:false}));floor.rotation.x=-Math.PI/2;floor.position.y=-.001;scene.add(floor);
    lights.sun=new T.DirectionalLight(0xff8a4a,0);lights.sun.position.set(-6,2.2,3);scene.add(lights.sun);
    lights.rim=new T.DirectionalLight(0x5a8cff,0);lights.rim.position.set(4,3,-5);scene.add(lights.rim);
    let k;try{k=await CarKit.instance({color:COLORS[0][1],rim:RIMS[0][1]});}catch(err){$('#srLoading span').textContent='No se pudo cargar el modelo 3D.';console.error(err);return;}
    {
      model=k.model;body=k.body;details=k.details;glass=k.glass;wheels=k.wheels;emissives=k.lamps;fz=k.fz;
      scene.add(model);model.updateMatrixWorld(true);
      const fl=model.getObjectByName('wheel_fl');if(fl){const a=new T.Vector3();fl.getWorldPosition(a);sx=Math.sign(a.x)||1;}
      ready=true;const l=$('#srLoading');l.style.opacity=0;setTimeout(()=>l.remove(),600);
      $('#srHint').style.opacity=1;setTimeout(()=>$('#srHint').style.opacity=0,4000);
      applyEnv(sel.env,true);
    }
    new ResizeObserver(resize).observe(stage);resize();
    renderer.setAnimationLoop(loop);
  }
  function resize(){if(!renderer)return;const w=stage.clientWidth,h=stage.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=inside?(w/h<1?78:62):(w/h<1?52:38);camera.updateProjectionMatrix();}
  const tmpC=()=>new T.Color();let colAnim=null;
  function loop(t){
    if(!visible&&!document.fullscreenElement)return;
    const time=-t/1000;
    if(drive){wheels.forEach(w=>w.rotation.x=time*Math.PI*2);grid.position.z=-(time)%1;}
    if(colAnim){const k=Math.min(1,(t-colAnim.t0)/500);colAnim.mat.color.copy(colAnim.from).lerp(colAnim.to,k*(2-k));if(k>=1)colAnim=null;}
    if(camAnim){const k=Math.min(1,(t-(camAnim.t0??=t))/1300);const e=k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2;camera.position.lerpVectors(camAnim.p0,camAnim.p1,e);controls.target.lerpVectors(camAnim.q0,camAnim.q1,e);if(k>=1){camAnim=null;}}
    controls.autoRotate=spin&&!inside&&!camAnim;
    controls.update();renderer.render(scene,camera);
  }
  function tween(mat,hex){if(!mat)return;colAnim={mat,from:mat.color.clone(),to:new T.Color(hex),t0:performance.now()};}
  function applyEnv(k,instant){
    sel.env=k;stage.style.background=ENVS[k].bg;if(!renderer)return;
    renderer.toneMappingExposure=ENVS[k].exp;
    lights.sun.intensity=k==='atardecer'?3.2:0;lights.rim.intensity=k==='noche'?2.4:0;
    emissives.forEach(m=>{const on=k==='noche';m.emissive=new T.Color(/Taillight/i.test(m.name)?0xff1a1a:0xfff4e0);m.emissiveIntensity=on?(/Taillight/i.test(m.name)?2:4):0;});
    grid.material.opacity=k==='noche'?.12:.08;
  }
  function camTo(name){
    if(!ready)return;const V=(x,y,z)=>new T.Vector3(x,y,z);let p,q;
    inside=name==='dentro';resize();controls.minDistance=inside?.01:3.2;controls.maxDistance=inside?.3:9;controls.enableZoom=!inside;controls.maxPolarAngle=inside?Math.PI*.8:Math.PI/2.08;
    if(name==='frente'){p=V(1.9*sx,1.05,4.7*fz);q=V(0,.5,0);}
    else if(name==='lado'){p=V(7.4*sx,1.0,.2*fz);q=V(0,.45,0);}
    else if(name==='detras'){p=V(-1.9*sx,1.2,-4.8*fz);q=V(0,.55,0);}
    else{const s=new T.Vector3();(model.getObjectByName('steering_wheel')||model).getWorldPosition(s);p=s.clone().add(V(0,.24,-.42*fz));q=p.clone().add(V(0,-.035,.1*fz));}
    camAnim={p0:camera.position.clone(),p1:p,q0:controls.target.clone(),q1:q,t0:null};
    $$('#srCam button').forEach(b=>b.classList.toggle('on',b.dataset.v===name));
  }
  /* controles */
  $('#srColors').onclick=e=>{const b=e.target.closest('button');if(!b)return;sel.color=+b.dataset.c;$$('#srColors button').forEach(x=>x.classList.toggle('on',x===b));$('#srColorName').textContent=COLORS[sel.color][0];if(body)tween(body,COLORS[sel.color][1]);};
  $('#srRims').onclick=e=>{const b=e.target.closest('button');if(!b)return;sel.rim=+b.dataset.r;$$('#srRims button').forEach(x=>x.classList.toggle('on',x===b));if(details){tween(details,RIMS[sel.rim][1]);details.roughness=RIMS[sel.rim][2];}};
  $('#srEnv').onclick=e=>{const b=e.target.closest('button');if(!b)return;$$('#srEnv button').forEach(x=>x.classList.toggle('on',x===b));applyEnv(b.dataset.v);};
  $('#srCam').onclick=e=>{const b=e.target.closest('button');if(b)camTo(b.dataset.v);};
  $('#srSpin').onclick=()=>{spin=!spin;$('#srSpin').textContent=spin?'⏸ Girar':'▶ Girar';};
  $('#srDrive').onclick=()=>{drive=!drive;$('#srDrive').classList.toggle('on',drive);$('#srDrive').textContent=drive?'⏸ Ruedas en marcha':'▶ Ruedas en marcha';};
  $('#srFs').onclick=()=>{document.fullscreenElement?document.exitFullscreen():stage.requestFullscreen?.();};
  $('#srShot').onclick=()=>{
    if(!ready)return;renderer.render(scene,camera);const src=renderer.domElement;
    const c=document.createElement('canvas');c.width=src.width;c.height=src.height;const g=c.getContext('2d');
    const bg=g.createRadialGradient(c.width/2,c.height*.65,10,c.width/2,c.height*.65,c.width*.6);const cols={estudio:['#2a2e37','#07080a'],atardecer:['#7a3a1c','#0b0706'],noche:['#132038','#020306']}[sel.env];bg.addColorStop(0,cols[0]);bg.addColorStop(1,cols[1]);g.fillStyle=bg;g.fillRect(0,0,c.width,c.height);
    g.drawImage(src,0,0);g.fillStyle='rgba(255,255,255,.85)';g.font=`800 ${Math.round(c.width/40)}px Bahnschrift, Arial`;g.fillText('DEMO-CAR',c.width*.03,c.height*.95);g.font=`500 ${Math.round(c.width/80)}px Segoe UI, Arial`;g.fillText(COLORS[sel.color][0]+' · configurado en el showroom 3D',c.width*.03+c.width/40*6.2,c.height*.95);
    const a=document.createElement('a');a.href=c.toDataURL('image/png');a.download='mi-coche-demo-car.png';a.click();
    const f=document.createElement('div');f.className='sr-flash';stage.appendChild(f);setTimeout(()=>f.remove(),600);toast('📸 Foto guardada en tus descargas');
  };
  return {get ready(){return ready;}};
})();
