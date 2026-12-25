import brand from '../../../brand.cjs';
import {draftKey as storageKey} from './route.js';
export {storageKey};

// A discrete, deterministic teaching model. These numbers are not GPU timings.
// One generation pool, one trainer. Batch n can start after n-lead-1 commits.
// When two events coincide, the new model is published before the next read.
export const briefs={
  fast:{title:'赶进度',seconds:84,lag:1},
  fresh:{title:'用最新模型',seconds:104,lag:0},
};
export const layouts={local:'训练卡放同一台',split:'每台放两张训练卡'};
export const leads=['同步等待','最多提前一批','最多提前两批'];
export const starter={brief:'fast',layout:'split',micro:4,lead:0};
export const emptyDrill={save:'',first:'',queue:''};

function valid(draft){
  return !!draft&&typeof draft.brief==='string'&&typeof draft.layout==='string'
    &&Object.hasOwn(briefs,draft.brief)&&Object.hasOwn(layouts,draft.layout)
    &&[1,2,4].includes(draft.micro)&&[0,1,2].includes(draft.lead);
}
export function restoreDraft(raw){
  try{
    const draft=JSON.parse(raw);
    if(valid(draft)){
      const {brief,layout,micro,lead}=draft;
      return {brief,layout,micro,lead};
    }
  }catch{}
  return starter;
}

// A fresh run after restore keeps the original batch IDs and starts with an
// empty queue. Versions equal the number of already applied batches.
function timeline(lead,trainSeconds,from=0){
  const rows=[];
  for(let id=from+1;id<=6;id++){
    const previous=rows.at(-1);
    const barrier=rows.at(-1-lead);
    const start=Math.max(previous?.ready||0,barrier?.end||0);
    const version=from+rows.filter(r=>r.end<=start).length;
    const ready=start+(id===3?16:8);
    const train=Math.max(ready,previous?.end||0);
    rows.push({id,start,ready,version,train,end:train+trainSeconds,lag:id-1-version});
  }
  return rows;
}
export function design(config){
  if(!valid(config))throw new RangeError('检查架构参数');
  const {brief,layout,micro,lead}=config;
  const target=briefs[brief];
  const memory=12+micro*4+2;
  const rounds=16/(4*micro);
  const network=layout==='local'?1:5;
  const trainSeconds=3+2*rounds+network;
  const spec={target,memory,rounds,network,trainSeconds};
  if(memory>24)return {...spec,rows:[],issue:'单卡预算超出 '+(memory-24)+' GB。先减少每卡同时处理的份数，系统会自动多攒几轮。'};
  const rows=timeline(lead,trainSeconds);
  const seconds=rows.at(-1).end;
  const lag=Math.max(...rows.map(r=>r.lag));
  const stale=rows.find(r=>r.lag>target.lag);
  let issue='';
  if(stale)issue='第 '+stale.id+' 批落后 '+stale.lag+' 版，最多允许 '+target.lag+' 版。试着少提前一批。';
  else if(seconds>target.seconds)issue='超时 '+(seconds-target.seconds)+' 秒。'+(layout==='split'?'把训练卡集中到同一台，缩短通信时间。':
    micro===1?'显存有余量时，试试每轮多处理一份。':'让生成端在训练时提前写下一批。');
  return {...spec,rows,seconds,lag,issue};
}

function recoveryIssue(drill){
  if(!drill)return '方案符合平时的要求。还需模拟一次重启，确定怎样继续。';
  const {save,first,queue}=drill;
  if(!save)return '请先选择恢复用的存档。';
  if(save==='3')return '第 3 步只写好三份，未提交。即使模型已在运行中发布，也无法还原完整训练状态。';
  if(save!=='2')return '从第 1 步要重做两次更新，超过要求。查找晚一点的完整存档。';
  const number=String(first??'').trim().normalize('NFKC');
  if(!/^\d{1,3}$/.test(number)||+number<1||+number>48)return '请填 1 到 48 中的题号。每批有 8 道题，每题的两份答案算同一个题号。';
  if(+number<17)return '会重复使用存档里已经学过的题。先数前两批用了多少道题。';
  if(+number>17)return '会漏题。第 3 步没有完整保存，得从第 3 批第一题重来。';
  if(!queue)return '重启后，旧任务返回的第 4 批该怎样处理？';
  if(queue!=='retire')return '旧任务属于中断前的运行。即使版本号相同，也不能保证来自恢复后的模型。按运行编号隔离旧回信。';
  return '';
}
export function assess(config,drill){
  const plan=design(config);
  const error=plan.issue||recoveryIssue(drill);
  if(error)return {ok:false,summary:error};
  const replay=timeline(config.lead,plan.trainSeconds,2);
  const elapsed=plan.rows[2].end+5+replay.at(-1).end;
  const summary=plan.target.title+' · '+layouts[config.layout]+'，每卡 '+config.micro+' 份，'+leads[config.lead]+'。正常 '+plan.seconds+
    ' 秒，最多落后 '+plan.lag+' 版。隔离旧队列，从第 17 题恢复，全程 '+elapsed+' 秒。';
  return {ok:true,summary,elapsed,replay};
}

function table(rows){
  return ['| 批 | 生成与判分（秒） | 作答版本 | 训练（秒） | 训练前版本 | 落后 |','|---|---|---|---|---|---|',
    ...rows.map(r=>'| '+[r.id,r.start+'–'+r.ready,'v'+r.version,r.train+'–'+r.end,'v'+(r.id-1),r.lag].join(' | ')+' |')].join('\n');
}

export function contrast(baseline,config){
  const a=design(baseline),b=design(config);
  const label=layouts[baseline.layout]+'，每卡 '+baseline.micro+' 份，'+leads[baseline.lead];
  const line='对照方案为'+label+'。';
  if(!a.rows.length||!b.rows.length)return line+'有方案超出显存，不能比较时间。';
  if(baseline.brief!==config.brief)return line+'请在同一个委托下比较。';
  const delta=b.seconds-a.seconds;
  const time=delta===0?'耗时相同':delta<0?'快 '+(-delta)+' 秒':'慢 '+delta+' 秒';
  const changed=['micro','lead','layout'].filter(k=>baseline[k]!==config[k]).length;
  const reason=changed>1?'同时改了多项，无法确定单项影响。':changed===0?'试试改变一项设置。':'';
  return line+'对照 → 当前，耗时 '+a.seconds+' → '+b.seconds+' 秒，'+time+
    '。单卡预算 '+a.memory+' → '+b.memory+' GB，最多落后 '+a.lag+' → '+b.lag+' 版。'+
    (b.issue?'当前方案未达标。':'当前方案达标。')+reason;
}

export function designReport(config,drill,note='',baseline=null){
  const result=assess(config,drill);
  if(!result.ok)throw new Error(result.summary);
  const {target,memory,rounds,trainSeconds,network,rows,seconds,lag}=design(config);
  const {layout,micro,lead}=config;
  const {elapsed,replay}=result;
  // Keep any user-provided annotation inside a literal code block.
  const comment=note.trim().slice(0,300).replace(/[\ud800-\udfff]/gu,'�').split(/\r\n?|\n/).map(s=>'    '+s).join('\n');
  return [
    '# '+brand.siteName+' · 加法助手训练系统设计书',
    '教学推演，采用给定时间和显存假设。未连接 GPU，也未评估模型效果。',
    '## 选择与验收',
    target.title+'要求正常跑完六批不超过 '+target.seconds+' 秒，样本最多落后 '+target.lag+' 版。训练卡每张 24 GB。重启最多重做一次更新。',
    '两台机器各四卡。'+layouts[layout]+'，其余四卡生成。'+leads[lead]+'。每批 8 题，每题生成 2 份，六批共 96 份。',
    '发题 → 生成并调用加法工具 → 按最终答案判分 → 按批号交给四卡训练组 → 发布新权重给生成端。每批开始时读取已发布版本，时刻相同先发布。',
    '单张训练卡按 12 + 4 × '+micro+' + 2 = '+memory+' GB 预算，含 2 GB 余量。单张生成卡预计 20 GB。每次训练累积 '+rounds+' 轮，每轮每卡 '+micro+' 份。',
    '生成与判分通常 8 秒，第 3 批 16 秒。训练和发布每批共 3 + 2 × '+rounds+' + '+network+' = '+trainSeconds+' 秒，末项为训练卡间通信。以上均为教学假设。',
    '## 正常运行',
    table(rows),
    '预计 '+seconds+' 秒，最多落后 '+lag+' 版。落后按训练开始前的版本减作答版本计算。验收只覆盖本题的预算。',
    ...(baseline?['## 对照实验',contrast(baseline,config)]:[]),
    '## 重启演练',
    '第 3 步已发布，存档未提交。停车并隔离原运行的队列和迟到回信。第 2 步四份齐全且已提交，恢复模型、优化器、随机状态和题号位置，换新运行编号，从第 17 题继续。重做一次更新。',
    '下表从恢复完成时重新计时。第 3 批仍包含慢题。',
    table(replay),
    '包括故障前 '+rows[2].end+' 秒、恢复 5 秒、续跑 '+replay.at(-1).end+' 秒，合计 '+elapsed+' 秒。恢复轮单独统计。',
    '## 交接与上线前验证',
    comment||'请补充你接受的取舍、一次对照结果和回滚条件。',
    '实机用同一题集对照同步方案，记录各卡显存峰值、通信时间、每批真实版本、有效吞吐和留出集正确率。遇到版本越界或正确率下降，暂停发题，核对已提交存档，在隔离环境验证重载和同步基线。',
  ].join('\n\n')+'\n';
}
