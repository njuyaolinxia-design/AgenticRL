// Compact route shared with the home page, journal and lab results. The
// animated portrait, dialogue script and exercises live only on /story/.
import {regions,trialPath} from '../world/regions.js';
import {labCatalog} from '../labCatalog.js';
import {orderById,orderPlan} from '../growth/route.js';
import {stationById} from '../engineer/route.js';
import {stages} from '../verlProject/route.js';

export const storyPath='/story/';
export const chapterPath=id=>storyPath+'?chapter='+id;
export const letterPath=id=>chapterPath(id)+'#reply';
const lessons={
  ferry:['j1','串起第一桨','orders','receipt','一张答卷可能送来两封回信。把编号和得分一起看，才能还原发生过的事。'],
  mill:['s3','算清队尾','engineer','distributed','把显卡想成几位同时开工的师傅。所有人都要等最后一个做完，才能一起交换结果。'],
  kiln:['memory','留够空间','orders','capacity','同时开的工位越多，处理越快，占的显存也越多。记得留出备用空间。'],
  gate:['s5','选定放行时刻','engineer','async','模型每学一轮，版本就会变。提前答好的卷子，有些会因版本落后而用不上。'],
  lake:['j5','补判后算均值','engineer','duty','判分要先从回答里读出数字，再比较对错。两个环节都要查。'],
  bamboo:['s1','把回信还给原主','project','source','按调用编号追踪加法助手。工具的回信和助手写下的答案要分开记。'],
  tower:['s6','列出补发清单','orders','release','断电后，先找到最后一次完整提交，再算下一道题的编号。'],
  peak:['s4','比较有效产量','engineer','design','把生成答案和训练模型分给两台机器。换一组条件再重启一次，检查原来的方案是否仍然可行。'],
};
function withMentor(path,id){
  const [base,hash]=path.split('#');
  return base+(base.includes('?')?'&':'?')+'mentor='+id+(hash?'#'+hash:'');
}
export const chapters=regions.map((region,i)=>{
  const {id,place}=region;
  const [lab,name,group,key,hint]=lessons[id];
  const exercise=labCatalog.find(t=>t.id===lab);
  const task=group==='orders'?orderById(key):group==='engineer'?stationById(key):stages.find(s=>s.id===key);
  const anchor={orders:'#orders',engineer:'#task',project:'#workbench'}[group];
  return {id,number:i+1,region,topic:id,lab,exercise,title:place+' · '+name,name,hint,
    path:letterPath(id),guide:exercise.path,chapter:chapterPath(id),
    work:{group,key,title:task.title,path:withMentor(task.path+anchor,id)}};
});
export const chapterById=id=>chapters.find(t=>t.id===id);

// Completion is derived, never minted by a visit or a dialogue choice. A
// correction is independent of a previously earned pass, just as for a seal.
export function storyPlan(saved,world){
  const orders=orderPlan(saved,world).rows;
  const rows=chapters.map(c=>{
    const {id,region,exercise,work}=c;
    const won=world.scores[id]===region.moves.length;
    const record=saved.letters?.[id];
    const delivery=saved[work.group]?.[work.key];
    const lock=work.group==='orders'&&orders.find(o=>o.id===work.key).locked;
    const steps=[
      {key:'lab',label:'做实验',title:exercise.title,done:!!saved.labs?.[c.lab],
        path:withMentor(exercise.path,id),detail:exercise.goal},
      {key:'battle',label:'战灵兽',title:'挑战'+region.spirit,done:won,
        path:withMentor('/world/?realm='+id,id),
        detail:'已破 '+world.scores[id]+'/'+region.moves.length+' 招。'+(won?'已获':'通关获得')+region.reward+'。'},
      {key:'reply',label:'写回信',title:c.name,done:!!record?.correct,retry:record?.last===false,
        path:c.path,detail:record?.message||record?.proof||'用工坊的新例子，试试能不能独立判断。'},
      {key:'trial',label:'得道印',title:region.place+'突破考核',done:world.passed.includes(id),
        locked:!won,path:withMentor(trialPath(id),id),
        detail:won?'三题全对得道印。最高 '+world.trials[id].best+'/3 题。':'先破完本境全部招式。'},
      {key:'work',label:'交实战',title:work.title,done:!!delivery?.correct,retry:delivery?.last===false,
        locked:lock,path:work.path,detail:delivery?.message||delivery?.proof||(lock?'先完成上一份委托，或通过对应考核。':c.hint)},
    ];
    const done=steps.filter(s=>s.done).length;
    const complete=done===steps.length;
    const retry=steps.find(s=>s.retry);
    const next=retry||steps.find(s=>!s.done&&!s.locked)||steps.find(s=>!s.done);
    return {...c,record,delivery,steps,done,complete,retry,next,
      started:!!(done||world.scores[id]||record||delivery)};
  });
  const done=rows.filter(c=>c.complete).length;
  const replies=rows.filter(c=>c.record?.correct).length;
  const next=rows.find(c=>c.retry)||rows.find(c=>!c.complete);
  const complete=done===rows.length;
  return {rows,done,replies,complete,next,total:rows.length,
    progress:rows.reduce((sum,c)=>sum+c.done,0),path:next?.chapter||storyPath+'#ending'};
}
export function afterChapter(plan,row){
  return plan.rows.slice(row.number).find(c=>c.next)||plan.rows.find(c=>c.id!==row.id&&c.next);
}
