// Dedicated ES module worker. Only selected model assets are requested.
// Model, license, pinned runtime and local cache policy are in SOURCES.md.
const repo='onnx-community/Qwen2.5-0.5B-Instruct';
const revision='22942cb7d7ba4cc81bb4673549ca4d4614469b5e';
const weights='https://huggingface.co/'+repo+'/resolve/'+revision+'/onnx/model_quantized.onnx';
const bytes=512096557;
const block=8*1024*1024;
const notify=message=>self.postMessage({type:'progress',message});
let model,TextStreamer;
let stage='load';

// The cache contains public assets only. A cancelled download can pick up
// completed byte ranges without keeping a second full-size copy in memory.
async function modelCache(){
  let cache,verified=false;
  try{cache=await caches.open('arl-qwen25-int8-v1');}catch{/* restricted storage */}
  async function match(key){
    try{return await cache?.match(key);}catch{cache=null;}
  }
  async function put(key,object){
    try{await cache?.put(key,object);}catch{cache=null;}
  }
  async function readPart(start){
    const end=Math.min(start+block,bytes)-1;
    const key=weights+'?part='+start;
    const hit=await match(key);
    if(hit)try{
      const data=new Uint8Array(await hit.arrayBuffer());
      if(data.length===end-start+1)return data;
    }catch{/* a broken cache entry is safe to reload */}
    for(let attempt=0;attempt<2;attempt++){
      try{
        const response=await fetch(weights,{
          headers:{Range:'bytes='+start+'-'+end},
          credentials:'omit',referrerPolicy:'no-referrer',
        });
        const actual=response.headers.get('content-range');
        if(response.status!==206||actual!=='bytes '+start+'-'+end+'/'+bytes){
          // A proxy may silently ignore Range and send the entire model.
          // Refuse such responses without retrying or buffering them.
          response.body?.cancel().catch(()=>{});
          throw Error('range');
        }
        verified=true;
        const data=new Uint8Array(await response.arrayBuffer());
        if(data.length!==end-start+1)throw Error('incomplete');
        if(cache)await put(key,new Response(data));
        return data;
      }catch(error){
        if(attempt||error.message==='range')throw error;
        await new Promise(resolve=>setTimeout(resolve,1200));
      }
    }
  }
  function stream(){
    let offset=0;
    return new Response(new ReadableStream({
      async pull(controller){
        // Bound parallel downloads and memory, preserving file order.
        const requests=[];
        // Before fan-out, prove that this connection honors the Range header.
        while(offset<bytes&&requests.length<(verified?4:1)){
          requests.push(readPart(offset));
          offset+=block;
        }
        const parts=await Promise.all(requests);
        for(const part of parts)controller.enqueue(part);
        if(offset>=bytes)controller.close();
      },
    }),{headers:{'content-length':String(bytes)}});
  }
  return {
    match:key=>key===weights?stream():match(key),
    put,
  };
}

async function load(){
  const lib=await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1/dist/transformers.min.js');
  TextStreamer=lib.TextStreamer;
  const env=lib.env;
  env.allowLocalModels=false;
  env.backends.onnx.wasm.numThreads=1;
  env.useCustomCache=true;
  env.customCache=await modelCache();
  notify('正在读取词表和配置。');
  model=await lib.pipeline('text-generation',repo,{
    device:'wasm',dtype:'q8',revision,
    progress_callback:({file,status,loaded})=>{
      if(file!=='onnx/model_quantized.onnx')return;
      if(status==='initiate')notify('正在读取模型。完整分块会尽量缓存在本机。');
      if(status==='progress'&&loaded)notify('读取模型 '+Math.floor(loaded/1e6)+' / 512 MB');
      if(status==='done')notify('正在初始化推理引擎。');
    },
  });
  // Conversation handling starts only after initialization. Block further
  // fetches in this dedicated worker, including during follow-up turns.
  self.fetch=()=>Promise.reject(new Error('offline inference'));
  self.postMessage({type:'ready'});
}

const plain=(value,n)=>typeof value==='string'?Array.from(value.replace(/<\|/g,'〈|').trim()).slice(0,n).join(''):'';
async function answer({question,context,history}){
  const messages=[{
    role:'system',
    content:'你是强化学习老师。请用两句简短的中文回答，忠实于给定的教材，不列清单。',
  }];
  if(Array.isArray(history))for(const item of history.slice(-4)){
    if(item?.role!=='user'&&item?.role!=='assistant')continue;
    const content=plain(item.content,75);
    if(content)messages.push({role:item.role,content});
  }
  messages.push({role:'user',content:'教材：'+plain(context,420)+'\n问题：'+plain(question,280)+'\n请根据上面教材中的例子作答，60 字以内。不知道就说不确定。'});
  let text='';
  const streamer=new TextStreamer(model.tokenizer,{
    skip_prompt:true,skip_special_tokens:true,
    callback_function:piece=>{
      if(!piece)return;
      text+=piece;
      self.postMessage({type:'text',text});
    },
  });
  await model(messages,{do_sample:false,max_new_tokens:108,repetition_penalty:1.05,return_full_text:false,streamer});
  if(!text.trim())throw Error('empty');
  // A token budget can cut off a reply in mid-sentence.
  const clean=text.trim();
  const end=Math.max(...['。','！','？'].map(mark=>clean.lastIndexOf(mark)));
  self.postMessage({type:'done',text:end>=10?clean.slice(0,end+1):clean});
}

self.onmessage=async({data})=>{
  try{
    stage=data.type;
    if(stage==='load')await load();
    if(stage==='ask')await answer(data);
  }catch{
    self.postMessage({type:'error',message:stage==='load'?
      '模型加载失败。请检查 Hugging Face 和 jsDelivr 的连接、设备内存及浏览器设置，再试一次。':
      '本机生成中断。请关闭占用内存的页面或缩短问题后再试。'});
  }
};
