import {
  AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, DepthTexture, LinearFilter, Matrix4,
  MeshDepthMaterial, OrthographicCamera,
  Mesh, PerspectiveCamera, PlaneGeometry, Points, PointsMaterial, Scene,
  SphereGeometry, Vector3, WebGLRenderer, WebGLRenderTarget,
} from 'three';
import {riverModels} from '../riverModels.js';
import {foliageAtlas} from '../riverFoliage.js';
import {createWash} from '../riverInk.js';
import {buildIslands, islands, randomSeed} from './archipelago.js';
import {mountainInk} from './mountainInk.js';

const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
const mix=(x,y,k)=>x+(y-x)*k;
const point=(x,y,z)=>new Vector3(x,y,z);

function sprite(){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=64;
  const c=canvas.getContext('2d');
  const g=c.createRadialGradient(32,32,0,32,32,32);
  g.addColorStop(0,'#fff8d6');g.addColorStop(.076,'#ffeeb3f0');
  g.addColorStop(.22,'#ffe79475');g.addColorStop(1,'#ff913600');
  c.fillStyle=g;c.fillRect(0,0,64,64);
  return new CanvasTexture(canvas);
}
function glowPoints(scene,lights,map,size){
  const geo=new BufferGeometry();
  geo.setAttribute('position',new BufferAttribute(new Float32Array(lights.flat()),3));
  const material=new PointsMaterial({size,map,transparent:true,depthWrite:false,blending:AdditiveBlending});
  const motes=new Points(geo,material);
  motes.frustumCulled=false;
  scene.add(motes);
  return motes;
}

export async function prepareFlight(){
  const models=await riverModels();
  return (canvas,project,failed,painted)=>createFlight(canvas,models,project,failed,painted);
}

// Create a private context only on request. The river tour shares the decoded
// Blender buffers but never this scene's camera, textures or frame loop.
function createFlight(canvas,models,project,failed,painted){
  const renderer=new WebGLRenderer({canvas,antialias:true,powerPreference:'low-power',alpha:false});
  const compact=canvas.clientWidth<640 || matchMedia('(pointer: coarse)').matches;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const scene=new Scene(),camera=new PerspectiveCamera(37,1,.22,435);
  const reflection=new PerspectiveCamera(), mirror=new WebGLRenderTarget(8,8,{minFilter:LinearFilter});
  const shadowSide=compact?1024:2048;
  const shadow=new WebGLRenderTarget(shadowSide,shadowSide);
  shadow.depthTexture=new DepthTexture(shadowSide,shadowSide);
  const values={
    lightDepth:{value:shadow.depthTexture},sunMatrix:{value:new Matrix4()},texel:{value:1/shadowSide},
    time:{value:0},hour:{value:0},closeUp:{value:0},paper:{value:createWash(randomSeed(5421))},
    leaves:{value:foliageAtlas(randomSeed(624),compact)},mirror:{value:mirror.texture},
    reflected:{value:new Matrix4()},hasMirror:{value:0},
  };
  const materials=mountainInk(values);
  const {lights,wisps,animate}=buildIslands(scene,models,materials,compact);
  // One sun pass for the entire archipelago. The wheel and branches move,
  // but their combined canopy shadows are stable at this viewing distance.
  const sun=new OrthographicCamera(-42,42,42,-42,1,158);
  sun.position.set(-43,68,-18);sun.lookAt(0,0,0);sun.updateMatrixWorld();
  values.sunMatrix.value.multiplyMatrices(sun.projectionMatrix,sun.matrixWorldInverse);
  scene.overrideMaterial=new MeshDepthMaterial();
  wisps.visible=false;
  renderer.setRenderTarget(shadow);
  renderer.render(scene,sun);
  renderer.setRenderTarget(null);
  wisps.visible=true;
  scene.overrideMaterial.dispose();
  scene.overrideMaterial=null;
  const sky=new Mesh(new SphereGeometry(310,32,16),materials.sky);
  sky.renderOrder=-1;
  const sea=new Mesh(new PlaneGeometry(350,350),materials.water);
  sea.rotation.x=-Math.PI/2;
  scene.add(sky,sea);
  const star=sprite(), lamps=glowPoints(scene,lights,star,1.58);
  const dust=Array.from({length:compact?42:91},()=>[0,0,0]);
  const motes=glowPoints(scene,dust,star,.168);
  // Beacons trace the seven crossings just above the island terraces.
  const trail=[];
  for(let i=1;i<islands.length;i++){
    const [x,y,z]=islands[i-1],[dx,dy,dz]=islands[i];
    const n=22;
    for(let j=0;j<n;j++){
      const u=j/n,arch=Math.sin(u*Math.PI);
      trail.push([mix(x,dx,u)-arch*(dz-z)*.16,mix(y,dy,u)+arch*2.6+.8,mix(z,dz,u)+arch*(dx-x)*.18]);
    }
  }
  const way=glowPoints(scene,trail,star,2.1);
  way.material.opacity=.85;
  const focus=point(0,0,0),look=point(0,0,0);
  let index=0,near=false,goal=0,initial=true,angle=0,scale=1,frames=0;
  let previous=0,elapsed=0,scheduled,visible=true,dead=false,busy=0;
  let travel=1,fromAim,fromEye,fromFov,fromNear,originX=null,originAngle;
  const dest=point(0,0,0),eye=point(0,0,0);
  let fov=37;
  function pose(){
    if(near) {
      const [x,y,z,,aim,distance]=islands[index];
      dest.set(x,y+aim,z);
      const drift=reduced.matches?0:Math.sin(elapsed*.163)*.18;
      const yaw=angle+drift+.27;
      const pitch=[.158,.184,.215,.188,.185,.18,.201,.245][index];
      eye.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch))
        .multiplyScalar(distance*Math.max(1,1.28/camera.aspect)).add(dest);
      fov=37;
    } else {
      dest.set(0,6.1,-2);
      eye.set(0,66,96);
      fov=2*Math.atan(Math.max(25,35.6/camera.aspect)/eye.distanceTo(dest))*180/Math.PI;
    }
  }
  function setCamera(dt){
    pose();
    if(reduced.matches||initial) travel=1;
    travel=Math.min(1,travel+dt/1.28);
    const k=travel*travel*(3-2*travel);
    if(travel===1){
      camera.position.copy(eye);
      focus.copy(dest);
      camera.fov=fov;
      values.closeUp.value=Number(near);
    } else {
      focus.lerpVectors(fromAim,dest,k);
      camera.position.lerpVectors(fromEye,eye,k);
      camera.position.y+=Math.sin(k*Math.PI)*8;
      camera.fov=mix(fromFov,fov,k);
      values.closeUp.value=mix(fromNear,Number(near),k);
    }
    camera.lookAt(focus);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    sky.position.copy(camera.position);
    if(!near) {
      islands.forEach(([x,y,z],i)=>{
        look.set(x,y+.15,z+1.6).project(camera);
        project(i,clamp(50+50*look.x,14,86),clamp(53-50*look.y,17,88));
      });
    }
  }
  function resize(){
    if(dead) return;
    const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight);
    const density=Math.min(devicePixelRatio,compact?1.48:1.65,Math.sqrt((compact?360000:1120000)/(w*h)))*scale;
    renderer.setSize(Math.round(w*density),Math.round(h*density),false);
    camera.aspect=w/h;
    if(!compact)mirror.setSize(Math.round(w*.52),Math.round(h*.52));
    wake();
  }
  function draw(t){
    scheduled=null;
    if(dead||!visible||document.hidden) return;
    if(!reduced.matches && previous && t-previous<1000/(compact?24:32)-1){
      wake();
      return;
    }
    const dt=previous?Math.min(.18,(t-previous)/1000):.033;
    previous=t;
    if(!reduced.matches)elapsed+=dt;
    setCamera(dt);
    const hour=values.hour;
    hour.value=initial||reduced.matches?goal:mix(hour.value,goal,Math.min(1,4*dt));
    values.time.value=elapsed;
    animate(elapsed);
    lamps.material.opacity=.82+.31*hour.value;
    const [x,y,z]=islands[index], dots=motes.geometry.attributes.position;
    for(let j=0;j<dots.count;j++){
      const a=j*5.964+elapsed*.085,r=1.5+4*Math.abs(Math.sin(j*1.83));
      dots.setXYZ(j,x+Math.cos(a)*r,y+.35+(j*5.26+elapsed*.22)%4.5,z+Math.sin(a)*r);
    }
    dots.needsUpdate=true;
    motes.visible=near;way.visible=!near;
    const reflect=!compact&&scale>.74&&near;
    values.hasMirror.value=reflect?1:0;
    if(reflect && (frames%2===0||reduced.matches||initial||travel<1)){
      // Reproject the previous half-resolution reflection on alternate frames.
      reflection.copy(camera);
      reflection.position.y=-camera.position.y;
      reflection.up.set(0,-1,0);
      reflection.lookAt(focus.x,-focus.y,focus.z);
      reflection.updateMatrixWorld();
      values.reflected.value.multiplyMatrices(reflection.projectionMatrix,reflection.matrixWorldInverse);
      sea.visible=wisps.visible=false;
      renderer.setRenderTarget(mirror);
      renderer.render(scene,reflection);
      renderer.setRenderTarget(null);
      sea.visible=wisps.visible=true;
    }
    renderer.render(scene,camera);
    if(initial){
      canvas.dataset.ready='true';
      painted();
    }
    initial=false;
    frames++;
    // Avoid sustained software-renderer or thermal load on constrained GPUs.
    if(dt>.066 && !reduced.matches) busy++; else busy=Math.max(0,busy-1);
    if(busy>=9 && scale===1){ scale=.7;resize(); }
    if(!reduced.matches) wake();
  }
  function wake(){
    if(!dead && visible && !document.hidden && scheduled==null){
      scheduled=requestAnimationFrame(t=>{try{draw(t);}catch{failed();}});
    }
  }
  function steer(e){
    if(!near||e.pointerId!==originX?.id) return;
    angle=clamp(originAngle-(e.clientX-originX.x)*.008,-1.49,1.05);
    wake();
  }
  function begin(e){
    if(!near||!e.isPrimary)return;
    originX={id:e.pointerId,x:e.clientX};originAngle=angle;
    canvas.setPointerCapture(e.pointerId);
  }
  function end(){originX=null;}
  function resume(){previous=0;wake();}
  const observer=new ResizeObserver(resize);
  const onscreen=new IntersectionObserver(([e])=>{visible=e.isIntersecting;resume();});
  observer.observe(canvas);onscreen.observe(canvas);
  const listeners=[[canvas,'pointerdown',begin],[canvas,'pointermove',steer],
    [canvas,'lostpointercapture',end],[canvas,'webglcontextlost',failed],
    [document,'visibilitychange',resume],[reduced,'change',resume]];
  listeners.forEach(([el,event,fn])=>el.addEventListener(event,fn));
  resize();
  return {
    set(active,close,hour){
      goal=hour;
      if(index!==active||near!==close) {
        travel=0;
        fromEye=camera.position.clone();fromAim=focus.clone();
        fromFov=camera.fov;fromNear=values.closeUp.value;
        angle=0;index=active;near=close;
      }
      wake();
    },
    dispose(){
      dead=true;
      cancelAnimationFrame(scheduled);
      observer.disconnect();onscreen.disconnect();
      listeners.forEach(([el,event,fn])=>el.removeEventListener(event,fn));
      const resources=new Set([mirror,shadow,star,values.leaves.value,values.paper.value]);
      scene.traverse(o=>{
        if(o.geometry)resources.add(o.geometry);
        if(o.material)resources.add(o.material);
        if(o.isInstancedMesh) o.dispose();
      });
      resources.forEach(r=>r?.dispose());
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
