// The rider and his sword share a single mesh. Author elliptical
// sections in local space, then let the vertex shader sway the loose fabric.
// The blade wake is the only translucent draw. Both shaders use display RGB
// to match mountainInk, including when rendered into the water reflection.
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, DoubleSide, Group,
  Mesh, ShaderMaterial, Vector3,
} from 'three';

const ink=0x142236, hair=0x101523, jade=0x106361, silk=0xcceddd;
const white=0xfff8e2, gold=0xffc76a, red=0xde3421, skin=0xffcb9d;
const tau=2*Math.PI;

function figure(){
  const positions=[], colors=[], thread=[], indices=[];
  // [x, y, z, width, depth, pigment, freedom to move, glow] along each stroke.
  function sweep(rows,n=10,acrossZ=false,pleats=0){
    const points=rows.map(p=>new Vector3(...p.slice(0,3)));
    const u=new Vector3(),v=new Vector3(),t=new Vector3(),p=new Vector3();
    rows.forEach((row,i)=>{
      const [,,,w,h,c,wind=0,glow=0]=row;
      t.subVectors(points[Math.min(i+1,rows.length-1)],points[Math.max(0,i-1)]).normalize();
      if(!i) u.set(acrossZ?0:1,0,acrossZ?1:0);
      v.crossVectors(t,u).normalize();
      u.crossVectors(v,t).normalize();
      const first=positions.length/3;
      for(let j=0;j<n;j++){
        const a=tau*j/n, fold=1+pleats*Math.cos(6*a);
        p.copy(points[i]).addScaledVector(u,w*Math.cos(a)*fold).addScaledVector(v,h*Math.sin(a)*fold);
        positions.push(p.x,p.y,p.z);
        colors.push(c>>16,c>>8&255,c&255);
        thread.push(wind,glow);
        if(i){
          const l=first+j,r=first+(j+1)%n;
          indices.push(l-n,r-n,l,l,r-n,r);
        }
      }
    });
  }
  function oval(x,y,z,w,h,d,c,glow=0,n=10){
    sweep(Array.from({length:7},(_,i)=>{
      const a=Math.PI*(i/6-.5),r=Math.cos(a);
      return [x,y+h*Math.sin(a),z,w*r,d*r,c,0,glow];
    }),n);
  }
  function line(points,r,c,acrossZ=false,glow=0){
    sweep(points.map(([x,y,z,w=1])=>[x,y,z,w*r,w*r,c,0,glow]),6,acrossZ);
  }
  // Smooth only the long locks and ribbons. Their centre lines need to bend
  // continuously in flight, but the armour and robe borders keep sharp edges.
  function strand(rows,n){
    const curve=[];
    for(let i=0;i<rows.length-1;i++){
      const a=rows[Math.max(0,i-1)],b=rows[i],c=rows[i+1],d=rows[Math.min(rows.length-1,i+2)];
      curve.push(b);
      const middle=b.map((v,j)=>j<5?(9*(v+c[j])-a[j]-d[j])/16:v);
      middle[6]=.5*((b[6]||0)+(c[6]||0));
      curve.push(middle);
    }
    curve.push(rows.at(-1));
    sweep(curve,n);
  }

  // The blade points down -Z. Two feet are staggered along its spine.
  sweep([
    [0,-.046,-1.58,0,0,white,0,1],[0,-.046,-1.18,.074,.026,silk,0,.84],
    [0,-.046,-.68,.109,.043,0x53c9d0,0,.6],[0,-.046,.59,.123,.048,0x65d7d2,0,.72],
    [0,-.046,.67,.075,.042,gold,0,.74],
  ],4);
  for(const side of [-1,1]){
    line([[0,-.046,-1.58,0],[.076*side,-.046,-1.18],[.11*side,-.046,-.68],[.124*side,-.046,.61]],.012,white,false,1);
    line([[0,-.05,.62],[.145*side,-.052,.63],[.255*side,-.024,.497,0]],.034,gold,false,.58);
    const x=.067*side,z=-side*.265;
    sweep([[x,.057,z,.062,.059,ink],[x,.237,z-.047,.076,.074,ink],
      [x,.302,z-.073,.083,.083,jade],[x,.43,z-.112,.108,.091,jade],
      [x,.507,z-.119,.121,.122,jade],[side*.088,.85,0,.11,.133,jade]]);
    oval(x,.067,z-.044,.079,.066,.164,hair);
    line([[x,.017,z-.17],[x,.017,z+.053]],.018,gold);
    oval(x,.249,z-.047,.09,.022,.098,gold);
  }
  line([[0,-.04,.57],[0,-.04,1.052]],.038,ink);
  for(const z of [.602,.72,1.043]) oval(0,-.04,z,.068,.064,.054,gold,.36);
  line([[0,-.002,-.593],[0,-.038,-1.35,.18]],.014,gold,false,1);

  // Pleated inner robe and a high-waisted sash, with the hem flying aft.
  sweep([
    [0,.88,0,.16,.152,jade],[0,.73,.024,.198,.164,jade],
    [0,.56,.109,.244,.21,0x167678,.1],[0,.36,.269,.284,.26,jade,.26],
    [0,.321,.3,.29,.266,gold,.28],[0,.299,.325,.27,.252,ink,.28],
  ],24,false,.09);
  sweep([
    [0,.78,0,.145,.14,ink],[0,.89,0,.165,.135,jade],[0,1.08,0,.127,.104,silk],
    [0,1.237,0,.215,.132,white],[0,1.31,0,.218,.113,white],[0,1.367,0,.104,.084,jade],
  ],18,false,.032);
  for(const s of [-1,1]){
    line([[.092*s,1.359,-.081],[.118*s,1.306,-.127],
      [.017*s,1.191,-.157],[-.113*s,1.081,-.079,.5]],.021,white);
    // Split lapels frame the legs and curl into a pair of broad silk tails.
    sweep([
      [.089*s,1.01,0,.064,.089,white],[.148*s,.799,.006,.091,.175,silk],
      [.196*s,.596,.099,.105,.209,white,.08],[.259*s,.411,.307,.113,.238,silk,.25],
      [.306*s,.321,.547,.113,.192,silk,.48],[.353*s,.327,.744,.097,.157,jade,.64],
      [.384*s,.343,.872,.086,.118,gold,.72],[.394*s,.349,.911,.077,.107,jade,.77],
      [.418*s,.352,1.076,0,0,0x123549,1],
    ],12,false,.08);
  }
  sweep([[0,.888,0,.175,.146,gold],[0,.905,0,.176,.146,ink],
    [0,.99,0,.166,.137,ink],[0,1.012,0,.164,.137,gold]],16);
  for(const s of [-1,1]){
    oval(0,.949,.143*s,.063,.063,.025,gold);
    oval(0,.949,.161*s,.036,.036,.016,jade,.34);
  }

  // One hand forms the sword sign, the other balances against the wind.
  for(const s of [-1,1]){
    const reach=s<0, wrist=reach?[-.32,1.174,-.413]:[.652,1.038,.169];
    const [x,y,z]=wrist;
    const elbow=reach?[-.356,1.066,-.146]:[.427,1.137,.058];
    line([[.173*s,1.286,0],elbow,[x*.93,y,z],wrist],.06,ink,true);
    const ex=elbow[0],ez=elbow[2];
    sweep([
      [.106*s,1.294,0,.062,.065,jade],[.23*s,1.237,0,.137,.128,white],
      [ex,1.052,ez,.167,.158,silk],[ex*1.13,.879,ez+.094,.192,.156,white,.11],
      [ex*1.22,.777,ez+.178,.201,.149,jade,.21],[ex*1.24,.742,ez+.211,.205,.15,gold,.24],
      [ex*1.26,.715,ez+.23,.202,.143,jade,.27],[ex*1.318,.686,ez+.304,0,0,ink,.32],
    ],12,false,.065);
    oval(x,y,z,.051,.055,.05,gold);
    if(reach){
      oval(x,y+.039,z-.035,.038,.074,.045,skin);
      for(const dx of [-.012,.012]) line([[x+dx,y+.066,z-.036],[x+dx,y+.201,z-.075,.66]],.014,skin);
    }else{
      oval(x+.06,y-.009,z+.012,.082,.033,.041,skin);
      for(const dz of [-.022,0,.022]) line([[x+.093,y-.019,z+dz],[x+.17,y-.022,z+dz*1.36,.3]],.014,skin,true);
    }
  }
  // Short shoulder mantle and collar.
  sweep([[0,1.111,.005,.171,.133,jade],[0,1.146,.005,.179,.141,gold],
    [0,1.279,.009,.302,.16,0x196d70],[0,1.31,.008,.249,.154,jade],
    [0,1.362,.007,.129,.117,ink],[0,1.398,.01,.106,.098,white]],18);
  line([[0,1.324,0],[0,1.536,0]],.081,skin);

  // Forehead, cheekbones, jaw, eyes, side locks and a knotted topknot.
  sweep([[0,1.409,-.065,.017,.022,skin],[0,1.46,-.033,.09,.095,skin],
    [0,1.534,-.024,.118,.114,skin],[0,1.609,-.005,.109,.113,skin]],14);
  for(const s of [-1,1]){
    line([[s*.021,1.531,-.136],[s*.044,1.537,-.134],[s*.072,1.543,-.116,.72]],.007,hair,true);
    oval(s*.045,1.529,-.132,.011,.013,.006,hair,0,6);
    line([[s*.021,1.553,-.135],[s*.076,1.566,-.112,.28]],.006,ink,true);
    oval(s*.119,1.511,.001,.023,.043,.026,skin);
    sweep([[s*.077,1.615,-.075,.048,.025,hair],[s*.103,1.532,-.061,.021,.04,hair],
      [s*.109,1.425,-.069,.014,.023,ink],[s*.156,1.29,-.058,0,0,ink,.09]],7);
  }
  oval(0,1.499,-.136,.011,.022,.011,skin,0,6);
  line([[-.022,1.457,-.128],[.022,1.457,-.128]],.004,0x8a473e,true);
  oval(0,1.589,.035,.146,.133,.145,hair,0,14);
  oval(0,1.532,.09,.135,.127,.116,ink);
  oval(0,1.707,.069,.087,.027,.086,gold);
  oval(0,1.761,.074,.079,.076,.081,hair);
  line([[-.189,1.775,.062],[.167,1.72,.1]],.012,gold,true,.35);
  oval(.168,1.72,.099,.029,.027,.027,gold,.48);
  // Long dark hair and contrasting red headband streamers.
  for(const s of [-1,1]){
    strand([
      [.043*s,1.631,.116,.079,.053,hair],[.055*s,1.457,.186,.086,.066,ink],
      [.059*s,1.29,.237,.094,.055,hair,.13],[.063*s,1.101,.315,.087,.047,ink,.27],
      [.119*s,.924,.46,.063,.042,hair,.41],[.083*s,.807,.651,.034,.022,ink,.6],
      [.044*s,.736,.835,0,0,hair,.78],
    ],8);
    const x=s<0?-1:.72;
    strand([
      [0,1.722,.138,.04,.013,red],[x*.168,1.632,.25,.038,.013,red,.15],
      [x*.248,1.437,.391,.041,.011,red,.36],[x*.305,1.362,.578,.052,.011,0xff5530,.51],
      [x*.422,1.262,.697,.043,.011,red,.7],[x*.415,1.155,.821,.034,.009,gold,.83],
      [x*.398,1.127,.866,.032,.009,red,.87],[x*.341,1.067,.997,0,0,red,1],
    ],6);
  }
  const g=new BufferGeometry();
  g.setAttribute('position',new BufferAttribute(new Float32Array(positions),3));
  g.setAttribute('pigment',new BufferAttribute(new Uint8Array(colors),3,true));
  g.setAttribute('thread',new BufferAttribute(new Float32Array(thread),2));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

function bladeWake(){
  const points=[],faces=[];
  for(let i=0;i<=30;i++){
    const z=i/30;
    points.push(-1,0,z,1,0,z);
    if(i>0){
      const k=2*i;
      faces.push(k-2,k-1,k,k,k-1,k+1);
    }
  }
  const g=new BufferGeometry();
  g.setAttribute('position',new BufferAttribute(new Float32Array(points),3));
  g.setIndex(faces);
  return g;
}

export function createSwordsman(scene){
  const root=new Group();
  const uniforms={};
  for(const key of ['time','speed','bank','hour','rank']) uniforms[key]={value:0};
  const robe=new ShaderMaterial({
    uniforms,side:DoubleSide,
    vertexShader:/* glsl */`
      attribute vec3 pigment;
      attribute vec2 thread;
      uniform float time,speed,bank;
      varying vec3 tint,face,eye;
      varying float gleam;
      void main(){
        vec3 p=position;
        float w=thread.x;
        float wave=sin(4.*time-7.*w+p.x*2.);
        p.x+=w*((.089+.14*speed)*wave+.57*bank);
        p.y+=w*(.033*sin(3.*time+9.*w+p.x)+.21*speed);
        p.z+=w*speed*.48;
        float body=smoothstep(.12,.88,p.y);
        p.z-=speed*body*(p.y-.64)*.32;
        p.y-=body*speed*.107;
        p.x-=bank*body*(p.y-.5)*.36;
        vec4 view=modelViewMatrix*vec4(p,1.);
        tint=pigment;
        face=normalMatrix*normal;
        eye=-view.xyz;
        gleam=thread.y;
        gl_Position=projectionMatrix*view;
      }`,
    fragmentShader:/* glsl */`
      uniform float hour,rank;
      varying vec3 tint,face,eye;
      varying float gleam;
      void main(){
        vec3 n=normalize(face);
        if(!gl_FrontFacing)n=-n;
        float sun=dot(n,mat3(viewMatrix)*normalize(vec3(-.54,.83,-.26)));
        float rim=pow(1.-abs(dot(n,normalize(eye))),3.);
        float evening=min(1.,hour),night=max(0.,hour-1.);
        float lit=.74+.15*smoothstep(-.38,.22,sun)+.21*max(sun,0.);
        vec3 light=mix(mix(vec3(1.),vec3(1.13,.94,.77),evening),vec3(.72,.88,1.),night);
        vec3 color=tint*light*lit+rim*vec3(.19,.226,.214);
        color+=gleam*tint*.42+gleam*vec3(.23,.18,.05)*rank;
        gl_FragColor=vec4(color,1.);
      }`,
  });
  const trail=new ShaderMaterial({
    uniforms,side:DoubleSide,transparent:true,depthWrite:false,blending:AdditiveBlending,
    vertexShader:/* glsl */`
      uniform float time,speed,bank,rank;
      varying vec2 trail;
      void main(){
        float v=position.z;
        float drift=sin(time*4.-v*10.)*.17+.9*bank;
        float width=.22+v*(.25+.38*speed+.14*rank);
        vec3 p=vec3(width*position.x+v*drift,-.065+v*.067*sin(8.*v+time*4.),.47+v*(1.02+2.26*speed));
        trail=position.xz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:/* glsl */`
      uniform float time,speed,rank;
      varying vec2 trail;
      void main(){
        float u=trail.x,v=trail.y;
        float band=abs(abs(u)-.43-.18*sin(11.*v-5.*time));
        float stream=1.-smoothstep(.0,.123,band);
        float energy=pow(1.-abs(u),2.)+.42*stream;
        vec3 c=mix(vec3(.32,.87,1.),vec3(1.,.83,.38),rank);
        gl_FragColor=vec4(c,energy*(.63+.46*speed)*(1.-v));
      }`,
  });
  const hero=new Mesh(figure(),robe),wake=new Mesh(bladeWake(),trail);
  wake.frustumCulled=false;
  root.add(hero,wake);
  scene.add(root);
  return {root,update(time,dt,speed,turn,hour,reduced,rank){
    uniforms.time.value=reduced?0:time;
    uniforms.speed.value=speed;
    uniforms.bank.value+=((reduced?0:turn)-uniforms.bank.value)*Math.min(1,dt*8);
    uniforms.hour.value=hour;
    uniforms.rank.value=rank/8;
    hero.position.y=wake.position.y=reduced?0:.027*Math.sin(2.1*time);
  }};
}
