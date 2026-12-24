// Accept only explicit, bounded classroom inputs. Ambiguous word problems go
// back to the lesson rather than silently assigning meanings to extra numbers.
const fmt=n=>Number(n.toFixed(5)).toString();
const ratio=(n,d)=>Number.isInteger(n/d)?fmt(n/d):fmt(n/d)+(n/d===Number(fmt(n/d))?'':'（约数）');
function lesson(topic,realm,title,text,path,follow){
  return {topic,realm,title,text,path,follow:[follow,'换个例子']};
}

export function calculate(text){
  const s=text.normalize('NFKC').toLowerCase().replace(/[\s，、；]/g,m=>m.trim()?',':'').replace(/[−–]/g,'-');
  const nums=s.match(/-?\d*\.?\d+/g)||[];
  if(nums.length<2||nums.length>16||nums.some(n=>Math.abs(Number(n))>1000000||n.length>10))return;
  if(/平均|均值|均分|平均数/.test(s)){
    const pieces=s.match(/(?:-?\d+(?:\.\d+)?[,/]){1,15}-?\d+(?:\.\d+)?/);
    if(pieces&&!/[/%]/.test(s)&&!/(?:缺|没|超时|待判|未知|未判)/.test(s)&&pieces[0].split(',').length===nums.length){
      const values=nums.map(Number);
      const n=values.length,sum=values.reduce((t,x)=>t+x,0);
      return lesson('mean','lake','按你给的 '+n+' 个分数来算',
        '总分是 '+values.map(x=>x<0?'('+x+')':x).join(' + ')+' = '+fmt(sum)+'。\n平均分 = '+fmt(sum)+' ÷ '+n+' = '+ratio(sum,n)+'。第一份与均分相差 '+fmt(Math.abs(values[0]-sum/n))+'。如果有没判的卷子，先补齐再按整组算。',
        '/journey/5/#lab','均分怎么影响 GRPO？');
    }
  }
  if(/版本|落后|滞后|陈旧|差几版/.test(s)&&nums.length===2){
    const ids=Array.from(s.matchAll(/v(\d+)(?![\d.])/g),m=>Number(m[1]));
    if(ids.length===2){
      const [old,current]=ids.sort((a,b)=>a-b);
      return lesson('staleness','gate','先算版本相隔几步',
        'v'+current+' 和 v'+old+' 相隔 '+current+' − '+old+' = '+(current-old)+' 版。\n只有确认训练用 v'+current+'、作答用 v'+old+'，才能说这份答卷落后 '+(current-old)+' 版。能否接收还要看规定的上限。',
        '/systems/5/#lab','为什么策略会滞后？');
    }
  }
  if(/吞吐|每秒|有效产量/.test(s)&&!s.includes('-')){
    const time=s.match(/(?:用时|耗时|共用|用了|^|[,在])(?:共|了)?(\d+(?:\.\d+)?)秒/);
    const count=s.match(/(?:写完|完成|做完|生成|交了|交付|可用|有效)(?:了|共)?(\d+)(?:份|条|张)/);
    const rejected=s.match(/(?:退回|淘汰|剔除|不合格|无效)(?:了)?(\d+)(?:份|条|张)/);
    if(time&&count&&nums.length===(rejected?3:2)&&!(rejected&&/有效|可用/.test(count[0]))){
      const seconds=Number(time[1]),total=Number(count[1]),bad=Number(rejected?.[1]||0);
      if(seconds<=0||bad>total)return;
      return lesson('throughput','peak','先说清每秒交付了什么',
        (rejected?'剔除退回的 '+bad+' 份，还剩 '+total+' − '+bad+' = '+(total-bad)+' 份。':'按这 '+total+' 份都能用来算。')+
        '\n每秒有效份数 = '+(total-bad)+' ÷ '+seconds+' = '+ratio(total-bad,seconds)+'。比较时两轮都要从开工计到验收结束。',
        '/systems/4/#lab','为什么只看生成速度不够？');
    }
  }
  if(nums.length===3&&!s.includes('%')){
    const estimate=s.match(/(?:原来估计|旧值|原值|估值|原估计|原来|旧q值)(?:是|为|有|=)?(-?\d+(?:\.\d+)?)/);
    const target=s.match(/目标(?:值)?(?:是|为|=)?(-?\d+(?:\.\d+)?)/);
    const step=s.match(/学习率(?:是|为|=)?(\d+(?:\.\d+)?)/);
    if(estimate&&target&&step&&Number(step[1])<=1){
      const old=Number(estimate[1]),goal=Number(target[1]),lr=Number(step[1]),delta=(goal-old)*lr;
      return lesson('estimate','ferry','目标和更新量要分开',
        '目标减旧值，差 '+fmt(goal-old)+'。学习率为 '+lr+'，本次改变量是 '+fmt(delta)+'。\n新估计 = '+old+' + ('+fmt(delta)+') = '+fmt(old+delta)+'。',
        '/journey/3/#lab','学习率是什么？');
    }
  }
  if(nums.length===2&&!s.includes('-')&&!s.includes('%')){
    const size=s.match(/每页(?:能放|有|放|装|存)?(\d+)(?:个)?(?:词元|格|tokens?)/);
    const len=s.match(/(?:缓存|序列|长度|回答|总计|共|一共|^)(?:长度)?(?:是|有|为|了)?(\d+)(?:个)?(?:词元|tokens?)/);
    if(size&&len&&Number(size[1])>0){
      const page=Number(size[1]),n=Number(len[1]),pages=Math.ceil(n/page);
      return lesson('kv','kiln','一条序列要留几页',
        '按这一条序列独占缓存来算。'+n+' 个词元 ÷ 每页 '+page+' 个，向上取整，需要 '+pages+' 页。\n一共有 '+(pages*page)+' 个位置，空出 '+(pages*page-n)+' 个。多一条序列时，要分开算每条占几页。',
        '/docs/advanced/inference/#lab','KV Cache 为什么会占显存？');
    }
  }
}
