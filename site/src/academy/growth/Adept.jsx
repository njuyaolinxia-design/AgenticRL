import React,{useId} from 'react';
import {ranks} from '../world/regions';
import './Adept.css';

// A hand-drawn companion to the map's jade-robed rider. The eight little
// diamonds along the outer arc light only for actual exam passes.
const seals={
  ferry:['#146370','M-9 0Q-4-5 0 0T9 0M-9 6Q-4 1 0 6T9 6M-6-7H6'],
  mill:['#1d695b','M0-9V9M-9 0H9M-6-6 6 6M6-6-6 6M8 0A8 8 0 1 1-8 0 8 8 0 1 1 8 0'],
  kiln:['#aa4021','M0 9Q-11 7-5-4L-4 0Q2-5-1-10 13 5 0 9ZM0 9Q-3 7 1 1L3 7'],
  gate:['#355d8c','M-9-3H8L3-8M9 3H-8L-3 8'],
  lake:['#775693','M-10 0Q0-13 10 0 0 13-10 0ZM3 0A3 3 0 1 1-3 0 3 3 0 1 1 3 0'],
  bamboo:['#426a38','M-3 10 1-10M-4-3 3-2M-5 4 2 5M0 1Q6-5 10 0L0 1M-1 3Q-8-1-8-7L-1 3'],
  tower:['#895430','M-6-6H6L8-8M-8 1H8L10-1M-9 8H9M-6 8-2-6 0-10 2-6 6 8'],
  peak:['#8b372f','M-10 6-1-9 3 0 6-4 10 6M-4-3-1-1 1-3M-6 8H5'],
};

function Paint({id}){
  const tones={
    paper:['#fbfbec','#d8e9df','#8aafa7'],
    shade:['#597d7b','#284952','#152f36'],
    jade:['#43887b','#155e5d','#103b43'],
    hair:['#374b51','#172734','#101e29'],
    skin:['#ffefd2','#f6c59f','#c27e5f'],
    cinnabar:['#fa8555','#c6422b','#7b2222'],
    gold:['#fff5bb','#dcaa56','#a15e2d'],
    steel:['#166371','#bff9e9','#fcf8dc'],
  };
  return <defs>
    {Object.entries(tones).map(([key,[a,b,c]])=><linearGradient id={id+key} key={key} x1="85%" y1="0" x2="10%" y2="100%">
      <stop stopColor={a}/><stop offset=".5" stopColor={b}/><stop offset="1" stopColor={c}/>
    </linearGradient>)}
    <radialGradient id={id+'lit'}>
      <stop stopColor="#fffcda"/><stop offset="1" stopColor="#fffce5" stopOpacity="0"/>
    </radialGradient>
  </defs>;
}

function Air({rank,passed,p}){
  return <>
    <ellipse cx="166" cy="166" rx="145" ry="160" fill={p.lit}/>
    <g fill="none" stroke="#ac8042" strokeWidth=".8">
      <path opacity=".68" d="M85 251A124 124 0 0 1 178 32M198 36A124 124 0 0 1 274 215"/>
      <path opacity=".52" d="M254 60A131 131 0 0 1 294 179"/>
      {Array.from({length:8},(_,i)=><g key={i} transform={'rotate('+(46+i*7)+' 165 156)'}>
        <path d="M165 21 168 25 165 29 162 25Z" fill={i<passed?'#c4482b':'#fff8da'}/>
      </g>)}
      {rank>=3&&<circle cx="165" cy="156" r="111" strokeDasharray="17 4 1 4" opacity=".5"/>}
      {rank>=6&&<g className="adept-orbit" strokeWidth="1.5">
        {Array.from({length:24},(_,i)=><path d={i%3?'M165 34v4':'M165 31v12m-3-6h6'} key={i} transform={'rotate('+15*i+' 165 156)'}/>)}
      </g>}
    </g>
    <g className="adept-current">
      <path fill="#2a6b68" opacity=".42" d="M308 243Q293 298 104 308 18 311 10 284 6 303 75 306 263 302 308 243M18 167Q27 196 48 194C24 192 20 180 18 167"/>
      <path d="M11 278C10 316 289 286 310 234Q310 275 128 301C66 307-2 304 11 278" opacity=".55" fill={p.paper}/>
      {rank>=5&&<path fill={p.gold} d="M14 134C2 164 79 180 157 170Q12 189 14 134M56 313Q226 320 304 266 255 313 56 313"/>}
    </g>
    <g fill={p.jade} opacity=".8" className="adept-leaves">
      <path d="M278 174q-17 0-24 13 17-3 24-13M49 83q18 6 14 13-8-1-14-13M11 218q18-12 25-4-11 0-25 4M277 246q7-9 20-8-9 9-20 8"/>
      <path fill={p.cinnabar} d="M60 283q-7 9-18 8 6-7 18-8M268 121q-6 11-17 9 3-7 17-9"/>
    </g>
  </>;
}

function Locks({p}){
  return <>
    <g className="adept-hair">
      <path fill={p.hair} d="M149 49C127 61 145 110 91 104 52 100 46 126 31 127Q43 128 65 115C55 128 46 127 31 139 66 127 91 155 127 131Q117 144 75 151 165 153 165 76Z"/>
      <path fill="#466060" d="M145 64C135 125 96 98 65 117 96 105 135 134 145 64M54 131Q101 135 122 123 95 143 54 131"/>
      <path fill="none" stroke="#1a3337" strokeWidth=".9" d="M143 52C124 122 101 82 49 113Q36 123 23 119M125 128Q100 147 80 142T22 150M72 135Q37 131 18 146"/>
    </g>
    <g className="adept-ribbon">
      <path fill={p.cinnabar} d="M155 35C112 40 103 97 62 84Q29 73 16 89C38 79 55 98 83 92 126 84 122 47 155 39Z"/>
      <path fill="#ae3524" d="M155 36C116 46 139 66 78 62 48 60 32 66 28 76 57 51 112 85 132 57Z"/>
      <path fill="none" stroke="#f6be74" d="M53 83Q95 105 124 56"/>
    </g>
  </>;
}

function Face({p,rank}){
  return <>
    <path fill={p.skin} stroke="#925b43" strokeWidth=".8" d="M153 88 157 59 181 46Q191 49 189 63L188 66 192 71 189 72 188 76 186 77Q186 84 182 84L174 82 172 98Z"/>
    <path fill="#c98563" d="M175 82 170 89 161 66Z"/>
    <path fill="#63392c" d="M185 74.6 189 74.4 188 75.4Z"/>
    <path fill="#1a2832" d="M175 59Q179 57 187 61L185 62Z"/>
    <path fill="white" d="M178 64 185 64 184 67 181 66Z"/>
    <path fill="#152735" d="M177 63 186 63 185 64H184V66Q183 68 182 66L181 64Z"/>
    <path fill={p.hair} d="M155 86Q135 76 141 53C146 26 192 26 193 53Q190 43 172 56L166 70 164 63Q158 67 155 86"/>
    <path fill={p.skin} d="M163 65Q156 57 158 66 159 71 164 71"/>
    <circle cx="161.5" cy="71" r="1.3" fill="#ffc466"/>
    <path fill="#142433" d="M161 42Q196 32 194 65 193 52 185 50C176 50 173 76 179 85Q170 77 173 58C166 68 171 84 160 98Q166 82 163 58L171 48Z"/>
    <path fill="none" stroke="#1c3542" strokeWidth=".9" d="M173 50Q161 63 171 94M185 47Q197 57 196 73M151 46Q183 20 193 44"/>
    <path fill="#576968" opacity=".8" d="M145 56Q152 33 178 39 159 38 145 56M150 61Q157 47 169 46 158 50 150 61M173 44Q189 40 191 50 186 44 173 44"/>
    <path fill={p.hair} d="M149 39Q130 31 144 19C153 12 169 25 157 37Z"/>
    <path fill="#435454" d="M141 28Q144 16 156 23 147 21 141 28Z"/>
    <path fill={p.gold} d="M143 39 158 30 162 36 147 44Z"/>
    <path fill="#b57b36" d="M127 27 175 28 128 30Z"/>
    <circle fill={p.gold} cx="129" cy="28" r="3"/>
    {rank>=3&&<path fill={p.gold} stroke="#935d32" strokeWidth=".5" d="M143 40 135 21 148 31 143 8 156 27 163 17 161 35Z"/>}
  </>;
}

function Hem({p,rank}){
  return <>
    <path fill={p.hair} d="M176 234Q183 267 183 307L188 316 212 313 220 308Q221 305 213 305L198 306 199 289 207 253ZM122 230 113 279Q102 290 109 293L134 301 141 296 128 287 153 243Z"/>
    <path fill={p.gold} d="M184 312 188 316 213 313 221 307 203 311ZM108 290 109 293 135 302 141 296 133 298Z"/>
    <path fill={p.jade} d="M183 295 196 292 199 304 210 305 190 308ZM113 280 129 286 132 291 110 287Z"/>
    <path fill={p.shade} d="M169 155Q114 176 81 250L59 279 113 260 104 269 130 277 170 240 160 263 191 294 215 266 215 217 181 162Z"/>
    <path fill={p.jade} d="M179 155Q205 192 208 241L203 281 191 284 172 259 175 214 138 264 98 259 139 165Z"/>
    <path fill="#102a34" opacity=".7" d="M176 172Q161 230 121 269L174 211 183 270 185 216 196 258 183 193 194 201Z"/>
    <g className="adept-hem">
      <path fill={p.jade} d="M163 150Q140 193 95 203L42 221 18 244Q47 220 75 228 106 243 118 234L83 270 135 253 165 214Z"/>
      <path fill={p.paper} d="M160 150Q118 214 54 210L25 218Q58 219 68 229L92 229 57 244Q86 244 106 234 93 248 76 261Q152 234 168 166Z"/>
      <path fill="#3b696a" opacity=".68" d="M145 187Q123 228 53 216L85 223 61 235Q127 223 145 187M152 187Q114 227 115 225L101 245 120 229Z"/>
      <path fill="#f7f8dd" d="M33 215Q91 228 139 179 96 213 33 215"/>
      <path fill={p.shade} d="M147 161Q118 209 55 204 77 200 96 192Z"/>
      {rank>=2&&<path fill="none" stroke="#edd18a" strokeWidth="1.8" d="M159 190Q126 254 75 233M122 233Q106 257 82 261"/>}
    </g>
    <path fill={p.paper} stroke="#426a69" strokeWidth=".8" d="M165 161Q168 198 101 280L125 272 151 277Q170 246 179 185L184 216 201 288 216 265 230 259Q204 209 183 157Z"/>
    <path fill="#63948f" d="M168 183Q147 253 118 272L149 268Q164 233 168 183M182 181 206 276 224 260Q210 260 182 181"/>
    <path fill="#f7f7dc" d="M176 190Q158 252 149 267L137 272 153 271ZM193 188Q198 232 226 255L213 234Z"/>
    <path fill={p.jade} d="M186 163Q179 228 149 295L139 265 122 260Q168 213 160 163Z"/>
    <path fill="none" stroke={rank>=2?'#e9bc6a':'#a5cabe'} strokeWidth="1.5" d="M178 177Q175 239 149 284L143 263 132 258Q164 211 166 184M191 187Q204 248 221 257L204 272"/>
    {rank>=4&&<g fill={p.gold}>
      <path d="M148 269Q157 238 154 226L160 244 167 218 164 245ZM213 266 198 223 204 253 198 247Z"/>
      <path d="M132 256Q162 251 154 242 147 236 145 245 152 241 148 248L142 250C134 234 163 231 159 245Q155 256 132 256"/>
    </g>}
    <g className="adept-stream">
      <path fill={p.cinnabar} d="M148 156Q116 193 89 184C50 165 32 213 9 193 29 223 58 180 83 192 116 204 147 178 155 160Z"/>
      {rank>=1&&<path fill={p.jade} d="M143 162Q94 184 65 170C47 164 31 178 25 174 61 151 91 190 143 159Z"/>}
    </g>
  </>;
}

function Gesture({p}){
  return <>
    <path fill={p.shade} d="M179 101 199 117 215 101 230 116 216 165 184 149Z"/>
    <path fill={p.skin} stroke="#9b6643" strokeWidth=".8" d="M211 110 217 101Q216 88 221 93L225 94 226 83Q228 77 229 85L230 93 232 83Q235 79 235 85L232 99 221 114Z"/>
    <path fill="#c0835e" d="M218 96Q217 92 226 97 223 102 218 100L222 99Z"/>
    <path fill={p.jade} d="M208 109 216 101 226 110 222 119Z"/>
    <path fill={p.gold} d="M212 105 223 114 225 112 214 103Z"/>
    <path fill={p.paper} stroke="#315654" strokeWidth=".8" d="M187 107 198 118 209 105 227 120Q212 157 219 185 197 170 193 166L185 134Z"/>
    <path fill={p.jade} d="M207 104 205 110 220 124 214 132 212 157 216 182Q218 132 228 120Z"/>
    <path fill="#476568" opacity=".64" d="M190 125 216 116 201 128 199 123 211 140 196 134 211 174 193 159Z"/>
    <path fill="none" stroke="#d8b779" d="M209 109 224 121Q215 136 215 157"/>
  </>;
}

function Tunic({p,rank}){
  return <>
    <path fill={p.paper} stroke="#466d68" d="M163 89 174 87Q191 100 195 121L180 160 145 159 129 118 137 102Z"/>
    <path fill={p.shade} d="M158 89 172 104 176 87 182 94 176 125 175 150 142 155 137 109Z"/>
    <path fill={p.paper} d="M174 81 183 98 176 135 175 107 160 90Z"/>
    <path fill={p.jade} d="M173 87 184 97 180 125 179 104Z"/>
    <path fill={p.jade} d="M150 79 169 90 184 111 183 140 170 115 140 91Z"/>
    <path fill="#fbfbe8" d="M154 77 169 89 180 102 167 94 157 92Z"/>
    <path fill="#396c69" d="M193 115 180 138 177 153 187 145 184 139Z"/>
    <path fill={p.gold} d="M138 147Q159 159 187 143L186 162Q162 173 141 164Z"/>
    <path fill={p.hair} d="M138 149Q164 159 187 145L186 160Q164 170 141 162Z"/>
    <path fill={p.cinnabar} d="M140 156 189 149 187 154 143 161Z"/>
    <path fill={p.gold} d="M177 146 187 152 177 161 169 156Z"/>
    <circle cx="178" cy="154" r="4" fill="#238c7f"/>
    {rank>=5&&<g fill="none" stroke={p.gold} strokeWidth="1.5">
      <path d="M142 88 172 111 178 128M158 90 173 98 173 103 170 102"/>
      <path d="M181 114 182 131 190 115 185 133"/>
    </g>}
  </>;
}

function Sword({p,merits}){
  return <>
    {merits>=1&&<g className="adept-knot">
      <path fill="none" stroke="#9f2c22" strokeWidth="1.6" d="M215 139Q256 146 232 183L227 199M229 188Q242 179 237 168"/>
      <path fill={p.cinnabar} d="M234 185Q214 190 211 226L222 202 216 223Q234 200 234 185"/>
      <path fill={p.gold} d="M227 187 232 181 237 186 232 191Z"/>
    </g>}
    <g transform="translate(172 169) rotate(-35)">
      {merits>=3&&<g className="adept-glow">
        <path fill="#15a899" opacity=".56" d="M-201 0-50-17-8-10-12 11-56 13Z"/>
        <path fill="#fffcd7" d="M-204 1Q-87-27-17-9L-88-10ZM-171 6Q-94 24-21 8L-88 13Z"/>
      </g>}
      <path fill={p.steel} stroke="#245457" strokeWidth="1" d="M-17-6-152-4-183 0-152 4-17 6Z"/>
      <path fill="#163f4b" d="M-17 0H-179L-152 4-17 5Z"/>
      <path fill="#fffce2" d="M-17 1-165 0-18-1Z"/>
      <path fill={p.gold} d="M-20-3-21 3-69 0Z"/>
      <path fill={p.hair} d="M-16-4H45V4H-16Z"/>
      {merits>=3&&<path fill="#fffdbf" d="M-160-16-158-3-148 0-158 2-160 16-162 3-174 0-162-3ZM-97-10-95-2-89 0-95 2-97 10-99 2-105 0-99-2"/>}
      <path fill={p.gold} d="M-33-13-14-10-10 0-14 10-33 13-22 7-30 0-22-7ZM42-6H52L57 0 52 6H42Z"/>
      <path fill={p.jade} d="M-26 0-20-5-15 0-20 5ZM45 0 49-4 54 0 49 4Z"/>
      <path stroke="#c69b58" strokeWidth="1.8" d="M18-4 14 4M25-4 21 4M32-4 28 4M39-4 35 4"/>
    </g>
  </>;
}

function Arm({p,rank}){
  return <>
    <path fill={p.skin} stroke="#825338" strokeWidth=".9" d="M148 160 162 164 173 158 179 158Q185 160 184 164L180 170 180 173 177 176 171 178 165 181 159 176 142 173Z"/>
    <path fill="none" stroke="#a26b54" strokeWidth=".9" d="m180 170-3-6m0 11-4-8m-1 10-4-6"/>
    <path fill={p.hair} d="M135 140 164 159 154 179 126 169Z"/>
    <path fill="#e1af62" d="M155 152 157 154 146 175 142 173ZM160 157 163 158 154 178 152 177Z"/>
    <path fill={p.paper} stroke="#35585a" strokeWidth="1" d="M155 101Q130 92 126 121L106 147Q99 155 104 162L76 180Q109 179 130 186L143 166 148 142 139 134 155 113Z"/>
    <path fill="#689991" d="M134 110 129 135 133 146 139 125 137 141 122 152 139 153 133 169 87 178 114 166 107 159 125 149 118 144Z"/>
    <path fill={p.shade} d="M117 148 125 141 121 139 139 121 120 146M113 154 132 157 101 165 116 159Z"/>
    <path fill={p.jade} d="M133 135 153 148Q134 185 115 188L90 179 122 174 133 161 141 146Z"/>
    <path fill="#285350" d="M131 93Q102 107 107 140L146 123 159 106Z"/>
    <path fill={p.jade} d="M149 83Q109 108 93 101 104 111 121 111L103 133 157 111 177 124Z"/>
    <path fill="#8db7a6" d="m107 107 37-18 8 9-18 3 8-4ZM125 116 141 108 118 125Z"/>
    <path fill="none" stroke={rank>=2?'#ebc36e':'#afccc1'} strokeWidth="1.8" d="M116 123 153 108 172 117M136 141 148 149Q136 174 122 180L110 182"/>
    {rank>=1&&<g>
      <path fill={p.gold} d="M112 128 130 120 125 135 117 136Z"/>
      <circle cx="121" cy="129" r="5" fill={p.jade} stroke="#d2a657"/>
      <path fill="#b7f3e1" d="M118 129 121 125 124 129 121 133Z"/>
    </g>}
    {rank>=2&&<g fill={p.gold}>
      <path d="M118 107 144 101 141 108 128 110 135 106ZM139 114 158 86 150 115 143 117Z"/>
      <path fill="#1c6d64" d="M143 112 149 99 148 111Z"/>
    </g>}
  </>;
}

function Pendant(){
  return <g className="adept-pendant">
    <path stroke="#812e1d" strokeWidth="1.4" fill="none" d="M186 158Q188 181 199 191L191 205 189 221M199 193 195 205"/>
    <circle cx="193" cy="201" r="9" fill="#eef3cc" stroke="#b18343" strokeWidth="1.2"/>
    <path fill="#148b7d" d="M193 192A9 9 0 0 0 193 210C186 202 202 202 193 192"/>
    <circle cx="190" cy="197" r="1.3" fill="#fff6bd"/>
    <circle cx="196" cy="204" r="1.3" fill="#1b8072"/>
    <path fill="#ad3e29" d="M190 211 185 232 190 225 192 230Z"/>
  </g>;
}

function Charm({type,p}){
  if(!Object.hasOwn(seals,type))return null;
  const [ink,mark]=seals[type];
  return <g className="adept-seal">
    <g transform="translate(232 57)">
      <circle r="32" fill={p.lit}/>
      <path fill={p.gold} d="M0-23 21 0 0 23-21 0Z"/>
      <circle r="16" fill={ink} stroke="#ffebb7" strokeWidth="1.3"/>
      <path d={mark} fill="none" stroke="#fff7c6" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M-23-4Q-22-18-7-21M23 4Q22 18 7 21" fill="none" stroke={ink}/>
    </g>
  </g>;
}

export default function Adept({level='凡人',equipped='',passed=0,merits=0,graduated=false}){
  const id='adept'+useId().replace(/[^a-zA-Z0-9_]/g,'');
  const p=Object.fromEntries(['lit','paper','shade','jade','skin','gold','cinnabar','hair','steel'].map(key=>[key,'url(#'+id+key+')']));
  const rank=Math.max(0,ranks.indexOf(level));
  return <svg className="adept" data-level={rank} data-equipped={equipped} data-merits={merits}
    viewBox="0 0 330 340" aria-hidden="true" focusable="false">
    <Paint id={id}/>
    <Air {...{p,rank,passed}}/>
    <g className="adept-rider" strokeLinejoin="round">
      <Locks p={p}/>
      <Hem p={p} rank={rank}/>
      <Gesture p={p}/>
      <Face p={p} rank={rank}/>
      <Tunic p={p} rank={rank}/>
      <Sword p={p} merits={merits}/>
      <Arm p={p} rank={rank}/>
      {merits>=2&&<Pendant/>}
      {graduated&&<g className="adept-key" stroke="#784823" strokeWidth="1.3">
        <path d="M188 158Q191 178 211 186" stroke="#982e1f" strokeWidth="2" fill="none"/>
        <g transform="translate(212 194) rotate(-20)" fill={p.gold}>
          <path d="M-2.5 6V31H7V27H2.5V23H7V19H2.5V6Z"/>
          <path fillRule="evenodd" d="M0-10 10 0 0 10-10 0ZM0-4 4 0 0 4-4 0Z"/>
        </g>
      </g>}
      <Charm type={equipped} p={p}/>
    </g>
    {rank>=7&&<g className="adept-current" fill={p.gold}>
      <path d="M288 182Q287 217 168 230 93 238 44 234 88 249 204 227 294 210 288 182Z"/>
      <path d="M270 229 274 209 286 204 274 202 270 187 267 202 255 205 268 209Z"/>
    </g>}
    {rank>=8&&<g className="adept-glow" fill={p.gold}>
      <path d="M26 198C28 259 295 199 304 147 297 205 23 267 26 198M5 169Q45 183 57 173 36 190 5 169"/>
      <path d="M73 177 76 188 87 191 76 194 73 206 69 193 60 191 69 187Z"/>
    </g>}
  </svg>;
}
