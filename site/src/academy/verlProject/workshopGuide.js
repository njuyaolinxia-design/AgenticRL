import {received,requests,inspect,phases,runs,compare,assessSpeed} from './bench.js';
import {reference,pct} from './training.js';

const option=(field,value)=>`[data-field="${field}"] [data-value="${value}"]`;
const extra='.vp-extra > summary';
const issue=inspect(received);
const [duplicateId]=issue.duplicate;
const [missingId]=issue.missing;
const count=id=>received.filter(v=>v===id).length;
const repairLesson=`收了 ${received.length} 行，实际只有 ${issue.unique} 个编号。${duplicateId} 收到两次，${missingId} 的回信在路上丢了。取回原件后，${requests.length} 个编号各有一份。两份回信都是 68，最后仍要看模型写的是 68 还是 69。`;

export function repairGuide({duplicate,missing,action,out,show,archive}){
  const passed=out?.error==='';
  const base={passed,wrong:!!out?.error,lesson:repairLesson};
  if(passed)return {...base,key:'done',seen:`修复后有 ${out.summary.unique} 个不同编号，重复和缺失都已清零。`,
    ask:'如果同一编号下有两个不同的结果，还能直接删一行吗？',
    clue:'先核对两份回执的内容。它们有冲突时，不能靠先后顺序判断哪份可信。',
    action:'展开「线上也能直接去重吗？」核对适用条件。',target:extra};

  const totals=`发出 ${requests.length} 次，收到 ${received.length} 行，只有 ${issue.unique} 个不同编号。`;
  if(!show&&!duplicate&&!missing&&!action&&!archive)return {...base,key:'count',seen:totals,
    ask:'点名时，有人答了两次「到」，全班人数就一定齐了吗？',
    clue:'一行回信只说明收到了一次。按发出时的编号逐个数，看看谁多了、谁少了。',
    action:'点「按编号数一数」，观察发出名单里每个字母旁的次数。',target:'[data-aim="count"]'};

  if(!issue.duplicate.includes(duplicate))return {...base,key:'duplicate',
    seen:duplicate?`选中的 ${duplicate} 在收到的回信里出现 ${count(duplicate)} 次。`:totals,
    ask:'谁在回信里出现了两次？',
    clue:show?'看发出名单里标了「×2」的字母。':'对照收到的第 3 行和第 15 行，左侧小数字是行号，字母才是请求编号。',
    action:`在「重复的编号」里选 ${duplicateId}。第 3 行和第 15 行都是它。`,target:'select[name="duplicate"]'};

  if(!issue.missing.includes(missing))return {...base,key:'missing',
    seen:`${duplicateId} 收到了两次。`+(missing?`你选的 ${missing} 收到了 ${count(missing)} 次。`:'还要找出一次都没收到的编号。'),
    ask:'哪封信只在发出名单里，收到的 16 行里找不到？',
    clue:show?'找「×0」。同一道加法题的两次尝试也要分别点名。':'从发出名单的前两个字母开始，去收到的名单里逐个找。',
    action:`在「缺少的编号」里选 ${missingId}。它只出现在发出名单里。`,target:'select[name="missing"]'};

  if(!archive)return {...base,key:'archive',seen:`${duplicateId} 有 2 行，${missingId} 有 0 行。接收表已经查清。`,
    ask:`没收到 ${missingId}，能断定工具没算过吗？`,
    clue:'看看寄件人手里有没有留底。要从执行工具的一端确认它是否做完。',
    action:'展开「查执行端的原始回执」，看看有几行结果。',target:'[data-aim="archive"]'};

  if(action!=='restore')return {...base,key:'restore',seen:`执行端有 ${duplicateId} 和 ${missingId} 两份原件，结果都是 68。`,
    ask:'怎样补齐这次缺的回信，又不改动原来的尝试？',
    clue:action==='zero'?'收不到成绩不能当作考了零分。先找回缺的那份，再看模型最终答了什么。':
      action==='repeat'?'已经有原件了。重做 16 次会重复执行工具，有的操作还会重复扣款。':
      '只处理多出和缺少的两行，其余编号都不用动。',
    action:'选「保留一份原件，按缺少的编号取回另一份」。',target:option('repair','restore')};

  return {...base,key:'submit',seen:`保留 1 份 ${duplicateId}，准备取回 ${missingId}。已经查过执行端的两份原件。`,
    ask:'修复后要数行数，还是数不同的编号？',
    clue:'每个发出的编号都要恰好对应一份回信，再检查两边是否各有 16 个编号。',
    action:'点「应用修复并核对」，看收发名单能否逐个配齐。',target:'.vp-submit'};
}

const [original,first,second]=runs;
const slow=original.parts.indexOf(Math.max(...original.parts));
const gain=compare(first).gain;
const decisions={a:compare(first).keep?'keep':'revert',b:compare(second).keep?'keep':'revert'};
// Let the real grader decide which numeric spellings and tolerances pass.
// Never echo free-form inputs into the coach, journal or recap.
const baseline={bottleneck:slow,rate:String(first.rate),gain:String(gain),...decisions};
const speedLesson=`原设置的 ${original.median} 秒里，${phases[slow]}占 ${original.parts[slow]} 秒。甲用 ${first.median} 秒做完 64 次，吞吐从每秒 ${original.rate} 次升到 ${first.rate} 次，提高 ${gain.toFixed(0)}%。甲仍答对 ${first.correct} 份，乙只答对 ${second.correct} 份。这次模拟保留甲、回滚乙。`;

function numberClue(key,input){
  const value=String(input).trim();
  if(value&&!/^\d+(?:\.\d+)?$/.test(value))return '这里只填数字。小数用英文小数点，单位、百分号和算式都省掉。';
  const n=Number(value);
  if(key==='rate'){
    if(n===16/first.median)return '16 是一步的尝试数。甲的用时覆盖了四步，要把四步的尝试都算上。';
    if(n===first.correct/first.median)return '这次吞吐按收齐的尝试数计算。答对数另外检查，不用它做分子。';
    if(n===first.median/64)return '秒数除以份数得到每份用几秒。题目问每秒完成几份，把除法反过来。';
    return '三次用时按从小到大排列，取中间那个。把 4 步共 64 份平均分到这些秒里。';
  }
  if(n===20)return '从 10 秒减到 8 秒，省时 20%。现在要比较每秒做几份，改用原来的每秒 6.4 份作分母。';
  if(n===gain/100)return '这个小数是增长比例。题目要百分数，乘 100 后只填数字。';
  if(n===100+gain)return '你算的是新速度占原来的百分之几。减去原来那 100%，剩下的才是提高的部分。';
  return '用甲每秒多完成的份数除以原来每秒的份数，再乘 100。';
}

export function speedGuide({run,answers,result,seen}){
  const current=runs[run];
  const reading=`${current.label}的三次用时排好序，中间值是 ${current.median} 秒。64 份里答对 ${current.correct} 份。`;
  const base={passed:result==='',wrong:!!result,lesson:speedLesson,seen:reading};
  if(base.passed)return {...base,key:'done',ask:'这组演示能证明自己的电脑一定更快吗？',
    clue:'这里只改了模拟调度上限。本机可以另测查找耗时，两种结果要分开解读。',
    action:'展开「加练 · 用这台设备实测一次查找优化」。',target:extra};

  if(answers.bottleneck!==slow)return {...base,key:'bottleneck',
    seen:answers.bottleneck==null?`原设置共 ${original.median} 秒，分成 ${phases.length} 段。`:
      `原设置里，选中的「${phases[answers.bottleneck]}」用去 ${original.parts[answers.bottleneck]} 秒，共 ${original.median} 秒。`,
    ask:'先回看原设置。哪一段占了总时间的一半以上？',
    clue:'对照原设置的四条横线。先查用时最长的一段，才知道优化可能省下多少时间。',
    action:`在「先查原设置中的哪一段？」选「${phases[slow]}」。它占了 ${original.parts[slow]} 秒。`,target:option('bottleneck',slow)};

  if(!seen.includes(1))return {...base,key:'first',ask:'把调度上限减半，做完同样的 64 次要多久？',
    clue:'三个用时可能有波动。先看甲的三次记录，再取中间值。',
    action:'在计时对照点「对照甲」，看三次用时和答对数。',target:'[data-run="faster"]'};

  if(assessSpeed({...baseline,rate:answers.rate}))return {...base,key:'rate',
    seen:`甲收齐 64 份，三次总用时分别是 ${first.times.join('、')} 秒。`,
    ask:'甲每秒能完成多少次尝试？',clue:numberClue('rate',answers.rate),
    action:`在「甲的吞吐」填 ${first.rate}。64 份除以 ${first.median} 秒，就是每秒 ${first.rate} 份。`,target:'input[name="rate"]'};

  if(assessSpeed({...baseline,gain:answers.gain}))return {...base,key:'gain',
    seen:`原来每秒 ${original.rate} 次，甲每秒 ${first.rate} 次。`,ask:'每秒多做的这些，相当于原来的百分之几？',
    clue:numberClue('gain',answers.gain),
    action:`在「比原来提升」填 ${gain.toFixed(0)}。（${first.rate} ÷ ${original.rate} − 1）× 100 ＝ ${gain.toFixed(0)}。`,target:'input[name="gain"]'};

  if(answers.a!==decisions.a)return {...base,key:'keep',
    seen:`甲比原来快 ${gain.toFixed(0)}%，两次都答对 ${first.correct} 份。`,
    ask:'甲同时过了速度和质量两道门槛吗？',
    clue:'先看答对数有没有减少，再查吞吐提升是否达到 10%。',
    action:'在「对照甲」下选「保留改动」。',target:option('a','keep')};

  if(!seen.includes(2))return {...base,key:'second',ask:'如果复测更快，却答错了更多题，还能保留改动吗？',
    clue:'复测乙展示另一种结果，留意横线下面的答对数。',
    action:'在计时对照点「复测乙」，对照原来答对的 45 份。',target:'[data-run="regress"]'};

  if(answers.b!==decisions.b)return {...base,key:'revert',
    seen:`乙只用 ${second.median} 秒，答对数却从 ${original.correct} 降到 ${second.correct}。`,
    ask:'更快能抵消少答对的这几份吗？',
    clue:'事先约好了答对数至少持平。速度达标也不能放松这条约定。',
    action:'在「复测乙」下选「回滚到原设置」。',target:option('b','revert')};

  return {...base,key:'submit',seen:`三组时间线都看过了。甲答对 ${first.correct} 份，乙答对 ${second.correct} 份。`,
    ask:'你能用速度和答对数解释这两个不同决定吗？',
    clue:'两组都完成 64 份。先过质量门槛，再比较每秒完成的份数。',
    action:'点「检查优化结论」，核对两次取舍。',target:'.vp-submit'};
}

const buildLesson=`从第 4 步续跑，6 步共 ${reference.attempts} 次尝试，参数与连续跑完一致。模型照抄结果的概率从 50% 升到 ${pct(reference.probability)}。在另外 16 道题上，答对数从 ${reference.evaluation.before} 升到 ${reference.evaluation.after}。这次只验证了模型怎样使用工具结果。`;

export function buildGuide({config,job,restart,error,answer,live}){
  const phase=job?.phase;
  // Seeing a flat curve is a useful experiment. It does not submit a grade.
  const base={passed:phase==='passed',wrong:!!error&&phase!=='flat',lesson:buildLesson};
  if(!job||phase==='flat'){
    if(config.copies===1)return {...base,key:'copies',
      seen:'8 道题各做 1 次，每道题只有 1 份答案。'+(error?'第一步没能启动。':''),
      ask:'想比较同一道题的两种回答，还缺什么？',
      clue:'把 A 和 B 放在一起才能看出谁答得更好。另一道题的回答不能拿来配对。',
      action:'在「每道题尝试几次」选「独立做 2 次」。',target:option('copies',2)};
    if(config.reward==='tool')return {...base,key:'reward',
      seen:phase==='flat'?`8 组全是满分，有分差的共 ${live.history[0].signal_groups} 组。照抄概率仍是 ${pct(live.probability)}。`:
        '8 道题有了 16 份回答。现在工具只要成功返回，就能得 1 分。',
      ask:'A 写 68，B 写 69。工具都成功返回，靠这一条能分出高低吗？',
      clue:'两份都给满分，模型就不知道该更常写哪一个。看交上来的答案对不对。',
      action:'把「给 1 分的条件」换成「最终答案正确」。',target:option('reward','answer')};
    return {...base,key:'train',seen:'每题独立做 2 次，按最终答案判分。初始照抄概率是 50%。',
      ask:'第一批里，哪几组能告诉模型应该怎么改？',
      clue:'两份回答一对一错，才有高低之分。观察有差异的组数和更新后的概率。',
      action:'点「尝试第一步」，看第一行训练记录。',target:'[data-op="train"]'};
  }

  if(phase==='first')return {...base,key:'interrupt',
    seen:`第一步答对 ${live.history[0].correct} 份，${live.history[0].signal_groups} 组有分差。照抄概率升到 ${pct(live.probability)}。`,
    ask:'如果下一刻断电，怎么知道哪些尝试已经用来学习了？',
    clue:'记住最后一次完成的更新和已处理的尝试数。重启时可以据此决定从哪里接着跑。',
    action:'点「跑到第 3 步，存档并模拟断电」，核对存档。',target:'[data-op="interrupt"]'};

  if(phase==='paused'){
    const last=live.history.length;
    const seen=`存档写完了第 ${last} 步，已处理 ${live.attempts} 次尝试。`;
    if(restart!==last+1)return {...base,key:'restart',seen,
      ask:'哪一步是第一次还没有用过的数据？',
      clue:restart===last?'第 3 步已经更新过，再从这一步开始会把同一批数据学两次。':
        restart>last+1?'直接跳到第 5 步，会漏掉第 4 步的 16 次尝试。':
        '存档记的是刚完成的步号。每步用 16 份，下一批从第 49 份开始。',
      action:`在「重启后从哪一步开始？」选「第 ${last+1} 步」。`,target:option('restart',last+1)};
    return {...base,key:'resume',seen:seen+`准备从第 ${restart} 步续跑。`,
      ask:'恢复后，怎样检查有没有重复学习或跳过一批？',
      clue:'先查总尝试数，再拿最终参数与一次跑完的结果比较。这里每一步都固定了抽样顺序。',
      action:'点「恢复并跑到第 6 步」，对照尝试总数和最终参数。',target:'[data-op="resume"]'};
  }

  if(live.z!==reference.z)return {...base,key:'reset',seen:`已经处理 ${live.attempts} 次尝试，但最终参数与连续运行不同。`,
    ask:'只看总数，能排除某一批重复、另一批漏掉吗？',
    clue:'核对每一步的数据和参数。两种跑法的参数一致后，才比较训练效果。',
    action:'点「重新搭建」，从同一套配置重新跑。',target:'.vp-setup button'};

  const scores=`另测 ${live.evaluation.total} 道题，答对数从 ${live.evaluation.before} 升到 ${live.evaluation.after}。`;
  if(base.passed)return {...base,key:'done',seen:`共处理 ${live.attempts} 次尝试，续跑参数一致。`+scores,
    ask:'为什么同一组两份都答对了，反而没有更新信号？',
    clue:'把每份得分减去组内平均分，两份同分时差值都为零。',
    action:'展开「概率真的更新了吗？」看这次更新的计算过程。',target:extra};
  if(answer!=='policy')return {...base,key:'conclusion',
    seen:`照抄概率从 50% 升到 ${pct(live.probability)}。`+scores,
    ask:'加法工具一直没换。真正发生变化的是谁的哪一个选择？',
    clue:answer==='gpu'?'这次只有正确率和动作概率，没有双卡计时。上一步的 25% 是另一组模拟数据。':
      '拿掉加法工具后能否算对，这里没有测过。模型只在照抄结果和多报 1 之间选择。',
    action:'在报告结论中选「模型更愿意照抄工具算出的结果」。',target:option('conclusion','policy')};
  return {...base,key:'submit',seen:`共 ${live.attempts} 次尝试，续跑和连续训练的参数一致。`+scores,
    ask:'这 16 道新题上的变化，能代表所有任务吗？',
    clue:'报告里写清测试题数和实验条件。一次小样本结果只能说明这次观察到了什么。',
    action:'点「提交验收」，记录搭建和复测结果。',target:'.vp-submit'};
}
