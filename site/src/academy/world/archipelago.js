import {
  BufferGeometry, BufferAttribute, BoxGeometry, CylinderGeometry,
  Group, InstancedMesh, Matrix4, Mesh, Object3D, PlaneGeometry, SphereGeometry,
  TorusGeometry,
} from 'three';
import {dressCrown} from '../riverFoliage.js';
import {weatherStone} from '../riverSurface.js';

// x, terrace height, z, radius, camera aim above the terrace, camera distance
export const islands = [
  [-21,.52,16,4.4,.19,16.6], [0,.76,18.5,5,1.02,15.8], [21,3.2,16,5,1.53,14],
  [22,5,-4,4.9,1.66,15.9], [0,.35,-2,3.1,1,12.5], [-22,2.45,-4,5.6,1.16,13.7],
  [-20,8.4,-22,4.25,3.1,18], [9,10.4,-23,6.35,2.49,19.75],
];
const tau = Math.PI*2;
export function randomSeed(seed){
  return ()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296;
}

function paint(geometry, color) {
  const n=geometry.attributes.position.count;
  const rgb=new Uint8Array(n*3);
  for(let i=0;i<n;i++) rgb.set([color>>16,color>>8&255,color&255],i*3);
  geometry.setAttribute('pigment',new BufferAttribute(rgb,3,true));
  return geometry;
}

// Ring profiles leave a flat, lit platform above vertical fluted cliffs.
// The small coves have their own silhouette rather than a scaled island.
function mesa(radius,height,seed,top,compact){
  const positions=[],ink=[],indices=[];
  const samples=compact?56:90;
  const levels=[[.001,0,top,.69],[.37,0,top,.84],[.72,.012,top,1.06],
    [.83,-.08,0x6b8461,1],[.9,-.22,0x475957,.94],[.96,-.39,0xa1a197,1],
    [1,-.61,0x5c7068,1.03],[.98,-height*.56-.37,0x798477,.98],
    [1.13,-height*.85-.25,0x566761,.86],[1.23,-height-.52,0x465855,.78]];
  levels.forEach(([size,y,color,value],j)=>{
    for(let i=0;i<samples;i++){
      const a=i*tau/samples;
      const ridge=.079*Math.sin(3*a+seed)+.042*Math.cos(a*8+seed)+.035*Math.sin(14*a+seed)+.028*Math.cos(21*a);
      const r=radius*size*(1+ridge+.022*Math.cos(j*.97+i*8));
      positions.push(Math.sin(a)*r,y+(j<3?0:.077*Math.sin(8*a+j*.81)),Math.cos(a)*r*.87);
      const light=value*(.97+ridge*.7+.08*Math.sin(i*6.81));
      ink.push(...[color>>16,color>>8&255,color&255].map(c=>Math.min(255,c*light)));
      if(j){
        const p=(j-1)*samples+i, q=(j-1)*samples+(i+1)%samples;
        indices.push(p,p+samples,q,q,p+samples,q+samples);
      }
    }
  });
  const g=new BufferGeometry();
  g.setAttribute('position',new BufferAttribute(new Float32Array(positions),3));
  g.setAttribute('pigment',new BufferAttribute(new Uint8Array(ink),3,true));
  g.setIndex(indices);
  g.setAttribute('stoneTint',g.getAttribute('pigment'));
  g.computeVertexNormals();
  return g;
}

export function buildIslands(scene,models,materials,compact){
  const rng=randomSeed(847), cache=new Map(), instances=new Map(), matrix=new Object3D();
  const {ground,steam}=materials;
  const get=(key,create)=>{
    if(!cache.has(key)) cache.set(key,create());
    return cache.get(key);
  };
  function model(name){
    return get(name,()=>{
      const geo=models(name);
      if(name==='Pine'||name==='Peach') dressCrown(geo,name==='Peach',rng,compact);
      else if(name==='Crag'||name==='Rock'){
        const surfaces=weatherStone(geo);
        return name==='Crag'||compact ? surfaces.far : surfaces.near;
      }
      else geo.computeVertexNormals();
      return geo;
    });
  }
  function place(geo,x,y,z,sx=1,sy=sx,sz=sx,ry=0,rz=0,rx=0){
    matrix.position.set(x,y,z);
    matrix.rotation.set(rx,ry,rz);
    matrix.scale.set(sx,sy,sz);
    matrix.updateMatrix();
    if(!instances.has(geo)) instances.set(geo,[]);
    instances.get(geo).push(matrix.matrix.clone());
  }
  function single(geo,x,y,z,s=1,parent=scene){
    const mesh=new Mesh(geo,ground);
    mesh.position.set(x,y,z);
    mesh.scale.setScalar(s);
    parent.add(mesh);
    return mesh;
  }
  const box=c=>get('b'+c,()=>paint(new BoxGeometry(1,1,1),c));
  const column=c=>get('c'+c,()=>paint(new CylinderGeometry(1,1,1,12),c));
  const orb=c=>get('o'+c,()=>paint(new SphereGeometry(1,12,9),c));
  const timber=box(0x673b28), bronze=column(0xb48043), trim=box(0xe6ba70), stone=box(0xc1baa0);
  const pine=model('Pine'),peach=model('Peach'),rock=model('Rock'),crag=model('Crag');
  const pearl=orb(0xffce63), paper=orb(0xe85428);
  const lights=[];
  const lamp=(x,y,z)=>{
    place(bronze,x,y+.51,z,.046,1.02,.046);
    place(paper,x,y+1.05,z,.145,.204,.145);
    place(bronze,x,y+1.26,z,.13,.065,.13);
    lights.push([x,y+1.08,z]);
  };
  const clouds=[];
  for(let j=0;j<3;j++){
    const count=compact?15:23;
    for(let i=0;i<count;i++){
      const a=(i+.6*rng())*tau/count, r=46+j*12+rng()*5;
      const x=Math.cos(a)*r,z=Math.sin(a)*r-4;
      const h=4+13*rng()+j*4;
      place(crag,x,-1,z,5+rng()*6,h,4+rng()*6,a);
      if(i%2===0) clouds.push([x,h*.51,z,13,3]);
    }
  }
  let wheel,boat;
  islands.forEach(([x,y,z,r],i)=>{
    const summit=i===7;
    single(mesa(r,y,i*2,summit?0xeae4ce:i===2?0xb98763:0xb2b38a,compact),x,y,z);
    const build=(name,dx,dz,size,angle=0,up=0)=>place(model(name),x+dx,y+up,z+dz,size,size,size,angle);
    const count=compact?6:10;
    for(let j=0;j<count;j++){
      const t=tau*(j/count)+i;
      const scale=.73+rng()*1.34;
      place(rock,x+Math.sin(t)*r*.89,y-.66-rng()*.57,z+Math.cos(t)*r*.77,scale,scale*.74,scale,t);
      if(j%2===0&&i!==4){
        const a=1.37+Math.PI*(j/count), size=1.84+1.88*rng();
        place((j+i)%3===0||i===5?peach:pine,x+Math.sin(a)*r*.69,y-.012,z+Math.cos(a)*r*.61,size,size*1.1,size,a);
      }
    }
    // A succession of small lights leads down to the landing steps.
    for(let j=0;j<7;j++){
      place(stone,x,y+.054-Math.max(0,j-3)*.074,z+r*.60+j*.26,1.72,.14,.28);
    }
    [-1,1].forEach(sign=>lamp(x+.99*sign,y,z+r*.475));
    if(i!==4){
      for(let j=0;j<3;j++){
        const dx=(j-1)*3.6;
        const h=1.2+rng()*3.85+(summit?2:0);
        place(crag,x+dx,0,z-r-2.2-rng()*2,3.5+rng()*1.8,y+h,3.4+rng()*2,j);
      }
    }
    if(i===0){
      build('Kiosk',-1.45,-.45,1.07,.11);
      build('Peach',1.85,-.7,3.2);
      for(let k=0;k<10;k++)place(timber,x+.46,.255,z+2.46+k*.27,1.27,.19,.25);
      for(const side of [-1,1]) for(let k=0;k<3;k++) place(bronze,x+.46+.52*side,.21,z+2.82+.98*k,.086,.84,.086);
      boat=single(model('Ferry'),x+2.72,.09,z+4.42,.48);
    } else if(i===1){
      build('Terrace',-1.12,-.68,1.09,.14);
      build('Kiosk',1.99,-1.46,.75);
      wheel=new Group();
      wheel.position.set(x+1.82,y+.65,z+5.09);
      const ring=paint(new TorusGeometry(1.4,.084,7,40),0xbe8342);
      for(const sign of [-1,1]){
        single(ring,0,0,.24*sign,1,wheel);
        place(timber,x+1.82,y+.04,z+5.09+sign*.43,.16,1.97,.16);
      }
      for(let k=0;k<16;k++){
        const a=tau*k/16;
        const spoke=single(timber,Math.cos(a)*.7,Math.sin(a)*.7,0,1,wheel);
        spoke.scale.set(1.36,.065,.09);spoke.rotation.z=a;
        const blade=single(trim,Math.cos(a)*1.42,Math.sin(a)*1.42,0,1,wheel);
        blade.scale.set(.3,.07,.62);blade.rotation.z=a;
      }
      place(bronze,x+1.82,y+.65,z+5.09,.134,1.22,.134,0,0,Math.PI/2);
      // The lowest paddle cuts through the water at y=0.
      for(const s of [-1,1])place(timber,x+1.82,.84,z+4.2+s*.36,.41,.22,3.47,.41);
      scene.add(wheel);
    } else if(i===2){
      build('Kiosk',-2.44,-1.44,.84);
      // A bronze incense furnace with two loop handles and a glowing mouth.
      const rim=get('rim',()=>paint(new TorusGeometry(1,.085,7,40),0xffbf57));
      place(orb(0x864827),x+.54,y+1.47,z,1.6,1.3,1.6);
      for(const [h,s] of [[.56,1.1],[1.48,1.6],[2.39,1.32],[2.69,1.29]]) {
        place(rim,x+.54,y+h,z,s,s,s,0,0,Math.PI/2);
      }
      for(const s of [-1,1]){
        place(rim,x+.54+s*1.52,y+2.15,z,.52,.6,.8);
        place(bronze,x+.54+s*.85,y+.37,z,.18,.89,.18);
      }
      place(orb(0xff6127),x+.54,y+2.68,z,1.26,.19,1.26);
      place(pearl,x+.54,y+1.22,z+1.5,.49,.49,.2);
      lights.push([x+.54,y+2.83,z],[x+.54,y+1.23,z+1.68]);
    } else if(i===3){
      for(const s of [-1,1]){
        build('Terrace',s*2.11,-.37,.79);
        place(timber,x+s*1.04,y+1.06,z+.24,.34,2.2,.36);
      }
      place(trim,x,y+2.2,z+.24,3.42,.21,.48);
      build('Kiosk',0,.24,1,0,2.3);
    } else if(i===4){
      build('Kiosk',0,-.3,1.16);
      build('Peach',1.49,-1.04,1.9);
      build('Bridge',-5.08,.99,.36,-.19,-.43);
      for(let j=0;j<46;j++){
        const a=tau*rng(), d=3.47+2.13*rng();
        place(orb(0x478966),x+Math.cos(a)*d,.03,z+Math.sin(a)*d,.18,.02,.18);
        if(j%4===0) place(orb(0xffad9c),x+Math.cos(a)*d,.094,z+Math.sin(a)*d,.081);
      }
    } else if(i===5){
      build('Kiosk',0,-.8,1.23);
      for(let j=0;j<32;j++){
        const bx=x+(j%2?1:-1)*(1.88+rng()*2.04),bz=z-2.2+rng()*4.22,h=1.4+rng()*3.6;
        place(column(0x498063),bx,y+h/2,bz,.042,h,.042);
        for(let b=0;b<5;b++) place(orb(0x73a361),bx+Math.sin(b)*.21,y+h-b*.18,bz,.44,.064,.09,j+b,b%2?-.6:.43);
      }
    } else if(i===6){
      build('Library',0,0,1.34,.12);
      build('Pine',2.11,1.2,2.24);
      build('Pine',-2.52,.45,2.7);
    } else {
      build('Terrace',0,-.9,1.46);
      for(const s of [-1,1]){
        build('Library',s*3.08,-1.03,.75,-s*.13);
        build('Kiosk',s*2.63,1.52,.72,-s*.15);
      }
    }
    // Layer distant pines and clumps of low blossom against each precipice.
    if(i!==4){
      for(let j=0;j<(compact?4:9);j++){
        const a=(j%2===1?-1:1)*(.55+j*.15);
        const s=.43+rng()*.75;
        place((j%3===0&&i!==2)?peach:pine,x+Math.sin(a)*r*.735,y-.085,z+Math.cos(a)*r*.63,s,s*.78,s,a);
      }
    }
    clouds.push([x-r,y*.68,z+3.7,8,1.59],[x+r*.74,y*.58,z+4,6.8,1.26]);
    if(y>2)clouds.push([x,y*.41,z+r*1.12,10,1.83]);
  });
  for(const [x,z,h] of [[-10,17,1.33],[11,-4,1.86],[1,-18,6.9],[-12,-8,3.6],[30,10,5.2],[-30,9,5.54],[-10,-23,10.8]]){
    place(crag,x,-.7,z,2.82,h,2.9,rng()*tau);
    clouds.push([x,h*.67,z,5.4,1]);
  }
  for(const [geo,transforms] of instances){
    const mesh=new InstancedMesh(geo,ground,transforms.length);
    transforms.forEach((m,i)=>mesh.setMatrixAt(i,m));
    scene.add(mesh);
  }
  const wisps=new InstancedMesh(new PlaneGeometry(2,2),steam,clouds.length);
  clouds.forEach(([x,y,z,w,h],i)=>wisps.setMatrixAt(i,new Matrix4().makeScale(w,h,1).setPosition(x,y,z)));
  wisps.frustumCulled=false;
  scene.add(wisps);
  return {lights,wisps,animate(t){
    wheel.rotation.z=-t*.49;
    boat.rotation.y=1.26+Math.sin(t*.38)*.08;
    boat.rotation.z=Math.sin(t*.92)*.027;
    boat.position.y=.084+Math.sin(t*1.04)*.031;
  }};
}
