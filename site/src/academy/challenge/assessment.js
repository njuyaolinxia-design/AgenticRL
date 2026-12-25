import brand from '../../../brand.cjs';
import {draftName} from './route.js';

// A fresh round changes both the verification example and the presentation order.
// Store only IDs and a short personal note. Recompute all experiment outputs.
export function shuffled(array,seed){
  const result=array.slice();
  let n=seed+117;
  for(let i=result.length-1;i>0;i--){
    n=(Math.imul(n,1664525)+1013904223)>>>0;
    const j=(n>>>8)%(i+1);
    [result[j],result[i]]=[result[i],result[j]];
  }
  return result;
}
export function probe(id,seed){
  const n=seed%7;
  if(id==='signal'){
    const a=8+n,b=3+n;
    return {question:'抽查另一批同题双答。有 '+a+' 组两份都得 1 分，'+b+' 组一份 1 分、一份 0 分，其余组都得 0 分。总共有多少份答卷得 1 分？',
      unit:'份',answer:a*2+b,help:'把得双份的组乘 2，再加上只得一份的组。'};
  }
  if(id==='memory'){
    const cards=4+n,each=2+(seed%2);
    return {question:'另一批用两台机器，每台 '+cards+' 张卡，每张卡正好分到 '+each+' 份答卷。每题仍写两份。这批要发多少道不同的题？',
      unit:'题',answer:cards*each,help:'所有卡的总份数除以每题份数。'};
  }
  if(id==='stream'){
    const total=9+n,free=1+(seed%3);
    return {question:'另一台服务同时只能处理 '+total+' 个调用。控制请求要预留 '+free+' 个位置，每份采样请求占一个。采样端最多可以同时占几个位置？',
      unit:'个',answer:total-free,help:'控制调用和采样共用一个入口。总数扣掉预留数。'};
  }
  if(id!=='restore')throw Error('未知工单');
  const step=3+n,count=8;
  return {question:'换一轮训练，题号从 1 开始，按顺序每步学 '+count+' 道新题。第 '+(step+1)+' 步还没存全，第 '+step+' 步已完整提交。恢复后第一道该用几号题？',
    unit:'号',answer:step*count+1,help:'先算完整存档已经学了几道题，再往后数一道。'};
}
export const baseline=t=>Object.fromEntries(t.controls.map(([k,,items])=>[k,items[0][0]]));
export const differs=(t,x,y=baseline(t))=>t.controls.filter(([k])=>x[k]!==y[k]);
export const settings=(t,x)=>t.controls.map(([k,label,opts])=>label+' · '+opts.find(([id])=>x[k]===id)[1]);
const validConfig=(t,x)=>x&&t.controls.every(([k,,opts])=>opts.some(([id])=>x[k]===id));
export function freshRound(t,seed=0){
  return {seed,page:0,pins:[],prediction:'',summary:'',cause:'',fix:'',check:'',answer:'',
    config:baseline(t),runs:[],hints:0,misses:0,passed:false};
}
const trimText=(text,max)=>typeof text==='string'?text.replace(/[\u0000-\u001f\u007f]/g,' ').slice(0,max):'';
const count=(x,max)=>Number.isInteger(x)&&x>=0&&x<=max?x:0;
export function restoreRound(t,raw){
  let x;
  try{x=JSON.parse(raw);}catch{return freshRound(t);}
  if(!x||typeof x!=='object')return freshRound(t);
  const d=freshRound(t,count(x.seed,99999));
  const config=obj=>Object.fromEntries(t.controls.map(([k])=>[k,obj[k]]));
  if(validConfig(t,x.config))d.config=config(x.config);
  if(Array.isArray(x.runs))d.runs=x.runs.slice(-5).filter(v=>validConfig(t,v)).map(config);
  if(Array.isArray(x.pins))d.pins=[...new Set(x.pins.filter(k=>t.evidence.some(e=>e.id===k)))].slice(0,2);
  for(const k of ['cause','fix','check'])if(t[k==='fix'?'fixes':k+'s'].some(([v])=>v===x[k]))d[k]=x[k];
  d.answer=trimText(x.answer,5);
  d.prediction=trimText(x.prediction,220);
  d.summary=trimText(x.summary,320);
  d.hints=count(x.hints,t.hints.length);
  d.misses=count(x.misses,99999);
  d.page=count(x.page,2);
  while(d.page>0&&missing(t,d,d.page-1))d.page--;
  d.passed=x.passed===true&&grade(t,d).ok;
  if(d.passed)d.page=2;
  return d;
}
export function loadRound(t){
  try{return restoreRound(t,window.localStorage.getItem(draftName(t.id)));}
  catch{return freshRound(t);}
}
export function storeRound(t,d){
  try{window.localStorage.setItem(draftName(t.id),JSON.stringify(d));return true;}
  catch{return false;}
}
export function experiment(d){
  return {...d,runs:[...d.runs.slice(-4),{...d.config}]};
}
export const currentRun=(t,d)=>!!d.runs.length&&!differs(t,d.config,d.runs.at(-1)).length;
const units=text=>Array.from(text.trim().replace(/\s/g,'')).length;
export function missing(t,d,page){
  if(d.pins.length!==2)return '先从材料中标记两条关键证据。';
  if(t.number>=3&&units(d.prediction)<6)return '请先用自己的话写下猜想，至少 6 个字。';
  if(page===0)return '';
  if(!currentRun(t,d))return '请先运行现在选中的实验配置。';
  if(!d.cause)return '请选出你认为最可能的原因。';
  if(page===1)return '';
  if(!d.fix||!d.check)return '还要选定一个修复方案和一个上线前的验证办法。';
  if(!/^\d{1,5}$/.test(d.answer.trim().normalize('NFKC')))return '请用整数完成换数复测，不用写单位。';
  if(t.number===4&&units(d.summary)<10)return '请给接班人写一条复核或回滚说明，至少 10 个字。';
  return '';
}
export function grade(t,d){
  const incomplete=missing(t,d,2);
  if(incomplete)return {ok:false,incomplete:true,message:incomplete};
  const retry=(page,part,reason)=>({ok:false,page,part,message:part+' · '+reason});
  if(!t.required.every(k=>d.pins.includes(k)))
    return retry(0,'证据','材料能同时证明出错时的现场和决定该行为的代码吗？请对照工单要查的两个环节。');
  const reason=k=>t[k==='fix'?'fixes':k+'s'].find(([v])=>v===d[k])[2];
  if(d.cause!==t.cause)return retry(1,'定位',reason('cause'));
  if(differs(t,d.config).length!==1)return retry(1,'实验','和原配置对比，必须只改变一个因素，其余保持不变。');
  if(!t.accept(d.config))return retry(1,'实验','对照结果没有同时满足题设的约束和目标。注意固定的条件，逐项核对输出。');
  if(d.fix!==t.fix)return retry(2,'修复',reason('fix'));
  if(d.check!==t.check)return retry(2,'回归',reason('check'));
  const check=probe(t.id,d.seed);
  if(Number(d.answer.trim().normalize('NFKC'))!==check.answer)return retry(2,'换数复测',check.help);
  const metrics=t.run(d.config).metrics.map(([k,v])=>k+' '+v).join('，');
  const solo=!d.hints&&!d.misses;
  return {ok:true,solo,message:(solo?'独立通过':'已通过')+' · '+settings(t,d.config)[t.controls.indexOf(differs(t,d.config)[0])]+'。'+metrics+'。'};
}

// Personal notes are literal indented text in the exported Markdown.
const literal=text=>text.trim()?'    '+text.trim().replace(/[\r\n\u2028\u2029]+/g,' '):'未填写';
export function handoff(t,d){
  const verdict=grade(t,d);
  if(!verdict.ok)throw Error('验收后才可以导出交接单');
  const choice=k=>t[k==='fix'?'fixes':k+'s'].find(([v])=>v===d[k])[1];
  const describe=x=>{const r=t.run(x);return [settings(t,x).join('，'),r.metrics.map(row=>row.join(' ')).join('，'),'    '+r.trace.split('\n').join('\n    ')];};
  const q=probe(t.id,d.seed);
  return ['# '+brand.siteName+' · '+t.title,
    '['+t.source+']('+t.url+')',t.scope,
    '本次教学验收　'+verdict.message,'本轮查看 '+d.hints+' 条提示，订正 '+d.misses+' 次。自由文字仅供自查。',
    '## 现场与判断',t.brief,...d.pins.flatMap(id=>{
      const e=t.evidence.find(row=>row.id===id);
      return ['- '+e.kind+' · ['+e.label+']('+(e.url||t.url)+')','    '+e.body.split('\n').join('\n    ')];
    }),'最初的猜想',literal(d.prediction),'提交的诊断　'+choice('cause'),
    '## 单变量对照',t.lab,'### 原设置',...describe(baseline(t)),'### 提交设置',...describe(d.config),
    '## 修复与回滚',choice('fix'),choice('check'),q.question+' '+q.answer+' '+q.unit,'交接备注',literal(d.summary),
    '## 对照复盘',t.debrief,'[回到这份工单]('+brand.website+t.path.slice(1)+')',
    '以上为站内练习，没有改动生产环境或向上游提交代码。'].join('\n\n').replace(/[\uD800-\uDFFF]/gu,'�')+'\n';
}
