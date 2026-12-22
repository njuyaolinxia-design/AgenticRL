import {
  BufferAttribute, BufferGeometry, DynamicDrawUsage, Euler, Group, Matrix4,
  Mesh, Quaternion, Sphere, Vector3,
} from 'three';

const tau = 2 * Math.PI;
const teal = 0x295855, jade = 0x66a58c, ink = 0x162f3c, silk = 0xcb3d20;
const gold = 0xf3bc64, hair = 0x251f25, skin = 0xd98d54;
const reach = 1.26, armLength = .3, legLength = .231;
const up = new Vector3(0, 1, 0);

// Elliptical sections: height, half-width, half-depth, colour of the band
// above, optional depth offset. Alternating widths form sewn-in pleats.
function bands(b, rows, count, folds = 0) {
  const at = ([h,w,d,,z=0],i) => {
    const a = i*tau/count, r = i%2 ? 1-folds : 1;
    return [r*w*Math.cos(a),h,z+r*d*Math.sin(a)];
  };
  for (let j=1; j<rows.length; j++) {
    const p=rows[j-1], q=rows[j];
    for (let i=0; i<count; i++) {
      b.quad(at(p,i),at(p,i+1),at(q,i+1),at(q,i),p[3], i%2 ? 1-folds : 1);
    }
  }
}

function coat(b) {
  bands(b, [[-.02,.123,.113,teal],[.13,.156,.121,teal],
    [.282,.19,.117,0x397874],[.37,.096,.089]], 12, .08);
  // Crossed linen collar and a jade shoulder mantle, seen mostly from aft.
  b.quad([-.089,.36,-.068],[-.056,.374,-.095],[.027,.232,-.129],[-.006,.192,-.129],0xffdfa4);
  b.quad([.07,.363,-.079],[.112,.325,-.079],[.012,.167,-.134],[-.027,.191,-.134],jade);
  b.quad([-.027,.191,-.134],[.012,.167,-.134],[-.083,.03,-.105],[-.127,.03,-.051],jade);
  for (const s of [-1,1]) {
    b.quad([s*.08,.365,.056],[s*.181,.298,.047],[0,.178,.134],[0,.274,.139],jade);
    b.tri([s*.181,.298,.047],[0,.178,.134],[0,.153,.134],gold);
  }
  bands(b, [[-.044,.149,.13,0x723225],[-.022,.158,.137,0xbc5328],
    [.021,.155,.138,gold],[.033,.15,.134]],12);
  b.box(-.017,-.003,.138,.092,.065,.027,0x874027);
  b.box(-.017,-.003,.156,.053,.041,.012,gold);
  b.pole([0,.329,0],[0,.443,0],.066,skin,.073,8);
  bands(b, [[.335,.093,.086,silk],[.364,.107,.102,0xf5632d],[.383,.091,.084]],10);
}

function headAndHat(b) {
  // The nape, tied locks and a hairpin remain visible below the straw brim.
  bands(b, [[.018,.049,.062,skin,-.029],[.071,.093,.094,skin,-.021],
    [.149,.103,.112,skin],[.223,.074,.077]],10);
  b.tri([-.023,.119,-.111],[.023,.119,-.111],[0,.083,-.142],skin);
  b.tri([-.02,.058,-.109],[.02,.058,-.109],[0,.052,-.109],0x803f31);
  b.pole([0,.055,.045],[0,.214,.018],.077,hair,.114,10);
  b.pole([0,.075,.126],[0,.159,.138],.062,hair,.045,8);
  b.pole([0,.057,.11],[0,.088,.123],.06,silk,.066,8);
  b.pole([-.089,.11,.135],[.107,.135,.121],.012,gold,.006,5);
  for (const s of [-1,1]) {
    b.tri([s*.02,.132,-.113],[s*.067,.139,-.087],[s*.026,.125,-.113],hair);
    b.tri([s*.019,.11,-.116],[s*.064,.115,-.092],[s*.04,.103,-.109],hair);
    b.pole([s*.095,.067,-.002],[s*.096,.106,-.006],.014,skin,.02,6);
    b.tri([s*.091,.155,-.074],[s*.088,.18,-.012],[s*.078,.018,-.044],hair);
  }

  // Curved bamboo ribs, two rows of staggered over-under weaving, lacquer
  // binding and a darker underside. The brim is tipped towards the channel.
  const ring = (r,h,i) => {
    const a = i*tau/32;
    return [r*Math.cos(a),h+.084*r*Math.sin(a),r*Math.sin(a)+.006];
  };
  const straw = [0xd89b49,0xffdb8e,0xe9af58,0xf7c674];
  const profile = [[.103,.351],[.216,.258],[.236,.244],[.32,.198],[.342,.191],[.34,.177]];
  for (let i=0; i<32; i++) {
    const edge = j => ring(...profile[j],i);
    const next = j => ring(...profile[j],i+1);
    b.tri([0,.417,.006],edge(0),next(0),straw[i%4]);
    const palette = [straw[(i+1)%4],i%2 ? 0xb56b2f : gold,straw[i%4],0xffd783,0x744225];
    for (let j=0; j<palette.length; j++) b.quad(edge(j),next(j),next(j+1),edge(j+1),palette[j]);
    b.tri([0,.369,.006],edge(5),next(5),i%2 ? 0x93542a : 0xb97434);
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
  bands(b, [[-.034,.08,.08,teal],[.064,.111,.117,0x326d68],
    [.166,.094,.099,ink],[.204,.075,.073,jade],[.223,.069,.066,gold],
    [.235,.061,.061,ink],[.265,.043,.042]],10,.085);
}

function shoe(b) {
  bands(b, [[-.112,.059,.105,0x392629,-.03],[-.024,.06,.11,0xa96b37,-.03],
    [-.01,.061,.113,0x292632,-.031],[.032,.046,.068,0x292632,-.011],
    [.06,.031,.044]],8);
  b.tri([-.044,.03,-.039],[.044,.03,-.039],[0,.014,-.142],gold);
}

function smooth(t) {
  t = Math.max(0,Math.min(1,t));
  return t*t*(3-2*t);
}

// Open at the knees, with separate folds trailing behind the lower back.
function hem(b) {
  const at = (i,depth) => {
    const a = -.52 + i*.175, fold = i%2 ? .86 : 1;
    const r = .123+.168*depth*fold;
    return [-r*Math.cos(a), -.019-depth*(.262+.083*Math.cos(a-.52)), r*Math.sin(a)];
  };
  for (let i=0;i<13;i++) {
    b.quad(at(i,0),at(i+1,0),at(i+1,.86),at(i,.86),i%2 ? ink : teal);
    b.quad(at(i,.86),at(i+1,.86),at(i+1,.905),at(i,.905),gold);
    b.quad(at(i,.905),at(i+1,.905),at(i+1,1),at(i,1),i%2 ? teal : jade);
  }
}

function streamers(b) {
  for (const s of [-1,1]) {
    const at = (i,side) => {
      const t = i/7, width = .038*(1-t*.57);
      return [t*(.151+.109*s)+side*width*.24, -.103*t+.069*t*s+side*width,
        .125+t*(.51+.06*s)+side*width*.18];
    };
    for (let j=0;j<7;j++) b.quad(at(j,-1),at(j,1),at(j+1,1),at(j+1,-1),
      j===5 ? gold : s>0 ? 0xf55128 : 0xb72a20);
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
    const {position, pigment} = b.finish(terrain).geometry.attributes;
    const matrix = new Matrix4();
    parts.push({matrix, position, pigment, deform});
    return matrix;
  }

  const waist = new Vector3(), handle = new Vector3(), axis = new Vector3(), tip = new Vector3();
  const body = part(coat), head = part(headAndHat), skirt = part(hem);
  const ties = part(streamers, (a,time,rowing) => {
    for (let i=0;i<a.length;i+=3) {
      const t = (a[i+2]-.125)*1.9;
      a[i+1] += t*(.102*rowing-.053+.076*Math.sin(time*4.8-t*5.3));
      a[i] += t*.048*Math.sin(time*3.5-t*4);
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
          [.239,.074,.074]],9)),
        lower: part(b => bands(b,[[-.023,.071,.071,teal],[.112,.075,.075,ink],
          [.149,.044,.046,0x392629],[.223,.041,.044]],8)),
      },
      arm: {
        bend: new Vector3(.16,-.6,side),
        upper: part(b => bands(b,[[-.042,.071,.071,0x397874],[.063,.091,.091,teal],
          [.194,.078,.082,ink],[.319,.09,.093]],10,.08)),
        lower: part(sleeve),
      },
      hand: part(b => palm(b,side)),
    };
  });

  const size = parts.reduce((n,p) => n + p.position.array.length, 0);
  const points = new BufferAttribute(new Float32Array(size), 3).setUsage(DynamicDrawUsage);
  const pigment = new BufferAttribute(new Uint8Array(size), 3, true);
  let offset = 0;
  for (const p of parts) {
    const end = offset + p.position.array.length;
    p.output = new BufferAttribute(points.array.subarray(offset,end), 3);
    pigment.array.set(p.pigment.array,offset);
    offset = end;
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position',points);
  geometry.setAttribute('pigment',pigment);
  geometry.boundingSphere = new Sphere(new Vector3(.33,1,1.94), 2);
  group.add(new Mesh(geometry,terrain));

  const angle = new Euler(0,0,0,'ZXY'), rotation = new Quaternion();
  const root = new Vector3(), joint = new Vector3(), dir = new Vector3(), wrist = new Vector3();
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
    const rowing = flight*(2-flight);
    const load = rowing*(smooth(cycle/.14)-smooth((cycle-.17)/.31));
    // At the landing a lighter stroke every six seconds keeps the tip
    // touching the water between lifts, even with the boat pitching.
    const idle = time*1.01+.13*Math.sin(time*.7)-.81;
    const lift = .91*(1-rowing)*smooth((Math.sin(idle)-.24)/.72)
      + rowing*(smooth((cycle-.55)/.15)-smooth((cycle-.845)/.135));
    const sweep = smooth(cycle/.605)-smooth((cycle-.605)/.395);
    const breath = Math.sin(time*1.66), rest = (1-rowing)*Math.cos(idle);
    const push = rowing*(2*sweep-1)+.37*rest;
    waist.set(.007-.017*push+.012*load, .921+.014*push-.033*load+.009*lift+.005*breath, 1.865+.041*push);
    body.makeRotationFromEuler(angle.set(.124*push-.022*load,-1.268+.12*push+.055*rest,-.067+.026*push-.017*load)).setPosition(waist);
    // Look up as the grip slides down the shaft to clear the brim.
    const nod = .087+.083*load-.031*push+.015*breath+.204*lift;
    head.makeRotationFromEuler(angle.set(nod,.185*rest-.1*push,.021*breath))
      .setPosition(-.01,.382,.005).premultiply(body);

    handle.set(.577+.014*lift-.016*push, 1.060+.165*lift-.023*load-.026*push+.007*breath, 1.903+.121*push);
    axis.set(-.285-.129*lift+.024*push,1,-.281-.297*push-.05*lift).normalize();
    tip.copy(handle).addScaledVector(axis,-reach);
    const gap=.322+.018*load-.076*lift+.012*rest;
    align(pole,handle,axis);
    skirt.makeRotationFromEuler(angle.set(-.116*load+.091*Math.sin(time*3.6),.083*push,
      -.085*rowing+.05*Math.sin(time*2.9))).setPosition(waist);
    ties.makeTranslation(0,.074,0).premultiply(head);

    for (const {side,ankle,leg,arm,hand} of limbs) {
      root.set(side*.087,-.04,side*.048).add(waist);
      solve(leg,legLength,root,ankle);
      wrist.copy(handle);
      if (side<0) wrist.addScaledVector(axis,gap);
      hand.copy(pole).setPosition(wrist);
      root.set(.152*side,.29,0).applyMatrix4(body);
      solve(arm,armLength,root,wrist);
    }

    for (const p of parts) {
      p.output.array.set(p.position.array);
      if (p.deform) p.deform(p.output.array,time,rowing);
      p.output.applyMatrix4(p.matrix);
    }
    points.needsUpdate = true;
  }

  update(0,0);
  // Reused in place, in the boat's local coordinates. The water shader can
  // intersect the pole's axis with the river after applying the boat pose.
  return {group,update,tip,axis};
}
