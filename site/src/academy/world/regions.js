// A location's position is expressed as a percentage of eight-realms.webp.
// Each exercise is deterministic. No learner data or runtime model calls.
export const regions=[
  {
    id:'ferry', place:'问津渡', skill:'强化学习', spirit:'引路锦鲤', pos:[19,84], title:'雾中第一桨',
    reward:'观水印', power:'在百工坊查看排队情况，找到第 24 份代码补丁。',
    tool:'先分清看到的、选择的和得到的分数，再连成一步。',
    modules:[1,2,4,5,6,9], journey:[1,2,3,4,5,6], systems:[], chapters:[], frameworks:[],
    link:['回到入门第一关','/journey/1/'],
    story:'跟着锦鲤划两桨过江。看见了什么，选了哪个方向，得了几分？写代码的 AI 也会留下这三类记录。',
    moves:['划船过江', '给记录分类', '看懂测试结果'],
  },
  {
    id:'mill', place:'百工坊', skill:'训练流水线', spirit:'水车灵獭', pos:[50,88], title:'水车停不下来',
    reward:'疏流印', power:'在归档塔验印，在问道峰筛掉过期的答卷。',
    tool:'每秒送来的比处理的少，排队的答卷才会越来越少。',
    modules:[7,8], journey:[], systems:[1,2,3], chapters:[], frameworks:['transferqueue','openrlhf'],
    link:['自己调一次队列','/systems/3/'],
    story:'灵獭送卷快，水车批卷慢，答卷越堆越高。你来调慢送卷速度，再查一份答卷什么时候才排到。',
    moves:['还剩几份', '清空积压', '找到第 24 份'],
  },
  {
    id:'kiln', place:'赤炉山', skill:'显存与推理', spirit:'吞火狻猊', pos:[83,82], title:'多一格要多一页？',
    reward:'量炉印', power:'在云枢关看两边何时准备好，查每单落后几个版本。',
    tool:'每条请求按整页算，没填满也占一页。用总空间除以一条占的空间，取整数部分。',
    modules:[10,11,12], journey:[], systems:[4], chapters:['memory','hardware','parallel','inference'], frameworks:[],
    link:['操作 KV 缓存估算器','/docs/advanced/inference/'],
    story:'显卡的存储空间叫显存。炉子代表这块空间，帮狻猊算算最多能同时存下几条请求的数据。',
    moves:['能放几条', '多开一页', '腾出空间'],
  },
  {
    id:'gate', place:'云枢关', skill:'异步调度', spirit:'传信仙鹤', pos:[84,45],title:'两关换新模型',
    reward:'验令印', power:'去明镜湖找出缺分的卷子、核对评分规则、算出差值总和。',
    tool:'要查一份答案到底用了哪版模型，就按单号查实际作答时留下的记录。',
    modules:[13,14,15],journey:[],systems:[5],chapters:['hybrid','async'],frameworks:['areal','slime','laminar'],
    link:['试着切换两份权重','/systems/5/'],
    story:'仙鹤送来新模型，两座关口却要花不同的时间才能装好。什么时候能接单？哪一版模型真的答了题？',
    moves:['何时放行', '核对版本', '选两份答卷'],
  },
  {
    id:'lake',place:'明镜湖',skill:'算法与数值',spirit:'镜中灵狐',pos:[49.5,53],title:'镜里的假零分',
    reward:'明辨印', power:'在竹隐林找到账目，分清哪些记录会被清掉、哪些还需核实。',
    tool:'没收到成绩就先留空。先确认整组有几份卷、哪些已经判完，再算平均分。',
    modules:[3,8,9],journey:[5],systems:[2],chapters:['objectives','mismatch'],frameworks:['rllm'],
    link:['拆开 GRPO 目标','/docs/advanced/objectives/'],
    story:'一份答卷迟迟没有分数，灵狐把空白变成了零。看一看，这个假零分怎样改变其他三份卷和平均分的差距。',
    moves:['找出假零分', '补判原卷', '找平均分'],
  },
  {
    id:'bamboo',place:'竹隐林',skill:'工具与沙箱',spirit:'竹叶青',pos:[18.5,55],title:'竹简上的第二笔',
    reward:'查账印', power:'在归档塔同查两本账，在问道峰对齐实验条件、补全记录。',
    tool:'每笔操作都有编号。重试前先按编号查账，不确定是否成功时，停下来核实。',
    modules:[16,17,18],journey:[],systems:[1,6],chapters:['sandbox'],frameworks:['uni-agent','roll','belayer'],
    link:['读懂工具执行边界','/docs/advanced/sandbox/'],
    story:'你请程序记一笔账，却一直没收到回信。跟着竹叶青查原账，避免同一笔钱记两次。',
    moves:['按号查账', '重建工作间', '还要重试吗'],
  },
  {
    id:'tower',place:'归档塔',skill:'故障恢复',spirit:'窃印雷鸦',pos:[21,24],title:'失落的交卷印',
    reward:'复卷印', power:'去赤炉山逐页核账，回收已结束请求的缓存。',
    tool:'草稿能找回，不代表答案已提交。先看整组是否结束，再看有几份确认交卷。',
    modules:[19,20],journey:[],systems:[6],chapters:['observability','recovery'],frameworks:['verl','agent-lightning'],
    link:['查两版 verl 源码','/docs/labs/verl-reissue/'],
    story:'雷鸦卷走了交卷印。重启训练后，有草稿的答卷还要重做吗？试试两种恢复办法，再查一笔可能重复的账。',
    moves:['谁已交卷', '印章丢了', '整组结束了吗', '别记两次账'],
  },
  {
    id:'peak',place:'问道峰',skill:'实战与复现',spirit:'守峰白龙',pos:[63,20.5],title:'白龙的验收单',
    reward:'求证印', power:'回问津渡追查每一桨留下的凭据。',
    tool:'同样条件下比每秒能用多少份。保留每次测量的结果，写清出了问题怎么恢复。',
    modules:[19,20,21,22],journey:[6],systems:[4,6],chapters:['capstone'],frameworks:[],
    link:['查看双卡综合实验','/docs/advanced/capstone/'],
    story:'白龙想知道新方案有没有变快。数一数每秒真正能用的答案，再用相同的条件多测几次。',
    moves:['哪种更快', '同时做几份', '公平比三次', '提交报告'],
  },
];

// Former editions automatically granted a rank on collecting seals.
export const oldRank=seals=>['凡人','炼气','筑基','结丹','结丹','元婴','元婴','化神','问道'][seals];
export const ranks=['凡人','炼气','筑基','结丹','元婴','化神','返虚','问道','大师'];
export const rank=count=>ranks[count];
export const trialPath=id=>'/world/?realm='+id+'&trial=1';

export function nextRank(count,floor=0) {
  const n=Math.max(count,floor)+1;
  return n<=regions.length?{name:rank(n),need:n-count}:null;
}

// All rounds remain playable out of order, even without the optional seals.
export const clues={
  ferry:['看清深水区再动桨。绕过礁石后，还要朝渡口靠岸。','先找出你主动做的事。剩下两条，一条说你看见了什么，一条说得了几分。','谁在发消息？AI 发出的指令是动作，收到的新情况叫观察，评分才是奖励。'],
  mill:['每秒积压 = 每秒送入 − 每秒批完。再乘经过的秒数。','要在 20 秒消掉 40 份，水车每秒要给旧卷留几个位置？','把每秒可用的 8 个位置依次编号。第二批用到 16 号，下一批从几号开始？'],
  kiln:['一条请求占 2048 ÷ 16 = 128 页。每页占 2 MiB。算出一条占多少，再用总空间除以这个数。', '每条请求都要多开一页。先撤下一条，再看剩下的空间够不够重新放回它。', '只收回已结束请求的页。小炉总共能腾出 5 页，试试哪两单加在一起刚好够用。'],
  gate:['两座关都要装好新模型。从较慢的那座刚就绪时放行。', '有 v8 回执的收下，版本错误的隔离，没有回执的待查。', '第 5 秒还没到齐。再看第 6 秒，哪些卷的版本和训练版本相同，或只比它小 1？'],
  lake:['查回执。只有超时那份要把伪造的 0 分留空。', '保留丁卷原稿和原判题器版本，只补判分。', '四份相加除以四。每份都减去同一个均值时，四份差值加起来是 0。'],
  bamboo:['先点编号 17，看看这笔账有没有记上。已经记上就取回成功凭据。', '工作间里的文件和运行中的程序会被清掉。账簿在另一台机器上。', '已入账就拿旧凭据，结果不明就暂停。确定没执行且可安全重试，用原编号再发。'],
  tower:['只选有「交」字的卷。还要补几份，用 4 减去你选的份数。','想象四份卷的「交」字都消失了。用 4 减去还能读到的印数。','先查整组状态。整组完成就不再发，否则按有效印计算。','找同一操作编号的外部回执。重建工作区不会撤销外部写入。'],
  peak:['新版只收 v8。每卷 24 份，把两卷 v7 排除，再按各自耗时比较。', '先排除过期率高于 10% 的档位，再从合格档里挑每秒可用份数最高的。', '两种方案要用同一台机器、同一套题，只改同时做几份。跑完三组再比平均值。', '新方案落后那次也要留在报告里。看表头，原来同时做几份？'],
};

// The first three stops form a short path through one agent's lifecycle.
export const route=['ferry','mill','tower','kiln','gate','lake','bamboo','peak'];
export const byId=id=>regions.find(r=>r.id===id);
// Journal links number moves from 1. A saved count unlocks exactly that many
// replays and the first unfinished move, never the rest of the encounter.
export function openingRound(region, cleared, requested, replay=false) {
  if (replay) return 0;
  const index = region.moves.findIndex((_, i) => requested === String(i + 1));
  if (index >= 0 && index <= cleared) return index;
  return cleared === region.moves.length ? 0 : cleared;
}
export const supports = {
  ferry:['peak'], mill:['ferry'], tower:['mill','bamboo'], kiln:['tower'],
  gate:['kiln'], lake:['gate'], bamboo:['lake'], peak:['mill','bamboo'],
};
export const totalMoves=regions.reduce((n,r)=>n+r.moves.length,0);
