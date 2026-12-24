import assert from 'node:assert/strict';
import {lessons} from './src/academy/lessons.js';
import {hourName} from './src/academy/riverPath.js';
import {readProgress,describeProgress,progressActions,subscribeProgress} from './src/academy/progress.js';
// A storage error puts the module in memory-only mode for the rest of a tab's
// lifetime. Give each failure scenario its own module instance.
import * as denied from './src/academy/progress.js?read-denied';
import * as full from './src/academy/progress.js?write-denied';

const scoreKey='arl.academy.v1';
const bookmarkKey='arl.academy.berth.v1';
const homeButton='.scroll-heading .arl-btn';

export function checkProgressStore(){
  const previous=Object.getOwnPropertyDescriptor(globalThis,'window');
  const entries=new Map();
  const storage={
    getItem:key=>entries.get(key)??null,
    setItem:(key,value)=>entries.set(key,String(value)),
    removeItem:key=>entries.delete(key),
  };
  const tab=new EventTarget();
  tab.localStorage=storage;
  let unsubscribe;
  try{
    Object.defineProperty(globalThis,'window',{configurable:true,value:tab});
    let changes=0;
    unsubscribe=subscribeProgress(()=>changes++);
    const changed=key=>tab.dispatchEvent(Object.assign(new Event('storage'),{key}));
    const state=()=>describeProgress(readProgress());
    // A later bookmark or unfinished quiz never skips an earlier gap.
    entries.set(scoreKey,'200200');
    assert.equal(state().next,2);
    entries.set(scoreKey,'201000');
    assert.equal(state().next,2);
    for(const invalid of ['broken','2010007','20100050','2020005']){
      entries.set(bookmarkKey,invalid);
      assert.equal(readProgress(),'201000','accepted invalid bookmark '+invalid);
    }
    entries.set(bookmarkKey,'2010005');
    changed('unrelated');
    assert.equal(changes,0);
    changed(bookmarkKey);
    assert.equal(changes,1);
    assert.equal(state().next,2);
    assert.equal(state().recent,5);
    entries.set(scoreKey,'20100x');
    assert.equal(readProgress(),'000000');
    entries.set(scoreKey,'201000');
    progressActions().reset();
    assert.equal(changes,2);
    assert.equal(entries.get(scoreKey),'000000');
    assert(!entries.has(bookmarkKey));
    assert.equal(state().started,false);

    // Reading can be blocked altogether, or reading can work while writes fail.
    for(const [store,method] of [[denied,'getItem'],[full,'setItem']]){
      tab.localStorage={...storage,[method](){throw new Error('storage unavailable');}};
      const {visit,earn,reset}=store.progressActions();
      visit(4);
      assert(store.progressActions().volatile);
      earn(4,1);
      assert.equal(store.readProgress(),'0001004');
      earn(4,2);
      assert.equal(store.describeProgress(store.readProgress()).next,1);
      assert.equal(entries.get(scoreKey),'000000');
      reset();
      assert.equal(store.readProgress(),'000000');
    }
  }finally{
    unsubscribe?.();
    if(previous)Object.defineProperty(globalThis,'window',previous);
    else delete globalThis.window;
  }
  console.log('OK progress storage: legacy records, invalid bookmarks, reset, unavailable storage');
}

// Walk the real production pages without WebGL. Only the reload and the
// simulated storage event manipulate storage. Every grade comes from the quiz.
function journey(w,doc,ready,site){
  const get=selector=>doc.querySelector(selector);
  // This walk deliberately skips the optional ferry to reach the next lesson.
  const firstBattle=(scores,next)=>next===2&&scores[1]==='0';
  const destination=(scores,next)=>site+(firstBattle(scores,next)?'world/?realm=ferry&battle=1&move=1':
    next?'journey/'+next+'/'+(scores[next-1]==='1'?'#quiz':''):'systems/1/');
  function click(selector){
    const el=get(selector);
    assert(el&&!el.disabled,'missing or disabled '+selector+' at '+w.location.href);
    el.click();
  }
  async function map(scores,next){
    const lit=[...scores].filter(c=>c==='2').length;
    await ready(()=>w.location.href===site &&
      get(`.academy-stage[data-lights="${lit}"][data-berth="${firstBattle(scores,next)?1:next||6}"]`),
      'expected '+lit+' lamps with the ferry at '+(next||6));
    assert.equal(get(homeButton).href,destination(scores,next));
    const right=[...scores].reduce((total,s)=>total+Number(s),0);
    assert.equal(get('.academy-stage').dataset.hour,hourName(right/12));
    assert.equal(get('.river-light select').value,'auto');
    assert.equal(get('.river-canvas canvas'),null);
    assert.equal(doc.querySelectorAll('.academy-stage .lit-lantern').length,lit);
    assert.equal(doc.querySelectorAll('.map-sign.stamped').length,lit);
    for(const {id} of lessons){
      assert.equal(!!get('.sign-'+id+'.stamped'),scores[id-1]==='2','seal for lesson '+id);
    }
  }
  async function enter(id,{preview=false,resume=false}={}){
    if(preview){
      click('.sign-'+id+' .sign-face');
      await ready(()=>get('.sign-'+id+'.revealed'),'missing preview for lesson '+id);
      click('.sign-'+id+' .sign-question a');
    }else if(resume&&get('.last-course'))click('.last-course');
    else if(get('.scroll-heading[data-quest=battle]'))click('.scroll-heading .last-course');
    else click(homeButton);
    const route=site+'journey/'+id+'/'+(resume?'#quiz':'');
    const prompt=lessons[id-1].questions[resume?1:0].prompt;
    await ready(()=>w.location.href===route && get('#quiz>h3')?.textContent===prompt,
      'expected question '+(resume?2:1)+' of lesson '+id);
  }
  async function answer(id,index,wrong=false){
    const {correct,prompt,choices}=lessons[id-1].questions[index];
    assert.equal(get('#quiz>h3')?.textContent,prompt);
    const choice=wrong?(correct+1)%choices.length:correct;
    click('.quiz-answers button:nth-child('+(choice+1)+')');
    await ready(()=>get(wrong?'.quiz-result.wrong':'.quiz-result.right'),
      'expected feedback for lesson '+id+' question '+(index+1));
  }
  async function pass(id,scores,next,{resume=false,review=false}={}){
    if(!resume){
      await answer(id,0);
      click('#quiz>.arl-btn');
      await ready(()=>get('#quiz>h3')?.textContent===lessons[id-1].questions[1].prompt,
        'expected second question of lesson '+id);
    }
    await answer(id,1);
    assert.equal(w.localStorage.getItem(scoreKey),scores);
    assert.equal(get('.quiz-earned')?.dataset.outcome,review?'review':next?'lit':'complete');
    assert.equal(doc.querySelectorAll('.quiz-earned .lesson-lamp.is-lit').length,
      [...scores].filter(c=>c==='2').length);
    assert.equal(get('.quiz-earned a.arl-btn').href,destination(scores,next));
    click('.quiz-earned a[href="'+new URL(site).pathname+'"]');
    await map(scores,next);
  }
  return {map,enter,answer,pass,click};
}

export async function checkProgress(withPage,site){
  checkProgressStore();
  const saved=await withPage('',async(w,doc,ready)=>{
    const {map,enter,answer,pass,click}=journey(w,doc,ready,site);
    await map('000000',1);
    const lights=doc.querySelector('.river-light select');
    async function setTime(mode,hour){
      lights.value=mode;
      lights.dispatchEvent(new w.Event('change',{bubbles:true}));
      await ready(()=>doc.querySelector('.academy-stage').dataset.hour===hour);
    }
    click('.sign-6 .sign-face');
    await ready(()=>lights.value==='route' && doc.querySelector('.academy-stage').dataset.hour==='月夜');
    await setTime('sunset','晚霞');
    click('.sign-2 .sign-face');
    await ready(()=>doc.querySelector('.sign-2.revealed'));
    assert.equal(doc.querySelector('.academy-stage').dataset.hour,'晚霞');
    await setTime('route','晴岚');
    await setTime('auto','晨雾');
    assert.equal(w.localStorage.getItem(scoreKey),null);
    assert.equal(w.localStorage.getItem(bookmarkKey),null);
    await enter(5,{preview:true});
    click('.arl-brand');
    await map('000000',1);
    assert.equal(doc.querySelector('.last-course').href,site+'journey/5/');
    assert.match(doc.querySelector(homeButton).textContent,/从第一关开始/);
    await enter(3,{preview:true});
    await answer(3,0,true);
    assert.equal(w.localStorage.getItem(scoreKey),'000000','wrong answer earned progress');
    await answer(3,0);
    assert.equal(w.localStorage.getItem(scoreKey),'001000');
    click('.arl-brand');
    await map('001000',1);
    assert.equal(doc.querySelector('.last-course').href,site+'journey/3/#quiz');
    assert.equal(doc.querySelector('.academy-stage').dataset.hour,'朝晖');
    await enter(3,{resume:true});
    await pass(3,'002000',1,{resume:true});
    return {...w.localStorage};
  });

  await withPage('',async(w,doc,ready)=>{
    const {map,enter,pass,click}=journey(w,doc,ready,site);
    await map('002000',1);
    assert.equal(doc.querySelector('.academy-stage').dataset.hour,'晴岚');
    // jsdom lacks native modal behavior. Test the review controls and progress,
    // leaving focus trapping and the dialog's top layer to browser checks.
    const dialog=w.HTMLDialogElement.prototype;
    dialog.showModal??=function(){this.open=true;};
    dialog.close??=function(){this.open=false;};
    click('.arl-album');
    await ready(()=>doc.querySelector('dialog[open] .stamp-grid button:nth-child(3)'));
    assert.equal(doc.querySelectorAll('.stamp-grid a').length,5);
    click('.stamp-grid button:nth-child(3)');
    await ready(()=>doc.querySelector('#seal-answer')?.hidden);
    click('[aria-controls="seal-answer"]');
    await ready(()=>doc.querySelector('#seal-answer')?.hidden===false);
    assert(doc.querySelector('#seal-answer').textContent.trim());
    click('dialog .dismiss');
    await ready(()=>!doc.querySelector('dialog[open]'));
    await map('002000',1);
    // Reading five should move only the bookmark. Replaying three must keep it.
    await enter(5,{preview:true});
    click('.arl-brand');
    await map('002000',1);
    assert.equal(doc.querySelector('.last-course').href,site+'journey/5/');
    assert.equal(w.localStorage.getItem(scoreKey),'002000');
    await enter(3,{preview:true});
    await pass(3,'002000',1,{review:true});
    // Leave the bookmark in place. It must not resurrect a cleared scorecard.
    w.localStorage.removeItem(scoreKey);
    w.dispatchEvent(new w.StorageEvent('storage',{
      key:scoreKey,oldValue:'002000',newValue:null,storageArea:w.localStorage,
    }));
    await map('000000',1);
    // Starting at six checks wraparound as well as the all-complete destination.
    let scores='000000';
    for(const id of [6,1,2,3,4,5]){
      await enter(id,{preview:id===6});
      scores=scores.slice(0,id-1)+'2'+scores.slice(id);
      await pass(id,scores,id===5?0:id%6+1);
    }
  },saved);
  console.log('OK progress: retry, resume, lamps, replay, reload, cross-tab reset, six lessons');
}
