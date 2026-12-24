import {replay} from './incidents.js';

// Only the two possible numeric answers from the CPU project are supported.
// The duplicated tool response is not a duplicated final answer.
export function rescore(text){
  const steps=Array.from({length:6},()=>({dispatch:new Map(),answer:new Map(),updated:new Map()}));
  for(const line of text.trim().split(/\r?\n/)){
    let r;
    try{r=JSON.parse(line);}catch{throw Error('请使用每行一条记录的 events.jsonl。');}
    if(!Number.isInteger(r?.step)||!steps[r.step-1])throw Error('请使用六步训练的 events.jsonl。');
    if(['audit','recovered','returned'].includes(r.event))continue;
    const rows=steps[r.step-1][r.event];
    const key=r.event==='updated'?'updated':r.key;
    if(!(rows instanceof Map)||!key||typeof key!=='string')throw Error('请使用加法助手原始日志。');
    if(rows.has(key))throw Error('第 '+r.step+' 步有重复的发题、交卷或更新记录。');
    rows.set(key,r);
  }
  let original=0,hidden=0,flexible=0;
  for(const [i,{dispatch,answer,updated}] of steps.entries()){
    if(dispatch.size!==16||answer.size!==16||updated.size!==1)
      throw Error('第 '+(i+1)+' 步没有收齐 16 题、16 份答卷和一次更新。请选完整训练日志。');
    let hits=0;
    for(let j=0;j<16;j++){
      const key=(i?'S'+(i+1):'')+String.fromCharCode(65+j)+':2:0:1';
      const task=dispatch.get(key),reply=answer.get(key);
      if(!Number.isSafeInteger(task?.a)||!Number.isSafeInteger(task?.b)||!reply)
        throw Error('第 '+(i+1)+' 步的题目和答卷编号不匹配。');
      const sum=task.a+task.b;
      if(!Number.isSafeInteger(sum+1)||!['#### '+sum,'#### '+(sum+1)].includes(reply.output))
        throw Error('这份日志包含加法助手练习范围外的答案。');
      const right=token=>Number(token===String(sum));
      const strict=right(replay(reply.output).strict.token);
      if(strict!==reply.score)throw Error('第 '+(i+1)+' 步的原始记录和复判得分不同。');
      hits+=strict;
      const masked=replay(reply.output.slice(5));
      hidden+=right(masked.strict.token);
      flexible+=right(masked.flexible.token);
    }
    if(hits!==updated.get('updated').correct)throw Error('第 '+(i+1)+' 步的汇总与逐份得分不同。');
    original+=hits;
  }
  return {original,hidden,flexible};
}
