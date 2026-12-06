import type { Metadata } from "next"
import Link from "next/link"
import { notFound, redirect } from "next/navigation"
import { getNotes, summaries, normalizeSlug, getTOC } from "@/lib/content"
import { renderMarkdown } from "@/lib/markdown"
import { siteMode } from "@/lib/config"
import { Catalog } from "@/components/catalog"
import { Graph } from "@/components/graph"
import { ArticleEnhancements } from "@/components/article-enhancements"
export const dynamicParams = false
export function generateStaticParams() {
  const notes = getNotes()
  const slugs = new Set([
    "",
    "Library",
    "Notes",
    "Sources",
    "tags",
    ...notes.map((n) => (n.slug === "index" ? "" : n.slug)),
    ...notes.flatMap((n) => n.aliases.map(normalizeSlug)),
    ...notes.flatMap((n) => n.tags.map((t) => "tags/" + t)),
  ])
  return [...slugs].map((s) => ({ slug: s ? s.split("/") : [] }))
}
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug?: string[] }>
}): Promise<Metadata> {
  const raw = await params
  const slug = (raw.slug || []).map(decodeURIComponent)
  const key = slug.join("/")
  const note = getNotes().find((n) => n.slug === (key || "index"))
  return {
    title: key ? note?.title || (key === "Library" ? "知识索引" : slug.at(-1)) : undefined,
    alternates: { canonical: key ? "/" + key.split("/").map(encodeURIComponent).join("/") : "/" },
  }
}
export default async function Page({ params }: { params: Promise<{ slug?: string[] }> }) {
  const raw = await params
  const slug = (raw.slug || []).map(decodeURIComponent)
  const key = slug.join("/")
  const notes = getNotes()
  const data = summaries(notes)
  const alias = notes.find((n) => n.aliases.some((a) => normalizeSlug(a) === key))
  if (
    alias &&
    !notes.some((n) => n.slug === key) &&
    !["Library", "Notes", "Sources", "tags"].includes(key)
  )
    redirect(alias.url)
  const home = !key
  const index = key === "Library" || key === "Notes" || key === "Sources" || slug[0] === "tags"
  const note = notes.find(
    (n) =>
      n.slug ===
      (home
        ? siteMode === "private" && notes.some((n) => n.slug === "Work-Hub")
          ? "Work-Hub"
          : "index"
        : key),
  )
  if (!home && !index && !note) notFound()
  const html = note ? await renderMarkdown(note, notes) : ""
  const backlinks = note ? data.filter((n) => n.links.includes(note.slug)) : []
  const toc = note && !home && !index ? getTOC(note.body) : []
  return (
    <>
      <main id="main" className="main-content">
        <div className="breadcrumb">
          <Link href="/">{siteMode === "private" ? "个人工作台" : "知识花园"}</Link>
          <span>/</span>
          <span>{home ? "概览" : index ? "知识索引" : note?.group}</span>
          {note?.number && (
            <>
              <span>/</span>
              <code>{note.number}</code>
            </>
          )}
        </div>
        {home ? (
          <>
            <section className="hero">
              <span className="eyebrow">
                {siteMode === "private" ? "PERSONAL WORKSPACE" : "A PERSONAL KNOWLEDGE GARDEN"}
              </span>
              <h1>{siteMode === "private" ? "书房已就绪。" : "让知识，彼此照亮。"}</h1>
              <p>
                {siteMode === "private"
                  ? "回到正在推进的工作，整理思考，连接下一步行动。"
                  : "记录值得留下的思考，连接散落的经验。\n在技术与人之间，构建自己的理解。"}
              </p>
              <div className="hero-bottom">
                <div className="stats">
                  <Link href="/Notes">
                    <b>{notes.filter((n) => n.group === "Notes").length}</b>
                    <span>知识笔记</span>
                  </Link>
                  <Link href="/Sources">
                    <b>{notes.filter((n) => n.group === "Sources").length}</b>
                    <span>来源摘录</span>
                  </Link>
                  <Link href="/tags">
                    <b>{new Set(notes.flatMap((n) => n.tags)).size}</b>
                    <span>知识主题</span>
                  </Link>
                </div>
                <span className="hero-mark">
                  知<br />识
                </span>
              </div>
            </section>
            {siteMode === "private" && (
              <div className="quick-links">
                {notes
                  .filter((n) => ["Work-Hub", "Todo"].includes(n.slug))
                  .map((n) => (
                    <Link key={n.slug} href={n.url}>
                      {n.title} ↗
                    </Link>
                  ))}
                <span>⌘ K 快速检索工作与笔记</span>
              </div>
            )}
            {html && (
              <div className="home-intro prose" dangerouslySetInnerHTML={{ __html: html }} />
            )}
            <Catalog notes={data} home />
          </>
        ) : index ? (
          <>
            <header className="page-heading">
              <span className="eyebrow">KNOWLEDGE COLLECTION</span>
              <h1>
                {slug[0] === "tags"
                  ? slug[1] || "主题索引"
                  : key === "Library"
                    ? "知识索引"
                    : key === "Notes"
                      ? "知识笔记"
                      : "来源与摘录"}
              </h1>
              <p>沿着主题、来源与双向链接，发现思考之间的联系。</p>
            </header>
            <Catalog
              key={key}
              notes={data}
              initialTag={slug[0] === "tags" ? slug[1] : undefined}
              initialGroup={["Notes", "Sources"].includes(key) ? key : ""}
            />
            {key === "Library" && html && (
              <details className="original-index">
                <summary>查看原始 Library 导读</summary>
                <div className="prose" dangerouslySetInnerHTML={{ __html: html }} />
              </details>
            )}
          </>
        ) : (
          note && (
            <article>
              <header className="article-header">
                <div className="article-kicker">
                  <span className={"number " + (note.group === "Sources" ? "source" : "")}>
                    {note.number || note.group}
                  </span>
                  <span>{note.type === "source" ? "SOURCE · 来源摘录" : "NOTE · 知识笔记"}</span>
                </div>
                <h1>{note.title}</h1>
                <div className="article-meta">
                  {note.created && <span>创建 {note.created}</span>}
                  {note.updated && <span>更新 {note.updated}</span>}
                  <span>{Math.max(1, Math.ceil(note.body.length / 650))} 分钟阅读</span>
                  {note.sourceType && <span>{note.sourceType}</span>}
                  {note.author && <span>{note.author}</span>}
                </div>
                <div className="article-tags">
                  {note.tags.map((t) => (
                    <Link key={t} href={"/tags/" + encodeURIComponent(t)}>
                      # {t}
                    </Link>
                  ))}
                </div>
                {note.sourceUrl && (
                  <a
                    className="source-link"
                    href={/^https?:\/\//.test(note.sourceUrl) ? note.sourceUrl : undefined}
                    target="_blank"
                    rel="noreferrer"
                  >
                    阅读原始来源 ↗
                  </a>
                )}
              </header>
              <div className="prose" dangerouslySetInnerHTML={{ __html: html }} />
              <section className="backlinks">
                <span className="eyebrow">CONNECTED THOUGHTS</span>
                <h2>
                  反向链接 <small>{backlinks.length}</small>
                </h2>
                {backlinks.length ? (
                  backlinks.map((n) => (
                    <Link key={n.slug} href={n.url}>
                      <code>{n.number || "↗"}</code>
                      <span>{n.title}</span>
                      <span>↗</span>
                    </Link>
                  ))
                ) : (
                  <p>尚无笔记链接到这里。新的连接会随着写作出现。</p>
                )}
              </section>
            </article>
          )
        )}
        <footer className="page-footer">
          <span>SHAW'S NOTES</span>
          <span>持续生长的个人知识库 · {siteMode === "private" ? "私有工作站" : "公开精选"}</span>
        </footer>
      </main>
      <aside className="right-rail">
        <div className="rail-label">{home ? "IN THIS GARDEN" : "ON THIS PAGE"}</div>
        {toc.length > 0 ? (
          <nav className="toc">
            {toc.map((t) => (
              <a href={t.url} key={t.url} style={{ paddingLeft: Math.max(0, t.depth - 2) * 12 }}>
                {t.title}
              </a>
            ))}
          </nav>
        ) : (
          <div className="margin-note">
            <span className="eyebrow">{home ? "关于这片花园" : "探索与连接"}</span>
            <p>
              不急于拥有答案，
              <br />
              先把值得追问的问题留下。
            </p>
            <Link href="/Library">从知识索引开始 →</Link>
          </div>
        )}
        <Graph notes={data} current={note?.slug || "index"} />
        <div className="rail-backlinks">
          <div className="rail-heading">
            {home ? "阅读路径" : "反向链接"} {!home && <span>{backlinks.length}</span>}
          </div>
          {(home ? data.filter((n) => n.group === "Notes").slice(0, 3) : backlinks.slice(0, 5)).map(
            (n) => (
              <Link key={n.slug} href={n.url}>
                <code>{n.number || "↗"}</code>
                {n.title}
              </Link>
            ),
          )}
          {!home && !backlinks.length && <p className="empty">暂无反向链接</p>}
        </div>
      </aside>
      <ArticleEnhancements notes={data} />
    </>
  )
}
