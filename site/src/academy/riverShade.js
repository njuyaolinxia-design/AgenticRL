import {
  DepthTexture,DoubleSide,LessEqualCompare,LinearFilter,Matrix4,Mesh,MeshDepthMaterial,
  OrthographicCamera,Scene,Vector3,WebGLRenderTarget,
} from 'three';

// The close-up needs moving shadows under the brim and sleeves. Restrict
// the light's view to the ferry: two draws, independent of valley size.
export function ferryShade(boat,compact){
  const size=compact?256:512;
  const map=new WebGLRenderTarget(size,size);
  const depth=new DepthTexture(size,size);
  depth.magFilter=depth.minFilter=LinearFilter;
  depth.compareFunction=LessEqualCompare;
  map.depthTexture=depth;
  const lamp=new OrthographicCamera(-3.32,3.32,3.32,-3.32,.1,15);
  const stage=new Scene(), material=new MeshDepthMaterial({side:DoubleSide,colorWrite:false});
  const casters=[];
  boat.traverse(object=>{
    if(!object.isMesh)return;
    const silhouette=new Mesh(object.geometry,material);
    silhouette.matrixAutoUpdate=false;
    stage.add(silhouette);
    casters.push({object,silhouette});
  });
  const key=new Vector3(),transform=new Matrix4();
  return {
    uniforms:{
      keyRay:{value:key},sunMap:{value:depth},sunProjection:{value:transform},penumbra:{value:1/size},
    },
    draw(renderer,day){
      // Track the same world-space light in both the water and main passes.
      const noon=Math.sin(Math.PI*Math.min(1,day/.57));
      key.set(.62-.26*noon,.87+.85*noon,-.66).normalize();
      lamp.position.copy(key).multiplyScalar(7);
      lamp.position.y+=.85;
      lamp.position.z+=boat.position.z;
      lamp.lookAt(0,.85,boat.position.z);
      lamp.updateMatrixWorld();
      transform.multiplyMatrices(lamp.projectionMatrix,lamp.matrixWorldInverse);
      boat.updateMatrixWorld(true);
      for(const {object,silhouette} of casters){
        // The placeholder hull is replaced by the Blender mesh asynchronously.
        silhouette.geometry=object.geometry;
        silhouette.matrix.copy(object.matrixWorld);
        silhouette.matrixWorldNeedsUpdate=true;
      }
      renderer.setRenderTarget(map);
      renderer.render(stage,lamp);
      renderer.setRenderTarget(null);
    },
    dispose(){map.dispose();material.dispose();},
  };
}

export const shadowInk=`
  uniform highp sampler2DShadow sunMap;
  uniform mat4 sunProjection;
  uniform vec3 keyRay;
  uniform float penumbra;
  float shelter(vec3 point, float facing){
    vec3 uv=(sunProjection*vec4(point,1.)).xyz*.5+.5;
    if(any(greaterThan(abs(uv.xy-.5),vec2(.492))))return 1.;
    uv.z-=.00051+penumbra*.98*(1.-facing);
    vec2 o=vec2(.37,.91)*penumbra;
    return .25*(texture(sunMap,uv+vec3(o,0.))+texture(sunMap,uv-vec3(o,0.))
              +texture(sunMap,uv+vec3(-o.y,o.x,0.))+texture(sunMap,uv+vec3(o.y,-o.x,0.)));
  }
`;

// Bind weave and grain to the original local surface so they move with an
// elbow or the hull. Wide strokes survive minification, fine fibres fade out.
export const ferryInk=`
  vec3 finishFerry(vec3 color,vec3 rest,vec3 dye,bool silk,float key,float rim){
    vec2 cloth=vec2(rest.x+.62*rest.z,rest.y-.26*rest.z);
    vec2 wood=vec2((rest.z+rest.x*.36)*.3,rest.y*2.7);
    vec4 thread=texture2D(scroll,silk?cloth*1.86:wood);
    float warm=smoothstep(.11,.34,dye.r-dye.b);
    float skin=silk?warm*smoothstep(1.27,1.39,rest.y)*(1.-smoothstep(1.44,1.5,rest.y)):0.;
    float nap=(thread.a-.5)*.22+thread.b*.073-thread.g*.127;
    color*=1.+nap*(1.-.79*skin);
    color+=sunlight()*(.026*thread.b+.15*rim+.043*key)*(1.-.34*warm);
    return color;
  }
`;
