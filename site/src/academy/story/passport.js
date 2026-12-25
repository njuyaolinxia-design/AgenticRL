import brand from '../../../brand.cjs';
import {byId} from '../world/regions.js';

export const handover=(plan,world,base)=>{
  const lines=['# '+brand.siteName+' · 八境来信','',
    '师承砚舟　'+plan.done+' / 8 章　'+plan.progress+' / 40 步　'+world.level,
    plan.complete?'八章已结，接过工坊钥匙。':'下回去'+plan.next.region.place+'，'+plan.next.next.title+'。',
    '记录来自这台设备的教学练习。八境道印、回信和工程验收各有依据。',''];
  for(const row of plan.rows){
    lines.push('## '+row.number+' · ['+row.region.place+']('+base+row.chapter+')　'+row.done+' / 5','');
    for(const step of row.steps){
      const link=step.locked?row.chapter:step.path;
      lines.push('- ['+(step.done?'x':' ')+'] ['+step.title+']('+base+link+')'+(step.retry?' · 待订正':''));
    }
    if(row.record?.proof)lines.push('','我的回信　'+row.record.proof);
    if(row.delivery?.proof)lines.push('','工程验收　'+row.delivery.proof);
    lines.push('');
  }
  lines.push('随身法宝　'+(byId(world.equipped)?.reward||'未佩戴'),
    '','[修炼手记]('+base+'/progress/#story) · [独立接单]('+base+'/challenge/)');
  return lines.join('\n').replace(/[\uD800-\uDFFF]/gu,'�')+'\n';
};

// Short, optional preparation. Do not silently turn an extra lesson into a gate.
export const primers={
  ferry:['船号、趟数和步号要一起核对。把估计往目标调整一半，例如从 2 往 6 走一半，就到 4。晚一步的奖励按题目给出的比例折算。',
    ['把消息配对','/journey/2/#lab'],['更新估计','/journey/3/#lab'],['晚一步得分','/journey/4/#lab']],
  mill:['先数开工前等着的，再逐秒加上新来的、减去实际批完的。批完的数量不能多于手上的卷子。',
    ['队列和版本差','/systems/3/#lab']],
  kiln:['模型、临时结果都占显存。若每条请求独占整页，最后一页只用一格也要给它留一整页。',
    ['缓存分页','/docs/advanced/inference/#lab'],['分摊显存','/docs/advanced/parallel/#lab']],
  gate:['计划上线、实际就绪和真正作答是三个时刻。等两边都能接单，再查每份答案究竟用了哪一版。',
    ['两台一起换版','/systems/5/#lab']],
  lake:['先看哪些答卷收到了判分。只有分数齐了，才能按整组的总分和份数算平均，再用每份分数减去平均。',
    ['缺分实验','/journey/5/#lab'],['判断覆盖率','/journey/6/#lab']],
  bamboo:['回信先后顺序会变，要认调用编号。程序重启后，外部服务已经写入的记录可能还在，重试前先核实。',
    ['调用与回信','/systems/1/#lab'],['查外部回执','/docs/advanced/sandbox/#receipts']],
  tower:['先确认哪一批完成了提交，再查这一批的回执。看见一个文件，只能证明写过东西，还需要知道它能否用于恢复。',
    ['中断后补发','/systems/6/#lab']],
  peak:['把能用的答案数除以整段用时。比较两套方案时用同一批题、同样的计时范围，记下慢的那次结果。',
    ['分配算力','/systems/4/#lab'],['先读时间线','/docs/advanced/observability/']],
};
