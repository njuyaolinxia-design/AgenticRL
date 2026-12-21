# Agentic RL 实验笔记

[中文站首页](https://njuyaolinxia-design.github.io/AgenticRL/) · [从零开始](https://njuyaolinxia-design.github.io/AgenticRL/docs/start/intro/) · [博客订阅](https://njuyaolinxia-design.github.io/AgenticRL/blog/rss.xml)

本站使用 Docusaurus。准备 Node.js 22，在仓库根目录运行下面三行启动本地预览。

```bash
cd site
npm ci
npm run start
```

- 教程写在 `docs/` 下，在 `sidebars.js` 中设置阅读顺序。新文章保留适用的源码提交和验证范围。
- 个人博客使用 `blog/YYYY-MM-DD-slug.md`，参考第一篇的标题、作者、标签和摘要分界符。首页选读在 `src/pages/index.jsx` 中维护。
- 发布前运行 `npm run build && npm run check`，检查课程正文、内部链接和订阅源。用 `npm run serve` 查看静态构建。
- 网站源码或 Pages 工作流在主分支更新时，GitHub Actions 构建检查后发布 `site/build/`。PR 只检查。若发布失败，查看 Actions 下的 Publish learning site，修复问题后重新运行。已发布的内容有误时，可回退该变更并重新构建。

恢复实验的参考实现位于仓库根目录 `compare_verl_recovery.py`。更新版本时重新核对所有交卷组合，再调整网页演示。网站构建不需要模型、GPU 或云沙箱账号。
