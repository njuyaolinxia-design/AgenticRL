import {termQuestions} from '../termQuestions.js';
import {moduleQuiz} from '../moduleQuiz.js';
import {lessons} from '../lessons.js';
import {glossary} from '../glossary.js';
import {primers} from '../story/passport.js';
import {itinerary} from './advisor.js';

const starts={
  ferry:'划一桨时先别背术语。看见礁石，选择右转，最后得了 0 分。把这三件事按顺序念一遍，就是观察、动作、奖励。',
  mill:'想象你开了一间批卷铺。每秒来 6 张，只能批完 4 张，每秒就多积 2 张。先数谁在等谁，再想该给哪边加人。',
  kiln:'把显存想成一张桌子。模型是摊开的书，正在回答的问题还需要草稿纸。书没变，多接几道题，桌子也会放不下。',
  gate:'甲和乙同时收到新教材，甲第 2 秒换好，乙第 5 秒换好。要保证人人用新版，最早得等到第 5 秒。还要核对答卷上实际用的版本。',
  lake:'已经批完得 0 分，和还没收到分数，是两种情况。两份卷一份得 1 分，另一份没回信，这时还不知道两份的均分。',
  bamboo:'助手给计算器发了两个问题。回信可能先后颠倒，按调用编号认领，再分清哪段话是助手自己写的。',
  tower:'一组四份卷，断电前写出了三份。先核对哪些已提交、可以复用，再列补发清单。看见文件不等于它已完整保存。',
  peak:'十秒写完 80 份，其中 20 份没通过验收。真正能交付的是 60 份，每秒 6 份。比较两套方案时，记得统一用时范围。'
};
export function correction(task){
  const {id,group,record}=task;
  let q;
  if(group==='quizzes'&&/^j[1-6]\.[01]$/.test(id))q=lessons[Number(id[1])-1].questions[Number(id[3])];
  if(group==='terms')q=termQuestions[id];
  if(group==='modules')q=moduleQuiz[id.slice(1)];
  const chosen=q?.choices[record?.choice];
  const pick=chosen&&record.choice!==q.correct?'你上次选了「'+(chosen.text||chosen)+'」。':'';
  const reason=chosen?.reason||q?.feedback?.[record.choice]||q?.reason||q?.hint;
  return [q?.prompt||task.prompt,pick+(reason||record?.message||task.hint)].filter(Boolean).join('\n');
}
export function opening(a){
  const {row,why,focus}=a;
  const help=focus?.wrong||focus?.fixed||a.recall.includes(focus);
  const warm=row.id==='ferry'&&!a.saved.latest&&!a.story.progress?'我是砚舟。先陪你把小船划过河。':why;
  return {text:warm+'\n'+(help?correction(focus):starts[row.id]),
    title:focus?.wrong?'一起拆这道题':a.recall.includes(focus)?'今天该复习了':row.region.place+' · '+row.region.skill,
    link:help?focus.path:row.next?.path||row.chapter,label:help?'回原题试试':row.next?row.next.label+' · '+row.next.title:'回看这一章',
    realm:row.id};
}
export const promptFor=t=>{
  if(t?.group==='terms')return glossary[t.id]?.label;
  if(t?.group==='quizzes')return ['动作','第二关','估值','折扣','缺分','覆盖率'][Number(t.id[1])-1];
  if(t?.group==='modules')return t.title;
};
export function intent(text){
  const s=text.trim().replace(/[，。？！?！\s]/g,'');
  if(/^(你好|嗨|您好|师父好|师父你好|师父在吗|在吗|你是谁|你能做什么|hello|hi|谢谢|谢谢师父)$|怎么用这个|网站怎么|新手指南|第一次来|我该怎么开始/i.test(s))return 'help';
  if(/(出一|出个|出道|出两|帮我出|给我出|来一|来个|再来|换一|换个|给我一|给我来).*题|^出题|考考我|练一练|想做题|随堂练|测测我|出.*练习/.test(s))return 'exercise';
  if(/错题|薄弱|弱点|错在哪|错哪|哪.*错了|哪里错|怎么错|没掌握|我为什么.*错|做错了怎么办|我哪里不懂/.test(s))return 'mistake';
  if(/我.*(进度|成绩|掌握|水平|学到哪|学得|学了多少)|还差几|我.*(道印|法宝|通关)|学情/.test(s))return 'status';
  if(/安排|计划|修炼任务|怎么练|今天.*[学做练]|先学|下一步|接下来|该.*学什么|复习什么|怎么复习|如何复习|学习路线|(?:我有|只有).*分钟/.test(s))return 'plan';
  if(/(过关|闯关|第一关|本章|这一关|本关|这关|[怎如].*突破|出师|法宝怎么|怎么.*法宝)/.test(s))return 'chapter';
  return 'lesson';
}
export function special(type,a,minutes){
  const {row,errors,weak,why,world,story,today,completed}=a;
  if(type==='help')return {title:'我是砚舟，你的修炼师父',realm:row.id,
    text:'想听故事，就从问津渡划第一桨。遇到难词，直接问我，也可以带着具体数字来。比如「1、0、1、1 的平均分是多少？」\n想查漏补缺，试着问「我错在哪？」。我会翻你的手记，找一件今天能完成的事。',
    link:'/story/?chapter=ferry',label:'从问津渡开始',follow:['我错在哪？','今天怎么练？']};
  if(type==='mistake'){
    const t=a.focus?.wrong?a.focus:errors[0]||weak[0];
    if(!t)return {title:'目前没有待订正的错题',text:'只看已提交的练习。我还不能根据阅读记录判断你都掌握了。要不要先做一道'+row.region.place+'的随堂题？',
      link:'/progress/?view=fixed',label:'看已订正记录',realm:row.id};
    return {title:'错题 · '+t.title,realm:t.topic,text:'这项练习做了 '+t.record.attempts+' 次，答对 '+t.record.correct+' 次。\n'+correction(t),
      link:t.path,label:'回到这道题',focus:t};
  }
  if(type==='status'){
    const s=a.skills.find(r=>r.row.id===row.id);
    return {title:'手记里有这些证据',realm:row.id,text:'八境故事完成了 '+story.progress+'/40 步，拿到 '+world.relics.length+' 件法宝和 '+world.passed.length+' 枚道印。今日三课已完成 '+today.count+' 项。\n'+
      row.region.place+'的练习（不含突破考核）'+(s.seen?'有 '+s.seen+' 项做过，其中 '+s.first+' 项首答正确。':'还没有作答记录。')+'八境随堂练已有 '+completed.length+' 项最近答对，全站还有 '+weak.length+' 项待订正。',
      link:'/progress/#tutor',label:'打开手记'};
  }
  if(type==='plan'){
    const tasks=itinerary(a,minutes);
    return {title:'约 '+minutes+' 分钟 · '+row.region.place,realm:row.id,text:why+'\n'+tasks.map((t,i)=>(i+1)+'．'+t.label+' · '+t.title).join('\n'),
      link:tasks[0].path,label:'从第一项开始'};
  }
  return {title:row.region.place+' · '+row.name,realm:row.id,text:'这一章先做实验，再战灵兽、写回信、参加考核，最后交一份工程作业。\n'+
    (row.next?'现在先做「'+row.next.title+'」。'+row.next.detail+'\n'+primers[row.id][0]:'五步都做好了。'+(story.complete?'八章已结，接过工坊钥匙，试试独立接单。':'可以去下一章了。')),
    link:row.next?.path||story.path,label:row.next?'去做这一步':'接着读'};
}
