import assert from 'node:assert/strict';
import {learningKey} from './src/academy/learning.js';

const route='engineer/';
const snapshot=w=>({[learningKey]:w.localStorage.getItem(learningKey)});
const records=w=>JSON.parse(w.localStorage.getItem(learningKey))?.engineer||{};

export async function checkEngineer(withPage,site){
  function controls(w,doc,ready){
    const q=s=>doc.querySelector(s);
    const click=s=>{
      const el=q(s);
      assert(el&&!el.disabled,'missing or disabled control '+s);
      el.click();
    };
    async function press(s){
      click(s);
      await ready(()=>q(s+'[aria-pressed=true]'),s+' was not selected');
    }
    const choose=(field,value)=>press('[data-inc="'+field+'"] [data-value="'+value+'"]');
    async function fill(name,value){
      const el=q('[name="'+name+'"]');
      const select=el.tagName==='SELECT';
      const proto=(select?w.HTMLSelectElement:w.HTMLInputElement).prototype;
      Object.getOwnPropertyDescriptor(proto,'value').set.call(el,value);
      el.dispatchEvent(new w.Event(select?'change':'input',{bubbles:true}));
      await ready(()=>el.value===value,'failed to set '+name);
    }
    async function duty(sample){
      click('[data-inc=compare]');
      await ready(()=>q('[data-inc=sample]'));
      await choose('sample',sample);
      await choose('action','split');
      click('[data-inc=duty-submit]');
    }
    async function next(id){
      await ready(()=>q('.eng-result[data-ok=true]')&&q('.eng-next'));
      assert(q('.eng-next').href.startsWith(site+route+'?station='+id));
      click('.eng-next');
      await ready(()=>q('.eng-work[data-station='+id+']'));
    }
    return {q,click,press,choose,fill,duty,next};
  }

  const retry=await withPage(route,async(w,doc,ready)=>{
    const {q,duty}=controls(w,doc,ready);
    assert(!records(w).duty,'opening a station cannot earn credit');
    await duty(2);
    await ready(()=>q('.eng-result[data-ok=false]'));
    assert(records(w).duty.message);
    assert.equal(records(w).duty.last,false);
    return snapshot(w);
  });

  const passed=await withPage('progress/',async(w,doc,ready)=>{
    const {q,click,press,choose,fill,duty,next}=controls(w,doc,ready);
    const offer='.jr-offer a[href$="station=duty"]';
    await ready(()=>q(offer));
    click(offer);
    await ready(()=>q('.eng-work[data-station=duty] [data-inc=compare]'));
    await duty(4);
    await next('memory');
    assert.equal(records(w).duty.first,false);
    assert.equal(records(w).duty.attempts,2);
    assert(!records(w).duty.message);
    await choose('stage','backward');
    await choose('budget',16000);
    await choose('verify','repeat');
    click('[data-inc=memory-submit]');
    await next('distributed');

    for(const [a,b] of [[7,1],[5,3]]){
      const first='[data-work="'+a+'"]';
      await press(first);
      click('[data-work="'+b+'"]');
      await ready(()=>q(first+'[aria-pressed=false]'));
    }
    await fill('networkMs','17');
    click('.eng-work .eng-submit');
    await next('async');
    await press('[data-window="4"]');
    await press('[data-window="2"]');
    await fill('usedGroups','4');
    await press('[data-lag=discard]');
    click('.eng-work .eng-submit');
    await next('design');

    await fill('arch-micro','2');
    await fill('arch-layout','local');
    await fill('arch-lead','1');
    click('[data-arch=crash]');
    await ready(()=>q('[name=arch-save]'));
    await fill('arch-save','2');
    await fill('arch-first','17');
    await press('[data-arch=retire]');
    assert(!records(w).design,'a recovery drill alone must not pass the design');
    click('[data-arch=submit]');
    const report=name=>q('a[download="'+name+'.md"]');
    await ready(()=>report('rl-design')&&report('rl-infra')&&q('.eng-result[data-ok=true]'));
    const text=name=>decodeURIComponent(report(name).href.split(',').slice(1).join(','));
    assert(text('rl-design').includes('第 17 题'));
    const log=text('rl-infra');
    for(const id of ['duty','memory','distributed','async','design']){
      const record=records(w)[id];
      assert(record.last&&record.correct===1&&record.proof&&log.includes(record.proof),'missing proof for '+id);
    }
    assert.equal(w.localStorage.getItem('arl.world.v1'),null,'engineering practice cannot award world seals');
    return snapshot(w);
  },retry);
  await withPage('progress/',async(w,doc,ready)=>{
    await ready(()=>doc.querySelectorAll('.jr-engineer nav [data-state=done]').length===5);
  },passed);
  console.log('OK 工程师路线 · 手记订正、五站验收、重启演练、设计书和实践记录');
}
