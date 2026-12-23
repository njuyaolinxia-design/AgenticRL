import assert from 'node:assert/strict';
import {advance,altitude,landings,reach,spawn} from './navigation.js';
import {regions,rank,nextRank,openingRound} from './regions.js';

assert.equal(landings.length,regions.length);
for(let n=0;n<regions.length;n++){
  const goal=nextRank(n);
  assert.ok(goal.need>0);
  assert.equal(goal.name,rank(n+goal.need));
  assert.equal(rank(n+goal.need-1),rank(n));
}
assert.equal(nextRank(regions.length),null);

for(const [index,g] of landings.entries()){
  const region=regions[index], length=region.moves.length;
  for(let won=0;won<=length;won++){
    const resume=won===length?0:won;
    for(const requested of [null,'','0','-1','1.5','1e0',String(length+1)]){
      assert.equal(openingRound(region,won,requested),resume);
    }
    region.moves.forEach((_,i)=>{
      assert.equal(openingRound(region,won,String(i+1)),i<=won?i:resume);
    });
    assert.equal(openingRound(region,won,null,true),0);
  }
  // All eight arrivals face a reachable guardian, never an instant battle.
  for(const dt of [1/60,1/24,.14]){
    const p=spawn(index);
    assert.ok(p.distance>reach+1);
    advance(p,0,0,dt);
    assert.ok(!p.encounter);
    for(let i=0;i<120&&!p.encounter;i++)advance(p,0,-1,dt);
    assert.equal(p.index,index);
    assert.ok(p.encounter&&p.distance<=reach);
    const again=spawn(index,p);
    assert.ok(again.blocked&&!again.encounter);
    assert.deepEqual([again.x,again.z,again.yaw],[p.x,p.z,p.yaw]);
    advance(again,0,-.2,dt);
    assert.equal(again.encounter,false);
    for(let i=0;i<14;i++)advance(again,0,1,.05);
    assert.ok(!again.blocked);
    for(let i=0;i<14;i++)advance(again,0,0,.05,g);
    assert.ok(again.encounter);
    assert.equal(again.index,index);
  }
}

// Traveling sideways switches the nearby realm without any map selection.
const cross=spawn(0);
for(let i=0;i<100;i++)advance(cross,1,0,.04);
assert.equal(regions[cross.index].id,'mill');
assert.ok(cross.encounter);
const away=spawn(0);
away.yaw=0;
const diagonal={...away};
advance(away,0,1,.1);
advance(diagonal,1,1,.1);
const from=spawn(0);
assert.ok(Math.abs(away.z-from.z-Math.hypot(diagonal.x-from.x,diagonal.z-from.z))<1e-6);
for(let i=0;i<120;i++)advance(away,-1,1,.15);
assert.equal(away.x,-33);
assert.equal(away.z,34);
for(let x=-33;x<=33;x++)for(let z=-30;z<=34;z++){
  assert.ok(Number.isFinite(altitude(x,z))&&altitude(x,z)>0);
}
console.log('御剑通过八境抵达、低帧率、战后回位、跨岛、再战、斜行、边界与境界进度检查。');
