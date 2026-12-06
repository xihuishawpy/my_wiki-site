# Shaw 的笔记

Next.js App Router + Fumadocs 的同源双站知识库。直接读取现有 Obsidian 导出的 `content/`，不生成、改写或重命名笔记。默认视觉为「墨夜书匣」暗色，顶栏可即时切换纸墨期刊、瑞士索引、苔原花园，以及独立的亮暗色偏好。

## 本地运行

需要 Node.js 22+，推荐与 Vercel 一致的 Node.js 22。

```sh
npm ci
cp .env.example .env.local
npm run dev
```

生产验收：

```sh
npm test
npm run build
npx tsc --noEmit
npm run start -- --port 3100
# 另一个终端；使用本机 Google Chrome
npm run test:browser
```

浏览器脚本默认访问 `http://localhost:3100`，截图写入 `/Users/shaw/orca/designs/wiki-fumadocs-verify/`。可用 `VERIFY_URL`、`VERIFY_OUTPUT` 覆盖测试地址与输出位置。脚本验证实际发布页面；Callout 使用相同 Markdown 管线生成的内存 fixture 在浏览器中验收，不写入 `content/`。

私有模式生产验收脚本为 `npx tsx scripts/verify-private.ts`：先用 `NEXT_PUBLIC_SITE_MODE=private npm run build` 构建，再分别启动两个生产服务（3101 设置 `WORK_SITE_AUTH_TOKEN=dmVyaWZ5OmxvY2FsLW9ubHk=`，3102 不设置 token，两者都设置 private 模式）。该 token 仅对应脚本的本地测试凭据 `verify:local-only`，生产部署必须使用自己的 secret。执行后清理 `.next/` 并重新构建 public 模式；完整结果见 [阶段一验收报告](docs/phase-one-verification.md)。

## 架构

- `lib/content.ts`：读取 Markdown/frontmatter、构建发布白名单、最短路径双链解析、别名、附件白名单、反链关系和目录。
- `lib/markdown.ts`：unified/remark/rehype 管线；Obsidian 双链、标题/块锚点、图片与笔记嵌入、折叠 Callout、高亮、注释、GFM、KaTeX、Shiki；清理危险 HTML。Mermaid 客户端按需加载。
- `app/[[...slug]]/page.tsx`：首页、正文、Library、分类与标签统一入口；`generateStaticParams` 预渲染所有已发布页面和别名，未发布路径 404。
- `app/api/search/route.ts`：Fumadocs `createSearchAPI().staticGET` 构建期导出中文全文索引；浏览器 `useStaticSearch` 本地查询，无逐次搜索函数调用。
- `components/`：自定义统一三栏布局、Fumadocs RootProvider 与可键盘操作的搜索弹窗；图谱、悬浮预览、导航抽屉、阅读专注模式。
- `app/tokens.css`：直接转录已批准交互预览的 4 套完整设计变量，包含公开/私有、亮/暗色、字体栈、圆角和表面色阶。预览与文字规范略有色值差异时以高保真预览为准。
- `proxy.ts` / `lib/auth.ts`：Next.js 16 的 Proxy（原 Middleware），对全部路径执行私有站 Basic Auth。
- `app/assets/[...path]/route.ts`：受同一鉴权保护的附件访问，禁止目录穿越、隐藏目录和指令文件；不把整个 vault 复制到 `public/`。

中文使用系统字体栈，不下载四套中文字体。首屏内联脚本在绘制前读取 `wiki-preset` 与 `wiki-color`；未选择时固定 `nocturne` + `dark`。英文品牌字体采用参考栈与本地可用字体回退。

## 内容边界

| 模式             | 发布规则                                                                                                                                           |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `public`（默认） | 只含 `publish: true` 的 Markdown；硬排除 `Work/**`、根目录 `Todo.md`、`Work Hub.md`；全层级排除 `AGENTS.md`、`instructions/**`、隐藏路径与符号链接 |
| `private`        | 不要求 `publish`；排除 `draft: true`；同样全层级排除指令文件、隐藏路径与符号链接                                                                   |

公开附件只允许已发布笔记直接引用的非 Markdown 文件，并排除 `Work/**`。私有附件允许非隐藏、非指令路径的文件；Markdown 始终通过页面白名单访问。外链图片保留原地址并懒加载，可用性受原站影响。

`title: N003 · 标题` 被解析为独立编号与纯标题，页面只有一个 H1；正文首个 H1 与首页 `# Home` 在渲染时去重，磁盘源文件完全不变。相同名称的双链优先当前目录，再精确路径、最短后缀与别名；目录有重名时建议在 Obsidian 使用带目录链接。

私有首页优先使用 `Work Hub.md` 内容；存在时展示 Work Hub / Todo 快捷入口，否则使用 `index.md`。真实工作站内容在阶段二同步后才能验收，当前仓库仅有公开导出内容。

## 环境变量与 Vercel

| 变量                      | 用途                                                                                           |
| ------------------------- | ---------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SITE_MODE`   | `public` / `private`；同时在构建与运行环境设置，变更后必须重新构建                             |
| `NEXT_PUBLIC_SITE_TITLE`  | 品牌标题，默认 `Shaw 的笔记`                                                                   |
| `NEXT_PUBLIC_SITE_URL`    | 完整站点 URL，影响 canonical、RSS、sitemap                                                     |
| `NEXT_PUBLIC_REPO_URL`    | 可选仓库链接                                                                                   |
| `WORK_SITE_AUTH_TOKEN`    | 私有站服务端 secret；值为 `base64(username:password)`，不带 `Basic ` 前缀，与原 token 格式兼容 |
| `WORK_SITE_AUTH_REQUIRED` | 可选 `true`；即使 public 模式也要求鉴权                                                        |

不要使用 `NEXT_PUBLIC_` 前缀保存鉴权 token。私有模式无 token 时所有请求 401，含页面、RSC、`/_next/static/*`、搜索、RSS/sitemap 和附件。正确凭据也返回 `no-store` 与 `X-Robots-Tag: noindex, nofollow, noarchive`。挑战响应为 `WWW-Authenticate: Basic realm="My Wiki Work"`。比较前对两端值执行 SHA-256，再使用 Node `timingSafeEqual` 做固定长度比较。

`vercel.json` 采用标准 Next.js preset；无 `output: export`，不设置旧 Quartz 的输出目录。正文/索引/搜索/RSS/sitemap 是构建期静态产物；Proxy 与附件使用平台函数，适用 Vercel Hobby 的标准 Next.js 部署。具体资源限额仍以账户控制台为准。

## 阶段二部署检查清单

1. 先审核本阶段本地提交与截图；本阶段未 push，未改生产 `main`，未触碰两个 Documents vault/工作站仓库。
2. 在独立分支将同一套前端提交同步到 `my_wiki-site` 与 `my_wiki-work-site`；保留各自 `content/` 导出机制、仓库身份与部署绑定，确认同步工作流不重新覆盖旧 Quartz 配置。
3. 分别导入真实公开/私有内容，检查 `Work Hub.md`、`Todo.md`、多层 `Work/**`、图片/PDF/其他附件、别名和重名笔记；运行 `npm test`、类型检查与两次全新构建。不要把私有 `.next/` 构建产物复用到公开部署。
4. 两个 Vercel Project 都选择 Next.js，`npm ci` / `npm run build`，清除原 `public` Output Directory override，Node.js 22。不要启用静态导出。
5. 公开 Project 的 Preview/Production 都设置 public 模式与公开 URL；私有 Project 的 Preview/Production 都设置 private 模式、私有 URL、服务端 token，禁止使用公开项目环境覆盖私有预览。
6. 先部署 Preview。匿名访问私有首页、真实正文、`/api/search`、`/sitemap.xml`、`/rss.xml`、RSC、实际 JS/CSS 路径与工作附件必须全部 401；错误凭据同样 401。有效凭据应成功且保持 noindex/no-store；移除 token 验证 fail-closed。
7. 公开 Preview 的未发布、Work、Todo、AGENTS/instructions 页面及附件全部不可读取；静态搜索索引中不得出现私有标题/正文。检查公开 canonical/RSS/sitemap 域名正确。
8. 真实 Chrome / 移动端复核四套主题、持久化、中文搜索、双链锚点、嵌入、图谱、反链与抽屉；确认没有旧站 Service Worker/CDN 缓存。
9. 审核 Preview 后再合并与绑定生产域名；部署后重复第 6–8 项，并保留上一部署作为回滚点。

参考：[Next.js Proxy](https://nextjs.org/docs/app/getting-started/proxy)、[静态参数预渲染](https://nextjs.org/docs/app/api-reference/functions/generate-static-params)、[Fumadocs 静态搜索](https://www.fumadocs.dev/docs/headless/search/orama)。

## 跨语言 hydration 回归

目录中的中文标题显式使用 `zh-CN` 排序，避免 Node 的 en-US 默认语言与中文浏览器产生不同 DOM 顺序。启动生产服务后执行 `VERIFY_URL=http://localhost:3100 npm run test:hydration`；私有测试服务使用临时凭据 `verify:local-only`，同时设置 `VERIFY_PRIVATE=true`。该检查在 en-US 与 zh-CN 两个独立浏览器上下文中断言零页面异常。
