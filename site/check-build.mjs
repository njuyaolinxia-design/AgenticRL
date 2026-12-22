import assert from 'node:assert/strict';
import {existsSync, readFileSync, readdirSync, statSync} from 'node:fs';
import {join} from 'node:path';
import {domains} from './src/academy/domains.js';
import {lessons} from './src/academy/lessons.js';

const base = new URL('https://njuyaolinxia-design.github.io/AgenticRL/');
const read = name => readFileSync(join('build', name), 'utf8');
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
  for (const key of ['title', 'scene', 'concept', 'intro', 'takeaway', 'relate']) {
    requireText(lesson[key], where + ' ' + key);
  }
  assert(lesson.paragraphs.length >= 2, where + ' needs an explanation');
  for (const paragraph of lesson.paragraphs) requireText(paragraph, where);
  assert(lesson.modules.length && lesson.modules.every(id => byId.has(id)), where + ' has invalid module links');
  assert.equal(lesson.questions.length, 2, where + ' needs two questions');
  for (const {prompt, choices, correct} of lesson.questions) {
    requireText(prompt, where);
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

// 校验站点根路径和目标文件。地图里的参考资料可能在点开某一节后才显示。
function checkLink(name, url) {
  if (url.origin !== base.origin) return;
  const path = decodeURIComponent(url.pathname);
  assert(path.startsWith(base.pathname), name + ' points outside /AgenticRL/: ' + path);
  const target = join('build', path.slice(base.pathname.length), path.endsWith('/') ? 'index.html' : '');
  assert(existsSync(target) && statSync(target).isFile(), name + ' → ' + path);
}
const html = readdirSync('build', {recursive: true}).filter(name => name.endsWith('.html'));
assert(html.length > 5, 'Missing site');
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
  'index.html': '问道书院',
  'docs/start/intro/index.html': '算',
  'docs/frameworks/verl/intro/index.html': '自动批卷',
  'docs/frameworks/uni-agent/intro/index.html': '模型考了几分',
  'docs/labs/verl-reissue/index.html': '模拟一次程序重启',
  'blog/why-rollouts-repeat/index.html': '交卷记录',
  'blog/rss.xml': '/AgenticRL/blog/why-rollouts-repeat/',
  'blog/atom.xml': '/AgenticRL/blog/why-rollouts-repeat/',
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
  checkPage(route, [lesson.title, '互动实验', '答题闯关', lesson.questions[0].prompt]);
}
checkPage('map/', ['知识地图', ...modules.map(m => m.title)]);
checkPage('practice/', ['框架实践', '实验', ...projects]);
console.log('Site checks passed: ' + html.length + ' HTML pages, ' + modules.length + ' modules, ' +
  lessons.length + ' lessons, ' + prompts.size + ' questions, ' + projects.length + ' projects, assets, local links and feeds.');
