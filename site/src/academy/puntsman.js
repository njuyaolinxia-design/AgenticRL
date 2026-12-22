import {
  BufferAttribute, BufferGeometry, DynamicDrawUsage, Euler, Group, Matrix4,
  Mesh, Quaternion, Sphere, Vector3,
} from 'three';

const tau = 2 * Math.PI;
const cloth = [0x274647, 0x356362, 0x213339, 0x23464a];
const limb = .3, gripGap = .333;
const up = new Vector3(0, 1, 0);

function robe(b, rings) {
  const point = ([y, w, d], i) => [w*Math.cos(tau*i/16), y, d*Math.sin(tau*i/16)];
  for (let j = 1; j < rings.length; j++) {
    const a = rings[j-1], c = rings[j];
    for (let i = 0; i < 16; i++) {
      b.quad(point(a,i), point(a,i+1), point(c,i+1), point(c,i), cloth[i%4]);
    }
  }
}

function torso(b) {
  robe(b, [[-.02,.12,.105], [.29,.18,.114], [.38,.086,.077]]);
  b.pole([0,.339,0], [0,.565,0], .083, 0x593322, .121, 10);
  b.pole([0,.423,.018], [0,.569,.017], .115, 0x25272a, .117, 12);
  b.pole([0,.372,0], [0,.41,0], .11, 0xb12517, .105, 10);

  // Radial straw panels and a dark bound rim, slightly tipped towards the bow.
  const straw = (i, r) => {
    const a = tau*i/32;
    return [r*Math.cos(a), .556+.15*r*Math.sin(a), .006+r*Math.sin(a)];
  };
  for (let i = 0; i < 32; i++) {
    const a = straw(i,.333), c = straw(i+1,.333);
    b.tri([0,.793,-.037], a, c, [0xdb9b42,0xf7d18b,0xf1b451,0xe4ac53][i%4]);
    b.quad(a, c, straw(i+1,.346), straw(i,.346), 0x7e4a23);
  }
  b.pole([0,.759,-.032], [0,.819,-.04], .054, 0x583120, .023, 10);
}

function bamboo(b) {
  const at = y => [0,y,0];
  b.pole(at(-1.26), at(.98), .027, 0xe2ad65, .019, 7);
  for (let j = -3; j < 3; j++) {
    const y = j*.38+.155;
    b.pole(at(y), at(y+.02), .026-.002*j, 0x744129, .026-.002*j, 7);
  }
  for (const y of [0, gripGap]) {
    b.pole(at(y-.048), at(y+.048), .052, 0xbc814e, .048, 8);
    b.pole([-.034,y-.033,.017], [-.043,y+.027,.012], .024, 0xdd995b);
  }
}

export function createPuntsman(brush, terrain) {
  const group = new Group();
  // Keep local vertices for each moving part, but render the whole figure in
  // one draw call per pass. The river's random sequence remains untouched.
  const parts = [];
  let seed = 217;
  const random = () => ((seed = Math.imul(seed,1664525)+1013904223 | 0) >>> 0) / 4294967296;
  function part(draw) {
    const b = brush(random);
    draw(b);
    const {position, pigment} = b.finish(terrain).geometry.attributes;
    const matrix = new Matrix4();
    parts.push({matrix, position, pigment});
    return matrix;
  }

  const waist = new Vector3(0,.922,1.863);
  part(b => {
    // The placeholder deck sits slightly lower than the Blender deck.
    for (const [x,y,z] of [[-.145,.375,-.121], [.112,.397,.103]]) {
      b.box(x,y+.06,z-.019,.121,.12,.206,0x302825);
      b.pole([x,y+.083,z], [x,.651,z], .056, 0x302825);
    }
    robe(b, [[.54,.233,.184], [.72,.178,.15], [.93,.131,.115]]);
    b.pole([0,.88,0], [0,.951,0], .149, 0xbf5c26, .142, 12);
    b.pole([0,.921,0], [0,.935,0], .149, 0xefad4d, .148, 12);
  }).makeTranslation(0,0,waist.z);
  const body = part(torso);
  const silk = part(b => {
    b.quad([0,0,0], [.04,.013,-.04], [.21,-.107,.12], [.165,-.075,.154], 0xb12517);
    b.tri([.21,-.107,.12], [.165,-.075,.154], [.308,-.144,.317], 0xe84424);
  });
  const pole = part(bamboo);
  const arms = [-1,1].map(side => ({
    side,
    bend: new Vector3(.16,-.6,side),
    upper: part(b => b.pole([0,-.036,0], [0,limb+.033,0], .083, 0x294f53, .096, 9)),
    lower: part(b => {
      b.pole([0,-.03,0], [0,limb-.023,0], .105, 0x285353, .068, 9);
      b.pole([0,limb-.067,0], [0,limb-.045,0], .078, 0xb9803e, .077, 9);
    }),
  }));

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
  const handle = new Vector3(), axis = new Vector3(), wrist = new Vector3();
  const shoulder = new Vector3(), elbow = new Vector3(), dir = new Vector3();
  function align(matrix, origin, direction) {
    matrix.makeRotationFromQuaternion(rotation.setFromUnitVectors(up,direction)).setPosition(origin);
  }

  function update(time, flight) {
    const phase = time*2.65, effort = .12+.88*flight;
    const push = effort*Math.sin(phase);
    // Plant and sweep towards +Z, then lift clear of the water on the return.
    const t = Math.max(0,Math.min(1,-2*Math.cos(phase)));
    const lift = effort*t*t*(3-2*t);
    handle.set(.565+.014*lift, 1.04+.165*lift, 1.902+.096*push);
    axis.set(-.259-.147*lift,1,-.28-.26*push).normalize();
    align(pole,handle,axis);
    body.makeRotationFromEuler(angle.set(.105*push,-1.29+.084*push,-.042+.035*push)).setPosition(waist);
    silk.makeRotationX(-.21*flight+.13*Math.sin(time*5.7)).setPosition(.025,.392,.084).premultiply(body);

    for (const arm of arms) {
      shoulder.set(.152*arm.side,.29,0).applyMatrix4(body);
      wrist.copy(handle);
      if (arm.side < 0) wrist.addScaledVector(axis,gripGap);
      // Equal-length bones place the elbow on the perpendicular bisector.
      // Project the bend direction onto this plane to keep the elbows apart.
      dir.subVectors(wrist,shoulder);
      const height = Math.sqrt(Math.max(0,limb*limb-dir.lengthSq()*.25));
      dir.normalize();
      elbow.copy(arm.bend).addScaledVector(dir,-dir.dot(arm.bend)).setLength(height)
        .addScaledVector(shoulder,.5).addScaledVector(wrist,.5);
      align(arm.upper,shoulder,dir.subVectors(elbow,shoulder).normalize());
      align(arm.lower,elbow,dir.subVectors(wrist,elbow).normalize());
    }
    for (const p of parts) {
      p.output.array.set(p.position.array);
      p.output.applyMatrix4(p.matrix);
    }
    points.needsUpdate = true;
  }

  update(0,0);
  return {group,update};
}
