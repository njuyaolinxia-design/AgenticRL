import assert from 'node:assert/strict';
import {drill,judge} from './src/academy/tutor/drills.js';
import {route} from './src/academy/world/regions.js';

// Recompute from the numbers the learner actually sees. The queue is
// advanced second by second, the pipeline batch by batch.
const numbers=text=>text.match(/\d+/g).map(Number);
function expected(t){
  const [a,b,c,d,e,f,g,h]=numbers(t.question);
  switch(t.id+'.'+t.level){
    case 'ferry.2':return b-a;
    case 'mill.2':{
      let pending=a;
      for(let i=0;i<d;i++){pending+=b;pending-=Math.min(c,pending);}
      return pending;
    }
    case 'mill.3':return Math.max(a,b,c)-a;
    case 'kiln.2':{
      let n=0;
      while(b+c+(n+1)*d<=a)n++;
      return n;
    }
    case 'kiln.3':{
      let n=0;
      while(n*c<a+b*c)n++;
      return e+n*d;
    }
    case 'gate.2':return Math.max(b,c)-a;
    case 'gate.3':return [[c,d],[e,f],[g,h]].reduce((n,[v,count])=>n+(v>=a-b?count:0),0);
    case 'lake.2':return (a+b+c+d)/4;
    case 'bamboo.2':return b+d;
    case 'tower.2':return a-b;
    case 'tower.3':return a+b*c;
    case 'peak.2':return (c-d)/a;
    case 'peak.3':{
      let left=0,right=0;
      for(let i=0;i<c;i++){left+=a;right=Math.max(left,right)+b;}
      return right;
    }
    default:throw Error(t.id+'.'+t.level);
  }
}
function choice(t){
  const q=t.question;
  switch(t.id+'.'+t.level){
    case 'ferry.1':return q.includes('观察')?/看到/:q.includes('动作')?/主动/:/判卷/;
    case 'ferry.3':{
      const [n,i]=numbers(q);
      return new RegExp('^'+n+' 号 · 第 '+i+' 次');
    }
    case 'mill.1':{
      const [,inbound,outbound]=numbers(q);
      return inbound===outbound?/一样长/:inbound>outbound?/变长/:/变短/;
    }
    case 'kiln.1':return /缓存/;
    case 'gate.1':return /排队/;
    case 'lake.1':return new RegExp('拿 '+numbers(q)[1]+' 号');
    case 'lake.3':return /./;
    case 'bamboo.1':return /^工具返回/;
    case 'bamboo.3':return q.includes('已入账')?/取回/:q.includes('读不到')?/暂停/:/重新发送/;
    case 'tower.1':return /成功回执/;
    case 'peak.1':{
      const [written,returned]=numbers(q);
      return new RegExp('^'+(written-returned)+' 份$');
    }
    default:throw Error(t.title);
  }
}
let checked=0;
for(const id of route)for(const level of [1,2,3]){
  const slots=new Set();
  const values=new Set();
  const first=drill(id,level,0);
  const multiple=level===1||level===3&&['ferry','lake','bamboo'].includes(id);
  assert.equal(!!first.choices,multiple);
  for(const seed of [...Array.from({length:180},(_,i)=>i),34827,99131,999998,999999]){
    const t=drill(id,level,seed);
    assert.equal(t.seed,seed);
    for(const x of [t.title,t.question,t.hint,t.reason])assert(typeof x==='string'&&x.trim().length>1);
    if(seed<12){
      assert.deepEqual(JSON.parse(JSON.stringify(t)),drill(id,level,seed));
      const next=drill(id,level,seed+1);
      assert.notDeepEqual([next.question,next.choices],[t.question,t.choices]);
    }
    if(multiple){
      const pattern=choice(t);
      const selected=t.choices.filter(item=>{
        if(id==='lake'&&level===3){
          const [written,parsed]=numbers(item);
          return written!==parsed;
        }
        return pattern.test(item);
      });
      assert.equal(selected.length,1,t.question);
      assert.equal(t.choices[t.correct],selected[0]);
      assert.equal(new Set(t.choices).size,3);
      slots.add(t.correct);
      for(let n=0;n<3;n++){
        const result=judge(t,n);
        assert.equal(result.ok,n===t.correct);
        assert(!result.invalid&&result.message.length>3);
      }
    }else{
      assert(t.unit&&t.correct>=0);
      assert.equal(t.correct,expected(t),t.question);
      assert.equal(Number(t.correct.toFixed(2)),t.correct);
      const wrong=judge(t,t.correct+1);
      assert(!wrong.ok&&!wrong.invalid&&wrong.message);
      for(const key of Object.keys(t.feedback)){
        const r=judge(t,key);
        assert(!r.invalid&&!r.ok);
        assert.equal(r.message,t.feedback[key]);
      }
      values.add(t.correct);
    }
    for(const value of [t.correct,' '+t.correct+' ']){
      const result=judge(t,value);
      assert(result.ok&&!result.invalid&&result.message===t.reason);
    }
    checked++;
  }
  if(multiple)assert.equal(slots.size,3);
  else assert(values.size>=3,id+'.'+level+' '+[...values]);
  for(const raw of [null,undefined,true,false,{},[],[1],Infinity,-Infinity,NaN,-1,-0,'',' ','+1','-3','1.005','1e3','0x12','1 2','。','分','1/2',...(multiple?[3,0.5,'2.0']:[])]){
    const r=judge(first,raw);
    assert(r.invalid&&!r.ok&&r.message);
  }
}
assert(judge(drill('mill',2,2),'0').ok);
assert(judge(drill('lake',2,0),'０．２５').ok);
assert(judge(drill('lake',2,0),'.25').ok);
for(const bad of [-1,NaN,1.2,1000000])assert.throws(()=>drill('tower',1,bad),RangeError);
assert.throws(()=>drill('toString',1,0),RangeError);
assert.throws(()=>drill('lake',4,0),RangeError);
console.log('OK 师父随堂练 · 八境三阶、'+checked+' 道换数题交叉验算、错因、重放和输入校验');
