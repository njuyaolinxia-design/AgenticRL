import React from 'react';
import painting from '../../static/img/eight-realms.webp';
import './RealmChart.css';

// The labels sit just below their landmarks. Each pair of curves meets
// at the arrow, with matching tangents so the turn keeps its direction.
const stops=[[17,85],[50,86],[83,84],[83,46],[50,53],[17,53],[22,23],[64,20]];
const trails=[
  ['M17 85 C21 75 25 72 33 72 S45 76 50 86',33,72,0],
  ['M50 86 C57 77 59 73 67 73 S77 77 83 84',67,73,0],
  ['M83 84 C87 77 94 74 94 65 S90 52 83 46',94,65,-90],
  ['M83 46 C78 37 76 34 68 34 S58 39 50 53',68,34,180],
  ['M50 53 C43 42 42 40 33 40 S22 45 17 53',33,40,180],
  ['M17 53 C10 50 6 46 6 38 S15 26 22 23',6,38,-90],
  ['M22 23 C30 27 34 27 42 27 S58 26 64 20',42,27,0],
];
const statusText={open:'可学习',done:'已完成',current:'推荐学习',retry:'待补练'};

function Trail({active,done,trail,river}){
  const [path,x,y,angle]=trail;
  return <div className="rc-trail" data-lit={active||done} data-river={river} aria-hidden="true">
    <svg viewBox="0 0 100 100" preserveAspectRatio="none">
      <path d={path} vectorEffect="non-scaling-stroke"/>
      <path d={path} vectorEffect="non-scaling-stroke"/>
    </svg>
    <i style={{left:x+'%',top:y+'%',transform:'translate(-50%,-50%) rotate('+angle+'deg)'}}/>
  </div>;
}

function Stamp({status}){
  if(status==='open')return null;
  return <i className="rc-stamp" aria-hidden="true">{status==='done'?
    <svg viewBox="0 0 16 16" width="15" height="15"><path d="m3 8 3 3 7-7" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round"/></svg>:
    status==='retry'?'!':'荐'}</i>;
}

export default function RealmChart({items,active,onSelect}){
  return <div className="rc-chart" role="group" aria-label="AI Infra 江湖八境，选择一境查看学习路线">
    <div className="rc-land">
      <img className="rc-painting" src={painting} alt="" width="1536" height="1024" fetchPriority="high"/>
      {trails.map((trail,i)=><Trail key={i} trail={trail} river={i<2} active={active===items[i+1].id}
        done={items[i].status==='done'&&items[i+1].status==='done'}/>)}
      {items.map(({id,place,label,status,done,total},i)=>{
        const [x,y]=stops[i];
        return <button type="button" key={id} className="rc-point" data-realm={id} data-status={status}
          aria-pressed={id===active} onClick={()=>onSelect(id)}
          aria-label={'第'+(i+1)+'境，'+place+'，'+label+'，'+statusText[status]+'，已完成 '+done+' / '+total}
          style={{left:x+'%',top:y+'%'}}>
          <span><i>{'一二三四五六七八'[i]}</i>{place}</span>
          <small>{label}</small>
          <Stamp status={status}/>
        </button>;
      })}
    </div>
  </div>;
}
