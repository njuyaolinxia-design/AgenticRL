import brand from '../../../brand.cjs';
// Nothing is fetched until the reader explicitly chooses local generation.
export const modelInfo={
  name:'Qwen2.5-0.5B-Instruct · INT8',
  size:'约 550 MB',
  source:'Hugging Face 与 jsDelivr',
};

let worker=null;
let ready=false;
let active;
let releaseTimer;

function unload(){
  clearTimeout(releaseTimer);
  worker?.terminate();
  worker=null;
  ready=false;
}

export function release(){
  if(active)active();
  else unload();
}

const cancelled=()=>new DOMException('已停止生成。','AbortError');
const unavailable='当前浏览器无法启动本机模型。请使用支持 WebAssembly 的新版浏览器。';

// A small local model can swap the three rewards in the introductory
// crossing. Reject contradictory scores before they reach the live region.
// Scope the check to the lesson with these explicit rules, not other labs.
function wrongScore(text,question,context){
  if(!/(?:撞礁扣\s*1|触礁扣\s*1|撞礁得\s*[−-]1)/.test(context))return false;
  function target(line){
    const events=line.match(/(?:撞|碰|触)(?:到|上|击)?(?:了)?礁|绕开|绕过|绕行|避开|靠岸|到岸|抵达对岸/g);
    if(!events)return;
    const last=events.at(-1);
    return last.includes('礁')?-1:last.includes('岸')?1:0;
  }
  for(const line of text.normalize('NFKC').replace(/[ \t*]/g,'').split(/[。！；\n]/)){
    const scores=/(扣除?|减去?|加上?|获得|得到?|奖励|分数|得分)(?:了|是|为|就是|等于|:|的|的是)?[“「]?([+−负-]?)(\d+(?:\.\d+)?|零|一|二|三)(?!个|种|道|份|次|桨|步)/g;
    for(const m of line.matchAll(scores)){
      // A Han numeral may begin a counter word, e.g. “一种反馈”.
      if(/[一二三]/.test(m[3])&&!line.slice(m.index+m[0].length).startsWith('分'))continue;
      const expected=target(line.slice(0,m.index))??target(question);
      if(expected===undefined)continue;
      const value=Number(m[3].replace(/[零一二三]/,c=>'零一二三'.indexOf(c)));
      const negative=/[扣减−负-]/.test(m[1]+m[2]);
      if((negative?-value:value)!==expected)return true;
    }
  }
  return false;
}

export async function generate({question,history=[],context='',onProgress,onText,signal}){
  if(signal?.aborted)throw cancelled();
  if(active)throw new Error('请先停止上一次生成。');
  if(typeof Worker==='undefined'||typeof WebAssembly==='undefined')throw new Error(unavailable);
  if(typeof question!=='string'||!question.trim())throw new Error('请先输入问题。');
  clearTimeout(releaseTimer);
  if(!worker){
    // A same-origin static file. Support both the Pages base URL and a root-mounted preview.
    const base=window.location.pathname.startsWith(brand.baseUrl)?brand.baseUrl:'/';
    worker=new Worker(base+'tutor/worker.js',{type:'module',name:brand.siteName+' · 本机问答'});
  }
  const task=worker;
  let timer;
  try{
    return await new Promise((resolve,reject)=>{
      active=cancel;
      function stop(err){
        if(worker===task)unload();
        reject(err);
      }
      function cancel(){stop(cancelled());}
      function timeout(){
        clearTimeout(timer);
        // A slow connection is fine while it continues to make progress.
        timer=setTimeout(()=>stop(new Error('模型长时间没有响应，请检查网络或可用内存后重试。')),150000);
      }
      function ask(){
        if(signal?.aborted)return cancel();
        ready=true;
        onProgress?.('模型已就绪，正在本机推理。');
        if(worker===task)task.postMessage({type:'ask',question,history,context});
      }
      signal?.addEventListener('abort',cancel,{once:true});
      task.onerror=event=>{event.preventDefault();stop(new Error(unavailable));};
      task.onmessageerror=()=>stop(new Error('本机模型通信中断，请重试。'));
      task.onmessage=({data})=>{
        if(worker!==task)return;
        timeout();
        if((data.type==='text'||data.type==='done')&&wrongScore(data.text,question,context)){
          stop(new Error('本机补充的分数与这节课的规则不符，已撤下。请以课文为准。'));
          return;
        }
        if(data.type==='ready')ask();
        else if(data.type==='progress')onProgress?.(data.message);
        else if(data.type==='text')onText?.(data.text);
        else if(data.type==='done')resolve(data.text);
        else if(data.type==='error')stop(new Error(data.message));
      };
      // The worker receives the conversation only after all model downloads.
      timeout();
      if(ready)ask();
      else{
        onProgress?.('正在加载本机推理组件，可随时停止。');
        if(worker===task)task.postMessage({type:'load'});
      }
    });
  }catch(error){
    if(worker===task)unload();
    throw error;
  }finally{
    clearTimeout(timer);
    signal?.removeEventListener('abort',active);
    task.onmessage=task.onerror=task.onmessageerror=null;
    active=null;
    // Retain the warm session just long enough for follow-ups.
    if(worker===task)releaseTimer=setTimeout(unload,120000);
  }
}
