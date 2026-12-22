// Execute the actual production bundles. Static HTML alone will not expose
// React effect failures (in particular the desktop table-of-contents hook).
import {JSDOM, ResourceLoader, VirtualConsole} from 'jsdom';
import {readFile,readFileSync,readdirSync} from 'node:fs';
import {promisify} from 'node:util';
import {join} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import assert from 'node:assert/strict';

const root=process.argv[2] || 'build';
const site='https://njuyaolinxia-design.github.io/AgenticRL/';
class LocalScripts extends ResourceLoader {
  fetch(url,opts) {
    if(opts.element?.localName!=='script' || !url.startsWith(site+'assets/js/'))return null;
    const data=promisify(readFile)(join(root,url.slice(site.length)));
    data.abort=()=>{};
    return data;
  }
}
const docs=readdirSync(join(root,'docs'),{recursive:true})
  .filter(path=>path.endsWith('index.html')).map(path=>'docs/'+path.replaceAll('\\','/').slice(0,-10));
const blogs=['blog/why-rollouts-repeat/','blog/areal-publish/','blog/timing-denominator/'];
const pages=[...docs,...blogs];
assert.equal(docs.length,25,'expected 25 docs including 11 framework and 11 advanced lessons');
const rootLinks=['docs/frameworks/verl/intro/','docs/frameworks/uni-agent/intro/',
  'docs/labs/verl-reissue/','blog/why-rollouts-repeat/'];
assert(rootLinks.every(p=>pages.includes(p)));
const read=route=>readFileSync(join(root,route,'index.html'),'utf8');
async function test(start,dest){
  const errors=[];
  const vc=new VirtualConsole();
  vc.on('jsdomError',err=>errors.push(err.message));
  vc.on('error',(...args)=>errors.push(args.map(e=>String(e)).join(' ')));
  const dom=new JSDOM(read(start),{url:site+start,resources:new LocalScripts(),runScripts:'dangerously',
    pretendToBeVisual:true,virtualConsole:vc,beforeParse(w){
      // jsdom has no layout. Give headings a nonzero box so the TOC doesn't
      // walk up through zero-size parents. Never supply or patch the navbar.
      w.HTMLHeadingElement.prototype.getBoundingClientRect=()=>new w.DOMRect(0,110,380,30);
      w.matchMedia=media=>({media,matches:media.includes('min-width'),addEventListener(){},removeEventListener(){},addListener(){},removeListener(){}});
      w.scrollTo=w.HTMLElement.prototype.scrollIntoView=()=>{};
      w.IntersectionObserver=class {observe(){} unobserve(){} disconnect(){}};
      w.ResizeObserver=w.IntersectionObserver;
      w.TextEncoder=TextEncoder; w.TextDecoder=TextDecoder;
      w.requestIdleCallback=fn=>w.setTimeout(()=>fn({timeRemaining:()=>20}),1);
      w.cancelIdleCallback=w.clearTimeout;
    }});
  try{
    const doc=dom.window.document;
    const ready=async pred=>{
      for(let i=0;i<160&&!pred()&&!errors.length;i++)await delay(25);
      await delay(80);
      assert(!errors.length,errors.join(' | ').slice(0,380));
      assert(pred(),'page did not become ready');
    };
    await ready(()=>doc.documentElement.dataset.hasHydrated==='true');
    if(start!==dest){
      const a=Array.from(doc.links).find(a=>a.href===site+dest);
      assert(a,'missing link from '+start);
      a.click();
    }
    await ready(()=>dom.window.location.href===site+dest && !!doc.querySelector('article h1'));
    assert(doc.querySelector('nav.navbar'));
    assert(doc.querySelector('article h2'));
    if(dest.startsWith('docs/advanced/') && doc.querySelector('.infra-lab')) {
      const lab=doc.querySelector('.infra-lab');
      const before=lab.querySelector('[role=status]').textContent;
      const range=lab.querySelector('input[type=range]');
      Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype,'value').set.call(range,range.max);
      range.dispatchEvent(new dom.window.Event('input',{bubbles:true}));
      await ready(()=>lab.querySelector('[role=status]').textContent!==before);
      lab.querySelector('button').click();
      await ready(()=>lab.querySelector('[role=status]').textContent===before);
    }
    assert(!doc.body.textContent.includes("reading 'clientHeight'"));
    console.log('OK',start===dest?'direct':start+' →',dest);
  }finally{dom.window.close();}
}
for (const page of pages) {
  try{await test(page,page);}
  catch(e){console.error(page,e.message);process.exitCode=1;}
}
if(!process.exitCode) {
  for(const page of pages) {
    const from=page.startsWith('blog/')?'blog/':page.startsWith('docs/advanced/')?'infra/':
      page.startsWith('docs/frameworks/')||page==='docs/labs/verl-reissue/'?'practice/':null;
    if(from)await test(from,page);
  }
}
