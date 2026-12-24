import assert from 'node:assert/strict';
import {sourceGuide} from './src/academy/verlProject/sourceGuide.js';
import {trail,inspectTrace} from './src/academy/verlProject/sourceTrail.js';

const answers=[106,504,501,398,725];
const line=n=>'.vst-line[data-line="'+n+'"]';
const stop=i=>'.vst-stops [data-aim="stop-'+i+'"]';
const start={index:0,picks:[],count:'',result:null};
const read=state=>{
  const g=sourceGuide(state);
  for(const key of ['seen','ask','clue','action','lesson'])assert.match(g[key],/[\u4e00-\u9fff]/u);
  assert.match(g.key,/^[a-z-]+$/);
  assert.equal(typeof g.wrong,'boolean');
  assert.equal(g.passed,state.result?.ok===true);
  // Only navigable stops, currently displayed lines, and mounted, enabled
  // quantity controls may be pointed at by a strong hint.
  const visible=trail.map((_,i)=>stop(i)).concat(trail[state.index].lines.map(([n])=>line(n)));
  if(trail.every((_,i)=>state.picks[i]!=null)){
    visible.push('.vst-reset');
    if(!g.passed)visible.push('.vst-count');
    if(!state.result&&state.count.trim())visible.push('.vst-submit');
  }
  assert.equal(visible.filter(s=>s===g.target).length,1,g.target);
  return g;
};

// Every order, including sparse arrays when starting from the last tab.
function *orders(items){
  if(!items.length){yield [];return;}
  for(const head of items){
    for(const tail of orders(items.filter(n=>n!==head)))yield [head,...tail];
  }
}
let paths=0;
for(const order of orders([0,1,2,3,4])){
  const picks=[];
  for(const index of order){
    const state={...start,index,picks};
    const before=read(state);
    assert.equal(before.target,line(answers[index]));
    assert.equal(before.wrong,false);
    picks[index]=answers[index];
    const after=read(state);
    assert.equal(after.wrong,false);
    const missing=order.filter(i=>picks[i]==null);
    if(missing.length)assert(missing.some(i=>after.target===stop(i)));
    else assert.equal(after.target,'.vst-count');
  }
  paths++;
}
assert.equal(paths,120);

// Browsing each alternative is legitimate. Only a submitted line mismatch
// is a mistake, and navigating away must leave a route to that exact stop.
for(const [index,location] of trail.entries()){
  for(const [n,,explanation] of location.lines){
    if(n===answers[index])continue;
    const picks=answers.with(index,n);
    const draft={index,picks,count:'16',result:null};
    const reading=read(draft);
    assert.equal(reading.wrong,false);
    assert(reading.seen.includes(explanation));
    const result=inspectTrace(picks,draft.count);
    const feedback=read({...draft,result});
    assert.equal(feedback.wrong,true);
    assert.equal(feedback.target,line(answers[index]));
    assert(feedback.seen.includes(String(n)));
    assert(feedback.action.includes(String(answers[index])));
    for(const i of trail.keys()){
      if(i===index)continue;
      const away=read({...draft,index:i,result});
      assert.equal(away.target,stop(index));
      assert.equal(away.wrong,false);
    }
    const corrected=read({...draft,picks:answers});
    assert.equal(corrected.target,'.vst-submit');
    assert.equal(corrected.wrong,false);
  }
}

// The first failed line takes priority even when the quantity is also wrong.
const picks=trail.map(t=>t.lines.find(([n])=>n!==t.target)[0]);
for(const index of trail.keys()){
  const result=inspectTrace(picks,'8');
  assert.equal(read({...start,index,picks,result,count:'8'}).target,line(answers[index]));
  picks[index]=answers[index];
}
const clues=new Set();
for(const count of ['8','96','2','10','32','68','16次']){
  const result=inspectTrace(picks,count);
  const feedback=read({...start,picks,count,result});
  clues.add(feedback.clue);
}
assert.equal(clues.size,7);
for(const count of ['','  ','1','-16','16.0','0x10','16次','abc','8','96','16','016',' 16 ']){
  const draft={...start,picks,count};
  const result=inspectTrace(picks,count);
  const before=read(draft);
  assert.equal(before.wrong,false);
  assert.equal(before.target,result.ok?'.vst-submit':'.vst-count');
  if(!count.trim())continue;
  const after=read({...draft,result});
  assert.equal(after.wrong,!result.ok);
  assert.equal(after.target,result.ok?'.vst-reset':'.vst-count');
  if(after.passed)for(const n of [...answers,16,68,69])assert(after.lesson.includes(String(n)));
  const edit=read({...draft,count:'16'});
  assert.equal(edit.wrong,false);
  assert.equal(edit.target,'.vst-submit');
}
assert.equal(read(start).target,line(106));
assert.equal(read(start).passed,false);
console.log('verl 源码带练通过 120 种断点顺序、逐行浏览、错行回跳、补选、改数与重置检查。');
