import assert from 'node:assert/strict';
import {learningKey} from './src/academy/learning.js';
import {storageKey} from './src/academy/world/progress.js';

export async function checkStory(withPage,site){
  const saved=await withPage('story/',async(w,doc,ready)=>{
    const q=s=>doc.querySelector(s);
    const click=s=>{assert(q(s)&&!q(s).disabled,s);q(s).click();};
    const reply=()=>JSON.parse(w.localStorage.getItem(learningKey))?.letters?.ferry;
    assert.equal(doc.querySelectorAll('.st-route [data-chapter]').length,8);
    await ready(()=>q('[data-equip=ferry]'));
    const mentor=q('.st-talk p').textContent;
    click('.st-ask');
    await ready(()=>q('.st-talk p').textContent!==mentor);
    assert(!reply(),'a dialogue must not award credit');
    click('.st-ask');
    click('[data-equip=ferry]');
    await ready(()=>q('[data-reply=tool]'));
    click('[data-reply=tool]');
    await ready(()=>q('[data-reply=tool][aria-pressed=true]'));
    for(const n of [2,3,1]){
      click('[data-pick="'+n+'"]');
      await ready(()=>q('[data-pick="'+n+'"][aria-pressed=true]'));
    }
    click('[data-reply=submit]');
    await ready(()=>q('.sr-outcome[data-ok=true]')&&q('.st-mail-end [data-next=trial]'));
    assert.equal(q('.st-mail-end [data-next=trial]').href,site+'world/?realm=ferry&trial=1&mentor=ferry');
    assert.equal(reply().correct,1);
    assert.equal(reply().variant,0);
    assert(q('.st-ending[data-graduated=false]'));
    return Object.fromEntries([learningKey,storageKey].map(k=>[k,w.localStorage.getItem(k)]));
  },{[storageKey]:JSON.stringify({edition:3,scores:{ferry:3}}),[learningKey]:JSON.stringify({labs:{j1:true}})});
  await withPage('progress/',async(w,doc,ready)=>{
    const q=s=>doc.querySelector(s);
    await ready(()=>q('.jr-story [data-chapter=ferry]')?.textContent.includes('3/5'));
    q('.jr-story [data-group=letters]').click();
    await ready(()=>q('[data-item=letters-ferry] a'));
    assert.equal(q('[data-item=letters-ferry] a').href,site+'story/?chapter=ferry#reply');
    q('[data-item=letters-ferry] a').click();
    await ready(()=>q('.sr-reply[data-realm=ferry][data-variant="1"]'));
    assert(q('.st-list [data-step=reply][data-state=done]'));
    q('.st-target .st-continue').click();
    await ready(()=>q('.wd-trial'));
    assert.equal(w.location.search,'?realm=ferry&trial=1&mentor=ferry');
  },saved);
  console.log('OK story: dialogue, relic, reply, saved result, journal, new exercise and trial');
}
