// The eight silhouettes are built in local space. A single indexed surface
// per guardian contains its eyes, mane, horns, feathers and moving parts.
import {
  BufferGeometry, BufferAttribute, CatmullRomCurve3, DoubleSide, Group,
  Mesh, PlaneGeometry, ShaderMaterial, Vector3,
} from 'three';

const sides=[-1,1];
const ink=0x212139, rice=0xfff5d9, gold=0xffc05e, sun=0xffe49d, red=0xe74a29;
const tau=Math.PI*2;
function sculpture(sculpt) {
  const vertices=[], colors=[], indices=[], motion=[];
  function point(x,y,z,color,bend) {
    vertices.push(x,y,z);
    colors.push(color>>16,(color>>8)&255,color&255);
    motion.push(bend);
  }
  function band(start,n) {
    for(let i=0;i<n;i++){
      const a=start+i,b=start+(i+1)%n;
      indices.push(a,b,b+n,a,b+n,a+n);
    }
  }
  function oval(c,x,y,z,w,h=w,d=w,roll=0,tilt=0,bend=0){
    const n=w+h+d>.64?14:w+h+d>.26?10:7;
    const rows=Math.ceil(n*.65);
    const a=Math.sin(roll),b=Math.cos(roll),u=Math.sin(tilt),v=Math.cos(tilt);
    for(let j=0;j<=rows;j++){
      const r=Math.max(.003,Math.sin(Math.PI*j/rows)), t=h*Math.cos(Math.PI*j/rows);
      if(j)band(motion.length-n,n);
      for(let i=0;i<n;i++){
        const px=w*r*Math.cos(tau*i/n),pz=d*r*Math.sin(tau*i/n);
        const py=t*v-pz*u;
        point(x+px*b-py*a,y+py*b+px*a,z+pz*v+t*u,c,bend);
      }
    }
  }
  // Parallel-transport the cross section along a spine, interpolating local
  // radii between the same knots as the curve. Flat strokes form flight feathers.
  function stroke(c,path,depth=1,bend=0,tip=c,belly) {
    const knots=path.length-1;
    const curve=new CatmullRomCurve3(path.map(([x,y,z])=>new Vector3(x,y,z)));
    const n=path.some(p=>p[3]>.17)?12:7,steps=knots*(n===12?5:3);
    const axis=new Vector3(0,0,1),side=new Vector3(),p=new Vector3(),dir=new Vector3();
    for(let j=0;j<=steps;j++){
      const t=j/steps,f=t*knots,k=Math.min(knots-1,Math.floor(f));
      const w=Math.max(.002,path[k][3]*(k+1-f)+path[k+1][3]*(f-k));
      curve.getPoint(t,p);
      curve.getTangent(t,dir);
      if(!j && Math.abs(axis.dot(dir))>.91)axis.set(0,1,0);
      side.crossVectors(axis,dir).normalize();
      axis.crossVectors(dir,side).normalize();
      if(j)band(motion.length-n,n);
      for(let i=0;i<n;i++){
        const a=w*Math.cos(tau*i/n),b=w*depth*Math.sin(tau*i/n);
        const dz=side.z*a+axis.z*b;
        const dye=belly && dz>w*.76 ? belly : t>.68?tip:c;
        point(p.x+side.x*a+axis.x*b,p.y+side.y*a+axis.y*b,p.z+dz,dye,bend===1?-t*t:bend*t*t);
      }
    }
  }
  function eye(s,x,y,z,r,iris=gold) {
    oval(ink,s*x,y,z,r,r*.96,r*.82);
    oval(iris,s*x,y,z+r*.31,r*.78,r*.78,r*.73);
    oval(ink,s*x,y,z+r*.64,r*.42,r*.62,r*.55);
    oval(0xffffff,s*x-r*.19,y+r*.32,z+r*1.12,r*.246);
  }
  sculpt(oval,stroke,eye);
  const g=new BufferGeometry();
  g.setAttribute('position',new BufferAttribute(new Float32Array(vertices),3));
  g.setAttribute('pigment',new BufferAttribute(new Uint8Array(colors),3,true));
  g.setAttribute('bend',new BufferAttribute(new Float32Array(motion),1));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

function carp(oval,stroke,eye) {
  const jade=0x257d8c, blue=0x144661;
  // Arching tail, split fins, a cinnabar spot, and two long barbels.
  stroke(jade,[[0,1.23,.64,.12],[0,1.18,.29,.364],[0,1,-.2,.323],
    [.05,.77,-.57,.17],[.135,.57,-.79,.088],[.168,.474,-.86,.12]],1.16,.18);
  for(const s of sides) {
    stroke(0x5bced0,[[.125,.535,-.78,.082],[.179+.217*s,.398,-.97,.158],
      [.165+.459*s,.37,-1.23,.14],[.126+.716*s,.685,-1.375,0]],.31,.29,sun);
    stroke(0x69c7c6,[[s*.21,1.12,.24,.08],[s*.51,1.1,.09,.175],
      [s*.78,1.18,-.24,.17],[s*1.06,1.02,-.52,0]],.4,.22,sun);
    stroke(gold,[[s*.25,1.15,.3,.026],[s*.53,1.24,.09,.029],[s*.78,1.35,-.24,.018],[s*1.06,1.02,-.52,0]],1,.22);
    for(let j=0;j<3;j++) {
      oval(blue,s*(.375-j*.03),1.16-j*.083,.07-j*.16,.075,.13,.13,.34*s);
      oval(0x86ccc0,s*(.387-j*.03),1.16-j*.083,.1-j*.16,.07,.102,.115,.34*s);
    }
    stroke(gold,[[.088*s,1.16,.82,.021],[.33*s,1.09,.95,.019],[.55*s,.94,.81,.012],[.55*s,.82,.67,0]],1,.05);
  }
  stroke(0x3da6ac,[[0,1.48,.17,.052],[0,1.56,-.17,.143],[0,1.41,-.5,.106],[0,1.27,-.61,0]],.29,.06,sun);
  oval(0x539594,0,1.003,.091,.309,.236,.392,0,-.22);
  oval(rice,0,1.24,.435,.36,.333,.392,0,-.22);
  oval(red,0,1.466,.558,.197,.126,.174,0,-.56);
  oval(0xe9915e,0,1.176,.814,.116,.073,.045);
  oval(0x812e22,0,1.176,.848,.081,.037,.016);
  for(const s of sides) eye(s,.246,1.284,.664,.112);
}

function otter(oval,stroke,eye) {
  const brown=0x86503b, chestnut=0x562f2a;
  stroke(chestnut,[[.08,.5,-.18,.197],[.57,.31,-.36,.137],[.91,.48,-.24,.096],[.99,.72,0,.058],[.95,.87,.13,0]],1,.17);
  oval(brown,0,.836,0,.42,.58,.328);
  oval(rice,0,.9,.18,.333,.487,.189);
  oval(brown,0,1.399,.111,.446,.394,.36);
  for(const s of sides){
    oval(brown,s*.367,1.572,.156,.136,.133,.092);
    oval(0xe89674,s*.37,1.575,.212,.082,.084,.051);
    oval(chestnut,s*.26,.37,.23,.164,.117,.217);
    oval(rice,s*.133,1.326,.394,.193,.129,.12);
    eye(s,.199,1.5,.419,.073,0xeca247);
    for(const y of [1.32,1.38]) stroke(rice,[[.233*s,y,.482,.009],[.47*s,y+.008,.48,.008],[.611*s,y-.032,.435,0]]);
    stroke(brown,[[.32*s,1.12,.12,.094],[.435*s,.92,.31,.119],[.32*s,.835,.56,.111]]);
    oval(chestnut,s*.34,.881,.58,.104,.087,.101);
  }
  oval(ink,0,1.39,.504,.09,.064,.055);
  // A small wheel carried in the paws.
  for(let i=0;i<8;i++){
    const u=Math.cos(tau*i/8),v=Math.sin(tau*i/8);
    stroke(0x9f5e24,[[0,.786,.494,.031],[u*.375,.786+v*.375,.494,.024]]);
    oval(gold,u*.374,.786+v*.374,.494,.05,.172,.054,tau*i/8);
  }
  oval(0xffdb7b,0,.786,.497,.097);
}

function lion(oval,stroke,eye) {
  const coal=0x4e3033;
  oval(coal,0,.778,-.229,.452,.452,.56);
  for(const s of sides) {
    oval(red,.46*s,1.23,.016,.36,.42,.32);
    for(let j=0;j<4;j++){
      const y=.847+j*.21,x=.38+Math.sin(j*.96)*.25;
      stroke(j%2?0xf05a23:0xb62417,[[x*s,y,.1,.144],[(x+.135)*s,y+.112,.234,.17],
        [(x+.23)*s,y+.268,.167,.09],[(x+.209)*s,y+.5,.055,0]],.87,.065,0xffbd36);
    }
    for(const z of [.437,-.49]){
      oval(0x76453b,.349*s,.59,z,.17,.36,.186);
      oval(gold,.349*s,.441,z,.2,.09,.221);
      oval(coal,.349*s,.312,z+.075,.217,.14,.246);
      for(let j=-1;j<2;j++)oval(sun,.349*s+j*.116,.297,z+.262,.052,.057,.105);
    }
    stroke(gold,[[.333*s,1.469,.32,.128],[.472*s,1.695,.25,.117],[.525*s,1.913,.197,.07],[.462*s,2.078,.228,0]],1,0,sun);
  }
  oval(coal,0,1.213,.289,.561,.519,.514);
  oval(0xb6251d,0,.991,.73,.267,.172,.101);
  oval(gold,0,1.553,.673,.098,.167,.06);
  for(const s of sides){
    eye(s,.243,1.273,.719,.119);
    stroke(gold,[[.077*s,1.326,.789,.046],[.265*s,1.441,.765,.081],[.43*s,1.45,.663,.061],[.548*s,1.538,.591,0]]);
    stroke(rice,[[.20*s,1.097,.823,.057],[.225*s,.989,.858,.04],[.216*s,.919,.89,0]]);
    oval(0xd59658,.148*s,1.109,.746,.17,.118,.147);
  }
  oval(ink,0,1.164,.865,.146,.089,.08);
}

function wings(oval,stroke,dark) {
  const cover=dark?0x41416b:rice;
  for(const s of sides){
    for(let j=0;j<6;j++){
      const y=1.71-j*.173, x=1.417-j*.079, z=-.383-j*.06;
      stroke(dark?0x333055:0xd2d9eb,[[s*.264,1,-.025,.054],[s*.6,1.192-j*.046,-.211,.144],
        [s*(x-.23),y-.09,z,.11],[s*x,y,z-.021,0]],.4,1,dark?0x806297:0x44496b);
    }
    for(let j=0;j<4;j++) {
      stroke(cover,[[s*.16,1,-.022,.098],[s*.551,1.153-j*.064,-.072,.143],
        [s*.783,1.37-j*.159,-.111,.1],[s*(1.189-j*.117),1.77-j*.264,-.226,0]],.63,1,dark?0x766ca9:0xffecb8);
    }
    stroke(gold,[[.307*s,1.179,0,.023],[.523*s,1.29,.006,.029],[.753*s,1.491,-.088,.015],[.882*s,1.51,-.122,0]],1,1);
    oval(cover,.282*s,1.047,.002,.181,.191,.188);
  }
}

function crane(oval,stroke,eye){
  wings(oval,stroke,false);
  oval(rice,0,.961,-.09,.286,.281,.47);
  stroke(0x37405e,[[0,.975,.184,.154],[0,1.234,.372,.101],[-.103,1.503,.287,.076],[-.123,1.79,.32,.084],[-.059,1.869,.487,.116]]);
  oval(rice,-.045,1.862,.531,.153,.154,.198);
  oval(red,-.045,1.961,.549,.119,.078,.119);
  stroke(gold,[[0,1.857,.621,.092],[.109,1.812,.838,.064],[.262,1.756,1.112,0]]);
  for(const s of sides){
    eye(s,.111-.048*s,1.875,.611,.05);
    stroke(0x36364c,[[.109*s,.799,-.186,.033],[.105*s,.486,-.379,.027],[.169*s,.28,-.722,.021],[.214*s,.248,-.924,0]],1,.12);
    stroke(0x9aaace,[[.091*s,.917,-.349,.079],[.153*s,.932,-.585,.134],[.252*s,.879,-.834,.072],[.395*s,.73,-1.042,0]],.65,.25,sun);
  }
}

function fox(oval,stroke,eye){
  for(let i=-2;i<=2;i++){
    const h=1.833-i*i*.189,x=i*.459;
    stroke(0x948ab9,[[0,.47,-.166,.127],[x*.568,.718,-.53,.159],[x,.59+(h-.59)*.47,-.608,.219],[x*1.16,h-.1,-.737,.161],[x*1.048,h+.225,-.679,0]],1,.125,rice);
  }
  oval(0xe7dfec,0,.751,-.028,.339,.515,.338);
  oval(rice,0,.868,.165,.288,.438,.211);
  oval(rice,0,1.245,.184,.384,.33,.366);
  for(const s of sides){
    oval(0xf5ebd5,.151*s,.437,.246,.095,.248,.097);
    oval(rice,.152*s,.275,.29,.111,.094,.146);
    stroke(0xeee5fa,[[.208*s,1.419,.161,.148],[.311*s,1.596,.167,.124],[.413*s,1.877,.09,0]],.71,0,0x515280);
    stroke(0xe89a9c,[[.249*s,1.481,.252,.078],[.321*s,1.627,.234,.069],[.391*s,1.788,.168,0]],.43);
    stroke(rice,[[.176*s,1.232,.335,.091],[.345*s,1.188,.261,.155],[.513*s,1.238,.171,0]]);
    eye(s,.18,1.269,.469,.078,0xf3a039);
    oval(0x43375d,.21*s,1.32,.483,.114,.029,.042,s*.57);
    oval(red,.228*s,1.156,.476,.074,.017,.02,s*.394);
  }
  oval(rice,0,1.145,.482,.143,.111,.182);
  oval(ink,0,1.171,.65,.062,.041,.034);
  oval(red,0,1.401,.516,.035,.092,.03);
  oval(gold,0,.888,.4,.081,.093,.035);
}

function viper(oval,stroke,eye){
  const jade=0x228457,leaf=0x71b641;
  stroke(jade,[[.039,.467,.434,.165],[.396,.432,.343,.171],[.635,.402,.098,.153],
    [.457,.389,-.37,.143],[.121,.361,-.423,.141],[-.415,.359,-.392,.131],
    [-.727,.39,-.12,.126],[-.925,.447,.163,.09],[-1.045,.671,.198,0]],1,.113,sun);
  const neck=[[.061,.498,.434,.166],[-.398,.547,.433,.173],[-.599,.695,.075,.144],
    [-.239,.923,.047,.142],[.274,1.087,.032,.145],[.377,1.422,-.101,.141],[.162,1.66,-.101,.149],[-.139,1.688,.013,.14],[-.191,1.611,.353,.125]];
  stroke(jade,neck,1,0,leaf,0xf5d58d);
  oval(leaf,-.16,1.599,.423,.271,.18,.27);
  oval(0xfadea5,-.146,1.529,.503,.223,.117,.239);
  for(const s of sides){
    eye(s,.173-.15*s,1.64,.598,.072);
    stroke(jade,[[-.131+s*.074,1.68,.64,.033],[-.163+s*.188,1.719,.593,.039],[-.177+s*.311,1.767,.401,0]]);
    stroke(red,[[-.151,1.504,.726,.018],[-.109,1.439,.859,.013],[-.104+.059*s,1.35,.957,0]],1,.036);
    oval(ink,-.135+s*.047,1.58,.727,.014);
  }
  for(let i=1;i<7;i++){
    const [x,y,z,r]=neck[i];
    oval(gold,x,y+.75*r,z,.057,.063,.083);
  }
}

function raven(oval,stroke,eye){
  wings(oval,stroke,true);
  oval(ink,0,.98,-.034,.331,.332,.486);
  oval(0x2d2b4a,0,1.303,.235,.298,.307,.305);
  stroke(0x533134,[[0,1.264,.412,.141],[0,1.261,.676,.089],[0,1.179,.799,0]]);
  for(const s of sides){
    eye(s,.182,1.321,.462,.068,0xff4a21);
    stroke(0x6d6096,[[.055*s,1.347,.48,.061],[.201*s,1.444,.402,.075],[.343*s,1.513,.149,0]]);
    stroke(0x55508a,[[s*.14,.842,-.294,.104],[s*.216,.585,-.469,.119],[s*.387,.357,-.684,0]],.56,.239);
    stroke(gold,[[.093*s,.812,.067,.036],[.153*s,.694,.236,.031],[.166*s,.619,.364,.045],[.174*s,.54,.422,0]]);
    stroke(ink,[[s*.115,1.57,.309,.036],[s*.125,1.677,.182,.066],[s*.078,1.709,-.034,0]],.6);
  }
  stroke(0xf7d48a,[[-.446,.558,.364,.049],[.446,.558,.364,.049]]);
  oval(0xffedbf,0,.422,.382,.287,.168,.053);
  oval(red,0,.433,.43,.069,.069,.021);
}

function dragon(oval,stroke,eye){
  const spine=[[.032,1.447,.321,.22],[.264,1.479,-.124,.224],[.613,1.421,-.398,.2],[.915,1.197,-.414,.192],
    [1.053,.881,-.256,.18],[.849,.507,.037,.162],[.339,.394,.297,.157],[-.272,.392,.221,.139],
    [-.755,.488,.124,.123],[-1.02,.718,-.074,.096],[-1.069,.987,-.153,.046],[-.914,1.269,-.16,0]];
  stroke(0xe8ebfb,spine,1,.035,0xd4d9fd);
  spine.slice(1,9).forEach(([x,y,z,r])=>{
    const k=x>.78?.6:0;
    stroke(gold,[[x+k*r,y+r*.66,z,r*.448],[x+k*r-.065,y+r*1.211,z-.097,r*.311],[x+k*r-.156,y+1.765*r,z-.127,0]],.69,.082);
    oval(0xe3af5e,x,y+.01,z+r*.94,r*.229,r*.288,r*.165,-.68);
  });
  oval(rice,0,1.461,.3,.318,.286,.33);
  oval(0xe9d6b6,0,1.322,.653,.244,.159,.226);
  for(const s of sides) {
    stroke(gold,[[.111*s,1.577,.297,.081],[.234*s,1.81,.221,.057],[.317*s,1.961,.026,.044],[.453*s,2.072,-.148,0]]);
    stroke(sun,[[.238*s,1.8,.218,.044],[.385*s,1.949,.205,.028],[.439*s,2.043,.162,0]]);
    for(let j=0;j<3;j++){
      stroke(j===1?0x7484b0:0xadb7d5,[[.169*s,1.468-j*.059,.29,.105],[.393*s,1.579-j*.148,.188,.102],[.586*s,1.654-j*.169,-.16,0]],.6,.059);
    }
    eye(s,.193,1.484,.547,.073,0x52d3e7);
    stroke(0xe4ab55,[[.081*s,1.533,.58,.039],[.232*s,1.615,.507,.045],[.421*s,1.699,.352,0]]);
    stroke(gold,[[.187*s,1.337,.742,.022],[.433*s,1.292,.772,.02],[.667*s,1.117,.52,.013],[.737*s,1.243,.405,0]],1,.107);
    oval(ink,s*.101,1.369,.859,.027,.03,.02);
  }
  oval(gold,0,1.145,.694,.117);
}

// Keeping the same display-RGB palette as mountainInk avoids a second gamma
// conversion when a spirit is seen in the mirrored water pass.
const fur=/* glsl */`
  attribute vec3 pigment;
  attribute float bend;
  uniform float sway,flap;
  varying vec3 face,eye,albedo;
  void main() {
    vec3 p=position;
    if (bend<0.) p.y-=bend*flap;
    else {
      p.x+=bend*sway;
      p.y+=bend*.41*flap;
    }
    vec4 world=modelMatrix*vec4(p,1.);
    eye=cameraPosition-world.xyz;
    face=mat3(modelMatrix)*normal;
    albedo=pigment;
    gl_Position=projectionMatrix*viewMatrix*world;
  }
`;
const shade=/* glsl */`
  varying vec3 face,eye,albedo;
  uniform float hour;
  void main(){
    vec3 n=normalize(face),v=normalize(eye);
    float rim=1.-abs(dot(n,v));
    if(dot(n,v)<0.)n=-n;
    float light=.52+.5*dot(n,normalize(vec3(-.65,.8,.21)));
    float dusk=max(0.,hour-1.);
    vec3 warmth=mix(vec3(1.),vec3(1.1,.89,.77),min(1.,hour));
    vec3 c=albedo*(.44+.61*light+.14*smoothstep(.54,.62,light));
    c*=mix(warmth,vec3(.66,.79,.98),dusk);
    float gilt=smoothstep(.2,.53,albedo.r-albedo.b);
    c+=gilt*albedo*(.081+.21*dusk);
    c+=vec3(.9,.82,.57)*pow(rim,3.)*(.25+.24*dusk);
    c=mix(c,vec3(.063,.094,.151),.42*smoothstep(.74,.96,rim));
    vec3 haze=mix(vec3(.86,.86,.768),vec3(.22,.35,.49),dusk);
    gl_FragColor=vec4(mix(c,haze,.57*smoothstep(24.,83.,length(eye))),1.);
  }
`;
const sigil=/* glsl */`
  varying vec2 p;
  uniform float phase,victory,nearby;
  float line(float d,float width){
    return 1.-smoothstep(width,width+max(.004,fwidth(d)),abs(d));
  }
  void main(){
    float r=length(p),a=atan(p.y,p.x);
    float rays=cos(a*8.);
    float ring=line(r-.89,.009)+line(r-.81,.005)+line(r-.45,.009);
    float petals=line(r-.62-.136*rays,.006);
    float nodes=line(abs(sin(a*4.))+.02+abs(r-.87)*3.,.21);
    float glow=exp(-18.*abs(r-.894));
    float alpha=.21*(1.-smoothstep(.07,.95,r))+.32*glow;
    alpha+=.28*petals+.89*nodes+(.67+.14*sin(phase))*ring;
    vec3 light=mix(vec3(1.,.75,.32),vec3(.23,1.,.89),victory);
    gl_FragColor=vec4(mix(light,vec3(1.,1.,.85),.38*ring+nearby*.21),
      min(1.,alpha*(.91+nearby*.46))*(1.-smoothstep(.94,1.,r)));
  }
`;

export function createSpirits(scene){
  const roots=[],bodies=[],circles=[];
  const seal=new PlaneGeometry(3,3);
  seal.rotateX(-Math.PI/2);
  const hour={value:0};
  const builders=[carp,otter,lion,crane,fox,viper,raven,dragon];
  const lean=[1.11,-.21,.15,.45,-.18,.28,-.22,.39];
  builders.forEach((build,i)=>{
    const root=new Group();
    const body=new Mesh(sculpture(build), new ShaderMaterial({
      uniforms:{hour,sway:{value:0},flap:{value:0}},
      vertexShader:fur,fragmentShader:shade,side:DoubleSide,
    }));
    const ring=new Mesh(seal,new ShaderMaterial({
      uniforms:{victory:{value:0},phase:{value:0},nearby:{value:0}},
      vertexShader:`varying vec2 p;
      void main(){
        p=uv*2.-1.;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
      fragmentShader:sigil,side:DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true,
    }));
    root.add(body,ring);
    scene.add(root);
    roots.push(root);bodies.push(body);circles.push(ring);
    body.rotation.y=lean[i];
  });
  return {roots,update(time,dt,dial,reduced,heroX,heroZ,earned){
    hour.value=dial;
    for(let i=0;i<roots.length;i++){
      const body=bodies[i],ring=circles[i],foot=roots[i].position;
      const x=heroX-foot.x,z=heroZ-foot.z;
      const near=Math.max(0,Math.min(1,(10-Math.hypot(x,z))/7));
      const t=reduced?0:time;
      const phase=t*2.07+i*1.57;
      const wave=reduced?0:Math.sin(phase);
      const aim=lean[i]+Math.atan2(x,z)*near;
      const d=aim-body.rotation.y;
      body.rotation.y+=Math.atan2(Math.sin(d),Math.cos(d))*(reduced?1:1-Math.exp(-5*dt));
      body.position.y=.11+.083*wave;
      body.rotation.z=.043*wave;
      body.material.uniforms.sway.value=wave;
      body.material.uniforms.flap.value=reduced?0:.287*Math.sin(phase*1.7);
      ring.rotation.y=t*.29;
      ring.scale.setScalar(.9+.043*wave+.114*near);
      ring.material.uniforms.victory.value=earned[i]?1:0;
      ring.material.uniforms.phase.value=phase;
      ring.material.uniforms.nearby.value=near;
    }
  }};
}
