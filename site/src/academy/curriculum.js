import {domains} from './domains.js';
import {regions,trialPath} from './world/regions.js';
import {lessons} from './lessons.js';
import {labCatalog} from './labCatalog.js';
import {missions} from './missions.js';

// One primary home per concept. The many-to-many reading links on a region
// are useful for exploration, but would count the same achievement twice.
export const modules=domains.flatMap(d=>d.modules);
export const syllabus=[
  {id:'ferry',label:'认识强化学习',modules:[2,4,5],lab:'j1',
    goal:'从划船到修代码，分清 AI 看到了什么、做了什么、得了几分。',
    handoff:'给每次尝试编个号。让 AI 为同一个加法函数写四份补丁，下一境就能按编号找回各自的测试结果。',
    proof:'拿到两次交错的对话，能把动作和结果配回原来那次尝试。',
    work:lessons.flatMap(({id})=>['j'+id,'q'+id]).concat('crossing')},
  {id:'mill',label:'训练流水线',modules:[6,7,8],lab:'s3',
    goal:'把四份补丁和分数配好对，找出训练队列越排越长的原因。',
    handoff:'训练要等判分，判分要等代码生成。记下每步耗时，再去赤炉山判断该给哪一步加显卡。',
    proof:'能找出错配的分数，算出每秒积压几份，选出能消掉积压的方案。',
    work:['s1','s2','s3'],mission:'queue'},
  {id:'kiln',label:'算力与显存',modules:[1,10,11,12],lab:'memory',
    goal:'想让四份补丁同时生成，先算一张显卡能不能装下。',
    handoff:'多张卡可以分摊工作，但每张卡用的模型可能不同。给这轮训练的结果标上版本号，去云枢关发布。',
    proof:'能区分装不下、算得慢和搬数据太慢，说清增加并发的代价。',
    work:['python','memory','hardware','compute','parallel','inference','s4'],mission:'oom'},
  {id:'gate',label:'发布新模型',modules:[13,14],lab:'s5',
    goal:'两台机器换模型有先有后。判断何时能让新版开始接单。',
    handoff:'每份补丁都要带上生成它的模型版本。到明镜湖时，再检查这批分数还适不适合拿来训练。',
    proof:'能读懂两台机器的回执，隔离旧版本的输出，解释何时放行。',
    work:['s5'],mission:'weights'},
  {id:'lake',label:'算法与评估',modules:[3,9,15],lab:'j5',
    goal:'同题四份补丁，哪份做得更好？如果有一份没判完，能算平均分吗？',
    handoff:'分数来自测试。要弄清一次超时究竟有没有执行，去竹隐林查工具调用的回执。',
    proof:'能区分零分和缺分，解释组内比较、版本落后怎样影响一次更新。',
    work:['math'],mission:'grpo'},
  {id:'bamboo',label:'工具与沙箱',modules:[16,17,18],lab:'s2',
    goal:'测试超时了。检查外部记录，决定重新执行、取回结果，还是停下来核对。',
    handoff:'把操作编号、测试回执和补丁一起保存。即使下一境的训练在半路中断，也能核对哪一步真的完成了。',
    proof:'能识别重复执行和漏判，改一处评分相关代码，再用用例检查改动。',
    work:['receipts'],mission:'verl'},
  {id:'tower',label:'性能与恢复',modules:[19,20],lab:'s6',
    goal:'训练突然中断。把耗时和提交记录放在一起，判断四份补丁里哪些要重跑。',
    handoff:'带上恢复前后的耗时、重跑数量和有效结果数，去问道峰算清这次改动有没有节省资源。',
    proof:'能区分写下文件与提交成功，列出最小补跑清单并验证没有重复。',
    work:['s6'],mission:'recovery'},
  {id:'peak',label:'平台与复现',modules:[21,22],lab:'s4',
    goal:'把前七境的记录放在一起，选出在预算内能稳定产出有效补丁的方案。',
    handoff:'换一道没见过的题，再从问津渡记录一次尝试。固定模型和题集，只改一个条件，看结论能否重现。',
    proof:'能交出一份可复查的方案，写清基线、成本、有效吞吐、故障处理和回滚条件。',
    work:[],mission:'platform'},
];
export const stationOf=n=>syllabus.find(s=>s.modules.includes(n));
export const concept=n=>modules.find(m=>m.id===n);
export const routeTo=id=>'/map/?realm='+id;

// An ordered set keeps shared prerequisites once, ahead of their dependants.
export function prerequisites(n){
  const required=new Set();
  function add(id){
    if(required.has(id))return;
    concept(id).needs.forEach(add);
    required.add(id);
  }
  concept(n).needs.forEach(add);
  return syllabus.flatMap(s=>s.modules).filter(id=>required.has(id));
}

export const foundations=[
  ['python','逐行读代码','找出错配的工具回信，算出掩码长度。','/foundations/#python'],
  ['math','概率与裁剪','换一组概率，独立算出更新受到的限制。','/foundations/#math'],
  ['memory','算力与带宽','检查数组边界，算出硬件的速度上限。','/foundations/#memory'],
  ['receipts','回执排障','从乱序记录中找到漏判、重送和冲突。','/docs/advanced/sandbox/#receipts'],
];
export const dimensions={lamps:'入门通关',labs:'互动实验',modules:'知识自测',evidence:'实操验收',trials:'突破考核'};

export function curriculum(saved,course,world){
  const checks=Object.fromEntries(modules.map(({id,title})=>{
    const last=saved.modules?.['m'+id]?.last;
    return [id,{kind:'modules',key:'m'+id,title,done:last===true,retry:last===false,
      path:'/map/#'+(last===false?'test':'m')+id}];
  }));
  const evidence=([key,title,,path])=>({kind:'evidence',key,title,path,done:!!saved.evidence[key]});
  function exercise(key){
    const lesson=lessons.find(l=>'q'+l.id===key);
    if(lesson)return {kind:'lamps',key,title:'第 '+lesson.id+' 关 · '+lesson.title,
      path:'/journey/'+lesson.id+'/#quiz',done:course.levels[lesson.id-1]===2};
    const lab=labCatalog.find(l=>l.id===key);
    if(!lab)return evidence(foundations.find(([id])=>id===(key==='compute'?'memory':key)));
    return {kind:'labs',key,title:lab.title,path:lab.path,done:!!saved.labs[key]};
  }
  const items=syllabus.map((s,i)=>{
    const region=regions[i];
    const {id,place,moves}=region;
    const mission=missions.find(m=>m.id===s.mission);
    const earned=world.passed.includes(id);
    const score=world.scores[id];
    const unlocked=score===moves.length;
    const steps=[...s.work.map(exercise),...s.modules.map(n=>checks[n])];
    if(mission)steps.push(evidence([mission.id,mission.title,null,mission.path]));
    steps.push({kind:'trials',key:id,done:earned,
      title:unlocked?place+' · 突破考核':'挑战'+region.spirit+' · 已破 '+score+'/'+moves.length+' 招',
      path:unlocked?trialPath(id):'/world/?realm='+id+'&battle=1&move='+(score+1)});
    const retry=steps.find(x=>x.retry);
    const first=retry||steps.find(x=>!x.done);
    const intro=first?.kind==='labs'&&/^[js]/.test(first.key);
    const next=first?{...first,...(intro?{path:first.path.split('#')[0],title:(first.key[0]==='j'?'入门':'系统实战')+'第 '+first.key.slice(1)+' 课 · '+first.title}:{})}:null;
    return {...s,region,place,steps,next,number:i+1,done:steps.filter(x=>x.done).length,
      total:steps.length,status:!next?'done':retry?'retry':'open'};
  });
  const recommended=items.find(s=>s.status==='retry')||items.find(s=>s.next);
  if(recommended?.status==='open')recommended.status='current';
  const steps=items.flatMap(s=>s.steps);
  const counts=Object.entries(dimensions).map(([kind,label])=>{
    const part=steps.filter(x=>x.kind===kind);
    return {kind,label,done:part.filter(x=>x.done).length,total:part.length};
  });
  return {items,checks,counts,recommended,done:steps.filter(x=>x.done).length,
    total:steps.length,retries:steps.filter(x=>x.retry),complete:items.filter(s=>!s.next).length};
}
