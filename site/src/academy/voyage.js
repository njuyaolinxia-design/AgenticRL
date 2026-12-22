import {
  AdditiveBlending, BufferAttribute, BufferGeometry, DataTexture, DoubleSide, Group, LinearFilter,
  Mesh, PerspectiveCamera, PlaneGeometry, RedFormat, RepeatWrapping, Scene,
  ShaderMaterial, Vector3, WebGLRenderer, WebGLRenderTarget,
} from 'three';
import {riverPath, riverTime, riverFov, span, easing} from './riverPath.js';
import {riverClouds} from './riverClouds.js';
import {createPuntsman} from './puntsman.js';
import {createWash,atmosphere,striations} from './riverInk.js';
import {createRiverLife} from './riverLife.js';
import {softenMesh} from './riverSurface.js';
import {ferryShade,shadowInk,ferryInk} from './riverShade.js';
import {riverSize,starboard} from './riverQuality.js';
import {riverShore} from './riverShore.js';
import {createCulling} from './riverCull.js';

// Each stretch has a lightweight bank until the models load. The boat
// travels towards -Z. All paint colours below are specified in display RGB.
const TAU = Math.PI * 2;
const up = new Vector3(0,1,0);
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
const mix = (a, b, t) => a + (b - a) * t;
const mid = (a, b, t) => a.map((x, i) => mix(x, b[i], t));
const rgb = hex => [hex >> 16, hex >> 8 & 255, hex & 255];
function seedRandom(seed) {
  return () => {
    seed = Math.imul(1664525, seed) + 1013904223 | 0;
    return (seed >>> 0) / 4294967296;
  };
}

function brush(rng) {
  const points = [], shades = [];
  function tri(a, b, c, tint, value = 1, random = rng) {
    const x = b[0]-a[0], y = b[1]-a[1], z = b[2]-a[2];
    const i = c[0]-a[0], j = c[1]-a[1], k = c[2]-a[2];
    const nx = y*k-z*j, ny = z*i-x*k, nz = x*j-y*i;
    // A washed skylight above, brighter highlights on the sunlit ridges.
    const l = Math.hypot(nx, ny, nz) || 1;
    const shade = value * (.81 + .18*Math.abs(ny/l) + .1*Math.abs((nx+ny*.4-nz*.5)/l) + random()*.065);
    const [r,g,h] = rgb(tint).map(v => Math.min(255, Math.round(v * shade)));
    points.push(...a, ...b, ...c);
    shades.push(r,g,h, r,g,h, r,g,h);
  }
  function quad(a, b, c, d, tint, v = 1) {
    tri(a,b,c,tint,v);
    tri(a,c,d,tint,v);
  }
  function box(x,y,z,w,h,d,tint) {
    const ring = y => [[x-w*.5,y,z-d*.5],[x+w*.5,y,z-d*.5],[x+w*.5,y,z+d*.5],[x-w*.5,y,z+d*.5]];
    const a = ring(y-h*.5), b = ring(y+h*.5);
    quad(...b,tint);
    quad(...a,tint,.72);
    for(let i=0;i<4;i++) quad(a[i],a[(i+1)%4],b[(i+1)%4],b[i],tint);
  }
  // Tapered, arbitrarily oriented poles for branches, railings and spars.
  function pole(a,b,r,tint,end=r,n=5) {
    const x=b[0]-a[0], y=b[1]-a[1], z=b[2]-a[2];
    const len = Math.hypot(x,y,z) || 1, h = Math.hypot(x,z);
    const u = h ? [z/h,0,-x/h] : [1,0,0];
    const v = [y*u[2]/len,(z*u[0]-x*u[2])/len,-y*u[0]/len];
    let p, q;
    for(let i=0; i<=n; i++) {
      const t=i*TAU/n;
      const d = u.map((l,k)=>l*Math.cos(t)+v[k]*Math.sin(t));
      const s = a.map((l,k)=>l+d[k]*r), e=b.map((l,k)=>l+d[k]*end);
      if(i) {
        tri(p,s,q,tint);
        if(end) {
          tri(s,e,q,tint);
          tri(q,e,b,tint);
        }
      }
      p=s; q=e;
    }
  }
  // Chipped boulders, flattened tufts of needles, lanterns and blossom.
  function stone(x,y,z,w,h,d,tint,n=7) {
    const top = [x+w*(rng()-.5)*.65,y+h,z+d*(rng()-.5)*.6], low=[x,y-h,z];
    let first,prev;
    for(let i=0;i<=n;i++) {
      const t=i/n*TAU;
      const p=i===n ? first : [x+w*Math.cos(t)*(.75+rng()*.45),y+h*(rng()-.3)*.72,z+d*Math.sin(t)*(.85+rng()*.4)];
      if(i) { tri(top,prev,p,tint,1.11); tri(low,prev,p,tint,.83); }
      else first=p;
      prev=p;
    }
  }
  function finish(material) {
    const geo = new BufferGeometry();
    geo.setAttribute('position', new BufferAttribute(new Float32Array(points),3));
    geo.setAttribute('pigment', new BufferAttribute(new Uint8Array(shades),3,true));
    geo.computeBoundingSphere();
    return new Mesh(geo, material);
  }
  return {tri,quad,box,pole,stone,finish};
}

const pineInk = [0x31493d,0x3f6554,0x426354,0x284c45,0x66816a];
const stoneInk = [0x73837b,0x556a68,0x94a394,0x677873,0xb1aa93];
const wood=0x763e29, gold=0xe3b46f, roof=0x2b4346, red=0xc74627;
// Build clusters of broken silhouettes, with small warm accents above each
// bough. Use a separate seed so foliage detail never moves the river banks.
function foliage(b,x,y,z,w,h,d,pink,ink){
  const random=seedRandom(Math.trunc(x*19305+z*2557+y*93283));
  const shades=pink?[0xd57769,0xee9c86,0xf8bda4,0xffdfc5]:[0x183a37,0x315347,ink,0x809567];
  for(let i=0;i<12;i++){
    const a=i*2.399+random()*.4;
    const t=.45+random()*.62;
    const u=x+Math.cos(a)*w*t, v=y+(random()-.42)*h*1.5, l=z+Math.sin(a)*d*t;
    const size=w*(.14+random()*.26);
    const dx=Math.cos(a)*size, dz=Math.sin(a)*size;
    const tip=[u+dx,v+size*(random()-.44),l+dz];
    const base=[u-dx,v,l-dz];
    const slope=size*(pink?.59:.285);
    const color=shades[Math.floor(random()*3)];
    b.tri(base, [u-dz*.76,v-slope,l+dx*.76],tip,color,.98,random);
    b.tri(base, [u+dz*.89,v+slope,l-dx*.89],tip,
      shades[v>=y&&i%3===0?3:2],1.1,random);
  }
}

function tree(b,r,x,y,z,h,pink=false) {
  const tilt=(r()-.5)*.62*h;
  const crown=[x+tilt,y+h,z], bend=[x+tilt*.28,y+.51*h,z+.08*h];
  b.pole([x,y,z],bend,h*.046,0x463e34,h*.033,4);
  b.pole(bend,crown,h*.035,0x463e34,h*.011,4);
  for(let i=0;i<5;i++) {
    const t=i*2.42+r()*.6, d=h*(1-i*.17)*(.32+r()*.16);
    const start=mid(bend,crown,i/5);
    const end=[start[0]+Math.cos(t)*d,start[1]+.13*h,start[2]+Math.sin(t)*d];
    b.pole(start,end,h*.021,0x463e34,.007,3);
    for(let j=0;j<3;j++) {
      const color = pink ? [0xe79888,0xffdcbb,0xf6bdac][j] : pineInk[Math.floor(r()*5)];
      const a=end[0]+(r()-.5)*h*.25, c=end[1]+h*.043*j, e=end[2]+(r()-.5)*h*.18;
      const width=h*(.19+r()*.09), height=h*(pink?.145:.076);
      b.stone(a,c,e,width*.84,height*.83,h*.155,color,6);
      if(h>2.6||pink)foliage(b,a,c,e,width,height,h*.18,pink,color);
    }
  }
}

// Uneven ridges following the grain of the rock, with dark vertical folds,
// lighter high faces and a misty foot. Keep the river corridor clear.
function mountain(b,r,x,z,w,h,d,far) {
  const sides=far?13:22, bands=far?6:10, tilt=(r()-.5)*w*.76;
  const ridge=Array.from({length:sides},()=>.71+r()*.48);
  const summit=Array.from({length:sides},()=>r()*.13);
  let last;
  for(let j=0;j<=bands;j++) {
    const u=j/bands;
    const a=ridge.map((f,i)=>{
      const t=i*TAU/sides, radius=(.17+Math.pow(1-u,1.36)*.87)*f;
      return [x+u*tilt+Math.cos(t)*radius*w+(r()-.5)*w*.055,
        -1+u*h*(1-summit[i])+(r()-.5)*.48,
        z+Math.sin(t)*radius*d+Math.sin(u*8)*w*.062];
    });
    for(let i=0;i<sides;i++) {
      const k=(i+1)%sides;
      const tone = Math.cos(i/sides*TAU) * -Math.sign(x);
      if(last) {
        const color = far ? 0x638080 : j===bands ? 0x4f7466 : tone>.74 && ridge[i]>.94 ? 0xb1ad94 : ridge[i]>.9 ? 0x69827a : 0x4f6b69;
        b.quad(last[i],a[i],a[k],last[k],color,.81+ridge[i]*.2);
      }
      if(j===bands) b.tri(a[i],a[k],[x+tilt,h-1,z],0x40685b);
      if(!far && j>3 && r()<.17) b.stone(...a[i],.74,.48,.69,0x345a4e,6);
    }
    last=a;
  }
  if(!far) tree(b,r,x+tilt,h-1.3,z,1.3+r());
}

function lantern(b,x,y,z,s=1) {
  b.pole([x,y,z],[x,y-.68*s,z],.018*s,0x623125,.014*s,3);
  b.stone(x,y-.31*s,z,.19*s,.26*s,.19*s,0xf45622,9);
  b.box(x,y-.52*s,z,.2*s,.06*s,.2*s,gold);
  b.box(x,y-.72*s,z,.04*s,.23*s,.04*s,red);
}

function pavilion(b,x,y,z,size,floors) {
  const p=(a,d,c)=>[x+a*size,y+d*size,z+c*size];
  const beam=(a,d,c,w,h,l,color)=>b.box(...p(a,d,c),w*size,h*size,l*size,color);
  beam(0,.1,0,2.26,.23,2.26,0x86796b);
  beam(0,.25,0,2.36,.13,2.36,0xdcc5a1);
  let level=.3;
  for(let f=0;f<floors;f++) {
    const w=1-f*.12;
    if(floors>1) {
      beam(0,level+.55,0,w*1.51,1.1*w,w*1.51,0xf2d4a4);
      for(let side of [-1,1]) for(let k=-3;k<=3;k++) {
        beam(k*.21*w,level+.55*w,.763*w,.041,.91*w,.04,wood);
        beam(side*.763*w,level+.55*w,k*.21*w,.04,.91*w,.041,wood);
      }
    }
    for(let i of [-1,1]) for(let j of [-1,1]) {
      beam(w*i*.84,level+w*.59,w*j*.84,.11,1.2*w,.11,0x993f24);
      if(j===1 && !f) lantern(b,...p(i*w*1.1,level+1.11*w,w*1.05),size*.71);
    }
    const top=level+1.09*w;
    beam(0,top,0,2.05*w,.15,2.05*w,wood);
    beam(0,top+.11,0,2.11*w,.055,2.11*w,gold);
    for(let side=0;side<4;side++) {
      const a=side*Math.PI*.5;
      // Curved eaves and raised hips, with narrow ridges at each corner.
      const tile=(u,v)=>{
        const rad=v*w*1.38;
        return p(rad*(Math.cos(a)+u*Math.sin(a)),
          top+w*(.13+.84*(1-v)**2+.24*Math.abs(u)**3*v**2),
          rad*(Math.sin(a)-u*Math.cos(a)));
      };
      for(let k=-4;k<4;k++) {
        const lo=k/4, hi=(k+1)/4;
        for(let j=0;j<4;j++) {
          const v=j/4, t=(j+1)/4;
          b.quad(tile(lo,v),tile(hi,v),tile(hi,t),tile(lo,t),k%2?roof:0x365155);
          if(k===-4) b.pole(tile(lo,v),tile(lo,t),size*.038,0x849188,size*.038,4);
        }
        b.pole(tile(lo,1),tile(hi,1),size*.038,roof,size*.038,4);
      }
    }
    level=top+.62*w;
  }
  b.pole(p(0,level+.05,0),p(0,level+.83,0),.084*size,roof,.002,7);
  b.stone(...p(0,level+.42,0),.11*size,.14*size,.11*size,gold);
}

function bridge(b) {
  const parts=36;
  const point=(i,y,z)=>{
    const x=22*(i/parts-.5);
    return [x, y+Math.max(0,1-(x/11)**2)*3.75,z];
  };
  for(let i=0;i<parts;i++) {
    const a=point(i,1.53,-1.12), c=point(i+1,1.53,-1.12);
    b.quad(a,c,point(i+1,1.53,1.12),point(i,1.53,1.12),0xcbbea1);
    const arch=(n,z)=>{
      const x=22*(n/parts-.5);
      return [x, -.6+4.93*Math.sqrt(Math.max(0,1-(x/7.92)**2)),z];
    };
    b.quad(arch(i,-1.1),arch(i,1.1),arch(i+1,1.1),arch(i+1,-1.1),0x726d60);
    for(let z of [1.1,-1.1]) {
      b.quad(point(i,1.53,z),point(i+1,1.53,z),arch(i+1,z),arch(i,z),i%2?0xaaa18c:0xb8ad95);
      b.pole(arch(i,z),arch(i+1,z),.14,0xd8cba9,.14,4);
      for(let h of [1.53,1.91,2.26]) b.pole(point(i,h,z),point(i+1,h,z),.066,h===1.53?0x655e54:0x8a492c,.066,4);
      if(!(i%2)) {
        b.box(...point(i,1.95,z),.19,1,.19,0xdbcbae);
        b.stone(...point(i,2.52,z),.16,.19,.16,0xede2c3);
      }
    }
  }
}

function scenery(index, material, rng, upgrades) {
  const b=brush(rng);
  const details=[];
  // The initial lightweight buildings use local coordinates too. Installing
  // Blender geometry never changes the positions of the camera or lights.
  function building(x,y,z,size,floors){
    const base=brush(rng);
    if(floors)pavilion(base,0,0,0,1,floors);
    else bridge(base);
    const model=base.finish(material);
    model.position.set(x,y,z);
    model.scale.setScalar(size);
    details.push(model);
    upgrades.set(model,['Bridge','Kiosk','Terrace','Library'][floors]);
  }
  // Download placeholders have their own random stream. Their density
  // should not change any of the permanent landmarks.
  const proxyRandom=seedRandom(72910+index);
  const base=brush(proxyRandom);
  for(const side of [-1,1]){
    const r=proxyRandom;
    mountain(base,r,side*(29+r()*9),-9,17,24+r()*17,19,true);
    mountain(base,r,side*(19+r()*4),-8,12,10+r()*11,19,true);
    for(let i=0;i<9;i++){
      const z=(i-4)*4.59,x=side*(11.4+1.1*Math.sin(z*.19+index*2)+r());
      base.stone(x,-1,z,5+r(),3.2+r()*1.7,5.8,stoneInk[i%5],9);
      base.stone(x-side*3.2,-.18,z+r()*1.6,1.96,.55+r()*1.24,2.74,stoneInk[(i+1)%5]);
      if(i%3===1)tree(base,r,x-side*1.3,.66,z,2.1+r()*2.7,(i+index)%4===0);
    }
  }
  // All six landmarks are above the same waterline. The camera comes to
  // rest twelve units upstream, leaving a safe margin at the bridge arch.
  if(index===0 || index===4) {
    const s=index===0?-1:1;
    for(let i=0;i<20;i++) b.box(s*(4.25+i*.31),.62,1,.29,.15,2.18, i%2?0x9f643a:0xbb8250);
    for(let i=0;i<=4;i++) for(let z of [0,2]) {
      const x=s*(4.24+i*1.43);
      b.pole([x,-.62,z],[x,1.29,z],.097,wood,.097,7);
      if(i<4) b.pole([x,1.07,z],[x+s*1.43,1.07,z],.041,wood);
      if(i===0) lantern(b,x,1.34,z+.14,.71);
    }
    if(index===0) {
      building(-6.4,.64,1,1.56,1);
      base.stone(8.2,.4,-4,3.4,3.7,3.2,0x9a9f89);
      tree(base,proxyRandom,7.6,3.2,-4,4.6,true);
    } else {
      b.box(9,1,-2,5.9,2.1,6.5,0x8e8a73);
      building(8.5,2,-2,2.04,3);
      building(8,1.22,-8.4,1.35,2);
    }
  }
  if(index===1) {
    // Above the falls a second path crosses the gorge. The spires are
    // rooted outside the channel, so the boat can pass under the deck.
    const ledge=(x,y,z,w)=>{
      for(let k=0;k<9;k++){
        const t=k*TAU/9;
        const a=[x+Math.sin(t)*w*.59,-1,z+Math.cos(t)*w*.72];
        const c=[x+Math.sin(t)*w*.43,y-rng()*1.17,z+Math.cos(t)*w*.5];
        b.pole(a,c,w*(.43+rng()*.16),stoneInk[k%5],w*.32,7);
        b.stone(...c,w*.46,.79,w*.36,pineInk[k%5]);
      }
      b.box(x,y-.36,z,w*1.33,.7,w*1.27,0x647772);
    };
    ledge(-7.76,14.77,-8.33,3.11);
    ledge(10.37,13.41,-11.36,3.08);
    building(-7.76,14.77,-8.33,1.51,2);
    tree(b,rng,10.61,13.2,-11.7,3.33);
    tree(b,rng,-9.48,14.23,-7.15,2.21);
    const deck=(t,y,side)=>[mix(-6.19,8.8,t),mix(14.76,13.47,t)-1.53*Math.sin(t*Math.PI)+y,
      mix(-8.33,-11.36,t)+side*.48];
    for(let j=0;j<32;j++){
      const a=j/32,c=(j+1)/32;
      b.quad(deck(a,0,1),deck(c,0,1),deck(c,0,-1),deck(a,0,-1),j%2?wood:0x966e4c);
      for(const side of [-1,1]){
        b.pole(deck(a,0,side),deck(c,0,side),.057,wood,.057,3);
        b.pole(deck(a,.89,side),deck(c,.89,side),.033,wood,.033,3);
        if(j%2===0)b.pole(deck(a,0,side),deck(a,.96,side),.041,wood,.041,3);
      }
    }

    // The lip throws the stream outward. Layer small ribbons of foam
    // over the uninterrupted sheet so gaps never expose a floating edge.
    const fall=(x,t,depth)=>[x-1.43*t,8.4-8.35*t*t,-.91+2.4*t+depth];
    for(let j=0;j<19;j++) {
      const x=5.37+j*.12, depth=rng()*.13;
      const color = j%3===0 ? 0xfaf3d8 : 0xd1e8df;
      for(let k=0;k<10;k++){
        const a=k/10, c=(k+1)/10;
        b.quad(fall(x,a,0),fall(x+.13,a,0),fall(x+.13,c,0),fall(x,c,0),0x91c7bf);
        b.quad(fall(x,a,depth),fall(x+.08,a,depth),fall(x+.08,c,depth),fall(x,c,depth),color);
      }
      b.stone(x-1.52,.09,1.5+rng()*.7,.4,.19+rng()*.32,.45,0xf8f3e3,5);
    }
    tree(base,proxyRandom,9,8.6,-1,3.45);
  }
  if(index===2 || index===5) {
    const s=index===2?-1:1, height=index===2?2.37:5.66;
    b.box(8*s,height-.26,0,4.56,.77,4.56,0xad9b7d);
    building(8*s,height,0,index===2?1.95:1.73,index===2?1:2);
    tree(base,proxyRandom,10*s,height*.78,-2.7,4.45,true);
    for(let j=0;j<18;j++) b.box(7*s, .21+(height-.21)*j/18,7.6-.36*j,1.4,.42,.42,0xcbbd98);
  }
  if(index===3) building(0,0,0,1,0);
  const mesh=new Group();
  if(index<6 && index!==3)mesh.add(b.finish(material));
  const proxy=base.finish(material);
  proxy.name='bank';
  mesh.add(proxy);
  for(const detail of details)mesh.add(detail);
  mesh.position.z=-index*span-12;
  return mesh;
}

function banks(material) {
  const rng=seedRandom(86775);
  const b=brush(rng);
  const z=-span-12;
  b.quad([5.36,8.39,z-.91],[7.7,8.39,z-.91],[7.9,8.4,z-5.1],[5.6,8.4,z-5.1],0xdef3e5);
  for(let i=0;i<42;i++){
    b.stone(4+rng()*2.83,.06,z+2+rng()*.94,.13+rng()*.29,.08+rng()*.29,.19,0xe1f4e7,5);
  }
  tree(b,rng,5.92,7.97,z-5.72,2.56);
  // Small curved blades along the waterline, in clumps sheltered by rocks.
  for(let stage=0;stage<6;stage++)for(const side of [-1,1]){
    for(let i=0;i<8;i++){
      const x=(5.66+rng()*.82)*side,bank=-stage*span-26+i*4.4+rng();
      for(let k=0;k<12;k++){
        const a=x+(rng()-.5)*.46,c=bank+(rng()-.5)*.71;
        const lean=(rng()-.56)*1.1,h=.26+rng()*.69,tip=c+rng()*.72;
        const left=[a+.26*lean-.021,h*.69,c+.17],right=[a+.26*lean+.021,h*.69,c+.17];
        const tone=k%4===0?0xa59c61:pineInk[k%5];
        b.quad([a-.022,-.03,c],[a+.022,-.03,c],right,left,tone);
        b.tri(left,right,[a+lean,h,tip],tone,1.16);
      }
    }
  }
  return b.finish(material);
}

function ferry(material,rng) {
  const b=brush(rng);
  // A shallow wooden hull with a raised prow, curved red awning and gold
  // battens. Bow and stern occupy different heights above the river.
  const edge=(s,t,h)=>[s*(.13+.51*(1-t*t))*(1+h*.14),.09+h*.41+.29*t**4-.055*t,t*2.67];
  for(let i=0;i<20;i++) {
    const a=i*.1-1, c=a+.1;
    for(let side of [-1,1]) {
      for(let j=0;j<3;j++) {
        const at=(t,h)=>edge(side,t,(h-1)/3);
        b.quad(at(a,j),at(c,j),at(c,j+1),at(a,j+1),[0x3a281f,0x805036,0xb37840][j]);
      }
      b.quad(edge(side,a,.66),edge(side,c,.66),edge(side,c,1),edge(side,a,1),0x563222);
      b.pole(edge(side,a,1),edge(side,c,1),.032,gold,.032,4);
    }
    b.quad(edge(-1,a,.68),edge(1,a,.68),edge(1,c,.68),edge(-1,c,.68),i%2?0xbd8a58:0xb5804d);
  }
  for(let t of [-1,1]) b.quad(edge(-1,t,-.33),edge(-1,t,1),edge(1,t,1),edge(1,t,-.33),0x75472c);
  for(let x of [-.55,.55]) {
    for(let z of [-1,.02,1.04]) b.pole([x,.42,z],[x,1.48,z],.044,0x673c27);
    b.pole([x,.73,-1.06],[x,.73,1.09],.04,wood);
    b.pole([x,1.45,-1.18],[x,1.45,1.18],.046,gold);
    b.box(x,.54,0,.1,.21,1.95,wood);
  }
  const arc=(i,z,d=0)=>[(.77+d)*Math.cos(i*Math.PI/14),1.38+(.57+d)*Math.sin(i*Math.PI/14),z];
  for(let i=0;i<14;i++) {
    b.quad(arc(i,-1.17),arc(i+1,-1.17),arc(i+1,1.17),arc(i,1.17),i%2?0xdf4224:0xd5361a);
    for(let z of [-1.17,-.59,0,.59,1.17]) b.quad(arc(i,z-.021,.012),arc(i+1,z-.021,.012),
      arc(i+1,z+.021,.012),arc(i,z+.021,.012),Math.abs(z)>1?gold:0x943526);
  }
  lantern(b,-.52,1.49,1.08,.86);
  return b.finish(material);
}

// One small tiled random field doubles as paper grain and soft cloud wash.
const ink = `
  uniform sampler2D paper;
  uniform float clockTime, reflection, evening;
  float noiseAt(vec2 p) { return texture2D(paper,p / 128.).r; }
  float wash(vec2 p) {
    return noiseAt(p)*.54+noiseAt(p*2.31)*.27+noiseAt(p*5.23)*.13+noiseAt(p*12.)*.06;
  }
  float grain() { return (noiseAt(gl_FragCoord.xy)-.5)*.044; }
  float daylight() { return smoothstep(0.,.19,evening)*(1.-smoothstep(.27,.56,evening)); }
  float dusk() { return smoothstep(.37,.56,evening); }
  float night() { return smoothstep(.56,1.,evening); }
  vec3 mistTone() {
    vec3 haze=mix(vec3(.98,.927,.814),vec3(.624,.907,.963),daylight());
    return mix(mix(haze,vec3(1.,.72,.48),dusk()),vec3(.29,.468,.609),night());
  }
`;
const worldVertex = `
  uniform float reflection,clockTime;
  attribute vec3 pigment,stoneTint,sprig,restCoord;
  varying float bough;
  varying vec3 patina, vSprig, curve;
  varying vec3 vDye, point;
  varying vec4 binding;
  void main(){
    vDye=pigment;
    patina=stoneTint;
    vSprig=sprig;
    binding=dot(restCoord,restCoord)>0.?vec4(restCoord,1.):vec4(position,0.);
    bough=0.;
    vec3 n=normal;
    vec4 local=vec4(position,1.);
    #ifdef USE_INSTANCING
      local=instanceMatrix*local;
      // Inverse transpose for rotated, non-uniformly scaled instances.
      mat3 basis=mat3(instanceMatrix);
      n=basis*(n/vec3(dot(basis[0],basis[0]),dot(basis[1],basis[1]),dot(basis[2],basis[2])));
      if(stoneTint.g==0.){
        // Sway the whole crown coherently and pin the root to the bank.
        bough=1.;
        float breeze=clockTime*.82+instanceMatrix[3].z*.54+instanceMatrix[3].x*.37;
        float tips=smoothstep(.12,.58,length(position.xz))*smoothstep(.12,.43,position.y);
        float flutter=sin(breeze*3.2+position.x*11.+position.z*8.);
        local.x+=position.y*position.y*(.094*sin(breeze)+.025*sin(breeze*2.7));
        local.yz+=tips*vec2(.039*flutter,.044*sin(breeze*1.53+position.y*12.));
      }
    #endif
    curve=mat3(modelMatrix)*n;
    point=(modelMatrix*local).xyz;
    vec3 viewPoint=point;
    viewPoint.y*=reflection;
    gl_Position=projectionMatrix*viewMatrix*vec4(viewPoint,1.);
  }
`;
const landShader = ink + atmosphere + striations + shadowInk + ferryInk + `
  varying vec3 patina, vSprig, curve;
  varying vec4 binding;
  varying float bough;
  varying vec3 point,vDye;
  uniform sampler2D foliageInk;
  uniform vec3 portLamp,starboardLamp;
  void main(){
    vec3 facet=cross(dFdx(point),dFdy(point));
    if(point.y<0.)discard;
    vec3 dye=vDye;
    if(vSprig.z>.5){
      vec4 brush=texture2D(foliageInk,vSprig.xy);
      if(brush.a<.39)discard;
      dye*=brush.rgb;
    }
    vec3 eye=cameraPosition;
    eye.y*=reflection;
    vec3 normal=normalize(dot(curve,curve)>.000001?curve:facet);
    if(dot(eye-point,normal)<0.)normal=-normal;
    vec2 p = point.xy + point.z * vec2(.63,.07);
    float d=length(point.xz-cameraPosition.xz);
    vec3 color;
    bool bare=abs(point.x)>3.9 && dye.g>=dye.r*.98 && dye.b>.25 && dye.r>.24
      && dye.g<.69 && abs(dye.g-dye.b)<.102;
    if(patina.g>0. || (bare && bough<.5)){
      color=cliffInk(dye,point,normal,d);
    }else{
      float thread=texture2D(scroll,p*vec2(.18,.061)).a-.5;
      color=dye*(1.+thread*.29)+.017;
    }
    // A slant of warm light catches the upper eaves; leave the wet stone
    // and the underside of the roof in cooler, reflected river light.
    float ridge=texture2D(scroll,point.xz*.035+vec2(clockTime*.0014,0.)).r;
    float lit=smoothstep(.15,.88,ridge+point.y*.042-.14);
    color*=mix(vec3(.81,.93,.97),vec3(1.16,1.05,.937),lit);
    float moon=night(), amber=dusk(), day=daylight();
    float edge=1.-abs(dot(normal,normalize(eye-point)));
    float key=max(0.,dot(normal,keyRay));
    float clear=smoothstep(.17,.86,ridge+point.y*.036);
    float rim=edge*edge*key;
    bool aboard=abs(point.x)<2.6 && abs(point.z-portLamp.z)<4.;
    if(aboard){
      float sky=shelter(point,key);
      key*=sky;
      rim*=sky;
      color=finishFerry(color,binding.xyz,dye,binding.w>.5,key,rim);
      color*=mix(vec3(.59,.684,.774),vec3(1.08,1.05,.994),.29*sky+.63*key+.08*normal.y);
      color+=vec3(.049,.108,.107)*max(0.,-normal.y);
      // River light reaches the cheekbones even under a wide straw brim.
      if(binding.w>.5){
        float skin=smoothstep(.14,.38,dye.r-dye.b)*smoothstep(1.24,1.36,binding.y)
          *(1.-smoothstep(1.46,1.51,binding.y));
        color+=skin*(1.-sky)*vec3(.148,.084,.057);
      }
    }else{
      color*=.89+.276*key;
    }
    if(bough>.5){
      vec2 leaf=vec2(point.x+.76*point.z,point.y)*.61+clockTime*vec2(.015,.004);
      float gaps=smoothstep(.38,.75,texture2D(scroll,leaf).a);
      color*=mix(vec3(.64,.77,.85),vec3(1.25,1.12,.99),.46*gaps+.4*key+.14*clear);
      color+=sunlight()*(gaps*.123*key+rim*.12);
      // Break up the broad washes with small flecks of pollen or pine tips.
      vec4 fleck=texture2D(scroll,leaf*1.64);
      color*=.85+.22*fleck.r-.24*fleck.g;
      color+=vec3(1.,.937,.674)*(.17*fleck.b+.24*smoothstep(.66,.82,fleck.a));
    }
    if (point.z < -46. && point.z > -52. && dye.b>.68 && dye.g>.7 && point.x>3. && point.x<8.) {
      float streaks=noiseAt(vec2(point.x*20.,point.y*.68+clockTime*4.7));
      color=mix(color,vec3(1.,1.,.945),smoothstep(.39,.75,streaks)*.63);
    }
    vec3 washColor=mix(vec3(1.),vec3(.901,1.092,1.128),day);
    washColor=mix(washColor,vec3(1.12,.821,.67),amber);
    washColor=mix(washColor,vec3(.29,.414,.634),moon);
    color=color*washColor+moon*vec3(.007,.043,.084);
    color+=sunlight()*(.066*clear*key+.165*rim);
    // Soft, local pools of light on the ferryman, hull and canopy.
    if(aboard){
      vec3 a=portLamp-point,b=starboardLamp-point;
      float light=(.26+max(0.,dot(normal,normalize(a))))/(1.+4.6*dot(a,a));
      light+=(.26+max(0.,dot(normal,normalize(b))))/(1.+4.6*dot(b,b));
      color+=vec3(1.,.57,.215)*light*(.08+amber*.46+moon*.93);
    }
    // The amber panels of the lattice windows and lanterns keep their heat.
    float warm=smoothstep(.72,.94,dye.r)*(1.-smoothstep(.43,.66,dye.b));
    warm*=smoothstep(.16,.36,dye.g);
    bool study=point.y>2.3 && point.x>5. && (abs(point.z+166.)<8. || abs(point.z+202.)<3.);
    bool retreat=point.y>14.7 && point.x< -5. && abs(point.z+58.33)<2.;
    if(study || retreat){
      float paperLight=smoothstep(.56,.73,dye.r)*smoothstep(.076,.155,dye.g-dye.b);
      color=mix(color,vec3(1.,.714,.321),paperLight*moon);
    }
    // Keep the boatman's face, scarf, straw and bamboo out of the emissive
    // window mask. Ground his boots in a soft shadow on the planks.
    if(aboard){
      vec2 across=normalize(starboardLamp.xz-portLamp.xz);
      vec2 off=point.xz-.5*(starboardLamp.xz+portLamp.xz);
      vec2 deck=vec2(dot(off,across),dot(off,vec2(-across.y,across.x)));
      float shade=length((deck-vec2(-.04,.73))*vec2(2.26,2.64));
      if(point.y<.49)color*=.58+.42*smoothstep(.08,1.1,shade);
      warm*=1.-smoothstep(.15,.45,deck.y);
    }
    color+=warm*(.21*amber+.79*moon)*vec3(.68,.366,.066);
    // In shadow the light sandstone under the reeds takes on a green wash.
    if(point.y<1.15 && dye.b>.45 && abs(point.x)>4.9 && dye.r<.85)
      color*=vec3(.78,.875,.84);
    color=driftingMist(color,point,d);
    gl_FragColor=vec4(color+grain(),1.);
  }
`;
const skyVertex = `
  varying vec3 ray;
  void main(){
    vec3 v=vec3(position.x/projectionMatrix[0][0],position.y/projectionMatrix[1][1],-1.);
    ray=v*mat3(viewMatrix);
    gl_Position=vec4(position.xy,1.,1.);
  }
`;
const skyShader = ink + atmosphere + `
  varying vec3 ray;
  void main(){
    vec3 dir=normalize(ray);
    dir.y*=reflection;
    vec2 v=dir.xy;
    float moon=night(), amber=dusk();
    vec3 solar=lightRay();
    float dist=length(dir-solar);
    float sun=1.-smoothstep(.047,.049,dist);
    vec3 zenith=mix(vec3(.467,.714,.748),vec3(.627,.277,.28),amber);
    zenith=mix(zenith,vec3(.138,.64-evening*.52,.756),daylight());
    zenith=mix(zenith,vec3(.014,.062,.154),moon);
    vec3 sky=mix(mistTone(),zenith,smoothstep(.03,.50,v.y));
    vec2 field=dir.xy*92.;
    float star=noiseAt(floor(field)+.5);
    sky+=step(.979,star)*smoothstep(.14,.44,v.y)*moon
      *(1.-smoothstep(.01,.127,length(fract(field)-.5)));
    sky+=sunlight()*(.33*exp(-dist*13.)+.087*exp(-dist*3.6));
    vec3 sunColor=mix(vec3(.88,.296,.122),vec3(1.,.778,.45),smoothstep(-.044,.049,solar.y-v.y));
    sunColor=mix(sunColor,vec3(1.,.984,.782),daylight());
    sky=mix(sky,mix(sunColor,vec3(1.,.984,.835),moon),sun);
    // Two winds move across the sky at different speeds.
    vec2 uv=vec2(dir.x+.33*dir.z,dir.y)*vec2(.65,2.8);
    vec4 curl=texture2D(scroll,uv+vec2(.0019*clockTime,0.));
    vec2 cirrus=uv*vec2(1.29,2.26)+vec2(-.0036*clockTime,curl.a*.18);
    float wool=texture2D(scroll,cirrus).a;
    float clouds=smoothstep(.32,.73,curl.a*.57+wool*.43);
    vec3 cloudTint=mix(vec3(1.,.985,.88),vec3(1.,.81,.57),amber);
    cloudTint=mix(cloudTint,vec3(.871,.969,.986),daylight());
    cloudTint=mix(cloudTint,vec3(.49,.679,.725),moon);
    sky=mix(sky,cloudTint,clouds*(.78-.44*moon)*(1.-.65*sun));
    sky+=sunlight()*.08*smoothstep(.58,.765,wool);
    gl_FragColor=vec4(sky+grain(),1.);
  }
`;
const waterVertex = `
  varying vec3 point;
  void main(){
    point=(modelMatrix*vec4(position,1.)).xyz;
    gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
  }
`;
const waterShader = ink + atmosphere + shadowInk + `
  varying vec3 point;
  uniform sampler2D mirrored;
  uniform vec2 dimensions;
  uniform vec3 impact;
  uniform float locationZ, speed, heading;
  void main(){
    vec2 v=point.xz;
    float d=length(v-cameraPosition.xz);
    float w = sin(v.y*13.+v.x*1.2-clockTime*1.2);
    vec2 p=vec2(v.x*1.8,v.y*10.)+vec2(clockTime*.26,-clockTime*1.5);
    float wave=wash(p)-.5;
    vec2 uv=gl_FragCoord.xy/dimensions;
    vec2 bend=vec2(wave*.011,wave*.043+w*.0018);
    vec3 other=texture2D(mirrored,uv+bend).rgb;
    vec3 jade=mix(vec3(.306,.581,.534),vec3(.745,.844,.727),smoothstep(2.,32.,d));
    jade*=mix(vec3(1.),vec3(.61,1.09,1.33),daylight());
    jade*=mix(vec3(1.),vec3(1.12,.873,.721),dusk());
    jade=mix(jade,vec3(.038,.235,.271),night());
    float fresnel=clamp(1.-cameraPosition.y/d,.12,.95);
    vec3 color=mix(jade,other,.29+.55*fresnel*fresnel);
    color+=wave*.063;
    // Darken the base of the stone arch and the lee of the near bank.
    float arch=1.-smoothstep(1.15,4.1,abs(v.y+126.));
    float shore=smoothstep(3.24,7.22,abs(v.x)+wave*.41);
    color*=1.-.255*arch-.173*shore;
    vec2 fromHull=v-vec2(0.,locationZ);
    vec2 local=mat2(cos(heading),sin(heading),-sin(heading),cos(heading))*fromHull;
    float ring=length(local*vec2(1.08,.41));
    color*=.68+.32*smoothstep(.4,1.42,ring);
    if(ring<3.2)color*=1.-(1.-shelter(point,1.))*(.198-.132*night());
    float ripples=smoothstep(.84,1.,sin(ring*19.-clockTime*3.+wave*.78));
    float decay=smoothstep(.78,.96,ring)*(1.-smoothstep(1.12,2.54,ring));
    float trail=smoothstep(.84,.98,cos((abs(v.x)-fromHull.y*.28)*14.+wave*3.))
      *smoothstep(.4,2.,fromHull.y)*(1.-smoothstep(2.3,8.,fromHull.y))*speed;
    vec2 toward=normalize(v-cameraPosition.xz);
    float axis=length(toward-normalize(lightRay().xz));
    float gleam=(1.-smoothstep(.002,.133,axis))*smoothstep(.05,.25,wave)*smoothstep(6.,21.,d);
    gleam*=1.-arch*.72;
    float flash=smoothstep(.252,.38,wave)*.29+gleam*.74+(.17+.67*abs(wave))*ripples*decay+.21*trail;
    // The pole cuts the surface here. Leave the disturbance in the water
    // while the ferry passes it, rather than attaching it to the boat.
    float age=clockTime-impact.z;
    if(age<1.88){
      float ringFront=length(v-impact.xy)-.055-age*.53+wave*.034;
      float foam=1.-smoothstep(.005,.049,min(abs(ringFront),abs(ringFront+.142)));
      flash+=foam*(1.-smoothstep(.07,1.88,age))*(.81+wave*.42);
    }
    vec3 glint=mix(vec3(1.,.981,.835),vec3(1.,.735,.364),dusk());
    glint=mix(glint,vec3(.68,.91,.94),night());
    color=mix(color,glint,clamp(flash,0.,1.));
    // Broken, warm reflections spread aft from the two stern lamps.
    vec2 trailLight=abs(local)-vec2(.82,1.15);
    float glow=exp(-6.*abs(trailLight.x)-1.6*abs(trailLight.y));
    color+=vec3(.88,.449,.109)*glow*(.6+wave)*evening;
    // A moving layer of low vapour above the reflected landscape.
    float drift=texture2D(scroll,v*vec2(.048,.022)+vec2(clockTime*.005,.07)).a;
    color=mix(color,mountainAir(),smoothstep(8.,50.,d)*smoothstep(.18,.8,drift)*.44);
    gl_FragColor=vec4(mix(color,mistTone(),smoothstep(41.,114.,d))+grain(),1.);
  }
`;

// Seven peaks at the far end of the gorge give a pale moving backdrop
// behind the near cliffs and the red sun.
function hills(material,rng) {
  const b=brush(rng);
  for(let i=-3;i<=3;i++) {
    mountain(b,rng,i*15,-95-rng()*20,14+rng()*9,
      i===0?15:20+rng()*15,10,true);
  }
  return b.finish(material);
}

// Points just above the landing, falls, pavilion, bridge, library and terrace.
// A single set of world coordinates anchors the lights and the HTML callout.
const posts=[
  [-6.4,5.48,-11],[5.7,7.37,-50],[-8,7.93,-88],
  [0,6.93,-126],[6.58,7.58,-164.3],[6.25,8.06,-200.4]
];
function beacons(material){
  const b=brush(seedRandom(8281));
  lantern(b,0,.63,0,2.12);
  b.stone(0,-.03,.32,.21,.26,.12,0xffc363,10);
  const model=b.finish(material);
  return posts.map(([x,y,z])=>{
    const light=model.clone();
    light.position.set(x,y,z);
    return light;
  });
}

// Camera-facing glazes share one plane. Mirroring their centers gives the
// river small diffuse reflections without a full-screen bloom pass.
function lamplight(uniforms,boat,lights){
  const material=new ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,blending:AdditiveBlending,
    vertexShader:`
      uniform float reflection;
      varying vec2 local;
      void main(){
        vec4 center=modelMatrix[3];
        center.y*=reflection;
        vec4 view=viewMatrix*center;
        view.xy+=position.xy*length(modelMatrix[0].xyz);
        gl_Position=projectionMatrix*view;
        local=position.xy;
      }`,
    fragmentShader:`
      uniform float clockTime, evening;
      varying vec2 local;
      void main(){
        float a=max(0.,1.-length(local)*2.);
        gl_FragColor=vec4(1.,.553,.138,a*a*(.21+evening*.71+.042*sin(clockTime*4.)));
      }`,
  });
  const plane=new PlaneGeometry();
  function add(parent,x,y,z,size){
    const halo=new Mesh(plane,material);
    halo.position.set(x,y,z);
    halo.scale.setScalar(size);
    parent.add(halo);
  }
  for(const side of [-1,1])add(boat,.823*side,1.28,1.146,1.63);
  lights.forEach(light=>add(light,0,0,0,3.8));
  return material;
}

// Both views use this river. Only the explicit full-screen tour owns gestures.
export function createVoyage(container, initial, reduced=false, {home,levels,light='auto',preview=false}={}) {
  const compact=container.clientWidth<=700||window.matchMedia('(pointer: coarse)').matches||navigator.deviceMemory<=4;
  const renderer = new WebGLRenderer({alpha:false,antialias:true,powerPreference:'low-power',
    ...(home && {canvas:home.canvas,context:home.context})});
  const canvas=renderer.domElement;
  const scene=new Scene();
  const camera=new PerspectiveCamera(50,1,.085,180);
  const rng=seedRandom(15206);
  const grain=new DataTexture(Uint8Array.from({length:128*128},()=>Math.floor(rng()*256)),128,128,RedFormat);
  grain.minFilter=grain.magFilter=LinearFilter;
  grain.wrapS=grain.wrapT=RepeatWrapping;
  grain.needsUpdate=true;
  const mirror=new WebGLRenderTarget(1,1);
  const scroll=createWash(seedRandom(5421));
  const common={
    scroll:{value:scroll},
    foliageInk:{value:null},
    portLamp:{value:new Vector3()},starboardLamp:{value:new Vector3()},
    paper:{value:grain}, clockTime:{value:0}, reflection:{value:1}, evening:{value:0},
  };
  const waterUniforms={
    ...common, mirrored:{value:mirror.texture}, dimensions:{value:[1,1]},
    impact:{value:new Vector3(0,0,-2)},
    locationZ:{value:0}, speed:{value:0}, heading:{value:0},
  };
  const terrain=new ShaderMaterial({
    uniforms:common, vertexShader:worldVertex,fragmentShader:landShader,side:DoubleSide,
  });
  for(const name of ['stoneTint','normal','restCoord','sprig'])terrain.defaultAttributeValues[name]=[0,0,0];
  const sky=new Mesh(new PlaneGeometry(2,2),new ShaderMaterial({
    vertexShader:skyVertex,fragmentShader:skyShader,depthWrite:false,uniforms:common,
  }));
  // Draw sky last among opaque objects to skip occluded fragments.
  sky.renderOrder=10;
  sky.frustumCulled=false;
  const water=new Mesh(new PlaneGeometry(430,515),new ShaderMaterial({
    vertexShader:waterVertex,fragmentShader:waterShader,uniforms:waterUniforms,
  }));
  water.rotation.x=-Math.PI/2;
  water.position.z=-94;
  const clouds=riverClouds(ink,common,seedRandom(895574));
  const boat=ferry(terrain,rng);
  const ridge=hills(terrain,rng);
  const upstream=ridge.clone();
  upstream.rotation.y=Math.PI;
  const life=createRiverLife(brush,terrain);
  const boatman=createPuntsman(brush,terrain);
  boat.add(boatman.group);
  const shade=ferryShade(boat,compact);
  Object.assign(common,shade.uniforms);
  Object.assign(waterUniforms,shade.uniforms);
  let bankDetail,cull;
  const valley=new Group();
  const upgrades=new Map([[boat,'Ferry']]);
  for(let i=0;i<=7;i++) valley.add(scenery(i,terrain,rng,upgrades));
  // Reuse the two stretches beyond the final stop, facing the other way.
  // They fill in both banks behind the first landing, without a second upload.
  for(let i=1;i<=2;i++) {
    const bend=valley.children[i+5].clone();
    bend.rotation.y=Math.PI;
    bend.position.z=i*span-12;
    valley.add(bend);
  }
  scene.add(sky,water,clouds,boat,valley,ridge,upstream,life.group,banks(terrain),riverShore(terrain,seedRandom(6133)));

  const lights=beacons(terrain);
  const halos=lamplight(common,boat,lights);
  let position=clamp(initial-1,0,5), origin=position, target=position;
  const timeOfDay=()=>riverTime(light,levels,preview?position:null);
  common.evening.value=timeOfDay();
  const tip=new Vector3(),axis=new Vector3();
  let submerged=false;
  const point=new Vector3();
  scene.add(...lights);
  function illuminate(grades){
    lights.forEach((light,i)=>{light.visible=grades?.[i]===2;});
    levels=grades;
  }
  illuminate(levels);
  let paused=false,ready=false,warm=0,overBudget=0,quality=1,still=reduced;
  let frame=0, disposed=false, last=0, time=0;
  let duration=0, travel=0, flight=0, departure=0;
  const pointers=new Map();
  let yaw=0, pitch=0, zoom=1, wantYaw=0, wantPitch=0, wantZoom=1;
  let framing=0, frameBoat=false;
  let portrait=0;
  let viewportWidth=1,viewportHeight=1,hasMirror=false;

  function request() {
    if(!disposed && !paused && !frame && !document.hidden) frame=requestAnimationFrame(draw);
  }
  function project() {
    // Scale the focal length rather than dollying into a cliff or bridge.
    camera.fov=riverFov(camera.aspect,portrait,home,zoom);
    camera.updateProjectionMatrix();
  }
  function pause(value){
    paused=value;
    last=0;
    if(value)stop();else request();
  }
  function draw(now) {
    if(!home)return render(now);
    try{render(now);}catch{home.fail();}
  }
  function render(now) {
    frame=0;
    if(disposed || paused || document.hidden) return;
    // Background throttling and slow GPUs both affect frame intervals. Lower
    // the pixel budget first, then render only on demand. Keep the river and
    // all destinations usable without repeatedly switching views.
    if(last && !still){
      const interval=now-last;
      if(interval<((home||compact||!pointers.size)?31:15)){request();return;}
      if(warm++>3 && interval<750){
        const slow=quality===1?55:quality>.7?75:105;
        overBudget=Math.max(0,overBudget+(interval>slow?1:-1));
        if(overBudget>=10){
          overBudget=0;
          if(quality===1){
            quality=.79;
            resize();
            return;
          }
          if(quality>.7){
            quality=.63;
            resize();
            return;
          }
          if(home){still=true;duration=0;}
        }
      }
    }
    const delta=last ? clamp((now-last)*.001,0,.08) : 0;
    last=now;
    if(!still) time+=delta;
    if(travel<duration) {
      travel=Math.min(duration,travel+delta);
      const t=travel/duration;
      position=mix(origin,target,easing(t));
      flight=Math.sin(mix(departure,Math.PI,t));
    } else {
      position=target;
      flight=0;
    }
    const blend=still ? 1 : 1-Math.exp(-delta*(pointers.size?24:13));
    framing=clamp(framing+(frameBoat?1:-1)*(still?1:delta/1.52),0,1);
    const closeup=easing(framing);
    yaw=mix(yaw,wantYaw,blend);
    pitch=mix(pitch,wantPitch,blend);
    if(zoom!==wantZoom) {
      zoom=Math.abs(zoom-wantZoom)<.0001 ? wantZoom : mix(zoom,wantZoom,blend);
      project();
    }
    const glide=home?(1-flight)*Math.sin(time*.29):0;
    const intro=home&&!still?1-easing(Math.min(1,time/4)):0;
    const {x,eyeY,eyeZ,z,turn,aim,down}=riverPath(position,flight,portrait,glide,home,intro);
    common.evening.value=mix(common.evening.value,timeOfDay(),still?1:1-Math.exp(-delta*3.3));
    boat.position.set(0,Math.sin(time*1.28)*.033,z);
    boat.rotation.set(.016*Math.sin(time*1.27),(.52-aim)*(.99-flight*.74),Math.sin(time*.78)*.026);
    boat.updateMatrix();
    // Sweep out to starboard, just inside the nearest rocks, to see the
    // hands and face below the brim. Track a point between the hands and belt.
    point.set(3.53,0,2.72).applyAxisAngle(up,boat.rotation.y);
    const cx=mix(x,starboard(point.x,z+point.z),closeup);
    const cy=mix(eyeY,1.36,closeup), cz=mix(eyeZ,z+point.z,closeup);
    camera.position.set(cx,cy,cz);
    point.set(.25,.984,1.96).applyMatrix4(boat.matrix);
    const reach=eyeZ-z;
    const dx=mix(x+Math.sin(turn)*reach,point.x,closeup)-cx;
    const dy=cy-mix(eyeY-Math.tan(down)*reach,point.y,closeup);
    const dz=cz-mix(eyeZ-Math.cos(turn)*reach,point.z,closeup);
    const pan=Math.atan2(dx,dz)+yaw;
    const tilt=Math.atan2(dy,Math.hypot(dx,dz))+pitch;
    camera.lookAt(cx+Math.sin(pan),cy-Math.tan(tilt),cz-Math.cos(pan));
    common.portLamp.value.set(-.823,1.28,1.146).applyMatrix4(boat.matrix);
    common.starboardLamp.value.set(.823,1.28,1.146).applyMatrix4(boat.matrix);
    ridge.position.z=upstream.position.z=z;
    boatman.update(time,flight);
    tip.copy(boatman.tip).applyMatrix4(boat.matrix);
    if(!submerged && tip.y<=0){
      axis.copy(boatman.axis).transformDirection(boat.matrix);
      tip.addScaledVector(axis,-tip.y/axis.y);
      waterUniforms.impact.value.set(tip.x,tip.z,time);
      submerged=true;
    }else if(tip.y>.012)submerged=false;
    life.update(time,z,flight);
    valley.children.forEach(mesh=>{
      mesh.visible=Math.abs(cz-mesh.position.z)<106;
    });
    const lightweight=compact||quality<1;
    camera.updateMatrixWorld();
    cull?.(camera,lightweight);
    common.clockTime.value=time;
    waterUniforms.locationZ.value=z;
    waterUniforms.speed.value=flight;
    waterUniforms.heading.value=boat.rotation.y;
    // Reflect the same 3D geometry in the water plane, then sample that
    // reduced-resolution image through moving ripples in a second pass.
    shade.draw(renderer,common.evening.value);
    // A stationary phone view can reuse the previous reflection for one
    // frame. Always repaint during a crossing, a gesture or a light change.
    const reuse=lightweight&&hasMirror&&!still&&!intro&&flight===0&&!pointers.size&&
      Math.abs(yaw-wantYaw)+Math.abs(pitch-wantPitch)+Math.abs(zoom-wantZoom)<.0003&&
      Math.abs(common.evening.value-timeOfDay())<.002&&framing===(frameBoat?1:0);
    if(!reuse){
      water.visible=false;
      common.reflection.value=-1;
      bankDetail?.detail(camera,lightweight,true);
      renderer.setRenderTarget(mirror);
      renderer.render(scene,camera);
      renderer.setRenderTarget(null);
      common.reflection.value=1;
      water.visible=true;
    }
    hasMirror=!reuse;
    bankDetail?.detail(camera,lightweight,false);
    renderer.render(scene,camera);
    if(home){
      // Project after render so camera matrices are current. Keep the sign
      // out of the sky during long crossings and out of the controls.
      point.copy(lights[target].position).project(camera);
      const x=(1+point.x)*.5,y=(1-point.y)*.5;
      const visible=point.z<1 && x>.1 && x<.91 && y>.09 && y<.73 && Math.abs(target-position)<.08;
      home.marker.hidden=!visible;
      if(visible){
        home.marker.style.left=(x*100)+'%';
        home.marker.style.top=(y*100)+'%';
      }
      if(!ready && warm>=3){
        ready=true;
        home.ready();
      }
    }
    if(!still)request();
  }
  function resize() {
    const w=Math.max(1,container.clientWidth),h=Math.max(1,container.clientHeight);
    viewportWidth=w;
    viewportHeight=h;
    hasMirror=false;
    const {width,height,mirrorWidth,mirrorHeight}=riverSize(w,h,window.devicePixelRatio,compact,home,quality);
    renderer.setSize(width,height,false);
    mirror.setSize(mirrorWidth,mirrorHeight);
    waterUniforms.dimensions.value=[width,height];
    camera.aspect=w/h;
    portrait=clamp((1.3-w/h)/.72,0,1);
    project();
    last=0;
    request();
  }
  function lookBy(right,down) {
    if(disposed || !Number.isFinite(right) || !Number.isFinite(down)) return;
    wantYaw+=right;
    wantPitch=clamp(wantPitch+down,-.77,.84);
    request();
  }
  function zoomBy(factor) {
    if(disposed || !Number.isFinite(factor) || factor<=0) return;
    wantZoom=clamp(wantZoom*factor,.78,2.6);
    request();
  }
  function resetView() {
    // Take the shortest route home after any number of complete turns.
    yaw=Math.atan2(Math.sin(yaw),Math.cos(yaw));
    wantYaw=wantPitch=0;
    wantZoom=1;
    frameBoat=false;
    request();
  }
  function focusBoat() {
    resetView();
    frameBoat=true;
    wantZoom=1.42+.18*portrait;
    request();
  }
  function wheel(e) {
    if(!e.deltaY) return;
    e.preventDefault();
    const unit=e.deltaMode===1?16:e.deltaMode===2?container.clientHeight:1;
    zoomBy(Math.exp(-clamp(e.deltaY*unit,-180,180)*.002));
  }
  function grab(e) {
    if(e.button!==0 || pointers.size>=2) return;
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    canvas.style.cursor='grabbing';
  }
  function separation() {
    const [a,b]=pointers.values();
    return Math.max(12,Math.hypot(a.x-b.x,a.y-b.y));
  }
  function move(e) {
    const point=pointers.get(e.pointerId);
    if(!point) return;
    const spanBefore=pointers.size===2 ? separation() : 0;
    const dx=point.x-e.clientX, dy=point.y-e.clientY;
    point.x=e.clientX;
    point.y=e.clientY;
    if(spanBefore) {
      zoomBy(separation()/spanBefore);
    } else {
      // Updating the point on every move also avoids jumping when the
      // second finger lifts and a pinch returns to a single-finger pan.
      const vertical=camera.fov*Math.PI/180;
      const horizontal=2*Math.atan(Math.tan(vertical/2)*camera.aspect);
      lookBy(dx*horizontal*1.48/viewportWidth,dy*vertical*1.35/viewportHeight);
    }
  }
  function release(e) {
    if(!pointers.delete(e.pointerId)) return;
    if(!pointers.size) canvas.style.cursor='grab';
    if(canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
  }
  function visible() { last=0; if(document.hidden) stop(); else request(); }
  function stop() { if(frame) cancelAnimationFrame(frame); frame=0; }
  function goTo(id) {
    if(disposed || !Number.isInteger(id) || id<1 || id>6) return;
    if(home && target===id-1)return;
    departure=Math.asin(flight);
    origin=position;
    target=id-1;
    travel=0;
    duration=(still || origin===target) ? 0 : 1.48+Math.sqrt(Math.abs(target-origin))*1.94;
    if(frameBoat)focusBoat();else resetView();
  }
  function dispose() {
    if(disposed) return;
    disposed=true;
    stop();
    observer.disconnect();
    document.removeEventListener('visibilitychange',visible);
    for(const [type,fn] of listeners) canvas.removeEventListener(type,fn);
    pointers.clear();
    canvas.remove();
    const geometries=new Set();
    scene.traverse(mesh=>{
      if(mesh.isInstancedMesh)mesh.dispose();
      if(mesh.geometry)geometries.add(mesh.geometry);
    });
    bankDetail?.collect(geometries);
    geometries.forEach(geometry=>geometry.dispose());
    common.foliageInk.value?.dispose();
    shade.dispose();
    clouds.material.dispose();
    halos.dispose();
    terrain.dispose();
    sky.material.dispose();
    water.material.dispose();
    grain.dispose();
    scroll.dispose();
    mirror.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  }
  const observer=new ResizeObserver(resize);
  const listeners=home?[['webglcontextlost',home.fail]]:[
    ['pointerdown',grab],['pointermove',move],['pointerup',release],['pointercancel',release],
    ['lostpointercapture',release],['webglcontextlost',stop],['wheel',wheel,{passive:false}],
  ];
  Object.assign(canvas.style,{display:'block',width:'100%',height:'100%',touchAction:home?'auto':'none',cursor:home?'auto':'grab'});
  for(const [type,fn,options] of listeners) canvas.addEventListener(type,fn,options);
  document.addEventListener('visibilitychange',visible);
  container.appendChild(canvas);
  observer.observe(container);
  resize();
  // Never hold up navigation or the first painted frame for a model fetch.
  if(!navigator.connection?.saveData && typeof DecompressionStream==='function'){
    Promise.all([import('./riverModels.js').then(m=>m.riverModels()),import('./riverBanks.js')])
    .then(([make,{plantBanks}])=>{
      if(disposed)return;
      const models=new Map();
      for(const name of new Set(upgrades.values()))models.set(name,make(name));
      softenMesh(models.get('Ferry'),{crease:56,blend:.85});
      bankDetail=plantBanks(valley,make,terrain,seedRandom,compact);
      valley.updateMatrixWorld(true);
      cull=createCulling(valley);
      hasMirror=false;
      for(const [mesh,name] of upgrades){
        const old=mesh.geometry;
        mesh.geometry=models.get(name);
        old.dispose();
      }
      canvas.dataset.models='blender';
      request();
    }).catch(error=>{
      if(!disposed)console.warn('保留轻量行舟模型',error);
    });
  }
  return {
    goTo,lookBy,zoomBy,resetView,focusBoat,pause,dispose,
    updateLights(grades){illuminate(grades);request();},
    setLight(value,along=preview){light=value;preview=along;request();},
  };
}
