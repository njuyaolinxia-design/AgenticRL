import {Frustum, Matrix4, Sphere, Vector3} from 'three';

// The banks are static. Keep their original transforms even when a previous
// frame submitted only a small prefix of a batch or changed its LOD mesh.
export function createCulling(valley){
  const batches=[];
  const matrix=new Matrix4(), eye=new Vector3();
  const direct=new Frustum(), reflected=new Frustum();
  const mirror=new Matrix4().makeScale(1,-1,1);
  valley.traverse(mesh=>{
    if(!mesh.isInstancedMesh)return;
    const geometry=mesh.geometry;
    if(!geometry.boundingSphere)geometry.computeBoundingSphere();
    const bounds=Array.from({length:mesh.count},(_,i)=>{
      mesh.getMatrixAt(i,matrix);
      return geometry.boundingSphere.clone().applyMatrix4(matrix.premultiply(mesh.matrixWorld));
    });
    const order=Int32Array.from(bounds,(_,i)=>i);
    batches.push({mesh,bounds,order,original:mesh.instanceMatrix.array.slice()});
    // Three's default frustum only sees the upright bank, not the reflection.
    mesh.frustumCulled=false;
  });

  const padded=new Sphere();
  return function update(camera,compact){
    eye.setFromMatrixPosition(camera.matrixWorld);
    matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    direct.setFromProjectionMatrix(matrix);
    reflected.setFromProjectionMatrix(matrix.multiply(mirror));
    for(const {mesh,bounds,order,original} of batches){
      if(!mesh.parent.visible){
        mesh.userData.nearest=Infinity;
        continue;
      }
      let count=0,nearest=Infinity,changed=false;
      const target=mesh.instanceMatrix.array;
      for(let i=0;i<bounds.length;i++){
        const sphere=bounds[i];
        // Leave room for the vertex shader's wind at the tips of the trees.
        padded.copy(sphere);
        padded.radius+=compact ? .32 : .7;
        if(!direct.intersectsSphere(padded) && !reflected.intersectsSphere(padded))continue;
        nearest=Math.min(nearest,Math.max(0,sphere.distanceToPoint(eye)));
        if(order[count]!==i){
          for(let k=0;k<16;k++)target[count*16+k]=original[i*16+k];
          order[count]=i;
          changed=true;
        }
        count++;
      }
      mesh.count=count;
      mesh.userData.nearest=nearest;
      if(changed)mesh.instanceMatrix.needsUpdate=true;
    }
  };
}
