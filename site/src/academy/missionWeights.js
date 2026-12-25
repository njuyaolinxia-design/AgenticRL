import brand from '../../brand.cjs';
// A test request runs on each machine at the same instant. Its receipt
// describes NOW. The independent answers below were generated earlier.
export const tickets=[
  // target version, lag allowance, current probes, historical versions
  [8,1,[8,7,8],[7,6,null,8]],
  [12,1,[11,12,12],[12,10,11,null,9]],
  [9,0,[9,9,7],[8,9,null,7,9]],
  [20,2,[20,18,20],[null,17,20,18,19]],
  [15,1,[15,15,14],[14,null,12,15,14]],
  [31,2,[30,31,31],[29,27,28,null,31]],
  [18,0,[18,16,18],[null,17,18,18,16]],
  [11,1,[11,11,9],[9,11,10,9,null]],
  [24,2,[24,23,24],[21,22,null,23,24]],
].map(([target,limit,probes,versions],id)=>({id,target,limit,probes,versions}));

export function nextTicket(previous,random=Math.random){
  const pool=tickets.slice(1).filter(t=>t.id!==previous?.id);
  return pool[Math.floor(random()*pool.length)];
}

export function audit({target,limit,versions}){
  return versions.map((version,i)=>{
    if(version===null)return {id:i+1,version,accepted:false,reason:'缺记录，先查证'};
    const lag=target-version;
    const accepted=lag>=0&&lag<=limit;
    const reason=lag<0?'比当前新，先查证':lag===0?'同版，收下':
      '落后 '+lag+' 版，'+(accepted?'收下':'超限');
    return {id:i+1,version,accepted,reason};
  });
}

export function solution(ticket){
  const machine=1+ticket.probes.findIndex(v=>v!==ticket.target);
  const keep=audit(ticket).filter(row=>row.accepted).map(row=>row.id);
  return {machine,keep};
}

export function checkAnswers(ticket,machine,keep){
  if(!Number.isInteger(machine)||machine<1||machine>ticket.probes.length)
    return ['machine','先选出一台实测版本和要求不同的机器。'];
  if(ticket.probes[machine-1]===ticket.target)
    return ['machine',machine+' 号机这次确实用了 v'+ticket.target+'。请对照三台机器刚发回的实测记录。'];
  if(new Set(keep).size!==keep.length||keep.some(id=>!Number.isInteger(id)||id<1||id>ticket.versions.length))
    return ['keep','请核对答卷编号，每份只能收一次。'];
  for(const row of audit(ticket)){
    if(row.accepted===keep.includes(row.id))continue;
    const prefix='再看第 '+row.id+' 份。';
    if(row.version===null)return ['keep',prefix+'没有作答记录，无法计算版本差。即使机器修好了，也不能补填当前版本。',row.id];
    const lag=ticket.target-row.version;
    return ['keep',prefix+ticket.target+' − '+row.version+' ＝ '+lag+'。'+
      (lag<0?'比当前版本还新，先核对记录。':
        lag>ticket.limit?'已经超过这批允许的差距。':
        lag===0?'这份和当前是同一版。':'最多落后 '+ticket.limit+' 版，刚好到上限也符合要求。'),row.id];
  }
  return null;
}

export const initialRepair={isolated:false,loaded:false,verified:false,notice:'先停掉 2 号机的新订单。1 号和 3 号会继续接单。'};
export function repair(state,action){
  const explain=notice=>({...state,notice});
  switch(action){
    case 'pause':
      if(state.isolated)return explain('已经暂停接单。继续修复即可。');
      return {...state,isolated:true,notice:'2 号机暂停接单。这里没有未写完的答案，可以装入新模型了。'};
    case 'load':
      if(!state.isolated)return explain('这台机器还在接单，先暂停接单，避免换到一半又有新题进来。');
      if(state.loaded)return explain('已经装好了。看一下试答结果，再决定能否接单。');
      return {...state,loaded:true,notice:'安装程序报告已装好 v8。发一道测试题，看看它实际用了哪一版。'};
    case 'test':
      if(!state.loaded)return explain('测试题仍用 v7。请先暂停接单，再装入 v8。');
      return {...state,verified:true,notice:'新测试题的回执写着 v8，符合要求。现在可以恢复接单了。'};
    case 'resume':
      if(!state.isolated)return explain('2 号机正在接单。');
      if(!state.verified)return explain('暂时拦下。需要看见用 v8 试答成功的记录，才能重新接单。');
      return {...state,isolated:false,notice:'三台机器都已用 v8 试答成功。2 号机恢复接单。'};
    case 'reset':return initialRepair;
    default:throw new RangeError('未知操作');
  }
}

export function report(ticket){
  const {machine,keep}=solution(ticket);
  const {target,limit,probes,id}=ticket;
  return [
    '# '+brand.siteName+' · 模型版本排障报告 '+id,'',
    '教学模拟。收到的新请求必须用 v'+target+'。此前的独立答卷按作答记录检查，最多可落后 '+limit+' 版。','',
    '## 当前接单检查','',
    ...probes.map((v,i)=>'- '+(i+1)+' 号机试答使用 v'+v+'。'+(v===target?'符合要求。':'暂停接单。')),
    '',
    '建议等 '+machine+' 号机写完手头的答案，再装入完整的 v'+target+'。核对模型、试答并检查实际版本，通过后恢复接单。','',
    '## 之前的答卷','',
    '| 编号 | 作答版本 | 处理 |','| --- | --- | --- |',
    ...audit(ticket).map(r=>'| '+r.id+' | '+(r.version===null?'缺记录':'v'+r.version)+' | '+r.reason+' |'),
    '',
    '通过版本检查 '+keep.length+' 份。等待核实或超限的答卷另存，原版本记录保留。','',
    '## 在电脑上重放这张工单','',
    '    python3 weights_mission.py --case '+id+' --machine '+machine+' --keep '+keep.join(' '),'',
    '真实系统还需检查每个生成片段的实际版本、组内完整性与训练质量。版本差上限由具体训练方案决定。','',
  ].join('\n');
}
