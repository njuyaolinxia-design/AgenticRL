import {DoubleSide,InstancedMesh,Matrix4,ShaderMaterial,SphereGeometry} from 'three';
import {span} from './riverPath.js';
import {atmosphere} from './riverInk.js';

// Each cloud occupies an ellipsoid. Work in its unit sphere and integrate
// the chord seen by the camera, sampling density around its midpoint. This
// keeps wisps three-dimensional without marching the whole screen.
export function riverClouds(ink,uniforms,rng){
  const banks=[];
  for(let i=-1;i<=6;i++){
    const z=-i*span-12;
    const sign=i%2===0?1:-1;
    banks.push(
      [8.2*sign,.93,z-7,6.1,.82,4.2],
      [-6.1*sign,.71,z-15,5.42,.62,3.56],
      [-11*sign,5.6+rng()*4,z-8,9.7,1.54,6.1],
      [15*sign,10+rng()*4,z-11,13.2,2,7.4],
      [-19*sign,13+rng()*5,z+5,13,2.32,9],
    );
  }
  // Let the tower and suspension bridge emerge above a separate cloud shelf.
  banks.push([-6,12,-55,10,1.74,4],[8,3.4,-45,6.2,1.27,3.1]);
  const material=new ShaderMaterial({
    transparent:true,depthWrite:false,side:DoubleSide,uniforms,
    vertexShader:`
      uniform float clockTime,reflection;
      varying vec3 center,extent,local;
      void main(){
        center=instanceMatrix[3].xyz;
        extent=vec3(instanceMatrix[0].x,instanceMatrix[1].y,instanceMatrix[2].z);
        float wave=clockTime*.095+center.z*.48;
        center.x+=sin(wave)*extent.x*.22;
        center.y+=sin(wave*1.29)*extent.y*.125;
        local=position;
        vec3 world=center+position*extent;
        world.y*=reflection;
        float d=distance(cameraPosition,center);
        if(reflection<0.||d<9.||d>97.){
          gl_Position=vec4(2.,2.,2.,1.);
          return;
        }
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader:ink+atmosphere+`
      varying vec3 center,extent,local;
      void main(){
        vec3 eye=cameraPosition;
        eye.y*=reflection;
        float d=length(center-eye);
        if(d<9.||d>97.)discard;
        vec3 ray=normalize(local-(eye-center)/extent);
        float chord=-dot(ray,local);
        if(chord<.04)discard;
        vec3 p=local+chord*ray;
        vec3 q=center+extent*p;
        vec2 uv=vec2(q.x+.43*q.z,q.z*.35)*.041;
        uv.x+=clockTime*.007;
        vec4 roll=texture2D(scroll,uv);
        uv.y+=p.y*.256+roll.r*.24;
        float thread=texture2D(scroll,uv*vec2(2.4,1.9)+vec2(-clockTime*.009,0.)).a;
        float edge=p.y+.47*(roll.a-.48);
        float density=thread*.51+roll.a*.52-.44*abs(edge)-.33*dot(p,p);
        float alpha=smoothstep(.015,.56,density)*chord*chord;
        alpha*=smoothstep(9.,24.,d)*(1.-smoothstep(71.,97.,d));
        vec3 color=mix(mountainAir(),mistTone(),.41+.32*thread);
        color+=sunlight()*(.17+.11*p.y);
        gl_FragColor=vec4(color,alpha*(.84-.24*night()));
      }`,
  });
  material.forceSinglePass=true;
  const clouds=new InstancedMesh(new SphereGeometry(1,12,8),material,banks.length);
  const matrix=new Matrix4();
  banks.forEach(([x,y,z,w,h,d],i)=>clouds.setMatrixAt(i,matrix.makeScale(w,h,d).setPosition(x,y,z)));
  return clouds;
}
