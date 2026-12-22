// Blender exports linear vertex colours. The river shader works with display
// RGB, including for reflections. Convert once and share the CPU-side data.
import {BufferAttribute, BufferGeometry, Color} from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';

let loading;
export async function decodeModels(bytes){
  const {scene}=await new GLTFLoader().parseAsync(bytes,'');
  const result=new Map();
  const ink=new Color();
  for(const mesh of scene.children){
    const geometry=mesh.geometry;
    const colors=geometry.getAttribute('color');
    const pigment=new Uint8Array(colors.count*3);
    for(let i=0;i<colors.count;i++){
      ink.fromBufferAttribute(colors,i).convertLinearToSRGB();
      pigment[i*3]=Math.round(ink.r*255);
      pigment[i*3+1]=Math.round(ink.g*255);
      pigment[i*3+2]=Math.round(ink.b*255);
    }
    result.set(mesh.name,{
      position:geometry.getAttribute('position'),
      pigment:new BufferAttribute(pigment,3,true),
      index:geometry.index,
    });
    geometry.dispose();
    mesh.material.dispose();
  }
  return result;
}

async function download(){
  const response=await fetch(new URL('./academy.glb.gz',import.meta.url));
  if(!response.ok)throw new Error('Model HTTP '+response.status);
  let bytes=await response.arrayBuffer();
  // Some CDNs already decoded Content-Encoding: gzip.
  if(new Uint8Array(bytes)[0]===0x1f){
    const decoded=new Response(bytes).body.pipeThrough(new DecompressionStream('gzip'));
    bytes=await new Response(decoded).arrayBuffer();
  }
  return decodeModels(bytes);
}

export async function riverModels(){
  loading??=download().catch(error=>{loading=null;throw error;});
  const attributes=await loading;
  // The tour and the home canvas can coexist. Disposing the tour must not
  // dispose the home scene's GPU objects. Share only the immutable arrays.
  return name=>{
    const {position,pigment,index}=attributes.get(name);
    const geometry=new BufferGeometry();
    geometry.setAttribute('position',position);
    geometry.setAttribute('pigment',pigment);
    geometry.setIndex(index);
    geometry.computeBoundingSphere();
    return geometry;
  };
}
