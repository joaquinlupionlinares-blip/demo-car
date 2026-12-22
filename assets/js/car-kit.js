/* ============ DEMO-CAR · coche 3D compartido (portada, foto y realidad aumentada) ============ */
'use strict';
const CarKit=(()=>{
  let baseP=null;
  const PAINTS=[['Rosso Corsa','#b5121b'],['Nero Daytona','#08090b'],['Bianco Avus','#e9eaec'],['Blu Pozzi','#1a3a8c'],['Grigio Titanio','#5f636b'],['Giallo Modena','#f2b705']];
  function libs(){return loadScript('assets/lib/three-bundle.js').then(()=>loadScript('assets/lib/car3d.js'));}
  /* lee el modelo una sola vez y lo deja preparado (interior oscuro, sin escudos de marca) */
  function base(){
    return baseP||(baseP=libs().then(async()=>{
      const T=DC3.THREE;const loader=new DC3.GLTFLoader();loader.setMeshoptDecoder(DC3.MeshoptDecoder);
      const b64=DC_CAR.glb.slice(DC_CAR.glb.indexOf(',')+1);const bin=atob(b64);const buf=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)buf[i]=bin.charCodeAt(i);
      await DC3.MeshoptDecoder.ready;
      const gltf=await new Promise((res,rej)=>loader.parse(buf.buffer,'',res,rej));
      const m=gltf.scene.children[0];
      const INT={Leather:[0x2a1d17,.55],Leather_red:[0x5a1612,.5],Interior_light:[0x2c2c30,.7],Interior_dark:[0x141416,.6],Carpet:[0x18181b,.9],plastic_gray:[0x2a2b2f,.6]};const seen=new Map();
      m.traverse(o=>{if(!o.isMesh||!o.material)return;const d=INT[o.material.name];if(d){if(!seen.has(o.material)){const x=o.material.clone();x.color.set(d[0]);x.roughness=d[1];x.metalness=0;seen.set(o.material,x);}o.material=seen.get(o.material);}
        if(/Yellow/i.test(o.material.name)){if(!seen.has(o.material)){const x=o.material.clone();x.color.set(0x1a1a1e);x.map=null;x.metalness=.8;x.roughness=.3;seen.set(o.material,x);}o.material=seen.get(o.material);}});
      const yt=m.getObjectByName('yellow_trim');if(yt)yt.visible=false;
      /* fuera emblemas y letras de la marca: caballo delantero y trasero, letras de atrás y firmas laterales */
      const BOX=[[0,.289,-2.198,.045,.06,.025],[.002,.84,2.189,.055,.065,.035],[0,.948,1.923,.125,.014,.022],[.925,.371,.92,.014,.018,.09],[-.925,.371,.92,.014,.018,.09]];
      m.updateMatrixWorld(true);const v=new T.Vector3();
      ['chrome','interior_dark'].forEach(n=>{const o=m.getObjectByName(n);if(!o||!o.geometry)return;const g=o.geometry,P=g.attributes.position;let I=g.index?g.index.array:null;const cnt=I?I.length:P.count;const keep=[];
        const inBox=i=>{v.fromBufferAttribute(P,i).applyMatrix4(o.matrixWorld);return v;};
        for(let t=0;t<cnt;t+=3){const a=I?I[t]:t,b=I?I[t+1]:t+1,c=I?I[t+2]:t+2;const pa=inBox(a).clone(),pb=inBox(b).clone(),pc=inBox(c);const cy=(pa.y+pb.y+pc.y)/3,cz=(pa.z+pb.z+pc.z)/3,cx=(pa.x+pb.x+pc.x)/3;
          if(!BOX.some(B=>Math.abs(cx-B[0])<B[3]&&Math.abs(cy-B[1])<B[4]&&Math.abs(cz-B[2])<B[5]))keep.push(a,b,c);}
        g.setIndex(keep);});
      m.traverse(o=>{if(o.isMesh&&o.material&&o.material.name==='Tires'){if(!seen.has(o.material)){const x=o.material.clone();x.color.set(0x161618);x.roughness=.88;x.metalness=0;seen.set(o.material,x);}o.material=seen.get(o.material);}});
      const ao=await new Promise(r=>new T.TextureLoader().load(DC_CAR.ao,r,undefined,()=>r(null)));
      return {T,model:m,ao};
    }));
  }
  /* una copia independiente: su propia pintura, llantas, luces y sombra */
  async function instance({color='#b5121b',rim='#c9cbce',shadow=true}={}){
    const {T,model,ao}=await base();
    const m=model.clone(true);
    const body=new T.MeshPhysicalMaterial({color,metalness:1,roughness:.4,clearcoat:1,clearcoatRoughness:.03});
    const details=new T.MeshStandardMaterial({color:rim,metalness:1,roughness:.25});
    const glass=new T.MeshPhysicalMaterial({color:0xffffff,metalness:.25,roughness:0,transmission:1});
    m.getObjectByName('body').material=body;
    ['rim_fl','rim_fr','rim_rr','rim_rl','trim'].forEach(n=>{const o=m.getObjectByName(n);if(o)o.material=details;});
    const gl=m.getObjectByName('glass');if(gl)gl.material=glass;
    const front=[],rear=[];const cl=new Map();
    m.traverse(o=>{if(!o.isMesh||!o.material)return;const n=o.material.name||'';if(/Projector|LED/i.test(n)){if(!cl.has(o.material))cl.set(o.material,o.material.clone());o.material=cl.get(o.material);if(!front.includes(o.material))front.push(o.material);}
      else if(/Taillight/i.test(n)){if(!cl.has(o.material))cl.set(o.material,o.material.clone());o.material=cl.get(o.material);if(!rear.includes(o.material))rear.push(o.material);}});
    const wheels=['wheel_fl','wheel_fr','wheel_rl','wheel_rr'].map(n=>m.getObjectByName(n)).filter(Boolean);
    let sh=null;if(shadow&&ao){sh=new T.Mesh(new T.PlaneGeometry(.655*4,1.3*4),new T.MeshBasicMaterial({map:ao,blending:T.MultiplyBlending,toneMapped:false,transparent:true,premultipliedAlpha:true,depthWrite:false}));sh.rotation.x=-Math.PI/2;sh.position.y=.002;sh.renderOrder=2;m.add(sh);}
    m.updateMatrixWorld(true);
    const a=new T.Vector3(),b=new T.Vector3();const fl=m.getObjectByName('wheel_fl'),rl=m.getObjectByName('wheel_rl');if(fl&&rl){fl.getWorldPosition(a);rl.getWorldPosition(b);}
    const fz=Math.sign(a.z-b.z)||-1;
    /* luces: 0 apagadas, 1 encendidas */
    function lights(f,r=f){front.forEach(x=>{x.emissive=x.emissive||new T.Color();x.emissive.set(0xfff4e0);x.emissiveIntensity=f*6;});rear.forEach(x=>{x.emissive=x.emissive||new T.Color();x.emissive.set(0xff1a10);x.emissiveIntensity=r*3;});}
    lights(0);
    return {T,model:m,body,details,glass,wheels,shadow:sh,fz,lights,lamps:front.concat(rear)};
  }
  return {base,instance,libs,PAINTS};
})();
