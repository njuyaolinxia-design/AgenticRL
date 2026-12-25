import assert from 'node:assert/strict';
import {regions} from './src/academy/world/regions.js';
import {syllabus} from './src/academy/curriculum.js';
import {roomPath} from './src/academy/roomRoute.js';

const key='arl.intro.v2';
export async function checkWelcome(withPage,site){
  const saved=await withPage('',async(w,doc,ready)=>{
    const get=s=>doc.querySelector(s);
    await ready(()=>get('.atlas-welcome[open]'));
    assert.equal(doc.querySelectorAll('.atlas-welcome li').length,4);
    assert(!get('.wd-fly'),'首访指南不等三维场景加载');
    assert.equal(doc.querySelectorAll('.arl-links .nav-root').length,5);
    assert(!get('.academy-stage,.sm-stage,.vo-route'));
    get('[data-guide=browse]').click();
    await ready(()=>!get('.atlas-welcome'));
    assert.equal(w.localStorage.getItem(key),'explore');
    const pins=doc.querySelectorAll('.wd-pin');
    assert.equal(pins.length,8);
    for(const [i,pin] of [...pins].entries()){
      assert.equal(pin.dataset.realm,regions[i].id);
      assert(pin.textContent.includes(syllabus[i].label));
    }
    assert(get('.wd-stage').dispatchEvent(new w.WheelEvent('wheel',{deltaY:42,bubbles:true,cancelable:true})));
    assert(!get('.campus-directory').open);
    const trigger=get('.nav-trigger');
    trigger.click();
    await ready(()=>trigger.getAttribute('aria-expanded')==='true');
    get('.nav-panel a').focus();
    doc.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Escape',bubbles:true}));
    await ready(()=>trigger.getAttribute('aria-expanded')==='false');
    assert.equal(doc.activeElement,trigger);
    get('.nav-help').click();
    await ready(()=>get('.atlas-welcome[open]'));
    get('[data-guide=begin]').click();
    await ready(()=>get('#room[data-realm=ferry][data-step=read]'));
    assert.equal(w.location.href,site+roomPath('ferry').slice(1));
    for(const word of ['智能体','观察','动作','奖励','环境','策略'])assert(get('#room').textContent.includes(word));
    assert(!get('#room .vo-lab,#room .wd-question'));
    get('.rr-next').click();
    await ready(()=>get('.steer'));
    get('.nav-glossary').click();
    await ready(()=>get('.focus-dictionary'));
    get('dialog .dismiss').click();
    await ready(()=>!get('dialog'));
    assert(get('.steer'));
    for(const k of ['arl.academy.v1','arl.learning.v1','arl.world.v1'])assert.equal(w.localStorage.getItem(k),null);
    return {...w.localStorage};
  });
  await withPage('',async(w,doc,ready)=>{
    await ready(()=>doc.querySelector('.campus-start')?.textContent.includes('继续问津渡'));
    assert(!doc.querySelector('.atlas-welcome'));
    doc.querySelector('.campus-start').click();
    await ready(()=>doc.querySelector('.steer'));
    doc.querySelector('.rr-header button').click();
    await ready(()=>doc.querySelectorAll('.wd-pin').length===8);
    assert(!doc.querySelector('#room'));
  },saved);
  await withPage('?guide=1',async(w,doc,ready)=>{
    await ready(()=>doc.querySelector('.atlas-welcome[open]'));
    doc.querySelector('.intro-dismiss').click();
    await ready(()=>!doc.querySelector('dialog')&&!w.location.search);
  },saved);
  console.log('OK 首访、全景选境、无 WebGL 回退、同页查词、回访续学与指南重开');
}
