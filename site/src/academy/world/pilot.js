import {Vector3} from 'three';
import {advance,angleDelta,landings,spawn} from './navigation.js';

// Keep motion in the render loop. React only handles changes of realm and
// entering a battle, never an individual key repeat or rendered frame.
export function pilot(canvas,camera,events,wake){
  const panel=canvas.closest('.wd-stage');
  const held=new Set();
  const point=new Vector3(),target=new Vector3();
  let player,drag,waypoint,seek=false,active=false,x=0,z=0;
  let lastDistance,mark,compass,arrival,journey=0;
  const keyMap={KeyW:[0,-1],KeyA:[-1,0],KeyS:[0,1],KeyD:[1,0],
    ArrowUp:[0,-1],ArrowLeft:[-1,0],ArrowDown:[0,1],ArrowRight:[1,0]};
  function cancelPath(){
    seek=false;
    waypoint=null;
    panel.removeAttribute('data-seeking');
  }
  function stop(){
    held.clear();
    drag=null;x=z=0;
    cancelPath();
    panel.style.removeProperty('--stick-x');
    panel.style.removeProperty('--stick-y');
  }
  function available(){
    return active&&!player.encounter&&!document.hidden&&!document.querySelector('dialog[open]');
  }
  function keydown(e){
    if(e.defaultPrevented || e.altKey || e.metaKey || e.ctrlKey || !available())return;
    if(e.target!==document.body && e.target!==canvas && !panel.contains(e.target))return;
    if(e.target.closest?.('input,select,textarea,[contenteditable=true]'))return;
    if(e.code==='Escape'){stop();wake();return;}
    if(!Object.hasOwn(keyMap,e.code))return;
    const box=canvas.getBoundingClientRect();
    if(box.bottom<100||box.top>innerHeight-90)return;
    e.preventDefault();
    if(e.repeat)return;
    cancelPath();
    held.add(e.code);wake();
  }
  function keyup(e){held.delete(e.code);}
  function press(e){
    if(!available()||!e.isPrimary||e.button!==0)return;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw:player.yaw,moved:false};
    canvas.setPointerCapture(e.pointerId);
  }
  function steer(e){
    if(!available()||drag?.id!==e.pointerId)return;
    if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>6)drag.moved=true;
    if(drag.moved){
      cancelPath();
      player.yaw=drag.yaw-(e.clientX-drag.x)*.009;
      wake();
    }
  }
  function release(e){
    if(!available() || e.pointerId!==drag?.id)return;
    const tap=!drag.moved;
    drag=null;
    if(!tap)return;
    const rect=canvas.getBoundingClientRect();
    point.set((e.clientX-rect.left)*2/rect.width-1,1-(e.clientY-rect.top)*2/rect.height,.5);
    const g=landings[player.index];
    target.set(g.x,g.y+1,g.z).project(camera);
    if(target.z<1&&Math.hypot((point.x-target.x)*rect.width,(point.y-target.y)*rect.height)<Math.max(75,.26*rect.height)){
      approach();return;
    }
    // Intersect the horizontal plane at the current flight height. A tap
    // on the sky goes a short distance toward the horizon instead.
    point.unproject(camera).sub(camera.position).normalize();
    const step=Math.min(32,(camera.position.y-player.y)/Math.max(.05,-point.y));
    point.multiplyScalar(step).add(camera.position);
    cancelPath();
    waypoint={x:Math.min(33,Math.max(-33,point.x)),z:Math.min(34,Math.max(-30,point.z))};
    wake();
  }
  function releaseDrag(){drag=null;}
  function engage(){
    stop();
    player.encounter=true;
    events.meet(player.index);
  }
  function approach(){
    if(!available())return;
    if(player.blocked){engage();return;}
    if(seek){cancelPath();return;}
    stop();
    seek=true;waypoint=landings[player.index];
    panel.dataset.seeking='true';
    wake();
  }
  const listeners=[[window,'keydown',keydown],[window,'keyup',keyup],[window,'blur',stop],
    [canvas,'pointerdown',press],[canvas,'pointermove',steer],[canvas,'pointerup',release],
    [canvas,'lostpointercapture',releaseDrag]];
  listeners.forEach(([el,name,fn])=>el.addEventListener(name,fn));
  function hud(){
    if(!mark?.isConnected){
      mark=panel.querySelector('.wd-target');
      compass=panel.querySelector('.wd-compass');
      arrival=panel.querySelector('.wd-distance');
      lastDistance=null;
    }
    if(!mark||!compass||!arrival)return;
    const p=player, g=landings[p.index];
    target.set(g.x,g.y+2.3,g.z).project(camera);
    const left=50+target.x*50,top=50-target.y*50;
    mark.hidden=target.z>=1||left<13||left>87||top<19||top>90;
    if(!mark.hidden) mark.style.transform='translate(-50%,-100%) translate('+Math.round(left*.01*canvas.clientWidth)+'px,'+Math.round(top*.01*canvas.clientHeight)+'px)';
    compass.style.transform='translate(-50%,-50%) translate('+((p.x+33)*100/66).toFixed(2)+'cqw,'+((p.z+30)*100/64).toFixed(2)+'cqh) rotate('+-p.yaw+'rad)';
    const distance=Math.ceil(p.distance);
    if(distance!==lastDistance){
      arrival.textContent=distance+' 丈';lastDistance=distance;
    }
    if(panel.dataset.close!==String(p.blocked))panel.dataset.close=String(p.blocked);
  }
  return {
    set(index,enabled){
      if(!player||player.index!==index){
        stop();
        player=spawn(index,events.save.current);
      }
      active=enabled;
      if(!enabled)stop();
      return player;
    },
    update(dt,reduced){
      if(!active||player.encounter)return player;
      let dx=x,dz=z;
      for(const key of held){
        dx+=keyMap[key][0];dz+=keyMap[key][1];
      }
      const p=player,old=p.index;
      if(seek){
        const yaw=Math.atan2(p.x-waypoint.x,p.z-waypoint.z);
        p.yaw+=angleDelta(p.yaw,yaw)*(reduced?1:Math.min(1,6*dt));
      }
      advance(p,dx,dz,dt,waypoint);
      if(waypoint&&Math.hypot(waypoint.x-p.x,waypoint.z-p.z)<.09)cancelPath();
      journey+=p.speed*dt;
      if(journey>.08&&!panel.hasAttribute('data-flown'))panel.dataset.flown='true';
      events.save.current=p;
      if(old!==p.index)events.select(p.index);
      if(p.encounter)engage();
      return p;
    },
    hud,stop,approach,
    moving:()=>active&&!player.encounter&&(held.size||x||z||waypoint||player.speed>.012),
    stick(dx,dz){
      if(!active)return;
      x=dx;z=dz;
      if(dx||dz)cancelPath();
      wake();
    },
    dispose(){
      stop();
      listeners.forEach(([el,name,fn])=>el.removeEventListener(name,fn));
    },
  };
}
