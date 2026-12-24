// The texts are teaching examples. The reference is verl c147f56,
// experimental/reward_loop/reward_score/gsm8k.py, default rewards 1 and 0.
export const samples=['#### 68','68','#### 67','#### 67。我检查了 68 次。'];

export function replay(text){
  // Python slices by Unicode code point. This matters for the last 300 chars.
  const tail=Array.from(text).slice(-300).join('');
  const strict=Array.from(tail.matchAll(/#### (-?[0-9.,]+)/g)).at(-1)?.[1].replaceAll(',','')??null;
  const numbers=tail.match(/-?[0-9.,]+/g)??[];
  const flexible=numbers.filter(n=>n!=='.').at(-1)??numbers[0]??null;
  const mark=token=>({token,score:Number(token==='68')});
  return {strict:mark(strict),flexible:mark(flexible)};
}

export function dutyVerdict(sample,action){
  if(sample===1||sample===3)return [false,'这份答卷有明确的答案标记。比较两列，找出宽松规则多给了 1 分的错答。'];
  if(sample===2)return [false,'第 2 份确实答了 68。再找找，哪份把 68 当作次数，写下的答案却是 67？'];
  if(sample!==4)return [false,'比较两列，找出数值答错却被宽松规则判对的答卷。'];
  if(action==='restart')return [false,'同一批文字换了规则就能改变得分。先确认评分标准，重新训练无法解释这个差值。'];
  if(action==='replace')return [false,'最后一个数字可能是次数。直接换规则还会让新分数和过去的严格分数失去可比性。'];
  if(action!=='split')return [false,'选一个能保留原始记录、区分计算错误与格式问题的处理办法。'];
  return [true,'复判 4 份加法答卷，严格与宽松判对数为 1 和 3。第 4 份错把次数当答案，保留原分并分开核对数值与格式。'];
}

// This is a single-card teaching budget, independent of #855's reported GPU.
// Each attempt contains 1,000 tokens. Pack to capacity, without splitting.
export const budgets=[24000,20000,16000,12000,8000];
export const job={capacity:80,fixed:58,margin:4,attempts:48,length:1000};
export function ledger(tokens){
  if(!budgets.includes(tokens))throw new RangeError('请选择一个可测试的词元上限。');
  const {capacity,fixed,margin,attempts,length}=job;
  const perPass=tokens/length;
  const batches=[];
  for(let pending=attempts;pending>0;pending-=perPass)batches.push(Math.min(perPass,pending));
  const peak=fixed+perPass;
  const left=capacity-peak;
  return {batches,peak,left,safe:left>=margin};
}

export function memoryVerdict(stage,tokens,verify){
  if(stage==='generate')return [false,'报错出现在更新策略的代码里。沿着 update_actor 往下读，哪个函数在计算梯度？'];
  if(stage==='save')return [false,'这条调用栈里没有写存档。找一下 backward，它发生在更新模型的哪一步？'];
  if(stage!=='backward')return [false,'先对照原帖的调用记录，选出申请显存失败时正在做的事。'];
  if(!budgets.includes(tokens))return [false,'试着调整每轮词元上限，同时看显存余量和轮数。'];
  const {peak,left,batches,safe}=ledger(tokens);
  if(left<0)return [false,'预计峰值超过容量 '+(-left)+' GiB。调低每轮上限，48 份答卷仍要全部用完。'];
  if(!safe)return [false,'还剩 '+left+' GiB，没达到至少 '+job.margin+' GiB 的要求。再降一档，看看峰值。'];
  if(budgets.some(n=>ledger(n).safe&&ledger(n).batches.length<batches.length))
    return [false,'能装下，但要分 '+batches.length+' 轮。还有余量，试试能否少跑一轮，同时留足 4 GiB。'];
  if(verify==='once')return [false,'一轮短答卷过关，长答卷可能又超了。用同一批长短样本重复测试，别漏掉最忙的那张卡。'];
  if(verify==='change')return [false,'同时改多个设置，无法区分哪一项起效。固定样本和其他参数，只调整每轮词元上限。'];
  if(verify!=='repeat')return [false,'还要说明如何在真实机器上验证这次调整。'];
  return [true,'定位到反向传播。模拟上限 '+tokens+' 词元，48 份分 '+batches.length+' 轮，峰值 '+peak+' GiB，余 '+left+' GiB。计划固定样本复测各卡峰值与耗时。'];
}
