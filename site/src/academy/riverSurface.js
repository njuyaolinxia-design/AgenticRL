import {BufferAttribute,BufferGeometry,Vector3} from 'three';

// The painter splits vertices along every colour change. Collect corners
// geometrically, without welding UV seams or changing the shared GLB arrays.
function corners(position){
  const points=new Map(), groups=[];
  for(let i=0;i<position.count;i++){
    const x=Math.round(position.getX(i)*32768);
    const y=Math.round(position.getY(i)*32768);
    const z=Math.round(position.getZ(i)*32768);
    const key=x+','+y+','+z;
    let group=points.get(key);
    if(!group){group=[];points.set(key,group);}
    group.push(i);
    groups.push(group);
  }
  return groups;
}

// Smooth lighting across curved sections, preserving sewn cuffs, gold
// binding and sharp edges. Calculate once in bind pose, never while drawing.
export function softenMesh(geometry,{crease=65,blend=.65}={}){
  const {position,pigment}=geometry.attributes;
  const groups=corners(position);
  const threshold=Math.cos(crease*Math.PI/180);
  geometry.computeVertexNormals();
  const source=geometry.attributes.normal.array;
  const normals=new Float32Array(source.length);
  const paint=pigment.array, tones=paint.slice();
  for(let i=0;i<groups.length;i++){
    const k=i*3;
    let nx=0,ny=0,nz=0,weight=0,r=0,g=0,b=0;
    for(const j of groups[i]){
      const f=j*3;
      const dot=source[k]*source[f]+source[k+1]*source[f+1]+source[k+2]*source[f+2];
      if(dot<threshold)continue;
      nx+=source[f];ny+=source[f+1];nz+=source[f+2];
      const diff=Math.abs(paint[k]-paint[f])+Math.abs(paint[k+1]-paint[f+1])+Math.abs(paint[k+2]-paint[f+2]);
      const w=Math.max(0,1-diff/136);
      r+=w*paint[f];g+=w*paint[f+1];b+=w*paint[f+2];weight+=w;
    }
    const length=Math.hypot(nx,ny,nz)||1;
    normals[k]=nx/length;normals[k+1]=ny/length;normals[k+2]=nz/length;
    if(!weight)continue;
    tones[k]=Math.round(paint[k]+blend*(r/weight-paint[k]));
    tones[k+1]=Math.round(paint[k+1]+blend*(g/weight-paint[k+1]));
    tones[k+2]=Math.round(paint[k+2]+blend*(b/weight-paint[k+2]));
  }
  geometry.setAttribute('normal',new BufferAttribute(normals,3));
  geometry.setAttribute('pigment',new BufferAttribute(tones,3,true));
  return geometry;
}

// The banks share just two stone meshes. Reconstruct the one-ring neighbours
// before rounding, so two differently painted sides of a ledge never crack.
export function weatherStone(source){
  const {position,pigment}=source.attributes;
  const groups=corners(position);
  const remap=[], points=[], shades=[], neighbours=[];
  for(const ids of groups){
    if(remap[ids[0]]!=null)continue;
    const color=new Vector3();
    for(const i of ids){
      remap[i]=points.length;
      color.x+=pigment.getX(i);color.y+=pigment.getY(i);color.z+=pigment.getZ(i);
    }
    shades.push(color.multiplyScalar(1/ids.length));
    points.push(new Vector3().fromBufferAttribute(position,ids[0]));
    neighbours.push(new Set());
  }
  const faces=Array.from(source.index.array,i=>remap[i]);
  for(let i=0;i<faces.length;i+=3){
    for(let j=0;j<3;j++){
      const a=faces[i+j],b=faces[i+(j+1)%3];
      neighbours[a].add(b);neighbours[b].add(a);
    }
  }
  const smooth=points.map((point,i)=>{
    const ring=neighbours[i],mean=new Vector3();
    for(const j of ring)mean.add(points[j]);
    // Keep small chips and the tall ridges. Relax only a fraction of the
    // local mean curvature, with a hard cap on ledge retreat.
    mean.multiplyScalar(1/(ring.size||1)).sub(point).multiplyScalar(.26).clampLength(0,.045);
    return point.clone().add(mean);
  });
  function mesh(indices){
    const geometry=new BufferGeometry();
    geometry.setFromPoints(smooth);
    geometry.setIndex(indices);
    const tones=new Uint8Array(shades.length*3);
    shades.forEach((c,i)=>c.clone().multiplyScalar(255).round().toArray(tones,i*3));
    const tint=new BufferAttribute(tones,3,true);
    geometry.setAttribute('pigment',tint);
    geometry.setAttribute('stoneTint',tint);
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
    return geometry;
  }
  const far=mesh(faces);
  const split=new Map(), refined=[];
  // Insert a single shared point per edge. Bend the edge back toward the
  // original rock, leaving soft bevels on the silhouette even at high zoom.
  function halfway(a,b){
    const key=Math.min(a,b)*points.length+Math.max(a,b);
    if(split.has(key))return split.get(key);
    const id=smooth.length;
    const p=smooth[a].clone().lerp(smooth[b],.5);
    const original=points[a].clone().lerp(points[b],.5);
    smooth.push(p.lerp(original,.58));
    shades.push(shades[a].clone().lerp(shades[b],.5));
    split.set(key,id);
    return id;
  }
  for(let i=0;i<faces.length;i+=3){
    const a=faces[i],b=faces[i+1],c=faces[i+2];
    const ab=halfway(a,b),bc=halfway(b,c),ca=halfway(c,a);
    refined.push(a,ab,ca,ab,b,bc,bc,c,ca,ab,bc,ca);
  }
  return {far,near:mesh(refined)};
}
