/* ============ DEMO-CAR · portada «Garaje a oscuras» con el coche real ============ */
'use strict';
const Garage=(()=>{
  const sec=$('#top'),sticky=$('#gxSticky'),frame=$('#gxFrame');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let state='dark',visible=true,p=0,last=0,auto=0,shake=0,rev=0,blipDone=false;
  const ptr={tx:.15,ty:-.1,cx:.15,cy:-.1,has:false};
  const clamp01=v=>Math.max(0,Math.min(1,v));
  const smooth=(a,b,v)=>{const t=clamp01((v-a)/(b-a));return t*t*(3-2*t);};

  /* ---- las fotos reales: vista, tramo del scroll, encuadre y luces (coordenadas de la foto 1024×768) ---- */
  const V=[
    {id:'04',a:0,   b:.2, z:[1,1.07], x:[0,-.02], L:[['h',488,350,92,34],['h',152,324,40,18]]},
    {id:'12',a:.2,  b:.36,z:[1.04,1.1],x:[.02,-.01],L:[['r',668,352,250,12],['r',533,556,44,6]]},
    {id:'22',a:.36, b:.52,z:[1.06,1.12],x:[0,0],  L:[['r',540,346,290,13],['r',292,521,26,5],['r',792,521,26,5]]},
    {id:'16',a:.52, b:.68,z:[1.04,1.1],x:[-.02,.01],L:[['r',312,354,240,12],['r',420,557,46,6]]},
    {id:'09',a:.68, b:.84,z:[1.02,1.09],x:[0,.02],L:[['h',580,368,96,36]]},
    {id:'02',a:.84, b:1.01,z:[1,1.1],x:[0,0],   L:[['h',300,350,50,34],['h',780,350,50,34]]}];
  const frameL=$('#gxFrameL');
  frame.innerHTML=V.map((v,i)=>`<div class="gx-view"><img src="assets/fotos/macan-${v.id}.jpg" alt="${i?'':'Porsche Macan S real de nuestro stock'}" decoding="async"></div>`).join('');
  frameL.innerHTML=V.map(v=>`<div class="gx-view">${v.L.map(([t,x,y,rx,ry])=>`<i class="gx-l ${t}" style="left:${(x/10.24).toFixed(2)}%;top:${(y/7.68).toFixed(2)}%;width:${(rx*2/10.24).toFixed(2)}%;height:${(ry*2/7.68).toFixed(2)}%"></i>`).join('')}</div>`).join('');
  const views=$$('.gx-view',frame),viewsL=$$('.gx-view',frameL);

  /* ---------------- sonido del garaje ---------------- */
  const A={ctx:null,master:null,on:true,bufs:null,loop:null,loopG:null,humG:null,amb:null};
  function unlock(){
    if(A.ctx){if(A.ctx.state==='suspended')A.ctx.resume();return;}
    const C=window.AudioContext||window.webkitAudioContext;if(!C)return;
    const ctx=A.ctx=new C();A.master=ctx.createGain();A.master.gain.value=A.on?1:0;A.master.connect(ctx.destination);
    A.echo=ctx.createDelay(1);A.echo.delayTime.value=.19;const fb=ctx.createGain();fb.gain.value=.38;const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=2400;
    A.echo.connect(lp);lp.connect(fb);fb.connect(A.echo);lp.connect(A.master);
    const len=ctx.sampleRate*2,nb=ctx.createBuffer(1,len,ctx.sampleRate),d=nb.getChannelData(0);let l=0;for(let i=0;i<len;i++){const w=Math.random()*2-1;l=(l+.02*w)/1.02;d[i]=l*3.2;}
    const ns=ctx.createBufferSource();ns.buffer=nb;ns.loop=true;const nf=ctx.createBiquadFilter();nf.type='lowpass';nf.frequency.value=220;A.amb=ctx.createGain();A.amb.gain.value=.5;ns.connect(nf);nf.connect(A.amb);A.amb.connect(A.master);ns.start();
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

  /* ---------------- encendido ---------------- */
  const ign={t0:0,bar:[],silent:false};
  function ignite(silent){
    if(state!=='dark')return;state='igniting';
    const S=A.ctx&&A.bufs&&!silent;if(S)engineStart();
    sticky.classList.add('igniting');$('#gxIntro').classList.add('out');$('#gxIgnite').classList.add('done');
    ign.t0=performance.now();ign.silent=silent;
    if(!reduce&&!silent)setTimeout(()=>{shake=1;},S?420:0);
    [0,1,2].forEach(i=>setTimeout(()=>{ign.bar[i]=performance.now();clack(0,1+i*.08);hum(.35);},(silent?250:1100)+i*(silent?160:380)));
    setTimeout(()=>{state='on';sticky.classList.add('on');sticky.classList.remove('igniting');$('#gxRev').hidden=false;Bus.emit('garaje:on');},silent?900:2600);
    try{localStorage.setItem('democar-garaje','1');}catch(e){}
  }

  let W=0,H=0;
  function layout(){W=sticky.clientWidth;H=sticky.clientHeight;}
  new ResizeObserver(layout).observe(sticky);layout();

  /* ---------------- bucle ---------------- */
  function loop(t){
    requestAnimationFrame(loop);
    if(!visible)return;
    const dt=Math.min(.05,(t-last)/1000||.016);last=t;
    const r=sec.getBoundingClientRect();const span=r.height-innerHeight;p=reduce||span<=0?0:clamp01(-r.top/span);
    if(state==='dark'&&p>.03)ignite(!A.ctx);
    const now=performance.now(),since=ign.t0?now-ign.t0:-1;
    /* luces del techo: tres golpes de fluorescente */
    const barK=ign.bar.map(b=>b?smooth(0,320,now-b):0);const room=(barK[0]||0)*.35+(barK[1]||0)*.3+(barK[2]||0)*.35;
    let flick=0;if(state==='dark'){flick=(Math.sin(t*.0021)>.985||Math.random()<.004)?1:0;if(A.humG)hum(flick?.18:.025,.01);}
    const headOn=since<0?0:smooth(ign.silent?0:380,ign.silent?300:520,since);
    const flash=since>380&&since<900?1-(since-380)/520:0;
    /* encuadre: coche a la derecha del texto al principio, centrado al bajar */
    const port=W/H<1;const lit=ign.t0?smooth(0,1600,since):0;const off=(1-smooth(.02,.16,p))*lit;
    let fw,fh,cx,cy;
    if(port){fw=W*1.16*(1+.08*(1-off)*lit);fh=fw*.75;cx=W*.5;cy=H*(.42-.12*off);}
    else{fw=Math.min(W*.74,H*1.26)*(1+.2*(1-off)*lit+(1-lit)*.12);fh=fw*.75;cx=W*(.5+.15*off);cy=H*.55;}
    /* vista activa y zoom lento */
    let ox=0,oz=1;
    views.forEach((el,i)=>{const v=V[i];const o=i===0?1-smooth(v.b-.035,v.b+.005,p):smooth(v.a-.035,v.a+.005,p)*(i===V.length-1?1:1-smooth(v.b-.035,v.b+.005,p));
      el.style.opacity=viewsL[i].style.opacity=o.toFixed(3);el.style.visibility=viewsL[i].style.visibility=o<.002?'hidden':'visible';
      if(o>.5){const k=clamp01((p-v.a)/(v.b-v.a));oz=v.z[0]+(v.z[1]-v.z[0])*k;ox=v.x[0]+(v.x[1]-v.x[0])*k;}});
    const fin=smooth(.9,1,p);oz*=1+fin*.06;
    const sh=shake>0?shake*6:0;if(shake>0)shake=Math.max(0,shake-dt*1.6);
    const rs=rev>.02?rev*2.2:0;
    const jx=(Math.random()-.5)*(sh+rs),jy=(Math.random()-.5)*(sh+rs);
    const tf=`translate(${(cx-fw/2+ox*fw+jx).toFixed(1)}px,${(cy-fh/2+jy).toFixed(1)}px) scale(${oz.toFixed(4)})`;
    [frame,frameL].forEach(f=>{f.style.width=fw.toFixed(1)+'px';f.style.height=fh.toFixed(1)+'px';f.style.transform=tf;});
    /* brillo de la nave */
    const dark=1-(state==='on'?1:smooth(1300,2600,Math.max(0,since)));
    sticky.style.setProperty('--dark',dark.toFixed(3));
    sticky.style.setProperty('--room',Math.max(room,flick*.18).toFixed(3));
    sticky.style.setProperty('--head',(headOn*(1+rev*.5)).toFixed(3));
    sticky.style.setProperty('--glare',flash.toFixed(3));
    sticky.style.setProperty('--fin',fin.toFixed(3));
    /* linterna */
    if(!ptr.has){auto+=dt;ptr.tx=Math.sin(auto*.55)*.55+.1;ptr.ty=Math.sin(auto*.8)*.18-.05;}
    ptr.cx+=(ptr.tx-ptr.cx)*Math.min(1,dt*7);ptr.cy+=(ptr.ty-ptr.cy)*Math.min(1,dt*7);
    sticky.style.setProperty('--lx',((ptr.cx+1)/2*100).toFixed(2)+'%');sticky.style.setProperty('--ly',((1-ptr.cy)/2*100).toFixed(2)+'%');
    /* destellos de los faros en las vistas de frente */
    const fl=$('#gxFlare');const fv=p<.17?0:p>.86?5:-1;
    if(fv>=0&&headOn>0){const v=V[fv];const sr=sticky.getBoundingClientRect(),fr=frame.getBoundingClientRect();
      v.L.slice(0,2).forEach(([tp,x,y],i)=>{const el=fl.children[i];
        const px=fr.left-sr.left+x/1024*fr.width,py=fr.top-sr.top+y/768*fr.height;
        const o=fv===0?headOn*(.3+flash*1.6)*(i?.45:1):headOn*(.2+fin*1.3);
        el.style.opacity=o.toFixed(3);el.style.transform=`translate(${px.toFixed(1)}px,${py.toFixed(1)}px) translate(-50%,-50%) scale(${(.6+flash+fin*1.2+rev*.4).toFixed(2)})`;});
    }else[...fl.children].forEach(el=>el.style.opacity=0);
    /* acelerador */
    if(A.loop)A.loop.playbackRate.setTargetAtTime(1+rev*.95,A.ctx.currentTime,.08);
    rev+=((revHold?1:0)-rev)*Math.min(1,dt*(revHold?2.2:3.5));
    if(p>.9&&!blipDone&&state==='on'){blipDone=true;blip();}if(p<.8)blipDone=false;
    /* rótulos */
    $$('.gx-cap',sticky).forEach(c=>{const a=+c.dataset.a,b=+c.dataset.b;const o=smooth(a,a+.04,p)*(1-smooth(b-.04,b,p));c.style.opacity=o.toFixed(3);c.style.transform=`translateY(${((1-o)*24).toFixed(1)}px)`;});
    const hp=smooth(.02,.11,p).toFixed(3);$('#gxCopy').style.setProperty('--hp',hp);sticky.style.setProperty('--hp',hp);
    $('#gxScroll').style.opacity=state==='on'?(1-smooth(.01,.06,p)).toFixed(2):0;
    $('#gxRev').style.opacity=(Math.min(1,since>0?(since-2400)/700:0)*(1-smooth(.04,.1,p))).toFixed(2);$('#gxRev').style.pointerEvents=p>.08?'none':'';
  }

  /* ---------------- interacción ---------------- */
  sticky.addEventListener('pointermove',e=>{const r=sticky.getBoundingClientRect();ptr.has=true;ptr.tx=(e.clientX-r.left)/r.width*2-1;ptr.ty=-((e.clientY-r.top)/r.height*2-1);});
  sticky.addEventListener('pointerleave',()=>{ptr.has=false;});
  ['pointerdown','keydown','touchstart'].forEach(ev=>document.addEventListener(ev,()=>{if(visible&&document.body.classList.contains('mode-web'))unlock();},{passive:true}));
  let gyro=false;function onOri(e){if(e.gamma==null)return;gyro=true;ptr.has=true;ptr.tx=Math.max(-1,Math.min(1,e.gamma/28));ptr.ty=Math.max(-1,Math.min(1,(45-e.beta)/30));}
  if(matchMedia('(pointer:coarse)').matches&&window.DeviceOrientationEvent){if(typeof DeviceOrientationEvent.requestPermission==='function')sticky.addEventListener('click',()=>{if(!gyro)DeviceOrientationEvent.requestPermission().then(s=>{if(s==='granted')addEventListener('deviceorientation',onOri);}).catch(()=>{});},{once:true});else addEventListener('deviceorientation',onOri);}
  const ig=$('#gxIgnite');let hold=null;
  function holdStart(e){if(state!=='dark')return;e&&e.preventDefault();unlock();const t0=performance.now();ig.classList.add('hold');
    const step=()=>{const k=Math.min(1,(performance.now()-t0)/1100);ig.style.setProperty('--k',k);if(k>=1){hold=null;ig.classList.remove('hold');loadEngine().then(()=>ignite(false));return;}hold=requestAnimationFrame(step);};hold=requestAnimationFrame(step);}
  function holdEnd(){if(hold){cancelAnimationFrame(hold);hold=null;ig.classList.remove('hold');ig.style.setProperty('--k',0);}}
  ig.addEventListener('pointerdown',holdStart);['pointerup','pointerleave','pointercancel'].forEach(ev=>ig.addEventListener(ev,holdEnd));
  ig.addEventListener('keydown',e=>{if((e.key===' '||e.key==='Enter')&&!e.repeat)holdStart(e);});ig.addEventListener('keyup',holdEnd);
  ig.addEventListener('contextmenu',e=>e.preventDefault());
  let revHold=false;const rv=$('#gxRev');
  rv.addEventListener('pointerdown',e=>{e.preventDefault();unlock();revHold=true;rv.classList.add('press');});
  ['pointerup','pointerleave','pointercancel'].forEach(ev=>rv.addEventListener(ev,()=>{revHold=false;rv.classList.remove('press');}));
  rv.addEventListener('keydown',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();revHold=true;rv.classList.add('press');}});rv.addEventListener('keyup',()=>{revHold=false;rv.classList.remove('press');});
  rv.addEventListener('contextmenu',e=>e.preventDefault());
  $('#gxSkip').onclick=()=>{unlock();loadEngine().then(()=>ignite(!A.bufs));};
  $('#gxSound').onclick=()=>{if(!A.ctx){unlock();return;}A.on=!A.on;$('#gxSound').textContent=A.on?'🔊 Sonido':'🔇 Sonido';setVisAudio();};
  new IntersectionObserver(es=>es.forEach(e=>{visible=e.isIntersecting&&document.body.classList.contains('mode-web');setVisAudio();}),{threshold:0}).observe(sec);
  Bus.on('bo:show',()=>{visible=false;setVisAudio();});Bus.on('web:show',()=>{const r=sec.getBoundingClientRect();visible=r.bottom>0;setVisAudio();});
  setTimeout(()=>{$('#gxIgnite').hidden=false;$('#gxIgnite').classList.add('in');},reduce?0:1600);
  /* arranque: cuando la primera foto está lista */
  const first=$('img',views[0]);
  const go=()=>{sticky.classList.add('ready');requestAnimationFrame(loop);if(reduce)ignite(true);};
  if(first.complete&&first.naturalWidth)go();else{first.onload=go;first.onerror=()=>{sticky.classList.add('static','on');state='on';Bus.emit('garaje:on');};}
  return {ignite:()=>ignite(false),get state(){return state;}};
})();
