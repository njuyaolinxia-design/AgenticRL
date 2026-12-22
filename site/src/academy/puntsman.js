import {
  BufferAttribute, BufferGeometry, DynamicDrawUsage, Euler, Group, Matrix4,
  Mesh, Quaternion, Sphere, Vector3,
} from 'three';
import {softenMesh} from './riverSurface.js';

const tau = 2 * Math.PI;
const teal = 0x295855, jade = 0x66a58c, ink = 0x162f3c, silk = 0xcb3d20;
const gold = 0xf3bc64, hair = 0x251f25, skin = 0xd98d54;
const reach = 1.26, armLength = .3, legLength = .231;
const up = new Vector3(0, 1, 0);

// Elliptical sections: height, half-width, half-depth, colour of the band
// above, optional depth and lateral offsets. Alternating widths form pleats.
function bands(b, rows, count, folds = 0) {
  const at = ([h,w,d,,z=0,x=0],i) => {
    const a = i*tau/count, r = i%2 ? 1-folds : 1;
    return [x+r*w*Math.cos(a),h,z+r*d*Math.sin(a)];
  };
  for (let j=1; j<rows.length; j++) {
    const p=rows[j-1], q=rows[j];
    for (let i=0; i<count; i++) {
      b.quad(at(p,i),at(q,i),at(q,i+1),at(p,i+1),p[3], i%2 ? 1-folds : 1);
    }
  }
}

function coat(b) {
  // Cut the mantle, piping and crossed lapel into the same continuous
  // surface. The coloured seams stay attached as the shoulders roll.
  const seam = i => {
    const a = i*tau/16, x = Math.cos(a), z = Math.sin(a);
    const drop = Math.abs(z)**4 * (z>0 ? .092 : .135);
    const at = (y,w,d) => [x*w,y,z*d];
    return [at(-.025,.125,.112),at(.117,.15,.118),at(.264-drop,.183,.13),
      at(.277-drop,.187,.134),at(.318-drop*.54,.179,.12),at(.35-drop*.37,.135,.101),
      at(.377,.08,.083)];
  }
  for (let i=0;i<16;i++) {
    const p=seam(i),q=seam(i+1);
    const hues=[ink,teal,gold,jade,0x34716d,i>=9 ? 0xffe3b9 : teal];
    for (let j=0;j<hues.length;j++) b.quad(p[j],p[j+1],q[j+1],q[j],hues[j]);
  }
  bands(b, [[-.044,.149,.13,0x723225],[-.022,.158,.137,0xbc5328],
    [.021,.155,.138,gold],[.033,.15,.134]],16);
  b.box(-.017,-.003,.138,.092,.065,.027,0x874027);
  b.box(-.017,-.003,.156,.053,.041,.012,gold);
  b.pole([0,.329,0],[0,.443,0],.066,skin,.073,8);
  bands(b, [[.335,.103,.099,silk],[.364,.107,.102,0xf5632d],[.383,.091,.084]],14);
}

// Each ring describes the jaw, cheek, forehead and nose as one continuous
// skin. The eyes and ink lines use the same profile as the cheeks below.
const face = [
  [.012,.034,.043,-.028,0], [.022,.053,.063,-.029,0], [.041,.071,.079,-.024,0],
  [.067,.086,.092,-.014,.002], [.082,.093,.098,-.011,.018],
  [.114,.098,.105,-.006,.009], [.154,.101,.107,-.002,.001], [.205,.091,.092,.002,0],
];

function cheek(u, y, inset=0) {
  const i = Math.max(1,face.findIndex(p => p[0]>=y));
  const a=face[i-1], b=face[i], t=(y-a[0])/(b[0]-a[0]);
  const at = k => a[k]+t*(b[k]-a[k]);
  const nose = at(4)*Math.max(0,1-Math.abs(u)/.23);
  return [u*at(1), y, at(3)-at(2)*Math.sqrt(1-u*u)-nose-inset];
}

function eyes(b) {
  // Paint a tapered dark lash around the warm iris. The highlight stays
  // inside the eyelid when the whole strip contracts for a blink.
  for (const s of [-1,1]) {
    const p = (u,y,d=.002) => cheek(s*u,y,d);
    const outline = [[.193,.109,.109],[.344,.114,.103],[.503,.116,.103],[.662,.115,.115]];
    for (let i=1;i<outline.length;i++) {
      const [a,h,l]=outline[i-1], [c,k,m]=outline[i];
      if (i!==1) b.tri(p(a,l),p(c,k),p(a,h),0xffebc8);
      if (i!==3) b.tri(p(a,l),p(c,m),p(c,k),0xffebc8);
      b.quad(p(a,h),p(c,k),p(c,k+.004),p(a,h+.004),hair);
    }
    b.quad(p(.323,.104,.004),p(.485,.104,.004),p(.487,.115,.004),p(.319,.115,.004),0x38211b);
    b.tri(p(.346,.112,.005),p(.392,.113,.005),p(.373,.109,.005),0xffcc85);
  }
}

function headAndHat(b) {
  const arc=[0,.115,.233,.382,.536,.693,.84,.951,1];
  for (const s of [-1,1]) {
    for (let j=1;j<face.length;j++) {
      const low=face[j-1][0], high=face[j][0];
      for (let i=1;i<arc.length;i++) {
        const a=s*arc[i-1], c=s*arc[i];
        const u=Math.min(a,c), v=Math.max(a,c);
        b.quad(cheek(u,low),cheek(u,high),cheek(v,high),cheek(v,low),
          i===8 && j>=4 ? hair : skin);
      }
      // The hair follows the same temple and jaw edges around the nape.
      const back = (i, [y,w,d,z]) => [s*w*Math.cos(i*tau/12), y, z+1.21*d*Math.sin(i*tau/12)];
      for (let i=0;i<3;i++) {
        const start = s>0 ? i : i+1;
        b.quad(back(start,face[j-1]),back(start,face[j]),
          back(start+s,face[j]),back(start+s,face[j-1]),j>1 ? hair : skin);
      }
    }
    const p = (u,y) => cheek(s*u,y,.0025);
    b.quad(p(.201,.127),p(.422,.133),p(.432,.141),p(.19,.132),hair);
    b.tri(p(.422,.133),p(.432,.141),p(.728,.144),hair);
    const lip = (u,y) => cheek(s*u,y,.0012);
    b.quad(lip(0,.051),lip(.118,.052),lip(.12,.056),lip(0,.055),0x91432d);
    b.tri(lip(.118,.052),lip(.12,.056),cheek(s*.284,.056,-.001),0x91432d);
    b.quad(cheek(0,.048,-.001),cheek(s*.118,.049,-.001),lip(.118,.052),lip(0,.051),skin);
    bands(b, [[.061,.006,.008,skin,.001,s*.086],[.073,.013,.014,skin,0,s*.092],
      [.093,.016,.022,skin,.002,s*.095],[.107,.013,.018,skin,.003,s*.096],
      [.114,.004,.007,0,.006,s*.092]],7);
  }

  // A soft knotted bun with a vermilion tie and a slender pin.
  bands(b, [[.046,.038,.034,silk,.092],[.068,.058,.046,silk,.105],
    [.082,.059,.051,hair,.109],[.114,.067,.063,0x332731,.125],
    [.146,.053,.05,hair,.128],[.17,.019,.021,0,.126]],12,.034);
  b.pole([-.089,.11,.135],[.107,.135,.121],.01,gold,.005,6);

  // Woven bamboo with a subtly rolled, lacquer-bound edge.
  const ring = (r,h,i) => {
    const a = i*tau/36;
    return [r*Math.cos(a),h+.084*r*Math.sin(a),r*Math.sin(a)+.006];
  };
  const straw = [0xe0a95a,0xf5cb7d,0xe9b75d,0xf2bd70];
  const profile = [[.084,.37],[.142,.315],[.209,.262],[.224,.252],
    [.279,.215],[.332,.195],[.344,.187],[.338,.176]];
  for (let i=0;i<36;i++) {
    const edge = j => ring(...profile[j],i);
    const next = j => ring(...profile[j],i+1);
    b.tri([0,.417,.006],next(0),edge(0),straw[i%4]);
    const palette = [straw[i%4],straw[(i+1)%4],i%2 ? 0xb57231 : gold,
      straw[i%4],straw[(i+1)%4],0xfbd48b,0x744225];
    for (let j=0;j<palette.length;j++) b.quad(edge(j),next(j),next(j+1),edge(j+1),palette[j]);
    b.tri([0,.369,.006],edge(7),next(7),i%2 ? 0x9b5e31 : 0xac703b);
  }
  b.pole([0,.381,.006],[0,.412,.006],.061,0x7c3520,.045,10);
  b.pole([0,.411,.006],[0,.441,.006],.041,gold,.017,8);
}

function bamboo(b) {
  const at = y => [0,y,0];
  b.pole(at(-reach),at(.99),.025,0xe8b569,.018,8);
  b.pole(at(-reach),at(-reach+.09),.031,0x54352c,.029,7);
  for (let j=-3; j<3; j++) {
    const y = j*.38+.155;
    b.pole(at(y),at(y+.019),.026-.0017*j,0x7b472a,.026-.0017*j,7);
  }
  b.pole(at(.903),at(.983),.021,0x874127,.022,7);
}

function palm(b, side) {
  b.pole([-.034,-.044,0],[-.034,.045,0],.033,0xb66b41,.032,7);
  for (let i=0; i<4; i++) {
    const y = (i-1.5)*.023;
    b.pole([-.04,y,.026*side],[.026,y,.023*side],.013,skin,.011,5);
    b.pole([.025,y,.023*side],[.033,y,-.006*side],.012,skin,.01,5);
  }
  b.pole([-.044,-.025,-.019*side],[.014,.022,-.031*side],.019,0xedaa68,.015,6);
}

function sleeve(b) {
  bands(b, [[-.056,.049,.048,teal],[-.015,.091,.092,teal],
    [.059,.106,.112,0x326d68],[.123,.103,.106,0x316664],
    [.17,.091,.093,ink],[.201,.078,.076,jade],[.224,.068,.066,gold],
    [.236,.065,.064,ink],[.277,.039,.04]],14,.033);
}

function shoe(b) {
  bands(b, [[-.112,.059,.105,0x392629,-.03],[-.024,.06,.11,0xa96b37,-.03],
    [-.01,.061,.113,0x292632,-.031],[.032,.046,.068,0x292632,-.011],
    [.06,.031,.044]],8);
}

function smooth(t) {
  t = Math.max(0,Math.min(1,t));
  return t*t*(3-2*t);
}

// Open at the knees, with separate folds trailing behind the lower back.
function hem(b) {
  const at = (i,depth) => {
    const a = -.52 + i*.095 + .049*depth;
    const fold = Math.cos(i*tau/5);
    const r = .123+depth*(.114+.036*depth+.012*fold);
    return [-r*Math.cos(a), -.019-depth*(.262+.083*Math.cos(a-.52)+.006*fold), r*Math.sin(a)];
  };
  const levels=[0,.37,.69,.864,.898,1], colors=[ink,teal,teal,gold,jade];
  for (let i=0;i<24;i++) {
    for (let j=0;j<colors.length;j++) {
      const p=levels[j], q=levels[j+1];
      b.quad(at(i,p),at(i,q),at(i+1,q),at(i+1,p),colors[j],.95+.07*Math.cos(i*tau/5));
    }
  }
}

function streamers(b) {
  for (const s of [-1,1]) {
    const at = (i,side) => {
      const t = i/12, width = .038*(1-t*.57);
      return [t*(.151+.109*s)+side*width*.24, -.103*t+.069*t*s+side*width,
        .125+t*(.51+.06*s)+side*width*.18];
    };
    for (let j=0;j<12;j++) b.quad(at(j,-1),at(j,1),at(j+1,1),at(j+1,-1),
      j===10 ? gold : s>0 ? 0xf55128 : 0xb72a20);
  }
}

export function createPuntsman(brush, terrain) {
  const group = new Group();
  // Keep local vertices for each moving part, but render the whole figure in
  // one draw call per pass. The river's random sequence remains untouched.
  const parts = [];
  let seed = 217;
  const random = () => ((seed = Math.imul(seed,1664525)+1013904223 | 0) >>> 0) / 4294967296;
  function part(draw,deform) {
    const b = brush(random);
    draw(b);
    const local = b.finish(terrain).geometry;
    softenMesh(local, {crease:65, blend:.65});
    const {position, pigment, normal} = local.attributes;
    const matrix = new Matrix4();
    parts.push({matrix, position, pigment, normal, deform});
    return matrix;
  }

  const waist = new Vector3(), handle = new Vector3(), axis = new Vector3(), tip = new Vector3();
  const body = part(coat), head = part(headAndHat), skirt = part(hem);
  const ties = part(streamers, (a,n,time,rowing) => {
    for (let i=0;i<a.length;i+=3) {
      const t = (a[i+2]-.125)*1.9;
      const u=time*3.5-t*4, v=time*4.8-t*5.3;
      const dx=.048*Math.sin(u), dy=.102*rowing-.053+.076*Math.sin(v);
      a[i+1] += t*dy;
      a[i] += t*dx;
      // Inverse-transpose of the local shear, before the rigid head pose.
      n[i+2] -= 1.9*(n[i]*(dx-.192*t*Math.cos(u))+n[i+1]*(dy-.4028*t*Math.cos(v)));
    }
  });
  const pole = part(bamboo);
  const limbs = [-1,1].map(side => {
    // The boots stay planted on the rising stern deck during every stroke.
    const ankle = new Vector3(side*.146,side>0 ? .515 : .48,side>0 ? 1.997 : 1.728);
    part(shoe).makeRotationY(side>0 ? -1.38 : -.69).setPosition(ankle);
    return {
      side, ankle,
      leg: {
        bend: new Vector3(.85,0,side>0 ? -.16 : -.73),
        upper: part(b => bands(b,[[-.034,.082,.078,ink],[.134,.092,.09,teal],
          [.212,.079,.076,teal],[.268,.043,.045]],10)),
        lower: part(b => bands(b,[[-.039,.048,.048,teal],[.018,.078,.078,teal],
          [.112,.073,.074,ink],[.149,.044,.046,0x392629],[.223,.041,.044]],10)),
      },
      arm: {
        bend: new Vector3(.16,-.6,side),
        upper: part(b => bands(b,[[-.064,.042,.042,0x397874],[-.013,.078,.08,0x397874],
          [.067,.092,.09,teal],[.182,.08,.081,teal],
          [.255,.089,.093,teal],[.343,.051,.053]],12,.036)),
        lower: part(sleeve),
      },
      hand: part(b => palm(b,side)),
    };
  });
  const gaze = part(eyes,(a,n,time) => {
    const blink = Math.cos(time*1.36+.58*Math.sin(time*.85)+.64);
    const open = 1-.91*smooth((blink-.994)/.006);
    for (let i=1;i<a.length;i+=3) {
      a[i]=.109+(a[i]-.109)*open;
      n[i]/=open;
    }
  });

  const size = parts.reduce((n,p) => n + p.position.array.length, 0);
  const points = new BufferAttribute(new Float32Array(size), 3).setUsage(DynamicDrawUsage);
  const normals = new BufferAttribute(new Float32Array(size), 3).setUsage(DynamicDrawUsage);
  const pigment = new BufferAttribute(new Uint8Array(size), 3, true);
  let offset = 0;
  for (const p of parts) {
    const end = offset + p.position.array.length;
    p.output = new BufferAttribute(points.array.subarray(offset,end), 3);
    p.lighting = new BufferAttribute(normals.array.subarray(offset,end), 3);
    pigment.array.set(p.pigment.array,offset);
    offset = end;
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position',points);
  geometry.setAttribute('normal',normals);
  geometry.setAttribute('pigment',pigment);
  geometry.boundingSphere = new Sphere(new Vector3(.33,1,1.94), 2);
  group.add(new Mesh(geometry,terrain));

  const angle = new Euler(0,0,0,'ZXY'), rotation = new Quaternion();
  const root = new Vector3(), joint = new Vector3(), dir = new Vector3(), wrist = new Vector3();
  const across = new Vector3(), along = new Vector3();
  function align(matrix, origin, direction) {
    matrix.makeRotationFromQuaternion(rotation.setFromUnitVectors(up,direction)).setPosition(origin);
  }
  function solve(pair, length, start, end) {
    // Equal-length bones place the elbow or knee on a perpendicular bisector.
    dir.subVectors(end,start);
    const height = Math.sqrt(Math.max(0,length*length-dir.lengthSq()*.25));
    dir.normalize();
    joint.copy(pair.bend).addScaledVector(dir,-dir.dot(pair.bend)).setLength(height)
      .addScaledVector(start,.5).addScaledVector(end,.5);
    align(pair.upper,start,dir.subVectors(joint,start).normalize());
    align(pair.lower,joint,dir.subVectors(end,joint).normalize());
  }

  function update(time, flight) {
    // Load the forward leg, drive the pole aft, lift, then reach forward.
    const cycle = (time*.335+.017*Math.sin(time*1.36)+.009*Math.sin(time*.74))%1;
    const rowing = smooth(flight*(1.56-.56*flight));
    const load = rowing*(smooth(cycle/.14)-smooth((cycle-.17)/.31));
    // At the landing a lighter stroke every six seconds keeps the tip
    // touching the water between lifts, even with the boat pitching.
    const idle = time*1.01+.13*Math.sin(time*.7)-.81;
    const lift = .91*(1-rowing)*smooth((Math.sin(idle)-.24)/.72)
      + rowing*(smooth((cycle-.55)/.15)-smooth((cycle-.845)/.135));
    const sweep = smooth(cycle/.605)-smooth((cycle-.605)/.395);
    const breath = Math.sin(time*1.56+.15*Math.sin(time*.91));
    const rest = (1-rowing)*Math.cos(idle);
    const push = rowing*(2*sweep-1)+.37*rest;
    // The weight transfer leads the wrists by a fraction of the stroke.
    const shift = rowing*Math.sin(tau*cycle)-.46*(1-rowing)*Math.sin(idle);
    const lead = push+.19*shift;
    waist.set(.007-.017*push+.014*load+.012*shift,
      .919+.014*lead-.036*load+.007*lift+.006*breath, 1.865+.047*lead);
    body.makeRotationFromEuler(angle.set(.143*lead-.024*load,
      -1.268+.124*lead+.055*rest-.04*shift, -.071+.023*lead-.019*load-.012*shift))
      .setPosition(waist);
    // Look up as the grip slides down the shaft to clear the brim.
    const nod = .087+.093*load-.031*push+.015*breath+.204*lift;
    const glance = (1-rowing)*smooth((Math.sin(time*.58-.2)-.46)/.54);
    head.makeRotationFromEuler(angle.set(nod,.155*rest-.1*push-.34*glance,.021*breath))
      .setPosition(-.01,.382,.005).premultiply(body);
    gaze.copy(head);

    handle.set(.577+.014*lift-.016*push, 1.060+.165*lift-.023*load-.026*push+.007*breath, 1.903+.121*push);
    axis.set(-.285-.129*lift+.024*push,1,-.281-.297*push-.05*lift).normalize();
    tip.copy(handle).addScaledVector(axis,-reach);
    const gap=.322+.018*load-.076*lift+.012*rest;
    align(pole,handle,axis);
    across.setFromMatrixColumn(pole,0);
    along.setFromMatrixColumn(pole,2);
    skirt.makeRotationFromEuler(angle.set(-.116*load+.091*Math.sin(time*3.6),.083*push,
      -.085*rowing+.05*Math.sin(time*2.9))).setPosition(waist);
    ties.makeTranslation(0,.074,0).premultiply(head);

    for (const {side,ankle,leg,arm,hand} of limbs) {
      root.set(side*.087,-.04,side*.048).add(waist);
      solve(leg,legLength,root,ankle);
      wrist.copy(handle);
      if (side<0) wrist.addScaledVector(axis,gap);
      root.set(.152*side,.29,0).applyMatrix4(body);
      arm.bend.set(.16+.075*shift,-.6-.12*load+.059*lift,side);
      solve(arm,armLength,root,wrist);
      // Both palms pivot around the shaft as the elbows come through.
      const twist = Math.atan2(-dir.dot(along),dir.dot(across));
      hand.makeRotationY(.65*twist).premultiply(pole).setPosition(wrist);
    }

    for (const p of parts) {
      p.output.array.set(p.position.array);
      p.lighting.array.set(p.normal.array);
      if (p.deform) p.deform(p.output.array,p.lighting.array,time,rowing);
      p.output.applyMatrix4(p.matrix);
      p.lighting.transformDirection(p.matrix);
    }
    points.needsUpdate = true;
    normals.needsUpdate = true;
  }

  update(0,0);
  geometry.setAttribute('restCoord', new BufferAttribute(points.array.slice(),3));
  // Reused in place, in the boat's local coordinates. The water shader can
  // intersect the pole's axis with the river after applying the boat pose.
  return {group,update,tip,axis};
}
