// A separate practicum. Neither reading it nor passing a stage gives a world seal.
export const projectUrl='/projects/verl/';
export const projectPath=id=>projectUrl+'?stage='+id;
export const stages=[
  {id:'source',label:'读源码',title:'找到工具的回信',topic:'ferry',lab:'s1',
   realms:['ferry','bamboo'],hint:'跟着 17 + 51 走一遍，分清工具给出的数字和模型交出的答案。',
   proof:'认出任务、工具调用、回信和参数更新的源码位置。',guide:'/docs/frameworks/verl/intro/'},
  {id:'repair',label:'查故障',title:'找回消失的第 2 份',topic:'tower',lab:'s6',
   realms:['mill','tower'],hint:'收到 16 行，为什么只有 15 次不同的尝试？先按编号找重，再查原始回执。',
   proof:'查出重复与缺失的编号，取回原回信，恢复 16 份独立记录。',guide:'/docs/advanced/sandbox/#receipts'},
  {id:'speed',label:'测性能',title:'判定提速是否值得',topic:'kiln',lab:'s4',
   realms:['kiln','gate'],hint:'先固定题量、模型和计时范围，再算每秒完成多少次尝试。提速后还要看质量。',
   proof:'选出耗时最多的阶段，算出吞吐，决定保留或回滚。',guide:'/docs/advanced/observability/'},
  {id:'build',label:'搭系统',title:'存档、续跑与评估',topic:'peak',lab:'j5',
   realms:['lake','peak'],hint:'让模型同题试两次，按最终答案给分，存下第三步再继续训练。',
   proof:'核对断点续跑与连续训练的结果，并用留出的题目复测。',guide:'/missions/grpo/'},
].map((s,i)=>({...s,number:i+1,path:projectPath(s.id)}));
export const handoffTask={
  id:'verl',title:'verl · 独立交付',path:projectUrl+'#handoff',guide:projectPath('source')+'#workbench',
  topic:'bamboo',lab:'s1',hint:'对照词元预算、工具回信和复测结果，决定是否试行。',
};
export const canDeliver=state=>stages.every(s=>state.project?.[s.id]?.correct>0);
export const guidanceLabels=['未看提示','看过思路','看过操作'];
export const stageFor=realm=>stages.find(s=>s.realms.includes(realm));
export function projectProgress(saved){
  const rows=stages.map(s=>{
    const record=saved.project?.[s.id];
    return {...s,record,advice:saved.practicum?.[s.id],passed:!!record?.correct,retry:record?.last===false};
  });
  const done=rows.filter(r=>r.passed).length;
  const next=rows.find(r=>r.retry)||rows.find(r=>!r.passed);
  return {rows,done,next,handoff:saved.handoffs?.verl,started:rows.some(r=>r.record),complete:done===rows.length,
    path:next?.path||projectUrl+'#delivery',cpu:!!saved.evidence?.paircpu};
}
