import {dimensions} from '../curriculum.js';
import {projectProgress} from '../verlProject/route.js';
import {engineerProgress} from '../engineer/route.js';
import {challengeProgress} from '../challenge/route.js';

// A skill is a different view of existing results. The namespace matters:
// "memory" is a lab, a practical exam, an engineering station and an incident.
const topics=[
  {id:'decision',title:'决策与采样',goal:'从一趟航程里找出每一步的选择和得分。',keys:[
    'labs.j1','lamps.q1','labs.j2','lamps.q2','labs.j3','lamps.q3','labs.j4','lamps.q4',
    'labs.crossing','modules.m2','modules.m4','modules.m5','modules.m1','trials.ferry']},
  {id:'reward',title:'奖励与评估',goal:'分清零分和漏判，检验模型是否进步。',keys:[
    'labs.j5','lamps.q5','labs.j6','lamps.q6','labs.s2','modules.m6','modules.m3','modules.m9',
    'evidence.math','evidence.grpo','trials.lake','engineer.duty','challenge.signal']},
  {id:'tools',title:'工具与回执',goal:'按编号查回信，避免一次操作记两次。',keys:[
    'labs.s1','evidence.python','modules.m16','modules.m17','modules.m18','evidence.receipts',
    'trials.bamboo','orders.receipt','modules.m22','evidence.verl','project.source','project.repair']},
  {id:'capacity',title:'显存与算力',goal:'算出显卡装得下几份，再验证能否提速。',keys:[
    'labs.memory','labs.hardware','evidence.memory','modules.m10','labs.parallel','modules.m11',
    'labs.inference','modules.m12','labs.s4','evidence.oom','trials.kiln','orders.capacity',
    'project.speed','engineer.memory','engineer.distributed','challenge.memory']},
  {id:'schedule',title:'队列与调度',goal:'消除排队，拦住旧版模型生成的答卷。',keys:[
    'labs.s3','modules.m7','modules.m8','evidence.queue','trials.mill','labs.s5','modules.m13',
    'modules.m14','modules.m15','evidence.weights','trials.gate','engineer.async','challenge.stream']},
  {id:'recovery',title:'恢复与设计',goal:'定位完整存档，设计能安全重启的系统。',keys:[
    'labs.s6','modules.m19','modules.m20','evidence.recovery','trials.tower','orders.release',
    'modules.m21','evidence.platform','trials.peak','project.build','engineer.design','challenge.restore']},
];

function mainStep(step,saved){
  const {kind,key}=step;
  const item={...step,id:kind+'.'+key,label:dimensions[kind],retry:!!step.retry};
  // A missed review can coexist with a permanent course lamp or trial seal.
  // A trial link only works once the player has cleared all the moves.
  if(kind==='lamps'){
    const n=key.slice(1);
    const index=[0,1].find(i=>saved.quizzes?.['j'+n+'.'+i]?.last===false);
    if(index!==undefined)return {...item,retry:true,path:'/journey/'+n+'/?question='+(index+1)+'#quiz'};
  }
  if(kind==='trials'&&step.path.includes('&trial=1')){
    const index=[0,1,2,3,4].find(i=>saved.trials?.[key+'.'+i]?.last===false);
    if(index!==undefined)return {...item,retry:true,path:step.path+'&focus='+index};
  }
  return item;
}

export function buildSkills(curriculum,saved,orders){
  const entries=new Map();
  for(const area of curriculum.items){
    for(const step of area.steps){
      const item=mainStep(step,saved);
      entries.set(item.id,item);
    }
  }
  for(const [kind,label,plan] of [
    ['project','verl 实战',projectProgress(saved)],
    ['engineer','工程师路线',engineerProgress(saved)],
    ['challenge','独立挑战',challengeProgress(saved)],
  ]){
    for(const row of plan.rows){
      const id=kind+'.'+row.id;
      entries.set(id,{id,kind,key:row.id,label,title:row.title,path:row.path,done:row.passed,retry:row.retry,
        note:row.retry?row.record.message:row.record?.proof,solo:row.solo});
    }
  }
  for(const order of orders){
    const id='orders.'+order.id;
    entries.set(id,{id,kind:'orders',key:order.id,label:'实战委托',title:order.title,path:order.path,
      done:order.done,retry:order.retry,locked:order.locked,note:order.retry?order.record?.message:order.record?.proof});
  }
  return topics.map(({keys,...topic})=>{
    const steps=keys.map(id=>entries.get(id));
    const done=steps.filter(s=>s.done).length;
    const retries=steps.filter(s=>s.retry).length;
    return {...topic,steps,done,total:steps.length,retries};
  });
}
