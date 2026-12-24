import assert from 'node:assert/strict';

const key='arl.welcome.v1';
const untouched=['arl.academy.v1','arl.academy.berth.v1','arl.world.v1','arl.learning.v1'];
export async function checkWelcome(withPage,site){
  await withPage('',async(w,doc,ready)=>{
    const get=s=>doc.querySelector(s);
    const click=name=>{
      const btn=get('[data-guide="'+name+'"]');
      assert(btn&&!btn.disabled,'no active '+name);
      btn.click();
    };
    const guide=()=>get('.wg-guide');
    const stage=n=>ready(()=>guide()?.dataset.step===String(n));
    const open=async()=>{
      const menu=get('nav a[href$="/?guide=1"]');
      assert(menu,'missing guide link in navigation');
      menu.click();
      await stage(1);
      await ready(()=>w.location.href===site);
    };
    assert(!guide()&&!get('.wg-invite'));
    const main=get('.arl-home');
    assert.equal(main.firstElementChild,get('.academy-stage'));
    assert.equal(main.querySelectorAll('.scroll-heading a').length,1);
    assert.equal(get('.hero-actions a').href,site+'journey/1/');
    assert(get('.home-route a[href$="/world/"]'));
    assert.equal(main.querySelectorAll('.home-shelf').length,3);
    assert(!get('.home-shelf[open]'));
    get('.home-shelf summary').click();
    await ready(()=>get('.home-shelf[open] [data-guide=open]'));
    click('open');
    await stage(1);
    click('close');
    await ready(()=>!guide());
    assert.equal(w.localStorage.getItem(key),'skip');
    await open();
    doc.activeElement.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Escape',bubbles:true}));
    await ready(()=>!guide());
    await open();
    assert(get('[data-guide=next]').disabled);
    get('[data-route="0"]').click();
    await ready(()=>!get('[data-guide=next]').disabled);
    click('next');
    await stage(2);
    click('straight');
    await ready(()=>get('[data-guide=action]'));
    click('action');
    await ready(()=>get('.wg-tip[data-error=true]'));
    assert(get('[data-guide=next]').disabled);
    click('right');
    await ready(()=>get('[data-guide=reward]').textContent.includes('0'));
    assert(!get('.wg-tip'));
    click('reward');
    await ready(()=>!get('[data-guide=next]').disabled);
    click('next');
    await stage(3);
    click('map');
    await ready(()=>get('.wg-tip[data-error=true]'));
    assert(!get('[data-guide=launch]'));
    click('journal');
    await ready(()=>get('[data-guide=launch]')?.href===site+'journey/1/');
    assert.equal(w.localStorage.getItem(key),'done');
    click('close');
    await ready(()=>!guide());
    for(const name of untouched)assert.equal(w.localStorage.getItem(name),null,'guide wrote '+name);
    assert.equal(w.localStorage.getItem(key),'done');
  });
  for(const saved of [{[key]:'done'},{[key]:'skip'},{'arl.academy.v1':'010000'}]){
    await withPage('',async(w,doc)=>{
      assert(!doc.querySelector('.wg-invite,.wg-guide'));
    },saved);
  }
  for(const saved of [{labs:{j1:true}},{quizzes:{'j1.0':{attempts:1,correct:0,last:false,first:false}}}]){
    await withPage('',async(w,doc,ready)=>{
      const path=site+'journey/1/#quiz';
      await ready(()=>doc.querySelector('.hero-actions a')?.href===path);
      assert.equal(doc.querySelector('.sign-1 .sign-question a').href,path);
      assert.equal(doc.querySelector('.trail-stop.current').href,path);
      assert.match(doc.querySelector('.book-progress').textContent,saved.labs?/答对两题/:/上次没答对/);
      assert.equal(w.localStorage.getItem('arl.academy.v1'),null);
    },{'arl.learning.v1':JSON.stringify(saved)});
  }
  const oldJournal={labs:{j1:true},quizzes:{'j1.0':{attempts:1,correct:1,last:true,first:true}}};
  await withPage('',async(w,doc)=>{
    assert.equal(doc.querySelector('.hero-actions a').href,site+'journey/1/');
    assert.equal(doc.querySelector('.sign-1 .sign-question a').href,site+'journey/1/');
  },{'arl.academy.v1':'000000','arl.learning.v1':JSON.stringify(oldJournal)});
  console.log('OK 首页单一起点、折叠目录、新手指南 · 跳过、菜单重开、试划、订正、去上课、旧档及独立计分');
}
