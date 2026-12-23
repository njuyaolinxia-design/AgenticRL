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

function Identify({onAttempt, relics, resetFeedback}) {
  const [selected, select] = useState([]);
  const [count, predict] = useState(null);
  const [help, reveal] = useState(false);
  const toggle = id => select(ids => ids.includes(id) ? ids.filter(n => n !== id) : [...ids, id]);
  return <>
    <p className="wd-question">同一道题要交 4 份答案，中途断电了。先点选确认交过的卷，再选重启后还要补几份。</p>
    <Manuscripts seals={firstSeals} selected={selected} onSelect={n=>{resetFeedback();toggle(n);}} />
    <p className="wd-note">卷号从 0 开始。笔迹说明有草稿，盖了「交」才算已提交。还缺几份，系统就再发几次答题请求。</p>
    <Count label="预计补发" value={count} set={n=>{resetFeedback();predict(n);}} />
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

function Storm({onAttempt, resetFeedback}) {
  const [count, predict] = useState(null);
  const [struck, strike] = useState(false);
  const check = () => {
    const result = thunder(count);
    if (!result[0]) { strike(false); predict(null); }
    onAttempt(...result);
  };
  return <>
    <p className="wd-question">雷鸦会偷走所有「交」字印，草稿还在。按上一招的规则，丢印后要补几份？</p>
    <Manuscripts seals={struck ? [] : firstSeals} struck={struck} />
    {struck ? <div className="wt-comparison" role="status">
      <b>你预测补 {count} 份</b><b>雷击前</b><b>雷击后</b>
      <span>新版 c147f56</span><span>补 {requests(firstSeals)} 份</span><span>补 {requests([])} 份</span>
      <span>旧版 769b3e6</span><span>补 {requests(firstSeals, {pinned:true})} 份</span><span>补 {requests([], {pinned:true})} 份</span>
    </div> : <>
      <p className="wd-note">先选份数，再点「引雷」对比。新版只补缺的份数，旧版要重做整组。表中字母和数字是两版训练程序的编号。</p>
      <Count label="雷击后" value={count} set={n=>{resetFeedback();predict(n);}} />
    </>}
    <Submit disabled={count === null} run={struck ? check : () => strike(true)}>
      {struck ? '核对预测' : '引雷 · 对比两版'}
    </Submit>
  </>;
}

function Group({onAttempt, resetFeedback}) {
  const [a, first] = useState(null);
  const [b, second] = useState(null);
  return <>
    <p className="wd-question">这组有 3 份带印。如果整组还在进行，要补几份？如果系统说整组已完成呢？每行选一个数。</p>
    <Manuscripts seals={lastSeals} />
    <p className="wd-note">新版先检查整组。已完成就跳过，仍在进行才根据「交」字印补齐。</p>
    <Count label="进行中" value={a} set={n=>{resetFeedback();first(n);}} />
    <Count label="已完成" value={b} set={n=>{resetFeedback();second(n);}} />
    <Submit disabled={a === null || b === null} run={() => onAttempt(...checkGroup(a, b))}>核对两次查验</Submit>
  </>;
}

function Ledger({onAttempt, relics, resetFeedback}) {
  const [local, look] = useState(false);
  const [remote, search] = useState(false);
  const found = local && remote;
  const [duplicate, show] = useState(false);
  const act = action => {
    show(action === 'retry');
    onAttempt(...resolveWrite(action));
  };
  return <>
    <p className="wd-question">程序记账时断线了。这笔账的编号是「竹 17」。点开两处记录，选一个既能继续又不会多记一笔的办法。</p>
    <div className="wd-diagram wt-ledger">
      <button type="button" aria-expanded={local} onClick={() => {resetFeedback();show(false);look(!local);}}>
        <b>本地工作区</b><span>{local ? '换过工作间，没有回执' : '翻开记录 →'}</span>
      </button>
      <button type="button" aria-expanded={remote} onClick={() => {resetFeedback();show(false);search(!remote);}}>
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
    <p className="wd-note">这次模拟记账，外部账本的凭据叫回执。重复提交会记两笔。</p>
  </>;
}

const rounds = [Identify, Storm, Group, Ledger];
export default function Tower({round, onAttempt, resetFeedback, relics = []}) {
  const Trial = rounds[round];
  return <div className="wt-trial"><Trial {...{onAttempt,resetFeedback,relics}} /></div>;
}
