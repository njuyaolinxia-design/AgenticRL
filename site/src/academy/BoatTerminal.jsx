import React, {useState} from 'react';
import Link from '@docusaurus/Link';
import useBaseUrl from '@docusaurus/useBaseUrl';
import {Icon} from './common';
import {Options} from './StudyTools';

// The first four "received" events of batch 3 in the default CPU exercise.
const rows=[
  ['B03-01',2,'礁石',1],
  ['B03-01',2,'礁石',1],
  ['B03-03',1,'礁石',1],
  ['B03-04',2,'开阔',-1],
];
const questions=[
  ['从上往下读，哪一行是第二次收到的同一条回信？',1,
    '第 2 行重复了第 1 行的编号。不能让同一次试航参与两次更新。'],
  ['第三批应该用 v2。哪一行得了正分，却用了旧模型？',2,
    '第 3 行写着 v1。船绕开了礁石，但这一批要求统一用 v2，先隔离这条记录。'],
  ['哪一行是按要求用 v2 试航，却因为在开阔水面绕远路而扣了分？',3,
    '第 4 行是一次有效的失败。保留 −1，模型才有机会学会在开阔水面直行。'],
];

function LogExercise(){
  const [index,setIndex]=useState(0);
  const [pick,choose]=useState(null);
  const [prompt,correct,reason]=questions[index];
  const right=pick===correct;
  const complete=right&&index===questions.length-1;
  const hint=pick===null?'':[
    index===0?'第 1 行是原件。再往下找一次相同的编号。':'第 1 行写着 v2、得 1 分。再对照一下题目需要的版本和分数。',
    '这行和第 1 行完全相同，是重复回信，先放到一边。',
    '这行的编号只出现一次，实际使用的模型是 v1。',
    '这行只出现了一次，用的是 v2。负分也可以是真实的学习信号。',
  ][pick];
  return <>
    <h3>读第 3 批的回信</h3>
    <p>程序把发生过的事逐行记到 <code>run/events.jsonl</code>。每行是一条 JSON 记录，冒号左边是名字，右边是值。这里摘出前四条回信，全部是绕行。</p>
    <details className="fnd-more">
      <summary>看第一条原始记录</summary>
      <code className="bt-raw">{JSON.stringify({event:'received',step:3,id:rows[0][0],version:2,scene:'礁石',action:'绕行',reward:1})}</code>
    </details>
    <p><code>step</code> 是训练批次，<code>id</code> 是这次试航的编号，<code>version</code> 是模型版本，<code>reward</code> 是得分。模型从 v0 出发，前两批各更新一次，第三批应使用 v2。</p>
    <strong aria-live="polite">第 {index+1} 问 · {prompt}</strong>
    <div className="bt-log" role="group" aria-label="选择一行回信">
      <div aria-hidden="true"><span>行</span><span>编号</span><span>版本</span><span>水面</span><span>得分</span></div>
      {rows.map(([id,version,scene,reward],i)=>
        <button key={i} type="button" aria-pressed={pick===i}
          aria-label={`第 ${i+1} 行，编号 ${id}，模型 v${version}，${scene}，${reward} 分`}
          data-correct={pick===i?right:undefined} onClick={()=>choose(i)}>
          <span>{i+1}</span><span>{id}</span><span>v{version}</span><span>{scene}</span><span>{reward===1?'+1':'−1'}</span>
        </button>)}
    </div>
    <div role="status" className="bt-note">{right?reason:hint||'点一行回信，看看你的判断。'}</div>
    {complete?<p><b>三问都答对了。</b>这里只看了四行。把全部 16 条回信与发出的编号逐一核对，才能确认缺了 B03-02。展开下方电脑步骤，亲手查一遍。</p>:
      right&&<button className="arl-btn" type="button" onClick={()=>{choose(null);setIndex(index+1);}}>继续核对 <Icon name="arrow" size={16}/></button>}
  </>;
}

function OnComputer(){
  const [windows,setWindows]=useState(false);
  const py=windows?'py':'python3';
  const zip=useBaseUrl('/labs/boat.zip');
  return <details className="fnd-more bt-guide">
    <summary>在电脑上复现 · 下载项目与排查报错</summary>
    <Options label="电脑系统" value={windows} values={[[false,'macOS / Linux'],[true,'Windows']]} set={setWindows}/>
    <ol>
      <li><a href={zip} download="boat.zip">下载小船项目</a>，解压并找到含 <code>boat.py</code> 的文件夹。{windows?
        <>在这个文件夹的地址栏输入 <code>cmd</code>，按回车。</>:
        <>打开终端，输入 <code>cd</code> 再加一个空格，拖入这个文件夹，按回车。</>}</li>
      <li>输入 <code>{py} --version</code>，确认版本至少为 3.10。提示找不到命令时，先检查是否装好 <a href="https://www.python.org/downloads/">Python</a>，安装后重新打开终端。</li>
      <li>输入 <code>{windows?'dir':'ls'}</code>，确认能看到 <code>boat.py</code>。如果看不到，检查是否还要再进一层文件夹。</li>
      <li>输入 <code>{py} boat.py</code>。跑完后打开 <code>run</code> 文件夹，用文本编辑器看 <code>events.jsonl</code>，搜索 <code>B03-01</code>，对照上方练习。</li>
      <li>核对第三批的全部回信，运行下面一行。
        <code className="bt-raw">{py} boat.py --inspect run/events.jsonl</code>
        第三批有 16 行，却只有 15 个不同编号。你能从输出中找到重复、缺失、过期的三个编号吗？</li>
    </ol>
    <p>提示输出目录已存在？换一个新目录，例如 <code>{py} boat.py --out run2</code>，核对时也把路径改成 <code>run2/events.jsonl</code>。保留旧目录，方便比较两次结果。</p>
    <Link className="arl-link" to="/volume/#workshop">去第一卷核对 run/report.json <Icon name="arrow" size={16}/></Link>
  </details>;
}

export default function BoatTerminal(){
  const [inside,enter]=useState(false);
  const [command,run]=useState(null);
  const [reading,read]=useState(false);
  const started=inside&&command==='start';
  const folder=inside?'下载 / boat':'下载';
  const actions={list:'ls',enter:'cd boat',start:'python3 boat.py'};
  function reset(){enter(false);run(null);read(false);}
  return <section id="terminal" className="fnd-section">
    <div className="arl-kicker">00 · 启动小船 · 不计分</div>
    <h2>从「找不到文件」到读懂训练日志</h2>
    <p>终端是用文字指挥电脑的窗口。小船的程序叫 <code>boat.py</code>，藏在「下载」里的 <code>boat</code> 文件夹。我们刚试着运行它，却收到了报错。</p>
    <div className="fnd-exercise bt-lab">
      <div className="fnd-actions">
        <span>网页预演 · {reading?'2 / 2':'1 / 2'}</span>
        <button type="button" className="arl-link" onClick={reset}><Icon name="refresh" size={16}/>重新来过</button>
      </div>
      {reading?<LogExercise/>:<>
        <h3>怎样让终端找到小船？</h3>
        <div className="bt-console" role="status">
          <div>当前位置　{folder}</div>
          <code>{actions[command??'start']}</code>
          {command==='list'?<p>{inside?'boat.py　practice.py　assemble.py　README.md':'boat/　boat.zip'}</p>:
            command==='enter'?<p>已进入 boat 文件夹。现在可以在这里运行脚本。</p>:
            started?<p>模拟运行完成。训练了 8 批，结果保存在 run 文件夹里。</p>:
            <p><b>can't open file 'boat.py'</b><br/>当前文件夹里找不到程序。{command===null?'先列出文件，再进入装着程序的文件夹。':'你还在「下载」。用 cd boat 进入下一层，再运行程序。'}</p>}
        </div>
        {started?<button type="button" className="arl-btn" onClick={()=>read(true)}>读训练日志 <Icon name="arrow" size={16}/></button>:
          <div className="bt-commands" role="group" aria-label="选择终端命令">
            {Object.entries(actions).map(([key,cmd],i)=>inside&&key==='enter'?null:
              <button type="button" key={key} onClick={()=>{if(key==='enter')enter(true);run(key);}}>
                <code>{cmd}</code><span>{['列出文件','进入文件夹','运行程序'][i]}</span>
              </button>)}
          </div>}
      </>}
    </div>
    <OnComputer/>
    <div className="fnd-actions">
      <a className="arl-link" href="#python">下一节 · 读 Python<Icon name="arrow" size={16}/></a>
      <Link to="/volume/">返回第一卷</Link>
    </div>
  </section>;
}
