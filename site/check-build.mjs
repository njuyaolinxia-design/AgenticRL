import assert from 'node:assert/strict';
import {existsSync, readFileSync, readdirSync, statSync} from 'node:fs';
import {join} from 'node:path';
const base = new URL('https://njuyaolinxia-design.github.io/AgenticRL/');
const read = name => readFileSync(join('build', name),'utf8');
const html = readdirSync('build',{recursive:true}).filter(name=>name.endsWith('.html'));
assert(html.length>5,'Missing site');
for (const name of html) {
  // 404.html 的框架自动生成的 canonical/hreflang 指向虚拟页面，只检查其导航和资源。
  const page=name==='404.html' ? read(name).replace(/<link [^>]*rel="(?:canonical|alternate)"[^>]*>/g,'') : read(name);
  for (const match of page.matchAll(/\s(?:href|src)="([^"]+)"/g)) {
    const url = new URL(match[1], new URL(name,base));
    if(url.origin!==base.origin) continue;
    const path=decodeURIComponent(url.pathname);
    assert(path.startsWith(base.pathname),name+' points outside /AgenticRL/: '+path);
    const target=join('build',path.slice(base.pathname.length),path.endsWith('/')?'index.html':'');
    assert(existsSync(target)&&statSync(target).isFile(),name+' → '+path);
  }
}
for (const [page,marker] of Object.entries({
  'index.html':'保留交卷记录',
  'docs/start/intro/index.html':'算',
  'docs/frameworks/verl/intro/index.html':'自动批卷',
  'docs/frameworks/uni-agent/intro/index.html':'模型考了几分',
  'docs/labs/verl-reissue/index.html':'模拟一次程序重启',
  'blog/why-rollouts-repeat/index.html':'交卷记录',
  'blog/rss.xml':'/AgenticRL/blog/why-rollouts-repeat/',
  'blog/atom.xml':'/AgenticRL/blog/why-rollouts-repeat/'
})) assert(read(page).includes(marker),page+' lacks '+marker);
console.log('Site checks passed: '+html.length+' HTML pages, local links, lessons and feeds.');
