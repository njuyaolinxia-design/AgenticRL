import {topics,defaults} from './notebook.js';

const strip=s=>s.normalize('NFKC').toLowerCase().replace(/\bvs\b/g,'对比').replace(/[\s._·-]+/g,'');
const aliases=[...topics.values()].flatMap(t=>
  [...new Set(t.words.map(strip).filter(Boolean))].map(word=>({word,t})));
function find(q){
  const hits=[];
  for(const {word,t} of aliases){
    let index=q.indexOf(word);
    // The first DP in “FSDP 和 DP” is inside FSDP. Find the standalone match.
    while(index>=0&&((/^[a-z]/.test(word)&&/[a-z]/.test(q[index-1]||''))||
      (/[a-z]$/.test(word)&&/[a-z]/.test(q[index+word.length]||'')))){
      index=q.indexOf(word,index+1);
    }
    if(index<0)continue;
    hits.push({t,index,end:index+word.length,score:word.length});
  }
  const clean=[];
  for(const h of hits.sort((a,b)=>b.score-a.score)){
    if(!clean.some(k=>k.t===h.t||k.index<=h.index&&k.end>=h.end))clean.push(h);
  }
  return clean;
}
const cases=[
  ['syncstall',/(同步|换版).*(卡住|不动|卡死|死锁|挂了)/],
  ['restart',/(重启|恢复).*(从零|从头|第0步)/],
  ['oom',/爆显存|显存.{0,6}(爆|满|不够|不足|装不下|炸了|溢出)/],
  ['timeout',/(超时|缺失|漏判|缺分).*(grpo|均|填|奖励|分数|零|0|判)|(判卷|判分|评分|奖励|grpo|得分|b卷).*(超时|漏判|缺失)/],
  ['score',/(答对|算对|判分|格式).*(0分|零分|被扣|给0|错了)/],
  ['replay',/(轨迹|交卷|采样|草稿).*(存了|重启|重跑|重做|重发|补发)/],
  ['publish',/权重同步|同步权重|发布模型|换版权重/],
  ['trajectory',/青舟|朱舟|[12一二]号船|两艘船|两条船/],
  ['reward',/(得分|奖励|绕行|绕开|躲开).{0,8}(零|0)/],
  ['staleness',/版本差|策略滞后|策略陈旧|落后几版/],
  ['profile',/训练.{0,12}(慢|瓶颈)|速度慢/],
  ['incident',/verl.*(故障|出错|报错|排障|工单)/],
  ['source',/verl.*(源码|调用链|代码)/],
];
// Strip only conversational filler. A new unknown subject must not silently
// inherit the previous topic merely because the question begins with 为什么.
const filler=/请问|师父|老师|给我|帮我|能不能|能否|会|能|可以|请|这个|那个|还是|再来|再|具体|更|一点|一下|点|一遍|简单|说说|讲|说|给|帮|个|换|用|来|我|了|也|啊|呢|吧|吗|嘛|那|这|还|的|一|[?？。！!，,]/g;
const followWords=/讲个例子|给个例子|能再说一遍|讲讲|再说一遍|我说的那个|那个呢|如果|假如|说一遍|怎么理解|详细解释|再来个|例子讲|具体点|再说说|打个比方|比喻|数字例子|用数字|换成|简单说|讲简单点|换个说法|换种说法|没懂|没听懂|没看懂|不明白|不理解|没明白|听不懂|看不懂|为什么|为啥|怎么会|这样|举个例子|举例|例子|换个|换一个|再深入|深入|工程上|实战里|大白话|通俗|怎么计算|怎么算|算一算|手算|公式|怎么做|讲讲这关|这关怎么过|什么意思|啥意思|继续|再讲讲|然后呢|怎么回事|换种说法|具体|原理|解释|明白了|不懂|换个说法|如何算|如何计算|说人话|展开|不太懂|举个数字|再来一个/g;
const examples=/例子|举例|场景|打个比方|比喻|演示|演练/;
const numbers=/怎么算|怎么计算|算一|算给|算算|手算|数字|计算过程|公式|举个数|如何算|怎么得出/;
const easier=/说一遍|讲简单点|不懂|没听懂|没看懂|不太懂|换种说法|说人话|不明白|没懂|听不懂|看不懂|不理解|没明白|通俗|简单点|大白话|从头讲|小白/;
const deeper=/深入|进阶|工程上|源码里|实现细节|技术细节|实际怎么|实战里/;
const why=/为什么|为啥|怎么会|原因|原理|凭什么/;
const compare=/区别|差别|不同|一样吗|区分|分清|关系|比较一下|对比|vs|啥联系/;
const other={
  rate:'discount',pg:'gradient',dp:'fsdp',vllm:'sglang',reward:'return',policy:'action',action:'observation',observation:'action',agent:'env',trajectory:'rollout',
  grpo:'ppo',ppo:'grpo',training:'inference',inference:'training',vram:'gpu',kv:'vram',async:'staleness',
};
const whyPrompt='为什么会这样？',samplePrompt='换个例子',deepPrompt='再深入点',simplePrompt='还是没懂，讲简单点';
function menu(t,mode){
  const alt=topics.get(other[t.id]);
  if(mode==='deep')return [simplePrompt,samplePrompt];
  if(mode==='example')return [whyPrompt,deepPrompt];
  return [samplePrompt,alt?'和'+alt.title+'有什么区别？':deepPrompt];
}
const connections={
  'grpo+ppo':'两者都可以用概率比和裁剪。课内的 PPO 用价值估计辅助计算优势，GRPO 则比较同一道题的多份回答。',
  'reward+return':'一桨得几分是即时奖励。从这一步到结束，各步奖励按折扣加起来才是回报。',
  'rollout+trajectory':'采样是让模型试一次的过程，轨迹是沿途留下的记录。',
  'discount+rate':'先用折扣算出目标，再用学习率决定向目标迈多大一步。',
  'action+policy':'策略说遇到这类情况会怎样选。动作是这一次实际选了什么。',
  'dp+fsdp':'两者都能分头做题。普通数据并行常保留整份模型状态，完全分片让多张卡分担存储。',
  'inference+training':'推理先产出答案，训练用反馈调整参数。只有一份聊天回复，还不能证明模型发生了更新。',
  'sglang+vllm':'都能用于生成。课程重点对照两者的前缀匹配方式，快慢还需用同一批请求实测。',
};
function pair(a,b,q){
  const bridge=connections[[a.id,b.id].sort().join('+')];
  const parts=[a,b].map(t=>t.title+'　'+(examples.test(q)||numbers.test(q)?t.example:deeper.test(q)?t.deep:why.test(q)?t.why:t.easy));
  const text=[bridge,...parts].filter(Boolean).join('\n');
  return {topic:a.id+'+'+b.id,realm:a.realm,title:a.title+'与'+b.title,text,path:a.path,follow:['单独讲讲'+a.title,'单独讲讲'+b.title]};
}
export function answer(text,{realm='ferry',level=1,topic='',turn=0}={}){
  const q=strip(typeof text==='string'?text.slice(0,512):'');
  const home=topics.get(Object.hasOwn(defaults,realm)?defaults[realm]:'reward');
  const [prev,second]=String(topic).split('+').map(id=>topics.get(id));
  const hits=find(q);
  const isCompare=compare.test(q);
  if(isCompare&&hits.length>1){
    const [a,b]=hits.slice(0,2).sort((a,b)=>a.index-b.index);
    return pair(a.t,b.t,q);
  }
  let t=hits[0]?.t;
  if(isCompare&&t&&prev&&t!==prev&&/^(那|这|它|个|上述|这个|上一个|刚才的|请问|那个)*(和|跟|比起|与|对比)/.test(q))return pair(prev,t,q);
  const cue=cases.find(([,pattern])=>pattern.test(q));
  if(cue)t=topics.get(cue[0]);
  const residual=q.replace(followWords,'');
  const prompt=residual!==q&&!residual.replace(filler,'');
  const condition=/^(那|这)?(如果|假如|要是)/.test(q);
  if(!t&&prev&&condition&&/^(那|这)?(如果|假如|要是).{0,18}(多|少|全|都|换|一半|[0-9]|没有|又|更|变|不同|相同|同时|一样|晚|早|快|慢)/.test(q))t=prev;
  if(!t&&prompt&&q.length<48){
    if(prev&&second)return pair(prev,second,q);
    t=prev||home;
  }
  if(!t)return {topic:'',realm:home.realm,title:'我还没找到对应的讲解',unknown:true,
    text:'这句话我在站内教材里还没对上。可以说出卡在哪一关、哪个词，或者补一句你看到的现象。\n也可以先查术语表，或从下面的问题试起。',
    path:'/glossary/',follow:[home.words[0]+'怎么理解？','强化学习是什么？']};
  const mode=condition||examples.test(q)||numbers.test(q)?'example':easier.test(q)?'simple':deeper.test(q)?'deep':why.test(q)?'why':level>=3?'deep':level===2?'example':'start';
  const {id,title,path,easy,why:reason,example,alternate,deep}=t;
  const lines={
    start:[easy,alternate||reason],
    simple:[alternate||easy,example],
    example:[example,turn%2&&!numbers.test(q)?alternate||reason:easy],
    deep:[easy,deep,example],
    why:[reason,example,level>=3?deep:''],
  };
  if(condition){
    const note=/全对|都对|分数一样|全是0|相同/.test(q)&&['grpo','advantage','timeout','mean'].includes(id)
      ?'若每份都判完且分数完全相同，每份减去全组均值都得到 0，这次组内比较就没有高低之分。'
      :'换条件时先只改一项。拿课内的例子作参照，看看哪一步要重算。';
    lines.example=[note,example];
  }
  return {topic:id,realm:t.realm,title,text:[...new Set(lines[mode].filter(Boolean))].join('\n'),path,follow:menu(t,mode)};
}
