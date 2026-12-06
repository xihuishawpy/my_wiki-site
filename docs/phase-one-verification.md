# 阶段一验收报告

日期：2026-12-06。工作区：`/Users/shaw/orca/workspaces/my_wiki-site/wiki-visual-redesign`。分支：`xihuishawpy/wiki-visual-redesign`。

## 实现范围

已将 Quartz 源码、默认文档、配置与旧预览部署工作流替换为 Next.js 16 App Router + Fumadocs 16。保留 `content/` 原有导出结构，新增统一三栏布局、首页动态聚合、分类/标签/Library 索引、文章元信息、双链预览、反向链接、可缩放平移的局部/全局图谱、移动端抽屉和专注模式。

四主题使用高保真预览的完整 CSS tokens：`nocturne`、`folio`、`swiss`、`garden`，包含公开/私有身份色与亮/暗色。公开站与私有站首次访问均为墨夜书匣暗色；内联 head 脚本恢复独立保存的主题和亮暗偏好。中文使用系统字体，不下载中文字体包。

Obsidian 管线支持最短路径双链、别名、标题/块锚点、图片与笔记嵌入、折叠 Callout、标记高亮、注释、GFM 表格/任务列表、KaTeX、Shiki 和按需加载的 Mermaid。标题中的编号拆为独立徽章，页面只有一个 H1。文章和别名通过 `generateStaticParams` 构建期预渲染；Fumadocs 索引使用静态端点与浏览器本地查询。

双站共用发布白名单。私有站通过 `proxy.ts` 拦截全部路径，SHA-256 固定长度后 `timingSafeEqual` 比较 Basic token，缺失 token fail-closed。附件从受保护路由读取，不复制 vault 到 public。环境变量与阶段二检查清单详见根目录 `README.md`。

## 自动化验证

- `npm test`：18/18 通过，涵盖最短路径/相对路径/别名/块锚点、frontmatter/编号/H1 去重、公开与私有过滤、附件白名单、Obsidian 渲染、代码中的字面注释、TOC、中文标题/编号/标签/正文搜索、鉴权边界。
- 私有样例测试在操作系统临时目录创建独立 content：Work Hub、Todo、多层中文/空格目录、SVG/文本附件、draft、AGENTS、instructions 和别名；测试结束自动清理，没有触碰仓库 content。
- `npx tsc --noEmit`：通过。
- 公开与私有模式分别清理 `.next/` 后 `npm run build`：通过，各生成 58 个静态条目（当前仓库 43 个内容页面，其余为分类/标签/元数据等）。文章为 SSG，搜索/RSS/sitemap 为静态，Proxy 与附件保留标准 Next.js 服务能力。
- `npm audit --omit=dev`：0 个已知漏洞。
- 格式检查与 `git diff --check`：通过。

## 真实 Chrome 验收

`npm run start` 的生产服务接受 Playwright 驱动的本机 Google Chrome 实测；并非仅运行开发服务器或检查静态截图。

公开站：全部 43 个内容 URL 返回 200；首页唯一 H1、N003/N010/S009、Library、产品标签页、四主题切换/刷新持久化/亮暗切换、⌘K 中文检索/Enter 跳转、反链、双链悬浮预览、图谱展开/缩放、阅读模式、Mermaid、375px 无水平溢出/抽屉/导航均通过，未捕获 JavaScript 页面异常。

Callout 当前真实导出中没有样例，因此测试在已加载生产页面的主栏中插入同一 Markdown 管线生成的内存样例，覆盖四主题、note/tip/warning、折叠切换、高亮、公式与任务列表；未添加生产测试路由或修改 content。

私有站：真实 HTTP 请求覆盖首页、Library、搜索、robots/RSS/sitemap、实际 Next.js JS chunk、RSC 请求与附件入口；匿名/错误密码/缺少环境 token 均 401 + challenge + no-store + noindex；正确凭据放行并保留 no-store/noindex。真实浏览器确认私有身份、默认墨夜暗色、中文/编号搜索，并逐一核对四主题在亮暗模式下的 8 个私有强调色。

## 截图绝对路径

- `/Users/shaw/orca/designs/wiki-fumadocs-verify/callouts-folio.png`
- `/Users/shaw/orca/designs/wiki-fumadocs-verify/callouts-garden.png`
- `/Users/shaw/orca/designs/wiki-fumadocs-verify/callouts-nocturne.png`
- `/Users/shaw/orca/designs/wiki-fumadocs-verify/callouts-swiss.png`
- `/Users/shaw/orca/designs/wiki-fumadocs-verify/graph-global.png`
- `/Users/shaw/orca/designs/wiki-fumadocs-verify/home-folio.png`
- `/Users/shaw/orca/designs/wiki-fumadocs-verify/home-garden.png`
- `/Users/shaw/orca/designs/wiki-fumadocs-verify/home-nocturne.png`
- `/Users/shaw/orca/designs/wiki-fumadocs-verify/home-swiss.png`
- `/Users/shaw/orca/designs/wiki-fumadocs-verify/library.png`
- `/Users/shaw/orca/designs/wiki-fumadocs-verify/mermaid.png`
- `/Users/shaw/orca/designs/wiki-fumadocs-verify/mobile-drawer.png`
- `/Users/shaw/orca/designs/wiki-fumadocs-verify/mobile-nocturne.png`
- `/Users/shaw/orca/designs/wiki-fumadocs-verify/mobile-note.png`
- `/Users/shaw/orca/designs/wiki-fumadocs-verify/note-n010.png`
- `/Users/shaw/orca/designs/wiki-fumadocs-verify/note-nocturne.png`
- `/Users/shaw/orca/designs/wiki-fumadocs-verify/private-home-nocturne.png`
- `/Users/shaw/orca/designs/wiki-fumadocs-verify/search-chinese.png`
- `/Users/shaw/orca/designs/wiki-fumadocs-verify/source-nocturne.png`
- `/Users/shaw/orca/designs/wiki-fumadocs-verify/tag-products.png`

机器结果和构建日志位于同一截图目录：`browser-results.json`、`private-results.json`、`build-public.log`、`build-private.log`。

## 已知边界与下一步

1. 当前工作区仅有公开导出笔记，未访问或修改 `/Users/shaw/Documents/my_wiki` 与 `/Users/shaw/Documents/my_wiki-work-site`；真实私有库规模、附件种类与同步链路需要阶段二在私有 Preview 上复核，当前已用隔离样例覆盖底座能力。
2. 来源文章保留原站图片地址，采用懒加载；外站图片的可达性依赖原站，本地正文不依赖图片请求完成。未下载或改写用户原始 Markdown。
3. 本阶段只创建本地提交，不 push，不修改生产 main，不创建 Vercel 生产部署。实际 Vercel Proxy/CDN/域名行为仍需阶段二 Preview 验收。
4. 阶段二按 README 的九项清单执行：同步同一前端到公开与私有仓库的独立分支，保留各自内容导出；设置两个 Vercel Project 的 Next.js preset 与环境变量；私有 Preview/Production 均配置 secret；先验证所有匿名入口 401 与公开过滤，再审核 Preview、合并及绑定生产域名，保留回滚点。
