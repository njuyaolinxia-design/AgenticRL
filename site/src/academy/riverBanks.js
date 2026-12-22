import {BufferAttribute, InstancedMesh, Object3D} from 'three';

// Blender splits vertices along painted edges. Average just the pigment of
// coincident corners to glaze the facets without rounding their silhouettes.
function soften(geometry){
  const points=geometry.getAttribute('position');
  const tones=geometry.getAttribute('pigment').array;
  const sums=new Map(), corners=[];
  for(let i=0;i<points.count;i++){
    const key=points.getX(i)+','+points.getY(i)+','+points.getZ(i);
    if(!sums.has(key))sums.set(key,[0,0,0,0]);
    const sum=sums.get(key);
    for(let c=0;c<3;c++)sum[c]+=tones[i*3+c];
    sum[3]++;
    corners.push(sum);
  }
  const soft=new Uint8Array(tones.length);
  corners.forEach((sum,i)=>{
    for(let c=0;c<3;c++)soft[3*i+c]=Math.round(sum[c]/sum[3]);
  });
  geometry.setAttribute('stoneTint',new BufferAttribute(soft,3,true));
}

// Add fine, overlapping tips to the outer edges of the Blender sprays. Grow
// them once on each shared mesh, in model coordinates, so wind, reflections
// and the camera can all move without the detail sliding over the branches.
function dressCrown(geometry,peach,rng){
  const {position,pigment}=geometry.attributes;
  const points=Array.from(position.array),tones=Array.from(pigment.array);
  const indices=Array.from(geometry.index.array);
  const occupied=new Set();
  for(let i=0;i<position.count;i++){
    const r=pigment.getX(i),g=pigment.getY(i);
    if(peach?r<.72:g<r*1.15)continue;
    const x=position.getX(i),y=position.getY(i),z=position.getZ(i);
    const cell=[x,y,z].map(t=>Math.round(t*(peach?14:10))).join(',');
    if(occupied.has(cell))continue;
    occupied.add(cell);
    const turn=rng()*Math.PI*2;
    const length=peach?.02+rng()*.016:.03+rng()*.038;
    const width=length*(peach?.52:.096);
    const start=points.length/3;
    points.push(x,y,z);
    tones.push(...(peach?[225,117,75]:[36,66,56]));
    for(let k=0;k<(peach?5:3);k++){
      const a=turn+(peach?1.257:.42)*k, u=Math.cos(a),v=Math.sin(a);
      const end=points.length/3;
      const rise=peach?(.45+rng()*.5):(.29+rng()*.61);
      for(const sign of [-1,1]){
        points.push(x+u*length-sign*width*v,y+length*rise+sign*width*.58,z+v*length+sign*width*u);
        tones.push(...(peach?(k%2?[247,163,135]:[255,223,198]):(k%2?[132,158,89]:[81,115,72])));
      }
      indices.push(start,end,end+1);
    }
  }
  geometry.setIndex(indices);
  geometry.setAttribute('position',new BufferAttribute(new Float32Array(points),3));
  geometry.setAttribute('pigment',new BufferAttribute(new Uint8Array(tones),3,true));
  geometry.computeBoundingSphere();
}

// Each bend reuses the same four meshes. Keep the tree roots on the shelves
// below them, but leave the stairs, docks and the falls open to the camera.
export function plantBanks(valley, make, material, random) {
  const models=new Map(['Rock','Crag','Pine','Peach'].map(name=>[name,make(name)]));
  soften(models.get('Rock'));
  soften(models.get('Crag'));
  dressCrown(models.get('Pine'),false,random(289));
  dressCrown(models.get('Peach'),true,random(403));
  const placement=new Object3D();
  const old=new Set();
  for(const [index,bend] of valley.children.entries()){
    const rng=random(518+index*773);
    const batches=new Map();
    function place(name,x,y,z,w,h,d,turn){
      placement.position.set(x,y,z);
      placement.rotation.y=turn;
      placement.scale.set(w,h,d);
      placement.updateMatrix();
      if(!batches.has(name))batches.set(name,[]);
      batches.get(name).push(placement.matrix.clone());
    }
    function tree(name,side,x,y,z,h){
      place(name,x*side,y,z,h,h,h*(.78+rng()*.48),(side>0?Math.PI:0)+rng()*1.28-.64);
    }
    for(const side of [-1,1]){
      const coast=[-1,1,-1,0,1,1][index]===side;
      for(const z of [-14,6]){
        place('Crag',side*(29+rng()*5),-.8,z,14,22+rng()*17,15,rng()*6);
        place('Crag',side*(18+rng()*3),-.6,z+4,9,9+rng()*10,12,rng()*6);
      }
      for(let n=0;n<9;n++){
        const z=(n-4)*4.23, x=11.5+Math.sin(z*.2+index*2)*1.2;
        const open=coast && z>=-5 && z<13;
        const h=open?2.2:2.8+rng()*2.6;
        place('Rock',x*side,-.5,z,4.8+rng(),h,5.2,rng()*6);
        if(!open){
          place('Rock',(x-3.59)*side,-.3,z+.42,2.57,.98+rng(),3.2,rng()*6);
          if(n%2===1 || n===4){
            tree(index%3===0 && n===5?'Peach':'Pine',side,x-.35,h*.52,z,4.5+rng()*3);
          }
        }
      }
    }
    if(index===0){
      place('Rock',8.2,.02,-4,3.5,3.88,3.35,.37);
      tree('Pine',-1,10.1,1.45,11.8,5.62);
      tree('Peach',1,7.8,2.78,-4,5.24);
    }
    if(index===1)tree('Pine',1,9,7.8,-2.2,4.3);
    if(index===2 || index===5){
      const side=index===2?-1:1;
      tree('Peach',side,9.65,index===2?1.12:4.06,-2.4,5.6);
    }
    const proxy=bend.getObjectByName('bank');
    old.add(proxy.geometry);
    bend.remove(proxy);
    for(const [name,locations] of batches){
      const batch=new InstancedMesh(models.get(name),material,locations.length);
      locations.forEach((matrix,i)=>batch.setMatrixAt(i,matrix));
      batch.computeBoundingSphere();
      bend.add(batch);
    }
  }
  old.forEach(geometry=>geometry.dispose());
}
