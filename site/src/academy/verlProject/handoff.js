import brand from '../../../brand.cjs';
import {revision,sourceURL} from './sourceTrail.js';

// Indentation outside the excerpt is omitted. The three events below are
// invented for the exercise, not claims about a run of the pinned checkout.
export const file='experimental/agent_loop/tool_agent_loop.py';
export const permalink=sourceURL(file,398,431);
export const excerpt=[
  [398,'agent_data.messages.extend(add_messages)'],
  [409,'if len(response_mask) >= self.response_length:'],
  [410,'    return AgentState.TERMINATED'],
  [431,'return AgentState.GENERATING'],
];
export const traces=[
  ['甲',121,'继续生成','57'],
  ['乙',128,'终止','未交卷'],
  ['丙',132,'终止','未交卷'],
];

export const baseRun={title:'原版',times:[12.1,11.9,12],stops:6,correct:17};
export const candidates=[
  {id:'brief',title:'精简回信',label:'只把数值回给模型，详细过程存到外部日志',times:[11.8,12.1,11.7],stops:0,correct:22},
  {id:'room',title:'加大预算',label:'只把长度上限从 128 调到 192，保留完整回信',times:[13.1,13.8,13.4],stops:0,correct:23},
  {id:'strict',title:'放宽判断',label:'把第 409 行的“大于等于”改成“大于”',times:[12.1,11.8,11.9],stops:3,correct:17},
];
export const runFor=id=>candidates.find(r=>r.id===id);
export const rules='每轮 24 次尝试，要求这里的提前终止为 0，最终至少答对 22 次，三轮耗时的中位数不超过 12 秒。三项都过才允许小流量试行。';
export const medianOf=run=>[...run.times].sort((a,b)=>a-b)[1];
export const passes=run=>run.stops===0&&run.correct>=22&&medianOf(run)<=12;
const source={
  id:'source',title:'故障定位',question:'哪条证据能解释乙为什么没交卷？',
  choices:[
    ['append','第 398 行追加消息，说明工具没有返回数值'],
    ['gate','第 409–410 行检查合并后的长度，乙恰好触发终止'],
    ['resume','第 431 行继续生成，模型算错了题'],
  ],
};
const patch={
  id:'patch',title:'单项改动',question:'准备送审哪一项改动？',
  choices:candidates.map(r=>[r.id,r.label]),
};
const design={
  id:'design',title:'对照实验',question:'怎样验证这项改动的影响？',
  choices:[
    ['drop','两版都只统计成功交卷的尝试，比较平均用时'],
    ['both','新版同时换更快的显卡，比较两版总用时'],
    ['paired','固定设备、模型、题目和随机种子，各跑三轮，保留未交卷记录'],
  ],
};
export const proposal=[source,patch,design];
export const decision={
  id:'decision',title:'发布决定',question:'按本次验收约定，该怎么发布？',
  choices:[
    ['all','直接全量上线，下一轮再检查异常'],
    ['hold','暂缓上线，保留原版，查清未达标项再测'],
    ['canary','先放 5% 流量，任一指标失守就退回原版'],
  ],
};
const label=(field,draft)=>field.choices.find(([id])=>id===draft[field.id])?.[1];
const seconds=value=>String(value??'').trim().replace('。','.').replace('．','.');
export function assessHandoff(draft={}){
  const run=runFor(draft.patch);
  const errors={};
  for(const field of [...proposal,decision]){
    if(!label(field,draft))errors[field.id]='请选择一项'+field.title+'。';
  }
  const time=seconds(draft.median);
  if(!/^\d+(\.\d+)?$/.test(time))errors.median='请填写秒数，例如 9.5。';
  // Incomplete forms, including an attempt to use an unknown choice, aren't graded.
  if(Object.keys(errors).length)return {ok:false,incomplete:true,errors,message:'请先补齐交接单。'};
  if(draft.source==='append')errors.source='日志里三次工具都返回了 57。第 398 行只是追加消息，再看哪一行能让乙提前结束。';
  if(draft.source==='resume')errors.source='乙没有最终答案。沿代码往下走，检查能否走到第 431 行。';
  if(draft.patch==='strict')errors.patch='乙已用满 128 格，放行也没有空间写答案。丙用到 132 格，仍会终止。请保留长度保护。';
  if(draft.design==='drop')errors.design='未交卷正是这次要追的故障。只留下成功样本，会让失败多的一版看上去也很快。';
  if(draft.design==='both')errors.design='显卡和代码一起变，无法区分提速来自哪一项。只让送审的改动变化。';
  if(Number(time)!==medianOf(run))errors.median='把「'+run.title+'」的三个秒数从小到大排，取中间的数。别用原版耗时或平均值。';
  if(draft.decision==='all')errors.decision='24 次尝试覆盖不了线上所有情况。本次验收最多允许用少量流量继续观察。';
  else if((draft.decision==='canary')!==passes(run)){
    errors.decision=passes(run)?'三项都达到了本次要求。再看约定允许把试行范围放到哪一步。':
      run.stops?'仍有 '+run.stops+' 次提前终止，请逐项核对发布条件。':'正确数过关也要看时间。把新版三轮耗时的中位数与 12 秒比较。';
  }
  const first=Object.keys(errors)[0];
  if(first)return {ok:false,errors,message:errors[first]};
  const message=run.title+' · 定位到第 409 行，128 格用尽。复测提前终止 0 次，答对 '+run.correct+'/24，中位耗时 '+medianOf(run)+' 秒，'+(passes(run)?'先用 5% 流量试行。':'超出 12 秒，暂缓上线。');
  return {ok:true,errors,message};
}

const metrics=run=>run.title+'（每轮 24 次）耗时 '+run.times.join(' / ')+' 秒，中位数 '+medianOf(run)+' 秒。每轮提前终止 '+run.stops+' 次，最终答对 '+run.correct+' 次。';
export function handoffText(draft,plan){
  const result=assessHandoff(draft);
  if(!result.ok||!plan.complete)return '';
  const run=runFor(draft.patch);
  return [
    '# '+brand.siteName+' · verl 加法助手修复交接单','',
    '教学工单 V-128 · 已完成 '+plan.done+' 步实战。日志和复测为课堂模拟，源码来自下方固定版本。没有执行线上发布。','',
    '## 审阅摘要',result.message,'',
    '## 故障证据','31 + 26 的三次工具回信均为 57。合并后的长度上限为 128 个词元。每格代表一个词元。',
    ...traces.map(([name,length,state,answer])=>'- '+name+'用到 '+length+' 格，'+state+'，'+(answer==='未交卷'?answer:'最终回答 '+answer)+'。'),
    '',label(source,draft)+'。','[verl '+revision+' · '+file+' 第 398–431 行]('+permalink+')','',
    '## 送审改动与实验方案',label(patch,draft)+'。',label(design,draft)+'。计时从发题到整批结束，按最终答案判分。','',
    '## 验收证据',rules,metrics(baseRun),metrics(run),'',
    '## 处置与复核',label(decision,draft)+'。',
    passes(run)?'按相同口径检查试行流量，保留原版配置和切回记录。重点抽查详细过程能否按请求号检索。':
      '下一轮先分开计时工具等待和回答生成，再单独缩短回信做对照。达到三项要求后重新送审。',
  ].join('\n')+'\n';
}

// Only the two reviewed proposals have a unique reconstruction. Never use
// arbitrary persisted text as part of the downloaded Markdown.
export function previousHandoff(record,plan){
  if(record?.last!==true||!(record.correct>0)||!['brief','room'].includes(record.patch))return '';
  const run=runFor(record.patch);
  const draft={source:'gate',patch:run.id,design:'paired',median:medianOf(run),decision:passes(run)?'canary':'hold'};
  const result=assessHandoff(draft);
  return result.ok&&result.message===record.proof?handoffText(draft,plan):'';
}
