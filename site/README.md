# 问道 AI Infra · 网站维护指南

[中文站首页](https://njuyaolinxia-design.github.io/ai-infra-wendao/) · [新手指南](https://njuyaolinxia-design.github.io/ai-infra-wendao/?guide=1) · [入门六关](https://njuyaolinxia-design.github.io/ai-infra-wendao/journey/) · [知识目录](https://njuyaolinxia-design.github.io/ai-infra-wendao/map/) · [框架实践](https://njuyaolinxia-design.github.io/ai-infra-wendao/practice/) · [数学题入门](https://njuyaolinxia-design.github.io/ai-infra-wendao/docs/start/intro/) · [博客订阅](https://njuyaolinxia-design.github.io/ai-infra-wendao/blog/rss.xml)

本站聚焦 RL Infra，用 Docusaurus 构建并通过 GitHub Pages 发布。游戏世界「AI Infra 江湖」的第一卷「山河问道」把八境任务和系统实战串在一起。初次接触 RL，可以从[问津渡](https://njuyaolinxia-design.github.io/ai-infra-wendao/?realm=ferry&step=read#room)开始。想查单个概念，可以直接进入知识目录。框架实践收录 11 个项目的站内教程。[工程进阶](https://njuyaolinxia-design.github.io/ai-infra-wendao/infra/)用一节[显存预备课](https://njuyaolinxia-design.github.io/ai-infra-wendao/docs/advanced/memory/)和 11 节工程课把硬件、算法和真实系统连起来。

第四关后可以先做[选路加练](https://njuyaolinxia-design.github.io/ai-infra-wendao/crossing/)，也可在仓库根目录执行 `python3 site/static/labs/crossing.py`。学完六关，沿着[系统实战](https://njuyaolinxia-design.github.io/ai-infra-wendao/systems/)跟踪四份补丁从生成到恢复的过程。在[视频与教材](https://njuyaolinxia-design.github.io/ai-infra-wendao/library/)按问题选读。

## 第一卷 · 山河问道

- 首页与旧地址 `/world/` 共用 [Campus.jsx](src/academy/Campus.jsx)。地名、技术副标题和出场顺序取自 [regions.js](src/academy/world/regions.js)。每境依次讲概念、做实验、闯关自测、看代码。以[问津渡](https://njuyaolinxia-design.github.io/ai-infra-wendao/?realm=ferry&step=read#room)为例，链接中的 `step` 可填 `read`、`lab`、`battle` 或 `code`。书签记录在 `arl.room.v1`，只看讲解或代码不记成绩。
- 旧地址 `/volume/?realm=ferry#lesson` 进入同一境的实验。问津渡讲两桨过江，绕礁 0 分、靠岸 +1 分、碰撞 −1 分。明镜湖和 CPU 训练项目单独考一次选路，选对 +1，选错 −1。网页里的代码输出是预览，维护时用 `npm run check:volume` 与 Python 的实际输出比对。[独立验收](https://njuyaolinxia-design.github.io/ai-infra-wendao/volume/?realm=audit#lesson)另给一份故障记录。
- 从[终端练习](https://njuyaolinxia-design.github.io/ai-infra-wendao/foundations/#terminal)进入[电脑实操区](https://njuyaolinxia-design.github.io/ai-infra-wendao/volume/#workshop)。参考实现和补代码练习分别生成 `run/report.json` 与 `practice-run/report.json`。[网页](src/academy/volume/Workshop.jsx)只在本机核对汇总，预览示例不计分。手记保留通过标记，无法凭报告证明代码来源。
- 在 `site/` 下执行 `python3 build-pairs.py`，把[小船项目](static/labs/boat/README.md)打包成 `static/labs/boat.zip`。执行 `npm run check:volume` 检查故障处理、断点恢复、`assemble.py` 组装练习、网页与 CPU 的逐批结果和手记复习。修改训练规则或种子后，同步核对 [draws.js](src/academy/volume/draws.js) 与 [model.js](src/academy/volume/model.js)。默认独立评估命中数从 136/256 提升至 220/256，判分耗时随设备而变。

## 砚舟带做项目与独立交付

- 从 `/projects/verl/#workbench` 开始。源码、回执、性能与训练四步各有实时观察、问题、思路和控件定位。验收和重试沿用原有判定，单纯打开提示不提交答案。选择「从头独立练本步」重开一轮，保持带练关闭并首次提交通过才记为独立通过。
- `/projects/verl/#trace` 回放项目内 CPU 脚本真正生成的 301 行日志。首步故意漏发一条、重复一条。回放器只接受本练习的连续六步日志，核对编号、算式、回信、判分与汇总。核对在本地完成，不验证文件来源，也不发放 CPU 报告验收标记。
- 四步均通过后，`/projects/verl/#handoff` 开放教学工单 V-128。按固定版代码核查长度上限、选择单变量实验、对照计时和质量，组装一份可下载的交接单。不会触发真实发布。完整提交进入手记、错题与间隔复习，不改变四步验收分母。
- `npm run check:project-coach` 运行分步提示、工单、日志和进度测试。`npm run check` 同时验证打包后的操作流程。

## 综合实战 · 训练一个加法助手

[打开 verl 实战](https://njuyaolinxia-design.github.io/ai-infra-wendao/projects/verl/)。同一道加法题从调用工具、丢失回信、调度对照走到六步更新。每一境都能进入相应阶段，修炼手记保留首次与最近结果、订正和到期复习。通过任一步计入当日「知」，不替代原来的 64 项学习任务和八枚道印。

- 网页第一步走读固定版 verl 的五处断点。第二步对照收发编号。第三步使用教学计时做保留或回滚决策，另可在本机计时查找 16 份回执。第四步运行单参数策略，第三步更新后存档，再从第四步恢复。完成四项可下载报告。
- 在 `static/labs` 目录执行 `python3 verl_project.py --out ./pairs-cpu`，每次使用新目录。将完整的 `report.json` 交给网页本地核对。网页只记下核对成功的标记，不上传文件，也无法证明报告的来源。
- [双卡实验](https://njuyaolinxia-design.github.io/ai-infra-wendao/docs/advanced/capstone/)沿用同一题集。真实日志验收检查编号、计时、验证结果和存档文件，工具执行证据与检查点重载仍需另查。尚未实测双卡效果。

启动和构建网站时使用 Python 3.10+ 的标准库从源文件生成 [verl-pairs.zip](https://njuyaolinxia-design.github.io/ai-infra-wendao/labs/verl-pairs.zip)。修改脚本后可直接运行 `python3 build-pairs.py` 刷新项目包。运行 `node check-source-trail.mjs` 时，若本机有 frameworks/verl 检出，会按固定提交逐行比对。

## 师父带练与实验复盘

从 `/coach/` 选实验，或在任意实验里点「开始带练」。在剧情里进入本章实验会自动带练。选「自己试」暂停主动提示，重新跟练或独立重练会重新打开这一页。

- 17 个实验沿用 `labCatalog.js` 的验收条件。`coach/useCoaching.jsx` 在界面状态变化时检查各步由未满足到满足的转换，对照实验允许颠倒次序。查看帮助、刷新页面和答复盘题都不能代替动手。精简演示不写进度。
- `coach/{journey,systems,infra}.js` 将实验状态映射为观察、问题、线索、具体操作与定位目标。明确误选会提示原因。进入带练后，实验在视口内且页面可见时才计等待时间。上次答错会较早提示，已独立完成并答对的会多留时间。等待只会给思路。
- `?coach=1#lab` 打开带练，`?coach=solo#lab` 独立练习，`?coach=review#lab` 在完成过实验后可直接复盘。复盘与原课程答题分开计分，共用错题与间隔复习。存档沿用 `arl.learning.v1`，每个实验保留最近带练的最高提示级别与固定题的汇总，操作过程只在本页处理。
- `npm run check:coach` 检查教学规则、边界、复盘和存档。`npm run check` 还检查正式打包后的提示定位、暂停、订正和手记跳转。

## 智能师父与个性化练习

`/tutor/` 根据手记中的未订正项目、到期复习与剧情进度选一件事先做。`?realm=lake` 切换到明镜湖，`?focus=quizzes.j1.0` 带入一道错题，`?exercise=lake.2` 重做二阶随堂练。师父给出 5、15、30 分钟三种练习量，实际用时因人而异。

- `src/academy/tutor/answers.js` 从站内课程中匹配主题、例子和追问。`arithmetic.js` 对格式明确的均值、吞吐、版本差、估值更新和分页问题按输入算数。
- `drills.js` 按境地、难度和种子生成可复现的题目。首次通过可计入当日「知」。复习走原来的 1、3、7、14、30 天队列，随堂题不发法宝和道印。
- `arl.learning.v1` 只记录答题证据。术语、课程和地图选择题会保留上次错选的序号，订正后移除。对话保留在本页内存中。切换页面后，师父重新读取手记。
- 本机模型只在明确同意后启用。第一次需要联网下载，模型在独立工作线程运行，可停止。生成内容只作补充，不能修改计划或成绩。依赖、版本、缓存与访问范围见 [本机模型说明](static/tutor/SOURCES.md)。

`npm run check:tutor` 检查推荐、复习、动态题、检索与模型通信。构建后的 `npm run check` 还验证真实页面和手记重做。持续集成使用模拟工作线程，不下载大模型。

## 师徒同行与八境来信

从 `/story/` 进入砚舟师父的主线。`?chapter=ferry` 可直达问津渡。故事页在任务链接上带 `mentor` 参数，完成后显示本章下一步。从普通课程进入，保留原来的学习路线。

每章取一个已有实验、一场八境战斗、一封新回信、一枚道印和一次工程验收。四十步按练习证据计算，师徒对话和访问页面不加分。原有成绩可沿用，八封回信放在 `arl.learning.v1` 的 `letters` 里。首次通过会保留证明，复练答错会回到原题。八章结业后，成长页角色佩上工坊钥匙。随时可从故事页导出 Markdown 行记。

`npm run check:story` 验证新旧存档、奖励、错题复练与二十四组回信练习。`npm run check` 还会在生产构建中测试法宝、回信、手记跳转与考核。

## 修炼者成长与实战委托

[成长页](https://njuyaolinxia-design.github.io/ai-infra-wendao/growth/)将主线与实战归入六项能力，可回到每份练习查看依据。学员可佩戴八境法宝，辅助核对回执、分配显存和断电恢复。委托验收加入今日「知」和间隔复习，换题重练只更新记录，每单首次完成才增加一件配饰。

第二、三份委托分别在前一份通过后开放。已通过百工坊或归档塔考核、工程师路线相关站点或独立挑战相关工单的学员，也可直接接对应委托。场景和数值均为教学模拟。八境称号仍依道印晋升，工程练习进度独立统计。

运行 `npm run check:growth` 检查存档兼容、法宝归属、跨线解锁、九组题目和 80 项练习的唯一归类。完整的 `npm run check` 还会在构建产物中测试佩戴、订正、验收和手记续接。

## 新手指南与工程师独立挑战

第一次来可从[新手指南](https://njuyaolinxia-design.github.io/ai-infra-wendao/?guide=1)了解知识范围与学习顺序。完成工程师路线后，试着独立处理[四张故障工单](https://njuyaolinxia-design.github.io/ai-infra-wendao/challenge/)。先查日志、引用源码，再做对照实验，交付修复、验收和回滚方案。网页按结构化选择和复测结果判分，自述留给自己或同伴复核。草稿和成绩只存于当前浏览器，可导出交接单。

解压[实验包](https://njuyaolinxia-design.github.io/ai-infra-wendao/labs/incident-lab.zip)后，进入 incident 目录运行 `python3 punctuation.py pairs-events.jsonl`，在 96 份 CPU 训练答卷上注入标点变化并检查反例。其余三案用教学模型推演运行条件，未在 GPU 集群复现。运行 `npm run check:challenge` 可检查四案规则、复习与复判脚本。

## 工程师路线 · 接手加法助手

[五站实战](https://njuyaolinxia-design.github.io/ai-infra-wendao/engineer/)从两张公开的 verl 工单入手，依次练习复判、显存排查、多卡调优、异步采样和两个节点上的架构设计。选择配置，比较两次运行，演练重启后交付设计书和实践记录。工程师路线与 verl 综合实战、64 项主线分别计分，可在[修炼手记](https://njuyaolinxia-design.github.io/ai-infra-wendao/progress/#engineer)继续上次的练习。

- 执行 `python3 build-pairs.py` 生成 verl 综合实战项目包和供手机复判的教学日志。进入 `static/labs`，执行 `python3 rescore.py pairs-events.jsonl`。也可以把路径替换成自己跑出的 `pairs-cpu/events.jsonl`。隐藏答案标记前后对照严格与宽松得分，原始文件保持不变。
- 可选参数 `--verl ../../../frameworks/verl` 会先检查固定版评分文件的摘要，再与原函数逐条核对。只执行评分代码，不会启动集群。
- 生成示例后运行 `npm run check:engineer` 可单独检查评分、容量、版本、调度、故障恢复和学习记录。`npm run build && npm run check` 另会在生产页面完成一次五站验收和手记订正。模拟计时不能作为部署收益。

## 学习主线与实操验收

- [宗门任务一 · 修复训练队列积压](https://njuyaolinxia-design.github.io/ai-infra-wendao/missions/)先读三行日志，在浏览器里调整生成速度和训练工位。通过换数据的独立验收后可下载排障报告。可选的 `static/labs/queue_mission.py` 故意保留旧调度方案，让学习者在电脑上改好 `my_plan` 再执行 `python3 queue_mission.py --check`。项目页末尾附有参考解法。
- [任务二 · 显存不足](https://njuyaolinxia-design.github.io/ai-infra-wendao/missions/oom/)调分片等级、每卡每轮份数与累积轮数，既要放得下，也要保证用足样本。模型开销与显存账本按同一假设计算。
- [任务三 · 模型版本](https://njuyaolinxia-design.github.io/ai-infra-wendao/missions/weights/)暂停接单，装入新模型，发题试答，通过后再接单。旧答卷按实际作答记录筛选。
- [任务四 · 中断恢复](https://njuyaolinxia-design.github.io/ai-infra-wendao/missions/recovery/)根据提交标记和文件检查结果找出存档，区分提前读取、参与训练和存进检查点的数据。
- [任务五 · 手写简化版 GRPO](https://njuyaolinxia-design.github.io/ai-infra-wendao/missions/grpo/)从四次作答学起，比较三种打分规则，观察参数更新，手算一份答案的目标贡献。下载 `grpo_mission.py`，改两个函数，执行 `--check` 和 `--mine` 检查自己写的版本。
- [任务六 · 动手改一处 verl 源码](https://njuyaolinxia-design.github.io/ai-infra-wendao/missions/verl/)对照总体和样本标准差，给普通 GRPO 函数增加一个保留旧默认行为的选项。`verl_mission.py` 对固定版 c147f56 的副本做编译和程序结构检查，不执行框架。
- [任务七 · 设计一套训练平台](https://njuyaolinxia-design.github.io/ai-infra-wendao/missions/platform/)练习给生成和训练分卡，在掉线时调整发题量，交付架构方案和逐轮记录。可以用 `platform_mission.py` 复算。
- 七项网页练习都可以在手机上完成。电脑练习放在 `static/labs/`，脚本只需 Python 3.10 及以上版本的标准库。任务一到五和任务七的起始代码故意留有错误，按网页提示改好后加 `--check` 验收。任务六的 `--check` 直接检查两种公式，`--compare` 配合 `--source` 核对手写副本。网页用教学数据，未测量真实 GPU 或集群。运行 `npm run check` 会自动核对工单、参考实现和网页计算。首页根据本浏览器进度推荐第一份尚未验收的任务。

- [工程预备课](https://njuyaolinxia-design.github.io/ai-infra-wendao/foundations/)把 Python 逐行执行、概率比与裁剪、数组分块和带宽换算拆成三节。每节含换数练习。
- [回执排障](https://njuyaolinxia-design.github.io/ai-infra-wendao/docs/advanced/sandbox/#receipts)要求识别重复和缺失，合并迟到结果，按应交名单核算覆盖率。配套 Python 不需要 GPU。
- [实操验收](https://njuyaolinxia-design.github.io/ai-infra-wendao/progress/#evidence)单独记录四项基础练习与七项宗门任务是否通过。考核手算保留最近的题目编号，不保存填写内容。清空手记会重置这些记录。
- `src/academy/studyPath.js` 用 49 个知识题目关联实验和八境。三课以知识任务为线索，已完成的项目显示当日实际所做。每个答对知识题的日子计一次，即使没有集齐三课也会推进学习安排。通常每三个学习日安排一次到期温习，知识题积压超过三项时改为新题与复习交替。温习日保留新课入口。快速温习每组至多三题，只推进实际作答的项目。用 `node check-path.mjs` 可模拟不同顺序的三课和每天只答一题的情况。

## 每日修炼与突破

[今日三课](https://njuyaolinxia-design.github.io/ai-infra-wendao/progress/#training)按设备本地日期计算。每天答对一道课程题或术语小测、实际完成一个实验、破一招或通过一场考核即可集一枚勤修印。同日重复不累加。近七天的达标情况、连续和累计天数可在手记查看。

[间隔复习](https://njuyaolinxia-design.github.io/ai-infra-wendao/progress/?view=review#training)使用 1、3、7、14、30 天的教学节奏。术语、课程题、招式和答错过的考题分别排期。提前练习不延期，答错进入复练，订正后从一天重新开始。没有作答日期的旧数据等再次作答后才排期。

[突破考核](https://njuyaolinxia-design.github.io/ai-infra-wendao/progress/?view=trials#training)每境从四道情境题中抽两道，另加一道数据变化的手算题。首次全对授予该境道印，重考不扣印。新玩家依次为凡人、炼气、筑基、结丹、元婴、化神、返虚、问道、大师。已按旧规则晋升的用户保留原境界，补齐道印后晋升。称号只表示本站教学关卡进度。

## 修炼手记

在[手记](https://njuyaolinxia-design.github.io/ai-infra-wendao/progress/)中按主题展开 35 个术语小测、17 个动手实验、14 道课程题和 26 招。先找最近一次仍答错的项目，按出错次数选出优先复练项。没有待复练项时，根据刚完成的练习安排相应实验、题目、招式或下一关。

- 课程、术语和招式分别统计。每题首次作答只计一次，重试更新累计次数和最近结果。实验只保存已完成的项目。
- 浏览器本地的 `arl.learning.v1` 保存各项计数、首答及最近结果、实验完成状态、最近一项编号、每日学习记录与复习安排。原六关、八境存档继续用于判断解锁与通关。清空手记明细会重置每日记录和复习计划，保留通关进度和已获道印。重置六关会清除六关答题与课内实验，清空八境会清除相应的对战明细。
- [journal.js](src/academy/journal.js) 定义主题和推荐顺序，[labCatalog.js](src/academy/labCatalog.js) 列出实验目标。在 `site` 下运行 `node check-learning.mjs`、`node check-clock.mjs` 和 `node check-cultivation.mjs` 可验证存档、跨日统计和推荐，无需启动服务器。

## 一条主线看八境

[知识目录](https://njuyaolinxia-design.github.io/ai-infra-wendao/map/)按上课顺序列出每一境的目标、练习清单、独立验收和下一境会用到的记录。点开「看训练流程」，可以换一条测试或模拟回信重发，观察四份补丁怎样影响训练。已有目标可用「查先修」生成一条去重的学习路线，逐项自测。编号仍对应原有的 22 个知识模块。

- 主线共 64 项，分别是 6 盏入门灯、17 个实验、22 道情境自测、11 项实操验收和 8 次突破考核。每个成果只计一次。选读文章和查看答案不加分，地图自测按最近一次回答计入进度。
- [修炼手记](https://njuyaolinxia-design.github.io/ai-infra-wendao/progress/)按主题安排每日三课与到期复习。知识自测可完成今日「知」，并进入错题、订正和复习队列。原有 92 项主题进度、课程题首答正确率与主线进度分别统计。清空手记会删除知识自测记录。
- 维护入口为 `src/academy/curriculum.js`，依赖来自 `domains.js`，每道题与逐项反馈在 `moduleQuiz.js`。本地运行 `node check-curriculum.mjs`、`node check-module-quiz.mjs` 和 `node check-module-learning.mjs` 可验证整条路线。

## AI Infra 江湖 · 八境历练

[八境总图](https://njuyaolinxia-design.github.io/ai-infra-wendao/)收录 26 招。点地名进入课程，在第三步「闯关自测」挑战灵兽。战斗首胜获得法宝，突破考核全对获得道印。各项成绩互相独立。

| 地点 | 动手过招 | 能带到下一境的法宝 |
| --- | --- | --- |
| [问津渡](https://njuyaolinxia-design.github.io/ai-infra-wendao/?realm=ferry) · 3 招 | 掌舵、读记录、区分动作与反馈 | 观水印帮你在百工坊找到排队的补丁 |
| [百工坊](https://njuyaolinxia-design.github.io/ai-infra-wendao/?realm=mill) · 3 招 | 调节水车，消除积压 | 疏流印帮你在赤炉山算清每单占用的空间 |
| [赤炉山](https://njuyaolinxia-design.github.io/ai-infra-wendao/?realm=kiln) · 3 招 | 调节并发，观察多存一个词元怎样挤占显存，再回收空闲缓存页接新单 | 量炉印能在云枢关标出模型就绪时刻和版本差 |
| [云枢关](https://njuyaolinxia-design.github.io/ai-infra-wendao/?realm=gate) · 3 招 | 拨动时钟，检查生成回执，挑出训练时仍可用的两份答卷 | 验令印能在明镜湖核对原卷与判题版本 |
| [明镜湖](https://njuyaolinxia-design.github.io/ai-infra-wendao/?realm=lake) · 3 招 | 找出超时被误记的零分，重评原卷，重算每份成绩与均值的差 | 明辨印能在竹隐林定位外部原账和缺失回执 |
| [竹隐林](https://njuyaolinxia-design.github.io/ai-infra-wendao/?realm=bamboo) · 3 招 | 重建沙箱后核对外部记录，逐单决定复用结果、隔离或重试 | 查账印能在归档塔核对两本账，也能在问道峰补全记录 |
| [归档塔](https://njuyaolinxia-design.github.io/ai-infra-wendao/?realm=tower) · 4 招 | 从提交记录推断中断后应重跑哪些任务 | 复卷印帮你在问道峰核对实验条件和回滚记录 |
| [问道峰](https://njuyaolinxia-design.github.io/ai-infra-wendao/?realm=peak) · 4 招 | 剔除过期回答，调并发，做三组同题对照，交出复验卷 | 求证印能帮你回问津渡追查每一桨的凭据 |

问道峰通关后可下载《ai-infra-wendao-模拟复验卷.txt》。卷中保留三组原始记录、有效吞吐的计算方法和调回原并发数的条件。数据来自固定教学模拟，真机性能和训练效果还需另行验证。

**破盾、集星与法宝。** 答对一招就击破一层护盾。每招在本轮第一次判定就答对，可得一颗星，最多 26 颗。答错能原地重试，通关后还可重新挑战补星。每境首胜收一枚法印并开启该境突破考核。法宝可跨境使用，例如复卷印能在赤炉山帮你回收已结束请求的缓存。没有法宝也能过关。

### 御剑巡境

[八境地图](https://njuyaolinxia-design.github.io/ai-infra-wendao/)默认俯瞰全景，在支持 WebGL 2 的设备上点「自由御剑」进入巡境。在问津渡飞近引路锦鲤，就能开始第一招。每收一枚法印，身边会多一颗星光。

- 电脑用 WASD 或方向键移动，按住画面横拖转向。手机用左下角摇杆移动，在场景里横划转向。点按地面也能移动。
- 点「寻兽」自动飞向当前灵兽，再点一次或按 Esc 取消。返回地图会停在原处，点「迎战」可立即重试，飞远再靠近也能再战。
- 左上角「俯瞰八境」可直接选境。想看风景就选「自动巡游」，选「自由御剑」继续操控角色。右上角可以切换晨岚、晚霞、月夜，默认随已破招数渐变。
- 载入期间水墨图即可选关。设备不支持 WebGL 2 时自动保留水墨图，也可手动切换。两种视图共用学习进度。飞行位置只在当前页面往返战斗时保留，刷新后会从所选区域的出发点开始。

**存档。** 每破一招就保存到当前浏览器的 `arl.world.v1`。老玩家保留已通过的招式、法印和境界。旧版已过两招的区域可从第三招继续，新增招式和星星留给自己挑战。重玩不会扣星，也不会重复发印。八境存档第 3 版还保存每境考核次数、最佳成绩和旧版境界下限。在法宝囊清空八境存档会保留书院六关的印谱与行舟泊位。清除站点数据会删除本浏览器的全部学习进度。

关卡与课程的对应关系见 [regions.js](src/academy/world/regions.js)，旧存档的读取规则见 [progress.js](src/academy/world/progress.js)。在 `site` 下运行 `node check-world.mjs` 可验证御剑移动、遇敌、跨岛、战后回位、26 招判定、课程覆盖和存档行为，无需构建或启动浏览器。

## 本地预览

站点名、GitHub 仓库和 Pages 路径由 [brand.cjs](brand.cjs) 定义。新内容优先使用站内相对路径和 Docusaurus 的 `Link` 或 `useBaseUrl`。保持本地存储的键名和关卡编号稳定，便于老读者继续学习。

准备 Node.js 22、npm 和 Python 3.10+，从仓库根目录运行下面三行。

```bash
cd site
npm ci
npm run start
```

打开终端打印的本地网址，保留 `/ai-infra-wendao/` 前缀。站内讲解、实验与答题无需模型服务、GPU、云沙箱账号或登录。外部论文、源码与教程里的可选实操有各自的网络和环境要求。

## 对照实验与代码

在[系统实战](https://njuyaolinxia-design.github.io/ai-infra-wendao/systems/)选一节，先做实验，再点脚本名核对默认情形。第 01 节把模型和工具写的内容分开，第 04 节比较给生成或训练加卡能省几秒，第 05 节用执行端回执核对权重版本。三节的交互组件在 `src/academy/SystemLabs.jsx`，时间线与发布规则在 `src/academy/SystemLabsModel.js`。

在 `site/` 下用 Python 3.10 以上版本运行工程进阶的实验。第 02 章比较扩卡前后的单卡显存和通信量，第 03 章观察两种组批方式怎样分配和回收缓存页。所有数字来自简化模型，不能直接用来预测硬件性能。

```bash
python3 static/labs/parallel.py
python3 static/labs/parallel.py --cards 16
python3 static/labs/inference.py
python3 static/labs/inference.py --block 3 --pages 2
npm run check:labs
```

## 课程和实验的边界

| 关卡 | 可以动手试什么 | 看懂什么才算学会 |
| --- | --- | --- |
| [问津渡](https://njuyaolinxia-design.github.io/ai-infra-wendao/journey/1/) | 在直行与绕行之间切换，翻开三张记录 | 把观察、动作和奖励分别说出来 |
| [回澜溪](https://njuyaolinxia-design.github.io/ai-infra-wendao/journey/2/) | 认船号，认第几趟，给出发和到岸消息配对 | 知道一批记录可能只有半趟航程 |
| [听雨亭](https://njuyaolinxia-design.github.io/ai-infra-wendao/journey/3/) | 比较只记分和更新估值 | 指出哪一次操作改变了选路依据 |
| [照影桥](https://njuyaolinxia-design.github.io/ai-infra-wendao/journey/4/) | 走两趟，拖动折扣滑块 | 解释第一步得零分时怎样学到未来收益 |
| [藏卷阁](https://njuyaolinxia-design.github.io/ai-infra-wendao/journey/5/) | 切换四份答卷中一份缺分时的处理规则 | 解释一份答卷如何影响另外三份 |
| [望山台](https://njuyaolinxia-design.github.io/ai-infra-wendao/journey/6/) | 补回失联船只的结果 | 分清总尝试次数、已判定次数和判定覆盖率 |

这些实验在浏览器中使用教学数据。第三、四关更新小型动作估值表，第五关只算个人得分减去组内均值，省略 GRPO 的归一化、损失和梯度。第六关比较统计口径。要验证真实训练效果，需要额外的模型、测试集和可复现实验。

入门六课提供更详细的讲解和例子。看完讲解再做实验，每课答对两题就点灯收印。在「我的印谱」里点朱印可以做一道新题，翻看答案，或去对应的系统实战课。

成绩和阅读书签只保存在当前浏览器，支持同源标签页同步和旧成绩。清除站点数据会重置记录。浏览器限制存储时仍可学习，刷新后进度可能丢失。

首次进入首页会先展示指南，选择从问津渡开始或自由探索后，浏览器记住选择（`arl.intro.v2`）。顶栏的问号可以重新打开指南。已有课程链接直接进课。想看江上书院的六处旧景，在总图下方展开「找课程与工具」，选择「3D 行舟赏景」。

主动进入「自由漫游」后可拖动环顾、滚轮或双指缩放、点关卡行舟。键盘支持方向键、加减号、0 复原视角、Esc 退出。交互实验和答题需要启用 JavaScript。

### 三维行舟与学习进度

行舟场景的「随进度」按十二道题的答对数推进天色。同一关答对两题才会点灯，重复答题不会多计。八境总图按破招数推进天色。

点站牌或开启「沿江巡游」会暂时按沿途位置预览晨雾、晴岚、碧空、晚霞、暮色、月夜，返程时倒放。选回「随进度」就能回到自己的泊位和天色。手动选定晨雾、晚霞或月夜后，行舟也会保持该时辰。预览不会修改答题记录。

点「船夫特写」可近看撑篙，用复原视角键或数字 0 返回。「沿江巡游」每 8 秒驶向相邻一站，至两端折返。手动操作会停在所选站点，页面隐藏时暂停计时。

`src/academy/riverBanks.js` 分河段复用四种植被和山石网格，`riverPath.js` 控制机位与时辰。`puntsman.js` 的船夫和 `riverLife.js` 的白鹤、花瓣在网页里逐帧计算，随船体和河岸一起参与倒影。Blender 工程里只有静态模型。

靠岸看细节时，`riverSurface.js` 在浏览器里按折角柔化曲面，保留衣领和船舷的接缝。`riverShore.js` 生成水线石滩和楼阁基岩，`riverFoliage.js` 把松针、花瓣绘在弯曲的小枝片上。`riverShade.js` 单独为船体和人物生成动态阴影。这些细节不需要额外下载模型或贴图。

`riverCull.js` 会同时检查主镜头和倒影视野，保留只能在水中看见的景物。窄屏、触摸设备或低内存设备会使用较小的叶片贴图和阴影图，倒影使用低精度的岩石。镜头停稳时可隔帧更新倒影。`riverQuality.js` 限制绘制像素数，连续超时后还会降低分辨率。可运行 `npm run build` 和 `npm run check` 检查模型、裁剪、像素预算和运镜。

### 山水、云雾与运镜

行舟从泊位直接起步。选关时按镜头到桥洞的距离提前降低视角。连续改选会接着当前的高度过渡。

- `src/academy/riverInk.js` 将笔触、纸色和不同尺度的噪声收进一张 256 × 256 纹理。山石使用相邻顶点的平均颜色柔化切面，近岸保留皴纹，远山随距离淡入雾色。
- `src/academy/riverClouds.js` 用椭球限定流云的范围。根据视线穿过椭球的长度和内部纹理计算浓淡，水中的倒影与正景共用同一组云。它是实时近似，未做逐像素的完整体积光照模拟。
- `src/academy/voyage.js` 在回澜溪上方安放峰顶楼阁与悬桥。楼阁复用双层建筑，悬桥和基座由网页生成。调试时从问津渡出发，穿过回澜溪，再从照影桥下驶向藏卷阁。核对屋檐、悬桥和标牌的相对位置。
- `npm run check` 覆盖六段开场、30 条站间航线、桥洞净空、竖屏屋檐范围以及纹理复用。改动着色器后还需在 WebGL 2 浏览器中复查晨雾、晚霞、月夜和返回地图的操作。

### 用 Blender 重建行舟模型

红篷船、月窗水榭、双层楼阁、三层藏书楼、照影桥、迎客松、桃树、峰林和苔石共用一份压缩的 glTF 文件。进入三维场景后才加载，省流模式、缺少解压能力或下载失败时保留轻量几何。水墨地图和课程正文不依赖模型。常规站点构建直接使用仓库中的成品，无需安装 Blender。

要修改模型，从 `site/` 目录在独立进程执行以下命令。脚本会初始化空场景，重新生成模型并覆盖导出文件。不要在有未保存工程的 Blender 会话中执行。

```bash
blender --background --factory-startup --python-exit-code 1 --python tools/ink/build_models.py
```

也可在 Python 3.11 的虚拟环境里安装 `bpy==4.5.3` 和 `numpy<2`，执行 `python tools/ink/build_models.py`。模型设计分别在 `tools/ink/ferry.py`、`architecture.py`、`bridge.py`、`grove.py`，共用的几何、顶点色与遮蔽计算在 `workshop.py`。设计坐标沿用网页的 Y 轴向上，生成场景时转为 Blender 的 Z 轴向上。

可编辑工程和原始 GLB 在 `tools/ink/build/`。网页读取 `src/academy/academy.glb.gz`，只提交压缩文件和源脚本。运行 `npm run build && npm run check` 会解压构建产物、检查九个网格、下载体积、过桥机位和时辰映射。手动复查时依次停靠问津渡、照影桥、藏卷阁，再打开和关闭自由漫游，核对船、栏杆、灯笼与水面倒影。

## 维护内容

- `src/academy/lessons.js` 存放六关场景、关联模块和题目。每题有三个选项，各自附反馈。`correct` 从 0 开始计数。改题时同步核对选项顺序、正确答案和反馈。
- `src/academy/basics.js` 与 `reliability.js` 存放六关讲解、算例和延伸阅读，`systems.js` 是系统实战正文，`path.js` 管理跨课导航。修改配套课程时同步核对 `src/pages/library.jsx`。
- `src/academy/simulate.js` 包含选路、二选一策略优化、排队三个模拟器。二选一例子已知两个答案的奖励，直接对期望得分求梯度。选路示例和 `static/labs/crossing.py` 采用相同更新顺序。队列按秒入队、过滤过期、先进先出取样、有训练才发布，始终满足到达量等于已训练量、拒收量与剩余量之和。
- `src/academy/Experiments.jsx` 与 `Experiments.css` 负责实验。课程编号对应实验顺序、关卡路径和 `common.jsx` 中的本地进度。若调整编号或题量，需同时处理已有进度的兼容性、场景图和构建检查。
- `src/academy/domains.js` 对应[知识地图原稿](../references/RL_INFRA_ROADMAP.md)。模块编号用于前置关系和跨页引用。站内链接填写 `/docs/…/` 等路径，交给 Docusaurus 的 Link 添加站点前缀。引用外部资料时保留来源或版本。
- [术语词典](https://njuyaolinxia-design.github.io/ai-infra-wendao/glossary/)和正文气泡共用 `src/academy/glossary.js`。悬停、键盘聚焦或点按虚线词可查看释义，按 Esc 或点按空白处关闭。
- `src/academy/tracks.js` 把显存预备课与 11 节工程课映射到 22 个知识模块，同时提供术语搜索。正文见 `docs/advanced/`。进阶估算工具用 `budget.js` 中的显式单位与假设。
- `static/labs/system01.py` 至 `system06.py` 由 Webpack 直接读成课内代码，运行输出用单独一行 `# 运行输出` 分隔。改动后执行 `python3 check-labs.py`，核对真实结果。脚本需要 Python 3.10 或以上。综合实验的 `run_pairs.sh check` 在指定版本的 verl 仓库执行，GPU 操作不随站点构建运行。
- `src/academy/world/MountainStage.jsx` 负责总图、视角与选境，`src/academy/room/RealmRoom.jsx` 组织四步课程。`landscape.js` 管理行舟赏景的三维场景加载、暂停和释放。
- `src/academy/progress.js` 读取旧成绩并管理书签。`RiverLights.jsx` 绘制水墨地图的雾、灯、船和通关反馈的六盏灯。`common.jsx` 包含印谱复习题，题目顺序与六关一致。
- `src/academy/BoatTour.jsx` 管理主动进入的全屏漫游，`voyage.js` 绘制三维河谷。修改场景后，检查反复开关游览窗口是否释放渲染资源。
- `static/img/` 包含首页山水图、六关场景图和书法字体。更新字体时一起核对 [Ma Shan Zheng 字体许可](static/img/MaShanZheng-OFL.txt) 和标题用字。
- 教程放在 `docs/`，阅读顺序由 `sidebars.js` 管理。更新上游版本时在 `docs/changes/history.md` 记录依据和验证范围。恢复实验的参考实现是[labs 下的对照脚本](../labs/compare_verl_recovery.py)，更新前先核对所有交卷组合。
- 个人博客放在 `blog/YYYY-MM-DD-slug.md`。参考第一篇的标题、作者、标签和摘要分界符，保留已有文章的固定链接。

## 发布前检查

在 `site/` 中执行以下命令，先生成静态站并检查，再用本地静态服务器预览。

```bash
npm run build && npm run check
npm run serve
```

`check-build.mjs` 检查讲解、算例、引用与题库结构、模拟器输出和守恒关系、知识目录依赖、站内链接、静态资源、页面正文、项目入口和订阅源。`check-runtime.mjs` 用 jsdom 在离线环境加载构建产物并运行脚本，验证地图预览、印谱、滚轮、分组导航、目录高亮依赖、代码差异着色、文档跳转与计算器。自定义主导航必须保留 `.navbar`，Docusaurus 会读取其高度。`check-progress.mjs` 连续模拟答题、重载、复习和清空，并验证禁用存储时的行为。布局与 WebGL 仍需在浏览器检查。

1. 在手机窄屏和桌面端打开首页、六课目录、系统实战、视频与教材、知识目录与框架实践。确认鼠标、触屏和键盘都能进入课程。
2. 每关操作一次实验并重置，先选错再答对。刷新页面核对进度，在测试用浏览器里确认取消清空和确认清空两种结果。
3. 按默认参数运行选路实验，六趟后应改走远岸。对照评分器颠倒前后的正确率，并检查队列实验中版本差限制是否改变了拒收数。
4. 检查减少动态效果、WebGL 不可用和浏览器限制存储时的阅读体验。访问旧教程、恢复实验和博客深链接。

主分支的 `site/**` 或 [Pages 工作流](../.github/workflows/pages.yml) 更新后，GitHub Actions 会构建、检查并发布 `site/build/`。PR 只做构建检查。发布异常时，先在 Actions 的「Publish learning site」查看失败步骤，修复后重新运行。若已发布内容有误，可回退相关变更并重新构建。

## 图像和字体

首页使用八境山水图。六关插画以一张精灵图加载，题字取自 [Ma Shan Zheng](https://github.com/google/fonts/tree/main/ofl/mashanzheng)，使用 Google Fonts 提供的字形子集并随站分发 [SIL 开放字体许可证](static/img/MaShanZheng-OFL.txt)。首页按需载入 Three.js，漫游中的船、河道、山石与亭阁均由程序建模。
