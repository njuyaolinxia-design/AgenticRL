import assert from 'node:assert/strict';
import {lessons} from './src/academy/lessons.js';
import {readProgress,describeProgress,progressActions,subscribeProgress} from './src/academy/progress.js';
// A storage error puts the module in memory-only mode for the rest of a tab's
// lifetime. Give each failure scenario its own module instance.
import * as denied from './src/academy/progress.js?read-denied';
import * as full from './src/academy/progress.js?write-denied';

const scoreKey='arl.academy.v1';
const bookmarkKey='arl.academy.berth.v1';
const directory='.campus-directory a[href$="/journey/"]';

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
  function click(selector){
    const el=get(selector);
    assert(el&&!el.disabled,'missing or disabled '+selector+' at '+w.location.href);
    el.click();
  }
  async function map(scores){
    const lit=[...scores].filter(c=>c==='2').length;
    await ready(()=>w.location.href===site && get(directory)?.textContent.includes(lit+'/6'),
      'expected '+lit+' lamps on the map');
  }
  async function enter(id,{resume=false}={}){
    if(!get('.campus-directory').open)click('.campus-directory summary');
    click(directory);
    await ready(()=>w.location.href===site+'journey/'&&get('.journey-cards'));
    const card='.journey-cards li:nth-child('+id+') a';
    const route=site+'journey/'+id+'/'+(resume?'#quiz':'');
    await ready(()=>get(card)?.href===route);
    click(card);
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
    const destination=id===6?'?realm=ferry&step=lab#room':'journey/'+(id+1)+'/'+(scores[id]==='1'?'#quiz':'');
    assert.equal(get('.focus-next a.arl-btn').href,site+destination);
    click('.focus-top a');
    await map(scores);
  }
  return {map,enter,answer,pass,click};
}

export async function checkProgress(withPage,site){
  checkProgressStore();
  const saved=await withPage('',async(w,doc,ready)=>{
    const {map,enter,answer,pass,click}=journey(w,doc,ready,site);
    await map('000000');
    assert.equal(w.localStorage.getItem(scoreKey),null);
    assert.equal(w.localStorage.getItem(bookmarkKey),null);
    await enter(5);
    click('.focus-top a');
    await map('000000');
    assert.equal(w.localStorage.getItem(bookmarkKey),w.localStorage.getItem(scoreKey)+'5');
    await enter(3);
    await answer(3,0,true);
    assert.equal(w.localStorage.getItem(scoreKey),'000000','wrong answer earned progress');
    await answer(3,0);
    assert.equal(w.localStorage.getItem(scoreKey),'001000');
    click('.focus-top a');
    await map('001000');
    assert.equal(w.localStorage.getItem(bookmarkKey),'0010003');
    await enter(3,{resume:true});
    await pass(3,'002000',1,{resume:true});
    return {...w.localStorage};
  },{'arl.intro.v2':'explore'});

  await withPage('',async(w,doc,ready)=>{
    const {map,enter,pass,click}=journey(w,doc,ready,site);
    await map('002000');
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
    await map('002000');
    // Reading five should move only the bookmark. Replaying three must keep it.
    await enter(5);
    click('.focus-top a');
    await map('002000');
    assert.equal(w.localStorage.getItem(bookmarkKey),w.localStorage.getItem(scoreKey)+'5');
    assert.equal(w.localStorage.getItem(scoreKey),'002000');
    await enter(3);
    await pass(3,'002000',1,{review:true});
    // Leave the bookmark in place. It must not resurrect a cleared scorecard.
    w.localStorage.removeItem(scoreKey);
    w.dispatchEvent(new w.StorageEvent('storage',{
      key:scoreKey,oldValue:'002000',newValue:null,storageArea:w.localStorage,
    }));
    await map('000000');
    // Chapter exits follow reading order even when a learner studies out of order.
    let scores='000000';
    for(const id of [6,1,2,3,4,5]){
      await enter(id);
      scores=scores.slice(0,id-1)+'2'+scores.slice(id);
      await pass(id,scores,id===5?0:id%6+1);
    }
  },saved);
  console.log('OK progress: retry, resume, lamps, replay, reload, cross-tab reset, six lessons');
}
