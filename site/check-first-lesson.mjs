import assert from 'node:assert/strict';
import {learningKey} from './src/academy/learning.js';
import {lessons} from './src/academy/lessons.js';

function checkFocus(w,doc,id,site){
  const q=s=>doc.querySelector(s);
  assert(!q('.arl-nav, .study-nav, .chapter-nav, .footer'));
  assert.equal(q('.focus-top a').href,site);
  assert(!q('#further').open);
  const activeLinks=[...doc.querySelectorAll('.focus-top a,main a')].filter(a=>!a.closest('details:not([open])'));
  assert(activeLinks.length<=4,'too many links in focused lesson '+id);
  const order=['story','worked','lab','quiz','further'];
  for(const [i,name] of order.entries()){
    assert.equal(doc.querySelectorAll('#'+name).length,1);
    if(i)assert(q('#'+order[i-1]).compareDocumentPosition(q('#'+name))&w.Node.DOCUMENT_POSITION_FOLLOWING);
  }
  assert(!q('#story').textContent.includes('选读'));
  assert(q('#story .story-intro')&&q('#worked .worked'));
  assert.equal(doc.querySelectorAll('.focus-next a.arl-btn').length,1);
  assert.equal(q('.focus-next a').href,site+(id===6?'?realm=ferry&step=lab#room':'journey/'+(id+1)+'/'));
}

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
    checkFocus(w,doc,1,site);
    assert(q('.exp-choice').compareDocumentPosition(q('.lc-start'))&w.Node.DOCUMENT_POSITION_FOLLOWING);
    const link='#lab .first-quiz-link';
    assert(!q(link));
    assert(!q('.exp-slip'));
    click('.exp-choice');
    await ready(()=>q('.exp-slips'));
    assert.equal(doc.querySelectorAll('.exp-slip').length,3);
    click('[data-aim="slip-0"]');
    await ready(()=>q('.exp-slip b'));
    // Dictionary search must not navigate, score an answer or reset the first flip.
    const proto=w.HTMLDialogElement.prototype;
    proto.showModal??=function(){this.open=true;};
    proto.close??=function(){this.open=false;};
    const before=w.location.href;
    click('.focus-top button');
    await ready(()=>q('dialog[open] .focus-dictionary input'));
    const field=q('.focus-dictionary input');
    assert(q('.fd-terms h3').textContent.includes('观察'));
    Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype,'value').set.call(field,'ＫＶ Cache');
    field.dispatchEvent(new w.Event('input',{bubbles:true}));
    await ready(()=>q('.fd-terms h3')?.textContent.includes('KV Cache'));
    click('dialog .dismiss');
    await ready(()=>!q('.focus-dictionary'));
    assert.equal(w.location.href,before);
    assert(q('[data-aim="slip-0"][aria-pressed=true]'));
    assert.deepEqual(learned(),{});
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
    checkFocus(w,doc,1,site);
    assert(!q('.quiz-earned a'));
    q('.focus-next a').click();
    await ready(()=>w.location.href===site+'journey/2/'&&q('#quiz>h3')?.textContent===lessons[1].questions[0].prompt);
    const saved=JSON.parse(w.localStorage.getItem(learningKey));
    assert.equal(saved.quizzes['j1.1'].first,false);
    assert.equal(saved.quizzes['j1.1'].last,true);
    assert.equal(saved.recaps.j1.attempts,1);
  },half);
  await checkOtherLessons(withPage,site,grades);
  console.log('入门六关 · 专注阅读顺序、原地查词、动手实验、续答订正与单一出口通过');
}

async function checkOtherLessons(withPage,site,grades){
  const cues={2:'船号',3:'勾选',4:'到桥',5:'超时计零',6:'失败记录'};
  for(const {id,scene,questions} of lessons.slice(1)){
    const route='journey/'+id+'/';
    const lab='j'+id;
    await withPage(route,async(w,doc,ready)=>{
      const q=s=>doc.querySelector(s);
      const data=()=>JSON.parse(w.localStorage.getItem(learningKey)||'{}');
      const link='#lab .first-quiz-link';
      const aim=name=>'[data-aim="'+name+'"]';
      const click=s=>{
        assert(q(s)&&!q(s).disabled,s);
        q(s).click();
      };
      const early=()=>{
        assert(!q(link),'premature quiz prompt in '+lab);
        assert(!data().labs?.[lab]);
      };
      checkFocus(w,doc,id,site);
      assert(q('.focus-move').textContent.includes(cues[id]),lab+' needs a concrete first move');
      early();
      if(id===2){
        for(const [choice,next] of [['boat-2','next'],['next','trip-2'],['trip-2','next'],['next','count-1']]){
          click(aim(choice));
          await ready(()=>q(aim(next)));
          early();
        }
        click(aim('count-1'));
        await ready(()=>q(aim('receive'))&&q(link));
        assert.match(q(aim('receive')).textContent,/选做/);
      }else if(id===3){
        // Both orders count. Two updates in a row cannot replace the control run.
        click(aim('update'));
        await ready(()=>q(aim('update')).checked);
        click(aim('row'));
        await ready(()=>q('.exp-meter .exp-track i').style.width==='50%');
        early();
        click(aim('update'));
        await ready(()=>!q(aim('update')).checked);
        click(aim('row'));
      }else if(id===4){
        for(const position of ['bridge','bank','second-bridge']){
          click(aim('bridge'));
          await ready(()=>q('.exp-vessel').dataset.place===position);
          early();
        }
        const range=q(aim('discount'));
        Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype,'value').set.call(range,'10');
        range.dispatchEvent(new w.Event('input',{bubbles:true}));
      }else if(id===5){
        click('.lc-start');
        await ready(()=>q('.lc-mentor[data-mode=guide]'));
        click(aim('rule-4'));
        await ready(()=>q(aim('rule-4')+'[aria-pressed=true]'));
        early();
        click(aim('rule-1'));
        await ready(()=>q('.lc-result')&&q(link));
        assert.match(q('.first-quiz-step small').textContent,/复盘可选/);
        assert(!data().recaps?.j5,'optional recap must not be required');
      }else{
        for(const known of [85,90,95,100]){
          early();
          click(aim('recover')+' button:last-child');
          await ready(()=>q('.exp-key').textContent.includes('未判定 '+(100-known)));
        }
      }
      await ready(()=>q(link)&&data().labs?.[lab]);
      assert.equal(doc.querySelectorAll(link).length,1);
      assert.equal(q(link).href,site+route+'#quiz');
      assert.match(q(link).textContent,/答对两题/);
      assert.deepEqual(data().quizzes,{});
      assert.equal(w.localStorage.getItem(grades),'000000');
      click(link);
      await ready(()=>w.location.hash==='#quiz');
      const answer=i=>click('.quiz-answers button:nth-child('+(questions[i].correct+1)+')');
      answer(0);
      await ready(()=>q('#quiz > .arl-btn')&&q('.first-one-left'));
      assert(q('.first-one-left').textContent.includes(scene));
      assert.match(q(link).textContent,/还差一题/);
      click('#quiz > .arl-btn');
      await ready(()=>q('#quiz > h3').textContent===questions[1].prompt);
      answer(1);
      await ready(()=>q('.quiz-earned'));
      assert.equal(w.localStorage.getItem(grades)[id-1],'2');
      assert.match(q(link).textContent,/回看/);
      assert(!q('.first-one-left'));
    });
  }
  // A previous session may predate coaching or detailed quiz records.
  await withPage('journey/5/',async(w,doc,ready)=>{
    const q=s=>doc.querySelector(s);
    await ready(()=>q('#lab .first-quiz-link')&&q('#quiz > h3').textContent===lessons[4].questions[1].prompt);
    assert.match(q('#lab .first-quiz-link').textContent,/还差一题/);
    assert.equal(w.localStorage.getItem(grades),'222210');
    assert.equal(w.localStorage.getItem(learningKey),'{"labs":{"j5":true}}');
  },{[grades]:'222210',[learningKey]:'{"labs":{"j5":true}}'});
}
