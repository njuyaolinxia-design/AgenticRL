import assert from 'node:assert/strict';
import {missions} from './src/academy/missions.js';
import {learningKey} from './src/academy/learning.js';
import * as queue from './src/academy/missionQueue.js';
import * as oom from './src/academy/missionOom.js';
import * as recovery from './src/academy/missionRecovery.js';
import * as weights from './src/academy/missionWeights.js';

import * as grpo from './src/academy/missionGrpo.js';
import * as verl from './src/academy/missionVerl.js';
import * as platform from './src/academy/missionPlatform.js';

const plans={
  grpo:id=>grpo.solution(grpo.tickets[id-1]).values,
  verl:id=>verl.solution(verl.tickets[id]),
  platform:id=>{
    const p=platform.bestPlan(platform.tickets[id]);
    return [p.writers,p.rate,p.emergency,p.used];
  },
  queue:id=>{
    const p=queue.bestPlan(queue.tickets[id]);
    return [p.workers,p.rate,p.used];
  },
  oom:id=>{
    const p=oom.bestPlan(oom.tickets[id]);
    return [p.stage,p.micro,p.accumulation,p.total];
  },
  recovery:id=>{
    const p=recovery.bestPlan(recovery.tickets[id]);
    return [p.step,p.first,p.redo];
  },
};

// Run through the generated React pages with an existing journal. Empty
// attempts must leave it untouched, even after navigating between projects.
export async function checkTickets(withPage){
  const existing={evidence:{python:true},labs:{j2:true}};
  await withPage('missions/',async(w,doc,ready)=>{
    const q=s=>doc.querySelector(s);
    const current=()=>JSON.parse(w.localStorage.getItem(learningKey));
    for(const {id,path} of missions){
      const active='.mq-path a[href$="'+path+'"]';
      if(id!=='queue')q(active).click();
      await ready(()=>q(active+'[aria-current=page]')&&q('#verify .mq-spread button'));
      const receive=()=>q('#verify .mq-spread button').click();
      receive();
      const ticket=()=>Number(q('#verify').dataset.ticket);
      await ready(()=>ticket()>0);
      const number=ticket();
      const submit=()=>q('#verify [type=submit]').click();
      submit();
      await ready(()=>q('#verify [role=alert]'));
      assert.deepEqual(current().evidence,existing.evidence);
      if(id==='weights'){
        const {machine,keep}=weights.solution(weights.tickets[number]);
        q('input[name=machine][value="'+machine+'"]').click();
        for(const value of keep)q('input[name=keep][value="'+value+'"]').click();
      }else{
        for(const [i,value] of plans[id](number).entries()){
          const input=q('#verify input[name=entry'+i+']');
          Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype,'value').set.call(input,String(value));
          input.dispatchEvent(new w.Event('input',{bubbles:true}));
        }
      }
      submit();
      await ready(()=>q('#verify .mq-award a[download]'));
      assert.equal(q('#verify .mq-award a[download]').download,id+'-report-'+number+'.md');
      existing.evidence[id]=true;
      assert.deepEqual(current().evidence,existing.evidence);
      assert.equal(current().labs.j2,true);
      receive();
      await ready(()=>ticket()>0&&ticket()!==number&&!q('#verify .mq-award'));
    }
    q('.mq-page .study-nav .arl-link').click();
    await ready(()=>doc.querySelectorAll('[data-evidence][data-earned=true]').length===missions.length+1);
    assert.equal(doc.querySelectorAll('.jr-finish ol a').length,3);
  },{[learningKey]:JSON.stringify(existing)});
  console.log('OK 七份任务独立交卷、换单、报告下载入口与手记记录');
}
