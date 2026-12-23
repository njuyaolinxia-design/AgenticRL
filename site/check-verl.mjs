import assert from 'node:assert/strict';
import {execFileSync,spawnSync} from 'node:child_process';
import {normalize} from './src/academy/missionGrpo.js';
import {audit,checkAnswers,nextTicket,report,scale,solution,tickets} from './src/academy/missionVerl.js';

const file='static/labs/verl_mission.py';
const py=(...args)=>execFileSync('python3',['-B','-X','utf8',...args],{encoding:'utf8'});

// CI has no upstream checkout. Verify the patch scope and exclusive writes
// with an invented fixture containing the same expression in a second function.
const python=JSON.parse(py('-c',`
import contextlib, hashlib, io, json, os, runpy, sys, tempfile
from pathlib import Path
m = runpy.run_path(sys.argv[1])
fixture = """def compute_grpo_outcome_advantage(
    scores_tensor,
) -> float:
    return torch.std(scores_tensor)


def other(scores_tensor):
    return torch.std(scores_tensor)
"""
with tempfile.TemporaryDirectory() as directory, contextlib.redirect_stdout(io.StringIO()):
    old = Path.cwd()
    try:
        os.chdir(directory)
        original = Path('core_algos.py')
        original.write_text(fixture, encoding='utf-8')
        candidate = Path('my_try.py')
        process = m['process_source']
        def reject(error, *args):
            try:
                process(*args)
            except error:
                return
            raise AssertionError('unexpected acceptance')
        reject(ValueError, original, None)
        assert not m['OUTPUT'].exists()
        process.__globals__['SOURCE_SHA256'] = hashlib.sha256(fixture.encode()).hexdigest()
        edited = fixture.replace(') ->', '    *, population_std: bool = False,\\n) ->')
        edited = edited.replace('torch.std(scores_tensor)', 'torch.std(scores_tensor, correction=0 if population_std else 1)', 1)
        candidate.write_text(edited, encoding='utf-8')
        process(original, candidate)
        assert not m['OUTPUT'].exists()
        for invalid in [fixture,edited.replace('False','True'),edited.replace('def other','def unexpected')]:
            candidate.write_text(invalid, encoding='utf-8')
            reject(ValueError, original, candidate)
        process(original, None)
        reject(FileExistsError, original, None)
        process(original, m['OUTPUT'])
        assert original.read_text(encoding='utf-8') == fixture
    finally:
        os.chdir(old)
print(json.dumps([[case,m['solution'](case),m['advantages'](case[0]),m['advantages'](case[0],True)]
                  for case in m['CASES']]))
`,file));
assert.equal(python.length,tickets.length);
assert.match(py(file,'--check'),/10 组分数/);
assert.equal(spawnSync('python3',['-B',file,'--case','0','--answers','1','4','3']).status,1);

for(const scores of [[1],[],[0,null],[NaN,0]])assert.throws(()=>scale(scores,0));
assert.throws(()=>scale([1,0],2));
for(const correction of [0,1])assert.deepEqual(scale([2,2,2],correction).advantages,[0,0,0]);
assert.deepEqual(solution(tickets[0]),[0,4,3]);
assert.equal(normalize(tickets[0].scores).advantages[0],1);
assert.equal(scale(tickets[0].scores,0).advantages[0],0.5/(0.5+1e-6));
assert.equal(checkAnswers(tickets[0],['０',' ４ ','３']),null);
let runs=0;
for(const t of tickets){
  const [caseData,answers,normal,changed]=python[t.id];
  assert.deepEqual(caseData,[t.scores,t.on,t.order]);
  assert.deepEqual(solution(t),answers);
  for(const [correction,expected] of [[0,changed],[1,normal]]){
    const result=scale(t.scores,correction);
    assert.equal(result.divisor,t.scores.length-correction);
    assert(result.advantages.every((x,i)=>Math.abs(x-expected[i])<1e-10));
  }
  const matches=audit(t).filter(row=>row.off===normal[0].toFixed(3)&&row.on===changed[0].toFixed(3));
  assert.equal(matches.length,1);
  assert.equal(matches[0].id,answers[2]);
  for(const v of [0,0.5,0.9999]){
    const other=nextTicket(t,()=>v);
    assert(other.id!==t.id&&other.id!==0);
  }
  for(let i=0;i<3;i++)for(const bad of ['',' ',null,'-1','0x1','1e0','1.0','3号']){
    const attempt=[...answers];
    attempt[i]=bad;
    assert.equal(checkAnswers(t,attempt)[0],i);
  }
  let passes=0;
  for(let c=0;c<=1;c++)for(let d=0;d<=7;d++)for(let p=0;p<=4;p++){
    if(!checkAnswers(t,[c,d,p])){
      passes++;
      assert.deepEqual([c,d,p],answers);
    }
    runs++;
  }
  assert.equal(passes,1);
  const command=report(t).match(/python3 verl_mission\.py (.+)/)[1];
  assert.match(py(file,...command.split(' ')),/验收通过/);
}
console.log('宗门任务六通过 '+runs+' 种补丁判断、报告复算、源码修改范围、语法对照与禁止覆盖检查。');
