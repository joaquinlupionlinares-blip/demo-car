/* ============ DEMO-CAR · «Ponlo en tu puerta»: realidad aumentada y foto de tu casa ============ */
'use strict';
const ARDoor=(()=>{
  const PAINTS=CarKit.PAINTS;let paint=0;
  const secure=window.isSecureContext&&/^https?:/.test(location.protocol);
  const coarse=matchMedia('(pointer:coarse)').matches;
  const iosQL=(()=>{try{return document.createElement('a').relList.supports('ar');}catch(e){return false;}})();
  let xrOK=null;
  async function checkXR(){if(xrOK!==null)return xrOK;try{xrOK=!!(navigator.xr&&secure&&await navigator.xr.isSessionSupported('immersive-ar'));}catch(e){xrOK=false;}return xrOK;}
  const swatches=id=>`<div class="ar-sw" id="${id}">${PAINTS.map((c,i)=>`<button style="background:${c[1]}" data-p="${i}" class="${i===paint?'on':''}" title="${c[0]}" aria-label="${c[0]}"></button>`).join('')}</div>`;

  /* ---------------- ventana de entrada ---------------- */
  async function open(){
    Photo.dispose();
    const xr=await checkXR();
    const cam=xr||(iosQL&&secure);
    openModal(`<span class="kicker">Realidad aumentada</span><h2 style="font-size:clamp(28px,4vw,40px)">Ponlo en la puerta de tu casa</h2>
      <p class="mut" style="margin:6px 0 20px;font-size:15.5px">A tamaño real, con su sombra y del color que quieras. Hazte la foto y compártela.</p>
      <div class="ar-opts">
        <div class="ar-opt"><div class="ar-ico">📱</div><h3>Con la cámara del móvil</h3>
          ${cam?`<p>Apunta al suelo de tu calle o tu garaje y toca para aparcarlo.</p><button class="btn btn-acc" data-ar="cam">Abrir la cámara</button>`
          :coarse?`<p>Este móvil no permite la cámara desde aquí${secure?'':' porque la demo está abierta como archivo; funciona cuando está publicada en internet (https)'}.</p><button class="btn btn-dark" data-ar="foto">Usa una foto mientras tanto →</button>`
          :`<p>Escanea con el móvil y aparece en tu calle.</p><div class="ar-qr">${secure?'<canvas id="arQr"></canvas>':'<div class="ar-qr-ph">El código QR aparece cuando la demo está publicada en internet</div>'}</div>`}</div>
        <div class="ar-opt"><div class="ar-ico">🏡</div><h3>En una foto de tu casa</h3><p>Sube una foto de tu entrada o tu garaje y colócalo encima. Funciona en cualquier ordenador.</p>
          <label class="btn btn-acc" style="cursor:pointer">Subir mi foto<input type="file" accept="image/*" id="arFile" hidden></label>
          <button class="btn btn-glass" data-ar="ejemplo">Usar una foto de ejemplo</button></div>
      </div>
      <div class="ar-paint"><span>Color</span>${swatches('arSw0')}</div>
      <p class="ar-note">Modelo 3D de muestra. En la web real, cada coche del stock lleva el suyo (se escanea con el móvil en unos minutos).</p>`,{wide:true});
    if(secure&&!cam&&!coarse){await CarKit.libs();DC3.QR.toCanvas($('#arQr'),location.href.split('#')[0]+'#ar',{width:168,margin:1,color:{dark:'#0b0b0d',light:'#ffffff'}}).catch(()=>{});}
  }
  document.addEventListener('click',e=>{
    const sw=e.target.closest('.ar-sw button');if(sw){paint=+sw.dataset.p;$$('.ar-sw button').forEach(b=>b.classList.toggle('on',+b.dataset.p===paint));if(Photo.car)Photo.recolor();if(XR.car)XR.car.body.color.set(PAINTS[paint][1]);return;}
    const a=e.target.closest('[data-ar]');if(!a)return;const v=a.dataset.ar;
    if(v==='cam')startCam();else if(v==='ejemplo')loadScript('assets/lib/ejemplo.js').then(()=>Photo.open(DC_EJEMPLO,true));else if(v==='foto')$('#arFile')?.click();
    else if(v==='save')Photo.save();else if(v==='share')Photo.share();else if(v==='other')open();
  });
  document.addEventListener('change',e=>{if(e.target.id!=='arFile')return;const f=e.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>Photo.open(r.result,false);r.readAsDataURL(f);});
  ACT['ar-open']=()=>open();
  if(/#ar$/.test(location.hash))setTimeout(open,900);

  function startCam(){if(xrOK)XR.start();else if(iosQL)quickLook();}

  /* ---------------- sombra que se ve sobre una foto o la cámara ---------------- */
  function alphaShadow(T,ao){
    const img=ao.image;const c=document.createElement('canvas');c.width=img.width;c.height=img.height;const g=c.getContext('2d');g.drawImage(img,0,0);
    const d=g.getImageData(0,0,c.width,c.height);for(let i=0;i<d.data.length;i+=4){const a=255-d.data[i];d.data[i]=d.data[i+1]=d.data[i+2]=0;d.data[i+3]=Math.min(255,a*1.25);}g.putImageData(d,0,0);
    const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;
    const m=new T.Mesh(new T.PlaneGeometry(.655*4*1.08,1.3*4*1.04),new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,opacity:.92}));m.rotation.x=-Math.PI/2;m.position.y=.004;m.renderOrder=1;return m;}
  async function makeCar(){const k=await CarKit.instance({color:PAINTS[paint][1],shadow:false});const {ao}=await CarKit.base();if(ao)k.model.add(alphaShadow(k.T,ao));k.lights(.25,.6);return k;}
  function baseScene(renderer){const T=DC3.THREE;const scene=new T.Scene();const pm=new T.PMREMGenerator(renderer);scene.environment=pm.fromScene(new DC3.RoomEnvironment(),.04).texture;
    const hl=new T.HemisphereLight(0xffffff,0x6b6050,.9);scene.add(hl);const dl=new T.DirectionalLight(0xffffff,1.6);dl.position.set(3,6,4);scene.add(dl);return scene;}

  /* ---------------- coche sobre una foto ---------------- */
  const Photo={car:null,
    dispose(){if(this.renderer){this.renderer.dispose();this.renderer.forceContextLoss?.();}this.renderer=null;this.car=null;},
    async open(src,ejemplo){
      this.dispose();
      openModal(`<div class="ph-head"><div><span class="kicker">Tu foto</span><h2 style="font-size:28px">Aparca el coche en tu casa</h2></div><button class="btn btn-dark btn-sm" data-ar="other">← Otra opción</button></div>
        <div class="ph-stage" id="phStage"><img id="phImg" alt="Tu foto"><canvas id="phCanvas"></canvas><div class="ph-hint" id="phHint">Arrastra el coche para moverlo</div><div class="ph-load" id="phLoad"><div class="spinner"></div></div></div>
        <div class="ph-ctl">
          <label>Tamaño<input type="range" id="phS" min="40" max="220" value="100"></label>
          <label>Giro<input type="range" id="phR" min="0" max="360" value="${ejemplo?212:205}"></label>
          <label>Altura de la cámara<input type="range" id="phP" min="2" max="45" value="${ejemplo?9:12}"></label>
          <div class="ar-paint" style="margin:0"><span>Color</span>${swatches('arSw1')}</div>
        </div>
        <div class="ph-act"><button class="btn btn-acc" data-ar="save">📸 Guardar la foto</button>${navigator.canShare?'<button class="btn btn-glass" data-ar="share">Compartir</button>':''}<label class="btn btn-dark" style="cursor:pointer">Cambiar foto<input type="file" accept="image/*" id="arFile" hidden></label></div>
        ${ejemplo?'<p class="ar-note">Foto de ejemplo: Steffen Mokosch, CC BY-SA 4.0 (Wikimedia Commons).</p>':''}`,{wide:true});
      const img=$('#phImg');img.src=src;await img.decode().catch(()=>{});
      this.src=src;this.ar=img.naturalWidth/img.naturalHeight||1.5;
      await CarKit.libs();const T=DC3.THREE;
      const cv=$('#phCanvas');const R=this.renderer=new T.WebGLRenderer({canvas:cv,alpha:true,antialias:true,preserveDrawingBuffer:true});R.setClearColor(0,0);R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.05;R.setPixelRatio(Math.min(devicePixelRatio||1,2));
      this.scene=baseScene(R);this.cam=new T.PerspectiveCamera(36,this.ar,.1,200);
      const k=this.car=await makeCar();this.scene.add(k.model);$('#phLoad').remove();
      this.pos=new T.Vector3(0,0,0);
      const fit=()=>{const st=$('#phStage');if(!st||!this.renderer)return;st.style.width='';const maxW=Math.min(st.parentElement.clientWidth,innerHeight*.62*this.ar);st.style.width=maxW+'px';const w=maxW,h=w/this.ar;st.style.height=h+'px';R.setSize(w,h,false);this.draw();};
      this.fit=fit;new ResizeObserver(fit).observe($('#phStage'));
      /* posición inicial: en la parte baja de la foto */
      this.place(ejemplo?.02:0,ejemplo?-.42:-.35);fit();
      ['phS','phR','phP'].forEach(id=>$('#'+id).addEventListener('input',()=>this.draw()));fillAll($('#modal'));
      const st=$('#phStage');let drag=false,off=null;
      st.addEventListener('pointerdown',e=>{drag=true;st.setPointerCapture(e.pointerId);$('#phHint').style.opacity=0;const g=this.ground(e);off=g?this.pos.clone().sub(g):new T.Vector3();});
      st.addEventListener('pointermove',e=>{if(!drag)return;const g=this.ground(e);if(g){this.pos.copy(g.add(off));this.draw();}});
      st.addEventListener('pointerup',()=>drag=false);st.addEventListener('pointercancel',()=>drag=false);
      st.addEventListener('wheel',e=>{e.preventDefault();const s=$('#phS');s.value=clamp(+s.value-Math.sign(e.deltaY)*6,40,220);fillRange(s);this.draw();},{passive:false});
    },
    setCam(){const T=DC3.THREE;const pitch=+$('#phP').value*Math.PI/180;const d=11;this.cam.position.set(0,Math.sin(pitch)*d+.3,Math.cos(pitch)*d);this.cam.lookAt(0,.3,0);this.cam.aspect=this.ar;this.cam.updateProjectionMatrix();this.cam.updateMatrixWorld();},
    ground(e){const T=DC3.THREE;const r=$('#phStage').getBoundingClientRect();const v=new T.Vector2((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height*2-1));return this.ray(v);},
    ray(v){const T=DC3.THREE;this.setCam();const rc=new T.Raycaster();rc.setFromCamera(v,this.cam);const pt=new T.Vector3();return rc.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),0),pt)?pt:null;},
    place(x,y){const p=this.ray(new DC3.THREE.Vector2(x,y));if(p)this.pos.copy(p);},
    draw(){if(!this.car)return;this.setCam();const m=this.car.model;const s=+$('#phS').value/100;m.scale.setScalar(s);m.position.copy(this.pos);m.rotation.y=+$('#phR').value*Math.PI/180;this.renderer.render(this.scene,this.cam);},
    recolor(){this.car.body.color.set(PAINTS[paint][1]);this.draw();},
    async compose(){
      const img=$('#phImg');const W=Math.min(2000,img.naturalWidth),H=Math.round(W/this.ar);const R=this.renderer;const old=new DC3.THREE.Vector2();R.getSize(old);const pr=R.getPixelRatio();
      R.setPixelRatio(1);R.setSize(W,H,false);this.draw();
      const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');g.drawImage(img,0,0,W,H);g.drawImage(R.domElement,0,0,W,H);
      R.setPixelRatio(pr);R.setSize(old.x,old.y,false);this.draw();
      const s=Math.max(14,W/60);g.fillStyle='rgba(7,8,10,.62)';const label='DEMO-CAR · Mi próximo coche';g.font=`700 ${s}px Bahnschrift, "Segoe UI", sans-serif`;const tw=g.measureText(label).width;
      g.beginPath();g.roundRect?g.roundRect(s,H-s*3.1,tw+s*2.2,s*2.1,s):g.rect(s,H-s*3.1,tw+s*2.2,s*2.1);g.fill();g.fillStyle='#fff';g.fillText(label,s*2.1,H-s*1.65);g.fillStyle='#ff4b2b';g.fillRect(s*1.45,H-s*2.55,s*.32,s*.95);
      return new Promise(r=>c.toBlob(r,'image/jpeg',.9));},
    async save(){const b=await this.compose();const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='mi-proximo-coche.jpg';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},800);
      toast('📸 Foto guardada');lead('foto');},
    async share(){const b=await this.compose();const f=new File([b],'mi-proximo-coche.jpg',{type:'image/jpeg'});if(navigator.canShare&&navigator.canShare({files:[f]})){try{await navigator.share({files:[f],title:'Mi próximo coche',text:'Mira cómo queda en casa 😍'});lead('foto');}catch(e){}}else this.save();}
  };
  Bus.on('modal:closed',()=>Photo.dispose());
  let leadT=0;function lead(kind){if(Date.now()-leadT<20000)return;leadT=Date.now();
    boEvent({feed:{ico:'📸',t:kind==='ra'?'Un visitante ha aparcado el coche en su calle con la cámara (realidad aumentada)':'Un visitante se ha hecho una foto con el coche en su casa'},notif:{t:kind==='ra'?'Coche probado en realidad aumentada':'Foto con el coche en su casa',s:'Cliente muy interesado: escríbele si deja sus datos'},go:'inicio'});}

  /* ---------------- realidad aumentada en Android (WebXR) ---------------- */
  const XR={car:null,
    async start(){
      closeModal();await CarKit.libs();const T=DC3.THREE;
      const ov=document.createElement('div');ov.className='xr-ov';ov.innerHTML=`<div class="xr-top"><b id="xrMsg">Mueve el móvil despacio apuntando al suelo</b><button class="xr-x" id="xrX" aria-label="Salir">✕</button></div>
        <div class="xr-bot"><button class="xr-b" id="xrRot">⟲ Girar</button>${swatches('arSw2')}<button class="xr-b" id="xrShot" hidden>📸 Pulsa el botón de captura de tu móvil</button></div>`;
      document.body.appendChild(ov);ov.addEventListener('beforexrselect',e=>{if(e.target.closest('button'))e.preventDefault();});
      const R=new T.WebGLRenderer({antialias:true,alpha:true});R.setPixelRatio(devicePixelRatio);R.setSize(innerWidth,innerHeight);R.xr.enabled=true;R.toneMapping=T.ACESFilmicToneMapping;R.domElement.className='xr-canvas';document.body.appendChild(R.domElement);
      const scene=baseScene(R);const cam=new T.PerspectiveCamera(70,innerWidth/innerHeight,.01,40);
      const ret=new T.Mesh(new T.RingGeometry(.28,.34,40).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0xff6a3d}));ret.matrixAutoUpdate=false;ret.visible=false;scene.add(ret);
      const k=this.car=await makeCar();k.model.visible=false;scene.add(k.model);
      let session;try{session=await navigator.xr.requestSession('immersive-ar',{requiredFeatures:['hit-test'],optionalFeatures:['dom-overlay'],domOverlay:{root:ov}});}catch(e){ov.remove();R.domElement.remove();toast('No se pudo abrir la cámara: '+esc(e.message||e));return;}
      R.xr.setReferenceSpaceType('local');await R.xr.setSession(session);
      const vs=await session.requestReferenceSpace('viewer');const hts=await session.requestHitTestSource({space:vs});let placed=false;
      session.addEventListener('select',()=>{if(!ret.visible)return;k.model.position.setFromMatrixPosition(ret.matrix);if(!placed){const v=R.xr.getCamera().position;k.model.rotation.y=Math.atan2(v.x-k.model.position.x,v.z-k.model.position.z)+Math.PI*.75;}k.model.visible=true;placed=true;$('#xrMsg').textContent='¡Aparcado! Rodéalo, acércate o toca otro sitio para moverlo';$('#xrShot').hidden=false;lead('ra');});
      $('#xrRot').onclick=()=>{k.model.rotation.y+=Math.PI/4;};$('#xrX').onclick=()=>session.end();
      session.addEventListener('end',()=>{R.setAnimationLoop(null);hts.cancel?.();R.dispose();R.domElement.remove();ov.remove();this.car=null;});
      R.setAnimationLoop((t,frame)=>{if(frame){const res=frame.getHitTestResults(hts);if(res.length){const pose=res[0].getPose(R.xr.getReferenceSpace());ret.visible=true;ret.matrix.fromArray(pose.transform.matrix);if(!placed)$('#xrMsg').textContent='Toca la pantalla para aparcarlo aquí';}else ret.visible=false;}R.render(scene,cam);});
    }
  };

  /* ---------------- realidad aumentada en iPhone (Quick Look) ---------------- */
  async function quickLook(){
    toast('Preparando el coche para tu iPhone…',6000);
    try{const k=await CarKit.instance({color:PAINTS[paint][1],shadow:false});const T=k.T;
      k.model.getObjectByName('glass').material=new T.MeshStandardMaterial({color:0x101216,roughness:.05,metalness:.6,transparent:true,opacity:.55});
      const root=new T.Scene();root.add(k.model);
      const data=await new DC3.USDZExporter().parseAsync(root,{quickLookCompatible:true});
      const url=URL.createObjectURL(new Blob([data],{type:'model/vnd.usdz+zip'}));
      const a=document.createElement('a');a.rel='ar';a.href=url+'#allowsContentScaling=0';a.appendChild(document.createElement('img'));document.body.appendChild(a);a.click();setTimeout(()=>a.remove(),3000);lead('ra');
    }catch(e){console.error(e);toast('No se pudo preparar la realidad aumentada en este iPhone.');}
  }
  return {open,Photo};
})();
