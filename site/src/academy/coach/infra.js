import {kvMiB,modelGB} from '../budget.js';

// Every permitted setting is a useful observation. A budget overrun, a full
// page or moving the sliders out of order is not a wrong answer.
const fmt=(n,places=3)=>Number(n.toFixed(places));
const result='[data-aim="result"]';
const choice=(label,n)=>'[aria-label="'+label+'"] button:nth-child('+n+')';
const slider=label=>'input[aria-label="'+label+'"]';

const checks={
  memory:{
    prompt:'换一张 40 GB 的卡。参数、梯度和优化器等固定开销共 46 GB。只减少激活值，能放下吗？',
    choices:['能，把激活值减到 6 GB','不能，固定开销就已超出','能，只留一条训练样本'],
    correct:1,
    why:'哪怕暂时不算激活值，46 GB 也比 40 GB 多 6 GB。还要设法减小或分摊固定开销。',
  },
  hardware:{
    prompt:'假设每秒最多算 100 次，能搬 10 字节。每字节要算 20 次，只把带宽翻倍，每秒最多算几次？',
    choices:['100 次','200 次','400 次'],
    correct:0,
    why:'原来的带宽就能供给 10 × 20 = 200 次运算。计算单元每秒只能做 100 次，多搬数据也没法再快。',
  },
  parallel:{
    prompt:'换成 4 卡。权重和梯度各 8 GB，优化器与主权重共 48 GB。ZeRO-1 下每张卡要留多少空间给这三笔？',
    choices:['16 GB','64 GB','28 GB'],
    correct:2,
    why:'每张卡都要留 8 GB 权重和 8 GB 梯度，最后一笔四卡平分。8 + 8 + 48 ÷ 4 = 28 GB。',
  },
  inference:{
    prompt:'换成每页 8 格，每条请求独占自己的页。两条请求各写了 17 个词元，一共空着多少格？',
    choices:['7 格','14 格','2 格'],
    correct:1,
    why:'每条都得用 3 页，共 24 格，空 24 − 17 = 7 格。两条合计空 14 格。',
  },
};

function memory(s,pending){
  const {training,requests,tokens,activations,total,limit,requestMiB,capacity,fixed}=s;
  const over=total>capacity;
  const seen=(training?'训练给激活值留了 '+activations+' GB':'推理同时答 '+requests+' 条，每条缓存 '+tokens+' 个词元')+
    '。合计 '+fmt(total,2)+' GB，'+(over?'超出':'还剩')+' '+fmt(Math.abs(total-capacity),2)+' GB。';
  const lesson='推理时每条缓存占 '+requestMiB+' MiB，最多同时答 '+limit+' 条。训练时光是参数、梯度和优化器等就要 '+fixed+' GB，已经超过 '+capacity+' GB。';
  if(!pending.length)return {seen,lesson,key:'done',target:training?'.ml-breakdown':choice('选择工作',2),
    ask:'为什么只减少训练样本还不够？',
    clue:'先把会随样本数变化的激活值从总账里拿掉。',
    action:training?'把账本前三笔相加，和单卡预算比一比。':'点「训练」，看看账本前三笔加起来有多大。'};
  if(training)return {seen,lesson,key:'inference',target:choice('选择工作',1),
    ask:'训练超出了预算。换成只让模型答题，会省下哪些开销？',
    clue:'推理时不用保存梯度和优化器状态，每条请求还要留出缓存。',
    action:'点「推理」，再看还能加几条请求。'};
  if(!pending.includes(0))return {seen,lesson,key:'training',target:choice('选择工作',2),
    ask:'你已试过推理超出预算。让模型开始学习，账单会多哪几笔？',
    clue:'训练要记住如何调整参数。留意梯度、优化器和主权重。',
    action:'点「训练」，对照合计和前三笔开销。'};
  const boundary=over?limit:limit+1;
  return {seen,lesson,key:over?'within':'over',target:choice('试探显存边界',over?1:2),
    ask:over?'先退到刚好放得下的条数，能省出多少空间？':'多来几条请求，会先把哪一笔撑大？',
    clue:'每多一条，KV 缓存多占 '+requestMiB+' MiB，参数大小不变。先找还能放下的最多条数，再加一条。',
    action:'点账本底部的「试 '+boundary+' 条」，看看合计是否超过 '+capacity+' GB。'};
}

function hardware({i,b,speed},pending){
  const boundary=320000/b;
  const compute=i*b>320000;
  const equal=i*b===320000;
  const seen='每字节算 '+i+' 次，带宽 '+b+' GB/s，理论上限 '+fmt(speed)+' TFLOP/s。'+
    (compute?'先碰到计算上限。':equal?'两个上限恰好相等。':'先碰到带宽上限。');
  const lesson='当前分界点是每字节 '+fmt(boundary)+' 次。低于它，显卡要等数据。高于它，计算先到顶，每秒最多算 320 万亿次。';
  if(!pending.length)return {seen,lesson,key:'done',target:result,
    ask:'带宽不变，速度到哪里就不再变了？',
    clue:'先看每秒搬来的数据够算几次，再和计算上限比较。两者取较小值。',
    action:'对照结果里的分界点和理论上限。'};
  if(boundary>=400)return {seen,lesson,key:'bandwidth',target:slider('显存带宽'),
    ask:'第一个滑块拉到头也只能打平。改哪项能让计算先到顶？',
    clue:'带宽越大，每秒送来的数据越多，计算单元就越少等数据。',
    action:'把「显存带宽」调到 1600 GB/s，分界点会降到每字节 200 次。'};
  return {seen,lesson,key:compute?'below':'intensity',target:slider('每字节做几次浮点运算'),
    ask:compute?'回到分界点以下，理论速度还会保持吗？':equal?'刚好打平。再多算一次，速度还会变吗？':'每次搬来的数据多用几次，速度会一直增加吗？',
    clue:'每字节运算次数乘以每秒能搬的字节数，就是带宽能供给的运算量。试着让它超过计算上限。',
    action:'把「每字节做几次浮点运算」调到 '+(compute?1:Math.floor(boundary)+1)+'，观察结果。'};
}

function parallel({n,p,stage,x},pending){
  const copy=modelGB(7,8,0),shard=modelGB(7,8,1);
  const strategy=stage?'ZeRO-'+stage:'完全复制';
  const seen=p+'B 模型，'+n+' 卡，'+strategy+'。单卡三笔共 '+fmt(x.total)+' GB，其中优化器和主权重占 '+fmt(x.optimizer)+' GB。';
  const lesson='7B 模型用 8 卡，从完全复制切到 ZeRO-1，优化器和主权重从每卡 '+copy.optimizer+' 降到 '+shard.optimizer+' GB。权重和梯度仍各占 '+copy.weights+' GB，合计从 '+copy.total+' 降到 '+shard.total+' GB。';
  if(!pending.length)return {seen,lesson,key:'done',target:result,
    ask:'ZeRO-1 省下的空间来自哪一笔？',
    clue:'只分摊优化器和主权重，权重与梯度仍各留一份。',
    action:'看结果最后一笔，再和完全复制比较。'};
  if(p!==7)return {seen,lesson,key:'size',target:slider('参数量'),
    ask:'模型大小也变了，还能单独看出分片的效果吗？',
    clue:'先固定同一个模型，再比较不同的分工方式。',
    action:'把「参数量」调回 7 B，也就是 70 亿个参数。'};
  if(n!==8)return {seen,lesson,key:'cards',target:choice('数据并行组内的卡数',4),
    ask:n===1?'只有一张卡，谁来分摊开销？':'换了卡数，每卡分到的份额也变了。怎样公平比较？',
    clue:'两次都用同样多的卡，只改变分片范围。',
    action:'在「数据并行组内的卡数」中点「8 卡」。'};
  // Either order earns credit. After a day change the target may already
  // be selected, in which case switch away before repeating it.
  const copyNext=stage===1||(stage!==0&&pending.includes(0));
  return {seen,lesson,key:copyNext?'copy':'shard',target:choice('分片范围',copyNext?1:2),
    ask:copyNext?'如果每张卡都放全套，单卡合计会是多少？':'让八张卡分担最后一笔，前两笔会跟着变小吗？',
    clue:copyNext?'完全复制时，每张卡都有完整的权重、梯度、优化器和主权重。':'ZeRO-1 只把优化器和主权重平分，每张卡负责八分之一。',
    action:copyNext?'点「完全复制」，记下每张卡最后一笔的大小。':'点「ZeRO-1」，看看哪一笔变小了。'};
}

function inference({n,t,h,block,x},pending){
  const spare=x.allocated-t;
  const seen=n+' 条请求，每条 '+t+' 个词元，'+h+' 个 KV 头。每条占 '+x.allocated/block+' 页，末页还空 '+spare+' 格。';
  const next=kvMiB(n,2049,h,block);
  const lesson='每条从 2048 加到 2049 个词元，都要开第 129 页。新页只写 1 格，空 15 格。按当前设置，'+n+' 条请求的空位共占 '+fmt(next.waste)+' MiB。';
  if(!pending.length)return {seen,lesson,key:'done',target:'.kv-last',
    ask:'只多写一个词元，为什么缓存占用会跳一截？',
    clue:'按整页预留空间，最后一页没填满的格子也占显存。',
    action:'对照末页的实心格和空位数。'};
  const full=t===2048;
  return {seen,lesson,key:full?'extra':'baseline',target:choice('比较分页边界',full?2:1),
    ask:full?'第 128 页正好写满。再写一个词元，放在哪里？':'想看到跨页的瞬间，怎样先让最后一页正好写满？',
    clue:'一页 '+block+' 格。2048 个词元刚好填满 128 页，每条请求都单独分页。',
    action:full?'点「多 1 个词元（2049）」，数一数第 129 页还空几格。':'点「回到 2048」，看看第 128 页用了几格。'};
}

const guides={memory,hardware,parallel,inference};
export function infraGuide(id,state,pending){
  return {...guides[id](state,pending),wrong:false,check:checks[id]};
}
