# Agentic RL · 问道书院

[中文站首页](https://njuyaolinxia-design.github.io/AgenticRL/) · [入门六关](https://njuyaolinxia-design.github.io/AgenticRL/journey/) · [知识地图](https://njuyaolinxia-design.github.io/AgenticRL/map/) · [框架实践](https://njuyaolinxia-design.github.io/AgenticRL/practice/) · [数学题入门](https://njuyaolinxia-design.github.io/AgenticRL/docs/start/intro/) · [博客订阅](https://njuyaolinxia-design.github.io/AgenticRL/blog/rss.xml)

这是用 Docusaurus 构建、通过 GitHub Pages 发布的中文强化学习站。初次接触 RL，可以从[第一关](https://njuyaolinxia-design.github.io/AgenticRL/journey/1/)掌舵开始。想查单个概念，可以直接进入知识地图。框架实践收录 11 个项目的学习入口，另有 verl 和 Uni-Agent 的站内教程。

## 本地预览

准备 Node.js 22 和 npm，从仓库根目录运行下面三行。

```bash
cd site
npm ci
npm run start
```

打开终端打印的本地网址，保留 `/AgenticRL/` 前缀。站内讲解、实验与答题无需模型服务、GPU、云沙箱账号或登录。外部论文、源码与教程里的可选实操有各自的网络和环境要求。

## 课程和实验的边界

| 关卡 | 可以动手试什么 | 看懂什么才算学会 |
| --- | --- | --- |
| [问津渡](https://njuyaolinxia-design.github.io/AgenticRL/journey/1/) | 在直行与绕行之间切换，翻开三张记录 | 把观察、动作和奖励分别说出来 |
| [回澜溪](https://njuyaolinxia-design.github.io/AgenticRL/journey/2/) | 整理两艘船的交错日志，只收前四条 | 知道一批记录可能只有半趟航程 |
| [听雨亭](https://njuyaolinxia-design.github.io/AgenticRL/journey/3/) | 比较只记分和更新估值 | 指出哪一次操作改变了选路依据 |
| [照影桥](https://njuyaolinxia-design.github.io/AgenticRL/journey/4/) | 走两趟，拖动折扣滑块 | 解释第一步得零分时怎样学到未来收益 |
| [藏卷阁](https://njuyaolinxia-design.github.io/AgenticRL/journey/5/) | 切换四份答卷中一份缺分时的处理规则 | 解释一份答卷如何影响另外三份 |
| [望山台](https://njuyaolinxia-design.github.io/AgenticRL/journey/6/) | 补回失联船只的结果 | 分清总尝试次数、已判定次数和判定覆盖率 |

这些实验在浏览器中使用教学数据。第三、四关更新小型动作估值表，第五关只算个人得分减去组内均值，省略 GRPO 的归一化、损失和梯度。第六关比较统计口径。要验证真实训练效果，需要额外的模型、测试集和可复现实验。

每关答对两题可获得一枚印章。「我的印谱」可查看进度或确认清空。答题进度只保存在当前浏览器的本地存储中，不跨设备同步。浏览器限制存储时仍可继续学习，刷新后进度可能丢失。

点击首页「3D 游览」后，页面按需加载 Three.js。拖动场景可以环顾，选中关卡后可进入对应课程。WebGL 不可用时可以在静景模式下选关。交互实验和答题需要启用 JavaScript。

## 维护内容

- `src/academy/lessons.js` 存放六课正文、关联模块和题目。每题有三个选项，各自附反馈。`correct` 从 0 开始计数。改题时同步核对选项顺序、正确答案和反馈。
- `src/academy/Experiments.jsx` 与 `Experiments.css` 负责实验。课程编号对应实验顺序、关卡路径和 `common.jsx` 中的本地进度。若调整编号或题量，需同时处理已有进度的兼容性、场景图和构建检查。
- `src/academy/domains.js` 对应[知识地图原稿](../RL_INFRA_ROADMAP.md)。模块编号用于前置关系和跨页引用。站内链接填写 `/docs/…/` 等路径，交给 Docusaurus 的 Link 添加站点前缀。引用外部资料时保留来源或版本。
- `src/academy/BoatTour.jsx` 管理游览入口、选关和静景回退。`src/academy/voyage.js` 负责绘制三维场景。修改场景后，检查反复开关游览窗口是否释放渲染资源。
- `static/img/` 包含首页山水图、六关场景图和书法字体。更新字体时一起核对 [Ma Shan Zheng 字体许可](static/img/MaShanZheng-OFL.txt) 和标题用字。
- 教程放在 `docs/`，阅读顺序由 `sidebars.js` 管理。更新上游版本时在 `docs/changes/history.md` 记录依据和验证范围。恢复实验的参考实现是[仓库根目录的对照脚本](../compare_verl_recovery.py)，更新前先核对所有交卷组合。
- 个人博客放在 `blog/YYYY-MM-DD-slug.md`。参考第一篇的标题、作者、标签和摘要分界符，保留已有文章的固定链接。

## 发布前检查

在 `site/` 中执行以下命令，先生成静态站并检查，再用本地静态服务器预览。

```bash
npm run build && npm run check
npm run serve
```

`check-build.mjs` 检查课程与题库结构、知识地图依赖、站内链接、静态资源、页面正文、项目入口和订阅源。还需在浏览器手动检查以下行为。

1. 在手机窄屏和桌面端打开首页、六课目录、知识地图与框架实践。确认鼠标、触屏和键盘都能进入课程。
2. 每关操作一次实验并重置，先选错再答对。刷新页面核对进度，在测试用浏览器里确认取消清空和确认清空两种结果。
3. 检查减少动态效果、WebGL 不可用和浏览器限制存储时的阅读体验。访问旧教程、恢复实验和博客深链接。

主分支的 `site/**` 或 [Pages 工作流](../.github/workflows/pages.yml) 更新后，GitHub Actions 会构建、检查并发布 `site/build/`。PR 只做构建检查。发布异常时，先在 Actions 的「Publish learning site」查看失败步骤，修复后重新运行。若已发布内容有误，可回退相关变更并重新构建。

## 图像和字体

首页沿用原创的江上书院长卷。六关插画以一张精灵图加载，题字取自 [Ma Shan Zheng](https://github.com/google/fonts/tree/main/ofl/mashanzheng)，使用 Google Fonts 提供的字形子集并随站分发 [SIL 开放字体许可证](static/img/MaShanZheng-OFL.txt)。首页「3D 游览」按需载入 Three.js，船、河道、山石与亭阁均由程序建模。
