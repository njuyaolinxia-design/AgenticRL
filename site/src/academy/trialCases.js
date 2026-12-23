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
      `小船原来估计走左边能得 ${old} 分。现在算出的目标是 ${goal} 分。把原来的估计往目标调一半，新估计是多少分？`,
      next,'分',
      `目标比原来的估计${goal>old?'高':'低'} ${Math.abs(goal-old)} 分。只调差距的一半，也就是${goal>old?'加':'减'} ${Math.abs(goal-old)/2} 分。新估值为 ${old} ${goal>old?'+':'−'} ${Math.abs(goal-old)/2} = ${next} 分。`,
      '/journey/3/#lab');
  },
  mill(pick){
    const excess=pick(1,6),duration=pick(2,6),rate=pick(3,9),start=rate+pick(1,8);
    const left=start+excess*duration-rate;
    return exercise(
      `原来有 ${start} 份答卷在排队。前 ${duration} 秒，每秒送来 ${rate+excess} 份。接着停送 1 秒。训练程序一直每秒取走 ${rate} 份。停送这一秒结束时，还剩几份？`,
      left,'份',
      `送卷时每秒多出 ${rate+excess} − ${rate} = ${excess} 份。算上原有的，停送前有 ${start} + ${duration} × ${excess} = ${left+rate} 份。最后一秒只取不送，剩 ${left+rate} − ${rate} = ${left} 份。`,
      '/systems/3/#lab');
  },
  kiln(pick){
    const page=pick(0,1)?8:16;
    const a=pick(1,3*page),b=pick(page+1,4*page);
    const first=Math.ceil(a/page),second=Math.ceil(b/page);
    const spare=(first+second)*page-a-b;
    return exercise(
      `一页缓存有 ${page} 格，每个词元占一格。两条回答分别有 ${a} 个和 ${b} 个词元，不能共用一页。每条只领够用的整页，这些页里一共空着几格？`,
      spare,'格',
      `第一条要 ${first} 页，空 ${first} × ${page} − ${a} = ${first*page-a} 格。第二条要 ${second} 页，空 ${second} × ${page} − ${b} = ${second*page-b} 格。一共空着 ${first*page-a} + ${second*page-b} = ${spare} 格。`,
      '/docs/advanced/inference/#lab');
  },
  gate(pick){
    const edge=pick(2,12),fresh=pick(1,8),old=pick(2,8),version=pick(7,21),limit=pick(1,4);
    const count=edge+fresh;
    return exercise(
      `模型已更新到第 ${version} 版，答卷最多允许落后 ${limit} 版。第 ${version-limit-1} 版写了 ${old} 份，第 ${version-limit} 版写了 ${edge} 份，第 ${version} 版写了 ${fresh} 份。一共能收几份？`,
      count,'份',
      `先算最早能收哪一版，${version} − ${limit} = ${version-limit}。第 ${version-limit-1} 版太早，要去掉它的 ${old} 份。剩下两批，共 ${edge} + ${fresh} = ${count} 份。`,
      '/systems/3/#lab');
  },
  lake(pick){
    const delta=pick(1,10),mean=delta+pick(1,8),offset=pick(1,mean);
    const a=mean+delta,b=mean-offset,c=mean+offset-delta;
    return exercise(
      `同一道题交了四份卷。A 卷得 ${a} 分，B 卷得 ${b} 分，C 卷得 ${c} 分，D 卷还没判完。只算已判完的卷，A 卷比平均分高几分？`,
      delta,'分',
      `D 卷还没有分数。按三份算平均分，(${a} + ${b} + ${c}) ÷ 3 = ${mean} 分。A 卷比平均分高 ${a} − ${mean} = ${delta} 分。如果训练要求四份齐全，仍要补判 D 卷。`,
      '/journey/5/#lab');
  },
  bamboo(pick){
    const first=pick(3,14),last=pick(2,12),tool=pick(4,18);
    const actions=first+last;
    return exercise(
      `一段对话共 ${actions+tool} 个文字片段（词元）。模型先写 ${first} 个来调用工具，工具回复 ${tool} 个，剩下的由模型续写。只给模型写的词元标 1，一共要标几个？`,
      actions,'个',
      `工具回复的 ${tool} 个位置标 0。模型先写了 ${first} 个，后来又写了 ${last} 个，合计 ${first} + ${last} = ${actions} 个位置标 1。这串标记叫掩码。`,
      '/systems/1/#lab');
  },
  tower(pick){
    const wanted=pick(6,14),done=pick(2,5),start=pick(0,wanted-1);
    const ids=Array.from({length:done},(_,i)=>(start+i)%wanted+1);
    const repeated=ids[pick(0,done-1)];
    ids.splice(pick(0,done),0,repeated);
    const missing=wanted-done;
    return exercise(
      `这一组应交 ${wanted} 份答卷。交卷成功的通知上写着这些卷号，${ids.join('、')}。同号代表同一份卷。重启后只重做没交的卷，要重做几份？`,
      missing,'份',
      `${repeated} 号出现两次，只能算一份。共确认交了 ${done} 份，还要重做 ${wanted} − ${done} = ${missing} 份。只看通知条数就会少安排一份。`,
      '/systems/6/#code');
  },
  peak(pick){
    const speed=pick(3,16),seconds=pick(4,12),stale=pick(4,18),failed=pick(2,9);
    const usable=speed*seconds,total=usable+stale+failed;
    return exercise(
      `${seconds} 秒内写了 ${total} 份答卷。其中 ${stale} 份已经过期，另有 ${failed} 份判分超时，剩下的都能用于训练。平均每秒有多少份可用？`,
      speed,'份/秒',
      `可用的有 ${total} − ${stale} − ${failed} = ${usable} 份。再除以所用时间，${usable} ÷ ${seconds} = ${speed} 份/秒。这就是有效吞吐量。`,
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
