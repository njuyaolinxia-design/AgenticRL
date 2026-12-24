// All numbers are classroom inputs. A realm, level and seed fully reproduce
// a drill. Keep the payload serializable so replay need not call a service.
const permutations=[[0,1,2],[2,0,1],[0,2,1],[2,1,0],[1,0,2],[1,2,0]];
function pick(seed,title,question,hint,options,answer){
  const order=permutations[seed%permutations.length];
  return {title,question,hint,choices:order.map(i=>options[i][0]),correct:order.indexOf(answer),
    feedback:order.map(i=>options[i][1]),reason:options[answer][1]};
}
function math(title,question,unit,correct,hint,reason,examples){
  // Multiple wrong approaches may lead to the same number. Give the learner
  // a check to perform, not an assertion that we know how they calculated it.
  const feedback={};
  for(const [n,text] of examples)if(n>=0&&n!==correct&&!feedback[n])feedback[n]=text;
  return {title,question,unit,correct,hint,reason,feedback};
}

function ferry(level,k){
  const a=12+k%29,b=4+k%7;
  if(level===1){
    const i=k%3,roles=['观察','动作','奖励'];
    return pick(k,'跟助手看一步','助手只答一次。下面哪条是这一步的「'+roles[i]+'」？',
      '按先后分三步想。收到了什么？做了什么？得了几分？',[
        ['看到题目「'+a+' 加 '+b+'」','题目是动手前看到的信息，属于观察。'],
        ['主动交出答案 '+(a+b),'交出答案是助手自己选择做的事，属于动作。'],
        ['判卷程序给了 1 分','这 1 分是行动后环境给的反馈，属于奖励。'],
      ],i);
  }
  if(level===2){
    const points=4+k%5,cost=1+k%3;
    return math('一轮要算几笔','这次尝试只记两笔。助手用工具扣 '+cost+' 分，最后答对加 '+points+' 分。直接相加，这次净得几分？',
      '分',points-cost,'把扣分记成负数，最后一次的得分只是其中一笔。',
      '工具记 −'+cost+'，答对记 +'+points+'，两笔相加是 '+(points-cost)+' 分。',[
        [points,'你写的是答对那一笔，再扣掉工具开销。'],[points+cost,'扣分的方向反了。工具花掉的分数要从奖励中减去。'],
        [cost,'这是工具开销，还要把答对那笔算进来。'],
      ]);
  }
  const id=31+k%57,round=2+k%6;
  return pick(k,'回信送错了桌','第 '+id+' 题第 '+round+' 次尝试的判分迟到了。归档要同时核对题号和尝试次数。该把哪条分数接回这次动作？',
    '不同题都可能再试一次，同一道题也可能试多次。两个编号都要对。',[
      [id+' 号 · 第 '+(round-1)+' 次 · 0 分','题号相同，但这是上一次尝试的分数。'],
      [(id+1)+' 号 · 第 '+round+' 次 · 1 分','次数相同，题号却属于旁边的另一题。'],
      [id+' 号 · 第 '+round+' 次 · '+(k%2)+' 分','题号 '+id+' 和第 '+round+' 次两项吻合。按编号配对，迟到的分数也不会接错。'],
    ],2);
}

function mill(level,k){
  const rate=4+k%7;
  if(level===1){
    const i=k%3;
    return pick(k,'队伍在变长吗','门前已有 6 份卷。下一秒先送来 '+(rate+1-i)+' 份，随后判完 '+rate+' 份，没人离队。队伍怎么变？',
      '进一份就添一份，判完一份就少一份。比较这一秒的两笔。',[
        ['变长','送进来的多于判完的，队伍才变长。'],['一样长','送来和判完一样多，队伍才保持原长。'],['变短','判完的多于送来的，队伍才变短。'],
      ],i);
  }
  if(level===2){
    const start=4+k%8,seconds=2+k%5,serve=rate+[-2,1,4][k%3];
    const end=Math.max(0,start+(rate-serve)*seconds);
    return math('数到最后一秒','原来有 '+start+' 份等判。每秒先送来 '+rate+' 份，最多判 '+serve+' 份，卷不够就停。'+seconds+' 秒后还有几份等判？',
      '份',end,'先算一秒队伍增减几份，再算这几秒。队伍最短是零。',
      '每秒来 '+rate+' 份，最多判 '+serve+' 份。'+start+' ＋ ('+rate+' − '+serve+') × '+seconds+' 不能低于零，所以剩 '+end+' 份。',[
        [start+rate*seconds,'送来的都算上了。还要扣除这几秒实际判掉的卷。'],
        [start+rate-serve,'这个数只算了一秒。后面的每秒还会继续进卷、判卷。'],
        [(rate-serve)*seconds,'别漏掉开工前已在排队的 '+start+' 份。'],
      ]);
  }
  const gap=3+k%5,net=1+k%2,times=[rate,rate+gap,rate+1];
  if(k%2)[times[1],times[2]]=[times[2],times[1]];
  return math('最先做完的卡','三张显卡同时开始，依次用时 '+times.join('、')+' 秒。全部算完才开始交换结果，交换用 '+net+' 秒。第一张卡算完到开始交换之间空等几秒？',
    '秒',gap,'先找最慢的那张卡。交换开始后就不算空等了。',
    '第一张在第 '+rate+' 秒算完，最慢的在第 '+(rate+gap)+' 秒算完。两者相差 '+gap+' 秒。',[
      [gap+net,'你把交换的时间也算进等待了。两段要分开。'],[rate+gap,'这是三张卡都算完的时刻，还要减去第一张卡自己计算的时间。'],
      [1,'有张卡只慢一秒，但必须等最后一张卡算完。'],
    ]);
}

function kiln(level,k){
  const base=7+k%6,reserve=1+k%2,per=2+k%4;
  if(level===1)return pick(k,'新增一份回答','显卡上已装好模型，固定预留 '+reserve+' GiB。现在多接一份答案，单独给它存上下文。随这一份增加的是哪笔显存？',
    '哪些只要开工就得备好？哪些是每位客人各占一份？',[
      ['模型本身','同一张卡上的这份模型已经装好，多个请求共用。'],
      ['这份答案的缓存','每份回答要各存自己的中间结果。这种按请求增加的开销会限制并发量。'],
      ['固定预留空间','这里的预留量事先定好，不随请求数变化。'],
    ],1);
  if(level===2){
    const size=3+k%8,card=base+reserve+per*size+per-1;
    return math('还能同时开几份','一张卡有 '+card+' GiB。模型占 '+base+' GiB，另留 '+reserve+' GiB 不能用。每份缓存独占 '+per+' GiB，最多同时写几份？',
      '份',size,'总量先扣掉模型和预留，再看剩下的能凑几整份。',
      '可用 '+(card-base-reserve)+' GiB。每份 '+per+' GiB，能放 '+size+' 份，余 '+(per-1)+' GiB。',[
        [card-base-reserve,'算出的是可用显存，还要除以每份的开销。'],
        [size+1,'余下的空间不够一整份。检查有没有动用预留的显存或向上取整。'],
        [Math.floor(card/per),'先扣掉固定占用，再按每份缓存分配。'],
      ]);
  }
  const seconds=2+k%3,arrive=2+k%4,extra=2+k%5,old=extra*seconds-1,slots=arrive+extra;
  return math('给清队任务选卡','开工前积压 '+old+' 份。每秒先来 '+arrive+' 份，每个工位每秒能处理一份。要在 '+seconds+' 秒内全部清空。每个工位占 '+per+' GiB，模型和预留合计 '+base+' GiB。至少要几 GiB？',
    'GiB',base+slots*per,'先数这段时间总共要处理多少份。工位数向上取整，再加固定占用。',
    '共 '+(old+arrive*seconds)+' 份，分 '+seconds+' 秒，至少开 '+slots+' 个工位。显存为 '+base+' ＋ '+slots+' × '+per+' ＝ '+(base+slots*per)+' GiB。',[
      [slots,'你算到了工位数。把它换算成缓存占用，再加固定占用。'],[slots*per,'工位的缓存算完了，还要装下模型和预留。'],
      [base+(slots-1)*per,'工位不能拆开。平均每秒还有零头时，必须多开一个工位。'],
      [base+arrive*per,'这样只能接住新卷，开工前的积压还没消掉。'],
    ]);
}

function gate(level,k){
  const early=2+k%6,late=early+2+k%3,version=9+k%20;
  if(level===1)return pick(k,'等第二张回执','两台机器约好一起切换。甲在第 '+early+' 秒装好，乙在第 '+late+' 秒装好。第 '+(early+1)+' 秒收到只用新版的请求，怎么办？',
    '先看放行规则是分别开放还是一起开放。',[
      ['直接发给甲','甲已准备好，但两台约好一起开放。不能提前只开一边。'],
      ['直接发给乙','乙还没装好新版，接了单可能用错模型。'],
      ['先排队等两台都就绪','共同开放要等最后一张回执。到第 '+late+' 秒，才能把请求交给任一台。'],
    ],2);
  if(level===2){
    const arrival=early-1,times=k%2?[late,early]:[early,late];
    return math('一封请求等多久','第 '+arrival+' 秒请求到达。两台机器在第 '+times.join('、第 ')+' 秒就绪，两台都好才能接单，就绪当秒可发。这封请求等几秒？',
      '秒',late-arrival,'放行取较晚的时刻，等待从请求到达时算。',
      '第 '+late+' 秒才齐。请求从第 '+arrival+' 秒等到第 '+late+' 秒，等了 '+(late-arrival)+' 秒。',[
        [late,'这是放行时刻。请求没有从第零秒开始等。'],[1,'只等到了较早就绪的一台。两台要一起开放。'],[late-early,'这是两台就绪的时间差。请求在更早时就来了。'],
      ]);
  }
  const fresh=2+k%5,lag=3+k%4,old=4+k%3,limit=1+k%2;
  return math('异步队列验票','训练用 v'+version+'。只收有作答版本记录、最多落后 '+limit+' 版的卷。v'+version+' 有 '+fresh+' 份，v'+(version-limit)+' 有 '+lag+' 份，v'+(version-limit-1)+' 有 '+old+' 份，另有 1 份没写版本。能收几份？',
    '份',fresh+lag,'用训练版本减作答版本。差值等于上限也合格，查不到版本的先放一边。',
    'v'+version+' 和 v'+(version-limit)+' 可收，合计 '+(fresh+lag)+' 份。v'+(version-limit-1)+' 已经过期，缺记录的还不能判断。',[
      [fresh,'还可以接纳恰好落后 '+limit+' 版的那组。'],[fresh+lag+1,'没写版本的那一份，不能推断它用了最新版。'],
      [fresh+lag+old,'每份都有版本也不代表都能收。查查最早那一组落后了几版。'],
    ]);
}

function lake(level,k){
  const id=11+k%31;
  if(level===1)return pick(k,'一张空白判分条','四份答卷要用完整的组均分。'+id+' 号得零分，'+(id+1)+' 号判分超时，其余都判完了。现在先做什么？',
    '有分数的卷子里也可以有零。没收到结果才需要补查。',[
      ['给超时卷填零','超时只说明没及时收到分数。填零可能让另外几份看起来更好。'],
      ['拿 '+(id+1)+' 号原卷查回判分','超时卷要查回原判分，必要时按原规则补判。已有的零分也要保留。'],
      ['先让 '+id+' 号重答','这份已经得到了零分。换一次回答会改变这组原始数据。'],
    ],1);
  if(level===2){
    const back=k%2,one=1+Math.floor(k/2)%2,marks=[1,one-1,0];
    const sum=one+back;
    return math('把漏掉的分数放回去','同一道题写了四份。三份依次得 '+marks.join('、')+' 分，最后一份原来超时，现在查回 '+back+' 分。四份的均分是多少？',
      '分',sum/4,'把补回的分数放回原位置，四份都要算。总分除以四。',
      '四份共 '+sum+' 分，除以 4，均分是 '+(sum/4)+'。零分也占一份。',[
        [sum,'总分还要分到四份答卷上。'],[one/4,'查回来的分数有没有加进总分？超时并不表示得零分。'],
        [1,'只算得 1 分的答卷会高估均分。得零分的也要进入分母。'],
      ]);
  }
  const a=14+k%23,b=8+k%7,total=a+b;
  return pick(k,'把算错和读错分开','标准答案是 '+a+' ＋ '+b+' ＝ '+total+'。判分程序应读取最终数字，再按数值比较。哪条记录最能说明它在读取这一步出了错？',
    '对照回答写下的数字和程序取出的数字，再看比较结果。',[
      ['回答 '+(total+1)+'，读成 '+(total+1)+'，得 0 分','读出的数字和回答相同。核对答案后就能发现，是助手算错了。'],
      ['回答 '+total+'，读成 '+total+'，得 0 分','程序读对了数字。接下来要查比较或计分环节。'],
      ['回答 '+total+'，读成 '+(total%10)+'，得 0 分','助手答对了，程序却只读出个位。先固定原卷查数字提取，再用真错答复测。'],
    ],2);
}

function bamboo(level,k){
  const a=11+k%27,b=7+k%8,code=42+k%57;
  if(level===1)return pick(k,'是哪一方写的','助手请加法工具算 '+a+' 加 '+b+'，调用号是 '+code+'。哪段内容来自工具？',
    '追踪消息的发送者。助手先发请求，工具返回数字，助手再写最终答案。',[
      ['助手发出「请算 '+a+' 加 '+b+'」','这是助手发出的请求。工具收到请求后才开始计算。'],
      ['工具返回「'+code+' 号结果 '+(a+b)+'」','这条由工具返回。即使助手最后写下同一个数字，来源仍然不同。'],
      ['助手提交「答案是 '+(a+b)+'」','这是助手用自己的身份提交的答案。数字相同，发送者却不同。'],
    ],1);
  if(level===2){
    const intro=3+k%5,call=4+k%8,reply=1+k%3,final=2+k%4;
    return math('圈出助手写的词元','把文字切成小块，每块叫一个词元。这次只对助手写的部分计分。用户题目 '+intro+' 块，助手发请求 '+call+' 块，工具回信 '+reply+' 块，助手最后回答 '+final+' 块。计几块？',
      '块',call+final,'找出两段由助手自己写的内容。给工具发消息也是一次动作。',
      '发请求 '+call+' 块，加上最后回答 '+final+' 块，共 '+(call+final)+' 块。用户题目和工具回信只用来读。',[
        [final,'别漏掉向工具发请求的那一段。'],[call,'助手拿到回信后还自己写了一段。'],[call+final+reply,'回信虽然出现在对话中，作者却是工具。'],
        [intro+call+reply+final,'整段对话都能读到，本轮只对助手自己写的部分计分。'],
      ]);
  }
  const status=k%3;
  return pick(k,'回执没到，账记上了吗','助手发出 '+code+' 号记账请求后超时。重复执行会多记一笔。查原账得知「'+
    ['已入账，有原回执','账本暂时读不到','确认没有执行，旧请求已取消，可用原号重试'][status]+'」。下一步怎么办？',
    '已完成就拿回原结果，状态不明先查证，确认原请求不会再执行才考虑重试。',[
      ['取回原回执交给助手','已经入账才有成功回执可取。不能凭超时猜测成功。'],
      ['先暂停，等能查清再处理','状态查不清时再次执行可能多记一笔。已查清时可按结果继续。'],
      ['用 '+code+' 号重新发送一次','只有确认原请求没执行、不会再执行且允许重试，才能再发。这能避免重复入账。'],
    ],status);
}

function tower(level,k){
  const id=22+k%64;
  if(level===1)return pick(k,'草稿算交卷吗','工坊只认交卷成功的记录。重启后找到下面三条日志，哪一份能确认已经交卷？',
    '写文件、发请求、收到提交成功是三个不同的时刻。',[
      [id+' 号 · 草稿已保存','能读回草稿说明写过答案，还需要交卷成功的依据。'],
      [(id+1)+' 号 · 已发送，没收到回执','请求发出了，结果仍然未知。要去接收端核实。'],
      [(id+2)+' 号 · 收到交卷成功回执','交卷成功回执能证明接收端确实收下了这份。'],
    ],2);
  if(level===2){
    const total=5+k%8,done=1+Math.floor(k/2)%4;
    return math('进行中的一组缺几份','一组要交 '+total+' 份答案。重启时这组还在进行，全部都有草稿，只有 '+done+' 个不同单号确认已交卷。按缺口补发，要补几份？',
      '份',total-done,'数不同单号的成功回执。需要的总份数减去已确认份数。',
      '整组还在进行，需要补 '+total+' − '+done+' ＝ '+(total-done)+' 份。这里能确定数量，不能推断重跑的是哪些编号。',[
        [0,'都有草稿也可能没交卷。先查看成功回执。'],[total,'确认交过的不用再补。'],[done,'这是已经交齐的那部分，问题问的是缺口。'],
      ]);
  }
  const first=1+k%5*10,size=3+k%6,steps=2+k%7;
  return math('停电后从哪题接着学','从第 '+first+' 题开始，按号连续训练，每步学 '+size+' 题。第 '+steps+' 步完整提交，第 '+(steps+1)+' 步只写了一半。恢复最新完整存档，下一题几号？',
    '号',first+size*steps,'先找最后完整提交的步数。它已学过多少题？把这个数量加到开头的题号上。',
    '完整提交 '+steps+' 步，共学过 '+(size*steps)+' 题。从第 '+first+' 题往后数，下一题是 '+(first+size*steps)+' 号。',[
      [first+size*(steps+1),'最后那一步只写了一半。把它当成完整存档会跳过一批题。'],
      [first+size*steps-1,'这是上次已交的最后一题。往后移一题才是续跑起点。'],
      [size*steps,'你得到的是已学过的题数。把最初的题号也加上。'],
    ]);
}

function peak(level,k){
  const bad=2+k%5,kept=15+k%16,total=bad+kept;
  if(level===1)return pick(k,'哪一笔算交付','这轮写完 '+total+' 份，验收退回 '+bad+' 份，其余都能用于训练。哪项是这轮的有效交付量？',
    '验收没通过的不会送进训练。',[
      [total+' 份','这是写完的总量，里面还包括被退回的答案。'],
      [bad+' 份','这是被退回的数量，不能拿去训练。'],
      [kept+' 份','写完的 '+total+' 份中扣掉退回的 '+bad+' 份，才是可用的 '+kept+' 份。'],
    ],2);
  if(level===2){
    const seconds=4,valid=kept,wait=1+k%2;
    return math('每秒真正交几份','从开始到结束共 '+seconds+' 秒，已含等待 '+wait+' 秒。写完 '+total+' 份，其中 '+bad+' 份被退回。平均每秒交付几份有效答案？',
      '份/秒',valid/seconds,'分子只数验收通过的，分母从开始计到结束，等待也算时间。',
      '有效 '+total+' − '+bad+' ＝ '+valid+' 份。除以整段 '+seconds+' 秒，每秒 '+valid/seconds+' 份。',[
        [valid,'这是有效总量，别忘了换算到每秒。'],[total/seconds,'你算出的是每秒写完数，还没扣退回的。'],
        [Number((valid/(seconds-wait)).toFixed(2)),'等待也占用交付时间，不能从总时长里扣掉。'],
      ]);
  }
  const gen=2+k%5,train=3+Math.floor(k/2)%5,n=3+k%4,slow=Math.max(gen,train),time=gen+train+(n-1)*slow;
  return math('两台机器接力','甲每批用 '+gen+' 秒生成答案，乙等该批生成完再用 '+train+' 秒训练。各自一次做一批。乙训练时甲能同时生成下一批，中间可排队，交接不耗时。从空队列开始，最快几秒训完 '+n+' 批？',
    '秒',time,'画两行时间线。第一批要依次过两台机器，后面相邻两批的完成时间由慢的一段决定。',
    '第一批用 '+(gen+train)+' 秒，之后每 '+slow+' 秒完成一批。总共 '+(gen+train)+' ＋ '+(n-1)+' × '+slow+' ＝ '+time+' 秒。',[
      [n*(gen+train),'你把每批都串起来了。乙训上一批时甲可以生成下一批。'],
      [n*slow,'还差开头等第一批生成，或最后一批在乙机收尾的时间。画出第一批完整经过的两段。'],
      [gen+train,'这是第一批的完成时间。后面还有 '+(n-1)+' 批。'],
    ]);
}

const realms={ferry,mill,kiln,gate,lake,bamboo,tower,peak};
export function drill(id,level=1,seed=0){
  if(typeof id!=='string'||!Object.hasOwn(realms,id))throw new RangeError('未知区域');
  if(![1,2,3].includes(level))throw new RangeError('难度需要在 1 到 3 之间');
  if(!Number.isInteger(seed)||seed<0||seed>999999)throw new RangeError('换题编号超出范围');
  return {id,level,seed,...realms[id](level,seed)};
}

export function judge(task,value){
  const select=Array.isArray(task.choices);
  const invalid=()=>({ok:false,invalid:true,message:select?'请先选一项，再交给师父。':'请填非负数，最多两位小数，不用写单位。'});
  if((typeof value!=='number'&&typeof value!=='string')||Object.is(value,-0))return invalid();
  const input=String(value).trim().replace(/[０-９]/g,d=>String(d.charCodeAt(0)-0xff10)).replace(/．/g,'.');
  if(!(select?/^\d$/:/^(?:\d{1,8}(?:\.\d{1,2})?|\.\d{1,2})$/).test(input))return invalid();
  const n=Number(input);
  if(select&&n>=task.choices.length)return invalid();
  if(n===task.correct)return {ok:true,message:task.reason};
  const note=task.feedback[n];
  if(select)return {ok:false,message:note};
  return {ok:false,message:note||('你填的 '+n+' '+task.unit+(n>task.correct?' 偏多。':' 偏少。')+task.hint)};
}
