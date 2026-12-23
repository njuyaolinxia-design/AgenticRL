// A location's position is expressed as a percentage of eight-realms.webp.
// Each exercise is deterministic. No learner data or runtime model calls.
export const regions=[
  {
    id:'ferry', place:'问津渡', skill:'强化学习', spirit:'引路锦鲤', pos:[19,84], title:'雾中第一桨',
    reward:'观水印', power:'去百工坊查水账，追踪第 24 份补丁。',
    tool:'先分清看到的、选择的和得到的分数，再连成一步。',
    modules:[1,2,4,5,6,9], journey:[1,2,3,4,5,6], systems:[], chapters:[], frameworks:[],
    link:['回到入门第一关','/journey/1/'],
    story:'雾封渡口，锦鲤只肯为会看水势的人引路。划两桨过江，再看看写代码的 AI 怎样走出这两步。',
    moves:['雾中掌舵', '重排航簿', '换船试法'],
  },
  {
    id:'mill', place:'百工坊', skill:'训练流水线', spirit:'水车灵獭', pos:[50,88], title:'水车停不下来',
    reward:'疏流印', power:'在归档塔验印，在问道峰核算有效吞吐。',
    tool:'先算每秒多出多少。要消掉旧积压，流入还得低于处理能力。',
    modules:[7,8], journey:[], systems:[1,2,3], chapters:[], frameworks:['transferqueue','openrlhf'],
    link:['自己调一次队列','/systems/3/'],
    story:'灵獭把水车越摇越快，待训练的答卷却越堆越高。接管水闸，再找出第 24 份补丁去了哪一批。',
    moves:['预判积压', '调闸清仓', '追踪补丁'],
  },
  {
    id:'kiln', place:'赤炉山', skill:'显存与推理', spirit:'吞火狻猊', pos:[83,82], title:'一字占一页？',
    reward:'量炉印', power:'在云枢关标出就绪时刻，核对每单的版本差。',
    tool:'给每条请求按整页向上取整，再用可用显存除以单条占用。',
    modules:[10,11,12], journey:[], systems:[4], chapters:['memory','hardware','parallel','inference'], frameworks:[],
    link:['操作 KV 缓存估算器','/docs/advanced/inference/'],
    story:'炉火只够容下固定的缓存。替狻猊算一笔显存账，看看多存一个词元会挤掉几条请求。',
    moves:['引火试炉', '一字破页', '回炉接单'],
  },
  {
    id:'gate', place:'云枢关', skill:'异步调度', spirit:'传信仙鹤', pos:[84,45],title:'双关换令',
    reward:'验令印', power:'去明镜湖查验回执、对齐原卷与判题版本、点亮差值合计。',
    tool:'区分计划发布、可接单和实际执行。用请求编号找执行端回执。',
    modules:[13,14,15],journey:[],systems:[5],chapters:['hybrid','async'],frameworks:['areal','slime','laminar'],
    link:['试着切换两份权重','/systems/5/'],
    story:'仙鹤衔来新令，关口却还在用旧印。查清请求发给了谁，又是哪一版模型真正作答。',
    moves:['双关换令', '逐单验印', '追赶新令'],
  },
  {
    id:'lake',place:'明镜湖',skill:'算法与数值',spirit:'镜中灵狐',pos:[49.5,53],title:'镜里的假零分',
    reward:'明辨印', power:'去竹隐林定位原账，分清本地和外部，标出缺失回执。',
    tool:'缺失判分先留空并查原因。核对参与比较的整组数据和分母。',
    modules:[3,8,9],journey:[5],systems:[2],chapters:['objectives','mismatch'],frameworks:['rllm'],
    link:['拆开 GRPO 目标','/docs/advanced/objectives/'],
    story:'一份答卷迟迟没有分数，灵狐把空白变成了零。找出其他三份卷的成绩为何也跟着变了。',
    moves:['识破伪分', '追回原卷', '平衡镜面'],
  },
  {
    id:'bamboo',place:'竹隐林',skill:'工具与沙箱',spirit:'竹叶青',pos:[18.5,55],title:'竹简上的第二笔',
    reward:'查账印', power:'在归档塔同查两本账，在问道峰对齐实验条件、补全记录。',
    tool:'为一次操作保留稳定编号。先确认外部结果，再决定重试或隔离。',
    modules:[16,17,18],journey:[],systems:[1,6],chapters:['sandbox'],frameworks:['uni-agent','roll','belayer'],
    link:['读懂工具执行边界','/docs/advanced/sandbox/'],
    story:'竹简上的回信丢了，工具可能已经写下了一笔。换一间干净的屋子，能让旧账消失吗？',
    moves:['按号查账', '重建沙箱', '三封急令'],
  },
  {
    id:'tower',place:'归档塔',skill:'故障恢复',spirit:'窃印雷鸦',pos:[21,24],title:'失落的交卷印',
    reward:'复卷印', power:'去赤炉山逐页核账，回收已结束请求的缓存。',
    tool:'分开查轨迹、完成标记、整组状态和外部副作用。这里数的是补发请求。',
    modules:[19,20],journey:[],systems:[6],chapters:['observability','recovery'],frameworks:['verl','agent-lightning'],
    link:['查两版 verl 源码','/docs/labs/verl-reissue/'],
    story:'雷鸦卷走交卷印，训练突然中断。对照两版 verl，决定该补发多少请求，再防一次重复写入。',
    moves:['辨认交卷印', '窃印雷击', '整组查验', '隐藏招 · 重复写'],
  },
  {
    id:'peak',place:'问道峰',skill:'实战与复现',spirit:'守峰白龙',pos:[63,20.5],title:'白龙的验收单',
    reward:'求证印', power:'回问津渡追查每一桨留下的凭据。',
    tool:'先保证口径一致，再比有效吞吐。把版本、重复测量、异常和回滚步骤都交给复验者。',
    modules:[19,20,21,22],journey:[6],systems:[4,6],chapters:['capstone'],frameworks:[],
    link:['查看双卡综合实验','/docs/advanced/capstone/'],
    story:'白龙收到了两份提速报告。剔除不能用于训练的样本，替它挑出经得起复验的结论。',
    moves:['破除虚速', '调度龙门', '同题复验', '落印成卷'],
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
  ferry:['看清深水区再动桨。绕过礁石后，还要朝渡口靠岸。','先挑出掌舵者主动做的事。剩下两条，一条描述水势，一条是分数。','谁在发消息？AI 发出的指令是动作，收到的新情况叫观察，评分才是奖励。'],
  mill:['每秒积压 = 每秒送入 − 每秒批完。再乘经过的秒数。','要在 20 秒消掉 40 份，水车每秒要给旧卷留几个位置？','把每秒可用的 8 个位置依次编号。第二批用到 16 号，下一批从几号开始？'],
  kiln:['用 2048 MiB 除以一条请求占用的空间。再多放一条试试。', '每条请求都要单独新开一页。先撤下一条，再看剩余空间还够不够。', '只收回已结束请求的页。小炉总共能腾出 5 页，试试哪两单加在一起刚好够用。'],
  gate:['两座关都要装好新模型。从较慢的那座刚就绪时放行。', '有 v8 回执的收下，版本错误的隔离，没有回执的待查。', '按训练取走那一刻的版本算差值。卡在允许差值边上的旧单，再等一轮就过期了。'],
  lake:['查回执。只有超时那份要把伪造的 0 分留空。', '保留丁卷原稿和原判题器版本，只补判分。', '四份相加除以四。每份都减去同一个均值时，四份差值加起来是 0。'],
  bamboo:['按竹 17 查外部原账，核对编号后复用成功回执。', '重建会清理沙箱内的文件和进程。外部账簿独立保存。', '已入账就复用，结果不明先隔离。确认未执行且允许安全重试的，保留原编号再发。'],
  tower:['只有带印的卷能确认完成。进行中的一组，要补齐剩余数量。','试着只数有效印，把所有笔迹都遮住。','先查整组状态。整组完成就不再发，否则按有效印计算。','找同一操作编号的外部回执。重建工作区不会撤销外部写入。'],
  peak:['新版只收 v8。每卷 24 份，把两卷 v7 排除，再按各自耗时比较。', '先剔除过期率高于 10% 的档位，再从合格档里挑每秒可用份数最高的。', '两台试验台用同一台机器、同一题集，只改并发数。做完三对再比均值。', '新版落后那次也要留在报告里。写清怎样恢复到原来的并发数。'],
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
