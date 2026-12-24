import {inspectTrace,trail} from './sourceTrail.js';

// Each question follows the same attempt. The source of truth for line
// numbers and the meaning of a line is the pinned excerpt in sourceTrail.
const stops=[
  {
    key:'launch',ask:'负责人已经到岗，哪一步才把训练设置交给他，还等他干完？',
    clue:'从括号里面读。里层发出运行指令，外层等远程结果返回。',
    token:'run.remote 和 ray.get',
  },
  {
    key:'sample',ask:'登记了 8 道题，模型就已经开始试答了吗？',
    clue:'看 batch 这批题交给了谁。要找请模型生成回答的动作，光看题目数还不够。',
    token:'generate_sequences',
  },
  {
    key:'call',ask:'两个数在哪一步真正送进了加法函数？',
    clue:'已知 add_pair 走 FunctionTool 分支。找接收参数、等到回信并把结果存起来的那一行。',
    token:'tool.call',
  },
  {
    key:'reply',ask:'工具算出 68 后，哪一步才把这条回信记进这次对话？',
    clue:'看点号左边。临时列表只负责收集这一轮的消息，写进整段对话才算留下记录。',
    token:'agent_data.messages.extend',
  },
  {
    key:'update',ask:'A 答 68 得 1 分，B 答 69 得 0 分。哪一步要求模型根据差别去学？',
    clue:'先算出谁表现更好，再把这一批数据交给要学习的模型。找发起更新的动作。',
    token:'_update_actor',
  },
];
const targets=trail.map(stop=>stop.target);
const lesson='第 106 行启动，504 行发题，501 行调用工具，398 行记下回信，725 行发起更新。8 道题各试 2 次，共 16 条尝试。工具都回了 68，B 却写了 69，所以回信和最终答案要分开核对。';

function countClue(value){
  if(!/^\d+$/.test(value))return '这里填尝试的条数，只写整数，算式和单位都省掉。';
  switch(Number(value)){
    case 2:return '2 是同一道题的两次尝试。还有另外 7 道题，也都要试两次。';
    case 8:return '8 是题目数。每道题都像 17 + 51 一样，会留下 A、B 两份回答。';
    case 10:return '每道题都试 2 次。可以画 8 个格子，每个格子里放两张答卷，再数总数。';
    case 32:return '一次尝试里的工具回信和最终答案属于同一次尝试，只计一条。';
    case 68:return '68 是加法的答案。这里要数的是这一批模型一共试答了几次。';
    case 96:return '96 条是六步相加的结果。这里只算第一批的 8 道题。';
    default:return '先数 17 + 51 的两次尝试 A 和 B。每道题都有这样的一对，一共 8 对。';
  }
}

export function sourceGuide({index,picks,count,result}){
  const stop=trail[index];
  const row=stop.lines.find(([n])=>n===picks[index]);
  const filled=trail.filter((_,i)=>picks[i]!=null).length;
  const reading='「'+stop.label+'」'+(row?'第 '+row[0]+' 行。'+row[2]:'还没选行，已选 '+filled+' / '+trail.length+' 处。');
  const base={lesson,wrong:false,passed:result?.ok===true};
  if(base.passed)return {...base,key:'done',seen:'5 处都对上了，第一批共有 16 条尝试。',
    ask:'如果两次工具回信都是 68，就能证明两份最终答案都正确吗？',
    clue:'分别查模型最后写下的数字。工具执行成功只证明这一步算对了。',
    action:'想再练一次，点「重新走读」，试着从更新往前找。',target:'.vst-reset'};

  // Moving between tabs keeps the last verdict, but browsing a line to
  // read its explanation must never by itself mark it as a failed attempt.
  const broken=result?.broken;
  const jump=i=>{
    const next=trail[i].label;
    const retry=broken===i;
    return {...base,key:'visit-'+stops[i].key,seen:reading,
      ask:retry?'上次验收停在「'+next+'」。那一行完成了要找的动作吗？':trail[i].question,
      clue:retry?'先沿着标记回到「'+next+'」，对照那一行的解释再找一次。':
        '已选的行会保留。去看还显示「待选」的「'+next+'」。',
      action:'点上方「'+next+'」，接着看第 '+(i+1)+' 处代码。',
      target:'.vst-stops [data-aim="stop-'+i+'"]'};
  };
  if(broken<trail.length&&broken!==index)return jump(broken);
  if(row?.[0]!==stop.target){
    const {key,ask,clue,token}=stops[index];
    return {...base,key,seen:reading,ask,clue,wrong:broken===index,
      action:'点「'+stop.label+'」第 '+stop.target+' 行，找 '+token+'。',
      target:'.vst-line[data-line="'+stop.target+'"]'};
  }

  // Prefer the next gap ahead. Wrap around if the learner started at the end.
  const ahead=trail.findIndex((_,i)=>i>index&&picks[i]==null);
  if(filled<trail.length)return jump(ahead<0?trail.findIndex((_,i)=>picks[i]==null):ahead);

  const value=String(count??'').trim();
  const wrong=broken===trail.length;
  if(!inspectTrace(targets,value).ok){
    const entry=!value?'还没填尝试数。':/^\d+$/.test(value)?'填了 '+value+' 条尝试。':'尝试数里有数字以外的字符。';
    return {...base,key:'count',wrong,seen:'已选 5 处。第一批有 8 道题，每题试 2 次。'+entry,
      ask:'同一道题的 A、B 各算一次。把第一批所有题都算上，有多少次？',
      clue:countClue(value),action:'在下方输入框填 16。8 道题每题试 2 次，8 × 2 = 16。',
      target:'.vst-count'};
  }
  return {...base,key:'submit',seen:'5 处都已选，第一批填了 '+value+' 条尝试，还没验收。',
    ask:'从发题到发起更新，哪一步能看见工具返回的 68？',
    clue:'先核对「调用」和「回信」。算出结果、写入对话是两个动作。',
    action:'点数量框下方的「验收五个断点」或「复验五个断点」。',target:'.vst-submit'};
}
