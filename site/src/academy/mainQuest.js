// A suggested route, never a lock. The existing marks are the only save.
// The first encounter checks one action. Its exam also needs the bridge lesson.
import {lessons} from './lessons.js';
import {labCatalog} from './labCatalog.js';
import {stages as systemStages} from './path.js';
import {regions,trialPath} from './world/regions.js';
import {projectProgress,handoffTask} from './verlProject/route.js';
import {engineerProgress} from './engineer/route.js';
import {challengeProgress} from './challenge/route.js';

const numbers='〇一二三四五六';
const equipment=['memory','hardware','parallel','inference'];
// Before meeting a guardian, practise the concept its questions depend on.
const practice={
  ferry:[], mill:['s1','s2','s3'], kiln:['s4',...equipment], gate:['s5'],
  lake:[], bamboo:[], tower:['s6'], peak:[],
};

export function lessonTarget(id,course,saved){
  const score=course.levels[id-1];
  const labDone=!!saved.labs['j'+id];
  const answer=saved.quizzes['j'+id+'.0'];
  // A correct answer with an empty scorecard is stale after a cross-tab reset.
  const quiz=score===1||(score===0&&!answer?.correct&&(labDone||!!answer));
  return {path:'/journey/'+id+'/'+(quiz?'#quiz':''),quiz,labDone};
}

function lessonTask(course,saved){
  const id=course.next;
  const {path,quiz,labDone}=lessonTarget(id,course,saved);
  const {title,scene}=lessons[id-1];
  const first=id===1&&!quiz;
  const oneLeft=course.levels[id-1]===1;
  const retry=quiz&&saved.quizzes['j'+id+'.'+Number(oneLeft)]?.last===false;
  const hint=retry?'上次没答对，换个思路再试':oneLeft?'还差一题就能点灯':
    labDone?'实验完成，答对两题点灯':'做实验，答对两题点灯';
  return {kind:'lesson',id,path,first,quiz,
    label:first?'强化学习 · 零基础起步':'第'+numbers[id]+'关 · '+scene,
    title:first?'帮小船避开礁石，看 AI 怎么做决定。':title,
    progress:'点灯 '+course.count+' / 6',hint,
    action:first?'从第一关开始':retry?'重试第 '+(oneLeft?2:1)+' 题':oneLeft?'继续答第 2 题':
      quiz?'去答两题':'前往第'+numbers[id]+'关'};
}

function encounter(region,saved,world){
  const {id,place,spirit,moves,reward}=region;
  const n=world.scores[id];
  if(n<moves.length){
    const retry=saved.battles[id+'.'+n]?.last===false;
    const inherited=world.inherited.includes(id);
    return {kind:'battle',id,region,path:'/world/?realm='+id+'&battle=1&move='+(n+1),
      label:place+' · '+(retry?'再试一招':n?'继续过招':'灵兽挑战'),
      title:spirit+' · '+moves[n],progress:'已破 '+n+' / '+moves.length+' 招',
      hint:inherited?'补练新招，保留旧印':'破完得'+reward,
      action:retry?'重试第 '+(n+1)+' 招':n?'继续第 '+(n+1)+' 招':'挑战'+spirit};
  }
  if(world.passed.includes(id))return null;
  const missed=[0,1,2,3,4].find(i=>saved.trials[id+'.'+i]?.last===false);
  const retry=missed!==undefined;
  return {kind:'trial',id,region,path:trialPath(id)+(retry?'&focus='+missed:''),
    label:place+' · 突破考核',title:retry?'先练上次失手的那一题。':'三题全对，取得'+place+'道印。',
    progress:'已获'+reward,hint:retry?'重考要连过三题':'两道选择，一道手算',
    action:retry?'从错题重考':'参加突破考核'};
}

function labTask(id,region){
  const lab=labCatalog.find(item=>item.id===id);
  const system=id.startsWith('s');
  const n=system?Number(id.slice(1)):equipment.indexOf(id);
  return {kind:'lab',id,region,path:system?lab.path.split('#')[0]:lab.path,title:lab.title,
    label:system?'系统实战 · '+systemStages[n-1][0]:'工程进阶 · 赤炉山',
    progress:system?'实验 '+n+' / 6':'实验 '+(n+1)+' / 4',
    hint:system?'跟着四份补丁做实验':'先在网页里试，不用显卡',
    action:system?'进入系统实战 '+n:'打开第 '+(n+1)+' 个实验'};
}

function engineering(saved){
  const project=projectProgress(saved);
  const stage=project.next;
  if(stage)return {kind:'project',id:stage.id,path:stage.path+'#workbench',label:'verl 综合实战',
    title:stage.title,progress:'已验收 '+project.done+' / '+project.rows.length+' 步',
    hint:stage.retry?'复查上次的判断':'跟师父做一次训练',action:stage.label};
  if(!project.handoff?.last)return {kind:'handoff',id:'verl',path:handoffTask.path,label:'verl · 独立交付',
    title:'用复测结果决定能不能发布。',progress:'四步已通过',hint:'交一份上线判断',action:'提交交接单'};
  const training=engineerProgress(saved);
  const station=training.next;
  if(station)return {kind:'engineer',id:station.id,path:station.path+'#task',label:'工程师路线 · '+station.label,
    title:station.title,progress:'已过 '+training.done+' / '+training.rows.length+' 站',
    hint:station.retry?'查证后再交一次':'先找证据，再做实验',action:'进入第 '+station.number+' 站'};
  const work=challengeProgress(saved);
  const ticket=work.next;
  if(ticket)return {kind:'challenge',id:ticket.id,path:ticket.path+'#board',label:'独立挑战 · '+ticket.label,
    title:ticket.title,progress:'已过 '+work.done+' / '+work.rows.length+' 单',
    hint:ticket.retry?'订正这份工单':ticket.mode,action:'处理第 '+ticket.number+' 单'};
  return {kind:'finish',id:'review',path:'/challenge/#review',label:'山河问道 · 主线完成',
    title:'从第一桨到最后一份故障工单。',progress:'八境已突破',hint:'四份工单已通过',
    action:'回看挑战记录'};
}

export function mainQuest({course,saved,world}){
  const ferry=encounter(regions[0],saved,world);
  if(course.next){
    const lesson=lessonTask(course,saved);
    // Never interrupt an unfinished quiz. Following the next lesson directly
    // defers the optional encounter until the system course.
    if(!lesson.quiz&&ferry){
      if(course.next===2&&ferry.kind==='battle')return ferry;
      if(course.next>=5&&ferry.kind==='trial')return ferry;
    }
    return lesson;
  }
  // Keep the direct transition to the first system lab for readers who
  // completed the six lessons before the guided encounters were added.
  if(!saved.labs.s1&&!world.scores.ferry)return labTask('s1',regions[1]);
  for(const region of regions){
    const lab=practice[region.id].find(id=>!saved.labs[id]);
    if(lab)return labTask(lab,region);
    const next=region.id==='ferry'?ferry:encounter(region,saved,world);
    if(next)return next;
  }
  return engineering(saved);
}
