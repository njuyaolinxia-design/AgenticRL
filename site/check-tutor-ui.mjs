import assert from 'node:assert/strict';
import {learningKey} from './src/academy/learning.js';
import {drill} from './src/academy/tutor/drills.js';

export async function checkTutor(withPage,site){
  const saved=await withPage('tutor/',async(w,doc,ready)=>{
    const q=s=>doc.querySelector(s);
    const click=s=>{assert(q(s)&&!q(s).disabled,s);q(s).click();};
    const send=async text=>{
      const el=q('[name=ask]');
      Object.getOwnPropertyDescriptor(w.HTMLTextAreaElement.prototype,'value').set.call(el,text);
      el.dispatchEvent(new w.Event('input',{bubbles:true}));
      await ready(()=>!q('.yt-compose button[type=submit]').disabled);
      click('.yt-compose button[type=submit]');
      await ready(()=>q('.yt-turn:last-child .yt-user')?.textContent===text);
      return q('.yt-turn:last-child article').textContent;
    };
    assert.equal(doc.querySelectorAll('.yt-skills a').length,8);
    const question='显存不够怎么办？';
    const first=await send(question);
    assert.match(first,/显存/);
    assert.notEqual(await send('换个例子'),first);
    assert.match(await send('1、0、1、1 的均分是多少？'),/0.75/);
    assert(q('[data-realm=lake][aria-current=step]'));
    click('[data-minutes="5"]');
    await ready(()=>doc.querySelectorAll('.yt-plan li').length===1);
    assert(!w.localStorage.getItem(learningKey));
    click('[data-action=drill]');
    await ready(()=>q('[data-exercise="lake.1"]'));
    const task=drill('lake',1,Number(q('.yt-practice').dataset.seed));
    click('[data-pick="'+((task.correct+1)%3)+'"]');
    await ready(()=>q('.yt-options button[aria-pressed=true]'));
    click('.yt-practice button[type=submit]');
    await ready(()=>q('.yt-grade[data-ok=false]'));
    const raw=w.localStorage.getItem(learningKey);
    assert.equal(JSON.parse(raw).drills['lake.1'].last,false);
    assert(!raw.includes(question));
    return {[learningKey]:raw};
  });
  await withPage('progress/',async(w,doc,ready)=>{
    const q=s=>doc.querySelector(s);
    await ready(()=>q('.jr-tutor a[href*="focus=drills.lake.1"]'));
    q('[data-group=drills]').click();
    await ready(()=>q('[data-item="drills-lake.1"] a'));
    q('[data-item="drills-lake.1"] a').click();
    await ready(()=>q('[data-exercise="lake.1"]'));
    const task=drill('lake',1,0);
    assert.equal(q('#yt-question').textContent,task.question);
    q('[data-pick="'+task.correct+'"]').click();
    await ready(()=>q('.yt-options button[aria-pressed=true]'));
    q('.yt-practice button[type=submit]').click();
    await ready(()=>q('.yt-grade[data-ok=true]'));
    const state=JSON.parse(w.localStorage.getItem(learningKey));
    assert.equal(state.drills['lake.1'].attempts,2);
    assert.equal(state.drills['lake.1'].correct,1);
    assert.equal(state.clock.reviews['drills.lake.1'].stage,0);
    assert.equal(q('.yt-grade a').href,site+'story/?chapter=lake');
  },saved);
  console.log('OK tutor: follow-up, personal schedule, on-device math, retry from journal, spaced review');
}
