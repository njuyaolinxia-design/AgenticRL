// The lab controls expose their accessible labels on groups and sliders.
// Use those same labels for highlighting, including on narrow screens.
const aim=label=>'[aria-label="'+label+'"]';
const option=(label,n)=>aim(label)+' button:nth-child('+n+')';
function step(key,seen,ask,clue,action,target,wrong=false){
  return {key,seen,ask,clue,action,target,wrong};
}

// Two-way comparisons can be started at either end. Ignore the currently
// achieved side while the completion effect is catching up with the controls.
function comparison(pending,current,achieved){
  const rest=pending.filter(i=>!achieved||i!==current);
  if(rest.includes(current))return current;
  return rest.includes(0)?0:rest.includes(1)?1:null;
}

// A previous day's settings may still meet a goal, but the learner must
// perform the action again to record it on this visit.
function repeat(seen,restore=false){
  return step('again',seen,'上次的设置还在。能从头重现这次结果吗？',
    '保留着的画面不会自动记作本次操作。重新调一次，就能记下这一步。',
    restore?'点「恢复初始状态」，再试一次。':'点「重置实验」，再试一次。',
    restore?'.reset':'.learn-heading .arl-link');
}

function mask({segments,marks,call,correct,count},pending){
  const seen=marks.some(m=>m!==undefined)?
    `你标对了 ${correct} 段，标为模型写的有 ${count} 个词元。`:'模型和测试工具一共留下 3 段话，还没标出谁写了哪一段。';
  if(!pending.length){
    return step('strip',seen,'有四格标了 0，模型还看得到这段话吗？',
      '工具的结果得留给模型读，但不该让模型学着编造测试结果。',
      '对照中间四格和左右两段，数一数标 1 的格子。','.mask-strip');
  }
  if(correct===3&&call==='A-1')return repeat(seen);
  if(call!=='A-1'){
    return step('pair',seen+'请求是 A-1，返回却是 '+call+'。','这份测试结果能接在刚才的请求后面吗？',
      '像取餐时核对小票。哪怕饭菜看着一样，号码不同就可能拿了别人的。',
      '把「工具返回的调用编号」切回 A-1，再核对三段来源。',option('工具返回的调用编号',1),true);
  }
  const error=segments.findIndex((s,i)=>marks[i]!==undefined&&marks[i]!==s.mark);
  const i=error>=0?error:segments.findIndex((_,i)=>marks[i]===undefined);
  const [ask,clue]=[
    ['第一个开口说「请测试」的是谁？','想想你请同学验算。提出请求和交回验算结果是两件事。'],
    ['谁实际跑了测试，看到结果是 −1？','报出实测结果的一方，和下一步根据报错改代码的一方不同。'],
    ['看到报错后，谁决定把减号改成加号？','测试只汇报算出了多少，改写程序是一次新的选择。'],
  ][i];
  const pick=bit=>bit?'模型':'工具';
  return step(['request','result','patch'][i],
    seen+(error>=0?`第 ${i+1} 段现在标成了「${pick(marks[i])}」。`:''),
    ask,clue,`在第 ${i+1} 段「${segments[i].text}」旁选「${pick(segments[i].mark)}」。`,
    option(`第 ${i+1} 段来源`,segments[i].mark?1:2),error>=0);
}

function policy({choice,updates,p,expected},pending){
  const rule=['按对错打分','全给满分','对错颠倒'][choice];
  const seen=`「${rule}」更新 ${updates} 次，平均得 ${expected.toFixed(3)} 分，答对的机会是 ${(100*p).toFixed(1)}%。`;
  const current=[0,-1,1][choice];
  const next=comparison(pending,current,updates===10);
  if(next===null&&pending.length)return repeat(seen);
  if(next===null){
    return step('scores',seen,'如果只给你看平均分，你能猜出哪个模型更会算加法吗？',
      '分数由判卷人给。把答 7 的概率单独拿出来看，才知道算对了多少。',
      '对照平均分和「答 7（对）」后的百分比。','.queue-result');
  }
  if(current!==next){
    const target=next?'对错颠倒':'按对错打分';
    return step(next?'reverse':'normal',seen,choice===1?'两种答案都给满分，模型凭什么更偏爱答 7？':
      '如果只换判卷人，平均分和正确率会一起变吗？',
      '先看答 7 和答 9 各得几分。训练会让更容易得高分的答案更常出现。',
      `把打分规则切到「${target}」，看答 7 的机会。`,option('打分规则',next?3:1));
  }
  return step('updates',seen,'要公平比较两种规则，各让模型练几次？',
    '从相同的五五开出发，练习次数也要一样。这里只改判卷规则。',
    '将「从初始策略开始更新」拖到 10 次，记下平均分和答 7 的概率。',aim('从初始策略开始更新'));
}

function queue({arrivals,capacity,limit,seconds,used,pending:waiting,rejected,biggestLag},pending){
  const seen=`${seconds} 秒收到 ${seconds*arrivals} 份，用了 ${used} 份，排队 ${waiting} 份，拒收 ${rejected} 份。`;
  if(!pending.length){
    return step('balance',seen,`用上的答案最多落后 ${biggestLag} 版。少排队就一定多学了吗？`,
      '把用上、排队和拒收的份数相加，应该能找回每一份答案。',
      '看三项合计，再把观察时长调到 10 秒，看看被拒收的有多少。',aim('观察时长'));
  }
  if(arrivals===24&&capacity===8&&limit===1)return repeat(seen);
  if(capacity!==8){
    return step('capacity',seen,`现在每秒最多训练 ${capacity} 份。要单看写答案提速的效果，先固定什么？`,
      '把批改速度固定在原来的水平，才能看清写得更快有什么用。',
      '将「每秒最多训练」拖回 8 份。',aim('每秒最多训练'));
  }
  if(arrivals!==24){
    return step('arrivals',seen,`现在每秒来 ${arrivals} 份，最多用 8 份。来得再快些，会多用几份？`,
      '想象只有一位老师，每秒能改 8 张卷。先记下他改完的总数。',
      '保持每秒最多训练 8 份，把「每秒到达」拖到最右边的 24 份。',aim('每秒到达'));
  }
  return step('limit',seen,limit===0?'现在只收当前版。多给旧答案一版机会，队伍会怎么变？':
    '每秒多出的 16 份答案要等多久？等得太久还能用吗？',
    '每次训练后版本加一。限制版本差会移走太旧的答案，老师的速度却没变。',
    '点「最多落后 1 版」，再看「参与更新」和「拒收」两项。',option('允许的最大版本差',2));
}

function timeline({testing,slots,card,finish,base},pending){
  const use={none:'不加卡',generate:'新卡给生成',train:'新卡给训练'};
  const seen=`${testing==='barrier'?'等齐再测':'交卷即测'}，${slots} 个测试位，${use[card]}，${finish} 秒发布完。`;
  const current=['generate','train'].indexOf(card);
  const next=comparison(pending,current,slots===1);
  if(next===null&&pending.length)return repeat(seen);
  if(next===null){
    return step('timing',seen,'有一段缩短了，为什么最后发布的时刻可能只提前一点？',
      '提前写完也可能在等测试。看最后一份什么时候测完，再往后算。',
      `在时间线上找出等待段，再核对不加卡的 ${base} 秒和两种加卡方式各省的时间。`,'.system-clock');
  }
  if(slots!==1){
    return step('slots',seen,'四份答案都得测试，如果只有一个位置，谁会等？',
      (testing==='barrier'?'可以先试「交卷即测」。':'')+'一个位置一次只能测一份，留意 D 交卷和开测的时刻。',
      '在「测试位」选「1 个」，再看四条时间线。',option('测试位',3));
  }
  return step(next?'train':'generate',seen,`不加卡要 ${base} 秒。缩短${next?'训练':'生成'}，能让发布也提前一样多吗？`,
    next?'训练要等最后一份测完才开始，训练结束后只剩发布。':
      '答案能提早交卷，但前面还有人测试时，它得排队等。',
    `保持开测方式和 D 的用时不变，在「新卡用途」选「给${next?'训练':'生成'}」。`,option('新卡用途',next?3:2));
}

function publish({second,rule,route,receipt,snapshot},pending){
  const current=rule==='rolling'?0:1;
  const open=snapshot.filter(s=>s.open).map(s=>s.name);
  const from=snapshot.find(s=>s.name===route);
  const dispatch=from?.open?(receipt==='ok'?route+' 回报 v8。':receipt==='old'?route+' 却回报 v7。':route+' 漏记版本。'):
    from?'派给'+route+'会被拦下。':route==='wait'?'请求先排队。':'';
  const seen=`第 ${second} 秒，${open.length?open.join('、')+'可接单':'还没有机器能接单'}。${dispatch}`;
  const next=comparison(pending,current,second===3&&route==='甲');
  if(next===null&&pending.length)return repeat(seen);
  if(next===null){
    return step('replicas',seen,'明明甲已装好 v8，为什么有时还不能接单？',
      '装好说的是一台机器的状态。开放说的是发布规则允许谁接新请求。',
      '对照甲和乙的版本、就绪时刻和开放状态。','.system-replicas');
  }
  if(second!==3){
    return step('second',seen,'挑哪个时刻，才能看出两种放行规则的差别？',
      '甲在第 2 秒装好，乙在第 5 秒装好。试试只有甲装好的这段时间。',
      '把「新请求到达时刻」拖到第 3 秒。',aim('新请求到达时刻'));
  }
  if(next!==current){
    return step(next?'together':'rolling',seen,'同一秒派给同一台机器，只改放行规则会怎样？',
      next?'如果两台要一起开门，就得看较晚就绪的乙。':
        '如果各自就绪就能开门，甲能比乙早接单。实际用的版本还得看回执。',
      `在「发布规则」选「${next?'两台一起开放':'就绪即开放'}」，保持第 3 秒。`,option('发布规则',next?2:1));
  }
  return step('route',seen,'甲先装好了 v8，试着派给它，请求能通过吗？',
    '两次都派给甲，即使有一次被拦下，也是值得记录的观察。',
    '在「请求去向」点「派给甲」，读机器下方的说明。',option('请求去向',1));
}

function recover({marks,total,saved,n},pending){
  const seen=`4 份卷中已交 ${total} 份，重启能确认 ${saved} 份，要重做 ${n} 份。`;
  if(!pending.length){
    return step('retry',seen,'卷子上还有字，程序凭什么知道它已正式交过？',
      '写完和交卷是两件事。程序重启后需要能核对到每一份的交卷记录。',
      '保持答卷不变，来回切换「保留交卷记录」，比较重做份数。','.toggle');
  }
  if(!marks&&total>0)return repeat(seen,true);
  if(!total){
    return step('submit',seen,'如果谁都没交卷，能看出丢记录的影响吗？',
      '先交一份，才有一份本来可以免于重做的答卷。',
      '点一下「0 号 · 未交」，让它变成已交。',aim('0 号交卷'));
  }
  return step('records',seen,`如果丢掉记录，刚才交过的 ${total} 份还能免于重做吗？`,
    '别碰答卷，单独拿走交卷凭证，就能看出程序依据什么决定补发。',
    '关掉「保留交卷记录」，看重做份数。','.toggle');
}

function timeLesson({testing,slots,base,genGain,trainGain}){
  const faster=genGain===trainGain?'两种放法打平':genGain>trainGain?'这次给生成更省时':'这次给训练更省时';
  const next=testing==='barrier'?'再试「交卷即测」，看看赢家会不会变。':'早交卷可能还得排队，得比最后发布的时刻。';
  return `按当前 ${slots} 个测试位算，不加卡用 ${base} 秒，给生成省 ${genGain} 秒，给训练省 ${trainGain} 秒。${faster}。${next}`;
}

function queueLesson({seconds,arrivals,capacity,used,pending:waiting,rejected}){
  const stat=`${seconds} 秒到达 ${seconds*arrivals} 份，训练用了 ${used} 份，排队 ${waiting} 份，拒收 ${rejected} 份。`;
  if(arrivals<=capacity)return stat+'现在来多少就能用多少。每秒来 24 份、只能用 8 份时，多出的答案就得等。';
  return stat+`每秒最多用 ${capacity} 份。限制版本差能挡住太旧的答案，却不能让训练变快。`+
    (!rejected&&seconds<3?'把时长拉到 10 秒再观察拒收数。':'');
}

const labs={
  s1:{
    guide:mask,
    lesson:()=>'三段里，请求占 3 格，改代码占 2 格。中间 4 格来自工具，保留给模型读。9 格都在，只有模型写的 5 格直接参与这次策略学习。配对还得核实调用编号。',
    check:{
      prompt:'助手发 2 个词元去查天气，工具回 6 个，助手再写 4 个。沿用这套标法，几格标 1？',
      choices:['4 格，只算最后的回答','6 格，请求和回答都算','12 格，看过的都算'],correct:1,
      why:'请求也由模型写出，所以是 2 加 4。工具返回的 6 格留给模型看，标 0。',
    },
  },
  s2:{
    guide:policy,
    lesson:()=>'各练 10 次，平均都约得 0.871 分。按对错打分时，答对的机会约为 87.1%，对错颠倒时只剩 12.9%。程序学会了拿分，判卷人把分给谁就很关键。',
    check:{
      prompt:'作文助手按字数拿分，平均分涨了。怎样知道它真的写得更好了？',
      choices:['再多训练几轮看分数','检查平均篇幅是否变长','抽取同一批题，另请人核对内容是否准确'],correct:2,
      why:'写得更长就可能多拿分。独立检查内容，才能发现模型有没有用凑字数换高分。',
    },
  },
  s3:{
    guide:queue,
    lesson:queueLesson,
    check:{
      prompt:'空队列开始，每秒到 15 份、最多训练 10 份，不拒收。4 秒末还排几份？',
      choices:['20 份','40 份','60 份'],correct:0,
      why:'每秒多出 5 份，4 秒就积压 20 份。60 份到达，40 份已用。',
    },
  },
  s4:{
    guide:timeline,
    lesson:timeLesson,
    check:{
      prompt:'最后一卷原来第 8 秒写完，唯一的测试位到第 10 秒才空。若这卷第 5 秒就写完，其他都不变，发布能提前多久？',
      choices:['提前 5 秒','没有提前','提前 3 秒'],correct:1,
      why:'两次都得等到第 10 秒才能测。早写完的 3 秒全花在排队上了。',
    },
  },
  s5:{
    guide:publish,
    lesson:({receipt,route,snapshot})=>{
      const dispatched=snapshot.some(s=>s.name===route&&s.open);
      const note=dispatched&&receipt!=='ok'?'当前回执'+(receipt==='old'?'报了 v7':'漏记了版本')+'，这份结果还不能收。':'请求发出后还要核对执行端实报的版本。';
      return '第 3 秒，甲已装好 v8。就绪即开放时可以派给甲，两台一起开放时要等到第 5 秒。'+note;
    },
    check:{
      prompt:'新版要求所有副本一起开放。三台机器分别第 2、4、7 秒装好，最早何时能派给第一台？',
      choices:['第 2 秒','第 4 秒','第 7 秒'],correct:2,
      why:'一起开放要等最后一台也装好。第一台虽早已就绪，也得等到第 7 秒。',
    },
  },
  s6:{
    guide:recover,
    lesson:({total})=>total?
      `同样交了 ${total} 份，保留记录只需补发 ${4-total} 份。记录全丢就得重做 4 份。想少重跑，重启后必须能逐份确认哪些已经交过。`:
      '没有已交答卷时，都得补发 4 份。若交了 2 份，有记录只需补发 2 份，丢掉记录就得重做全部 4 份。',
    check:{
      prompt:'六份任务有五份写出了文件，重启后只找到三份有效交卷凭证。按这里的规则，补发几份？',
      choices:['3 份','1 份','6 份'],correct:0,
      why:'程序能确认 3 份已交，剩下 6 减 3 等于 3 份。文件可能只写了一半，不能当作交卷凭证。',
    },
  },
};

export function systemsGuide(id,state,pending){
  const {guide,lesson,check}=labs[id];
  return {...guide(state,pending),lesson:lesson(state),check};
}
