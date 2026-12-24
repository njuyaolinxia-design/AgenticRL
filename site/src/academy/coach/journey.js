// The coach describes the current controls; the lab remains the only source
// of completion credit. A failed experiment is not an incorrect answer.
const aim=name=>'[data-aim="'+name+'"]';
const check=(prompt,choices,correct,why)=>({prompt,choices,correct,why});
const checks={
  j1:check('加法助手看到「17 加 51」，交出 68，判卷程序给 1 分。哪件事是动作？',
    ['看到题目','交出 68','得到 1 分'],1,'助手能选择交出什么答案。题目是观察，判卷给的分数是奖励。'),
  j2:check('1 号助手第 2 次调用工具，回信来晚了。该把哪条回信接到这次请求上？',
    ['1 号助手第 1 次','2 号助手第 2 次','1 号助手第 2 次'],2,'要同时对上助手编号和调用次数。信来得晚，只改变了到达顺序。'),
  j3:check('助手原先估计能得 0.5 分，这次实际得 1 分。只往结果靠近一半，新估值是多少？',
    ['0.75','1','1.5'],0,'还差 0.5 分，只补一半，也就是加 0.25。新的估值是 0.75。'),
  j4:check('这一步得 0 分。下一步估值 0.8，只计入一半。还没更新前，这一步要靠近的目标是多少？',
    ['0.2','0.4','0.8'],1,'目标是 0 ＋ 0.5 × 0.8 ＝ 0.4。之后往目标走几成，是更新时才决定的。'),
  j5:check('同一道题两份回答，一份得 1 分，另一份判分超时。要按原来两份算均分，先做什么？',
    ['把超时填成零分','让助手换个答案','查回原判分，必要时重判原卷'],2,'没有回信就还不知道得分。换个答案会改变比较对象。'),
  j6:check('20 份测试，拿到 16 份结果，其中 12 份通过。判定覆盖率是多少？',
    ['80%','75%','60%'],0,'覆盖率是拿到结果的 16 份除以全部 20 份。12 ÷ 16 才是有结果的成功率。'),
  crossing:check('助手只在老师要求时试新解法。怎么检查它自己是否学会选新解法？',
    ['只看被要求时选了几次','撤掉要求，看它自主选什么','多安排几次强制练习'],1,'练习时被要求的动作可能来自规则。撤掉要求，才能观察它现在如何选择。'),
};

function lookout({move,open=[]},pending){
  const lesson='看见礁石是观察，选择航向是动作。直行得 −1 分，绕开得 0 分，两种结果都有奖励记录。';
  if(move==null)return {
    key:'steer',seen:'船还在起点，前面有礁石。',ask:'还没划之前，小船知道了什么？',
    clue:'先把你看到的情况和准备做的事分开。',action:'在河图下面任选「直行」或「向右绕行」。',target:'.exp-options',lesson,
  };
  const detail=move?'向右绕开礁石，得 0 分':'直行撞上礁石，得 −1 分';
  const seen=detail+'。已翻开 '+open.length+' / 3 张记录。';
  const next=[0,1,2].find(i=>!open.includes(i));
  if(next===undefined&&pending.length)return {
    key:'reopen',lesson,seen,ask:'三张卡都开着，能再说说最后一张记录了什么吗？',
    clue:'重练要重新翻开一次记录。',action:'点第三张卡合上它，再点一次翻开。',target:aim('slip-2'),
  };
  if(next===undefined)return {
    key:'compare',seen,ask:'再换一个方向，哪两张记录会变？',
    clue:'礁石一直在那里，选择和得分却可能改变。',
    action:'点「'+(move?'直行':'向右绕行')+'」，对照动作和奖励。',target:aim('turn-'+(1-move)),lesson,
  };
  return {
    key:'slip'+next,seen,ask:['哪条消息在动手前就知道了？','哪件事是你让船做的？','哪条记录是划过以后才得到的分数？'][next],
    clue:['观察是选择前看到的信息。','动作就是自己做出的选择。','哪怕分数为零，也算收到了一次反馈。'][next],
    action:'点第 '+(next+1)+' 张卡，已经打开的先别合上。',target:aim('slip-'+next),lesson,
  };
}

function logbook({step=0,pick=null,received=4,repeated=false,solved=pick===(step===2?1:2),complete=received-3},pending){
  const wrong=pick!==null&&!solved;
  const lesson='船号和趟数都要对上。前四条里，第 1 条和第 3 条配成一趟。'+[
    '还有两趟在等消息。点「接收第5条消息」看看。','第 5 条与第 2 条也配上了。还剩哪一趟？','第 5 条配第 2 条，第 6 条配第 4 条。三趟都齐了。',
  ][received-4];
  // A reset of the journal, or a day change, can leave a later panel on
  // screen. Only the reset control can return to an earlier panel then.
  if(pending.some(i=>i<step||i===step&&solved))return {
    key:'back',seen:'你在第 '+(step+1)+' 步，这轮还要重新配对。',ask:'出发时要记住哪两个数字？',
    clue:'当日目标要分别记下这三步。重置只让小船回到开头。',action:'点实验右上角「重置」，重新从船号配起。',target:'.exp-reset',lesson,
  };
  if(step<2&&solved)return {
    key:step?'nextCount':'nextTrip',seen:step?'两条消息都是 1 号船的第 2 趟，配上了。':'出发和到岸都写着 2 号船，配上了。',
    ask:step?'几条消息交错着来，你打算按什么找同一趟？':'如果同一艘船今天跑两趟，还要记什么？',
    clue:'船号分清是哪艘船，趟数分清是哪次出发。',action:'点「下一步 · '+(step?'两艘船一起报信':'同一艘船跑两趟')+'」。',
    target:aim('next'),lesson,
  };
  if(step===0)return {
    key:'boat',wrong,lesson,seen:wrong?(repeated?'又选了 1 号船。咱们只看数字。':'你点了 1 号船到岸，上面出发的是 2 号船。'):'2 号船已经出发，下面是两艘船的到岸消息。',
    ask:'哪条消息的船号和出发时相同？',clue:repeated?'用手指对照「出发了」左边的数字，再看两条到岸消息里的数字。':'每艘船只报自己的消息。看船号，别按左右位置猜。',
    action:'点「2号船 到岸」那张卡。',target:aim('boat-2'),
  };
  if(step===1)return {
    key:'trip',wrong,lesson,seen:wrong?(repeated?'又选了第 1 趟。两张卡的船号都一样。':'这是 1 号船再次出发，你选的却是上次到岸的消息。'):'两条消息都写着 1 号船，这次是第 2 趟出发。',
    ask:'船没换，怎么区分两次到岸？',clue:repeated?'先遮住两边相同的「1号船」，只读「第几趟」。':'把「第几趟出发」和「第几趟到岸」里的数字配起来。',
    action:'点「1号船 第2趟到岸」。',target:aim('trip-2'),
  };
  if(!solved)return {
    key:'count',wrong,lesson,
    seen:!wrong?'收到 4 条消息。现在只数有去有回的趟数。':
      (repeated?'又选了 ':'你选了 ')+pick+' 趟。'+(pick===0?'再看看第 3 条到岸消息。':'两艘船都出发了，可不一定都到岸了。'),
    ask:pick===0?'第 3 条能找到同一趟的出发消息吗？':'先找「到岸」，再往上找同船同趟的「出发」，能配几对？',
    clue:pick===2?'第 2 条和第 4 条都写着出发。两条出发不能配成一趟。':'第 3 条是 1 号船第 1 趟到岸。找找它从哪一条出发。',
    action:'第 1 条和第 3 条能配对，其余还在等。点「1 趟」。',target:aim('count-1'),
  };
  const n=received-4;
  return {
    key:['fifth','sixth','rewind'][n],lesson,
    seen:'已收到 '+received+' 条消息，配齐 '+complete+' 趟。'+['第 2、4 条还在等。','第 5 条和第 2 条配上了。','第 6 条和第 4 条也配上了。'][n],
    ask:['再来一条到岸消息，怎么找到它的出发记录？','还差哪艘船的哪一趟？','以前四条为准，哪两趟还不能下结论？'][n],
    clue:'没等到回信，只能说结果还不知道。迟到不会把这趟变成失败。',
    action:n===2?'点「回到只收到前四条时」，再看哪些还在等。':'点「接收第'+(received+1)+'条消息」，看看哪一行补齐了。',
    target:aim(n===2?'rewind':'receive'),
  };
}

function learn({enabled,runs=[],updates=runs.filter(Boolean).length,value=1-0.5**updates},pending){
  const seen='到岸 '+runs.length+' 趟，共得 '+runs.length+' 分。更新 '+updates+' 次，估值 '+value+'。';
  const lesson=seen+'只到岸就会加分，勾选更新才让估值向 1 靠近一半。原地停船没试过，估值仍是 0。';
  if(pending.some(i=>runs.includes(i===1)))return {
    key:'rerun',lesson,seen,ask:'这一次想先试哪种划法？',clue:'重练时要重新观察对比的两种结果。',
    action:'点「重置」，再开始这一轮。',target:'.exp-reset',
  };
  if(runs.length===6)return {
    key:'reset',lesson,seen,ask:'总分和估值是同一个数吗？',
    clue:'六趟是这次的上限。重置清空这轮数值，已经观察到的步骤仍然算数。',
    action:'点「重置」'+(pending.length?'，再'+(pending.includes(0)?'不勾选更新':'勾选更新')+'划一趟。':'，可以换个次序比较。'),target:'.exp-reset',
  };
  // Follow the learner's choice if they try the checked run first.
  const update=pending.length===1?pending[0]===1:enabled;
  const switchIt=update!==enabled;
  return {
    key:(switchIt?'toggle':'row')+(update?'On':'Off'),lesson,seen,
    ask:update?'同样是加 1 分，这次估值会往哪儿走？':'只把分数记进总分，下一趟的估计会跟着变吗？',
    clue:'累计得分记录拿到过多少。估值预测下一次的结果，只有勾选并到岸后才更新。',
    action:switchIt?(update?'勾选':'取消勾选')+'「到岸后更新估值」。':
      '保持'+(update?'已勾选':'未勾选')+'，点「划到对岸 ＋1」。',
    target:aim(switchIt?'update':'row'),
  };
}

function bridge({step=0,discount=9,target=discount/20,estimate=discount/40},pending){
  const ratio=discount*10;
  const lesson='桥到岸的估值是 0.5。第二趟到桥，按 '+ratio+'% 计入，目标是 '+target+'。从 0 往目标走一半，起点估值变成 '+estimate+'。';
  if(step<3)return {
    key:['start','bank','backToBridge'][step],lesson,
    seen:['还在渡口，两步估值都是 0。','到桥得 0 分，桥到岸的估值也还是 0。','到岸得 1 分。桥到岸的估值变成 0.5，起点仍是 0。'][step]+'未来收益计入 '+ratio+'%。',
    ask:['第一桨没得分，后面的奖励怎么传回来？','要先走到哪儿，才知道过桥能拿几分？','下一次到桥时，能用上刚才学到的哪一个数？'][step],
    clue:'每一桨只更新刚走的那一步。先学桥到岸，再回头学渡口到桥。',
    action:'点「'+['第一趟 · 到桥','第一趟 · 到岸','第二趟 · 再到桥'][step]+'」。',target:aim('bridge'),
  };
  if(pending.length&&discount!==9)return {
    key:'resetDiscount',lesson,seen:'现在计入 '+ratio+'%，起点估值是 '+estimate+'。',
    ask:'同样走到桥边，折扣不同，估值会一样吗？',clue:'先回到初始的折扣，再换一个比例做比较。',
    action:'把「未来收益计入」先调回 90%。',target:aim('discount'),
  };
  return {
    key:'discount',lesson,seen:'第二趟到桥，计入 '+ratio+'%。起点估值是 '+estimate+'。',
    ask:'把未来的分数看得更重，起点的估值会变吗？',clue:'滑块决定未来那部分要算几成。目标算好后，更新仍然只走一半。',
    action:'把「未来收益计入」拖到 '+(discount===10?'0':'100')+'%，看「渡口到桥」的数字。',target:aim('discount'),
  };
}

function grading({mode=0,mean=[0.5,0.25,0.25,1/3,0.5][mode],gap=1-mean},pending){
  const lesson='B 超时却填 0，A 的分数仍是 1，和均分的差从 0.5 变成 0.75。重判 B 原卷拿回 1 分，差值才回到 0.5。';
  const seen=[
    '四份都判完了。','B 超时填了 0。','算完才跳过 B，它的假零分已经算进去了。',
    '先去掉 B，剩三份。','B 重判得 1 分。',
  ][mode]+'均分是 '+(mode===3?'1/3':mean)+'，A 比均分高 '+(mode===3?'2/3':gap)+'。';
  const missing=pending.filter(i=>mode!==[1,4][i]);
  const fill=missing.includes(0)||(!missing.length&&mode===4);
  if(fill)return {
    key:'zero',lesson,seen,ask:'A 没改答案。只改 B 的分数，A 和均分的差会变吗？',
    clue:'只改 B 的处理办法，盯住「A 减平均分」这一行。',action:'点「超时计零」，记下 A 和均分的差。',target:aim('rule-1'),
  };
  return {
    key:'regrade',lesson,seen,ask:'想知道这四份原卷的真实均分，还缺哪个结果？',
    clue:'假零分会拉低均分。直接删一份又会改变参与比较的卷数。',action:'点「重判 B 原卷」，再看 A 和均分的差。',target:aim('rule-4'),
  };
}

function evaluation({successes,failures,known=successes+failures,missing=100-known}){
  const seen='收到 '+known+' 趟结果。成功 '+successes+' 趟，失败 '+failures+' 趟，覆盖率 '+known+'%。';
  if(missing)return {
    key:'recover',seen,ask:'如果下一批找回的都是失败记录，覆盖率和成功率会一起升吗？',
    clue:'成功或失败都算有结果。每次找回 5 趟，出发总数仍是 100 趟。',
    action:'两个「补回 5 条」按钮都可以用。还要按 '+missing/5+' 次，直到未判定变成 0。',target:aim('recover'),
    lesson:'已知结果中成功率为 '+Math.round(successes/known*1000)/10+'%。还有 '+missing+' 趟未知，全体成功率可能在 '+successes+'% 到 '+(successes+missing)+'% 之间。',
  };
  return {
    key:'covered',seen,ask:'同样补齐 20 条，如果找回的结果不同，最后哪一项仍然一样？',
    clue:'有结果的趟数已与出发总数相同。换一种组合，覆盖率仍可达到 100%。',
    action:'点「重置」，换一种成功和失败的组合再试。',target:'.exp-reset',
    lesson:'100 趟都有结果了，两个成功率都等于 '+successes+'%。最初的 75% 只描述当时有结果的 80 趟。',
  };
}

const fmt=x=>Number(x.toFixed(4));
function routes({n,explore,gamma,alpha,curr,farTrips},pending){
  const seen='练了 '+n+' 趟，其中 '+farTrips+' 趟走远路。近岸估值 '+fmt(curr.near)+'，上桥 '+fmt(curr.far)+'。自主选'+curr.best+'。';
  const lesson='折扣为 '+gamma+' 时，远路的折扣回报为 '+gamma+'，近路为 0.4。'+
    (alpha===0?'学习率为 0，估值没有改变，平手时选近岸。':
      !farTrips?'本轮没试过远路，上桥的估值一直是 0。':
      '试走和自主选择分开看。本轮练完，自主选'+curr.best+'。');
  const noExplore='.pick-row button:first-child',tryFar='.pick-row button:last-child';
  if((pending.includes(0)&&explore)||(!pending.length&&explore&&gamma!==.3))return {
    key:'greedy',lesson,seen,ask:'拿走试远路的安排，小船还会自己去试吗？',
    clue:'每次换设置都从零重算。开头两边同分，平手选近岸。',
    action:'点「只走估值高的路」，看上桥的估值。',target:noExplore,
  };
  if(!explore)return {
    key:'explore',lesson,seen,ask:'远路还没被走过，怎样给它一次机会？',
    clue:'在练习时有意走一次陌生的路，才有机会学到沿途的结果。',
    action:'点「偶数趟试远路」，看练习表里走过哪些路。',target:tryFar,
  };
  if(gamma!==.3)return {
    key:'discount',lesson,seen,ask:'远岸的 1 分要等一桨才拿到。打折后，还比眼前的 0.4 分高吗？',
    clue:'折扣决定未来得分折算为多少。保持「偶数趟试远路」，只改变折扣。',
    action:'拖动「折扣 γ」到 0.3，看程序自主选哪条路。',target:'input[aria-label="折扣 γ"]',
  };
  if(alpha===0)return {
    key:'rate',lesson,seen,ask:'即使有新经历，估值也一定会变吗？',
    clue:'学习率为 0，每次都停在旧估值。',action:'把「学习率 α」调到 0.5 后再看。',target:'input[aria-label="学习率 α"]',
  };
  if(n<4)return {
    key:'trials',lesson,seen,ask:'第一次上桥时，桥上到岸的分数已经学到了吗？',
    clue:'第一次上桥后才学到桥到岸的估值。再试一次上桥，才能用上它。',
    action:'把「练习趟数」调到 6 趟，比较第 2 趟和第 4 趟。',target:'input[aria-label="练习趟数"]',
  };
  return {
    key:'compare',lesson,seen,ask:'只改折扣，出发时对远路的评价会怎样变？',
    clue:'比较时保持趟数和学习率不变。',action:'把「折扣 γ」改回 0.9，看看评估选路。',target:'input[aria-label="折扣 γ"]',
  };
}

const guides={j1:lookout,j2:logbook,j3:learn,j4:bridge,j5:grading,j6:evaluation,crossing:routes};
export function journeyGuide(id,state,pending){
  return {wrong:false,check:checks[id],...guides[id](state,pending)};
}
