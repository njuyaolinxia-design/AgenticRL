// Keep the source excerpts and experiment code out of the map and home bundles.
export const challengeUrl='/challenge/';
export const ticketPath=id=>challengeUrl+'?case='+id;
export const tickets=[
  {id:'signal',label:'评分异常',short:'判分',title:'同一批答案，得分变了',realms:['lake','ferry'],lab:'s2',guide:'/engineer/?station=duty',
    hint:'把原始回答、程序读出的内容和最终得分放在一起。',mode:'带流程',question:'先从工单找两条证据，再看同一批答案怎样被判分。'},
  {id:'memory',label:'多卡启动',short:'多卡',title:'六张卡都在，训练却启动不了',realms:['mill','kiln'],lab:'parallel',guide:'/engineer/?station=distributed',
    hint:'先把题数、每题回答数、卡数分开记。',mode:'少提示',question:'设备和数据都有限，怎样让这次训练正常开始？'},
  {id:'stream',label:'权重同步',short:'同步',title:'训练停在权重同步',realms:['gate','bamboo'],lab:'s5',guide:'/engineer/?station=async',
    hint:'看谁在等待，找出一个能排除其他解释的对照。',mode:'先写假设',question:'先提出可以验证的猜想，再用一次实验区分两种原因。'},
  {id:'restore',label:'存档恢复',short:'恢复',title:'重启后又从头开始',realms:['tower','peak'],lab:'s6',guide:'/engineer/?station=design',
    hint:'把写入、查找和真正恢复三个时刻分开看。',mode:'独立交付',question:'把实验结果交给下一班，说明什么情况下必须回滚。'},
].map((t,i)=>({...t,number:i+1,path:ticketPath(t.id),topic:t.realms[0]}));

export const ticketById=id=>tickets.find(t=>t.id===id);
export const ticketFor=realm=>tickets.find(t=>t.realms.includes(realm));
export const draftName=id=>'arl.incident.v1.'+id;

export function challengeProgress(saved){
  const rows=tickets.map(t=>{
    const record=saved.challenge?.[t.id];
    const passed=!!record?.correct,solo=!!record?.solo,retry=record?.last===false;
    return {...t,record,passed,retry,solo,status:retry?'待订正':solo?'独立通过':passed?'已通过':'待接单'};
  });
  const count=key=>rows.filter(t=>t[key]).length;
  const next=rows.find(s=>s.retry)||rows.find(s=>!s.passed);
  const repeat=rows.find(s=>!s.solo);
  return {rows,next,repeat,done:count('passed'),solo:count('solo'),started:rows.some(s=>s.record),
    path:next?.path||repeat?.path||challengeUrl+'#review'};
}
