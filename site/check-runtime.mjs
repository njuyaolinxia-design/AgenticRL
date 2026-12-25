// Execute the actual production bundles. Static HTML alone will not expose
// React effect failures (in particular the desktop table-of-contents hook).
import {JSDOM, ResourceLoader, VirtualConsole} from 'jsdom';
import {readFile,readFileSync,readdirSync} from 'node:fs';
import {promisify} from 'node:util';
import {join} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import assert from 'node:assert/strict';
import {checkProgress} from './check-progress.mjs';
import {moduleQuiz} from './src/academy/moduleQuiz.js';
import {checkChallenge} from './check-challenge-ui.mjs';
import {checkCoach} from './check-coach-ui.mjs';
import {checkTutor} from './check-tutor-ui.mjs';
import {checkStory} from './check-story-ui.mjs';
import {checkGrowth} from './check-growth-ui.mjs';
import {checkWelcome} from './check-welcome.mjs';
import {checkVolume} from './check-volume-ui.mjs';
import {checkBoatTerminal} from './check-boat-terminal.mjs';
import {checkFirstLesson} from './check-first-lesson.mjs';
import {checkEngineer} from './check-engineer-ui.mjs';
import {checkProject} from './check-project-ui.mjs';
import {checkTickets} from './check-tickets.mjs';

const root=process.argv[2] || 'build';
const site='https://njuyaolinxia-design.github.io/ai-infra-wendao/';
class LocalScripts extends ResourceLoader {
  fetch(url,opts) {
    if(opts.element?.localName!=='script' || !url.startsWith(site+'assets/js/'))return null;
    const data=promisify(readFile)(join(root,url.slice(site.length)));
    data.abort=()=>{};
    return data;
  }
}
const docs=readdirSync(join(root,'docs'),{recursive:true})
  .filter(path=>path.endsWith('index.html')).map(path=>'docs/'+path.replaceAll('\\','/').slice(0,-10));
const blogs=['blog/why-rollouts-repeat/','blog/areal-publish/','blog/timing-denominator/'];
const pages=[...docs,...blogs];
assert.equal(docs.length,26,'expected 26 docs including 11 framework and 12 advanced lessons');
const rootLinks=['docs/frameworks/verl/intro/','docs/frameworks/uni-agent/intro/',
  'docs/labs/verl-reissue/','blog/why-rollouts-repeat/'];
assert(rootLinks.every(p=>pages.includes(p)));
const read=route=>readFileSync(join(root,route.split(/[?#]/)[0],'index.html'),'utf8');
async function withPage(start,verify,saved={}){
  const errors=[];
  const vc=new VirtualConsole();
  vc.on('jsdomError',err=>errors.push(err.message));
  vc.on('error',(...args)=>errors.push(args.map(e=>String(e)).join(' ')));
  const dom=new JSDOM(read(start),{url:site+start,resources:new LocalScripts(),runScripts:'dangerously',
    pretendToBeVisual:true,virtualConsole:vc,beforeParse(w){
      // Simulate a reload by giving a new document the previous tab's storage.
      for(const [key,value] of Object.entries(saved))w.localStorage.setItem(key,value);
      // jsdom has no layout. Give headings a nonzero box so the TOC doesn't
      // walk up through zero-size parents. Never supply or patch the navbar.
      w.HTMLHeadingElement.prototype.getBoundingClientRect=()=>new w.DOMRect(0,110,380,30);
      w.matchMedia=media=>({media,matches:media.includes('min-width'),addEventListener(){},removeEventListener(){},addListener(){},removeListener(){}});
      w.scrollTo=w.HTMLElement.prototype.scrollIntoView=()=>{};
      w.IntersectionObserver=class {
        constructor(callback){this.callback=callback;}
        observe(el){if(start===''&&el.classList.contains('river-stage')){
          this.callback([{isIntersecting:true,target:el}],this);
        }}
        unobserve(){} disconnect(){}
      };
      w.ResizeObserver=w.IntersectionObserver;
      w.TextEncoder=TextEncoder; w.TextDecoder=TextDecoder;
      w.requestIdleCallback=fn=>w.setTimeout(()=>fn({timeRemaining:()=>20}),1);
      w.cancelIdleCallback=w.clearTimeout;
    }});
  try{
    const doc=dom.window.document;
    const ready=async (pred,description='page did not become ready')=>{
      for(let i=0;i<160&&!pred()&&!errors.length;i++)await delay(25);
      await delay(80);
      assert(!errors.length,errors.join(' | ').slice(0,380));
      assert(pred(),description+' at '+dom.window.location.href);
    };
    await ready(()=>doc.documentElement.dataset.hasHydrated==='true');
    return await verify(dom.window,doc,ready);
  }finally{dom.window.close();}
}
async function test(start,dest){
  return withPage(start,async (w,doc,ready)=>{
    if(start===''){
      const marks=[...doc.querySelectorAll('.map-sign .sign-face')];
      assert.equal(marks.length,6);
      assert.equal(doc.querySelector('.river-canvas canvas'),null,'no WebGL available');
      assert.equal(doc.querySelector('.enter-voyage'),null);
      const post=doc.querySelectorAll('.post-hit')[3];
      post.dispatchEvent(new w.MouseEvent('click',{bubbles:true}));
      await ready(()=>doc.querySelector('.sign-4.revealed'));
      doc.body.dispatchEvent(new w.MouseEvent('pointerdown',{bubbles:true}));
      await ready(()=>!doc.querySelector('.revealed'));
      const wheel=new w.WheelEvent('wheel',{deltaY:42,bubbles:true,cancelable:true});
      assert(doc.querySelector('.river-stage').dispatchEvent(wheel),'homepage must not capture the wheel');
      for(const [index,mark] of marks.entries()){
        const preview=doc.getElementById(mark.getAttribute('aria-controls'));
        assert(preview.hidden);
        mark.click();
        await ready(()=>!preview.hidden&&mark.getAttribute('aria-expanded')==='true');
        assert.equal(w.location.href,site);
        assert.equal(preview.querySelector('a').href,site+'journey/'+(index+1)+'/');
        doc.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Escape',bubbles:true}));
        await ready(()=>preview.hidden);
      }
      w.localStorage.setItem('arl.academy.v1','210000');
      w.dispatchEvent(new w.StorageEvent('storage',{key:'arl.academy.v1'}));
      await ready(()=>doc.querySelectorAll('.map-sign.stamped').length===1);
      assert.equal(doc.querySelector('.sign-1 .place-seal').textContent,'印');
      assert.equal(doc.querySelector('.scroll-heading .arl-btn').href,site+'journey/2/#quiz');
      const groups=[...doc.querySelectorAll('button.nav-trigger')];
      assert.equal(groups.length,3);
      for(const trigger of groups){
        trigger.focus();
        trigger.click();
        await ready(()=>trigger.getAttribute('aria-expanded')==='true');
        const panel=doc.getElementById(trigger.getAttribute('aria-controls'));
        panel.querySelector('a').focus();
        doc.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Escape',bubbles:true}));
        await ready(()=>trigger.getAttribute('aria-expanded')==='false');
        assert.equal(doc.activeElement,trigger);
      }
      groups[0].click();
      await ready(()=>groups[0].getAttribute('aria-expanded')==='true');
      doc.body.dispatchEvent(new w.MouseEvent('pointerdown',{bubbles:true}));
      await ready(()=>groups[0].getAttribute('aria-expanded')==='false');
      marks[3].click();
      await ready(()=>doc.querySelector('.sign-4.revealed'));
      doc.querySelector('.sign-4 .sign-question a').click();
      await ready(()=>w.location.href===site+'journey/4/'&&!doc.querySelector('.academy-stage'));
      console.log('OK homepage: poster, previews, progress, wheel, keyboard, navigation');
      return;
    }
    if(start!==dest){
      const a=Array.from(doc.links).find(a=>a.href===site+dest);
      assert(a,'missing link from '+start);
      a.click();
    }
    await ready(()=>w.location.href===site+dest && !!doc.querySelector('article h1'));
    assert(doc.querySelector('nav.navbar'));
    assert(doc.querySelector('article h2'));
    if(dest==='docs/frameworks/uni-agent/intro/'){
      for(const token of ['deleted','inserted'])assert(doc.querySelector('pre.language-diff .token.'+token));
      assert.equal(doc.querySelectorAll('article h1 .guide-title').length,2);
    }
    if(dest==='docs/advanced/memory/'){
      const ledger=doc.querySelector('.memory-ledger');
      const result=()=>ledger.querySelector('.ml-result b').textContent;
      assert.equal(result(),'17.15 GB');
      for(const [choice,total] of [['试 33 条','23.86'],['试 34 条','24.13'],['训练','118'],['恢复初值','17.15']]){
        [...ledger.querySelectorAll('button')].find(b=>b.textContent.trim()===choice).click();
        await ready(()=>result()===total+' GB','memory budget '+choice);
      }
    }
    if(dest.startsWith('docs/advanced/') && doc.querySelector('.infra-lab')) {
      const lab=doc.querySelector('.infra-lab');
      const before=lab.querySelector('[role=status]').textContent;
      if(dest==='docs/advanced/inference/'){
        const atBoundary=(length,filled)=>
          lab.querySelector('input[aria-label="每条已缓存长度"]').value===String(length)&&
          lab.querySelectorAll('.kv-last .filled').length===filled;
        assert(atBoundary(2048,16));
        const buttons=lab.querySelectorAll('[aria-label="比较分页边界"] button');
        buttons[1].click();
        await ready(()=>atBoundary(2049,1));
        assert.match(lab.querySelector('[role=status]').textContent,/2064 MiB.*2049 MiB.*15 MiB/s);
        buttons[0].click();
        await ready(()=>atBoundary(2048,16)&&lab.querySelector('[role=status]').textContent===before);
      }
      const range=lab.querySelector('input[type=range]');
      Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype,'value').set.call(range,range.max);
      range.dispatchEvent(new w.Event('input',{bubbles:true}));
      await ready(()=>lab.querySelector('[role=status]').textContent!==before);
      lab.querySelector('button').click();
      await ready(()=>lab.querySelector('[role=status]').textContent===before);
    }
    assert(!doc.body.textContent.includes("reading 'clientHeight'"));
    console.log('OK',start===dest?'direct':start+' →',dest);
  });
}
await test('','journey/4/');
await withPage('journey/2/',async(w,doc,ready)=>{
  const find=s=>doc.querySelector(s);
  const click=(s,i=0)=>doc.querySelectorAll(s)[i].click();
  const done=()=>JSON.parse(w.localStorage.getItem('arl.learning.v1')||'{}').labs?.j2;
  for(const [i,right] of [1,0].entries()){
    await ready(()=>find('[data-round="'+(i+1)+'"] .log-pair'));
    click('.log-pair',1-right);
    await ready(()=>find('.log-help[data-retry=true]'));
    assert(!done());
    click('.log-pair',right);
    await ready(()=>find('.log-task .exp-action'));
    click('.log-task .exp-action');
  }
  await ready(()=>find('[data-round="3"] .exp-choice'));
  click('.log-task .exp-choice',2);
  await ready(()=>find('.log-help[data-retry=true]'));
  assert(!done());
  click('.log-task .exp-choice',1);
  await ready(()=>done()&&find('.log-paired'));
  const pairs=()=>doc.querySelectorAll('[data-arrived=true]').length;
  assert.equal(pairs(),1);
  for(const count of [2,3]){
    click('.log-task .exp-action');
    await ready(()=>pairs()===count);
  }
  click('.exp-reset');
  await ready(()=>find('[data-round="1"]'));
  assert(done());
  click('#quiz .lesson-hint summary');
  assert(find('#quiz .lesson-hint[open]'));
  assert(!JSON.parse(w.localStorage.getItem('arl.learning.v1')).quizzes['j2.0']);
  console.log('OK ferry messages, wrong matches, receipt order, hints and practice credit');
});
await withPage('journey/3/',async(w,doc,ready)=>{
  const fills=()=>[...doc.querySelectorAll('.exp-track i')].map(el=>el.style.width);
  assert.deepEqual(fills(),['0%','0%']);
  doc.querySelector('.exp-tick input').click();
  await ready(()=>doc.querySelector('.exp-tick input').checked);
  for(const width of ['50%','75%']){
    doc.querySelector('.exp-action').click();
    await ready(()=>fills()[0]===width);
    assert.equal(fills()[1],'0%');
  }
  doc.querySelector('.exp-reset').click();
  await ready(()=>fills()[0]==='0%');
  console.log('OK action value updates and reset');
});
for(const id of [1,4,5])await withPage('systems/'+id+'/',async(w,doc,ready)=>{
  const lab=doc.querySelector('#lab .system-lab');
  const result=()=>lab.querySelector('[role=status]').textContent;
  const before=result();
  async function pick(label,index){
    const b=lab.querySelector('[role="group"][aria-label="'+label+'"] button:nth-child('+index+')');
    assert(b,label);
    b.click();
    await ready(()=>b.getAttribute('aria-pressed')==='true',label);
  }
  if(id===1){
    await pick('第 1 段来源',1);
    await pick('第 2 段来源',2);
    await pick('第 3 段来源',1);
    assert.match(result(),/5 个模型动作/);
    assert.equal([...lab.querySelectorAll('.mask-strip b')].map(b=>b.textContent).join(''),'111000011');
    await pick('工具返回的调用编号',2);
    assert.match(result(),/无法配对/);
  }else if(id===4){
    assert.match(before,/第 20 秒/);
    await pick('开测方式',2);
    await pick('测试位',3);
    assert.match(result(),/第 26 秒/);
    await pick('新卡用途',2);
    assert.match(result(),/第 25 秒/);
    await pick('新卡用途',3);
    assert.match(result(),/第 23 秒/);
  }else{
    await pick('请求去向',1);
    assert.match(result(),/通过/);
    await pick('发布规则',2);
    assert.match(result(),/拦下/);
    await pick('发布规则',1);
    await pick('执行端回执',2);
    assert.match(result(),/仍用错版本/);
  }
  lab.querySelector('.learn-heading button').click();
  await ready(()=>result()===before);
  console.log('OK system lab',id);
});
await checkProgress(withPage,site);
await checkProject(withPage,site);
await checkEngineer(withPage,site);
await checkWelcome(withPage,site);
await checkFirstLesson(withPage,site);
await checkBoatTerminal(withPage,site);
await checkVolume(withPage,site);
await checkGrowth(withPage);
await checkStory(withPage,site);
await checkTutor(withPage,site);
await checkCoach(withPage,site);
await checkChallenge(withPage,site);
await checkTickets(withPage);
for (const page of pages) {
  try{await test(page,page);}
  catch(e){console.error(page,e.message);process.exitCode=1;}
}
if(!process.exitCode) {
  for(const page of pages) {
    const from=page.startsWith('blog/')?'blog/':page.startsWith('docs/advanced/')?'infra/':
      page.startsWith('docs/frameworks/')||page==='docs/labs/verl-reissue/'?'practice/':null;
    if(from)await test(from,page);
  }
}

await withPage('glossary/',async(w,doc,ready)=>{
  const field=doc.querySelector('.lex-search input');
  assert(doc.querySelectorAll('.lex-entry').length>=30);
  Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype,'value').set.call(field,'KV Cache');
  field.dispatchEvent(new w.Event('input',{bubbles:true}));
  await ready(()=>doc.querySelector('#kv')&&!doc.querySelector('#observation'));
});
await withPage('journey/5/',async(w,doc,ready)=>{
  assert(doc.querySelector('#worked .arl-term[data-term=grpo]'));
  const term=doc.querySelector('.arl-term[data-term=mean]');
  term.focus();
  await ready(()=>doc.querySelector('[role=tooltip]'));
  assert.equal(doc.querySelector('[role=tooltip]').id,term.getAttribute('aria-describedby'));
  doc.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Escape',bubbles:true}));
  await ready(()=>!doc.querySelector('[role=tooltip]'));
});
console.log('OK glossary search, keyboard tooltip and Escape');

// Run the built game, including activation of a saved move after hydration.
const worldKey='arl.world.v1';
const mapSave=await withPage('map/',async(w,doc,ready)=>{
  const q=selector=>doc.querySelector(selector);
  assert.equal(doc.querySelectorAll('.rc-point').length,8);
  assert.equal(q('.sm-action a').href,site+'journey/1/');
  q('.rc-point[data-realm=peak]').click();
  await ready(()=>q('.sm-panel[data-station=peak]'));
  assert(q('#steps a[href$="/missions/platform/"]'));
  assert.equal(doc.querySelectorAll('#steps li').length,4,'switching realms must replace all previous steps');
  q('.sm-loop nav button:nth-child(4)').click();
  const score=()=>q('.sm-data div:last-child b').textContent;
  await ready(()=>score()==='+0.25');
  q('.sm-sample input').click();
  await ready(()=>score()==='-0.5');
  q('.sm-sample label:nth-of-type(2) input').click();
  await ready(()=>score()==='缺回信');
  q('.sm-targets button').click();
  await ready(()=>q('.sm-path'));
  assert.deepEqual([...doc.querySelectorAll('.sm-path li a')].map(a=>a.hash),['#m2','#m4','#m5','#m1','#m10','#m12']);
  q('.sm-path .arl-link').click();
  await ready(()=>q('#test2'));
  q('#test2 .sm-choice').click();
  await ready(()=>q('#test2 .sm-result[data-ok=false]'));
  return {'arl.learning.v1':w.localStorage.getItem('arl.learning.v1')};
});
await withPage('map/',async(w,doc,ready)=>{
  const q=s=>doc.querySelector(s);
  await ready(()=>q('.sm-action a')?.href===site+'map/#test2');
  q('.sm-action a').click();
  await ready(()=>q('#test2'));
  doc.querySelectorAll('#test2 .sm-choice')[moduleQuiz[2].correct].click();
  await ready(()=>q('#test2 .sm-result[data-ok=true]'));
  const saved=JSON.parse(w.localStorage.getItem('arl.learning.v1'));
  assert.deepEqual(saved.modules.m2,{attempts:2,first:false,correct:1,last:true});
  assert(saved.clock.reviews['modules.m2']);
  q('.sm-header a[href$="#catalog"]').click();
  await ready(()=>w.location.hash==='#catalog');
  q('[data-filter=done]').click();
  await ready(()=>doc.querySelectorAll('.map-node').length===1);
  assert(q('#m2'));
},mapSave);
console.log('OK 八境主线、训练流程、按目标查先修、存档恢复和错题订正');

const earned=await withPage('world/', async(w,doc,ready)=>{
  const find=selector=>doc.querySelector(selector);
  assert.equal(doc.querySelectorAll('.wd-pin').length,8);
  assert.equal(doc.querySelectorAll('.wd-stops [data-stop]').length,8);
  find('.wd-start').click();
  const helm=()=>doc.querySelectorAll('.wd-ferry-helm button');
  await ready(()=>helm().length===3);
  helm()[1].click();
  await ready(()=>find('.wd-feedback[data-ok=false]'));
  assert.equal(JSON.parse(w.localStorage.getItem(worldKey)).scores.ferry,0);
  helm()[2].click();
  await ready(()=>helm()[0].textContent.includes('靠岸'));
  helm()[0].click();
  await ready(()=>find('.wd-advance'));
  assert(!find('.wd-feedback .wd-spark'),'no first-try star after a wrong answer');
  assert.equal(w.localStorage.getItem('arl.academy.v1'),'120000');
  return w.localStorage.getItem(worldKey);
},{'arl.academy.v1':'120000'});
await withPage('world/', async(w,doc,ready)=>{
  await ready(()=>doc.querySelector('.wd-start')?.textContent.includes('继续第二招'));
  doc.querySelector('.wd-start').click();
  await ready(()=>doc.querySelectorAll('.wd-ferry-row').length===3);
  doc.querySelector('.wd-exit').click();
  await ready(()=>doc.querySelector('.wd-stage'));
  for(const id of ['mill','tower','kiln','gate','lake','bamboo','peak']){
    const pin=()=>doc.querySelector('.wd-pin[data-realm="'+id+'"]');
    pin().click();
    await ready(()=>pin()?.getAttribute('aria-pressed')==='true');
    doc.querySelector('.wd-start').click();
    await ready(()=>doc.querySelector('.wd-question'));
    doc.querySelector('.wd-exit').click();
    await ready(()=>doc.querySelector('.wd-stage'));
  }
  assert.equal(JSON.parse(w.localStorage.getItem(worldKey)).scores.ferry,1);
},{[worldKey]:earned});
await withPage('world/',async(w,doc,ready)=>{
  const find=q=>doc.querySelector(q);
  await ready(()=>find('.wd-lore .wd-spark'));
  const dialog=w.HTMLDialogElement.prototype;
  dialog.showModal??=function(){this.open=true;};
  dialog.close??=function(){this.open=false;};
  find('.wd-record .wd-btn').click();
  await ready(()=>find('.wd-bag .wd-spark'));
  find('dialog .dismiss').click();
  await ready(()=>!find('.wd-bag'));
  find('.wd-pin[data-realm=lake]').click();
  await ready(()=>find('.wd-pin[data-realm=lake][aria-pressed=true]'));
  find('.wd-start').click();
  await ready(()=>find('.wl-audit')?.textContent.includes('甲比均分高 0.25'));
  assert(!doc.body.textContent.includes('\u2726'));
},{[worldKey]:JSON.stringify({edition:2,scores:{ferry:1},stars:{ferry:1}})});
console.log('OK world: eight locations, wrong answers, first crossing and resume');

// The journal uses real item-level outcomes, even when a learner already has
// a lantern or star from a prior version of the site.
await withPage('journey/1/',async(w,doc,ready)=>{
  const q=s=>doc.querySelector(s);
  const click=s=>{assert(q(s),s);q(s).click();};
  assert.equal(w.localStorage.getItem('arl.learning.v1'),null);
  click('.exp-choice');
  for(let i=0;i<3;i++){
    await ready(()=>doc.querySelectorAll('.exp-slip').length===3);
    doc.querySelectorAll('.exp-slip')[i].click();
  }
  await ready(()=>q('.lab-mark[data-done=true]'));
  click('.quiz-answers button:nth-child(2)');
  await ready(()=>q('.quiz-result.right'));
  click('#quiz>.arl-btn');
  await ready(()=>q('#quiz>h3')?.textContent.includes('计算器'));
  click('.quiz-answers button:nth-child(2)');
  await ready(()=>q('.quiz-result.wrong'));
  click('.quiz-track a');
  await ready(()=>q('.jr-offer .arl-btn')?.href===site+'journey/1/?question=2#quiz');
  assert.match(q('[data-group=labs] strong').textContent,/1\s*\/\s*17/);
  assert.equal(q('[data-group=quizzes] strong').textContent,'50%');
  click('.jr-offer .arl-btn');
  await ready(()=>q('#quiz>h3')?.textContent.includes('计算器'));
  click('.quiz-answers button');
  await ready(()=>q('.quiz-earned'));
  click('.quiz-track a');
  await ready(()=>q('.jr-offer .arl-btn')?.href===site+'world/?realm=ferry&battle=1&move=1');
  click('[data-view=fixed]');
  await ready(()=>q('[data-item="quizzes-j1.1"]'));
  assert.match(q('.jr-tasks').textContent,/首答有误.*1 \/ 2/);
  assert.equal(q('[data-group=quizzes] strong').textContent,'50%');
  const dialog=w.HTMLDialogElement.prototype;
  dialog.showModal??=function(){this.open=true;};
  dialog.close??=function(){this.open=false;};
  click('[data-group=terms]');
  await ready(()=>q('[data-item=terms-kv] a'));
  click('[data-item=terms-kv] a');
  await ready(()=>q('.lex-test .lex-options button'));
  click('.lex-test .lex-options button');
  await ready(()=>q('.lex-actions a'));
  click('.lex-actions a');
  await ready(()=>q('.jr-offer .arl-btn')?.href===site+'glossary/?test=kv#kv');
  assert.equal(q('[data-group=quizzes] strong').textContent,'50%');
});
console.log('OK journal: experimental goal → quiz → specific retry → battle recommendation → term review');

// A map win opens the exam. Only an independently passed exam can promote.
const {trialBank,calculationIndex}=await import('./src/academy/trialCases.js');
await withPage('progress/',async(w,doc,ready)=>{
  const q=s=>doc.querySelector(s);
  const click=s=>{const item=q(s);assert(item&&!item.disabled,s);item.click();};
  const score=()=>JSON.parse(w.localStorage.getItem(worldKey)).trials.ferry;
  async function sit(fail){
    const seen=new Set();
    for(let i=0;i<3;i++){
      await ready(()=>q('.wt-options button:not(:disabled),.wt-submit:not(:disabled)'));
      const index=Number(q('.wd-trial [data-question]').dataset.question);
      assert(!seen.has(index));
      seen.add(index);
      const block=q('.wd-trial [data-question]');
      const task=trialBank('ferry',Number(block.dataset.variant))[index];
      if(index===calculationIndex){
        const input=q('input.wt-answer');
        click('.wt-submit');
        await ready(()=>q('.wt-answer[aria-invalid=true]'));
        input.value=String(task.correct+Number(fail));
        click('.wt-submit');
      }else{
        const pick=task.choices[task.correct];
        const button=[...doc.querySelectorAll('.wt-options button')].find(b=>b.querySelector('span').textContent===pick);
        assert(button);button.click();
      }
      if(i!==2){
        await ready(()=>q('.wt-next'));
        click('.wt-next');
      }
    }
    await ready(()=>q('.wt-result[data-passed='+!fail+']'));
    assert(seen.has(calculationIndex));
    return fail?calculationIndex:[...seen][0];
  }
  await ready(()=>q('.ct-cards')&&q('.jr-offer .arl-btn')?.href.endsWith('realm=ferry&trial=1'));
  click('[data-tab=trials]');
  await ready(()=>q('[data-exam=ferry][data-ready=true]'));
  assert(q('[data-exam=mill][data-ready=false]'));
  click('[data-exam=ferry]');
  const wrong=await sit(true);
  assert.equal(score().best,2);
  assert.equal(q('.wd-record strong').textContent,'凡人');
  click('.wt-result .wd-actions a');
  await ready(()=>q('.jr-offer .arl-btn')?.href.endsWith('trial=1&focus='+wrong));
  click('.jr-offer .arl-btn');
  assert.equal(await sit(false),wrong);
  assert.equal(q('.wd-record strong').textContent,'炼气');
  assert.equal(score().best,3);
  click('.wt-result .wd-actions a');
  await ready(()=>q('.ct-task[data-slot=battle][data-done=true]'));
  assert.match(q('.ct-tabs [data-tab=trials]').textContent,/1\/8/);
  assert.equal(q('[data-group=quizzes] strong').textContent,'待测');
},{[worldKey]:JSON.stringify({edition:3,scores:{ferry:3}})});
console.log('OK trial: unlocked exam, failure, focused retry, promotion and daily credit');
