import {BufferAttribute,BufferGeometry,Group,Mesh} from 'three';
import {span} from './riverPath.js';

// Joined contours leave a worn lip on each outcrop. Interpolate both the
// normals and the paint from the dark waterline to the lichen on top.
const cliff=[[-.1,1],[.28,.94],[.66,.76],[.89,.72],[.98,.55],[1,.23]];
const pebble=[[-.21,.94],[.45,.91],[.87,.59]];
const slate=[0x70817a,0x556a68,0x819488,0x677873,0x918e78];
const tau=2*Math.PI;
export function riverShore(material,rng){
  const group=new Group();
  for(let stage=0;stage<6;stage++){
    const points=[],colors=[],indices=[];
    function rock(x,z,w,h,d,tone,rings,n){
      const base=points.length/3;
      const phase=rng()*tau, lean=rng()-.5;
      const ribs=Array.from({length:n},()=>.89+.2*rng());
      function vertex(a,y,b,shade){
        points.push(a,y,b);
        colors.push((tone>>16)*shade,(tone>>8&255)*shade,(tone&255)*shade);
      }
      for(const [j,[y,r]] of rings.entries()){
        for(let k=0;k<n;k++){
          const angle=phase+k*tau/n+.09*y;
          const size=r*ribs[k]*(.95+.1*rng());
          const offset=.065*Math.sin(2*angle+y)+.046*(rng()-.5);
          vertex(x+w*(Math.cos(angle)*size+lean*y*.24),h*(y+offset*(1-y)),
            z+d*Math.sin(angle)*size,.77+.25*y+.08*ribs[k]);
          if(j){
            const a=base+j*n+k,b=base+j*n+(k+1)%n;
            indices.push(a-n,a,b,a-n,b,b-n);
          }
        }
      }
      const top=points.length/3;
      vertex(x+lean*w*.24,h,z,1.09);
      for(let k=0;k<n;k++)indices.push(top,top-n+(k+1)%n,top-n+k);
    }

    // Separate the banks by river bend, so distant stones can be culled.
    const z0=-stage*span-12;
    const falls=stage===1;
    if(stage===2 || stage===5){
      const side=stage===2?-1:1;
      rock(8*side,z0,4.46,stage===2?2.39:5.64,5.15,0x829088,cliff,23);
    }
    if(falls || stage===5){
      const ledge=falls?8.38:5.35;
      const z=z0-(falls?3.95:0);
      rock(8,z,4.1,ledge,4.11,0x778578,cliff,21);
      for(let i=0;i<15;i++){
        const angle=i*tau/15,r=(falls?2.83:2.69)+rng()*.45;
        const x=8+Math.cos(angle)*r;
        const width=Math.min(x-3.68,1.23+rng()*.43);
        rock(x,z+Math.sin(angle)*r,width,ledge-rng()*.52,1.52,slate[i%5],cliff,9);
      }
    }
    for(const side of [-1,1])for(let i=0;i<15;i++){
      const x=(6.01+rng()*2.03)*side,z=z0-15+rng()*35;
      rock(x,z,1.06,.19+rng()*.82,1.29,slate[i%5],pebble,9);
    }
    const geometry=new BufferGeometry();
    geometry.setAttribute('position',new BufferAttribute(new Float32Array(points),3));
    const pigment=new BufferAttribute(new Uint8Array(colors),3,true);
    geometry.setAttribute('pigment',pigment);
    geometry.setAttribute('stoneTint',pigment);
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    group.add(new Mesh(geometry,material));
  }
  return group;
}
