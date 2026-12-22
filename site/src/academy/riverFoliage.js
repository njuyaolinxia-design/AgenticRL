import {BufferAttribute,CanvasTexture,Vector3} from 'three';
import {softenMesh} from './riverSurface.js';

const tau=Math.PI*2;

// Draw needles as curving, tapered strokes along several smaller forks. A
// dense middle survives the mip chain, the ends dissolve into individual tips.
function pineInk(ctx,rng){
  const ink=['#173e37','#204e43','#2c6251','#467858','#71955d','#acb768'];
  ctx.lineCap='round';
  for(let layer=0;layer<3;layer++){
    const count=8-layer;
    for(let j=0;j<count;j++){
      const u=2*(j+rng()*.38)/(count-.62)-1;
      const x=u*(81-layer*7),y=37-layer*38-19*(1-u*u)+rng()*19;
      ctx.strokeStyle=layer?'#33533e':'#3a4332';
      ctx.lineWidth=4-layer;
      ctx.beginPath();
      ctx.moveTo(0,0);
      ctx.quadraticCurveTo(.66*x,y+21,x,y);
      ctx.stroke();
      const size=25+rng()*13;
      for(let k=0;k<26;k++){
        const a=u*.73+(rng()-.5)*3.44;
        const d=(.57+.64*rng())*size;
        const dx=Math.sin(a)*d,dy=-Math.cos(a)*d;
        ctx.fillStyle=ink[layer+Math.floor(rng()*2)+(k>21?2:0)];
        ctx.beginPath();
        ctx.moveTo(x-3,y+4);
        ctx.quadraticCurveTo(x+dx*.61-4,y+dy*.41,x+dx,y+dy);
        ctx.quadraticCurveTo(x+dx*.59+2,y+dy*.48,x+2,y+3);
        ctx.fill();
      }
    }
  }
}

function blossom(ctx,x,y,size,shade,rng){
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(rng()*tau);
  ctx.scale(size,size*(.77+rng()*.21));
  const wash=ctx.createRadialGradient(0,0,.04,0,0,1);
  wash.addColorStop(0,'#c94947');
  wash.addColorStop(.34,'#fa9183');
  wash.addColorStop(.94,shade);
  ctx.fillStyle=wash;
  for(let i=0;i<5;i++){
    ctx.rotate(tau/5);
    ctx.beginPath();
    ctx.moveTo(0,.055);
    ctx.bezierCurveTo(-.99,-.82,-.17,-1.13,0,-.92);
    ctx.bezierCurveTo(.22,-1.15,.96,-.7,0,.055);
    ctx.fill();
  }
  ctx.fillStyle='#ffdc85';
  for(let j=0;j<9;j++){
    ctx.rotate(tau/9);
    ctx.beginPath();
    ctx.arc(0,-.09-rng()*.22,.028+rng()*.026,0,tau);
    ctx.fill();
  }
  ctx.restore();
}

function peachInk(ctx,rng,variant){
  const pink=['#ffb3a0','#ffe2c9','#fff4db','#ffd5cc'];
  for(let i=0;i<4;i++){
    ctx.rotate(tau/4+rng()*.22);
    ctx.fillStyle=i%2?'#637350':'#859650';
    ctx.beginPath();
    ctx.moveTo(0,0);
    ctx.quadraticCurveTo(-32,-62,11,-108);
    ctx.quadraticCurveTo(30,-53,0,0);
    ctx.fill();
    ctx.fillStyle='#924c37';
    ctx.fillRect(-2,-85,4,85);
    blossom(ctx,0,-78,22+rng()*17,pink[(variant+i)%3],rng);
  }
  blossom(ctx,0,0,75+rng()*13,pink[variant],rng);
}

// Four variations of each brush, made once. The transparent gutter keeps
// adjacent swatches apart in oblique views. UVs are anchored at the stem.
export function foliageAtlas(rng,compact){
  const canvas=document.createElement('canvas');
  const side=compact?128:256;
  canvas.width=4*side;
  canvas.height=2*side;
  const ctx=canvas.getContext('2d');
  if(!ctx)return null;
  for(let tile=0;tile<8;tile++){
    ctx.save();
    ctx.translate((tile%4+.5)*side,(tile<4 ? .5 : 1.5)*side);
    ctx.scale(side/278,side/278);
    ctx.fillStyle=tile<4?'rgba(42,74,56,.04)':'rgba(245,171,148,.04)';
    ctx.fillRect(-139,-139,278,278);
    if(tile<4)pineInk(ctx,rng);
    else peachInk(ctx,rng,tile-4);
    ctx.restore();
  }
  const texture=new CanvasTexture(canvas);
  texture.anisotropy=2;
  return texture;
}

// Recover branch anchors from the actual Blender mesh. Split paint vertices
// share a position. Pine crowns have a heel and crest on one vertical axis.
// Each peach flower is a ten-face fan attached to exactly one terminal twig.
function splitCrown(geometry,peach){
  const {position,pigment}=geometry.attributes;
  const points=new Map(),columns=new Map(),centres=[];
  const vertices=Array.from({length:position.count},(_,i)=>{
    const x=position.getX(i),y=position.getY(i),z=position.getZ(i);
    const key=x+','+y+','+z;
    if(!points.has(key))points.set(key,{p:new Vector3(x,y,z),degree:0});
    return points.get(key);
  });
  const triangles=geometry.index.array;
  for(const i of triangles)vertices[i].degree++;
  const timber=[],coords=[],paint=[],remap=new Map();
  for(let i=0;i<triangles.length;i+=3){
    const face=[triangles[i],triangles[i+1],triangles[i+2]];
    if(peach){
      const fan=face.map(j=>vertices[j]);
      const centre=fan.find(v=>v.degree===11);
      if(centre && fan.filter(v=>v.degree===2).length===2){
        if(!centre.axis){
          centre.axis=new Vector3();
          centre.radius=0;
          centres.push(centre);
        }
        for(const v of fan)if(v!==centre){
          centre.axis.add(v.p).sub(centre.p);
          centre.radius=Math.max(centre.radius,v.p.distanceTo(centre.p));
        }
        continue;
      }
      // A separate triangle of gold at the heart is replaced by stamens.
      if(fan.every(v=>v.degree===1))continue;
    }else if(pigment.getY(face[0])>pigment.getX(face[0])){
      for(const j of face){
        const {p,degree}=vertices[j];
        if(degree<4)continue;
        const key=p.x+','+p.z;
        const other=columns.get(key);
        if(other===undefined)columns.set(key,p);
        else if(other && other!==p){
          const root=other.y<p.y?other:p;
          // The Blender crest rises .24 times the radius of the spray.
          centres.push({p:root,radius:Math.abs(other.y-p.y)/.24});
          columns.set(key,null);
        }
      }
      continue;
    }
    for(const j of face){
      if(!remap.has(j)){
        remap.set(j,coords.length/3);
        vertices[j].p.toArray(coords,coords.length);
        paint.push(...pigment.array.subarray(3*j,3*j+3));
      }
      timber.push(remap.get(j));
    }
  }
  if(!centres.length)return centres;
  geometry.setIndex(timber);
  geometry.setAttribute('position',new BufferAttribute(new Float32Array(coords),3));
  geometry.setAttribute('pigment',new BufferAttribute(new Uint8Array(paint),3,true));
  return centres;
}

// Each patch bends around a stem vertex, so the wind and the mirrored camera
// see the same attachment. Only the UV corners are shared inside a swatch.
export function dressCrown(geometry,peach,rng,compact){
  const centres=splitCrown(geometry,peach);
  softenMesh(geometry,{crease:65,blend:.6});
  const {position,pigment,normal}=geometry.attributes;
  const coords=Array.from(position.array),paint=Array.from(pigment.array);
  const normals=Array.from(normal.array),uv=new Array(coords.length).fill(0);
  const indices=Array.from(geometry.index.array);
  const steps=compact?4:8;
  for(const {p,radius,axis} of centres){
    const count=peach?1:(compact?3:5);
    const phase=rng()*tau;
    for(let i=0;i<count;i++){
      const turn=phase+i*Math.PI/count;
      const tilt=i===0 ? .97 : (rng()-.44)*1.16;
      const front=peach?axis.normalize():new Vector3(
        Math.cos(turn)*Math.cos(tilt),Math.sin(tilt),Math.sin(turn)*Math.cos(tilt));
      const right=new Vector3(front.z,0,-front.x).normalize();
      if(peach)right.applyAxisAngle(front,phase);
      const up=new Vector3().crossVectors(front,right);
      const size=radius*(peach?1.41:1.15+rng()*.32);
      const height=peach?size:size*(i===0 ? .8 : .47+rng()*.23);
      const tile=Math.floor(4*rng());
      const shade=.89+rng()*.11;
      const base=coords.length/3;
      function vertex(x,y){
        const bow=(x*x+y*y)*(peach ? .11 : -.064);
        const v=p.clone().addScaledVector(right,x*size).addScaledVector(up,y*height)
          .addScaledVector(front,size*bow);
        v.toArray(coords,coords.length);
        front.toArray(normals,normals.length);
        uv.push((tile+.5+x*.5)/4,(peach ? .25 : .75)+y*.25,1);
        const value=Math.round(255*shade*(.95+.05*y));
        paint.push(value,value,value);
      }
      vertex(0,0);
      for(let j=0;j<steps;j++){
        const angle=tau*j/steps+Math.PI/4;
        vertex(Math.round(Math.cos(angle)),Math.round(Math.sin(angle)));
        indices.push(base,base+1+j,base+1+(j+1)%steps);
      }
    }
  }
  geometry.setIndex(indices);
  geometry.setAttribute('position',new BufferAttribute(new Float32Array(coords),3));
  geometry.setAttribute('normal',new BufferAttribute(new Float32Array(normals),3));
  geometry.setAttribute('pigment',new BufferAttribute(new Uint8Array(paint),3,true));
  geometry.setAttribute('sprig',new BufferAttribute(new Float32Array(uv),3));
  geometry.computeBoundingSphere();
}
