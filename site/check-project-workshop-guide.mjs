import assert from 'node:assert/strict';
import {repairGuide,speedGuide,buildGuide} from './src/academy/verlProject/workshopGuide.js';
import {requests,repair,assessSpeed} from './src/academy/verlProject/bench.js';
import {base,train,reference,pct} from './src/academy/verlProject/training.js';

function check(guide,state,{passed=false,wrong=false,key}={}){
  const row=guide(state);
  for(const field of ['seen','ask','clue','action','lesson'])assert.match(row[field],/\p{Script=Han}/u);
  assert.match(row.key,/^[a-z-]+$/);
  assert.ok(row.target);
  assert.equal(row.wrong,wrong);
  assert.equal(row.passed,passed);
  if(key)assert.equal(row.key,key);
  assert.doesNotMatch(JSON.stringify(row),/undefined|NaN|PRIVATE/);
  return row;
}
function *orders(keys){
  if(!keys.length){yield [];return;}
  for(const first of keys){
    for(const rest of orders(keys.filter(k=>k!==first)))yield [first,...rest];
  }
}

// Hand in a repair only after checking the archive, even when all answers
// are filled first. The optional count display never affects the grade.
const empty={duplicate:'',missing:'',action:'',out:null,archive:false,show:false};
const fixed={duplicate:'A',missing:'B',action:'restore',archive:true};
assert.equal(check(repairGuide,empty,{key:'count'}).target,'[data-aim="count"]');
assert.equal(check(repairGuide,{...empty,show:true}).target,'select[name="duplicate"]');
let repairs=0;
for(const order of orders(Object.keys(fixed))){
  const state={...empty};
  for(const field of order){
    const row=check(repairGuide,state);
    assert.notEqual(row.target,'.vp-submit');
    state[field]=fixed[field];
  }
  assert.equal(check(repairGuide,state,{key:'submit'}).target,'.vp-submit');
  const out=repair(state);
  const complete=check(repairGuide,{...state,out},{passed:true,key:'done'});
  assert.match(complete.lesson,/16.*15.*A.*B.*16.*68.*69/);
  check(repairGuide,{...state,missing:'',out:null},{key:'missing'});
  repairs++;
}
assert.equal(repairs,24);
for(const duplicate of requests)for(const missing of requests)for(const action of ['zero','repeat','restore']){
  const state={...empty,duplicate,missing,action,archive:true};
  const out=repair(state);
  if(!out.error)continue;
  const key=duplicate!=='A'?'duplicate':missing!=='B'?'missing':'restore';
  const before=check(repairGuide,state,{key});
  const submitted=check(repairGuide,{...state,show:true,out},{key,wrong:true});
  assert.equal(before.target,submitted.target);
  if(key==='restore')assert.match(submitted.clue,action==='zero'?/零分/:/重复执行/);
}

const answers={bottleneck:0,rate:'8',gain:'25',a:'keep',b:'revert'};
const start={run:0,answers:{bottleneck:null,rate:'',gain:'',a:'',b:''},result:null,seen:[0]};
const full={...start,answers,seen:[0,2,1],run:2};
const targets={
  bottleneck:'[data-field="bottleneck"] [data-value="0"]',rate:'input[name="rate"]',gain:'input[name="gain"]',
  keep:'[data-field="a"] [data-value="keep"]',revert:'[data-field="b"] [data-value="revert"]',
  first:'[data-run="faster"]',second:'[data-run="regress"]',
};
let timings=0;
// Reading only one of the two alternative results must not lead to an
// unavailable submit button. All seven required actions can be interleaved.
for(const order of orders([...Object.keys(answers),'first','second'])){
  const state={...start,answers:{...start.answers},seen:[0]};
  for(const key of order){
    const row=check(speedGuide,state);
    assert.equal(row.target,targets[row.key]);
    if(row.key==='first'||row.key==='second'){
      assert.ok(!state.seen.includes(row.key==='first'?1:2));
    }else{
      const field={keep:'a',revert:'b'}[row.key]||row.key;
      assert.notEqual(state.answers[field],answers[field]);
    }
    if(key==='first'||key==='second'){
      state.run=key==='first'?1:2;
      state.seen.push(state.run);
    }else state.answers[key]=answers[key];
  }
  assert.equal(check(speedGuide,state,{key:'submit'}).target,'.vp-submit');
  timings++;
}
assert.equal(timings,5040);
const good=check(speedGuide,{...full,result:assessSpeed(answers)},{passed:true,key:'done'});
assert.match(good.lesson,/10.*6.*8.*6.4.*8.*25%.*45.*37/);
for(const [field,values] of Object.entries({
  bottleneck:[1,2,3],rate:['8.0',' 08 ','8.0000001','8.000002','2','5.625','0.125'],
  gain:['025','25.0','20','0.25','125','24.99999'],a:['revert'],b:['keep'],
})){
  for(const value of values){
    const draft={...full,answers:{...answers,[field]:value}};
    const result=assessSpeed(draft.answers);
    const key=result?({a:'keep',b:'revert'}[field]||field):'submit';
    check(speedGuide,draft,{key});
    const feedback=check(speedGuide,{...draft,result},{key:result?key:'done',wrong:!!result,passed:!result});
    if(result)assert.equal(feedback.target,targets[key]);
    check(speedGuide,full,{key:'submit'});
  }
}
for(const field of ['rate','gain'])for(const raw of ['',' ','PRIVATE','8.','25%','８','1e2','-8']){
  const draft={...full,answers:{...answers,[field]:raw}};
  check(speedGuide,draft,{key:field});
  if(!raw)continue;
  const result=assessSpeed(draft.answers);
  check(speedGuide,{...draft,result},{key:field,wrong:true});
}
const multiple={...answers,bottleneck:1,rate:'2',gain:'20',a:'revert',b:'keep'};
for(const [field,key] of [['bottleneck','bottleneck'],['rate','rate'],['gain','gain'],['a','keep'],['b','revert']]){
  const result=assessSpeed(multiple);
  check(speedGuide,{...full,answers:multiple,result},{key,wrong:true});
  multiple[field]=answers[field];
}
const clue=gain=>speedGuide({...full,answers:{...answers,gain}}).clue;
assert.match(clue('20'),/省时 20%/);
assert.match(clue('0.25'),/乘 100/);
assert.match(clue('125'),/减去/);

// Rebuild from scratch, observe all-equal rewards, then resume without
// reusing any state outside the serialized checkpoint.
const initial={config:{copies:1,reward:'tool'},job:null,restart:0,error:'',answer:'',live:null};
for(const reward of ['tool','answer']){
  const state={...initial,config:{copies:1,reward}};
  check(buildGuide,state,{key:'copies'});
  check(buildGuide,{...state,error:'无法比较'},{key:'copies',wrong:true});
}
const tool={copies:2,reward:'tool'};
const flat=train(tool,1);
check(buildGuide,{...initial,config:tool},{key:'reward'});
const noSignal=check(buildGuide,{...initial,config:tool,job:{phase:'flat',run:flat},live:flat,error:'同分'},{key:'reward'});
assert.match(noSignal.seen,/0 组.*50.00%/);
const setup={...initial,config:base};
check(buildGuide,setup,{key:'train'});
const first=train(base,1);
const began=check(buildGuide,{...setup,job:{phase:'first',run:first},live:first},{key:'interrupt'});
assert.ok(began.seen.includes(pct(first.probability)));
const snapshot=JSON.stringify(train(base,3,first));
const paused={...setup,job:{phase:'paused',snapshot},live:JSON.parse(snapshot)};
assert.match(check(buildGuide,paused,{key:'restart'}).seen,/3.*48/);
for(const restart of [3,5]){
  const draft={...paused,restart};
  check(buildGuide,draft,{key:'restart'});
  const failed=check(buildGuide,{...draft,error:'步号有误'},{key:'restart',wrong:true});
  assert.match(failed.clue,restart===3?/两次/:/漏掉/);
  assert.match(failed.target,/value="4"/);
}
assert.equal(check(buildGuide,{...paused,restart:4},{key:'resume'}).target,'[data-op="resume"]');
const run=train(base,6,paused.live);
assert.deepEqual(run,reference);
const evalState={...setup,restart:4,live:run,job:{phase:'evaluate',run}};
check(buildGuide,{...evalState,live:{...run,z:run.z+1}},{key:'reset'});
for(const answer of ['math','gpu']){
  const draft={...evalState,answer};
  check(buildGuide,draft,{key:'conclusion'});
  const miss=check(buildGuide,{...draft,error:'结论有误'},{key:'conclusion',wrong:true});
  assert.match(miss.clue,answer==='gpu'?/双卡/:/加法工具/);
}
const ready={...evalState,answer:'policy'};
check(buildGuide,ready,{key:'submit'});
const completed=check(buildGuide,{...ready,job:{phase:'passed',run}},{key:'done',passed:true});
assert.match(completed.lesson,/96.*80.44%.*9.*15/);
check(buildGuide,setup,{key:'train'});
console.log('verl 三项带练通过 24 种回执操作顺序、5040 种计时操作顺序、数值边界、恢复与订正检查。');
