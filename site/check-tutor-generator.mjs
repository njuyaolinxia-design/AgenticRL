import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {generate,release} from './src/academy/tutor/generator.js';

// No real network, weights or WASM required. Check the load/ask boundary,
// cancellation races, incremental output, session reuse and fallback.
const tasks=[];
globalThis.window={location:{pathname:'/ai-infra-wendao/tutor/'}};
globalThis.Worker=class StubWorker {
  sent=[];
  constructor(url,{type}){
    assert.equal(url,'/ai-infra-wendao/tutor/worker.js');
    assert.equal(type,'module');
    tasks.push(this);
  }
  postMessage(x){this.sent.push(x);}
  emit(type,props){this.onmessage({data:{type,...props}});}
  terminate(){this.stopped=true;}
};
const text=[],progress=[];
const input={question:'小船为什么扣分？',context:'试航',onText:t=>text.push(t),onProgress:p=>progress.push(p)};
const ctrl=new AbortController();
const first=generate({...input,signal:ctrl.signal});
assert.deepEqual(tasks[0].sent,[{type:'load'}]);
await assert.rejects(generate(input),/停止/);
ctrl.abort();
await assert.rejects(first,{name:'AbortError'});
assert(tasks[0].stopped);
await assert.rejects(generate({...input,signal:ctrl.signal}),{name:'AbortError'});
assert.equal(tasks.length,1);

const fail=generate(input);
tasks[1].emit('error',{message:'网络中断'});
await assert.rejects(fail,/网络中断/);
assert(tasks[1].stopped);
const answer=generate(input);
const ready=tasks[2];
ready.emit('progress',{message:'已读一半'});
assert(progress.includes('已读一半'));
ready.emit('ready');
assert.equal(ready.sent[1].question,input.question);
ready.emit('text',{text:'碰'});
ready.emit('text',{text:'碰到礁石'});
ready.emit('done',{text:'碰到礁石'});
assert.deepEqual(text,['碰','碰到礁石']);
assert.equal(await answer,'碰到礁石');
const next=generate(input);
assert.equal(ready.sent[2].type,'ask');
release();
await assert.rejects(next,{name:'AbortError'});
assert(ready.stopped);

// Check full and partial reward claims before displaying any score.
const ferry={question:'小船撞到礁石得负一分。奖励是什么？',context:'撞礁扣 1 分，安全绕行得 0 分，靠岸得 1 分。'};
for(const text of ['小船撞到礁石得 0 分','奖励是“0','绕行加一分','触礁得 1','靠岸扣一分']){
  const pending=generate({...ferry,onText:()=>assert.fail('wrong score must not reach the UI')});
  const current=tasks.at(-1);
  current.emit('ready');
  current.emit('text',{text});
  await assert.rejects(pending,/分数/);
  assert(current.stopped);
}
const valid=generate(ferry);
const current=tasks.at(-1);
current.emit('ready');
current.emit('text',{text:'奖励是一'});
const scores='奖励是一种反馈。撞礁扣 1 分，绕行得零分，靠岸奖励为 1 分。';
current.emit('done',{text:scores});
assert.equal(await valid,scores);
release();

// Run the shipped byte-range reader on a 17-byte substitute in an isolated
// worker context. Include a short final chunk and a server ignoring Range.
const src=await readFile(new URL('./static/tutor/worker.js',import.meta.url),'utf8');
const small=src.replace('const bytes=512096557;','const bytes=17;').replace('const block=8*1024*1024;','const block=5;');
let calls=0,ignore=false;
const cache=new Map();
const context={
  self:{},Response,ReadableStream,
  caches:{open:async()=>({match:key=>cache.get(key)?.clone(),put:(key,value)=>cache.set(key,value)})},
  fetch:async(url,{headers})=>{
    calls++;
    if(ignore)return new Response('wrong');
    const [,a,b]=headers.Range.match(/^bytes=(\d+)-(\d+)$/);
    return new Response(Uint8Array.from({length:b-a+1},(_,i)=>Number(a)+i),{
      status:206, headers:{'content-range':'bytes '+a+'-'+b+'/17'},
    });
  },
};
const read=vm.runInNewContext(small+'\n(async()=>new Uint8Array(await (await modelCache()).match(weights).arrayBuffer()))',context);
for(let pass=0;pass<2;pass++){
  assert.deepEqual([...(await read())],Array.from({length:17},(_,i)=>i));
  assert.equal(calls,4);
}
cache.clear();ignore=true;
await assert.rejects(read(),/range/);
assert.equal(calls,5);
console.log('OK 本机模型 · 加载后提问、流式回答、停止与重试、分块续传及异常响应');
