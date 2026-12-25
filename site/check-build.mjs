import assert from 'node:assert/strict';
import brand from './brand.cjs';
import './check-main-quest.mjs';
import {existsSync, readFileSync, readdirSync, statSync} from 'node:fs';
import {join} from 'node:path';
import {gunzipSync} from 'node:zlib';
import {BoxGeometry,BufferGeometry,Group,InstancedMesh,Matrix4,PerspectiveCamera,Vector3} from 'three';
import {createCulling} from './src/academy/riverCull.js';
import {riverSize,starboard} from './src/academy/riverQuality.js';
import {softenMesh,weatherStone} from './src/academy/riverSurface.js';
import {createWash} from './src/academy/riverInk.js';
import {riverPath,riverTime,riverFov,span,easing,chartLight,hourName} from './src/academy/riverPath.js';
import {decodeModels} from './src/academy/riverModels.js';
import {advanced,advancedPath,forModule} from './src/academy/tracks.js';
import {missions} from './src/academy/missions.js';
import {roof,modelGB,kvMiB} from './src/academy/budget.js';
import {domains} from './src/academy/domains.js';
import {labCatalog} from './src/academy/labCatalog.js';
import {lessons} from './src/academy/lessons.js';
import {basics} from './src/academy/basics.js';
import {reliability} from './src/academy/reliability.js';
import {systems} from './src/academy/systems.js';
import {lessonToSystem, stages} from './src/academy/path.js';
import {crossing, queueRun, binaryPolicy} from './src/academy/simulate.js';

const base = new URL(brand.website);
assert.equal(base.pathname, '/ai-infra-wendao/');
const read = name => readFileSync(join('build', name), 'utf8');
const voyage=read('volume/index.html');
for (const text of ['第一卷','小船训练项目','独立验收','id="lesson"','id="workshop"','boat.zip'])
  assert.ok(voyage.includes(text), 'volume missing '+text);
assert.ok(statSync('build/labs/boat.zip').size>1024);
const projects = ['verl', 'Uni-Agent', 'TransferQueue', 'Agent Lightning', 'rLLM',
  'AReaL', 'slime', 'OpenRLHF', 'ROLL', 'Laminar', 'Belayer'];

function requireText(value, where) {
  assert(typeof value === 'string' && value.trim(), 'Missing text in ' + where);
}

// 编号也用于跨页链接与进度记录，顺序和引用都需要校验。
assert.deepEqual(domains.map(d => d.modules.length), [3, 3, 3, 3, 3, 3, 3, 1]);
const modules = domains.flatMap(d => d.modules);
const byId = new Map(modules.map(m => [m.id, m]));
assert.deepEqual(modules.map(m => m.id), Array.from({length: 22}, (_, i) => i + 1));
for (const domain of domains) {
  for (const key of ['title', 'question', 'description']) requireText(domain[key], 'domain ' + key);
}
function checkPrerequisites(id, path = []) {
  assert(byId.has(id), 'Unknown module ' + id);
  assert(!path.includes(id), 'Circular prerequisite ' + [...path, id].join(' → '));
  for (const need of byId.get(id).needs) checkPrerequisites(need, [...path, id]);
}
for (const m of modules) {
  const where = 'module ' + m.id;
  for (const key of ['title', 'summary', 'practice', 'check']) requireText(m[key], where + ' ' + key);
  assert(m.topics.length && m.links.length, where + ' needs topics and references');
  for (const topic of m.topics) requireText(topic, where);
  for (const {label, href} of m.links) {
    requireText(label, where);
    assert(/^\/(?!\/)|^https:\/\//.test(href), where + ' has invalid link ' + href);
  }
  checkPrerequisites(m.id);
}

assert.deepEqual(lessons.map(l => l.id), [1, 2, 3, 4, 5, 6]);
const prompts = new Set();
for (const lesson of lessons) {
  const where = 'lesson ' + lesson.id;
  for (const key of ['title', 'scene', 'concept', 'intro', 'takeaway']) {
    requireText(lesson[key], where + ' ' + key);
  }
  assert(lesson.modules.length && lesson.modules.every(id => byId.has(id)), where + ' has invalid module links');
  assert.equal(lesson.questions.length, 2, where + ' needs two questions');
  for (const {prompt, choices, correct, hint} of lesson.questions) {
    requireText(prompt, where);
    requireText(hint, where+' hint');
    assert(!prompts.has(prompt), 'Duplicate prompt ' + prompt);
    prompts.add(prompt);
    assert.equal(choices.length, 3, prompt);
    assert(Number.isInteger(correct) && correct >= 0 && correct < choices.length, 'Invalid answer for ' + prompt);
    for (const choice of choices) {
      requireText(choice.text, prompt);
      requireText(choice.reason, prompt);
    }
    assert.equal(new Set(choices.map(c => c.text.trim())).size, choices.length, 'Duplicate choice for ' + prompt);
  }
}

const guides = [...basics,...reliability];
for (const series of [guides, systems]) {
  assert.deepEqual(series.map(s => s.id), lessons.map(l => l.id));
  for (const s of series) {
    const where = (series === systems ? 'systems' : 'journey') + '/' + s.id;
    assert(s.sections.length >= 3 && s.refs.length >= 2, where);
    for (const part of s.sections) {
      requireText(part.title, where);
      requireText(part.body, where);
    }
    const ex = s.example;
    requireText(ex.title, where);
    requireText(ex.explain, where);
    assert(ex.columns.length >= 2 && ex.rows.length >= 2, where);
    for (const row of [ex.columns, ...ex.rows]) {
      assert.equal(row.length, ex.columns.length, where);
      for (const value of row) requireText(String(value ?? ''), where);
    }
    for (const key of ['pitfall', 'transfer']) {
      requireText(s[key].question || s[key].prompt, where);
      requireText(s[key].answer, where);
    }
    for (const ref of s.refs) {
      requireText(ref.label, where);
      requireText(ref.focus, where);
      assert.equal(new URL(ref.href).protocol, 'https:', where);
    }
    if (series === systems) {
      requireText(s.title, where);
      requireText(s.summary, where);
      assert(s.modules.length && s.modules.every(id => byId.has(id)), where);
      requireText(stages[s.id-1][0], where);
    } else {
      for (const key of ['goal','lead','predict','reveal','bridge']) requireText(s[key], where);
      assert(s.steps.length >= 2 && systems[lessonToSystem[s.id-1]-1], where);
      for (const step of s.steps) requireText(step, where);
    }
  }
}

// 练习时走过的路线与评估选择是两件事。
const runs = crossing();
assert.deepEqual(runs.map(r => r.best), ['近岸','近岸','近岸','近岸','近岸','远岸']);
assert(Math.abs(runs[5].near-.35) < 1e-10);
assert(Math.abs(runs[5].far-.45) < 1e-10);
assert.equal(runs[5].bridge,.875);
assert.equal(crossing({alpha:0}).filter(r => r.takeFar).length,3);
for (const options of [{gamma:.3},{alpha:0},{explore:false}]) {
  assert(crossing({...options,trials:12}).every(r => r.best === '近岸'));
}
for (const arrivals of [1,8,12,24]) for (const capacity of [1,8,20,24]) for (const limit of [null,0,1]) {
  for (const r of queueRun({seconds:20,arrivals,capacity,limit})) {
    assert.equal(r.tick * arrivals, r.used + r.rejected + r.pending);
    assert(r.consumed <= capacity && r.pending >= 0);
    if (limit === null) assert.equal(r.rejected,0);
    else assert(r.biggestLag <= limit);
  }
}
for (const [limit,pending,rejected,biggest] of [[null,40,0,3],[1,16,24,1]]) {
  const r = queueRun({limit}).at(-1);
  assert.deepEqual([r.used,r.pending,r.rejected,r.biggestLag], [80,pending,rejected,biggest]);
}

for (const updates of [1,2,5,10,20]) {
  const fair = binaryPolicy({correct:1,wrong:0,updates});
  const reversed = binaryPolicy({correct:0,wrong:1,updates});
  assert(fair.p > .5 && reversed.p < .5);
  assert(Math.abs(fair.expected - reversed.expected) < 1e-10);
  assert.equal(binaryPolicy({correct:1,wrong:1,updates}).p,.5);
}
assert.equal((100*binaryPolicy({correct:1,wrong:0,updates:1}).p).toFixed(1),'56.2');

// 校验站点根路径和目标文件。地图里的参考资料可能在点开某一节后才显示。
function checkLink(name, url) {
  // Make sure links to supporting materials survive future directory changes.
  const main = brand.repository + '/blob/main/';
  if (url.href.startsWith(main)) {
    const file = decodeURIComponent(url.pathname.slice(new URL(main).pathname.length));
    assert(existsSync(join('..', file)), name + ' links to a missing repository file: ' + file);
  }
  if (url.origin !== base.origin) return;
  const path = decodeURIComponent(url.pathname);
  assert(path.startsWith(base.pathname), name + ' points outside /ai-infra-wendao/: ' + path);
  const target = join('build', path.slice(base.pathname.length), path.endsWith('/') ? 'index.html' : '');
  assert(existsSync(target) && statSync(target).isFile(), name + ' → ' + path);
}
const html = readdirSync('build', {recursive: true}).filter(name => name.endsWith('.html'));
assert(html.length > 5, 'Missing site');
assert(read('sitemap.xml').includes(brand.website+'world/'));
for (const feed of ['blog/rss.xml','blog/atom.xml']) {
  assert(read(feed).includes(brand.siteName),feed+' lacks site name');
}
for (const name of html) {
  // 404.html 的框架自动生成的 canonical/hreflang 指向虚拟页面，只检查其导航和资源。
  const page = name === '404.html' ? read(name).replace(/<link [^>]*rel="(?:canonical|alternate)"[^>]*>/g, '') : read(name);
  for (const match of page.matchAll(/\s(?:href|src)="([^"]+)"/g)) {
    checkLink(name, new URL(match[1], new URL(name, base)));
  }
}
for (const m of modules) {
  for (const {href} of m.links) {
    checkLink(m.title, new URL(href.startsWith('/') ? href.slice(1) : href, base));
  }
}

// 验证文件格式和构建后的副本，避免拟发布的路径下只有占位文件。
const modelBytes=readFileSync('src/academy/academy.glb.gz');
assert(modelBytes.length<320*1024,'Check the river download size before publishing');
const bundle=readdirSync('build',{recursive:true}).find(file=>
  file.endsWith('.gz') && readFileSync(join('build',file)).equals(modelBytes));
assert(bundle,'Missing compressed river model');
const models=await decodeModels(Uint8Array.from(gunzipSync(modelBytes)).buffer);
for(const name of ['Ferry','Kiosk','Terrace','Library','Bridge','Crag','Rock','Pine','Peach']){
  const {position,pigment,index}=models.get(name);
  assert.equal(position.count,pigment.count,name);
  assert(index.count>0 && index.count%3===0 && index.array.every(i=>i<position.count),name);
  assert(position.array.every(Number.isFinite),name);
}
// The homepage and tour share the decoded arrays. Refining one must not
// overwrite the other, and both stone resolutions must retain the same corners.
for(const name of ['Ferry','Rock','Crag']){
  const {position,pigment,index}=models.get(name);
  const original=[position,pigment,index].map(a=>a.array.slice());
  const source=new BufferGeometry().setAttribute('position',position).setAttribute('pigment',pigment).setIndex(index);
  const {near,far}=name==='Ferry'?{near:softenMesh(source)}:weatherStone(source);
  if(far){
    assert.equal(near.index.count,4*far.index.count);
    const corners=far.attributes.position.array;
    assert.deepEqual(near.attributes.position.array.subarray(0,corners.length),corners);
  }
  for(const mesh of far?[near,far]:[near]){
    const {position,normal,pigment}=mesh.attributes;
    assert.equal(normal.count,position.count);
    assert.equal(pigment.count,position.count);
    assert(normal.array.every(Number.isFinite)&&position.array.every(Number.isFinite));
    assert(mesh.index.array.every(i=>i<position.count));
  }
  assert.deepEqual([position.array,pigment.array,index.array],original,name+' shared arrays changed');
}
for(const home of [true,false]){
  const {width,height,mirrorWidth,mirrorHeight}=riverSize(430,932,3,true,home,1);
  assert(width*height<=(home?310000:545000));
  assert(mirrorWidth*mirrorHeight>0&&mirrorWidth*mirrorHeight<=width*height*.13);
  assert(riverSize(430,932,3,true,home,.79).width<width);
}
for(let z=-56;z<=-48;z+=.1)assert(starboard(4.4,z)<3.4,'Close-up entered the waterfall');
assert.equal(starboard(4.4,-70),4.4);
// Aim down at the second rock's reflection, look away, then recover the
// first transform that was overwritten by compaction.
{
  const valley=new Group(),batch=new InstancedMesh(new BoxGeometry(),undefined,2);
  const camera=new PerspectiveCamera(22,1,.085,90), matrix=new Matrix4();
  camera.position.y=2;
  batch.setMatrixAt(0,matrix.makeTranslation(6,6,0));
  batch.setMatrixAt(1,matrix.makeTranslation(-6,6,0));
  valley.position.z=-12;
  valley.add(batch).updateMatrixWorld(true);
  const cull=createCulling(valley);
  function aim(x,y,z){
    camera.lookAt(x,y,z);
    camera.updateMatrixWorld();
    cull(camera,true);
    if(!batch.count)return [];
    batch.getMatrixAt(0,matrix);
    return [batch.count,matrix.elements[12]];
  }
  assert.deepEqual(aim(-6,-6,-12),[1,-6]);
  assert.deepEqual(aim(0,2,10),[]);
  assert.equal(batch.userData.nearest,Infinity);
  assert.deepEqual(aim(6,6,-12),[1,6]);
}
// Test all six stops and the route between them, including portrait framing.
for(let k=0;k<=500;k++)for(const flight of [0,.5,1])for(const portrait of [0,1]){
  const camera=riverPath(k/100,flight,portrait,1-flight,true);
  assert(Object.values(camera).every(Number.isFinite));
  if(Math.abs(camera.eyeZ+span*3+12)<3){
    assert(Math.abs(camera.x)<.1 && camera.eyeY<3 && camera.eyeY>2);
  }
}
// Inspect the full opening shot and all 30 crossings, in both directions.
// Limit changes in heading rather than just checking the six landing poses.
for(const portrait of [0,1])for(let start=0;start<6;start++){
  for(let end=0;end<6;end++){
    const opening=end===start;
    const duration=opening?4:1.48+Math.sqrt(Math.abs(end-start))*1.94;
    const steps=Math.ceil(duration*60);
    let previous;
    for(let i=0;i<=steps;i++){
      const t=i/steps;
      const flight=opening?0:Math.sin(t*Math.PI);
      const glide=(1-flight)*Math.sin(.29*t*duration);
      const pose=riverPath(start+(end-start)*easing(t),flight,portrait,glide,true,opening?1-easing(t):0);
      assert(Object.values(pose).every(Number.isFinite));
      assert(Math.abs(pose.x)<3 && pose.eyeY>1,'Camera left the river');
      if(previous)assert(Math.abs(pose.turn-previous.turn)*steps/duration<.5,'Abrupt pan');
      if(Math.abs(pose.eyeZ+span*3+12)<3)assert(Math.abs(pose.x)<.1 && pose.eyeY<3);
      previous=pose;
    }
  }
}
assert.deepEqual(riverPath(0,0,0,0,false,1),riverPath(0,0,0,0,false,0));
{
  let seed=5421;
  const wash=createWash(()=>((seed=Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  const copy=createWash(()=>assert.fail('Rebaked the paper for the second canvas'));
  assert.notEqual(copy,wash);
  assert.equal(copy.image.data,wash.image.data);
  assert.equal(wash.image.data.length,256*256*4);
  for(let c=0;c<4;c++)assert(wash.image.data.some((v,i)=>i%4===c && v>120));
  wash.dispose();
  copy.dispose();
}
// The library is the widest of the off-center buildings. Project its actual
// vertices, not just the center of the sign, into a portrait tour window.
{
  const aspect=375/695;
  const camera=new PerspectiveCamera(riverFov(aspect,1,false,1),aspect,.085,180);
  const {x,eyeY,eyeZ,turn,down}=riverPath(4,0,1,0,false);
  camera.position.set(x,eyeY,eyeZ);
  camera.lookAt(x+Math.sin(turn),eyeY-Math.tan(down),eyeZ-Math.cos(turn));
  camera.updateMatrixWorld();
  const {position}=models.get('Library');
  const offset=new Vector3(8.5,2,-166), point=new Vector3();
  for(let i=0;i<position.count;i++){
    point.fromBufferAttribute(position,i).multiplyScalar(2.04).add(offset).project(camera);
    assert(Math.abs(point.x)<.96 && Math.abs(point.y)<1,'Library clipped in portrait tour');
  }
}
const grades=[2,1,2,0,0,2];
assert.equal(riverTime('auto',grades),7/12);
for(let n=0;n<=12;n++){
  const scores=Array.from({length:6},(_,i)=>Math.max(0,Math.min(2,n-2*i)));
  assert.equal(riverTime('auto',scores),n/12);
}
const trip=[0,1,2,3,4,5].map(pos=>riverTime('auto',grades,pos));
assert.deepEqual(trip.map(hourName),['晨雾','晴岚','碧空','晚霞','暮色','月夜']);
assert.equal(riverTime('auto',grades,2.5),.5);
assert.equal(riverTime('sunset',grades,5),.56);
assert.equal(chartLight(trip[5])['--moonlight'],1);
assert.ok(chartLight(1/12)['--daylight']>.3);
assert.equal(riverTime('dawn',grades),0);
assert.equal(riverTime('night',grades),1);
assert.equal(riverTime('auto',Array(6).fill(2)),1);
console.log('Verified Blender meshes:',models.size,bundle,modelBytes.length,'bytes');

for (const [file, signature, offset] of [
  ['river.jpg', Buffer.from([0xff, 0xd8, 0xff]), 0],
  ['stages.webp', Buffer.from('WEBP'), 8],
  ['brush.woff2', Buffer.from('wOF2'), 0],
  ['MaShanZheng-OFL.txt', Buffer.from('Copyright'), 0],
]) {
  const source = readFileSync(join('static/img', file));
  assert(source.length > 100 && source.subarray(offset, offset + signature.length).equals(signature), 'Invalid ' + file);
  assert(readFileSync(join('build/img', file)).equals(source), 'Stale asset ' + file);
}

for (const [page, marker] of Object.entries({
  'index.html': '问道 AI Infra',
  'docs/start/intro/index.html': '算',
  'docs/frameworks/verl/intro/index.html': '自动批卷',
  'docs/frameworks/uni-agent/intro/index.html': '这是模型的成绩吗？',
  'docs/labs/verl-reissue/index.html': '模拟一次程序重启',
  'blog/why-rollouts-repeat/index.html': '交卷记录',
  'blog/rss.xml': '/ai-infra-wendao/blog/why-rollouts-repeat/',
  'blog/atom.xml': '/ai-infra-wendao/blog/why-rollouts-repeat/',
})) assert(read(page).includes(marker), page + ' lacks ' + marker);

// 检查静态正文，避免只在网页标题、元数据或客户端脚本里找到这些字。
function checkPage(route, markers) {
  const page = read(route + 'index.html');
  const text = page.replace(/<head\b[\s\S]*?<\/head>|<script\b[\s\S]*?<\/script>|<[^>]*>/gi, '')
    .replace(/\s+/g, ' ');
  for (const marker of markers) assert(text.includes(marker), route + ' lacks ' + marker);
  return page;
}
const directory = checkPage('journey/', ['入门六关']);
for (const lesson of lessons) {
  const route = 'journey/' + lesson.id + '/';
  assert(directory.includes('href="' + base.pathname + route + '"'), 'Missing lesson link ' + route);
  const guide = guides[lesson.id-1];
  checkPage(route, [lesson.title, '互动实验', '答题闯关', lesson.questions[0].prompt,
    guide.example.title, '换题复习', '学有余力 · 延伸资料']);
}
const systemIndex=checkPage('systems/', ['系统实战', ...systems.map(s=>s.title)]);
checkPage('journey/2/', ['1号船','2号船','先认船号']);
checkPage('missions/', ['读日志','调速度','独立验收','queue_mission.py']);
for(const {title,id,path,number} of missions){
  const script=id+'_mission.py';
  const route=path.slice(1);
  const html=checkPage(route,[title,'独立验收',script]);
  for(const anchor of ['diagnose','repair','verify','code'])assert(html.includes('id="'+anchor+'"'),route+' missing #'+anchor);
  assert.equal(read('labs/'+script),readFileSync('static/labs/'+script,'utf8'));
  const sourcePages={grpo:['journey/5/','systems/2/','docs/advanced/objectives/'],
    verl:['practice/','docs/frameworks/verl/intro/'],platform:['docs/advanced/capstone/']};
  const sources=sourcePages[id]||['systems/'+(number+2)+'/'];
  for(const page of ['progress/','systems/',...sources,...missions.map(m=>m.path.slice(1))]){
    assert(read(page+'index.html').includes('href="'+base.pathname+route+'"'),page+' missing '+route);
  }
}
assert(read('index.html').includes('href="'+base.pathname+'missions/"'));
for(const s of systems) checkPage('systems/'+s.id+'/', [s.title,s.example.title,'你来判断','课后选读']);
checkPage('systems/2/', ['判卷人把对错颠倒了','56.2']);
checkPage('systems/3/', ['让采样器快一倍','仍在排队']);
checkPage('systems/6/', ['模拟一次程序重启']);
checkPage('library/', ['视频与教材','上海交大','Nathan Lambert','HybridFlow','AReaL','rliable']);
checkPage('crossing/', ['选路实验','偶数趟试远路','crossing.py']);
assert.equal(read('labs/crossing.py'), readFileSync('static/labs/crossing.py','utf8'));
checkPage('map/', ['知识目录与先修', ...modules.map(m => m.title)]);
const directoryPage = checkPage('practice/', ['框架实践', '实验', ...projects]);
assert(directoryPage.includes('/docs/frameworks/areal/intro/#async-admission'));
assert(checkPage('docs/frameworks/areal/intro/', ['StalenessManager','verl']).includes('id="async-admission"'));
assert(checkPage('docs/advanced/async/', ['全异步流式']).includes('class="async-modes"'));
const paths = new Set([...directoryPage.matchAll(/href="\/ai-infra-wendao\/docs\/frameworks\/([^/]+)\/intro\/"/g)].map(m=>m[1]));
assert.equal(paths.size, projects.length,'Every framework needs an internal tutorial');
const infra=checkPage('infra/',['工程进阶','算法与数值一致性']);
assert.equal(advanced.length,12);
assert.equal(advanced[0][0],'memory');
assert.deepEqual([...infra.matchAll(/class="sys-count">(\d+)</g)].map(m=>m[1]),
  advanced.map((_,i)=>String(i).padStart(2,'0')));
checkPage('docs/advanced/memory/', ['显存账本','参数','梯度','优化器状态','激活值','KV Cache']);
checkPage('glossary/',['术语词典','GRPO','KV Cache']);
checkPage('world/',['AI Infra 江湖','第一卷 · 山河问道','RL Infra']);
const home=checkPage('',['问道 AI Infra','第一卷 · 山河问道','从问津渡开始','AI Infra 江湖','RL Infra','3D 全景地图','入门六关','系统实战']);
assert.equal((home.match(/class="wd-pin"/g)||[]).length,8);
for(const page of ['', 'world/', 'map/', 'volume/']){
  const html=read(page+'index.html');
  assert(!/class="(rc-point|vo-route|academy-stage)/.test(html),'parallel map on '+page);
  for(const path of ['engineer/','challenge/','projects/verl/'])assert(html.includes(base.pathname+path));
}
assert.equal(infra.match(/class="infra-terms"/g)?.length,advanced.length);
for(const chapter of ['parallel','inference']){
  const script='labs/'+chapter+'.py';
  assert.equal(read(script),readFileSync('static/'+script,'utf8'));
  assert(checkPage('docs/advanced/'+chapter+'/',[chapter+'.py']).includes(base.pathname+script));
}
for (const [slug,title,keywords,ids] of advanced) {
  assert(ids.every(id=>byId.has(id)),slug);
  requireText(keywords,slug);
  assert(infra.includes('href="'+base.pathname+advancedPath(slug).slice(1)+'"'),title);
}
for(const m of modules)assert(forModule(m.id).length, 'Unlinked module '+m.id);
assert.equal(roof(64,1600,320),102.4);
assert.equal(roof(300,1600,320),320);
assert.deepEqual([0,1,2,3].map(c=>modelGB(7,8,c).total),[112,38.5,26.25,14]);
assert.deepEqual(kvMiB(8,2049,8,16),{total:2064,allocated:2064,perToken:131072,waste:15});
assert.equal(kvMiB(8,2048,8,16).waste,0);
for(const s of systems){
  for(const action of ['lab','code'])assert(systemIndex.includes('href="'+base.pathname+'systems/'+s.id+'/#'+action+'"'));
  const name='system0'+s.id+'.py';
  const source=readFileSync('static/labs/'+name,'utf8');
  assert(source.includes('# 运行输出') && read('labs/'+name)===source,name);
  checkPage('systems/'+s.id+'/', ['工程练习',name,'本地运行输出']);
}
checkPage('docs/advanced/mismatch/',['22026.5']);
const coachShelf=checkPage('coach/',['师父带练','小船入门','系统实战','工程进阶','给点提示']);
for(const lab of labCatalog){
  const page=lab.path.slice(1).split('#')[0];
  assert(coachShelf.includes('href="'+base.pathname+page+'?coach=1#lab"'),lab.id+' missing from coach shelf');
  assert(read(page+'index.html').includes('data-coach="'+lab.id+'"'),lab.id+' missing lab guide');
}
checkPage('tutor/',['砚舟答疑','师父的安排','清空对话','换一境请教','课程答疑中']);
for(const path of ['','story/','progress/']){
  const main=read(path+'index.html').split('<main')[1].split('</main>')[0];
  assert(main.includes(base.pathname+'tutor/'),path+' missing tutor link');
}
assert(read('tutor/worker.js')===readFileSync('static/tutor/worker.js','utf8'));
checkPage('story/',['八境来信','砚舟师父','雨打散了答卷','工坊钥匙']);
for(const path of ['','growth/','progress/','world/','map/']){
  const main=read(path+'index.html').split('<main')[1].split('</main>')[0];
  assert(main.includes(base.pathname+'story/'),path+' missing story link');
}
const growthPage=checkPage('growth/',['修炼者成长','朱砂剑穗','随身法宝','实战委托','能力与证据','下载记录']);
for(const id of ['receipt','capacity','release']){
  assert(growthPage.includes('order='+id+'#orders'),'missing order '+id);
}
for(const path of ['','progress/','world/','map/']){
  const main=read(path+'index.html').split('<main')[1].split('</main>')[0];
  assert(main.includes(base.pathname+'growth/'),path+' missing growth link');
}
const challengePage=checkPage('challenge/',['工程师独立挑战','现场材料','评分异常','权重同步','存档恢复','下载复现实验包']);
assert(challengePage.includes('href="'+base.pathname+'labs/incident-lab.zip"'),'missing incident download URL');
for(const id of ['signal','memory','stream','restore']){
  assert(challengePage.includes('case='+id+'#board'),'missing incident '+id);
}
for(const path of ['map/','infra/','engineer/']){
  assert(read(path+'index.html').includes('challenge-entry'),path+' missing challenge link');
}
for(const file of ['incident-lab.zip','punctuation.py']){
  assert(readFileSync('static/labs/'+file).equals(readFileSync('build/labs/'+file)),file+' must match source');
}
const engineerPage=checkPage('engineer/',['工程师路线','故障值班','显存排查','分布式调优','异步采样','架构设计','rescore.py']);
for(const id of ['duty','memory','distributed','async','design']){
  assert(engineerPage.includes('station='+id+'#task'),'missing station '+id);
}
for(const path of ['map/','infra/','progress/','practice/','projects/verl/']){
  assert(read(path+'index.html').includes(base.pathname+'engineer/?station=')||read(path+'index.html').includes('eng-entry'),path+' missing engineering route');
}
for(const file of ['pairs-events.jsonl','rescore.py']){
  assert.equal(read('labs/'+file),readFileSync('static/labs/'+file,'utf8'));
}
const projectPage=checkPage('projects/verl/',['训练一个加法助手','读源码','查故障','测性能','搭系统','砚舟带你做项目','独立交付','跟着师父读 CPU 日志','verl_project.py']);
assert(projectPage.includes('id="delivery"')&&projectPage.includes('id="workbench"'));
for(const file of ['verl-pairs.zip','verl_project.py','prepare_pairs.py','arith_tool.py','run_pairs.sh']){
  assert(readFileSync('static/labs/'+file).equals(readFileSync('build/labs/'+file)),file+' must match source');
}
for(const page of ['','world/','progress/','practice/','map/','docs/frameworks/verl/intro/','docs/advanced/capstone/']){
  assert(read(page+'index.html').includes(base.pathname+'projects/verl/'),page+' must link to the practicum');
}
checkPage('docs/advanced/capstone/',['run_pairs.sh','add_pair']);
checkPage('blog/timing-denominator/',['31.7%','51.2%']);
checkPage('blog/areal-publish/',['AReaL']);

console.log('Site checks passed: ' + html.length + ' HTML pages, ' + modules.length + ' modules, ' +
  lessons.length + ' lessons, ' + systems.length + ' systems lessons, simulations, ' + prompts.size +
  ' questions, ' + projects.length + ' projects, assets, local links and feeds.');
