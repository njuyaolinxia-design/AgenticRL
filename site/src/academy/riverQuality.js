// Keep the WebGL surface independent of the CSS viewport. Very high phone
// pixel ratios otherwise multiply the cost of both water and scenery passes.
export function riverSize(w,h,density,compact,home,quality){
  const limit=compact?(home?310000:545000):(home?825000:1320000);
  const dpr=quality*Math.min(density||1,compact?1.45:1.75,Math.sqrt(limit/(w*h)));
  const width=Math.max(1,Math.floor(w*dpr)),height=Math.max(1,Math.floor(h*dpr));
  const ratio=compact?.36:.48;
  return {width,height,mirrorWidth:Math.max(1,Math.floor(width*ratio)),mirrorHeight:Math.max(1,Math.floor(height*ratio))};
}

// At the waterfall the right bank overhangs the normal portrait orbit.
// Ease inside it, then slip back out, including on reverse journeys.
export function starboard(x,z){
  const t=Math.min(1,Math.max(0,(Math.abs(z+52)-4)/6));
  return Math.min(x,3.12+1.42*t*t*(3-2*t));
}
