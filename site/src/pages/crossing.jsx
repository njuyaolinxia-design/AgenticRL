import React,{useState} from 'react';
import Layout from '@theme/Layout';
import useBrokenLinks from '@docusaurus/useBrokenLinks';
import {useCoaching} from '../academy/coach/useCoaching';
import {journeyGuide} from '../academy/coach/journey';
import Link from '@docusaurus/Link';
import useBaseUrl from '@docusaurus/useBaseUrl';
import {Icon} from '../academy/common';
import {crossing} from '../academy/simulate';
import {slider,Options,Pause,Worked} from '../academy/StudyTools';
const fmt=n=>Number(n.toFixed(4));
function Fork({far}){
  return <svg viewBox="0 0 600 186" className="fork" role="img" aria-label={'渡口可一步到近岸得 0.4 分，也可两步到远岸得 1 分。当前策略选'+(far?'远岸':'近岸')}>
    <path fill="#71978c" opacity=".14" d="M0 57 51 21l28 22 21-7 22 16 42-35 38 35 28-24 44 22 47-39 63 41 20-16 60 31 34-15 32 6 70-54v103H0Z"/>
    <circle cx="427" cy="31" r="19" fill="#d47649" opacity=".67"/>
    <path d="M0 80q210 27 360 4t240 11v91H0Z" fill="#70b3a0" opacity=".19"/>
    <path d="M0 144h61m-28-33h44m302 10h56m-262 45h160m81-8h96m-281-65h24" fill="none" stroke="#648e7a" opacity=".56"/>
    <g strokeWidth="3" fill="none">
      <path d="M84 90 260 45" stroke={far?'var(--muted)':'var(--red)'} strokeDasharray={far?'5 6':undefined}/>
      <path d="M84 90 260 136 500 136" stroke={far?'var(--red)':'var(--muted)'} strokeDasharray={far?undefined:'5 6'}/>
    </g>
    <g fontFamily="var(--serif)" fontWeight="bold" fontSize="21" textAnchor="middle" fill="var(--ink)">
      {[[84,90,'渡口'],[260,45,'近岸'],[260,136,'石桥'],[500,136,'远岸']].map(([x,y,title],i)=>
        <g key={title}><circle cx={x} cy={y} r="8" fill={i===0?'var(--jade)':(far?i>1:i===1)?'var(--red)':'var(--muted)'}/><text x={x} y={y-18}>{title}</text></g>)}
      <text x="321" y="52">+0.4</text><text x="181" y="148">0</text><text x="546" y="143">+1</text>
    </g>
  </svg>;
}
export default function Crossing(){
  useBrokenLinks().collectAnchor('lab');
  const [n,setN]=useState(6);
  const [explore,setExplore]=useState(true);
  const [gamma,setGamma]=useState(.9);
  const [alpha,setAlpha]=useState(.5);
  const runs=crossing({trials:n,gamma,alpha,explore});
  const curr=runs[n-1];
  const best=curr.best==='远岸';
  const {coach,mark}=useCoaching('crossing',[!explore, explore && gamma===.3],
    {n,explore,gamma,alpha,curr,farTrips:runs.filter(r=>r.takeFar).length},journeyGuide);
  const path=useBaseUrl('/labs/crossing.py');
  return <Layout title="练六趟，小船会换一条路吗？" description="手动切换探索、学习率与折扣，完成一次可复现的表格 Q 学习实验。">
    <main className="arl-wrap reading-page">
      <Link className="arl-link" to="/journey/4/"><Icon name="back" size={18}/> 回到第四关</Link>
      <div className="arl-kicker">加练 · 从估值到选择</div>
      <h1>练六趟，小船会换一条路吗？</h1>
      <p>上一关只有一条路。现在给它一个新选择。近岸只走一步，立刻得 0.4 分。远岸要先上石桥得 0 分，再从桥到岸得 1 分。走哪条更好？</p>
      <p>按默认的九折计算，远路从出发看值 0 ＋ 0.9 × 1 ＝ 0.9 分。你已经看见地图，小船却只有三个初始值为 0 的格子。每步都把刚走的那格往新目标移动一半。平手时选近岸。</p>
      <div className="field-note"><strong>先猜</strong>小船总走眼下看起来更好的路，能发现远路的好处吗？先点「只走估值高的路」，再点「偶数趟试远路」。主动试试不熟的路，叫探索。</div>
      <section className="lab-block learn-block" id="lab">
        <div className="learn-heading"><h2>选路实验</h2><button type="button" className="arl-link" onClick={()=>{setAlpha(.5);setGamma(.9);setN(6);setExplore(true);}}>重置实验</button></div>
        {coach}
        <Options label="练习规则" value={explore} set={setExplore} values={[[false,'只走估值高的路'],[true,'偶数趟试远路']]}/>
        <Fork far={best}/>
        <p role="status" className="lab-caption">练完 {n} 趟，关掉探索再出发，程序会选<strong>{curr.best}</strong>。红线表示评估时的走法。</p>
        {slider('练习趟数',n,setN,1,12,' 趟')}
        <div className="tune-grid">{slider('折扣 γ',gamma,setGamma,0,1,'',.1)}{slider('学习率 α',alpha,setAlpha,0,1,'',.1)}</div>
        <div className="lab-readout">
          第 {n} 趟{curr.tryFar?'按练习规则试走远路':'按当前估值选了'+(curr.takeFar?'远路':'近路')}。
          起点的{curr.takeFar?'上桥':'近岸'}估值由 {fmt(curr.before)} 变为 {fmt(curr.before)} ＋ {alpha} ×（{fmt(curr.target)} − {fmt(curr.before)}）＝ {fmt(curr.after)}。
          {curr.takeFar&&'先在起点用当时的桥上估值，到了终点才改过桥那格。'}
        </div>
        {mark}
        <Worked example={{title:'每趟走完后，三个格子里分别是什么？',columns:['趟','练习','近岸','上桥','过桥','评估'],rows:runs.map(r=>[r.n,r.takeFar?'远':'近',fmt(r.near),fmt(r.far),fmt(r.bridge),r.best]),explain:'换设置会从零重算全部趟数。表中最多显示四位小数，选路和更新都用未舍入值。'}}/>
      </section>
      <h2>对照三次，找出改变选择的原因</h2>
      <ol>
        <li><b>只走当前最优。</b>默认折扣和学习率下，第一趟近岸就从 0 升到 0.2。之后它总比没试过的远路高。远路没有输过，只是从未被尝试。</li>
        <li><b>偶数趟试远路。</b>保持其余默认值。第 2 趟第一次上桥，桥上的旧估值仍为 0。第 4 趟上桥才学到 0.225。第 6 趟上桥变成 0.45，超过近岸的 0.35。这次不强制探索，程序也会选远岸。</li>
        <li><b>把折扣调到 0.3。</b>远路的折扣回报现在只有 0.3，近路有 0.4。即使学得很准，选近路也符合新目标。换折扣其实改了评判好坏的标准。</li>
      </ol>
      <Pause item={{question:'如果把学习率调到 0，远岸六趟里仍能到三次，算学会了吗？',answer:'偶数趟是人为安排的尝试。三个格子仍为 0，评估时按平手规则选近岸。要看更新有没有改变自主选择，不能只看练习时拿过几次高分。'}}/>
      <Pause item={{question:'试远路时，记录器刚到桥头就停了，船还可以继续走。桥上估值是 0.5，折扣是 0.9。第一桨的更新目标是多少？',answer:'第一桨得 0 分，接着用桥头的估值，目标是 0 ＋ 0.9 × 0.5 ＝ 0.45。记录暂停叫截断。要是规则规定到桥就结束，且到桥得 0 分，这时目标才是 0。'}}/>
      <p><Link to="/journey/4/?question=2#quiz">把小船换成送信机器人，试一道截断题 →</Link></p>
      <details className="code-lab"><summary>用 Python 复现 · 无需第三方库</summary>
        <p>下载 <a href={path} download="crossing.py">crossing.py</a>，在下载目录打开终端。下面三行分别跑默认设置、只选当前最优、低折扣。</p>
        <pre><code>{'python3 crossing.py\npython3 crossing.py --greedy\npython3 crossing.py --gamma 0.3'}</code></pre>
        <p>Windows 可把 python3 换成 py。默认设置的最后一行应为 <code>6 远路 0.35 0.45 0.875 远岸</code>。打开源文件找两处更新的先后顺序，再对照表格。</p>
      </details>
      <p className="arl-note">这是确定性小环境的表格 Q 学习。为了便于复算，探索按固定趟数安排。随机环境中一次试航不足以证明优劣，表中第六趟也不代表算法已收敛。延伸阅读见 <a href="https://hrl.boyuai.com/chapter/1/时序差分算法">《动手学强化学习》时序差分算法</a>。</p>
      <Link className="arl-btn" to="/journey/5/">继续第五关 <Icon name="arrow"/></Link>
    </main>
  </Layout>;
}
