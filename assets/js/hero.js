/* ============ DEMO-CAR · portada «Garaje a oscuras» ============ */
'use strict';
const Garage=(()=>{
  const sec=$('#top'),sticky=$('#gxSticky'),canvas=$('#gxCanvas');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const coarse=matchMedia('(pointer:coarse)').matches;
  let T,renderer,scene,camera,car,torch,torchTarget,bars=[],barLights=[],heads=[],dust,floorMat,strips;
  let state='dark',visible=true,ready=false,p=0,last=0,ptr={tx:.15,ty:-.1,has:false},auto=0,shake=0,rev=0,drivePlayed=false;
  const camPos=[],camTgt=[];let curP=null,curT=null;
  const clamp01=v=>Math.max(0,Math.min(1,v));
  const smooth=(a,b,v)=>{const t=clamp01((v-a)/(b-a));return t*t*(3-2*t);};

  /* ---------------- sonido del garaje ---------------- */
  const A={ctx:null,master:null,on:true,bufs:null,loop:null,loopG:null,hum:null,humG:null,amb:null};
  function unlock(){
    if(A.ctx){if(A.ctx.state==='suspended')A.ctx.resume();return;}
    const C=window.AudioContext||window.webkitAudioContext;if(!C)return;
    const ctx=A.ctx=new C();A.master=ctx.createGain();A.master.gain.value=A.on?1:0;A.master.connect(ctx.destination);
    /* eco del garaje */
    A.echo=ctx.createDelay(1);A.echo.delayTime.value=.19;const fb=ctx.createGain();fb.gain.value=.38;const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=2400;
    A.echo.connect(lp);lp.connect(fb);fb.connect(A.echo);lp.connect(A.master);
    /* ruido de fondo de la nave */
    const len=ctx.sampleRate*2,nb=ctx.createBuffer(1,len,ctx.sampleRate),d=nb.getChannelData(0);let l=0;for(let i=0;i<len;i++){const w=Math.random()*2-1;l=(l+.02*w)/1.02;d[i]=l*3.2;}
    const ns=ctx.createBufferSource();ns.buffer=nb;ns.loop=true;const nf=ctx.createBiquadFilter();nf.type='lowpass';nf.frequency.value=220;A.amb=ctx.createGain();A.amb.gain.value=.5;ns.connect(nf);nf.connect(A.amb);A.amb.connect(A.master);ns.start();
    /* zumbido del fluorescente */
    A.humG=ctx.createGain();A.humG.gain.value=0;A.humG.connect(A.master);
    [[100,.05],[200,.025],[300,.012]].forEach(([f,g])=>{const o=ctx.createOscillator();o.type='sawtooth';o.frequency.value=f;const gg=ctx.createGain();gg.gain.value=g*.25;o.connect(gg);gg.connect(A.humG);o.start();});
    drips();
    $('#gxSound').textContent='🔊 Sonido';$('#gxSound').classList.remove('pulse');
    loadEngine();
  }
  function drips(){if(!A.ctx)return;setTimeout(()=>{if(visible&&state==='dark'||Math.random()<.35)drip();drips();},1400+Math.random()*3200);}
  function drip(){const c=A.ctx;if(!c||!visible)return;const t=c.currentTime,o=c.createOscillator(),g=c.createGain();o.type='sine';const f=900+Math.random()*900;o.frequency.setValueAtTime(f*1.9,t);o.frequency.exponentialRampToValueAtTime(f*.55,t+.07);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.07,t+.004);g.gain.exponentialRampToValueAtTime(.0005,t+.16);o.connect(g);g.connect(A.echo);g.connect(A.master);o.start(t);o.stop(t+.2);}
  function clack(when=0,pitch=1){const c=A.ctx;if(!c)return;const t=c.currentTime+when;
    const len=c.sampleRate*.05,b=c.createBuffer(1,len,c.sampleRate),d=b.getChannelData(0);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,3);
    const s=c.createBufferSource();s.buffer=b;const bp=c.createBiquadFilter();bp.type='bandpass';bp.frequency.value=1800*pitch;bp.Q.value=1.2;const g=c.createGain();g.gain.value=.55;s.connect(bp);bp.connect(g);g.connect(A.master);g.connect(A.echo);s.start(t);
    const o=c.createOscillator(),og=c.createGain();o.frequency.setValueAtTime(90,t);o.frequency.exponentialRampToValueAtTime(40,t+.18);og.gain.setValueAtTime(.3,t);og.gain.exponentialRampToValueAtTime(.001,t+.25);o.connect(og);og.connect(A.master);o.start(t);o.stop(t+.3);}
  function hum(v,ramp=.02){if(A.humG)A.humG.gain.setTargetAtTime(v,A.ctx.currentTime,ramp);}
  const b2a=u=>{const s=atob(u.slice(u.indexOf(',')+1));const a=new Uint8Array(s.length);for(let i=0;i<s.length;i++)a[i]=s.charCodeAt(i);return a.buffer;};
  let engP=null;
  function loadEngine(){if(!A.ctx)return Promise.resolve();return engP||(engP=loadScript('assets/lib/media.js').then(async()=>{const o={};for(const k of ['arranque','bucle','aceleron'])o[k]=await new Promise((res,rej)=>A.ctx.decodeAudioData(b2a(DC_MEDIA[k]),res,rej));A.bufs=o;}).catch(()=>{}));}
  function engineStart(){const c=A.ctx;if(!c||!A.bufs)return;const t=c.currentTime+.03;const s=c.createBufferSource();s.buffer=A.bufs.arranque;const g=c.createGain();g.gain.value=.95;s.connect(g);g.connect(A.master);s.start(t);
    A.loopG=c.createGain();A.loopG.gain.value=0;A.loopG.connect(A.master);A.loop=c.createBufferSource();A.loop.buffer=A.bufs.bucle;A.loop.loop=true;A.loop.connect(A.loopG);const st=t+A.bufs.arranque.duration-.25;A.loop.start(st);A.loopG.gain.setValueAtTime(0,st);A.loopG.gain.linearRampToValueAtTime(.55,st+.3);}
  function blip(){const c=A.ctx;if(!c||!A.bufs||!A.loopG)return;const t=c.currentTime+.02,d=A.bufs.aceleron.duration;A.loopG.gain.setTargetAtTime(0,t,.04);A.loopG.gain.setTargetAtTime(.55,t+d-.3,.1);const s=c.createBufferSource();s.buffer=A.bufs.aceleron;const g=c.createGain();g.gain.value=1;s.connect(g);g.connect(A.master);s.start(t);}
  function setVisAudio(){if(!A.ctx)return;A.master.gain.setTargetAtTime(A.on&&visible?1:0,A.ctx.currentTime,.25);}

  /* ---------------- escena ---------------- */
  function concrete(lines){
    const c=document.createElement('canvas');c.width=c.height=1024;const g=c.getContext('2d');
    g.fillStyle='#1c1d20';g.fillRect(0,0,1024,1024);
    for(let i=0;i<26000;i++){const v=Math.random()*40;g.fillStyle=`rgba(${v+20},${v+21},${v+24},${Math.random()*.35})`;g.fillRect(Math.random()*1024,Math.random()*1024,1+Math.random()*2,1+Math.random()*2);}
    for(let i=0;i<14;i++){const x=Math.random()*1024,y=Math.random()*1024,r=60+Math.random()*180;const rg=g.createRadialGradient(x,y,0,x,y,r);rg.addColorStop(0,'rgba(0,0,0,.22)');rg.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=rg;g.fillRect(x-r,y-r,r*2,r*2);}
    if(lines){g.strokeStyle='rgba(236,232,220,.55)';g.lineWidth=10;g.setLineDash([]);
      [[292,0,292,1024],[732,0,732,1024]].forEach(([a,b,c2,d])=>{g.beginPath();g.moveTo(a,b);g.lineTo(c2,d);g.stroke();});
      g.save();g.translate(512,880);g.fillStyle='rgba(236,232,220,.4)';g.font='700 92px Bahnschrift, "Segoe UI", sans-serif';g.textAlign='center';g.fillText('DC · 01',0,0);g.restore();}
    const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t;}
  async function build(){
    await CarKit.libs();T=DC3.THREE;
    renderer=new T.WebGLRenderer({canvas,antialias:!coarse,powerPreference:'high-performance'});
    renderer.setPixelRatio(Math.min(devicePixelRatio||1,coarse?1.4:1.75));renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1;renderer.setClearColor(0x000000,1);
    scene=new T.Scene();scene.fog=new T.Fog(0x060608,13,34);
    const pm=new T.PMREMGenerator(renderer);scene.environment=pm.fromScene(new DC3.RoomEnvironment(),.04).texture;scene.environmentIntensity=.012;
    camera=new T.PerspectiveCamera(36,1,.1,80);
    /* suelo con plaza pintada */
    const ft=concrete(true);floorMat=new T.MeshStandardMaterial({map:ft,roughness:.5,metalness:.1,color:0x9a9ca2,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
    const floor=new T.Mesh(new T.PlaneGeometry(7,7*1),floorMat);floor.rotation.x=-Math.PI/2;scene.add(floor);
    const ft2=concrete(false);ft2.wrapS=ft2.wrapT=T.RepeatWrapping;ft2.repeat.set(5,5);
    const floor2=new T.Mesh(new T.PlaneGeometry(40,40),new T.MeshStandardMaterial({map:ft2,roughness:.6,metalness:.05,color:0x8a8c92}));floor2.rotation.x=-Math.PI/2;floor2.position.y=-.012;scene.add(floor2);
    /* nave: paredes y techo */
    const wt=concrete(false);wt.wrapS=wt.wrapT=T.RepeatWrapping;wt.repeat.set(4,1);
    const room=new T.Mesh(new T.BoxGeometry(16,5.2,22),new T.MeshStandardMaterial({map:wt,color:0x8c8f96,roughness:.95,side:T.BackSide}));room.position.y=2.6;scene.add(room);
    /* tiras de luz en la base de las paredes */
    const stripM=new T.MeshBasicMaterial({color:0x1a0c08,toneMapped:false});strips=stripM;[[0,.04,-10.9,15.6,.05,.05],[0,.04,10.9,15.6,.05,.05],[-7.9,.04,0,.05,.05,21.6],[7.9,.04,0,.05,.05,21.6]].forEach(([x,y,z,w,h,d])=>{const b=new T.Mesh(new T.BoxGeometry(w,h,d),stripM);b.position.set(x,y,z);scene.add(b);});
    /* columnas */
    const colM=new T.MeshStandardMaterial({color:0x3a3c42,roughness:.8});[[-4.6,-5],[4.6,-5],[-4.6,5],[4.6,5]].forEach(([x,z])=>{const c=new T.Mesh(new T.BoxGeometry(.5,5.2,.5),colM);c.position.set(x,2.6,z);scene.add(c);
      const s=new T.Mesh(new T.BoxGeometry(.52,.5,.52),new T.MeshStandardMaterial({color:0xd8a21a,roughness:.6}));s.position.set(x,.25,z);scene.add(s);});
    /* barras de luz del techo */
    const barGeo=new T.BoxGeometry(.14,.06,2.6);
    [[-1.4,-4],[1.4,-4],[-1.4,0],[1.4,0],[-1.4,4],[1.4,4]].forEach(([x,z],i)=>{const m=new T.Mesh(barGeo,new T.MeshBasicMaterial({color:0x1a1a1a,toneMapped:false}));m.position.set(x,4.7,z);scene.add(m);bars.push(m);});
    [-4,0,4].forEach(z=>{const l=new T.SpotLight(0xf2f5ff,0,0,1.05,.85,1.1);l.position.set(0,4.6,z);l.target.position.set(0,0,z);scene.add(l,l.target);barLights.push(l);});
    /* linterna */
    torch=new T.SpotLight(0xfff0d2,0,30,.2,.55,1.1);torchTarget=new T.Object3D();scene.add(torch,torchTarget);torch.target=torchTarget;
    /* polvo en el aire */
    const N=coarse?350:700,pos=new Float32Array(N*3);for(let i=0;i<N;i++){pos[i*3]=(Math.random()-.5)*9;pos[i*3+1]=Math.random()*3.4;pos[i*3+2]=(Math.random()-.5)*11;}
    const dg=new T.BufferGeometry();dg.setAttribute('position',new T.BufferAttribute(pos,3));
    dust=new T.Points(dg,new T.PointsMaterial({color:0xfff2dc,size:.014,transparent:true,opacity:.5,depthWrite:false,blending:T.AdditiveBlending}));scene.add(dust);
    /* el coche */
    car=await CarKit.instance({color:'#9a0f17'});scene.add(car.model);
    const f=car.fz;
    [[.72,.62,2.02*f],[-.72,.62,2.02*f]].forEach(([x,y,z])=>{const l=new T.SpotLight(0xfff4e0,0,26,.36,.5,1);l.position.set(x,y,z);l.target.position.set(x*1.6,0,z+f*10);scene.add(l,l.target);heads.push(l);});
    /* recorrido de cámara al bajar (coordenadas del coche) */
    const K=[[0,[3.0,.95,5.4*f],[0,.5,.3*f]],[.2,[3.2,.42,2.5*f],[0,.36,1.1*f]],[.38,[4.9,.75,-.3*f],[0,.45,-.3*f]],[.55,[2.7,1.05,-5.1*f],[0,.55,-1.1*f]],[.72,[-3.9,2.7,-1.2*f],[0,.4,0]],[.86,[-2.5,.55,4.7*f],[0,.5,.7*f]],[1,[-2.5,.55,4.7*f],[0,.5,2.6*f]]];
    K.forEach(k=>{camPos.push([k[0],new T.Vector3(...k[1])]);camTgt.push([k[0],new T.Vector3(...k[2])]);});
    curP=new T.CatmullRomCurve3(camPos.map(x=>x[1]),false,'centripetal');curT=new T.CatmullRomCurve3(camTgt.map(x=>x[1]),false,'centripetal');
    camera.position.copy(camPos[0][1]);camera.userData.tgt=camTgt[0][1].clone();camera.lookAt(camera.userData.tgt);
    new ResizeObserver(resize).observe(sticky);resize();
    ready=true;sticky.classList.add('ready');
    renderer.setAnimationLoop(loop);
    if(reduce)ignite(true);
  }
  function along(list,curve,pp){let i=0;while(i<list.length-2&&pp>list[i+1][0])i++;const a=list[i][0],b=list[i+1][0];const loc=clamp01((pp-a)/(b-a));return curve.getPoint((i+loc)/(list.length-1));}
  function resize(){if(!renderer)return;const w=sticky.clientWidth,h=sticky.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=w/h<1?50:34;camera.zoom=w/h<1?.74:1;camera.updateProjectionMatrix();}

  /* ---------------- encendido ---------------- */
  function ignite(silent){
    if(state!=='dark')return;state='igniting';
    const S=A.ctx&&A.bufs&&!silent;if(S)engineStart();
    sticky.classList.add('igniting');$('#gxIntro').classList.add('out');$('#gxIgnite').classList.add('done');
    const t0=performance.now();ign.t0=t0;ign.silent=silent;
    if(!reduce&&!silent)setTimeout(()=>{shake=1;},S?420:0);
    [0,1,2].forEach(i=>setTimeout(()=>{bars[i*2].material.color.set(0xffffff);bars[i*2+1].material.color.set(0xffffff);ign.bar[i]=performance.now();clack(0,1+i*.08);hum(.35);},(silent?250:1100)+i*(silent?160:380)));
    setTimeout(()=>{state='on';sticky.classList.add('on');sticky.classList.remove('igniting');$('#gxRev').hidden=false;Bus.emit('garaje:on');},silent?900:2600);
    try{localStorage.setItem('democar-garaje','1');}catch(e){}
  }
  const ign={t0:0,bar:[],silent:false};

  /* ---------------- bucle ---------------- */
  const tmp={v:null};
  function loop(t){
    if(!visible||!ready)return;
    const dt=Math.min(.05,(t-last)/1000||.016);last=t;
    /* progreso de scroll */
    const r=sec.getBoundingClientRect();const span=r.height-innerHeight;p=reduce||span<=0?0:clamp01(-r.top/span);
    if(state==='dark'&&p>.03)ignite(!A.ctx);
    const f=car.fz;
    /* coche que se va */
    const dp=smooth(.86,1,p);const drv=Math.pow(clamp01((p-.87)/.13),1.6)*15;
    car.model.position.z=f*drv;
    const spin=(drv-(car.model.userData.lastD||0));car.model.userData.lastD=drv;
    car.wheels.forEach(w=>w.rotation.x+=-spin/.36*f*-1);
    if(p>.9&&!drivePlayed&&state==='on'){drivePlayed=true;blip();}if(p<.8)drivePlayed=false;
    /* ralentí y acelerador */
    const idle=state==='on'?(.0012+rev*.004):0;car.model.position.y=idle?Math.sin(t*.09)*idle:0;
    if(A.loop){A.loop.playbackRate.setTargetAtTime(1+rev*.95,A.ctx.currentTime,.08);}
    rev+=((revHold?1:0)-rev)*Math.min(1,dt*(revHold?2.2:3.5));
    /* cámara */
    const tp=along(camPos,curP,p),tt=along(camTgt,curT,p);
    const k=1-Math.exp(-dt*(reduce?50:5));camera.position.lerp(tp,k);camera.userData.tgt.lerp(tt,k);
    if(shake>0){const s=shake*.018;camera.position.x+=(Math.random()-.5)*s;camera.position.y+=(Math.random()-.5)*s;shake=Math.max(0,shake-dt*1.6);sticky.style.setProperty('--sh',shake.toFixed(3));}
    camera.lookAt(camera.userData.tgt);
    /* encuadre: coche a la derecha del texto al principio */
    const w=sticky.clientWidth,h=sticky.clientHeight,port=w/h<1;const off=1-smooth(.02,.16,p);
    if(port)camera.setViewOffset(w,h,0,h*.13*off,w,h);else camera.setViewOffset(w,h,-w*.17*off*(state==='dark'?.0:1)*(ign.t0?smooth(0,1600,performance.now()-ign.t0):0),0,w,h);
    /* luces */
    const now=performance.now(),since=ign.t0?now-ign.t0:-1;
    const headOn=since<0?0:smooth(ign.silent?0:380,ign.silent?300:520,since);
    car.lights(headOn,headOn);heads.forEach(l=>l.intensity=headOn*26);
    const barK=ign.bar.map(b=>b?smooth(0,320,now-b):0);
    barLights.forEach((l,i)=>l.intensity=(barK[i]||0)*20);
    scene.environmentIntensity=.012+(barK.reduce((a,b)=>a+b,0)/3)*.55;strips.color.setRGB(.06+barK[2]*1.9,.03+barK[2]*.55,.02+barK[2]*.25);
    
    /* fluorescente que parpadea antes de encender */
    if(state==='dark'){const fl=(Math.sin(t*.0021)>.985||Math.random()<.004)?1:0;bars[3].material.color.set(fl?0x9aa0b0:0x1a1a1a);barLights[1].intensity=fl*6;if(A.humG)hum(fl?.18:.025,.01);}
    /* linterna */
    const tOn=state==='on'?Math.max(0,1-(since-1800)/900):1;torch.intensity=tOn*95;
    if(!ptr.has){auto+=dt;ptr.tx=Math.sin(auto*.55)*.55+.1;ptr.ty=Math.sin(auto*.8)*.18-.05;}
    ptr.cx=(ptr.cx??ptr.tx)+((ptr.tx??0)-(ptr.cx??0))*Math.min(1,dt*7);ptr.cy=(ptr.cy??ptr.ty)+((ptr.ty??0)-(ptr.cy??0))*Math.min(1,dt*7);
    tmp.v=tmp.v||new T.Vector3();tmp.v.set(ptr.cx,ptr.cy,.5).unproject(camera).sub(camera.position).normalize();
    const hit=camera.position.clone().add(tmp.v.multiplyScalar(Math.max(2,camera.position.length()*.95)));
    torch.position.copy(camera.position).add(new T.Vector3(.15,-.1,0));torchTarget.position.copy(hit);
    sticky.style.setProperty('--lx',((ptr.cx+1)/2*100).toFixed(2)+'%');sticky.style.setProperty('--ly',((1-ptr.cy)/2*100).toFixed(2)+'%');
    sticky.style.setProperty('--dark',(1-(state==='on'?1:smooth(1300,2600,Math.max(0,since)))).toFixed(3));
    /* destello de los faros hacia la cámara */
    const fwd=new T.Vector3(0,0,f);let gl=0;const fl=$('#gxFlare');
    heads.forEach((l,i)=>{const wp=l.position.clone();wp.z+=car.model.position.z;const toCam=camera.position.clone().sub(wp).normalize();const face=Math.max(0,toCam.dot(fwd));const sp=wp.clone().project(camera);
      const el=fl.children[i];const vis=sp.z<1&&Math.abs(sp.x)<1.3&&Math.abs(sp.y)<1.3;const flash=since>380&&since<900?1-(since-380)/520:0;
      const o=vis?headOn*Math.pow(face,3)*(.55+flash*1.6):0;el.style.opacity=o.toFixed(3);el.style.transform=`translate(${((sp.x+1)/2*w).toFixed(1)}px,${((1-sp.y)/2*h).toFixed(1)}px) translate(-50%,-50%) scale(${(.6+face*.8+flash).toFixed(2)})`;gl=Math.max(gl,flash);});
    sticky.style.setProperty('--glare',gl.toFixed(3));
    /* polvo */
    dust.rotation.y+=dt*.01;dust.position.y=Math.sin(t*.0003)*.05;dust.material.opacity=.1+tOn*.4;
    /* rótulos de la película */
    $$('.gx-cap',sticky).forEach(c=>{const a=+c.dataset.a,b=+c.dataset.b;const o=smooth(a,a+.04,p)*(1-smooth(b-.04,b,p));c.style.opacity=o.toFixed(3);c.style.transform=`translateY(${((1-o)*24).toFixed(1)}px)`;});
    const hp=smooth(.02,.11,p).toFixed(3);$('#gxCopy').style.setProperty('--hp',hp);sticky.style.setProperty('--hp',hp);
    $('#gxScroll').style.opacity=state==='on'?(1-smooth(.01,.06,p)).toFixed(2):0;
    $('#gxRev').style.opacity=(Math.min(1,since>0?(since-2400)/700:0)*(1-smooth(.04,.1,p))).toFixed(2);$('#gxRev').style.pointerEvents=p>.08?'none':'';
    renderer.render(scene,camera);
  }

  /* ---------------- interacción ---------------- */
  sticky.addEventListener('pointermove',e=>{const r=sticky.getBoundingClientRect();ptr.has=true;ptr.tx=(e.clientX-r.left)/r.width*2-1;ptr.ty=-((e.clientY-r.top)/r.height*2-1);});
  sticky.addEventListener('pointerleave',()=>{ptr.has=false;});
  ['pointerdown','keydown','touchstart'].forEach(ev=>document.addEventListener(ev,()=>{if(visible&&document.body.classList.contains('mode-web'))unlock();},{passive:true}));
  /* giroscopio en el móvil: mover el teléfono mueve la linterna */
  let gyro=false;function onOri(e){if(e.gamma==null)return;gyro=true;ptr.has=true;ptr.tx=Math.max(-1,Math.min(1,e.gamma/28));ptr.ty=Math.max(-1,Math.min(1,(45-e.beta)/30));}
  if(coarse&&window.DeviceOrientationEvent){if(typeof DeviceOrientationEvent.requestPermission==='function')sticky.addEventListener('click',()=>{if(!gyro)DeviceOrientationEvent.requestPermission().then(s=>{if(s==='granted')addEventListener('deviceorientation',onOri);}).catch(()=>{});},{once:true});else addEventListener('deviceorientation',onOri);}
  /* botón de arranque: mantener pulsado */
  const ig=$('#gxIgnite');let hold=null;
  function holdStart(e){if(state!=='dark')return;e&&e.preventDefault();unlock();const t0=performance.now();ig.classList.add('hold');
    const step=()=>{const k=Math.min(1,(performance.now()-t0)/1100);ig.style.setProperty('--k',k);if(k>=1){hold=null;ig.classList.remove('hold');loadEngine().then(()=>ignite(false));return;}hold=requestAnimationFrame(step);};hold=requestAnimationFrame(step);}
  function holdEnd(){if(hold){cancelAnimationFrame(hold);hold=null;ig.classList.remove('hold');ig.style.setProperty('--k',0);}}
  ig.addEventListener('pointerdown',holdStart);['pointerup','pointerleave','pointercancel'].forEach(ev=>ig.addEventListener(ev,holdEnd));
  ig.addEventListener('keydown',e=>{if((e.key===' '||e.key==='Enter')&&!e.repeat)holdStart(e);});ig.addEventListener('keyup',holdEnd);
  ig.addEventListener('contextmenu',e=>e.preventDefault());
  /* acelerador después de arrancar */
  let revHold=false;const rv=$('#gxRev');
  rv.addEventListener('pointerdown',e=>{e.preventDefault();unlock();revHold=true;rv.classList.add('press');});
  ['pointerup','pointerleave','pointercancel'].forEach(ev=>rv.addEventListener(ev,()=>{revHold=false;rv.classList.remove('press');}));
  rv.addEventListener('keydown',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();revHold=true;rv.classList.add('press');}});rv.addEventListener('keyup',()=>{revHold=false;rv.classList.remove('press');});
  rv.addEventListener('contextmenu',e=>e.preventDefault());
  $('#gxSkip').onclick=()=>{unlock();loadEngine().then(()=>ignite(!A.bufs));};
  $('#gxSound').onclick=()=>{if(!A.ctx){unlock();return;}A.on=!A.on;$('#gxSound').textContent=A.on?'🔊 Sonido':'🔇 Sonido';setVisAudio();};
  /* solo trabaja cuando se ve */
  new IntersectionObserver(es=>es.forEach(e=>{visible=e.isIntersecting&&document.body.classList.contains('mode-web');setVisAudio();}),{threshold:0}).observe(sec);
  Bus.on('bo:show',()=>{visible=false;setVisAudio();});Bus.on('web:show',()=>{const r=sec.getBoundingClientRect();visible=r.bottom>0;setVisAudio();});
  setTimeout(()=>{$('#gxIgnite').hidden=false;$('#gxIgnite').classList.add('in');},reduce?0:1600);
  /* arranque */
  build().catch(err=>{console.error(err);sticky.classList.add('static','on');state='on';Bus.emit('garaje:on');});
  return {ignite:()=>ignite(false),get state(){return state;}};
})();
