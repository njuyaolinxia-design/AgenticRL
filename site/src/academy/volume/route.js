import {roomPath} from '../roomRoute.js';
import {regions} from '../world/regions.js';

// These exercises supplement the existing 64 steps. Clearing one must never
// award a world seal or change a previous course score.
const units=[
  ['看懂两桨的训练记录','/journey/1/','先向右绕礁，再把船舵移回中间，对准渡口。'],
  ['修好一批回执','/systems/2/','把实收编号和应收名单逐一对照。'],
  ['找出并发上限','/docs/advanced/inference/','每条请求单独向上取整，再算总空间。'],
  ['截住旧版本','/systems/5/','第 3 批在第二次更新后出发，看实际作答的版本。'],
  ['让小船学会选路','/journey/3/','固定试题，对比训练前后的选择概率。'],
  ['找回消失的回信','/docs/advanced/sandbox/','问清执行端是否已写入，再决定是否重试。'],
  ['从可靠快照续训','/systems/6/','完整、校验通过且已提交，三个条件缺一不可。'],
  ['做一次公平测速','/systems/4/','固定输入与输出，比较相同工作量的中位耗时。'],
];
export const boatPath=id=>id==='audit'?'/volume/?realm=audit#lesson':roomPath(id,'lab');
export const stops=regions.map(({id,place,skill:label},i)=>{
  const [title,guide,hint]=units[i];
  return {id,place,topic:id,label,title,guide,hint,path:boatPath(id)};
});
export const audit={id:'audit',topic:'peak',title:'独立验收 · 训练系统交接',guide:boatPath('peak'),
  path:'/volume/?realm=audit#lesson',hint:'先查编号与版本，再看恢复位置、有效吞吐和质量。'};
export const activities=[...stops,audit];
export const isBoat=id=>activities.some(row=>row.id===id);
export function boatPlan(saved){
  const rows=activities.map(row=>({...row,record:saved.voyages?.[row.id]}));
  const passed=rows.filter(r=>r.record?.last);
  const done=passed.filter(r=>r.id!=='audit').length;
  const next=rows.find(r=>r.record?.last===false)||rows.find(r=>!r.record?.last);
  return {rows,next,done,complete:!next,exam:!!rows.at(-1).record?.last,
    cpu:!!saved.evidence?.boatcpu,code:!!saved.evidence?.boatcode,
    path:next?.path||(saved.evidence?.boatcode?'/volume/#handoff':'/volume/#workshop')};
}
