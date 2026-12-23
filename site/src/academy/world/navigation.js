// x, terrace height, z, radius, camera aim above the terrace, camera distance
export const islands = [
  [-21,.52,16,4.4,.19,16.6], [0,.76,18.5,5,1.02,15.8], [21,3.2,16,5,1.53,14],
  [22,5,-4,4.9,1.66,15.9], [0,.35,-2,3.1,1,12.5], [-22,2.45,-4,5.6,1.16,13.7],
  [-20,8.4,-22,4.25,3.1,18], [9,10.4,-23,6.35,2.49,19.75],
];

// The guardian hovers in front of the landing, clear of the water wheel,
// moored ferry and eaves. The HUD, navigation and encounters share this anchor.
export const landings=islands.map(([x,y,z,r],i)=>({
  x:x+[-1.25,-1.45,.34,0,.2,0,0,0][i],
  y:y+.82,
  z:z+r*.83+1.58,
}));
export const reach=2.45;
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const range=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export const angleDelta=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
function lift(d,inner,outer){
  const u=clamp((outer-d)/(outer-inner),0,1);
  return u*u*(3-2*u);
}

// A smooth flight surface over the terraces and the ridges behind them.
// Stay low in front of the guardian and ascend automatically over roofs.
export function altitude(x,z){
  let y=1.14;
  for(let i=0;i<islands.length;i++){
    const [ix,h,iz,r]=islands[i],g=landings[i];
    const apron=lift(Math.hypot(x-g.x,Math.max(0,Math.abs(z-g.z-2.6)-3)),3.7,14);
    const mount=lift(Math.hypot(x-ix,Math.max(0,Math.abs(z-iz+r*.72)-r*.72)),r*.77,r+9);
    const roof=lift(Math.hypot((x-ix)*.86,Math.max(0,Math.abs(z-iz+r*.46)-r*.46)),.2,g.z-iz);
    const crest=i<3?0:lift(Math.hypot((x-ix)*.71,z-iz+r+3.4),2,10);
    const ledge=Math.max(apron,mount)*h;
    y=Math.max(y,.84+ledge+Math.max(roof*[4,5,4.3,6,3.4,5.7,8.8,8][i],crest*(i===4?1:6.5)));
  }
  return y;
}

export function spawn(index,save){
  const g=landings[index];
  const resume=save?.index===index;
  const x=resume?save.x:g.x+.18,z=resume?save.z:g.z+6.7;
  return {index,x,z,y:altitude(x,z),yaw:resume?save.yaw:.27,face:resume?save.face:0,
    speed:0,turn:0,distance:Math.hypot(x-g.x,z-g.z),
    blocked:Math.hypot(x-g.x,z-g.z)<reach+.9,encounter:false};
}

// X is right and Z is backwards in screen space. A diagonal input or a
// slower renderer must never make a sword fly faster or skip an encounter.
export function advance(p,dx,dz,seconds,waypoint){
  if(p.encounter)return;
  const dt=clamp(seconds,0,.15),steps=Math.ceil(dt*60);
  const c=Math.cos(p.yaw),s=Math.sin(p.yaw);
  const length=Math.max(1,Math.hypot(dx,dz));
  const mx=(dx*c+dz*s)/length,mz=(dz*c-dx*s)/length;
  for(let j=0;j<steps;j++){
    const h=dt/steps;
    let vx=mx,vz=mz;
    if(waypoint){
      const d=Math.max(.64,range(p,waypoint));
      vx=(waypoint.x-p.x)/d;vz=(waypoint.z-p.z)/d;
    }
    const speed=Math.hypot(vx,vz);
    p.speed+=(speed-p.speed)*(1-Math.exp(-h*13));
    let delta=0;
    if(speed>.005){
      delta=angleDelta(p.face,Math.atan2(-vx,-vz));
      p.face+=delta*(1-Math.exp(-h*13));
      p.x=clamp(p.x+vx*7.4*h,-33,33);
      p.z=clamp(p.z+vz*7.4*h,-30,34);
      p.y=altitude(p.x,p.z);
    }
    p.turn+=(clamp(delta,-1,1)-p.turn)*(1-Math.exp(-h*11));
    p.distance=range(p,landings[p.index]);
    for(let i=0;i<landings.length;i++){
      const d=range(p,landings[i]);
      if(d+.6<p.distance){
        p.index=i;p.distance=d;p.blocked=false;
      }
    }
    if(p.distance>reach+.9)p.blocked=false;
    if(!p.blocked&&speed>.005&&p.distance<=reach){
      p.encounter=true;
      return;
    }
  }
}
