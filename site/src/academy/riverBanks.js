import {InstancedMesh, Object3D} from 'three';
import {dressCrown,foliageAtlas} from './riverFoliage.js';

import {weatherStone} from './riverSurface.js';

// Each bend reuses the same four meshes. Keep the tree roots on the shelves
// below them, but leave the stairs, docks and the falls open to the camera.
export function plantBanks(valley, make, material, random, compact=false) {
  const models=new Map(['Rock','Crag','Pine','Peach'].map(name=>[name,make(name)]));
  const ledges=[];
  const stone=new Map();
  for(const name of ['Rock','Crag']){
    const source=models.get(name);
    const levels=weatherStone(source);
    stone.set(name,levels);
    models.set(name,levels.far);
    source.dispose();
  }
  const atlas=foliageAtlas(random(2901),compact);
  if(atlas){
    material.uniforms.foliageInk.value=atlas;
    dressCrown(models.get('Pine'),false,random(289),compact);
    dressCrown(models.get('Peach'),true,random(403),compact);
  }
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
      batch.name=name;
      if(stone.has(name))ledges.push({batch,...stone.get(name)});
      locations.forEach((matrix,i)=>batch.setMatrixAt(i,matrix));
      batch.computeBoundingSphere();
      bend.add(batch);
    }
  }
  old.forEach(geometry=>geometry.dispose());
  return {
    // The mirror and distant banks share the lower-density version. Do
    // not spend extra triangles on the summits in narrow tour windows.
    detail(camera,lightweight,mirror){
      for(const {batch,near,far} of ledges){
        const close=Math.abs(camera.position.z-batch.parent.position.z)<(lightweight?22:24);
        const visible=batch.userData.nearest<(lightweight?10:14);
        const detailed=close&&visible&&!mirror&&(!lightweight||batch.name==='Rock');
        batch.geometry=detailed?near:far;
      }
    },
    collect(set){for(const {near,far} of stone.values()){set.add(near);set.add(far);}},
  };
}
