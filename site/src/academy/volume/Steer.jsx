import React,{useEffect,useRef,useState} from 'react';
import LabTask from './LabTask';
import './Steer.css';

// The ferry task shares its reward schedule with the river lesson and the
// guardian. The later CPU project explicitly changes the goal to one move.
export default function Steer({send,flow}){
  const [bend,passed]=useState(null);
  const [aim,steer]=useState(50);
  const docked=!!flow.result?.ok;
  const second=bend!==null;
  const helm=useRef(null),log=useRef(null);
  useEffect(()=>{
    if(second){
      helm.current?.focus({preventScroll:true});
      log.current?.scrollIntoView({block:'nearest'});
    }
  },[second]);
  // Keep each range of the helm aimed at its actual obstacle or channel.
  const x=a=>a<35?30+a*1.5:a>65?290+(a-83)*2:180+(a-50);
  const dest=second?51:101;
  const pos=second?[x(bend),101]:[180,184];
  const direction=aim<35?'向左':aim>65?'向右':'居中';
  const preview=second?(aim<35?'岸边的石头':aim>65?'渔网':'木栈桥'):(aim<35?'浅滩':aim>65?'右侧航道':'礁石');
  const clear=second?aim>=35&&aim<=65:aim>65;
  const hint=second
    ?(clear?'对准渡口了，再划一桨就能靠岸。':'把船舵移回中间，对准渡口。')
    :(clear?'前方畅通，可以划第一桨了。':'向右拖动船舵，让虚线绕过礁石。');
  function paddle(){
    if(!clear){
      send(false,'这次碰到了'+preview+'，扣 1 分。'+(second?'已保留第一桨。把船舵移回中间，对准渡口再试。':'向右拖动船舵，找到礁石旁的空隙再试。'));
    }else if(!second){
      passed(aim);
    }else{
      send(true,'两桨合计 1 分。第一桨绕礁没加分，却让第二桨有机会靠岸。看完一段经历，才能判断前面的选择有没有用。');
    }
  }
  return <LabTask {...flow} goal="用两桨把船划到对岸。" stages={[['绕过礁石',second],['抵达渡口',docked]]}
    hint={hint} action={second?'划第二桨':'划第一桨'} ready={true} judge={paddle}>
    <div className="steer">
      <svg viewBox="0 0 360 212" aria-label="水路图。第一桨右边有空隙，第二桨中间是渡口。" role="img">
        <defs>
          <linearGradient id="stream" x2=".2" y2="1"><stop stopColor="#f6efda"/><stop offset="1" stopColor="#8cb7aa"/></linearGradient>
          <pattern id="ripples" width="98" height="29" patternUnits="userSpaceOnUse" patternTransform="skewX(-14)">
            <path d="M4 6h24m5 0h13M30 18h46m5 0h9" stroke="#fff9e8" strokeWidth="1.4" fill="none"/>
          </pattern>
        </defs>
        <rect width="360" height="212" fill="url(#stream)"/>
        <circle cx="268" cy="18" r="12" fill="#c85a39" opacity=".75"/>
        <path fill="#a2ae99" d="M0 0L38 17 62 6 134 39 202 30 229 17 285 31 326 8 360 14V43H0Z"/>
        <path fill="#446e60" d="M0 27L55 15 91 29 130 33 112 42H0ZM360 0L329 14 292 29 226 35 253 44H360Z"/>
        <path fill="url(#ripples)" opacity=".56" d="M0 50H360V212H0Z"/>
        <path fill="#496456" d="M0 32L69 35 86 51 98 60 0 57ZM140 134L171 82 183 96 192 89 215 132Z"/>
        <path fill="#819586" d="M142 131L171 82 156 127 183 96 170 129ZM0 76L31 90 90 102 119 133 24 147 0 171Z"/>
        <path fill="#e4c99e" d="M0 95L54 110 86 125 0 140Z"/>
        <path fill="#906947" d="M125 32H235V40H210V58H152V40H125Z"/>
        <path stroke="#664c35" strokeWidth="3" d="M160 17V37M200 17V37M165 21V38M195 21V38"/>
        <path fill="#234a41" d="M143 14Q159 18 180 3Q201 18 217 14L206 21H154Z"/>
        <path fill="none" stroke="#976946" strokeWidth="2" d="M246 47q40 30 107 6M246 34V59M353 38V69m-95-17 7 12 7-7 6 12 8-9 8 10 8-8 8 7 8-8 9 4 7-7"/>
        <g fontSize="13" textAnchor="middle" fontWeight="600">
          <g fill="#263e37"><text x="44" y="125">浅滩</text><text x="296" y="86">渔网</text><text x="180" y="73">渡口</text></g>
          <text x="179" y="126" fill="#fffbe9">礁石</text>
        </g>
        {second&&<path d={'M180 184L'+pos.join(' ')+(docked?'L'+x(aim)+' 51':'')} stroke="#285d54" strokeWidth="2" strokeDasharray="2 3" fill="none"/>}
        {!docked&&<g fill="none" stroke="#a53420" strokeWidth="2.4">
          <path d={'M'+pos.join(' ')+' L'+x(aim)+' '+dest} strokeDasharray="5 4"/>
          <circle cx={x(aim)} cy={dest} r="7" fill="#fff3cc"/>
        </g>}
        <g className="steer-boat" style={{transform:'translate('+(docked?x(aim):pos[0])+'px,'+(docked?51:pos[1])+'px)'}}>
          <ellipse rx="23" ry="4" cy="6" fill="#244d47" opacity=".35"/>
          <path fill="#653e27" d="M-23 -1Q0 6 23 -1L15 7H-14Z"/>
          <path fill="#9b3923" d="M-12 0Q-10 -17 7 -12Q14 -11 14 0Z"/>
          <path fill="#efbc6d" d="M4 0Q5 -12 9 -10Q12 -8 12 0Z"/>
        </g>
      </svg>
      {!docked&&<label>船舵 · {direction}
        <input ref={helm} aria-label="调整船舵" aria-valuetext={direction+'，对准'+preview} type="range" min="0" max="100" step="1" value={aim} onChange={e=>steer(+e.target.value)}/>
        <span className="steer-help" aria-hidden="true"><span>左</span><span>中</span><span>右</span></span>
      </label>}
      <div aria-live="polite" aria-atomic="true" className="steer-log" data-show-on-entry="" ref={log}>
        {second&&<div><b>第一桨</b>成功绕过礁石<strong>0 分</strong></div>}
        {docked?<div><b>第二桨</b>顺利靠岸<strong>+1 分</strong></div>:
          <div><b>{second?'第二桨':'第一桨'}</b>{flow.result?<>碰到{preview}<strong className="vo-red">−1 分</strong></>:'虚线指向'+preview}</div>}
      </div>
    </div>
  </LabTask>;
}
