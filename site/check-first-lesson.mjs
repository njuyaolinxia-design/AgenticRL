import assert from 'node:assert/strict';
import {learningKey} from './src/academy/learning.js';

export async function checkFirstLesson(withPage,site){
  const grades='arl.academy.v1';
  const half=await withPage('journey/1/',async(w,doc,ready)=>{
    const q=s=>doc.querySelector(s);
    const click=s=>{
      const control=q(s);
      assert(control&&!control.disabled,s);
      control.click();
    };
    const learned=()=>JSON.parse(w.localStorage.getItem(learningKey)||'{}');
    const order=['lab','quiz','story','worked','further'];
    for(const [i,id] of order.entries()){
      assert.equal(doc.querySelectorAll('#'+id).length,1);
      assert(q('.chapter-nav a[href="#'+id+'"]'));
      if(i)assert(q('#'+order[i-1]).compareDocumentPosition(q('#'+id))&w.Node.DOCUMENT_POSITION_FOLLOWING);
    }
    assert(q('#story .story-intro')&&q('#worked .worked'));
    assert(q('#quiz').compareDocumentPosition(q('.chapter-nav'))&w.Node.DOCUMENT_POSITION_FOLLOWING);
    assert(q('.exp-choice').compareDocumentPosition(q('.lc-start'))&w.Node.DOCUMENT_POSITION_FOLLOWING);
    const link='#lab .first-quiz-link';
    assert(!q(link));
    assert(!q('.exp-slip'));
    click('.exp-choice');
    await ready(()=>q('.exp-slips'));
    assert.equal(doc.querySelectorAll('.exp-slip').length,3);
    click('[data-aim="slip-0"]');
    await ready(()=>q('.exp-slip b'));
    click('.exp-reset');
    await ready(()=>!q('.exp-slip'));
    assert(!learned().labs?.j1);
    click('.lc-start');
    await ready(()=>q('.lc-mentor[data-mode=guide]'));
    click('[data-aim="turn-1"]');
    await ready(()=>q('.exp-slip'));
    for(const i of [2,0,1]){
      assert(!q(link));
      assert(!learned().labs?.j1);
      const card='[data-aim="slip-'+i+'"]';
      click(card);
      await ready(()=>q(card+'[aria-pressed=true]'));
      assert.equal(q(card+' b').textContent,['观察','动作','奖励'][i]);
    }
    await ready(()=>q(link)&&q('.lc-result')&&learned().labs?.j1);
    assert.equal(q(link).href,site+'journey/1/#quiz');
    assert.match(q('.exp-note').textContent,/0 分/);
    click('.lc-result [data-pick="1"]');
    await ready(()=>learned().recaps?.j1?.last);
    assert.equal(w.localStorage.getItem(grades),'000000','recap must not light a lantern');
    assert.deepEqual(learned().quizzes,{});
    click(link);
    await ready(()=>w.location.hash==='#quiz');
    click('.quiz-answers button:nth-child(2)');
    await ready(()=>q('#quiz > .arl-btn')&&q('.first-one-left'));
    assert.match(q('.quiz-result').textContent,/还差一题/);
    assert.equal(w.localStorage.getItem(grades),'100000');
    return {[grades]:'100000',[learningKey]:JSON.stringify(learned())};
  });
  await withPage('journey/1/',async(w,doc,ready)=>{
    const q=s=>doc.querySelector(s);
    await ready(()=>q('#quiz > h3')?.textContent.includes('计算器'));
    assert(q('.lab-mark[data-done=true]'));
    q('.quiz-answers button:nth-child(3)').click();
    await ready(()=>q('.quiz-result.wrong'));
    assert.equal(w.localStorage.getItem(grades),'100000');
    q('.quiz-answers button').click();
    await ready(()=>q('.quiz-earned[data-outcome=lit]'));
    assert.equal(w.localStorage.getItem(grades),'200000');
    assert.equal(q('.quiz-earned .arl-btn').href,site+'journey/2/');
    const saved=JSON.parse(w.localStorage.getItem(learningKey));
    assert.equal(saved.quizzes['j1.1'].first,false);
    assert.equal(saved.quizzes['j1.1'].last,true);
    assert.equal(saved.recaps.j1.attempts,1);
  },half);
  console.log('第一关 · 选航向、翻三卡、复盘与点灯分开、续答和订正通过');
}
