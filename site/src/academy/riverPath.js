// One unit of progress per completed lesson. Previewing a time never modifies
// the grades that decide which lanterns are actually lit.
export function riverTime(light,grades){
  const completed=grades?.filter(grade=>grade===2).length??0;
  return ({dawn:0,sunset:.56,night:1})[light]??completed/6;
}

const viewpoints=[
  {yaw:-.12, height:0}, {yaw:.115, height:.4}, {yaw:-.14, height:.29},
  {yaw:.025, height:0}, {yaw:.144, height:1}, {yaw:.127, height:1},
];
export const span=38;
export const easing=t=>t*t*(3-2*t);
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=t=>easing(Math.min(1,Math.max(0,t)));

// A minimum horizontal angle keeps the eaves in frame on a tall phone.
// Limit the vertical angle in split-screen windows to avoid lens distortion.
export function riverFov(aspect,portrait,home,zoom){
  const degrees=(home?54:50)+portrait*11;
  const half=Math.tan(degrees*Math.PI/360);
  const width=home?half:Math.max(half,Math.min(.88,.402/aspect));
  return 360/Math.PI*Math.atan(width/zoom);
}

// intro is the remaining weight of the opening shot (1 -> 0). Keep the path
// a function of river position so reversing a trip retraces the same bends.
export function riverPath(position,flight,portrait,glide,home,intro=0){
  const from=Math.floor(position), to=Math.min(5,from+1);
  const t=easing(position-from);
  const moving=smooth(flight);
  const opening=home?intro*(1-moving):0;
  // The caller fades glide by (1-flight). Flatten its slope on departure.
  const drift=glide*(1+flight)*(1-opening);
  const stopYaw=mix(viewpoints[from].yaw,viewpoints[to].yaw,t);
  const stopHeight=mix(viewpoints[from].height,viewpoints[to].height,t);

  // Don't swing all the way to each bank on a long crossing. Trace a shallow
  // S and gradually look up the right bank beyond the arch towards the tower.
  const tower=smooth((position-3.05)/.98);
  const bend=mix(-.054*Math.cos(position*Math.PI),.137,tower);
  const aim=mix(stopYaw,bend,moving);
  const high=mix(stopHeight,.24+.76*tower,moving);
  const lift=moving*(1-.32*portrait);

  // Start low and a few metres astern, then close in as the camera rises.
  const z=-span*position+drift*1.05+opening*1.3;
  const radius=10.35+1.82*high+portrait*.66+lift*1.12+opening*(4.4-.9*portrait);
  const height=mix(radius*(.313+portrait*.049)+drift*.085+lift*.95,
    1.52+high*.4+portrait*.32,opening);
  const tilt=mix(.07-high*.05+(home ? .055 : 0)+lift*(.065-.04*tower),.044-.019*high,opening);

  // Use the eye's distance, not the bow's. Start descending earlier at speed
  // and hold a level, centred shot through the entire stone vault.
  const clearance=Math.abs(z+span*3+12+radius);
  const openWater=smooth((clearance-3.6)/(18+moving*18));
  const turn=(aim+drift*.034-opening*.037*(1-.42*portrait))*openWater;
  const x=-Math.sin(turn)*radius;
  const eyeZ=z+Math.cos(turn)*radius;
  const eyeY=mix(2.36,height,openWater);
  const down=mix(home ? .065 : .036,tilt,openWater);
  // In tall tour windows include the bank as well as the boat. Pan towards
  // the landing without moving the camera or changing the bridge clearance.
  const framing=home?0:aim*.68*portrait*portrait*(.68+.32*openWater);
  return {x,eyeY,eyeZ,z,turn:turn+framing,aim,down};
}
