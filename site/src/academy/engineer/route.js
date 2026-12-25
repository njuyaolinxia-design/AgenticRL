import brand from '../../../brand.cjs';
// This small manifest is shared by the world, syllabus, dashboard and daily
// scheduler. Keep the interactive simulators in the engineer page bundle.
export const routeUrl='/engineer/';
export const stationUrl=id=>routeUrl+'?station='+id;
export const stations=[
  {id:'duty',label:'故障值班',short:'值班',title:'答案算对了，为什么得零分？',
    realms:['lake','ferry','bamboo'],lab:'s2',guide:'/systems/2/',reading:'反馈与组批',practice:'/docs/frameworks/verl/intro/#try',exercise:'动手判一次分',terms:['verifier','reward'],
    hint:'留着原始回答，分别检查算术、格式和评分程序读到的数字。',issue:2150,
    bridge:'加法助手的算术看起来没问题，训练记录里却有零分。先找出分数是在哪一步变的。',proof:'找出一条被误判的回答，给出复测方案。'},
  {id:'memory',label:'显存排查',short:'显存',title:'显卡装不下，先改哪个参数？',
    realms:['kiln'],lab:'memory',guide:'/docs/advanced/memory/',reading:'显存账本',practice:'/missions/oom/',exercise:'换一张卡算容量',terms:['vram','oom','gradient'],
    hint:'先看出错时正在做什么，再算单次要处理多少词元。改完用相同输入复测。',issue:855,
    bridge:'修好判分，放大训练规模，程序却突然退出。先沿报错记录找到显存不够用的那一步。',proof:'定位报错阶段，选定单卡预算和验证方法。'},
  {id:'distributed',label:'分布式调优',short:'多卡',title:'四张卡一起训练，为什么还要等？',
    realms:['mill'],lab:'s4',guide:'/docs/advanced/parallel/',reading:'并行与通信',practice:'/docs/advanced/observability/',exercise:'学看真实时间线',terms:['gpu','batch','throughput'],
    hint:'每张卡先各自计算，再交换结果。找出最后算完的那张卡，别把等待时间重复加进去。',
    bridge:'一张卡能跑了。现在把一批答案交给四张卡一起学，有的很快做完，有的还在忙。',proof:'重新分配工作，再换网络条件验证耗时。'},
  {id:'async',label:'异步采样',short:'异步',title:'让模型提前答题，能多用上几组？',
    realms:['gate'],lab:'s3',guide:'/docs/advanced/async/',reading:'异步与版本差',practice:'/docs/frameworks/areal/intro/#async-admission',exercise:'对照 AReaL 和 verl 源码',terms:['rollout','async','staleness'],
    hint:'看每组真正用的是哪版模型，再数训练时还合格的组。分母用整段经过的时间。',
    bridge:'训练卡不再互相久等，却常常没题可学。让出答案和学答案同时进行，旧版本的答案就要单独检查。',proof:'比较不同并发量，算清真正用上的组数。'},
  {id:'design',label:'架构设计',short:'设计',title:'如果现在掉线，你的方案还能交付吗？',
    realms:['peak','tower'],lab:'s6',guide:'/docs/advanced/recovery/',reading:'中断与恢复',practice:'/missions/platform/',exercise:'先练一次平台分工',terms:['checkpoint','staleness','training'],
    hint:'先算每张卡，再算整轮。重启时只相信完整存档，核对下一批的编号和来源版本。',
    bridge:'现在由你负责整套系统。安排训练和生成的位置，模拟一次宕机，再向接班人解释怎样安全恢复。',proof:'交出一份经故障演练的设计书，说明恢复依据。'},
].map((item,i)=>({...item,topic:item.realms[0],number:i+1,path:stationUrl(item.id)}));

export const stationFor=realm=>stations.find(s=>s.realms.includes(realm));
export const stationById=id=>stations.find(s=>s.id===id);
export const issueLink=id=>'https://github.com/verl-project/verl/issues/'+id;
export const draftKey='arl.engineer.design.v1';
export function engineerProgress(saved){
  const rows=stations.map(s=>{
    const record=saved.engineer?.[s.id];
    const passed=!!record?.correct;
    const retry=record?.last===false;
    const status=retry?'待订正':passed?'已通过':'待练习';
    return {...s,record,passed,retry,status};
  });
  const next=rows.find(s=>s.retry)||rows.find(s=>!s.passed);
  const done=rows.filter(s=>s.passed).length;
  return {rows,next,done,started:rows.some(s=>s.record),complete:done===rows.length,
    path:next?.path||routeUrl+'#portfolio'};
}

export function logbook(plan,baseUrl){
  const lines=['# '+brand.siteName+' · RL Infra 工程实践记录','',
    '加法助手从故障定位到系统设计。公开工单仅用于分析，实验参数为教学条件，未测量真实集群。','',
    '曾通过 '+plan.done+' / '+plan.rows.length+' 站，待订正 '+plan.rows.filter(s=>s.retry).length+' 站。',''];
  for(const s of plan.rows){
    const r=s.record;
    lines.push('## '+s.number+' · '+s.label+' · '+s.status,'',s.title,'',
      '[练习]('+baseUrl+s.path+')'+(s.issue?' · [verl #'+s.issue+']('+issueLink(s.issue)+')':''),'');
    if(r){
      lines.push('通过 '+r.correct+' / '+r.attempts+' 次，首答'+(r.first?'通过':'有误')+'。');
      if(r.proof)lines.push('最近通过时的记录　'+r.proof);
      if(s.retry)lines.push('待订正　'+(r.message||s.hint));
    }else lines.push('待交付　'+s.proof);
    lines.push('');
  }
  lines.push('## 交给下一班的真机验证清单','',
    '- [ ] 固定源码提交、设备与网络拓扑、数据集、输入长度和并行配置。',
    '- [ ] 保存原始回答、解析结果和判分，检查格式变更有没有误奖。',
    '- [ ] 同一批长短样本复测，记录各卡峰值显存与失败数。',
    '- [ ] 对照各卡计算和通信时间线，报告有效组数、版本差、丢弃数及墙钟时间。',
    '- [ ] 记录故障时刻、完整存档、重放区间与重复更新检查。写清回滚条件。',
    '','[双卡实验]('+baseUrl+'/docs/advanced/capstone/)');
  return lines.join('\n')+'\n';
}
