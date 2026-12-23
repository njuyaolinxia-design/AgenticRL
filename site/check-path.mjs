import assert from 'node:assert/strict';
import {progressActions,readProgress,describeProgress} from './src/academy/progress.js';
import {parseLearning,readLearning,recordAttempt,recordTrialAnswer,recordLab} from './src/academy/learning.js';
import {describe,snapshot,defeat,finishTrial} from './src/academy/world/progress.js';
import {journal} from './src/academy/journal.js';
import {cultivation} from './src/academy/cultivation.js';
import {strands} from './src/academy/studyPath.js';
import {localDay} from './src/academy/studyClock.js';

const storage=new Map();
globalThis.window={localStorage:{
  getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k),
}};
const RealDate=Date, start=new RealDate(2026,11,23,12);
let day;
globalThis.Date=class extends RealDate{
  constructor(...args){super(...(args.length?args:[start.getFullYear(),start.getMonth(),start.getDate()+day,12]))}
};
function read(){
  const saved=parseLearning(readLearning()),course=describeProgress(readProgress()),world=describe(snapshot());
  const data=journal(saved,course,world);
  return {course,data,world,plan:cultivation(data,saved,world,localDay())};
}
const kind={quizzes:'quiz',terms:'term',battles:'battle'};
function complete({group,id,locked,ready}){
  assert(!locked&&ready!==false,id+' should be open');
  const [job,n]=id.split('.');
  if(group==='labs')return recordLab(id);
  if(group==='trials'){
    for(const index of [0,1,4])recordTrialAnswer(id,index,true);
    return finishTrial(id,3);
  }
  recordAttempt(kind[group],id,true);
  if(group==='quizzes'&&n!==undefined)progressActions().earn(Number(job[1]),Number(n)+1);
  if(group==='battles')defeat(job,Number(n),true);
}
function simulate(order,days,extras=false){
  storage.clear();
  const rows=[];
  let lit;
  for(day=0;day<days;day++){
    const entry=read();
    const {goals,strand}=entry.plan;
    if(entry.world.scores.ferry===3&&entry.course.count<4&&entry.course.count>0)
      assert.notEqual(entry.plan.next.path,'/world/?realm=ferry&trial=1');
    assert.equal(goals[1].task.id,strand.lab);
    assert.equal(goals[2].task.topic,strand.realm);
    for(const slot of order){
      const {plan}=read();
      assert.equal(plan.strand.title,strand.title,order+' day '+(day+1));
      const {task}=plan.goals[slot];
      assert.equal(task.id,goals[slot].task.id,order+' day '+(day+1)+' slot '+slot);
      complete(task);
    }
    if(extras){
      // One optional set. Only the seen questions are answered.
      const eligible=read().plan.due.filter(t=>t.group==='terms'||t.group==='quizzes'&&t.cleared);
      eligible.slice(0,3).forEach(complete);
    }
    const {course,plan,world,data}=read();
    assert.equal(plan.today.streak,day+1);
    if(!lit&&course.count===6)lit=day+1;
    rows.push([course.count,data.completed.quizzes,data.completed.terms,data.completed.labs,
      world.solved,world.passed.length,plan.due.length]);
  }
  assert(lit<=30);
  return {rows,lit};
}
day=0;
const {quizzes,terms}=read().data.byGroup;
assert.deepEqual(strands.flatMap(t=>t.ids).sort(),[...quizzes,...terms].map(t=>t.id).sort());
const base=simulate('012',160);
for(const order of ['021','102','120','201','210']){
  assert.deepEqual(simulate(order,30).rows,base.rows.slice(0,30));
}
assert.deepEqual(base.rows.at(-1).slice(0,6),[6,14,35,17,26,8]);
// Studying a single question on the bus must not freeze the syllabus on
// a review day or earn a stamp for the two activities that were skipped.
storage.clear();
for(day=0;day<30;day++){
  const {plan}=read();
  assert.equal(plan.today.priorKnowledgeDays,day);
  complete(plan.goals[0].task);
  const result=read();
  assert.equal(result.plan.today.total,0);
  assert.equal(result.plan.today.count,1);
  assert.equal(result.course.count,base.rows[day][0]);
}
const withExtra=simulate('012',30,true);
console.log('OK six daily orders. All lamps day',base.lit,'day 30 [lamps, quizzes, terms, labs, moves, exams, due]',base.rows[29],'with optional recall',withExtra.rows[29]);
globalThis.Date=RealDate;
delete globalThis.window;
