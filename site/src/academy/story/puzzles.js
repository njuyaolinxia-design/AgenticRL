// Every letter uses a small deterministic set of workshop records.
// Card numbers start at 1. Variants use the zero-based journal index.
const note=(observed,acted,points,order)=>{
  const text=[observed,acted,'判分程序给了 '+points+' 分'];
  return {cards:order.map(i=>({text:text[i],role:i}))};
};
export const letters={
  ferry:[
    note('收到题目「17 加 51」','提交答案 68',1,[2,0,1]),
    note('读到「请修好加法函数」','把加号写成了减号',0,[1,2,0]),
    note('看见上次测试没有通过','重新提交修好的加法函数',1,[0,2,1]),
  ],
  mill:[
    {start:4,arrive:7,serve:5,seconds:3},
    {start:15,arrive:4,serve:6,seconds:4},
    {start:8,arrive:3,serve:6,seconds:4},
  ],
  kiln:[
    {card:24,model:12,reserve:3,per:2},
    {card:32,model:14,reserve:3,per:3},
    {card:16,model:8,reserve:2,per:2},
  ],
  gate:[
    {version:8,ready:[2,5]},
    {version:9,ready:[4,3]},
    {version:10,ready:[3,3]},
  ],
  lake:[
    {scores:[1,0,null,1],back:1},
    {scores:[null,1,1,0],back:0},
    {scores:[0,1,0,null],back:0},
  ],
  bamboo:[
    {calls:[[41,17,51],[43,11,57]],returns:[[43,68],[40,67],[41,68]]},
    {calls:[[57,30,19],[54,15,15]],returns:[[57,49],[54,30],[51,49]]},
    {calls:[[68,24,15],[69,30,9]],returns:[[67,39],[68,39],[69,39]]},
  ],
  tower:[
    {submitted:[1,4]},
    {submitted:[2]},
    {submitted:[1,2,3]},
  ],
  peak:[
    [{written:24,rejected:8,seconds:4},{written:18,rejected:3,seconds:3}],
    [{written:27,rejected:3,seconds:4},{written:32,rejected:7,seconds:5}],
    [{written:28,rejected:4,seconds:4},{written:32,rejected:4,seconds:4}],
  ],
};

export const hints={
  ferry:'标出记录来源',mill:'拆开每秒进出量',kiln:'分出显存占用',gate:'看两台状态',
  lake:'区分空白和零分',bamboo:'标记调用号',tower:'分开存稿和交卷',peak:'看有效答卷占比',
};
export const normalizeVariant=n=>Number.isInteger(n)&&n>=0&&n<3?n:0;
export function choose(id,list,n){
  if(list.includes(n))return list.filter(i=>i!==n);
  if(['ferry','bamboo','tower'].includes(id)){
    if(id==='bamboo'&&list.length===2)return list;
    return [...list,n];
  }
  return [n];
}
export function readNumber(raw,decimal=false){
  const s=String(raw).trim().normalize('NFKC');
  return (decimal?/^(?:\d{1,3}(?:\.\d{1,3})?|\.\d{1,3})$/:/^\d{1,3}$/).test(s)?Number(s):null;
}
export const versionsAt=(s,time)=>s.ready.map(t=>time>=t?s.version:s.version-1);
export const available=s=>s.card-s.model-s.reserve;
export const totalScores=s=>s.scores.reduce((sum,n)=>sum+(n??s.back),0);
export const usable=s=>s.written-s.rejected;
const waiting=message=>({ok:false,incomplete:true,message});
const retry=message=>({ok:false,message});
const pass=message=>({ok:true,message});

export function grade(id,variant,picks,raw){
  const s=letters[id][normalizeVariant(variant)];
  const count={ferry:3,mill:0,kiln:0,gate:6,lake:4,bamboo:3,tower:4,peak:2}[id];
  const needed={ferry:3,bamboo:2}[id]||1;
  if(new Set(picks).size!==picks.length||picks.some(i=>!Number.isInteger(i)||i<1||i>count))
    return waiting('请重新选择记录。');
  if(count&&(picks.length<needed||(id!=='tower'&&picks.length>needed)))
    return waiting({ferry:'按顺序点完三张便笺。',bamboo:'依次点两封回信。',tower:'先选有交卷记录的答卷。'}[id]||'先在记录中点选一项。');
  const num=readNumber(raw,id==='lake');
  if(!['ferry','bamboo','gate'].includes(id)&&num===null)return waiting(id==='lake'?'填入均分，可以写小数。':'请填一个非负整数。');

  const [first]=picks;
  switch(id){
    case 'ferry':{
      const records=picks.map(n=>s.cards[n-1]);
      if(records[0].role!==0)return retry('先找助手动手前收到的消息。它看见的题目或上一次的结果，才是这一步的观察。');
      if(records[1].role!==1)return retry('开头找对了。接着找助手主动做了什么，最后才是判分程序返回的奖励。');
      return pass('观察、动作、奖励依次是「'+records.map(x=>x.text).join('」「')+'」。得零分也有奖励记录。');
    }
    case 'mill':{
      const pending=Math.max(0,s.start+(s.arrive-s.serve)*s.seconds);
      if(num!==pending)return retry('先算一秒。队里原有的加上新到的，再减去能判完的。按这个次序每秒算一次，清空后最少剩零份。');
      return pass(s.start+' 份起步，每秒来 '+s.arrive+' 份，最多判 '+s.serve+' 份。'+s.seconds+' 秒后剩 '+pending+' 份。空闲时多出的判卷能力不能提前存下。');
    }
    case 'kiln':{
      const capacity=Math.floor(available(s)/s.per);
      if(num>capacity)return retry('你开的任务要 '+num*s.per+' GiB。总显存还要先扣掉模型和预留空间，不够一整份的余量不能再开一份。');
      if(num<capacity)return retry('还有余地。扣去模型、预留和已开的任务，看看剩下的显存还够几份。');
      return pass('模型和预留扣完，剩 '+available(s)+' GiB。每份要 '+s.per+' GiB，能同时开 '+num+' 份，还余 '+(available(s)%s.per)+' GiB。');
    }
    case 'gate':{
      const earliest=Math.max(...s.ready);
      if(first<earliest)return retry('第 '+first+' 秒，'+['甲','乙'].filter((_,i)=>s.ready[i]>first).join('、')+'还在用旧版。两台都装好了再放行。');
      if(first>earliest)return retry('两台都能用新版了，但还可以更早。回执到达的那一秒就能接单。');
      return pass('第 '+earliest+' 秒起，两台都能用 v'+s.version+'。一起放行看最后到的就绪回执。');
    }
    case 'lake':{
      if(s.scores[first-1]!==null)return retry('第 '+first+' 份已有 '+s.scores[first-1]+' 分。哪怕得零分也有回信。请找还没收到分数的那一份。');
      if(num!==totalScores(s)/4)return retry('缺的那份找对了。把补回来的分数和另三份相加，再除以四。');
      return pass('取回第 '+first+' 份的 '+s.back+' 分，四份合计 '+totalScores(s)+' 分，均分 '+num+'。补判也可能得零分，但得先核实。');
    }
    case 'bamboo':{
      const wrong=picks.findIndex((n,i)=>s.returns[n-1][0]!==s.calls[i][0]);
      if(wrong!==-1)return retry('第 '+(wrong+1)+' 次发出的调用号是 '+s.calls[wrong][0]+'，你配的回信号是 '+s.returns[picks[wrong]-1][0]+'。按号配，数值相同也不能混用。');
      return pass('按发出顺序配回 '+s.calls.map(x=>x[0]+' 号').join('、')+'。回信到达有先后，调用号才标明它属于哪一次请求。');
    }
    case 'tower':{
      if(picks.some(n=>!s.submitted.includes(n)))return retry('选进了只存过草稿的答卷。看提交记录那一行，没交卷的不能算完成。');
      if(picks.length<s.submitted.length)return retry('选中的都有交卷印，但还有漏掉的。把所有成功提交的答卷都点亮。');
      if(num!==4-picks.length)return retry('交卷印都找齐了。这组还没结束，用要收齐的四份减去成功提交的份数。');
      return pass('四份都有草稿，其中 '+picks.length+' 份已交卷。进行中的组还需补 '+num+' 份。这里仅能确定数量。');
    }
    case 'peak':{
      const rates=s.map(r=>usable(r)/r.seconds);
      if(rates[first-1]!==Math.max(...rates))return retry('先把两条线各自被退回的答卷扣掉，再各自除以用时。只看总数，可能选到每秒交得更少的那条。');
      const r=s[first-1];
      if(num!==rates[first-1])return retry('线路选对了。用写完的份数减去退回数，再除以这条线从开始到交付的总秒数。');
      return pass('第 '+first+' 条线可用 '+usable(r)+' 份，花 '+r.seconds+' 秒，每秒交付 '+num+' 份。比较时用同一套题和相同的验收条件。');
    }
    default:throw Error('Unknown reply '+id);
  }
}
