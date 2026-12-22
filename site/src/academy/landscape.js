import {
  DoubleSide, Mesh, MeshBasicMaterial, PerspectiveCamera, RingGeometry, Scene,
  ShaderMaterial, Vector3, WebGLRenderer,
} from 'three';
import {landmarks,width,height} from './landmarks.js';
import {mapModels} from './voyage.js';

// Invert the resting camera projection. The painting is a static backdrop, not
// a texture to deform. Near and far geometry move by different amounts.
const focal=1350;
const world=(x,y,depth)=>new Vector3(
  (x-width/2)*depth/focal,(height/2-y)*depth/focal,-depth
);
export function createLandscape(art,canvas,context,onReady,fail){
  const scene=new Scene();
  const camera=new PerspectiveCamera(360/Math.PI*Math.atan(height/(2*focal)),width/height,10,4000);
  const renderer=new WebGLRenderer({canvas,context,alpha:true,antialias:true});
  renderer.setClearColor(0,0);
  const ink=new ShaderMaterial({
    side:DoubleSide,
    vertexShader:`
      attribute vec3 pigment;
      varying vec3 ink;
      void main(){
        ink=pigment;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 ink;
      void main(){
        gl_FragColor=vec4(mix(ink,vec3(.95,.90,.76),.27),1.);
      }`
  });
  const {kiosk,skiff}=mapModels(ink);
  kiosk.position.copy(world(811,502,1750));
  kiosk.rotation.y=.51;
  kiosk.scale.setScalar(24);
  skiff.scale.setScalar(12);
  const mooring=world(1117,574,1610);
  scene.add(kiosk,skiff);
  const rings=Array.from({length:5},(_,i)=>{
    const wake=new Mesh(new RingGeometry(.965,1,72),new MeshBasicMaterial({
      color:0xfff5ce,transparent:true,depthWrite:false,side:DoubleSide,
    }));
    wake.rotation.x=-Math.PI/2;
    scene.add(wake);
    return wake;
  });
  const projected=landmarks.map(([x,y,d],i)=>({
    x,y,position:world(x,y,d),screen:new Vector3(),
    sign:art.querySelector('.sign-'+(i+1)),thread:art.querySelectorAll('.moving-thread')[i]
  }));
  let scale=1,px=0,py=0,tx=0,ty=0,dirty=true;
  function project(){
    camera.position.set(px,py,0);
    camera.lookAt(0,0,-1450);
    camera.updateMatrixWorld();
    for(const {x,y,position,screen,sign,thread} of projected){
      screen.copy(position).project(camera);
      const dx=(screen.x+1)*width/2-x,dy=(1-screen.y)*height/2-y;
      thread.setAttribute('transform','translate('+dx+' '+dy+')');
      sign.style.setProperty('--dx',dx*scale+'px');
      sign.style.setProperty('--dy',dy*scale+'px');
    }
  }
  const stage=art.parentElement;
  function pointer(e){
    if(e.pointerType!=='mouse')return;
    const box=stage.getBoundingClientRect();
    tx=((e.clientX-box.left)/box.width-.5)*21;
    ty=(.5-(e.clientY-box.top)/box.height)*13;
    dirty=true;
  }
  function center(){tx=ty=0;dirty=true;}
  let frame=0,prev=0,time=0,paused=false,covered=false,dead=false;
  let samples=0,healthy=0,ready=false,slow=0,highlight=0;
  const stop=()=>{cancelAnimationFrame(frame);frame=0;prev=0;};
  function schedule(){
    if(!frame&&!dead&&!paused&&!covered&&!document.hidden)frame=requestAnimationFrame(loop);
  }
  function sync(){
    stop();
    schedule();
  }
  function loop(now){
    frame=0;
    if(dead||paused||covered||document.hidden)return;
    const ms=prev?now-prev:0;
    // Check cadence *with* the real geometry before exposing the canvas.
    if(ready&&prev&&ms<32){schedule();return;}
    if(!ready&&prev){
      samples++;
      if(ms<58)healthy++;
      if(samples===12){
        if(healthy<9){fail();return;}
        ready=true;
        onReady();
      }
    }
    if(ready){
      slow=ms>105?slow+1:Math.max(0,slow-1);
      if(slow>=12){fail();return;}
    }
    prev=now;
    time+=Math.min(ms,60)/1000;
    if(dirty){
      px+=(tx-px)*.135;
      py+=(ty-py)*.135;
      dirty=Math.abs(tx-px)+Math.abs(ty-py)>.025;
      project();
    }
    skiff.position.copy(mooring);
    skiff.position.x+=Math.sin(time*.19)*28;
    skiff.position.y+=.73*Math.sin(time*1.73);
    skiff.position.z+=Math.sin(time*.19)*14;
    skiff.rotation.set(.023*Math.sin(time*1.2),1.18+.1*Math.sin(time*.3),.035*Math.sin(time*1.62));
    rings.forEach((ring,i)=>{
      const phase=(time*.32+i*.41)%1;
      const near=i>1;
      const radius=near?51+phase*66:21+phase*33;
      if(near)ring.position.set(4,-211,-1030);
      else ring.position.copy(skiff.position);
      ring.scale.set(radius,radius*.68,1);
      ring.material.opacity=(highlight===1 ? .76 : .46)*Math.sin(Math.PI*phase);
    });
    try{renderer.render(scene,camera);}catch{fail();return;}
    schedule();
  }
  function resize(){
    const w=art.clientWidth;
    scale=w/width;
    const pixels=Math.min(2001,Math.max(1,Math.round(w*Math.min(devicePixelRatio||1,1.45))));
    renderer.setSize(pixels,Math.max(1,Math.round(pixels*height/width)),false);
    dirty=true;
    schedule();
  }
  const observer=new ResizeObserver(resize);
  observer.observe(art);
  document.addEventListener('visibilitychange',sync);
  stage.addEventListener('pointermove',pointer,{passive:true});
  stage.addEventListener('pointerleave',center);
  canvas.addEventListener('webglcontextlost',fail);
  art.querySelector('.river-canvas').appendChild(canvas);
  resize();
  return {
    highlight(id){highlight=id;},
    pause(value){paused=value;sync();},
    cover(value){covered=value;sync();},
    dispose(){
      if(dead)return;
      dead=true;
      stop();
      observer.disconnect();
      document.removeEventListener('visibilitychange',sync);
      stage.removeEventListener('pointermove',pointer);
      stage.removeEventListener('pointerleave',center);
      canvas.removeEventListener('webglcontextlost',fail);
      for(const {thread,sign} of projected){
        thread.removeAttribute('transform');
        sign.style.removeProperty('--dx');
        sign.style.removeProperty('--dy');
      }
      canvas.remove();
      scene.traverse(m=>m.geometry?.dispose());
      rings.forEach(m=>m.material.dispose());
      ink.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    }
  };
}
