# 问道 AI Infra

**从一叶扁舟，到万卡集群。** 这是一个中文互动学习网站，当前主线是强化学习训练系统（RL Infra）。

**[第一次来，打开新手指南 →](https://njuyaolinxia-design.github.io/ai-infra-wendao/?guide=1)**　·　[回八境总图继续学习](https://njuyaolinxia-design.github.io/ai-infra-wendao/)　·　[查知识目录与先修](https://njuyaolinxia-design.github.io/ai-infra-wendao/map/)

[![问道 AI Infra 八境山河图，点击进入学习首页](site/static/img/eight-realms.webp)](https://njuyaolinxia-design.github.io/ai-infra-wendao/)

[问津渡的第一课](https://njuyaolinxia-design.github.io/ai-infra-wendao/?realm=ferry&step=read#room)从一个问题开始。绕开礁石得 0 分，为什么还值得绕？读完小船的三项记录，拖动船舵，自己划两桨。靠岸得 +1 分，碰到障碍扣 1 分。用手机就能试，无需写代码或准备显卡。

## 第一卷 · 山河问道

在 [3D 全景地图](https://njuyaolinxia-design.github.io/ai-infra-wendao/)上点一个地名，每境依次讲概念、做实验、闯关自测、读代码。下次回来可以接着上次的步骤学。到了明镜湖，我们把两桨过江简化成一次选路，用代码观察每批得分怎样改变下一次的选择。

第三批发出 16 道题，收到 16 行评分，为什么还不能训练？沿途找出异常、恢复训练，再验证合并判分能否提速。最后用一份新工单做[独立验收](https://njuyaolinxia-design.github.io/ai-infra-wendao/volume/?realm=audit#lesson)。

第一次用命令行，可以先做[终端练习](https://njuyaolinxia-design.github.io/ai-infra-wendao/foundations/#terminal)。在[电脑实操区](https://njuyaolinxia-design.github.io/ai-infra-wendao/volume/#workshop)下载小船项目，解压后进入 `boat.py` 所在目录，运行 `python3 boat.py`，再导入 `run/report.json`。只需 Python 3.10+。手机上可以先预览实测报告。跑通后，在 `practice.py` 补齐三条规则，再用 `assemble.py` 自己接好一批训练，验证故障时能否安全停下。

| 想弄懂什么 | 从哪里动手 |
| --- | --- |
| AI 怎么从一次尝试中学习？ | [入门六关](https://njuyaolinxia-design.github.io/ai-infra-wendao/journey/)　从小船选路到比较四份答案，亲手试试奖励怎样改变决策。 |
| 四份代码补丁，为什么只收到三份分数？ | [系统实战](https://njuyaolinxia-design.github.io/ai-infra-wendao/systems/)　跟踪生成、判分、组批、更新和恢复，用 Python 脚本核对判断。 |
| 多加一张 GPU，训练一定更快吗？ | [工程进阶](https://njuyaolinxia-design.github.io/ai-infra-wendao/infra/)　从显存账本开始，算通信量、读时间线，找出瓶颈。 |
| 程序中断，保存过的轨迹为什么还要重跑？ | [框架实践](https://njuyaolinxia-design.github.io/ai-infra-wendao/practice/)　从 [verl](https://njuyaolinxia-design.github.io/ai-infra-wendao/docs/frameworks/verl/intro/) 和 [Uni-Agent](https://njuyaolinxia-design.github.io/ai-infra-wendao/docs/frameworks/uni-agent/intro/) 入手，做[两版源码对照实验](https://njuyaolinxia-design.github.io/ai-infra-wendao/docs/labs/verl-reissue/)。 |
| 能独立接手训练故障吗？ | 从 [verl 综合实战](https://njuyaolinxia-design.github.io/ai-infra-wendao/projects/verl/) 走到[工程师路线](https://njuyaolinxia-design.github.io/ai-infra-wendao/engineer/)，最后用日志、源码和对照实验交付[独立工单](https://njuyaolinxia-design.github.io/ai-infra-wendao/challenge/)。 |

想找错题和今日任务，打开[修炼手记](https://njuyaolinxia-design.github.io/ai-infra-wendao/progress/)。想深入读一个案例，去[问道手记 · 技术博客](https://njuyaolinxia-design.github.io/ai-infra-wendao/blog/)。站内保留水墨 3D 场景，缺少 WebGL 时也可以在静态地图上选关。

> 老读者请将书签里的 `/AgenticRL/` 换成 `/ai-infra-wendao/`，保留后面的路径。进度保存在当前浏览器，使用同一设备和浏览器配置即可接续。清除网站数据会清除进度。

## 在本地运行

准备 Node.js 22、npm 和 Python 3.10 或更高版本。启动网站无需下载上游框架。

```bash
git clone https://github.com/njuyaolinxia-design/ai-infra-wendao.git
cd ai-infra-wendao/site
npm ci
npm run start
```

打开终端打印的地址，保留 `/ai-infra-wendao/` 前缀。在 `site/` 下运行 `npm run build && npm run check` 验证构建、课程和交互。合入 `main` 的站点变更由 [GitHub Actions](https://github.com/njuyaolinxia-design/ai-infra-wendao/actions/workflows/pages.yml) 检查并发布到 GitHub Pages。

## 维护网站与课程

| 目录 | 内容 |
| --- | --- |
| [site/](site/README.md) | 网站维护指南、页面、互动教学、八境地图、教程与博客 |
| [site/static/labs/](site/static/labs/) | 读者可以下载的 Python 小实验、训练脚本与日志分析工具 |
| [labs/](labs/) | 源码对照实验、上游版本清单和按需获取工具 |
| [references/](references/) | [知识路线](references/RL_INFRA_ROADMAP.md)、[框架导读](references/LEARNING_PATHS.md)、[可靠性调研](references/RELIABILITY.md)与[验证记录](references/CHECKS.md) |

网站按课程标明哪些结果来自教学模拟、CPU 实验或固定版本的源码。真实多卡训练需要另备环境。复现恢复实验时，在仓库根目录执行以下命令，源码会下载到本地的 `frameworks/`。

```bash
python3 labs/fetch_sources.py
python3 -B labs/compare_verl_recovery.py
```

欢迎[反馈卡住的步骤](https://github.com/njuyaolinxia-design/ai-infra-wendao/issues)。附上页面链接、操作步骤和预期结果，方便复现。提交新实验时，请一起写明输入、预期输出和验证范围。
