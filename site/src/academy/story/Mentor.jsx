import React,{useId} from 'react';
import './Mentor.css';

const colors={
  jade:['#66a494','#28796d','#0c474a'],
  pine:['#26575a','#163e45','#102833'],
  silk:['#faf6de','#d3e7d6','#7eaaa4'],
  hair:['#f4f0df','#bacdc8','#566f77'],
  beard:['#fffbe8','#ececdb','#91aeac'],
  skin:['#ffe3bd','#f2be96','#c77b5b'],
  rope:['#f08355','#c7462c','#7b2222'],
  gold:['#fce0a2','#d0974e','#794627'],
  bamboo:['#dfb772','#9c6f3d','#503826'],
  paper:['#fff9d6','#f4dca8','#cd9b64'],
};
function Ink({id}){
  return <defs>
    {Object.entries(colors).map(([k,[a,b,c]])=><linearGradient key={k} id={id+k}
      x1="75%" y1="3%" x2="9%" y2="95%">
      <stop stopColor={a}/><stop offset=".54" stopColor={b}/><stop offset="1" stopColor={c}/>
    </linearGradient>)}
    <radialGradient id={id+'sun'}>
      <stop offset=".44" stopColor="#fffae2" stopOpacity=".75"/>
      <stop offset="1" stopColor="#fff9df" stopOpacity="0"/>
    </radialGradient>
  </defs>;
}

function Coat({p}){
  return <>
    <path fill={p.pine} d="M113 133 62 173Q49 179 45 196L28 274 57 295Q103 308 180 303L254 292Q277 269 264 232L238 179 189 148 173 123Z"/>
    <path fill={p.skin} d="M118 113Q137 151 106 161L170 211 200 161 180 118Z"/>
    <path fill={p.jade} d="M194 147Q235 160 243 183L262 232 226 226 197 192Z"/>
    <path fill={p.silk} d="M185 132Q194 162 159 195L178 243 209 160 202 146ZM97 145 123 128 185 193 171 244Z"/>
    <path fill={p.pine} d="M185 137 197 147 200 183 167 270 136 224 163 192 188 164Z"/>
    <path fill={p.jade} d="M209 150Q200 193 165 260L165 297 214 265 226 205Z"/>
    <path fill={p.silk} d="M203 147 212 157Q190 238 142 299L135 289Q184 216 203 147"/>
    <path fill={p.gold} d="M212 157 216 160Q185 247 144 300L140 298Q188 233 212 157"/>
    <path fill={p.jade} d="M114 138Q77 163 54 173 40 181 35 210L23 260 54 290Q95 305 151 302L160 257 146 199Z"/>
    <path fill={p.pine} d="M58 186 33 230 79 224 98 211 138 271 134 221 96 177Z"/>
    <path fill={p.silk} d="M119 123Q109 148 165 196L182 215 159 260 126 204 91 157Z"/>
    <path fill="#527d79" d="M107 151Q116 188 161 222L170 207Q146 188 107 151"/>
    <path fill={p.pine} d="M98 139 120 121Q112 148 168 200L179 210 170 232Q96 164 98 139"/>
    <path fill={p.gold} d="M107 127Q109 156 178 220L176 225Q108 167 103 134Z"/>
    <path fill={p.jade} d="M111 123C82 139 93 156 52 159L66 164Q34 181 25 209C43 201 69 199 102 170L117 182 112 171 142 190Q106 147 111 123"/>
    <path fill="#73b4a0" d="M100 138 81 167 97 158Q76 181 39 193L69 175 54 180Q85 161 100 138"/>
    <path fill="none" stroke="#deb26a" strokeWidth="1.6" d="M36 200Q79 189 104 160L125 179M50 194Q68 178 76 182L70 185"/>
    <path fill={p.gold} d="M112 213 124 228 138 230 149 248 143 269 124 269 113 256Z"/>
    <path fill="#c7ebc5" stroke="#124e4d" strokeWidth="2" d="M130 226Q159 245 135 263 111 253 130 226"/>
    <path fill="#166964" d="M132 258Q117 241 136 238 144 239 141 248L133 251Q142 239 132 243 126 247 132 258Z"/>
    <path fill="none" stroke="#a83b28" strokeWidth="3" d="m135 262-4 22m4-21 1 22"/>
  </>;
}

function Hair({p}){
  return <>
    <g className="yz-breeze">
      <path fill={p.hair} stroke="#587376" d="M110 81Q108 127 60 127 39 124 24 141 45 131 62 138 87 149 130 126Z"/>
      <path fill="#edf0df" d="M112 98Q102 134 46 131 104 142 112 98"/>
      <path fill="none" stroke="#7f999b" d="M102 92C85 141 54 105 18 137M101 121Q83 148 48 143 26 138 8 158"/>
    </g>
    <g className="yz-tie">
      <path fill={p.rope} d="M125 35C88 34 101 91 62 82Q38 79 17 103 38 89 65 92C102 99 98 44 125 39"/>
      <path fill="#912926" d="M118 37Q99 42 96 57C77 92 57 55 27 75 46 53 80 79 93 54Q102 39 118 37"/>
      <path fill="none" stroke="#f6be74" d="M43 86Q86 100 96 64"/>
    </g>
    <path fill={p.hair} stroke="#42636a" strokeWidth="1.7" d="M106 46Q74 29 100 13C118 0 146 11 138 32L133 45Z"/>
    <path fill="#f8f5e3" d="M98 36Q91 13 122 13 93 19 98 36M104 33Q111 9 133 19 118 16 104 33"/>
    <path fill={p.pine} d="M97 48 96 33 131 24 141 38 116 43Z"/>
    <path fill={p.gold} d="M98 32 130 24 134 28 98 36ZM101 41 137 30 139 35 101 46Z"/>
    <path fill={p.bamboo} d="M66 25 162 41 68 31Z"/>
    <path fill={p.gold} d="M53 20Q58 34 78 31 73 19 53 20"/>
    <circle cx="69" cy="27" r="4" fill="#1a7263"/>
    <path fill={p.hair} stroke="#38545e" strokeWidth="1.6" d="M100 125Q79 101 88 69C90 29 158 20 192 45 219 65 196 97 202 120L157 122 124 136 92 146Q106 138 100 125"/>
    <path fill="#496875" d="M92 82Q96 43 145 37 106 46 92 82M98 100Q111 77 148 59 117 94 118 119L91 145Q109 125 98 100"/>
    <path fill="none" stroke="#70888c" strokeWidth="1.3" d="M83 78Q89 24 158 30M112 39Q183 8 210 65M80 87Q79 62 100 48"/>
  </>;
}

function Brows({p,mood}){
  const think=mood==='think',smile=mood==='smile';
  return <>
    <path d="M133 79Q149 65 164 71M172 70Q183 66 192 75M141 74Q153 65 164 67" stroke="#b87255" fill="none" opacity=".64"/>
    <g stroke="#806956" strokeWidth="1.2" fill={p.beard}>
      <path d={think?'M118 83Q142 71 160 85L165 90Q142 81 135 87L139 83Q122 88 115 80Z':'M117 86Q130 86 145 78 161 72 165 84 147 81 137 89L140 85Q126 92 117 86Z'}/>
      <path d={think?'M180 87Q190 78 201 82L205 85 197 85 200 88 181 91Z':'M181 85Q186 74 198 83L207 85Q201 89 194 86L197 89Q187 84 181 85Z'}/>
    </g>
    {smile?<g fill="#472c29">
      <path d="M132 98Q148 80 161 97 149 91 132 98M183 97Q194 84 201 97 194 92 183 97"/>
      <path fill="#ca785c" d="M125 89 134 96 121 94 132 100 120 105 136 101ZM139 101Q149 106 162 99 153 109 139 101M185 100Q191 104 201 100 196 107 185 100"/>
    </g>:<g className="yz-eyes">
      <path fill="#fff8df" d="M134 95Q150 84 162 96 143 101 134 95M183 96Q192 88 201 95 192 102 183 96"/>
      <g transform={think?'translate(-7 2.5)':'translate(0 0)'}>
        <circle cx="153" cy="94" r="5.5" fill="#352821"/><circle cx="155" cy="92" r="1.5" fill="white"/>
        <circle cx="195" cy="94.6" r="4.6" fill="#352821"/><circle cx="196" cy="93" r="1.2" fill="white"/>
      </g>
      <path fill="#563128" d="M131 96Q149 79 163 96 148 86 131 96M182 96Q193 85 203 95 192 90 182 96"/>
      <path fill="none" stroke="#b57557" strokeWidth="1.2" d="M132 100Q144 106 156 101M185 101Q191 105 200 100M132 95 124 92M135 98 124 99"/>
    </g>}
  </>;
}

function Head({p,mood}){
  const smile=mood==='smile',think=mood==='think';
  return <g transform={think?'translate(0 2) rotate(8 150 138)':smile?'rotate(-4 150 138)':undefined}>
    <Hair p={p}/>
    <path fill={p.skin} stroke="#875444" strokeWidth="1.25" d="M109 89Q91 73 98 102 105 128 120 120C131 148 166 166 184 150Q204 132 202 100L199 78Q189 48 157 45L126 60Z"/>
    <path fill="#b66a50" d="M114 105Q105 88 102 98 100 104 108 111L107 102Z"/>
    <path fill={p.hair} d="M117 110Q108 98 103 84C107 61 146 64 163 42Q197 41 200 82 191 57 163 56C137 77 115 72 117 110"/>
    <path fill={p.beard} d="M92 78Q111 60 129 57L118 65 157 48Q143 61 125 67L139 65 111 82 116 73ZM157 42Q185 25 200 72 178 41 157 42"/>
    <path fill="none" stroke="#71888c" d="M96 84Q99 69 136 55M110 85Q121 71 141 66M138 72Q172 46 187 63"/>
    <path fill="#cf725a" opacity=".32" d="M126 104Q139 100 154 108 142 118 126 104M192 110Q197 103 202 105L200 116Z"/>
    <Brows p={p} mood={mood}/>
    <path fill="none" stroke="#ac6348" strokeWidth=".9" d="M158 110Q148 112 147 117M157 107Q149 108 143 115M193 110Q199 111 201 114"/>
    <path fill="#fff0c9" d="M136 103Q150 108 159 101 153 110 136 103M180 105Q184 105 184 110L180 111Z"/>
    <path fill="#8a4a36" d={think?'M157 130Q169 134 188 130 173 137 157 130':smile?'M149 123Q171 140 196 121 183 144 171 141 161 141 149 123':'M155 125Q174 129 190 126 185 138 174 138 165 138 155 125'}/>
    {!think&&<path fill="#fff9dc" d={smile?'M155 127Q174 137 192 125 186 135 173 135 161 134 155 127':'M161 126Q174 130 187 127 173 133 161 126'}/>}
    <g className="yz-beard">
      <path fill={p.beard} stroke="#526d74" strokeWidth="1.4" d="M116 91Q122 117 143 122Q160 149 175 141 190 139 199 125Q204 155 186 173L192 164Q177 196 153 201L162 193Q139 214 107 205 130 202 138 185 123 191 112 188 136 177 128 155 111 133 116 91"/>
      <path fill="#8aa3a4" d="M119 111Q123 136 146 149L137 147Q157 180 130 199 143 186 137 176L129 185Q141 173 119 111M149 178Q142 164 151 156 150 172 159 182L159 167 171 145Q151 190 134 196ZM176 177Q186 160 186 149L188 159 194 148Z"/>
      <path fill="#fffde9" d="M133 134Q146 147 164 149L155 158 161 155 153 176 148 151ZM176 153 193 142 171 171Z"/>
      <path fill="none" stroke="#7f9a9d" strokeWidth="1.2" d="M123 139Q144 193 105 195M166 190Q134 224 99 209M187 168Q165 210 143 211"/>
    </g>
    <path fill={p.beard} stroke="#8e7966" strokeWidth="1.1" d="M175 116C168 101 146 126 130 112Q135 124 148 123L140 126C156 132 161 119 175 119Q191 130 207 119L198 119 203 114Q191 118 183 112Z"/>
    <path fill="#be7653" d="M171 85 171 102 164 111Q169 122 183 115L189 112 179 100 176 87Z"/>
    <path fill={p.skin} d="M172 86Q176 96 185 106 193 113 176 115L169 112 171 109Z"/>
    <path fill="#804438" d="M165 112Q169 109 173 115L166 113ZM183 115 188 111Q189 114 183 115"/>
  </g>;
}

// The brush pivots at the grip, so the hand stays on the same spot
// whether the ferryman is comparing a line or explaining it.
function Brush({p,mood}){
  const angle=mood==='think'?14:mood==='smile'?-34:-15;
  return <>
    <path fill={p.pine} d="M65 229Q30 223 18 250L10 275 4 282Q64 308 116 298L126 252 97 239Z"/>
    <g transform={'rotate('+angle+' 88 231)'}>
      <g className="yz-brush">
        <path fill={p.bamboo} stroke="#67442a" strokeWidth="1.3" d="M84 157 92 157 91 279Q88 283 85 279Z"/>
        <path fill={p.pine} stroke="#fff2cb" strokeWidth="1.45" d="M82 163C68 142 95 136 84 114 93 129 106 141 94 163Z"/>
        <path fill={p.silk} d="M82 161C77 153 85 136 90 135L88 149 96 141 94 163Z"/>
        <path fill={p.rope} d="M81 161H95V174H81Z"/>
        <path fill={p.gold} d="M80 161H96V164H80ZM82 170H94V173H82ZM82 266H94V273H82Z"/>
        <path fill="none" stroke="#dfc58c" strokeWidth="1.7" d="M90 180V218M90 255V264"/>
      </g>
    </g>
    <path fill={p.skin} stroke="#864c39" strokeWidth="1.3" d="M51 243Q56 231 62 218L81 209Q98 204 104 216L101 220 91 218 82 226 96 232 100 229 104 234 100 239 100 244 96 246 94 251 77 252 65 265Z"/>
    <path fill="#a7634b" d="M62 222 81 215 75 222 82 231 69 226 62 235ZM81 234Q90 240 100 239 90 243 81 234M80 243Q86 248 99 244 94 250 80 243"/>
    <path fill={p.skin} stroke="#9c5d43" d="M70 235Q81 213 105 218L109 223Q105 229 91 228L79 243"/>
    <path fill={p.pine} d="M39 240 54 227 84 259 63 283 19 267Z"/>
    <path fill={p.silk} d="M41 240 52 229Q71 246 82 260L77 268Z"/>
    <path fill={p.jade} d="M7 275Q15 244 47 230L87 269Q78 290 56 293L12 282Z"/>
    <path fill="#619a89" d="M12 270 24 251 45 242 59 258 35 248 44 254Z"/>
    <path fill="none" stroke="#dfae6d" strokeWidth="1.7" d="M32 240Q56 248 76 276L69 281 58 271 65 270"/>
  </>;
}

function Letter({p}){
  return <g className="yz-letter">
    <path fill={p.jade} d="M205 284Q230 255 252 225 277 220 289 273L295 285Q241 303 182 299Z"/>
    <path fill={p.pine} d="M282 254 265 270 244 298 274 291 267 282Z"/>
    <path fill={p.paper} stroke="#886241" strokeWidth="1.3" d="M145 230C194 237 214 194 255 190Q255 240 269 262C230 267 191 310 156 295Z"/>
    <path fill="#a3733f" opacity=".32" d="M149 239Q173 245 207 222L180 240Q169 247 156 245L166 296 155 295Z"/>
    <path fill="none" stroke="#b38c53" strokeWidth="1.2" d="M152 236Q179 241 215 213 238 198 252 196M160 290C200 297 238 250 262 259"/>
    <path fill={p.bamboo} stroke="#755333" d="M139 224Q135 222 148 220L162 295Q163 300 151 299ZM251 183Q252 180 260 181L277 266Q274 270 267 269Z"/>
    <path fill={p.gold} d="M136 225 151 221 152 226 137 229ZM148 293 163 290 164 296 149 299ZM249 186 262 183 263 188 250 191ZM266 262 278 259 279 264 267 267Z"/>
    <g fill="none" stroke="#655737" strokeWidth="2" strokeLinecap="round">
      <path d="M242 210 244 221M246 228 248 239M231 214 233 226M234 231 238 247M221 221 223 231M224 236 225 244M226 248 227 254"/>
      <path d="M207 231 209 239M210 245 212 257M198 236 200 251M187 241 188 250M189 255 190 260" opacity=".7"/>
    </g>
    <path fill="#b13925" d="M174 269 186 266 188 278 176 281Z"/>
    <path fill="none" stroke="#ebc383" d="M182 278 181 270 177 271 178 275M184 268 185 275 179 277"/>
    <path fill={p.skin} stroke="#8e5941" strokeWidth="1.2" d="M268 255Q263 247 258 248L250 236Q251 230 259 233L267 237Q266 220 272 214 277 209 279 216L277 223Q285 225 283 230 289 233 285 239L286 245 281 250 276 254Z"/>
    <path fill="#b3674c" d="M277 223 273 230Q278 225 283 229ZM283 230Q278 229 275 238L281 233 286 236ZM286 238 277 244 283 243Z"/>
    <path fill={p.silk} d="M262 253 282 246 285 251 263 264Z"/>
    <path fill={p.jade} d="M252 268Q263 257 285 249L295 276 282 286 247 293Z"/>
    <path fill="none" stroke="#e4ba79" strokeWidth="2" d="M250 277Q270 263 288 259"/>
  </g>;
}

export default function Mentor({mood='talk'}){
  const id='yz'+useId().replace(/[^a-zA-Z0-9_]/g,'');
  const p=Object.fromEntries([...Object.keys(colors),'sun'].map(k=>[k,'url(#'+id+k+')']));
  return <svg className="yz-mentor" data-mood={mood} viewBox="0 0 300 312"
    aria-hidden="true" focusable="false" strokeLinejoin="round">
    <Ink id={id}/>
    <ellipse cx="150" cy="151" rx="150" ry="150" fill={p.sun}/>
    <path d="M35 136A117 117 0 0 1 265 139M244 75Q258 93 262 112" fill="none" stroke="#ba8b43" opacity=".63"/>
    <g className="yz-sprig" fill={p.jade}>
      <path d="M245 127q6-15 27-16-8 14-27 16M243 128q-11-2-15-16 15 5 15 16M19 190q3-14 18-18-4 14-18 18"/>
      <path fill={p.rope} d="M247 145q20-8 33 0-14 6-33 0"/>
    </g>
    <Coat p={p}/>
    <Head {...{p,mood}}/>
    <Brush {...{p,mood}}/>
    <Letter p={p}/>
    <path fill="#2d736c" opacity=".46" d="M2 279Q120 318 297 282 184 320 2 279"/>
    <path fill={p.gold} d="M14 288Q130 312 278 294 149 318 14 288"/>
  </svg>;
}
