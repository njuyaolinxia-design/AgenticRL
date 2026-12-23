import React, {useState} from 'react';
import {
  scrolls, firstSeals, lastSeals, requests, inspect, thunder, checkGroup, resolveWrite,
} from './tower.js';
import './tower.css';

function Manuscripts({seals, selected, onSelect, struck = false}) {
  const Tile = onSelect ? 'button' : 'div';
  return (
    <div className={'wd-diagram wt-shelf' + (struck ? ' wt-storm' : '')}>
      {scrolls.map(id => {
        const sealed = seals.includes(id);
        const lost = struck && firstSeals.includes(id);
        const label = id + ' 号卷，有笔迹，' + (sealed ? '有交卷印' : '无交卷印');
        return (
          <Tile key={id} className="wt-scroll"
            {...(onSelect ? {type: 'button', onClick: () => onSelect(id),
              'aria-pressed': selected.includes(id), 'aria-label': label} : {})}>
            <b>{id} 号卷</b>
            <span className="wt-hand" aria-hidden="true" />
            <span className="wt-seal" data-mark={sealed || lost ? 'yes' : 'no'}>
              {sealed ? '交' : '无印'}
            </span>
            {lost && <span className="wt-stolen wt-seal" data-mark="yes" aria-hidden="true">交</span>}
          </Tile>
        );
      })}
      {struck && <svg className="wt-bolt" aria-hidden="true" viewBox="0 0 400 100" preserveAspectRatio="none">
        <path d="M180 0 95 40 120 42 55 84 94 47 71 45ZM180 0 205 30 225 25 250 85 221 34 200 36Z" />
      </svg>}
    </div>
  );
}

function Count({label, value, set}) {
  return (
    <div className="wt-count" role="group" aria-label={label + '，补发请求数'}>
      <b>{label}</b>
      {[0, 1, 2, 3, 4].map(n =>
        <button type="button" key={n} onClick={() => set(n)} aria-pressed={value === n}>{n} 份</button>)}
    </div>
  );
}

function Submit({children, disabled, run}) {
  return <div className="wd-actions">
    <button type="button" className="wd-btn wd-primary" disabled={disabled} onClick={run}>{children}</button>
  </div>;
}

function Identify({onAttempt, relics}) {
  const [selected, select] = useState([]);
  const [count, predict] = useState(null);
  const [help, reveal] = useState(false);
  const toggle = id => select(ids => ids.includes(id) ? ids.filter(n => n !== id) : [...ids, id]);
  return <>
    <p className="wd-question">同一题试答四次，训练中断时整组还在进行。点亮所有能确认交卷的卷轴，再预测要补发几份。</p>
    <Manuscripts seals={firstSeals} selected={selected} onSelect={toggle} />
    <p className="wd-note">笔迹是保存的轨迹，朱印是完成标记。verl c147f56 只补缺的份数。</p>
    <Count label="预计补发" value={count} set={predict} />
    <div className="wd-actions">
      {(relics.includes('bamboo') || relics.includes('mill')) &&
        <button type="button" className="wd-btn" aria-pressed={help} onClick={() => reveal(!help)}>
          {help ? '验出 ' + firstSeals.length + ' 枚有效印' : (relics.includes('bamboo') ? '查账印' : '疏流印') + ' · 验印'}
        </button>}
      <button type="button" className="wd-btn wd-primary" disabled={!selected.length || count === null}
        onClick={() => onAttempt(...inspect(selected, count))}>模拟重启</button>
    </div>
  </>;
}

function Storm({onAttempt}) {
  const [count, predict] = useState(null);
  const [struck, strike] = useState(false);
  const check = () => {
    const result = thunder(count);
    if (!result[0]) { strike(false); predict(null); }
    onAttempt(...result);
  };
  return <>
    <p className="wd-question">雷鸦将夺走全部交卷印，笔迹还在。整组仍在进行，预测雷击后 c147f56 要补几份？</p>
    <Manuscripts seals={struck ? [] : firstSeals} struck={struck} />
    {struck ? <div className="wt-comparison" role="status">
      <b>你预测补 {count} 份</b><b>雷击前</b><b>雷击后</b>
      <span>新版 c147f56</span><span>补 {requests(firstSeals)} 份</span><span>补 {requests([])} 份</span>
      <span>旧版 769b3e6</span><span>补 {requests(firstSeals, {pinned:true})} 份</span><span>补 {requests([], {pinned:true})} 份</span>
    </div> : <>
      <p className="wd-note">先预测，再引雷。两版 verl 会用同一组卷轴模拟重启。</p>
      <Count label="雷击后" value={count} set={predict} />
    </>}
    <Submit disabled={count === null} run={struck ? check : () => strike(true)}>
      {struck ? '核对预测' : '引雷 · 对比两版'}
    </Submit>
  </>;
}

function Group({onAttempt}) {
  const [a, first] = useState(null);
  const [b, second] = useState(null);
  return <>
    <p className="wd-question">换一组卷，读回三枚印。若整组状态从「进行中」变成「已完成」，两次查验各补几份？</p>
    <Manuscripts seals={lastSeals} />
    <p className="wd-note">沿用 c147f56。恢复入口先看整组是否还在进行，再查交卷印。</p>
    <Count label="进行中" value={a} set={first} />
    <Count label="已完成" value={b} set={second} />
    <Submit disabled={a === null || b === null} run={() => onAttempt(...checkGroup(a, b))}>核对两次查验</Submit>
  </>;
}

function Ledger({onAttempt, relics}) {
  const [local, look] = useState(false);
  const [remote, search] = useState(false);
  const found = local && remote;
  const [duplicate, show] = useState(false);
  const act = action => {
    show(action === 'retry');
    onAttempt(...resolveWrite(action));
  };
  return <>
    <p className="wd-question">工具写账时断线，没收到回执。查两处记录，怎样让「竹 17」只入账一次，任务还能继续？</p>
    <div className="wd-diagram wt-ledger">
      <button type="button" aria-expanded={local} onClick={() => look(!local)}>
        <b>本地工作区</b><span>{local ? '沙箱已重建，没有回执' : '翻开记录 →'}</span>
      </button>
      <button type="button" aria-expanded={remote} onClick={() => search(!remote)}>
        <b>外部原账</b><span>{remote ? '竹 17 · 入账成功 · 回执 08' : '查竹 17 →'}</span>
      </button>
      {duplicate && <span className="wt-duplicate" role="status">试写预览　竹 17 又入一笔！已撤销模拟。</span>}
    </div>
    {found ? <div className="wd-actions">
      <button type="button" className="wd-btn" onClick={() => act('retry')}>再写一笔</button>
      <button type="button" className="wd-btn" onClick={() => act('reuse')}>复用回执 08</button>
      <button type="button" className="wd-btn" onClick={() => act('wait')}>一直挂起</button>
    </div> : relics.includes('bamboo') &&
      <button type="button" className="wd-btn" onClick={() => { look(true); search(true); }}>查账印 · 同查两处</button>}
    <p className="wd-note">独立模拟外部写入。操作编号唯一，原账可信，工具不会自动去重。</p>
  </>;
}

const rounds = [Identify, Storm, Group, Ledger];
export default function Tower({round, onAttempt, relics = []}) {
  const Trial = rounds[round];
  return <div className="wt-trial"><Trial onAttempt={onAttempt} relics={relics} /></div>;
}
