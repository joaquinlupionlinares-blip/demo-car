/* ============ DEMO-CAR · «Ponlo en tu puerta»: el coche real en tu foto o en tu cámara ============ */
'use strict';
const ARDoor=(()=>{
  const COLS=CarSpin.COLORS;let paint=0,vw='04';
  const VIEWS=[['04','Tres cuartos'],['09','Del otro lado'],['02','De frente'],['12','Por detrás'],['22','Trasera']];
  const secure=window.isSecureContext;
  const coarse=matchMedia('(pointer:coarse)').matches;
  const camOK=!!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia)&&secure;
  const published=/^https:/.test(location.protocol);
  const swatches=id=>`<div class="ar-sw" id="${id}">${COLS.map((c,i)=>`<button style="background:${c[1]||c[2]}" data-p="${i}" class="${i===paint?'on':''}" title="${c[0]}" aria-label="${c[0]}"></button>`).join('')}</div>`;

  /* ---------------- ventana de entrada ---------------- */
  function open(){
    Comp.dispose();
    openModal(`<span class="kicker">Coche real · Porsche Macan S</span><h2 style="font-size:clamp(28px,4vw,40px)">Ponlo en la puerta de tu casa</h2>
      <p class="mut" style="margin:6px 0 20px;font-size:15.5px">Es el coche de verdad, recortado de sus fotos. Colócalo en tu entrada, elige el color y hazte la foto.</p>
      <div class="ar-opts">
        <div class="ar-opt"><div class="ar-ico">📱</div><h3>Con la cámara</h3>
          ${camOK?`<p>Apunta a tu calle o tu garaje, coloca el coche con el dedo y dispara.</p><button class="btn btn-acc" data-ar="cam">Abrir la cámara</button>${!coarse&&published?`<div class="ar-qr"><canvas id="arQr"></canvas><small>o escanéalo con el móvil</small></div>`:''}`
          :`<p>${secure?'Este navegador no deja usar la cámara.':'La cámara funciona cuando la demo está publicada en internet (https).'}</p><button class="btn btn-dark" data-ar="foto">Usa una foto mientras tanto →</button>`}</div>
        <div class="ar-opt"><div class="ar-ico">🏡</div><h3>En una foto de tu casa</h3><p>Sube una foto de tu entrada o tu garaje y colócalo encima. Funciona en cualquier ordenador.</p>
          <label class="btn btn-acc" style="cursor:pointer">Subir mi foto<input type="file" accept="image/*" id="arFile" hidden></label>
          <button class="btn btn-glass" data-ar="ejemplo">Usar una foto de ejemplo</button></div>
      </div>
      <p class="ar-note">En la web real, cada coche del stock se recorta igual de sus fotos en unos minutos.</p>`,{wide:true});
    if(camOK&&!coarse&&published)loadScript('assets/lib/qr.js').then(()=>DCQR.toCanvas($('#arQr'),location.href.split('#')[0]+'#ar',{width:150,margin:1,color:{dark:'#0b0b0d',light:'#ffffff'}})).catch(()=>{});
  }
  document.addEventListener('click',e=>{
    const sw=e.target.closest('.ar-sw button');if(sw){paint=+sw.dataset.p;$$('.ar-sw button').forEach(b=>b.classList.toggle('on',+b.dataset.p===paint));Comp.redraw();return;}
    const vb=e.target.closest('[data-arv]');if(vb){vw=vb.dataset.arv;$$('[data-arv]').forEach(b=>b.classList.toggle('on',b===vb));Comp.redraw();return;}
    const a=e.target.closest('[data-ar]');if(!a)return;const v=a.dataset.ar;
    if(v==='cam')Comp.open({cam:true});else if(v==='ejemplo')loadScript('assets/lib/ejemplo.js').then(()=>Comp.open({src:DC_EJEMPLO,ejemplo:true}));else if(v==='foto')$('#arFile')?.click();
    else if(v==='save')Comp.save();else if(v==='share')Comp.share();else if(v==='other')open();else if(v==='flip'){Comp.flip=!Comp.flip;Comp.redraw();}
  });
  document.addEventListener('change',e=>{if(e.target.id!=='arFile')return;const f=e.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>Comp.open({src:r.result});r.readAsDataURL(f);});
  ACT['ar-open']=()=>open();
  if(/#ar$/.test(location.hash))setTimeout(open,900);

  /* ---------------- compositor: foto o cámara + coche real ---------------- */
  const Comp={V:null,stream:null,flip:false,pos:{x:.5,y:.86},
    dispose(){if(this.stream){this.stream.getTracks().forEach(t=>t.stop());this.stream=null;}this.ro&&this.ro.disconnect();this.ro=null;this.on=false;},
    async open(o){
      this.dispose();this.cam=!!o.cam;this.flip=false;this.pos=o.ejemplo?{x:.47,y:.9}:{x:.5,y:.88};vw='04';
      openModal(`<div class="ph-head"><div><span class="kicker">${this.cam?'Tu cámara':'Tu foto'}</span><h2 style="font-size:28px">Aparca el coche en tu casa</h2></div><button class="btn btn-dark btn-sm" data-ar="other">← Otra opción</button></div>
        <div class="ph-stage" id="phStage">${this.cam?'<video id="phVid" playsinline muted autoplay></video>':'<img id="phImg" alt="Tu foto">'}<canvas id="phCanvas"></canvas><div class="ph-hint" id="phHint">Arrastra el coche para moverlo${coarse?' · pellizca para cambiar el tamaño':''}</div><div class="ph-load" id="phLoad"><div class="spinner"></div></div></div>
        <div class="ph-views">${VIEWS.map(([id,t])=>`<button data-arv="${id}" class="${id===vw?'on':''}">${t}</button>`).join('')}<button data-ar="flip">⇋ Voltear</button></div>
        <div class="ph-ctl">
          <label>Tamaño<input type="range" id="phS" min="20" max="140" value="${o.ejemplo?66:60}"></label>
          <label>Luz<input type="range" id="phB" min="55" max="125" value="${o.ejemplo?96:100}"></label>
          <div class="ar-paint" style="margin:0"><span>Color</span>${swatches('arSw1')}</div>
        </div>
        <div class="ph-act"><button class="btn btn-acc" data-ar="save">📸 ${this.cam?'Hacer la foto':'Guardar la foto'}</button>${navigator.canShare?'<button class="btn btn-glass" data-ar="share">Compartir</button>':''}${this.cam?'':'<label class="btn btn-dark" style="cursor:pointer">Cambiar foto<input type="file" accept="image/*" id="arFile" hidden></label>'}</div>
        ${o.ejemplo?'<p class="ar-note">Foto de ejemplo: Steffen Mokosch, CC BY-SA 4.0 (Wikimedia Commons).</p>':''}`,{wide:true});
      try{
        if(this.cam){this.stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1920},height:{ideal:1080}},audio:false});const v=$('#phVid');v.srcObject=this.stream;await v.play().catch(()=>{});await new Promise(r=>v.videoWidth?r():v.onloadedmetadata=r);this.media=v;this.ar=v.videoWidth/v.videoHeight;}
        else{const img=$('#phImg');img.src=o.src;await img.decode().catch(()=>{});this.media=img;this.ar=img.naturalWidth/img.naturalHeight||1.5;}
      }catch(e){$('#phLoad').innerHTML='<p style="padding:20px;text-align:center">No se pudo abrir la cámara. Prueba con una foto.</p>';return;}
      this.V=await CarSpin.load();this.on=true;$('#phLoad')?.remove();
      const st=$('#phStage');
      const fit=()=>{if(!this.on||!st.isConnected)return;st.style.width='';const maxW=Math.min(st.parentElement.clientWidth,innerHeight*.6*this.ar);st.style.width=maxW+'px';st.style.height=maxW/this.ar+'px';const cv=$('#phCanvas'),d=Math.min(devicePixelRatio||1,2);cv.width=Math.round(maxW*d);cv.height=Math.round(maxW/this.ar*d);this.redraw();};
      this.ro=new ResizeObserver(fit);this.ro.observe(st);fit();
      ['phS','phB'].forEach(id=>$('#'+id).addEventListener('input',()=>this.redraw()));fillAll($('#modal'));
      /* mover y pellizcar */
      const pts=new Map();let start=null;
      st.addEventListener('pointerdown',e=>{st.setPointerCapture(e.pointerId);pts.set(e.pointerId,{x:e.clientX,y:e.clientY});$('#phHint').style.opacity=0;start={pos:{...this.pos},s:+$('#phS').value,pts:new Map(pts)};});
      st.addEventListener('pointermove',e=>{if(!pts.has(e.pointerId)||!start)return;pts.set(e.pointerId,{x:e.clientX,y:e.clientY});const r=st.getBoundingClientRect();
        if(pts.size===1){const p0=start.pts.get(e.pointerId);if(!p0)return;this.pos.x=clamp(start.pos.x+(e.clientX-p0.x)/r.width,0,1);this.pos.y=clamp(start.pos.y+(e.clientY-p0.y)/r.height,.1,1.1);}
        else if(pts.size===2&&start.pts.size===2){const [a,b]=[...pts.values()],[a0,b0]=[...start.pts.values()];const d=Math.hypot(a.x-b.x,a.y-b.y),d0=Math.hypot(a0.x-b0.x,a0.y-b0.y)||1;const s=$('#phS');s.value=clamp(start.s*d/d0,20,140);fillRange(s);}
        this.redraw();});
      const up=e=>{pts.delete(e.pointerId);start=pts.size?{pos:{...this.pos},s:+$('#phS').value,pts:new Map(pts)}:null;};
      st.addEventListener('pointerup',up);st.addEventListener('pointercancel',up);
      st.addEventListener('wheel',e=>{e.preventDefault();const s=$('#phS');s.value=clamp(+s.value-Math.sign(e.deltaY)*4,20,140);fillRange(s);this.redraw();},{passive:false});
    },
    /* dibuja el coche (y su sombra) en un lienzo de W×H */
    car(g,W,H){
      const v=this.V[vw];const im=CarSpin.paint(v,COLS[paint][1],null);
      const carW=W*(+$('#phS').value/100);const sc=carW/(v.x1-v.x0);const dw=v.W*sc,dh=v.H*sc;
      const bx=this.pos.x*W,by=this.pos.y*H;const x=bx-((v.x0+v.x1)/2)*sc,y=by-DC_MACAN.base*sc;
      /* sombra de contacto */
      g.save();const sg=g.createRadialGradient(0,0,0,0,0,1);sg.addColorStop(0,'rgba(0,0,0,.55)');sg.addColorStop(.55,'rgba(0,0,0,.28)');sg.addColorStop(1,'rgba(0,0,0,0)');
      g.translate(bx,by-dh*.012);g.scale(carW*.6,dh*.07);g.fillStyle=sg;g.beginPath();g.arc(0,0,1,0,Math.PI*2);g.fill();g.restore();
      g.save();g.filter=`brightness(${+$('#phB').value/100})`;
      if(this.flip){g.translate(bx*2,0);g.scale(-1,1);}
      g.drawImage(im,x,y,dw,dh);g.restore();
    },
    redraw(){if(!this.on||!this.V)return;const cv=$('#phCanvas');if(!cv)return;const g=cv.getContext('2d');g.clearRect(0,0,cv.width,cv.height);this.car(g,cv.width,cv.height);},
    async compose(){
      const m=this.media;const nw=this.cam?m.videoWidth:m.naturalWidth;const W=Math.min(2000,nw),H=Math.round(W/this.ar);
      const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');g.drawImage(m,0,0,W,H);this.car(g,W,H);
      const s=Math.max(14,W/60);g.fillStyle='rgba(7,8,10,.62)';const label='DEMO-CAR · Mi próximo coche';g.font=`700 ${s}px Bahnschrift, "Segoe UI", sans-serif`;const tw=g.measureText(label).width;
      g.beginPath();g.roundRect?g.roundRect(s,H-s*3.1,tw+s*2.2,s*2.1,s):g.rect(s,H-s*3.1,tw+s*2.2,s*2.1);g.fill();g.fillStyle='#fff';g.fillText(label,s*2.1,H-s*1.65);g.fillStyle='#ff4b2b';g.fillRect(s*1.45,H-s*2.55,s*.32,s*.95);
      return new Promise(r=>c.toBlob(r,'image/jpeg',.9));},
    async save(){if(!this.on)return;const b=await this.compose();const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='mi-proximo-coche.jpg';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},800);
      const f=document.createElement('div');f.className='sr-flash';$('#phStage').appendChild(f);setTimeout(()=>f.remove(),600);toast('📸 Foto guardada');lead(this.cam?'cam':'foto');},
    async share(){if(!this.on)return;const b=await this.compose();const f=new File([b],'mi-proximo-coche.jpg',{type:'image/jpeg'});if(navigator.canShare&&navigator.canShare({files:[f]})){try{await navigator.share({files:[f],title:'Mi próximo coche',text:'Mira cómo queda en casa 😍'});lead('foto');}catch(e){}}else this.save();}
  };
  Bus.on('modal:closed',()=>Comp.dispose());
  let leadT=0;function lead(kind){if(Date.now()-leadT<20000)return;leadT=Date.now();
    boEvent({feed:{ico:'📸',t:kind==='cam'?'Un visitante ha aparcado el Macan en su calle con la cámara':'Un visitante se ha hecho una foto con el Macan en su casa'},notif:{t:kind==='cam'?'Coche probado con la cámara':'Foto con el coche en su casa',s:'Cliente muy interesado: escríbele si deja sus datos'},go:'inicio'});}
  return {open,Comp};
})();
