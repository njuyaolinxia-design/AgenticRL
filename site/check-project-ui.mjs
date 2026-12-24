import assert from 'node:assert/strict';
import {learningKey} from './src/academy/learning.js';
import {reference,pct} from './src/academy/verlProject/training.js';

const route='projects/verl/';

// This suite uses only the compiled website. It never launches a training
// job, opens a Docker connection or follows a third-party source link.
export async function checkProject(withPage,site){
  const existing={labs:{j2:true},evidence:{python:true}};
  const saved=await withPage(route,async(w,doc,ready)=>{
    const q=s=>doc.querySelector(s);
    const read=()=>JSON.parse(w.localStorage.getItem(learningKey));
    function click(s){
      const el=q(s);
      assert(el&&!el.disabled,'Missing or disabled project control '+s);
      el.click();
    }
    function fill(s,value){
      const el=q(s);
      const select=el.tagName==='SELECT';
      const proto=(select?w.HTMLSelectElement:w.HTMLInputElement).prototype;
      Object.getOwnPropertyDescriptor(proto,'value').set.call(el,value);
      el.dispatchEvent(new w.Event(select?'change':'input',{bubbles:true}));
    }
    const choose=(field,value)=>click('[data-field="'+field+'"] [data-value="'+value+'"]');
    async function next(stage){
      await ready(()=>q('.vp-earned[data-cleared=true] .vp-next'));
      assert.equal(q('.vp-next').href,site+route+'?stage='+stage+'#workbench');
      assert(!q('.vp-report'),'report must wait for all four stages');
      click('.vp-next');
      await ready(()=>q('.vp-main[data-stage='+stage+']')&&!q('.vp-earned'));
    }

    assert.equal(q('#delivery [download="verl-pairs.zip"]').href,site+'labs/verl-pairs.zip');
    assert(!q('.vp-report'));
    for(const line of [106,504,501,398,725]){
      const s='.vst-line[data-line="'+line+'"]';
      await ready(()=>q(s));
      click(s);
      await ready(()=>q(s).getAttribute('aria-pressed')==='true');
      if(line!==725)click('.vst-next');
    }
    assert(!read().project?.source,'browsing source must not earn credit');
    fill('.vst-count','16');
    await ready(()=>q('.vst-submit:not(:disabled)'));
    click('.vst-submit');
    await next('repair');

    fill('select[name=duplicate]','A');
    fill('select[name=missing]','B');
    choose('repair','zero');
    await ready(()=>q('[data-value=zero][aria-pressed=true]'));
    assert(q('.vp-submit').disabled,'inspect archived receipts first');
    click('.vp-panel details summary');
    await ready(()=>q('.vp-submit:not(:disabled)'));
    click('.vp-submit');
    await ready(()=>q('.vp-earned[data-cleared=false]'));
    assert(!q('.vp-next'));
    assert.equal(read().project.repair.last,false);
    choose('repair','restore');
    await ready(()=>q('[data-value=restore][aria-pressed=true]'));
    click('.vp-submit');
    await next('speed');
    assert.deepEqual(read().project.repair,{attempts:2,correct:1,first:false,last:true});

    choose('bottleneck',0);
    fill('input[name=rate]','8');
    fill('input[name=gain]','25');
    choose('a','keep');
    choose('b','revert');
    click('[data-run=faster]');
    await ready(()=>q('[data-run=faster][aria-pressed=true]'));
    assert(q('.vp-submit').disabled,'compare both variants before submitting');
    click('[data-run=regress]');
    await ready(()=>q('.vp-submit:not(:disabled)'));
    click('.vp-submit');
    await next('build');

    choose('copies',2);
    await ready(()=>q('[data-field=copies] [data-value="2"][aria-pressed=true]'));
    click('[data-op=train]');
    await ready(()=>q('.vp-message[data-failed=true]'));
    assert(!read().project.build,'a dry run is not a signed-off experiment');
    choose('reward','answer');
    await ready(()=>q('[data-value=answer][aria-pressed=true]'));
    click('[data-op=train]');
    await ready(()=>q('[data-op=interrupt]'));
    click('[data-op=interrupt]');
    await ready(()=>q('[data-op=resume]'));
    assert.equal(doc.querySelectorAll('.vp-history>div').length,3);
    choose('restart',4);
    await ready(()=>q('[data-op=resume]:not(:disabled)'));
    click('[data-op=resume]');
    await ready(()=>q('.vp-compare'));
    assert.equal(doc.querySelectorAll('.vp-history>div').length,6);
    assert(q('.vp-history').textContent.includes(pct(reference.probability)));
    assert(!q('.vp-report'));
    choose('conclusion','policy');
    await ready(()=>q('.vp-submit:not(:disabled)'));
    click('.vp-submit');
    await ready(()=>q('.vp-report')&&q('.vp-next'));
    assert.equal(q('.vp-next').hash,'#delivery');
    assert.equal(q('.vp-report').download,'verl-pairs-report.md');
    const report=decodeURIComponent(q('.vp-report').href.split(',').slice(1).join(','));
    for(const text of ['#L501','A:2:0:1','B:2:0:1','45/64','37/64',pct(reference.probability),'15/16']){
      assert(report.includes(text),'missing project evidence '+text);
    }
    assert.equal(doc.querySelectorAll('.vp-tabs [data-passed=true]').length,4);
    assert.equal(read().labs.j2,true);
    assert.deepEqual(read().evidence,existing.evidence);
    assert.equal(w.localStorage.getItem('arl.world.v1'),null,'no world seal from a project');
    return {[learningKey]:w.localStorage.getItem(learningKey)};
  },{[learningKey]:JSON.stringify(existing)});
  await withPage(route,async(w,doc,ready)=>{
    await ready(()=>doc.querySelector('.vp-report'));
    assert.equal(doc.querySelectorAll('.vp-tabs [data-passed=true]').length,4);
    assert.equal(JSON.parse(w.localStorage.getItem(learningKey)).project.repair.first,false);
  },saved);
  console.log('OK verl 源码走读、回执纠错、吞吐对照、断点续跑、报告下载与存档重载');
}
