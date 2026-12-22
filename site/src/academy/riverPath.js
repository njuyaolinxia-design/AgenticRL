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

// Keep the operator's pan/zoom separate. A low centered dolly clears the arch
// even when the boat skips several stops or sails back towards the landing.
export function riverPath(position,flight,portrait,glide,home){
  const from=Math.floor(position), to=Math.min(5,from+1);
  const t=easing(position-from);
  const aim=mix(viewpoints[from].yaw,viewpoints[to].yaw,t);
  const high=mix(viewpoints[from].height,viewpoints[to].height,t);
  const z=-span*position+glide*1.55;
  const radius=10.35+1.82*high+portrait*.66+flight*1.42;
  const nearBridge=smooth((21-Math.abs(z+span*3+12+radius))/16);
  const sweep=Math.sin(position*Math.PI)*flight;
  const turn=(aim+glide*.061+sweep*.13)*(1-nearBridge);
  const x=-Math.sin(turn)*radius;
  const eyeZ=z+Math.cos(turn)*radius;
  const eyeY=mix(radius*(.313+portrait*.049)+glide*.13+flight*1.14,2.55,nearBridge);
  const down=.07-high*.05+(home ? .055 : 0)+flight*.069-nearBridge*.063;
  // In tall tour windows include the bank as well as the boat. Pan towards
  // the landing without moving the camera or changing the bridge clearance.
  const framing=home?0:aim*.68*portrait*portrait*(1-nearBridge);
  return {x,eyeY,eyeZ,z,turn:turn+framing,aim,down};
}
