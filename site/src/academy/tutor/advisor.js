import {journal} from '../journal.js';
import {cultivation} from '../cultivation.js';
import {storyPlan,chapterById} from '../story/route.js';
import {courseById,practiceLink} from './catalog.js';

export const keyOf=t=>t.group+'.'+t.id;
const same=(t,id)=>t.topic===id;
const difficulty=(row,records,errors)=>{
  const retry=errors.find(t=>t.group==='drills');
  if(retry)return retry.level;
  if(errors.length)return 1;
  const cleared=n=>records[row.id+'.'+n]?.last;
  if(cleared(3)||cleared(2)||row.complete)return 3;
  if(cleared(1)||row.steps[3].done||row.steps[4].done)return 2;
  return 1;
};

// A requested mistake or chapter takes precedence over a site-wide suggestion.
// New recommendations use evidence, never the most recently viewed page.
export function advise({saved,course,world},day,params=new URLSearchParams()){
  const data=journal(saved,course,world);
  const training=cultivation(data,saved,world,day);
  const story=storyPlan(saved,world);
  const {weak,due,upcoming,today,fixed}=training;
  const tasks=Object.values(data.byGroup).flat().concat(weak.filter(t=>t.group==='trials'),fixed.filter(t=>t.group==='trials'));
  const requested=tasks.find(t=>keyOf(t)===params.get('focus')&&!t.locked);
  const exercise=courseById(params.get('exercise'));
  const pinned=exercise?.topic||requested?.topic||chapterById(params.get('realm'))?.id;
  const realm=pinned||weak[0]?.topic||due[0]?.topic||story.next?.id||training.next.topic;
  const row=story.rows.find(c=>c.id===realm)||story.rows[0];
  const matches=t=>same(t,row.id);
  const errors=weak.filter(matches);
  const recall=due.filter(t=>!t.wrong&&matches(t));
  const focus=requested||errors[0]||recall[0];
  const completed=data.byGroup.drills.filter(t=>t.done);
  const level=exercise?.level||difficulty(row,saved.drills,errors);
  const practice=courseById(row.id+'.'+level);
  const skills=story.rows.map(c=>{
    const samples=tasks.filter(t=>same(t,c.id)&&t.record?.attempts&&t.group!=='trials');
    return {row:c,seen:samples.length,first:samples.filter(t=>t.record.first).length,
      misses:weak.filter(t=>same(t,c.id)).length,due:due.filter(t=>!t.wrong&&same(t,c.id)).length};
  });
  const why=focus?.wrong?'「'+focus.title+'」答错过 '+(focus.record.attempts-focus.record.correct)+' 次，先弄清哪一步出了岔子。':
    focus?.fixed?'这道题已经订正。换个情境，看看能不能自己讲清楚。':
    focus&&recall.some(t=>keyOf(t)===keyOf(focus))?'「'+focus.title+'」到了复习日。今天先回想，再验证。':
    row.complete?'本章五步都已完成。试着把同一个办法用到工程里。':
    row.done?'这一章你已完成 '+row.done+' 步。接下来练「'+row.next.title+'」。':
    '这一章还没开始。先试一小步，看看「'+row.region.skill+'」是怎么回事。';
  return {saved,world,training,story,weak,upcoming,errors,recall,today,completed,skills,focus,level,exercise,practice,row,why};
}

// Plans are short queues, not an additional completion counter. Once an
// exercise is cleared, the underlying record removes it from the queue.
export function itinerary(a,minutes=15){
  const {row,errors,focus,training,recall,practice,story,world}=a;
  const list=[];
  const add=(label,title,path,exercise)=>{
    if(path&&!list.some(t=>t.path===path))list.push({label,title,path,exercise});
  };
  const addTask=(label,t)=>add(label,t.title,t.path,t.group==='drills'?t.id:null);
  const next=row.next;
  const primary=focus?.wrong?focus:errors[0];
  if(primary)addTask('订正',primary);
  if(recall.length)addTask('温故',recall[0]);
  if(next&&!primary&&!recall.length)add(next.label,next.title,next.path);
  if(!a.saved.drills[practice.id]?.last||!a.today.know||row.complete)
    add('随堂练',practice.title,practiceLink(practice.id),practice.id);
  if(next)add(next.label,next.title,next.path);
  for(const t of errors.slice(1))addTask('订正',t);
  if(row.complete&&story.next)add('下一章',story.next.region.place+' · '+story.next.name,story.next.chapter);
  if(story.complete)add('接单','独立处理一次故障','/challenge/');
  for(const goal of training.goals.filter(t=>!t.done&&t.task.topic===row.id)){
    if(goal.key==='lab'&&next?.key==='lab'&&goal.task.id===row.lab)continue;
    if(goal.key==='battle'&&next?.key==='battle')continue;
    addTask('今日'+goal.stamp,goal.task);
  }
  if(row.steps[0].done&&!a.today.lab)add('复现',row.exercise.title,row.steps[0].path);
  if(world.relics.includes(row.id)&&!row.record?.last)add('用法宝',row.name,row.path);
  if(row.complete)add('追问','回看本章工程方案',row.work.path);
  if(!row.complete&&next?.key!=='lab'&&!row.steps[0].done)add('动手',row.exercise.title,row.steps[0].path);
  if(list.length<3)add('延伸',row.region.link[0],row.region.link[1]);
  for(const t of training.due)addTask(t.wrong?'订正':'复习',t);
  for(const g of training.goals.filter(t=>!t.done&&t.task.topic!==row.id))addTask('今日'+g.stamp,g.task);
  return list.slice(0,minutes<=5?1:minutes<25?3:5);
}
