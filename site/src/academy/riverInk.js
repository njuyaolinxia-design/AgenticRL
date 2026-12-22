import {DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping} from 'three';

// R and A contain two scales of seamless wash. G and B hold ink and exposed
// paper. Bake at most once per page, then let the GPU filter distant marks.
const size=256, mask=size-1;
let tile;
function mill(rng){
  const out=new Uint8Array(size*size*4);
  const field=new Float32Array(size*size);
  // Periodic, interpolated noise, including a fine broken edge for the mist.
  for(let cells=4;cells<=128;cells*=2){
    const grid=Float32Array.from({length:cells*cells},()=>rng()-.5);
    const scale=cells/size, weight=.64*Math.pow(4/cells,.74);
    for(let y=0;y<size;y++){
      const j=Math.floor(y*scale), k=(j+1)%cells, dy=y*scale-j;
      const v=dy*dy*(3-2*dy);
      for(let x=0;x<size;x++){
        const i=Math.floor(x*scale), l=(i+1)%cells, dx=x*scale-i;
        const u=dx*dx*(3-2*dx);
        const a=grid[j*cells+i]*(1-u)+grid[j*cells+l]*u;
        const b=grid[k*cells+i]*(1-u)+grid[k*cells+l]*u;
        const n=y*size+x;
        field[n]+=(a*(1-v)+b*v)*weight;
        if(cells===8)out[n*4]=Math.min(255,Math.max(0,128+field[n]*266));
      }
    }
  }
  for(let i=0;i<field.length;i++)out[i*4+3]=Math.min(255,Math.max(0,128+field[i]*304));

  // Several strands of a drying brush follow the same meandering cut.
  // The lighter pigment sits just to one side of the deepest creases.
  for(let line=0;line<390;line++){
    const x=rng()*size,y=rng()*size,len=8+rng()**2*101;
    const slope=rng()*.44-.23, curl=rng()*6.28;
    for(let j=0;j<6;j++){
      const shift=j===0?-1.6:(rng()-.38)*10;
      const channel=j===0||j===4?2:1;
      for(let step=0;step<len;step++){
        const t=step/len;
        const swash=3.8*Math.sin(step*.075+curl)+1.2*Math.sin(step*.23+curl);
        const px=Math.floor(x+slope*step+swash+shift*(1-.48*t)+rng()*.69);
        const idx=(((Math.floor(y+step)&mask)*size+(px&mask))*4)+channel;
        const pressure=Math.sin(t*3.142)*(.6+rng()*.4);
        if(rng()<.26+pressure*.77)out[idx]=Math.max(out[idx],pressure*(j<2?245:155));
      }
    }
  }
  return out;
}

export function createWash(rng){
  tile??=mill(rng);
  const texture=new DataTexture(tile,size,size);
  texture.wrapS=texture.wrapT=RepeatWrapping;
  texture.magFilter=LinearFilter;
  texture.minFilter=LinearMipmapLinearFilter;
  texture.generateMipmaps=true;
  texture.needsUpdate=true;
  return texture;
}

// Look up the same sun and drifting cloud field from the sky, the intervening
// air and the reflected view. Coordinates are in world space, never screen UVs.
export const atmosphere=`
  uniform sampler2D scroll;
  vec3 lightRay(){
    return normalize(vec3(.035+(.72*evening-.252)*daylight(),.222+.096*daylight()-.081*dusk()+.095*night(),-.976));
  }
  vec3 sunlight(){
    return mix(mix(vec3(1.,.929,.73),vec3(1.,.653,.295),dusk()),
               vec3(.50,.784,.935),night());
  }
  vec3 mountainAir(){
    vec3 haze=mix(vec3(.902,.917,.82),vec3(.485,.807,.882),daylight());
    return mix(mix(haze,vec3(.989,.68,.45),dusk()),vec3(.19,.369,.501),night());
  }
  // Three staggered depths of rolling cloud. Each only contributes to a
  // surface beyond it. Offset the scans so changing altitude reveals gaps.
  float cloudBank(vec3 p,float level,float stretch,float speed){
    vec2 uv=vec2((p.x+.42*p.z)*.014+clockTime*speed+level,p.z*.012);
    float roll=texture2D(scroll,uv).r-.5;
    float h=(p.y-level)/stretch+roll*2.16;
    vec2 thread=vec2(uv.x*1.43-clockTime*speed*.78,uv.y+h*.106);
    float steam=texture2D(scroll,thread).a;
    return smoothstep(.06,.81,steam-.32*abs(h)+.21);
  }
  vec3 driftingMist(vec3 color,vec3 point,float d){
    vec3 eye=cameraPosition;
    eye.y*=reflection;
    vec3 ray=normalize(point-eye);
    float haze=1.-exp(-pow(d*.0154,1.76));
    vec3 air=mountainAir();
    // Leave a silhouette for peaks and buildings above the cloud line.
    float crown=smoothstep(11.,17.,point.y)*smoothstep(27.,55.,d);
    color=mix(color,air,haze*(1.-crown*.26));
    if(d<6. || reflection<0.)return color;
    float veil=cloudBank(eye+ray*11.,.77,1.02,.0048)*smoothstep(6.,22.,d)*.46;
    if(d>16.)veil+=cloudBank(eye+ray*26.,4.1,2.73,-.0031)*smoothstep(16.,42.,d)*.61;
    if(d>32.)veil+=cloudBank(eye+ray*47.,10.4,3.76,.0026)*smoothstep(32.,70.,d)*.55;
    vec3 mist=mix(mistTone(),vec3(1.,.984,.921),.48-.37*night());
    color=mix(color,mist,min(.74,veil)*(1.-.68*crown));
    // Pale fans of light between the peaks. Fade as the camera turns away.
    float facing=max(0.,-ray.z);
    vec2 fan=vec2((ray.x-.73*ray.y)*2.34+clockTime*.0024,.43);
    float slit=texture2D(scroll,fan).a;
    float shafts=smoothstep(.52,.83,slit)*facing*facing*smoothstep(6.,34.,d);
    return color+sunlight()*shafts*(.124-.067*night())*(1.-haze*.67);
  }
`;

// Oblique projection across the banks keeps the brush direction continuous
// on either side of every triangle edge. Two scales break up repeated rocks.
export const striations=`
  vec3 cliffInk(vec3 base,vec3 point,vec3 normal,float distanceEye){
    vec2 pos=vec2(.76*point.x+.67*point.z,point.y+.19*point.x-.2*point.z);
    vec4 bed=texture2D(scroll,pos*vec2(.119,.096));
    vec2 grain=vec2(pos.x*.314+point.y*.074+.14*bed.r,pos.y*.166);
    vec4 stroke=texture2D(scroll,grain);
    float vein=bed.g*.48+stroke.g*.68;
    float light=stroke.b*.56+bed.b*.28;
    float shelf=smoothstep(-.15,.7,normal.y);
    vec3 stone=base*mix(vec3(.74,.85,.91),vec3(1.108,1.092,1.),shelf);
    if(distanceEye<27. && reflection>0.){
      // Soft strata follow the slope. A second wash breaks up long flat
      // ledges, fading to nothing before switching to distant geometry.
      vec2 uv=vec2(.86*point.z-.51*point.x,point.y*2.3+.24*point.z+bed.a*.56);
      vec4 seams=texture2D(scroll,uv*vec2(.092,.243));
      float a=1.-smoothstep(9.,26.,distanceEye);
      float pool=seams.r*.57+seams.a*.43;
      stone*=1.+a*((pool-.5)*.37-.15*seams.g+.12*seams.b);
      stone+=a*vec3(.075,.073,.055)*smoothstep(.57,.81,pool+.09*stroke.a);
    }
    float moss=smoothstep(.43,.79,bed.a*.58+stroke.a*.4+shelf*.21)*smoothstep(.08,1.3,point.y);
    stone=mix(stone,stone*vec3(.73,.972,.746),moss*.82);
    stone*=.84+bed.r*.18+stroke.a*.16;
    stone=mix(stone,stone*vec3(.22,.34,.42),min(.78,vein));
    stone+=vec3(.24,.221,.156)*light;
    stone+=vec3(.105,.087,.054)*smoothstep(.63,.8,stroke.r+bed.a*.22);
    return stone*(.62+.38*smoothstep(.02,.84+.28*bed.a,point.y));
  }
`;
