import {DynamicDrawUsage, Euler, Group, Matrix4, Vector3} from 'three';

const {sin, cos, PI, abs} = Math;
const smooth = t => {
  t = Math.max(0, Math.min(1, t));
  return t*t*(3-2*t);
};

// The stern of the boat faces +Z. A crane extends its neck straight forward
// and trails both legs past its tail. Keep the torso inside the two wing roots.
const shoulder = .085, wrist = .53;
function crane(b) {
  const ink = 0x203234, white = 0xe4e4d6;
  b.pole([0,0,.37],[0,0,-.06],.043,white,shoulder,6);
  b.pole([0,0,-.06],[0,.02,-.23],shoulder,white,.04);
  b.pole([0,.02,-.23],[0,.066,-.69],.04,ink,.024,4);
  b.pole([0,.067,-.67],[0,.068,-.76],.044,white,.033);
  b.pole([0,.097,-.68],[0,.097,-.75],.021,0xc23d22,.014,4);
  b.pole([0,.065,-.75],[0,.057,-.94],.022,ink,0,4);
  for (const s of [-1,1]) {
    b.pole([s*.03,-.04,.18],[s*.045,-.062,.81],.015,ink,.009,3);
    b.tri([0,.03,.16],[s*.074,0,.25],[s*.07,0,.49],white);
    const root = [s*.042,.024,-.13], back = [s*.05,.009,.2];
    const joint = [s*wrist,.047,-.17], fold = [s*wrist,0,.15];
    b.quad(root,joint,fold,back,white);
    b.tri(back,fold,[s*.39,-.018,.275],0x809994);
    const edge = [s*.82,.016,-.09];
    b.tri(joint,edge,fold,white);
    // Fan the black primaries out behind the pale leading edge.
    for (let j=0; j<5; j++) {
      const u = j/5;
      const a = [s*(.82-.29*u),.016*(1-u),-.09+.24*u];
      const c = [s*(.82-.29*(u+.2)),.016*(.8-u),-.09+.24*(u+.2)];
      const tip = [s*(1.07-.29*u*u),-.035-.043*u,.028+.36*u];
      b.tri(a,tip,c,j===0 ? 0x53605b : ink);
    }
  }
}

// A folded, notched peach petal catches light on one rim as it rolls.
function blossom(b) {
  for (const s of [-1,1]) {
    const stem = [0,0,-.53], rim = [s*.36,.16,.03], lobe = [s*.16,.11,.5];
    b.tri(stem,rim,[0,0,.07],0xe97468);
    b.quad([0,0,.07],rim,lobe,[0,.05,.34],s>0 ? 0xffc4af : 0xf79a89);
  }
}

// One draw per flock, one for all petals. Keep the original vertices and
// deform only the shared position buffer. Both water passes use the same pose.
export function createRiverLife(brush, terrain) {
  const group = new Group();
  const rotation = new Euler(), transform = new Matrix4(), point = new Vector3();
  function batch(draw, count, radius) {
    const b = brush(() => .5);
    for (let i=0; i<count; i++) draw(b);
    const mesh = b.finish(terrain);
    group.add(mesh);
    const geometry = mesh.geometry;
    geometry.boundingSphere.center.set(0,0,0);
    geometry.boundingSphere.radius = radius;
    const positions = geometry.getAttribute('position').setUsage(DynamicDrawUsage);
    const rest = positions.array.slice(), stride = rest.length/count;
    return {positions,rest,stride,count};
  }
  const flock = batch(crane,4,45);
  const petals = batch(blossom,18,20);

  function fly(time,flight) {
    const {positions,rest,stride,count} = flock;
    const turn = time*.159-.76;
    for (let i=0; i<count; i++) {
      const course = turn-i*.075, phase = time*(4.65+i*.12)+i*2.35;
      const glide = .5+.5*cos(time*.77+i*.84);
      const lift = .19+(.66-.49*glide)*sin(phase);
      const bend = -.22+(.53-.42*glide)*sin(phase-1.12);
      const ca = cos(lift), sa = sin(lift), cb = cos(lift+bend), sb = sin(lift+bend);
      const x = -1.5+5.65*sin(course)+(i-1.5)*2.5;
      const y = 9.72-.75*sin(course)+.32*sin(time*.48+i*2)-.066*sin(phase)+flight*.38;
      const z = -30+abs(i-1.3)*2.9+.75*cos(course);
      transform.makeRotationFromEuler(rotation.set(0,-.85*cos(course),-.13*sin(course),'YXZ'));
      transform.setPosition(x,y,z);
      for (let k=i*stride; k<(i+1)*stride; k+=3) {
        point.fromArray(rest,k);
        // Hinge the outer wing about the moving wrist, a beat behind the arm.
        const d = abs(point.x);
        if (d>shoulder) {
          const arm = Math.min(d,wrist)-shoulder, hand = Math.max(0,d-wrist);
          point.x = Math.sign(point.x)*(shoulder+arm*ca+hand*cb);
          point.y += arm*sa+hand*sb;
        }
        point.applyMatrix4(transform).toArray(positions.array,k);
      }
    }
    positions.needsUpdate = true;
  }

  function drift(time,z,flight) {
    const {positions,rest,stride,count} = petals;
    for (let i=0; i<count; i++) {
      const age = (time/(10+i%5)+i*.618034)%1;
      const air = 1-smooth((age-.49)/.11), flutter = age*24+i;
      const side = i%2 ? 1 : -1;
      const x = side*(4.67-1.73*age+.49*sin(flutter*.54)+.16*air*sin(flutter));
      const y = .017+.003*sin(flutter)+5.6*Math.max(0,.6-age)+.057*air*sin(flutter);
      // Anchor the current in world space as the boat passes, tapering out at
      // both ends of the moving window and near the stone arch at Z = -126.
      const depth = (i*7.89+age*3.35-z+20)%20-15;
      const size = (.12+.025*sin(i*7))*smooth(Math.min(age,1-age)*10)
        *smooth(Math.min(depth+15,5-depth)/3)*smooth((abs(depth+z+126)-1.25)/2)*(1-.5*flight);
      transform.makeRotationFromEuler(rotation.set(air*.93*cos(flutter),flutter*.6,
        air*1.16*sin(flutter*1.3),'YXZ'));
      transform.setPosition(x,y,depth);
      for (let k=i*stride; k<(i+1)*stride; k+=3) {
        point.fromArray(rest,k).multiplyScalar(size).applyMatrix4(transform).toArray(positions.array,k);
      }
    }
    positions.needsUpdate = true;
  }

  function update(time,z,flight) {
    group.position.z = z;
    fly(time,flight);
    drift(time,z,flight);
  }
  update(0,0,0);
  return {group,update};
}
