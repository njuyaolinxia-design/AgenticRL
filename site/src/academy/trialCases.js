import {trialQuestions} from './trialQuestions.js';

// Keep the original four journal keys. Only the numbers in exercise 4 change.
export const calculationIndex=4;
export const trialSize=3;

// A small integer stored alongside the result reproduces the prompt in the
// journal. Draw successive parameters from its digits in the given ranges.
function numbers(variant){
  let n=Number.isInteger(variant)&&variant>=0&&variant<1e6?variant:0;
  return (min,max)=>{
    const range=max-min+1;
    const value=min+n%range;
    n=Math.floor(n/range);
    return value;
  };
}
function exercise(prompt,correct,unit,reason,guide){
  return {prompt,correct,unit,reason,guide};
}

const calculations={
  ferry(pick){
    const target=2*pick(0,9);
    const old=2*pick(1,10);
    const goal=target===old?target+2:target;
    const next=(old+goal)/2;
    return exercise(
      `送药小船上次给「走水路」估了 ${old} 分。这次更新的目标是 ${goal} 分。只向目标移动差距的一半，新估值是多少分？`,
      next,'分',
      `目标比旧估值${goal>old?'高':'低'} ${Math.abs(goal-old)} 分。这次只${goal>old?'加':'减'}一半，新估值是 ${old} ${goal>old?'+':'−'} ${Math.abs(goal-old)/2} = ${next} 分。`,
      '/journey/3/#lab');
  },
  mill(pick){
    const excess=pick(1,6),duration=pick(2,6),rate=pick(3,9),start=rate+pick(1,8);
    const left=start+excess*duration-rate;
    return exercise(
      `队里原有 ${start} 份答卷。前 ${duration} 秒每秒送入 ${rate+excess} 份，接着停送 1 秒。训练端始终每秒取走 ${rate} 份。停送这秒结束时还剩多少份？`,
      left,'份',
      `每秒多出 ${rate+excess} − ${rate} = ${excess} 份。停送时仍会取走 ${rate} 份，最后剩 ${start} + ${duration} × ${excess} − ${rate} = ${left} 份。`,
      '/systems/3/#lab');
  },
  kiln(pick){
    const page=pick(0,1)?8:16;
    const a=pick(1,3*page),b=pick(page+1,4*page);
    const first=Math.ceil(a/page),second=Math.ceil(b/page);
    const spare=(first+second)*page-a-b;
    return exercise(
      `每页存 ${page} 个词元。两个请求分别缓存 ${a} 和 ${b} 个词元，互不共用页面。分配刚好够用的整页后，一共空出多少格？`,
      spare,'格',
      `第一条需要 ${first} 页，空 ${first*page-a} 格。第二条需要 ${second} 页，空 ${second*page-b} 格。末页的空位不能互借，合计 ${first*page-a} + ${second*page-b} = ${spare} 格。`,
      '/docs/advanced/inference/#lab');
  },
  gate(pick){
    const edge=pick(2,12),fresh=pick(1,8),old=pick(2,8),version=pick(7,21),limit=pick(1,4);
    const count=edge+fresh;
    return exercise(
      `训练端取卷时已是 v${version}，只收最多落后 ${limit} 版的卷。回执有 v${version-limit-1} 的 ${old} 份、v${version-limit} 的 ${edge} 份、v${version} 的 ${fresh} 份。能收多少份？`,
      count,'份',
      `最早能收 v${version-limit}（${version} − ${limit} = ${version-limit}）。v${version-limit-1} 已落后 ${limit+1} 版，舍去这批，留下 ${edge} + ${fresh} = ${count} 份。`,
      '/systems/3/#lab');
  },
  lake(pick){
    const delta=pick(1,10),mean=delta+pick(1,8),offset=pick(1,mean);
    const a=mean+delta,b=mean-offset,c=mean+offset-delta;
    return exercise(
      `同一道题，甲、乙、丙分别得 ${a}、${b}、${c} 分，丁判分超时。只为比较，按已判定的答卷求均分。甲比这个均分高多少分？`,
      delta,'分',
      `丁还没有分数。先按三份算均分，(${a} + ${b} + ${c}) ÷ 3 = ${mean}。甲高 ${a} − ${mean} = ${delta} 分。若训练要求四卷齐全，仍要补判丁。`,
      '/journey/5/#lab');
  },
  bamboo(pick){
    const first=pick(3,14),last=pick(2,12),tool=pick(4,18);
    const actions=first+last;
    return exercise(
      `一段回答共 ${actions+tool} 个词元。模型先写 ${first} 个来请求工具，工具返回 ${tool} 个，余下的都是模型续写的。只为模型自己写的部分计分，掩码里有几个 1？`,
      actions,'个',
      `工具返回保留在上下文里，这 ${tool} 个位置标 0。请求和续写都算动作，一共 ${actions+tool} − ${tool} = ${actions} 个位置标 1。`,
      '/systems/1/#lab');
  },
  tower(pick){
    const wanted=pick(6,14),done=pick(2,5),start=pick(0,wanted-1);
    const ids=Array.from({length:done},(_,i)=>(start+i)%wanted+1);
    const repeated=ids[pick(0,done-1)];
    ids.splice(pick(0,done),0,repeated);
    const missing=wanted-done;
    return exercise(
      `整组仍在进行，应交 ${wanted} 份。完成回执上的答卷编号依次为 ${ids.join('、')}。同号是同一份卷的重复回执。重启后要补发多少份？`,
      missing,'份',
      `${repeated} 号出现两次，只能算一份。确认完成 ${done} 份，还需补发 ${wanted} − ${done} = ${missing} 份。回执总行数会把工作量算多。`,
      '/systems/6/#code');
  },
  peak(pick){
    const speed=pick(3,16),seconds=pick(4,12),stale=pick(4,18),failed=pick(2,9);
    const usable=speed*seconds,total=usable+stale+failed;
    return exercise(
      `用 ${seconds} 秒生成 ${total} 份答卷，其中 ${stale} 份过期，另有 ${failed} 份判分超时，剩下的都能训练。平均每秒有多少份可用？`,
      speed,'份/秒',
      `可用的有 ${total} − ${stale} − ${failed} = ${usable} 份。有效吞吐量是 ${usable} ÷ ${seconds} = ${speed} 份/秒。只数生成量会高估速度。`,
      '/docs/advanced/async/');
  },
};

export function trialBank(id,variant){
  return [...trialQuestions[id],calculations[id](numbers(variant))];
}

function shuffle(items,random){
  for(let i=items.length-1;i>0;i--){
    const j=Math.floor(random()*(i+1));
    [items[i],items[j]]=[items[j],items[i]];
  }
  return items;
}

// Keep record IDs stable while changing the displayed order of A/B/C.
// A focused retry starts with the same skill. The calculation always gets
// a new answer, even when a learner comes back through a journal link.
export function drawTrial(id,{focus,missed=[],previous,random=Math.random}={}){
  const indices=trialQuestions[id].map((_,i)=>i);
  const pinned=indices.filter(i=>i===focus);
  const pool=shuffle(indices.filter(i=>i!==focus),random);
  const retry=pool.filter(i=>missed.includes(i));
  const others=pool.filter(i=>!missed.includes(i));
  const choices=pinned.concat(retry,others).slice(0,trialSize-1);
  const deck=focus===calculationIndex?[calculationIndex,...choices]:[...choices,calculationIndex];
  let variant=Math.floor(random()*1e6);
  if(Number.isInteger(previous)){
    const last=calculations[id](numbers(previous)).correct;
    // Each template varies within a few consecutive seed values.
    while(calculations[id](numbers(variant)).correct===last)variant=(variant+1)%1e6;
  }
  const bank=trialBank(id,variant);
  for(const i of choices){
    const q=bank[i];
    const order=shuffle(q.choices.map((_,i)=>i),random);
    bank[i]={...q,choices:order.map(i=>q.choices[i]),correct:order.indexOf(q.correct)};
  }
  return {bank,deck,variant,step:0,answers:[],result:null};
}

export function readTrialValue(raw){
  if(typeof raw!=='string')return null;
  const value=raw.trim().replace(/[０-９]/g,c=>String.fromCharCode(c.charCodeAt(0)-0xfee0));
  return /^[0-9]{1,4}$/.test(value)?Number(value):null;
}
