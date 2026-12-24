import assert from 'node:assert/strict';
import {learningKey} from './src/academy/learning.js';
import {storageKey} from './src/academy/world/progress.js';

export async function checkGrowth(withPage){
  const saved=await withPage('growth/',async(w,doc,ready)=>{
    const q=s=>doc.querySelector(s);
    const click=s=>{assert(q(s)&&!q(s).disabled,s);q(s).click();};
    const score=()=>JSON.parse(w.localStorage.getItem(learningKey))?.orders?.receipt;
    const fill=async value=>{
      const input=q('[name=go-sum]');
      Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype,'value').set.call(input,value);
      input.dispatchEvent(new w.Event('input',{bubbles:true}));
      await ready(()=>!q('[data-go=submit]').disabled);
    };
    await ready(()=>q('[data-wear=ferry]'));
    assert.equal(doc.querySelectorAll('.gs-row').length,6);
    click('[data-job=release]');
    await ready(()=>q('.cg-lock')&&!q('.go-order'));
    click('[data-job=receipt]');
    await ready(()=>q('.go-order'));
    click('[data-wear=ferry]');
    await ready(()=>q('.adept[data-equipped=ferry]')&&q('[data-go=tool]'));
    click('[data-go=tool]');
    await ready(()=>q('[data-go=tool][aria-pressed=true]'));
    assert(!score());
    click('[data-row="3"]');
    await ready(()=>q('[data-row="3"][aria-pressed=true]'));
    click('[data-fetch="22"]');
    await ready(()=>q('[data-fetch="22"][aria-pressed=true]'));
    await fill('1');
    click('[data-go=submit]');
    await ready(()=>q('.go-outcome[data-ok=false]')&&score()?.attempts===1);
    assert.equal(score().correct,0);
    await fill('3');
    click('[data-go=submit]');
    await ready(()=>q('.adept[data-merits="1"] .adept-knot')&&score()?.last);
    assert.match(q('.cg-return').textContent,/朱砂剑穗/);
    assert.equal(score().attempts,2);
    click('[data-go=again]');
    await ready(()=>!q('.cg-return')&&!q('.go-outcome'));
    return Object.fromEntries([storageKey,learningKey].map(k=>[k,w.localStorage.getItem(k)]));
  },{[storageKey]:JSON.stringify({edition:3,scores:{ferry:3}})});
  await withPage('progress/',async(w,doc,ready)=>{
    const q=s=>doc.querySelector(s);
    await ready(()=>q('.jr-growth [data-order=receipt][data-state=done]'));
    assert(q('[data-slot=know][data-done=true]'));
    assert(q('.jr-offer a[href$="order=capacity#orders"]'));
    q('.jr-growth [data-order=capacity]').click();
    await ready(()=>q('.go-order[data-order=capacity]')&&q('.adept[data-equipped=ferry]'));
  },saved);
  console.log('OK 成长页 · 锁定与解锁、工具启用、首个配饰、订正、换题、手记与续接');
}
