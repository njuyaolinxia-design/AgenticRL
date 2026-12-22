import React from 'react';
import {berths,landmarks} from './landmarks';
import './RiverLights.css';

// All coordinates are in the same viewBox as the painting and leader lines.
// The lanterns and ferry also work in the SVG-only version of the map.
export function LanternArtwork(){
  return <defs>
    <radialGradient id="lamp-halo">
      <stop stopColor="#fffbd2" stopOpacity=".99"/>
      <stop offset=".26" stopColor="#ffda6f" stopOpacity=".84"/>
      <stop offset=".56" stopColor="#f29430" stopOpacity=".45"/>
      <stop offset="1" stopColor="#ff9124" stopOpacity="0"/>
    </radialGradient>
    <radialGradient id="silk" cx="49%" cy="57%">
      <stop stopColor="#ffec93"/><stop offset=".46" stopColor="#ff8b32"/>
      <stop offset=".84" stopColor="#d6391d"/><stop offset="1" stopColor="#9d2116"/>
    </radialGradient>
    <g id="painted-lamp">
      <path d="M0 -22V-14M0 11V18" stroke="#663221" strokeWidth="2"/>
      <ellipse rx="15" ry="16" fill="url(#silk)" stroke="#9c3921" strokeWidth="1.4"/>
      <path d="M-6 -14 Q-16 0 -6 14 M-2 -14 Q-6 0 -2 14 M6 -14 Q16 0 6 14 M2 -14 Q6 0 2 14" stroke="#a23820" strokeOpacity=".47" fill="none"/>
      <path d="M-9 -16H9 M-8 15H8" stroke="#632816" strokeWidth="5"/>
      <path d="M-10 -14H10 M-9 13H9" stroke="#ffe698" strokeWidth="2"/>
      <path d="M0 18 3 28H-3Z" fill="#bd341b"/><circle cy="19" r="2" fill="#ffbf49"/>
    </g>
  </defs>;
}

export function Lamp({x,y}){
  return <g className="lit-lantern" transform={'translate('+x+' '+y+')'}>
    <circle r="76" fill="url(#lamp-halo)" className="lamp-glow"/>
    <g className="lamp-shade"><use href="#painted-lamp"/></g>
  </g>;
}

export function Mist({levels,count}){
  return <div className="mountain-mist" aria-hidden="true" style={{'--fog':(6-count)/6}}>
    {landmarks.map(([x,y],i)=>
      <i key={i} style={{left:x/20.01+'%',top:y/7.86+'%',opacity:[.72,.32,0][levels[i]]}}/>)}
  </div>;
}

// A low, narrow boat with a brass roof, one light and broken reflections.
// The paper boat stays on the waterline when the full river view opens.
function PaperFerry(){
  return <g className="paper-ferry">
    <path d="M-37 3Q-20 7 35 3 M-24 7Q-9 6 20 8 M-18 11H12" fill="none" stroke="#3a5749" strokeWidth="2.4" opacity=".35"/>
    <path d="M-38 -10Q-24 -5 40 -10L29 -2Q0 3 -28 -1Z" fill="#653e28" stroke="#453824" strokeWidth="1.6"/>
    <path d="M-33 -8Q-6 -3 35 -8" stroke="#f6c366" strokeWidth="2" fill="none"/>
    <path d="M-19 -7V-18H14V-8 M-14 -8V-19 M9 -8V-19" fill="#694333" stroke="#473f2c" strokeWidth="2"/>
    <path d="M-12 -17H6V-9H-12Z" fill="#ffde89"/>
    <path d="M-3 -17V-9" stroke="#8b6237" strokeWidth="2"/>
    <path d="M-24 -18Q-17 -28 -12 -28H10Q16 -27 20 -19L16 -17H-23Z" fill="#cc4c28" stroke="#824131" strokeWidth="1.4"/>
    <path d="M-24 -18H20M-12 -27Q-7 -24 -6 -18 M1 -27Q6 -24 7 -18" fill="none" stroke="#f6bf64" strokeWidth="1.5"/>
    <path d="M20 -9L20 -27" stroke="#503527" strokeWidth="2"/>
  </g>;
}

export function RiverJourney({berth,count}){
  const [x,y]=berths[berth-1];
  return <>
    {count===6&&<g className="evening-sky">
      {[[572,138,.34],[914,79,.27],[1054,137,.39],[1324,209,.35],[1376,297,.54],[1310,149,.22],[991,251,.23]].map(([a,b,k],i)=>
        <g key={i} transform={'translate('+a+' '+b+') scale('+k+')'}>
          <g className="sky-light" style={{animationDelay:-i*1.6+'s'}}>
            <circle fill="url(#lamp-halo)" r="65"/><use href="#painted-lamp"/>
          </g>
        </g>)}
    </g>}
    <g transform={'translate('+x+' '+y+')'} className="landing">
      <ellipse rx="57" ry="9" fill="none" stroke="#ffffdf" strokeWidth="2.1" opacity=".82"/>
      <ellipse rx="66" ry="13" fill="none" stroke="#ffeb99" strokeWidth="1.4" strokeDasharray="38 6 11 8"/>
      <ellipse cy="11" rx="9" ry="24" fill="url(#lamp-halo)" opacity=".53"/>
      <PaperFerry/>
      <g className="ferry-light" transform="translate(20 -22)">
        <circle r="26" fill="url(#lamp-halo)"/><circle r="4" fill="#fff2b2" stroke="#d87521" strokeWidth="1.5"/>
      </g>
    </g>
  </>;
}
