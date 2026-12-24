import assert from 'node:assert/strict';
import {learningKey} from './src/academy/learning.js';

export async function checkCoach(withPage,site){
  const snapshot=await withPage('journey/2/',async(w,doc,ready)=>{
    const q=s=>doc.querySelector(s);
    const click=s=>{assert(q(s)&&!q(s).disabled,s);q(s).click();};
    const lab=id=>'[data-aim="'+id+'"]';
    await ready(()=>q('.lc-start'));
    click('.lc-start');
    await ready(()=>q('.lc-hint'));
    click(lab('boat-1'));
    await ready(()=>q('.lc-mentor[data-help="1"]'));
    assert(q('.lc-observe').textContent.includes('1 号船'));
    click('.lc-hint');
    await ready(()=>q(lab('boat-2')+'[data-coach-aim]'));
    click('.lc-pause');
    await ready(()=>q('[data-mode=solo]')&&!q('[data-coach-aim]'));
    assert(!w.localStorage.getItem(learningKey));
    click('.lc-start');
    await ready(()=>q('.lc-find'));
    for(const [aim,after] of [['boat-2','next'],['next','trip-2'],['trip-2','next'],['next','count-1']]){
      click(lab(aim));
      await ready(()=>q(lab(after))&&!q('[data-coach-aim]'),aim);
    }
    click(lab('count-1'));
    await ready(()=>q('.lc-result')&&q('.lab-mark[data-done=true]'));
    click('[data-pick="0"]');
    await ready(()=>q('.lc-retry'));
    const data=JSON.parse(w.localStorage.getItem(learningKey));
    assert.equal(data.coaching.j2.hint,2);
    assert.equal(data.recaps.j2.last,false);
    assert.equal(data.labs.j2,true);
    return {[learningKey]:JSON.stringify(data)};
  });
  // A later independent run on the ordinary lesson page clears the old
  // assistance level, without clearing a missed transfer question.
  await withPage('journey/2/',async(w,doc,ready)=>{
    const pick=key=>doc.querySelector('[data-aim="'+key+'"]');
    await ready(()=>pick('boat-2')&&doc.querySelector('[data-mode=off]'));
    for(const [from,to] of [['boat-2','next'],['next','trip-2'],['trip-2','next'],['next','count-1']]){
      pick(from).click();
      await ready(()=>pick(to));
    }
    pick('count-1').click();
    const read=()=>JSON.parse(w.localStorage.getItem(learningKey));
    await ready(()=>read().coaching.j2.hint===0);
    assert.equal(read().recaps.j2.last,false);
  },snapshot);
  await withPage('progress/',async(w,doc,ready)=>{
    const q=s=>doc.querySelector(s);
    await ready(()=>q('#coach button[data-group="recaps"]'));
    q('#coach button').click();
    await ready(()=>q('[data-item="recaps-j2"] a'));
    const link=q('[data-item="recaps-j2"] a');
    assert.equal(link.href,site+'journey/2/?coach=review#lab');
    link.click();
    await ready(()=>q('[data-mode="review"] [data-pick="2"]'));
    q('[data-pick="2"]').click();
    await ready(()=>q('[data-result="hit"]'));
    const {recaps,clock}=JSON.parse(w.localStorage.getItem(learningKey));
    assert.deepEqual([recaps.j2.first,recaps.j2.last,recaps.j2.attempts],[false,true,2]);
    assert.equal(clock.days[0].items.filter(k=>k==='recaps.j2').length,1);
  },snapshot);
  await withPage('coach/',async(w,doc,ready)=>{
    await ready(()=>doc.querySelectorAll('[data-exercise-id]').length===17);
    const start=doc.querySelector('.lc-banner a');
    assert.equal(start.href,site+'journey/1/?coach=1#lab');
    start.click();
    await ready(()=>doc.querySelector('[data-coach="j1"][data-mode=guide]'));
    assert(!w.localStorage.getItem(learningKey));
  });
  console.log('Coach UI · lab guidance, pause, spotlight, journal and retry OK');
}
