/* ============ DEMO-CAR · coche real que gira y se pinta (fotos recortadas del Macan S) ============ */
'use strict';
const CarSpin=(()=>{
  const ORDER=['02','04','12','22','16','09'];          /* vuelta completa alrededor del coche */
  const NAMES={'02':'Frente','04':'Tres cuartos delantero','12':'Tres cuartos trasero','22':'Trasera','16':'Tres cuartos trasero','09':'Tres cuartos delantero'};
  /* luces de cada foto (coordenadas de la foto original 1024×768) */
  const LIGHTS={'02':[['h',300,350,58],['h',780,350,58]],'04':[['h',488,350,90],['h',152,324,40]],'09':[['h',580,368,92]],
    '12':[['r',668,352,250],['r',533,556,40]],'16':[['r',312,354,240],['r',420,557,40]],'22':[['r',540,346,290],['r',292,521,26],['r',792,521,26]]};
  const COLORS=[['Gris volcán (el suyo)',null,'#4a4d52'],['Blanco carrara','#e9e9e6'],['Negro intenso','#0e0f11'],['Rojo carmín','#a3101a'],['Azul genciana','#1e3f80'],['Verde montaña','#2b4a36'],['Plata dolomita','#b9bdc2'],['Naranja lava','#d8521d']];
  const RIMS=[['Bicolor original',null,'#c9cbce'],['Negro brillo','#1b1b1d'],['Bronce','#8a6a3c'],['Grafito','#4a4d53']];
  let P=null;
  const img=src=>new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=src;});
  const rgb=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
  function load(){
    return P||(P=loadScript('assets/lib/macan.js').then(async()=>{
      const D=window.DC_MACAN,W=D.w,H=D.h;const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d',{willReadFrequently:true});
      const out={};
      for(const v of D.views){
        const [im,mk]=await Promise.all([img(v.img),img(v.mask)]);
        g.clearRect(0,0,W,H);g.drawImage(im,0,0);const base=g.getImageData(0,0,W,H);
        g.clearRect(0,0,W,H);g.drawImage(mk,0,0);const m=g.getImageData(0,0,W,H).data;
        let n=0;for(let i=0;i<W*H;i++)if(m[i*4]>6||m[i*4+1]>6)n++;
        const idx=new Int32Array(n),pm=new Uint8Array(n),rm=new Uint8Array(n);let k=0;
        let x0=W,x1=0;const bd=base.data;
        for(let i=0;i<W*H;i++){if(m[i*4]>6||m[i*4+1]>6){idx[k]=i;pm[k]=m[i*4];rm[k]=m[i*4+1];k++;}if(bd[i*4+3]>60){const x=i%W;if(x<x0)x0=x;if(x>x1)x1=x;}}
        /* percentiles de luz de la carrocería: cada foto se normaliza igual */
        const Ls=[];for(let q=0;q<n;q+=5){if(pm[q]>200){const j=idx[q]*4;Ls.push(.299*bd[j]+.587*bd[j+1]+.114*bd[j+2]);}}Ls.sort((a,b)=>a-b);const pc=f=>Ls[Math.min(Ls.length-1,Math.floor(Ls.length*f))]||v.L0;
        out[v.id]={id:v.id,W,H,base:base.data,idx,pm,rm,L0:v.L0,P:[pc(.08),pc(.5),pc(.96)],map:v.map,im,x0,x1,cache:new Map()};
      }
      return out;
    }));
  }
  /* repinta una vista: color de carrocería y de llantas, conservando reflejos y sombras reales */
  function paint(v,col,rim){
    const key=(col||'-')+(rim||'-');if(v.cache.has(key))return v.cache.get(key);
    const c=document.createElement('canvas');c.width=v.W;c.height=v.H;const g=c.getContext('2d');
    if(!col&&!rim){g.drawImage(v.im,0,0);}
    else{
      const d=new Uint8ClampedArray(v.base);const L0=v.L0,top=255/L0;
      const C=col&&rgb(col),R=rim&&rgb(rim);
      const lt=C?(.299*C[0]+.587*C[1]+.114*C[2])/255:0,lo=.26+.5*lt;
      for(let k=0;k<v.idx.length;k++){
        const i=v.idx[k]*4,r=d[i],gg=d[i+1],b=d[i+2];const L=.299*r+.587*gg+.114*b;
        if(C&&v.pm[k]){const a=v.pm[k]/255;const [P1,P2,P3]=v.P;let dif,s;
          if(L<P2){let u=(L-P1)/(P2-P1);u=u<-.8?-.8:u;dif=u>=0?lo+(1-lo)*Math.pow(u,.85):lo*(1+u*.55);}
          else{const w=Math.min(1,(L-P2)/(P3-P2+1));dif=1+w*.14;}
          s=(L-P3)/(255-P3+1);s=s<0?0:s>1?1:s;s=s*s*(3-2*s)*.95;
          for(let j=0;j<3;j++){const base=C[j]*dif;const nv=base+(255-base)*s;d[i+j]=d[i+j]*(1-a)+nv*a;}}
        if(R&&v.rm[k]){const a=v.rm[k]/255;const t=Math.min(1.6,L/190);
          for(let j=0;j<3;j++){const nv=R[j]*t+(t>1?(255-R[j])*(t-1)*.5:0);d[i+j]=d[i+j]*(1-a)+nv*a;}}
      }
      g.putImageData(new ImageData(d,v.W,v.H),0,0);
    }
    if(v.cache.size>10)v.cache.delete(v.cache.keys().next().value);
    v.cache.set(key,c);return c;
  }
  /* coordenadas de la foto original → lienzo normalizado */
  const mapPt=(v,x,y)=>{const [s,x1,y1,ox,oy]=v.map;return [(x-x1)*s+ox,(y-y1)*s+oy];};

  /* ---------- visor que gira con el dedo ---------- */
  function mount(host,o={}){
    const opt=Object.assign({color:null,rim:null,mode:'estudio',auto:true,start:1,hot:[],reflection:true},o);
    host.classList.add('cs-host');
    host.insertAdjacentHTML('beforeend',`<canvas class="cs-cv" aria-label="Coche real: arrastra para girarlo"></canvas><div class="cs-hot"></div><div class="cs-load"><div class="spinner"></div><span>Cargando el coche…</span></div>`);
    const cv=$('.cs-cv',host),hot=$('.cs-hot',host),g=cv.getContext('2d');
    let V=null,pos=opt.start,target=opt.start,drag=null,alive=true,lastAuto=performance.now(),dirty=true,cw=0,ch=0,dpr=1,raf=0,vis=true;
    const layer=document.createElement('canvas'),lg=layer.getContext('2d');
    function size(){dpr=Math.min(devicePixelRatio||1,2);cw=host.clientWidth;ch=host.clientHeight;cv.width=Math.round(cw*dpr);cv.height=Math.round(ch*dpr);dirty=true;}
    const ro=new ResizeObserver(size);ro.observe(host);size();
    const io=new IntersectionObserver(es=>es.forEach(e=>{vis=e.isIntersecting;if(vis)dirty=true;}),{rootMargin:'200px'});io.observe(host);
    load().then(v=>{if(!alive)return;V=v;const l=$('.cs-load',host);l.style.opacity=0;setTimeout(()=>l.remove(),500);dirty=true;opt.onReady&&opt.onReady();}).catch(e=>{console.error(e);$('.cs-load span',host).textContent='No se pudo cargar el coche.';});
    const cacheMode=new Map();
    function lit(v){/* vista pintada + luz ambiente (atardecer / noche) */
      const p=paint(v,opt.color,opt.rim);if(opt.mode==='estudio')return p;
      const key=v.id+(opt.color||'-')+(opt.rim||'-')+opt.mode;if(cacheMode.has(key))return cacheMode.get(key);
      const c=document.createElement('canvas');c.width=v.W;c.height=v.H;const cg=c.getContext('2d');cg.drawImage(p,0,0);cg.globalCompositeOperation='source-atop';
      if(opt.mode==='noche'){cg.fillStyle='rgba(6,10,24,.66)';cg.fillRect(0,0,v.W,v.H);const gr=cg.createLinearGradient(0,0,0,v.H);gr.addColorStop(0,'rgba(70,110,200,.16)');gr.addColorStop(1,'rgba(0,0,0,0)');cg.fillStyle=gr;cg.fillRect(0,0,v.W,v.H);}
      else{const gr=cg.createLinearGradient(0,0,v.W,v.H*.4);gr.addColorStop(0,'rgba(255,150,70,.30)');gr.addColorStop(.6,'rgba(160,60,30,.22)');gr.addColorStop(1,'rgba(40,10,20,.42)');cg.fillStyle=gr;cg.fillRect(0,0,v.W,v.H);}
      if(cacheMode.size>14)cacheMode.delete(cacheMode.keys().next().value);cacheMode.set(key,c);return c;}
    const RF=new WeakMap();
    function refl(im){let r=RF.get(im);if(r)return r;const B=DC_MACAN.base,rh=Math.round(im.height*.3);r=document.createElement('canvas');r.width=im.width;r.height=rh;const x=r.getContext('2d');
      x.setTransform(1,0,0,-1,0,B);x.drawImage(im,0,0);x.setTransform(1,0,0,1,0,0);x.globalCompositeOperation='destination-in';const gr=x.createLinearGradient(0,0,0,rh);gr.addColorStop(0,'rgba(0,0,0,.9)');gr.addColorStop(.55,'rgba(0,0,0,.15)');gr.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=gr;x.fillRect(0,0,im.width,rh);RF.set(im,r);return r;}
    function geom(v){const sc=Math.min(cw/v.W*1.02,ch/v.H*1.08);const w=v.W*sc,h=v.H*sc;return {sc,x:(cw-w)/2,y:(ch-h)/2+ch*.02,w,h};}
    function drawView(v,alpha,dx,zoom){
      if(alpha<=.002)return;const G=geom(v);const z=zoom||1;const w=G.w*z,h=G.h*z,x=G.x+dx-(w-G.w)/2,y=G.y-(h-G.h)*.9;
      const base=y+DC_MACAN.base*G.sc*z;const L=v.x0*G.sc*z+x,R=v.x1*G.sc*z+x;
      g.save();g.globalAlpha=alpha;
      /* sombra de contacto */
      const sg=g.createRadialGradient(0,0,0,0,0,1);sg.addColorStop(0,`rgba(0,0,0,${opt.mode==='noche'?.75:.6})`);sg.addColorStop(.6,'rgba(0,0,0,.25)');sg.addColorStop(1,'rgba(0,0,0,0)');
      g.save();g.translate((L+R)/2,base-2*z);g.scale((R-L)*.56,h*.045);g.fillStyle=sg;g.beginPath();g.arc(0,0,1,0,Math.PI*2);g.fill();g.restore();
      const im=lit(v);
      /* reflejo en el suelo */
      if(opt.reflection){const r=refl(im);g.save();g.globalAlpha=alpha*(opt.mode==='noche'?.14:.22);g.drawImage(r,x,base,w,r.height*G.sc*z);g.restore();}
      g.drawImage(im,x,y,w,h);
      /* faros y pilotos encendidos de noche */
      if(opt.mode==='noche'||opt.lightsOn){g.globalCompositeOperation='lighter';
        (LIGHTS[v.id]||[]).forEach(([t,px,py,rx])=>{const [nx,ny]=mapPt(v,px,py);const X=x+nx*G.sc*z,Y=y+ny*G.sc*z,r=rx*v.map[0]*G.sc*z;
          const gr=g.createRadialGradient(X,Y,0,X,Y,r*1.4);if(t==='h'){gr.addColorStop(0,'rgba(240,248,255,.95)');gr.addColorStop(.3,'rgba(190,215,255,.45)');gr.addColorStop(1,'rgba(120,160,255,0)');}else{gr.addColorStop(0,'rgba(255,60,40,.9)');gr.addColorStop(.35,'rgba(255,10,0,.35)');gr.addColorStop(1,'rgba(255,0,0,0)');}
          g.save();g.translate(X,Y);g.scale(1,t==='h'?.45:.14);g.translate(-X,-Y);g.fillStyle=gr;g.beginPath();g.arc(X,Y,r*1.4,0,Math.PI*2);g.fill();g.restore();});}
      g.restore();
      return G;
    }
    function frame(t){
      raf=requestAnimationFrame(frame);if(!vis||!V)return;
      if(!drag&&opt.auto&&t-lastAuto>2600){target=Math.round(target)+1;lastAuto=t;}
      const prev=pos;pos+=(target-pos)*(drag?.5:.085);if(Math.abs(target-pos)<.001)pos=target;
      if(!dirty&&prev===pos&&opt.mode!=='noche')return;dirty=false;
      g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,cw,ch);
      const n=ORDER.length,i0=Math.floor(pos),f=pos-i0;const ea=f*f*(3-2*f);
      const a=V[ORDER[((i0%n)+n)%n]],b=V[ORDER[(((i0+1)%n)+n)%n]];
      const sh=cw*.035;
      drawView(a,1-ea,-ea*sh,1-ea*.02);drawView(b,ea,(1-ea)*sh,.98+ea*.02);
      const cur=ORDER[((Math.round(pos)%n)+n)%n];
      if(cur!==frame.last){frame.last=cur;opt.onView&&opt.onView(cur,NAMES[cur]);}
      placeHot(V[cur],Math.abs(pos-Math.round(pos))<.08);
    }
    raf=requestAnimationFrame(frame);
    function placeHot(v,show){
      const list=opt.hot.filter(h=>h.v===v.id);const key=v.id+show+cw+ch;if(placeHot.key===key)return;placeHot.key=key;
      if(!show||!list.length){hot.innerHTML='';return;}const G=geom(v);
      hot.innerHTML=list.map((h,i)=>{const [nx,ny]=mapPt(v,h.x,h.y);return `<button class="cs-hs" style="left:${(G.x+nx*G.sc).toFixed(1)}px;top:${(G.y+ny*G.sc).toFixed(1)}px" data-h="${opt.hot.indexOf(h)}" aria-label="${esc(h.t)}"><i>+</i><span><b>${esc(h.t)}</b>${h.d?`<small>${esc(h.d)}</small>`:''}</span></button>`;}).join('');
    }
    hot.addEventListener('click',e=>{const b=e.target.closest('.cs-hs');if(!b)return;const on=b.classList.contains('open');$$('.cs-hs',hot).forEach(x=>x.classList.remove('open'));if(!on)b.classList.add('open');lastAuto=performance.now()+6000;});
    /* arrastrar */
    cv.addEventListener('pointerdown',e=>{drag={x:e.clientX,p:pos,id:e.pointerId,moved:0};cv.setPointerCapture(e.pointerId);host.classList.add('cs-drag');opt.onDrag&&opt.onDrag();});
    cv.addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-drag.x;drag.moved=Math.max(drag.moved,Math.abs(dx));target=drag.p-dx/Math.max(120,cw*.16);});
    const up=()=>{if(!drag)return;target=Math.round(target);drag=null;lastAuto=performance.now()+3000;host.classList.remove('cs-drag');};
    cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
    cv.addEventListener('wheel',e=>{if(Math.abs(e.deltaX)>Math.abs(e.deltaY)){e.preventDefault();target=Math.round(target+Math.sign(e.deltaX));lastAuto=performance.now()+3000;}},{passive:false});
    host.tabIndex=0;host.addEventListener('keydown',e=>{if(e.key==='ArrowRight'){target=Math.round(target)+1;lastAuto=performance.now()+3000;}if(e.key==='ArrowLeft'){target=Math.round(target)-1;lastAuto=performance.now()+3000;}});
    return {
      set(o2){Object.assign(opt,o2);placeHot.key=null;dirty=true;},
      go(id){const n=ORDER.length,k=ORDER.indexOf(id);if(k<0)return;let d=((k-Math.round(target))%n+n)%n;if(d>n/2)d-=n;target=Math.round(target)+d;lastAuto=performance.now()+4000;},
      step(d){target=Math.round(target)+d;lastAuto=performance.now()+3000;},
      get view(){return ORDER[((Math.round(pos)%ORDER.length)+ORDER.length)%ORDER.length];},
      snapshot(bg){/* foto para descargar */
        const c=document.createElement('canvas');c.width=1600;c.height=1000;const x=c.getContext('2d');
        const gr=x.createRadialGradient(800,640,40,800,640,900);(bg||['#2a2e37','#07080a']).forEach((cc,i)=>gr.addColorStop(i,cc));x.fillStyle=gr;x.fillRect(0,0,1600,1000);
        const v=V[this.view],im=lit(v),sc=1500/v.W;x.drawImage(im,50,(1000-v.H*sc)/2+10,v.W*sc,v.H*sc);return c;},
      destroy(){alive=false;cancelAnimationFrame(raf);ro.disconnect();io.disconnect();host.innerHTML='';host.classList.remove('cs-host');}
    };
  }
  return {load,paint,mount,mapPt,ORDER,NAMES,COLORS,RIMS,LIGHTS};
})();
