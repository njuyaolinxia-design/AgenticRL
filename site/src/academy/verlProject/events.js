// Only the full six-step, seeded CPU exercise is in scope. Decode a limited
// set of fields, retaining line numbers for inspection, never raw file text.
import {reference} from './training.js';

const same=(x,y)=>Number.isFinite(x)&&Math.abs(x-y)<1e-7;
const keys='ABCDEFGHIJKLMNOP';
const listMatches=(actual,expected)=>Array.isArray(actual)&&actual.length===expected.length&&expected.every(x=>actual.includes(x));

export function readEvents(text){
  const lines=text.trim().split(/\r?\n/);
  if(lines.length>301||!text.trim()||lines.length<301&&/\"step\"\s*:\s*[2-6]/.test(lines[0]))throw Error('完整日志有 301 行。续跑目录只记录后半段，请选一次连续跑完六步的 events.jsonl。');
  let offset=0;
  return reference.history.map(expected=>{
    const {step}=expected;
    function read(event){
      const line=++offset;
      if(line>lines.length)throw Error('第 '+step+' 步缺少 '+event+' 记录。请选择一次连续跑完六步的 events.jsonl。');
      let row;
      try{row=JSON.parse(lines[line-1]);}catch{throw Error('第 '+line+' 行无法解析。请用每行一个事件的 events.jsonl。');}
      if(row?.step!==step||row?.event!==event)throw Error('第 '+line+' 行应是第 '+step+' 步的 '+event+' 记录。请查是否漏行。');
      return {...row,line};
    }
    function verify(row,ok,what){
      if(!ok)throw Error('第 '+row.line+' 行的'+what+'与默认 CPU 实验不一致。请对照原始记录。');
    }
    const records=new Map();
    for(let i=0;i<16;i++){
      const row=read('dispatch');
      const key=(step===1?'':'S'+step)+keys[i]+':2:0:1';
      const n=(step-1)*8+Math.floor(i/2);
      verify(row,row.key===key&&row.a===17+3*n&&row.b===51+(17*n)%97,'发题编号或算式');
      records.set(key,{key,a:row.a,b:row.b,sum:row.a+row.b,sent:row.line,arrivals:[]});
    }
    for(let i=0;i<16;i++){
      const row=read('returned');
      const job=records.get(row.key);
      verify(row,job&&job.sum===row.value,'工具回信');
      job.arrivals.push(row.line);
    }
    const jobs=[...records.values()];
    const missing=jobs.filter(j=>!j.arrivals.length).map(j=>j.key);
    const duplicate=jobs.filter(j=>j.arrivals.length>1).map(j=>j.key);
    if(step===1){
      const row=read('recovered');
      const job=records.get(row.key);
      verify(row,missing[0]===jobs[1].key&&duplicate[0]===jobs[0].key&&
        job===jobs[1]&&row.value===job.sum,'补回记录');
      job.recovered=row.line;
    }
    const audit=read('audit');
    verify(audit,audit.expected===16&&audit.received===16&&audit.recovered===16&&
      audit.unique===16-missing.length&&missing.length===(step===1?1:0)&&duplicate.length===missing.length&&
      listMatches(audit.missing,missing)&&listMatches(audit.duplicate,duplicate),'回信核对结果');
    for(const job of jobs){
      const row=read('answer');
      verify(row,job.key===row.key&&[0,1].includes(row.score)&&
        row.output==='#### '+(job.sum+1-row.score),'交卷编号、答案或得分');
      Object.assign(job,{answer:row.line,value:job.sum+1-row.score,score:row.score,advantage:row.advantage});
    }
    let signal=0;
    const pairs=Array.from({length:8},(_,i)=>{
      const group=jobs.slice(2*i,2*i+2);
      const diff=group[0].score-group[1].score;
      const advantage=diff/2/(Math.SQRT1_2+1e-6);
      if(diff)signal++;
      group.forEach((j,n)=>verify({line:j.answer},same(j.advantage,n?-advantage:advantage),'组内优势'));
      return group;
    });
    const update=read('updated');
    verify(update,signal===update.signal_groups&&jobs.reduce((n,j)=>n+j.score,0)===update.correct&&
      Object.entries(expected).every(([k,v])=>same(update[k],v)),'训练汇总');
    return {pairs,step,unique:audit.unique,audit:audit.line,signal,updated:update.line,
      before:update.before,after:update.after};
  });
}
