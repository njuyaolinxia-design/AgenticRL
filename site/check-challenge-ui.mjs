import assert from 'node:assert/strict';
import {learningKey} from './src/academy/learning.js';
import {draftName} from './src/academy/challenge/route.js';

const key=draftName('signal');
const snapshot=w=>Object.fromEntries([learningKey,key].map(k=>[k,w.localStorage.getItem(k)]));
const recorded=w=>JSON.parse(w.localStorage.getItem(learningKey))?.challenge?.signal;
const draft=w=>JSON.parse(w.localStorage.getItem(key));
const entry='.jr-cases nav a[data-case=signal]';
const download='.ic-close a[download="incident-signal.md"]';

function controls(w,doc,ready){
  const q=s=>doc.querySelector(s);
  function click(selector){
    const button=q(selector);
    assert(button&&!button.disabled,'missing or disabled '+selector);
    button.click();
  }
  async function choose(field,id){
    const selector='[data-question="'+field+'"] [data-choice="'+id+'"]';
    click(selector);
    await ready(()=>q(selector+'[aria-pressed=true]'));
  }
  async function fill(name,value){
    const el=q('.ic-desk [name="'+name+'"]');
    const select=el.tagName==='SELECT';
    const proto=(select?w.HTMLSelectElement:w.HTMLInputElement).prototype;
    Object.getOwnPropertyDescriptor(proto,'value').set.call(el,value);
    el.dispatchEvent(new w.Event(select?'change':'input',{bubbles:true}));
    await ready(()=>el.value===value);
  }
  return {q,click,choose,fill};
}

// Test the compiled route and a real in-site navigation from the journal.
// Reading a clue or running a comparison must not be a scored attempt.
export async function checkChallenge(withPage,site){
  const retry=await withPage('challenge/',async(w,doc,ready)=>{
    const {q,click,choose,fill}=controls(w,doc,ready);
    await ready(()=>q('.ic-work[data-id=signal] [data-op=advance]:not(:disabled)'));
    click('[data-op=advance]');
    await ready(()=>q('.ic-desk [data-graded=false]'));
    click('.ic-desk [data-op=hint]');
    await ready(()=>q('.ic-tools')&&draft(w)?.hints===1);
    for(const id of ['log','code']){
      const file='.ic-desk [data-file="'+id+'"]';
      q(file).open=true;
      click(file+' [data-pin="'+id+'"]');
      await ready(()=>q(file+'[data-pinned=true]'));
    }
    click('[data-op=advance]');
    await ready(()=>q('.ic-lab select[name=cleanup]'));
    await choose('cause','punct');
    await fill('cleanup','suffix');
    click('.ic-lab [data-op=run]');
    await ready(()=>q('.ic-run')&&draft(w).runs.at(-1)?.cleanup==='suffix');
    assert(q('.ic-compare').textContent.includes('66/96'));
    click('[data-op=advance]');
    await ready(()=>q('.ic-probe input'));
    await choose('fix','normalize');
    await choose('check','shadow');
    await fill('probe','0');
    assert(!recorded(w));
    click('[data-op=advance]');
    await ready(()=>q('[data-graded=true]'));
    assert.equal(recorded(w).last,false);
    assert.equal(draft(w).misses,1);
    assert(!q(download));
    return snapshot(w);
  });
  const passed=await withPage('progress/',async(w,doc,ready)=>{
    const {q,click,fill}=controls(w,doc,ready);
    const offer='.jr-offer a[href$="/challenge/?case=signal"]';
    await ready(()=>q(offer)&&q(entry+'[data-state=retry]'));
    assert.equal(q(offer).href,site+'challenge/?case=signal');
    click(offer);
    await ready(()=>q('.ic-desk[data-page="2"] [name=probe]')?.value==='0');
    assert(q('[data-choice=normalize][aria-pressed=true]'));
    assert(q('[data-choice=shadow][aria-pressed=true]'));
    assert.equal(draft(w).hints,1);
    await fill('probe','19');
    click('[data-op=advance]');
    await ready(()=>q('.ic-close[data-solo=false]')&&q(download));
    const {attempts,correct,first,last,solo,hints}=recorded(w);
    assert.deepEqual([attempts,correct,first,last,solo,hints],[2,1,false,true,false,1]);
    const report=decodeURIComponent(q(download).href.split(',').slice(1).join(','));
    assert(report.includes('66/96')&&report.includes('19 份')&&report.includes('本轮查看 1 条提示'));
    assert(draft(w).passed);
    return snapshot(w);
  },retry);
  await withPage('progress/',async(w,doc,ready)=>{
    await ready(()=>doc.querySelector(entry+'[data-state=done]'));
    assert.equal(recorded(w).solo,false);
    assert.equal(doc.querySelectorAll('.jr-cases nav [data-state=done]').length,1);
  },passed);
  console.log('OK 独立挑战 · 求助、证据、对照、错题续练、交接单与手记');
}
