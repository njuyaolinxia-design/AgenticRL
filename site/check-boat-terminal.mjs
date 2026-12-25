import assert from 'node:assert/strict';
import {learningKey} from './src/academy/learning.js';

export async function checkBoatTerminal(withPage,site){
  await withPage('foundations/',async(w,doc,ready)=>{
    const q=s=>doc.querySelector('#terminal '+s);
    const saved=w.localStorage.getItem(learningKey);
    const click=s=>{
      const button=q(s);
      assert(button,s);
      button.click();
    };
    const command=n=>click('.bt-commands button:nth-child('+n+')');
    const next='.bt-lab .arl-btn';
    const terminalText=text=>ready(()=>q('.bt-console')?.textContent.includes(text));
    const reset=()=>click('.bt-lab .arl-link');
    command(1);
    await terminalText('boat.zip');
    command(3);
    await terminalText('找不到程序');
    command(2);
    await terminalText('已进入');
    command(1);
    await terminalText('practice.py');
    command(2);
    await terminalText('运行完成');
    click(next);
    await ready(()=>q('.bt-log'));
    const record=JSON.parse(q('.bt-lab .bt-raw').textContent);
    assert.deepEqual([record.step,record.id,record.version,record.reward],[3,'B03-01',2,1]);
    for(const answer of [2,3,4]){
      click('.bt-log button:first-of-type');
      await ready(()=>q('.bt-log [data-correct=false]'));
      assert(!q(next));
      click('.bt-log button:nth-of-type('+answer+')');
      await ready(()=>q('.bt-log [data-correct=true]'));
      if(answer!==4){
        click(next);
        await ready(()=>!q('.bt-log [aria-pressed=true]'));
      }
    }
    assert(q('.bt-lab').textContent.includes('B03-02'));
    assert.equal(q('a[download]').href,site+'labs/boat.zip');
    assert.equal(q('.bt-guide .arl-link').href,site+'volume/#workshop');
    click('.bt-guide .pick-row button:last-of-type');
    await ready(()=>q('.bt-guide .bt-raw').textContent==='py boat.py --inspect run/events.jsonl');
    reset();
    await terminalText('找不到程序');
    assert(!q('.bt-log'));
    assert.equal(w.localStorage.getItem(learningKey),saved,'预演不改动已有的学习记录');
  });
  console.log('OK 终端预演 · 定位脚本、运行、三次回信核对、Windows 命令、重练与存档');
}
