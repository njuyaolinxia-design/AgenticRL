import assert from 'node:assert/strict';
import {learningKey} from './src/academy/learning.js';

const path=id=>'?realm='+id+'&step=lab#room';
export async function checkVolume(withPage,site){
  function controls(w,doc,ready){
    const q=s=>doc.querySelector(s),all=s=>[...doc.querySelectorAll(s)];
    const read=()=>JSON.parse(w.localStorage.getItem(learningKey));
    const stages=()=>all('.vo-lab .lab-steps li').map(el=>el.dataset.done);
    function checkNext(unlocked){
      const buttons=all('.vo-lab .lab-dock .rr-next');
      assert.equal(buttons.length,1,'操作栏始终只保留一个下一步');
      const [button]=buttons;
      assert(!button.closest('fieldset'),'下一步不能被禁用的表单锁住');
      assert.equal(button.disabled,!unlocked);
      assert.match(button.textContent,/下一步/);
      assert.match(button.textContent,unlocked?/挑战/:/闯关/);
      return button;
    }
    async function lab(id){
      await ready(()=>q('.vo-lab[data-lab="'+id+'"]')&&!q('.vo-feedback'),id);
      if(id==='audit')return;
      assert(q('.vo-lab .lab-goal')?.textContent.trim(),id+' 实验目标');
      assert(q('.vo-lab .lab-hint')?.textContent.trim(),id+' 操作提示');
      const progress=stages();
      assert(progress.length>=2&&progress.every(value=>['true','false'].includes(value)),id+' 实验步骤');
      assert(!q('.vo-lab fieldset').disabled);
      checkNext(false);
    }
    const group=i=>[...all('.vo-lab .vo-pick')[i].querySelectorAll('button')];
    const pick=(i,j)=>group(i)[j].click();
    function fill(index,value){
      const el=all('.vo-lab input,.vo-lab select')[index];
      const select=el.tagName==='SELECT';
      const proto=(select?w.HTMLSelectElement:w.HTMLInputElement).prototype;
      Object.getOwnPropertyDescriptor(proto,'value').set.call(el,String(value));
      el.dispatchEvent(new w.Event(select?'change':'input',{bubbles:true}));
    }
    async function submit(pass=true){
      const id=q('.vo-lab').dataset.lab;
      await ready(()=>q('.vo-check:enabled'),id+' 提交');
      if(id!=='audit')checkNext(false);
      q('.vo-check').click();
      await ready(()=>q('.vo-feedback')&&read()?.voyages[id]?.last===pass,id+' 反馈与记录');
      assert.equal(!!q('.vo-retry'),!pass);
      assert(q('.vo-lab fieldset').disabled);
      if(id!=='audit'){
        checkNext(pass);
        if(pass)assert(stages().every(value=>value==='true'),id+' 通过后标记所有操作');
        assert(q(pass?'.lab-replay':'.lab-retry'));
      }
    }
    async function next(id){
      await submit();
      const from=q('.vo-lab').dataset.lab;
      q('.lab-dock .rr-next').click();
      await ready(()=>q('.rr-room[data-realm='+from+'][data-step=battle] .wd-arena'),from+' 下一步到本境闯关');
      // Other tests play the full guardian. Here verify that advanced
      // readers can enter code directly, and that it leads to the next room.
      q('.rr-steps button[data-step=code]').click();
      await ready(()=>q('.rr-console output'));
      const output=q('.rr-console output').textContent;
      all('.rr-input button')[1].click();
      await ready(()=>q('.rr-console output').textContent!==output);
      q('.rr-next').click();
      if(id!=='audit'){
        await ready(()=>q('.rr-room[data-realm='+id+'][data-step=read]'));
        q('.rr-next').click();
      }
      await lab(id);
      if(id!=='audit')assert.equal(w.location.href,site+path(id));
    }
    return {q,all,read,lab,group,pick,fill,submit,next,stages,checkNext};
  }

  const saved=await withPage('volume/?realm=ferry#lesson',async(w,doc,ready)=>{
    const {q,all,read,lab,pick,fill,submit,next,stages,checkNext}=controls(w,doc,ready);
    await lab('ferry');
    assert.equal(w.location.href,site+path('ferry'),'legacy lab URL');
    assert(q('.steer input'));
    assert.deepEqual(stages(),['false','false']);
    assert.match(q('.vo-check').textContent,/划第一桨/);
    checkNext(false).click();
    assert.equal(w.location.href,site+path('ferry'));
    assert(!read()?.voyages?.ferry);
    await submit(false);
    q('.lab-retry').click();
    await lab('ferry');
    fill(0,78);
    await ready(()=>q('.steer-log').textContent.includes('右侧航道'));
    q('.vo-check').click();
    await ready(()=>q('.steer-log').textContent.includes('0 分'));
    assert.deepEqual(stages(),['true','false']);
    assert.match(q('.vo-check').textContent,/划第二桨/);
    checkNext(false);
    assert.equal(read().voyages.ferry.attempts,1,'绕礁只算第一桨，不重复计分');
    fill(0,50);
    await ready(()=>q('.steer-log').textContent.includes('木栈桥'));
    await next('mill');
    const r=read().voyages.ferry;
    assert.deepEqual([r.first,r.last,r.attempts,r.correct],[false,true,2,1]);
    q('.vo-tickets button:nth-child(2)').click();
    await ready(()=>all('.vo-tickets [aria-pressed=true]').length===2);
    fill(1,'B03-03');
    await submit(false);
    q('.lab-retry').click();
    await lab('mill');
    assert.equal(all('.vo-tickets [aria-pressed=true]').length,2,'重试时保留已选的重复编号');
    fill(1,'B03-02');
    await next('kiln');
    pick(0,1);
    await ready(()=>q('.vo-red'));
    fill(0,8);fill(1,2);
    await next('gate');
    pick(0,2);
    await ready(()=>all('.vo-lab .vo-pick').length===2);
    pick(1,1);
    await next('lake');
    return {[learningKey]:w.localStorage.getItem(learningKey)};
  });

  await withPage(path('ferry'),async(w,doc,ready)=>{
    const {q,lab,fill,submit,read,stages}=controls(w,doc,ready);
    await lab('ferry');
    fill(0,86);
    await ready(()=>q('.steer-log').textContent.includes('右侧航道'));
    q('.vo-check').click();
    await ready(()=>q('.steer-log').textContent.includes('0 分'));
    fill(0,98);
    await submit(false);
    q('.lab-retry').click();
    await lab('ferry');
    assert.deepEqual(stages(),['true','false'],'第二桨失败后从绕礁的位置继续');
    assert.match(q('.vo-check').textContent,/划第二桨/);
    fill(0,50);
    await ready(()=>q('.steer-log').textContent.includes('木栈桥'));
    await submit();
    assert.deepEqual(stages(),['true','true']);
    const passed=read().voyages.ferry;
    q('.lab-replay').click();
    await lab('ferry');
    assert.deepEqual(stages(),['false','false']);
    assert.match(q('.vo-check').textContent,/划第一桨/);
    assert.deepEqual(read().voyages.ferry,passed,'再练一次只重置操作，保留已得成绩');
  });

  await withPage(path('lake'),async(w,doc,ready)=>{
    const {q,all,read,lab,group,pick,fill,submit,next}=controls(w,doc,ready);
    await lab('lake');
    pick(0,1);
    q('.vo-actions button:nth-child(2)').click();
    await ready(()=>q('.vo-note b').textContent.includes('8 / 8'));
    assert.equal(q('.vo-lab .vo-note strong').textContent,'136 / 256');
    pick(0,0);
    await ready(()=>q('.vo-lab .vo-note strong').textContent==='220 / 256');
    pick(1,1);
    await next('bamboo');
    pick(0,1);
    await ready(()=>all('.vo-lab .vo-pick').length===2);
    pick(1,0);
    await next('tower');
    pick(0,1);fill(0,5);
    await next('peak');
    pick(0,0);fill(0,1600);
    await next('audit');

    // The work order changes on each visit. Read the visible rows and timings.
    const batch=Number(group(0)[0].textContent.slice(1,3));
    const logs=all('.vo-log span').map(el=>el.textContent);
    const stale=logs.some(row=>!row.endsWith('v'+(batch-1)));
    group(0).find(b=>!logs.some(row=>row.startsWith(b.textContent)&&row.endsWith('v'+(batch-1)))).click();
    pick(1,stale?2:logs.length===3?0:1);
    pick(2,stale?1:0);
    const fast=group(3).find(b=>b.textContent.includes('128/128')&&b.textContent.includes('结果一致'));
    fast.click();
    fill(0,batch);fill(1,Math.round(128000/parseInt(fast.textContent,10)));
    pick(4,1);
    await submit();
    assert.equal(Object.values(read().voyages).filter(v=>v.last).length,9);

    assert.equal(q('#workshop [download]').href,site+'labs/boat.zip');
    const before=w.localStorage.getItem(learningKey);
    q('.bw-preview').click();
    await ready(()=>q('.bw-report[data-source=sample]'));
    assert.equal(all('.bw-time').length,2);
    assert.match(q('.bw-report').textContent,/136.*220/);
    function upload(text){
      const el=q('#workshop input[type=file]');
      const file=new w.File([text],'report.json',{type:'application/json'});
      Object.defineProperty(el,'files',{value:[file],configurable:true});
      el.dispatchEvent(new w.Event('change',{bubbles:true}));
    }
    upload('{');
    await ready(()=>q('.bw-error'));
    assert.equal(w.localStorage.getItem(learningKey),before,'预览和无效文件不计分');
    upload(JSON.stringify({
      schema:'wendao.boat.v1',seed:42,steps:8,batch:16,version:8,accepted:128,
      eval_size:256,before:136,after:220,repaired:true,resume_equal:true,exercise_passed:true,
      faults:{duplicate:'B03-01',missing:'B03-02',stale:'B03-03'},
      benchmark:{count:128,same_result:true,baseline_ms:[7,5,4],optimized_ms:[2,1,4]},
    }));
    await ready(()=>q('.bw-report[data-source=local]'));
    assert.match(q('.bw-reading').textContent,/2\.5 倍/);
    assert(read().evidence.boatcpu&&read().evidence.boatcode);
    assert(!w.localStorage.getItem(learningKey).includes('benchmark'));
  },saved);
  console.log('OK 第一卷 · 八境实操、错题订正、续学、独立验收、报告预览与本机导入');
}
