// A small manifest shared by the journal, clock and world. Only /growth/
// loads the interactive cases and the illustrated character.
export const growthPath='/growth/';
export const orderPath=id=>growthPath+'?order='+id+'#orders';
export const relicPath=id=>growthPath+'?relic='+id+'#relics';
export const commissions=[
  {id:'receipt',title:'找回漏掉的判分',label:'核对回执',topic:'bamboo',lab:'s1',guide:'/systems/1/',
    hint:'四份答案都交了，先按编号分清重复的回信和漏掉的判分。',
    tools:{ferry:'追踪选中的单号',lake:'对照零分与空白',bamboo:'并排核对重复回执'}},
  {id:'capacity',title:'把积压清到零',label:'分配显存',topic:'mill',lab:'s3',guide:'/systems/3/',
    hint:'调整同时开工的数量和送卷速度，在显存用完之前清空队列。',
    tools:{mill:'逐秒看送入和批完的数量',kiln:'拆开看每一笔显存开销'},
    alternatives:'通过百工坊考核、工程师路线的显存排查或独立挑战的多卡启动',
    realm:'mill',station:'memory',ticket:'memory'},
  {id:'release',title:'换版后断电了',label:'发布与恢复',topic:'tower',lab:'s6',guide:'/systems/6/',
    hint:'选定放行时刻，模拟断电，再根据完整存档找回下一道题。',
    tools:{gate:'并排核对两台机器的回执',tower:'比对存档文件和提交记录',peak:'回看已处理的题号'},
    alternatives:'通过归档塔考核、工程师路线的架构设计或独立挑战的存档恢复',
    realm:'tower',station:'design',ticket:'restore'},
].map((t,i)=>({...t,number:i+1,path:orderPath(t.id)}));
export const orderById=id=>commissions.find(t=>t.id===id);
export const orderForRelic=id=>commissions.find(t=>Object.hasOwn(t.tools,id));

export function orderPlan(saved,world){
  const rows=commissions.map((t,i)=>{
    const record=saved.orders?.[t.id];
    const prior=commissions[i-1];
    // A started order stays replayable for corrections after a separate map reset.
    const locked=!!(prior&&!record&&!saved.orders?.[prior.id]?.correct&&
      !world.passed.includes(t.realm)&&!saved.engineer?.[t.station]?.correct&&!saved.challenge?.[t.ticket]?.correct);
    const done=!!record?.correct,retry=record?.last===false;
    return {...t,prior,record,done,retry,locked,status:retry?'待订正':done?'已通过':locked?'待解锁':'可接取'};
  });
  const done=rows.filter(t=>t.done).length;
  const next=rows.find(t=>t.retry)||rows.find(t=>!t.done&&!t.locked);
  return {rows,done,next};
}
