"use client"
import { useState } from "react"
import Link from "next/link"
import type { NoteSummary } from "@/lib/content"
export const topics = [
  "AI 与智能系统",
  "产品与设计",
  "领导与管理",
  "战略与竞争",
  "软件与基础设施",
  "个人效能",
]
export function Catalog({
  notes,
  home = false,
  initialTag = "",
  initialGroup = "",
}: {
  notes: NoteSummary[]
  home?: boolean
  initialTag?: string
  initialGroup?: string
}) {
  const [tag, setTag] = useState(initialTag)
  const [group, setGroup] = useState(initialGroup)
  const tags = [...new Set([...topics, ...notes.flatMap((n) => n.tags)])]
  const filtered = notes
    .filter(
      (n) =>
        ["Notes", "Sources", "Work"].includes(n.group) &&
        (!tag || n.tags.includes(tag)) &&
        (!group || n.group === group),
    )
    .sort((a, b) => b.updated.localeCompare(a.updated) || a.number.localeCompare(b.number))
  return (
    <section className="catalog">
      <div className="section-heading">
        <h2>{home ? "循着兴趣，走进知识" : "浏览知识库"}</h2>
        <span>{filtered.length} 篇记录</span>
      </div>
      <div className="tag-filters">
        <button className={!tag ? "selected" : ""} onClick={() => setTag("")}>
          全部主题
        </button>
        {tags.map((t) => (
          <button className={tag === t ? "selected" : ""} key={t} onClick={() => setTag(t)}>
            {t}
          </button>
        ))}
      </div>
      <div className="catalog-tabs">
        {[
          ["", "全部"],
          ["Notes", "知识笔记"],
          ["Sources", "来源摘录"],
          ...(notes.some((n) => n.group === "Work") ? [["Work", "工作空间"]] : []),
        ].map(([value, label]) => (
          <button
            key={value}
            className={group === value ? "selected" : ""}
            onClick={() => setGroup(value)}
          >
            {label}
          </button>
        ))}
        <span>{home ? "RECENTLY UPDATED" : "COLLECTION"}</span>
      </div>
      <div className="note-list">
        {filtered.slice(0, home ? 8 : undefined).map((n) => (
          <Link className="note-row" key={n.slug} href={n.url}>
            <span className={"number " + (n.group === "Sources" ? "source" : "")}>
              {n.number || "WORK"}
            </span>
            <div>
              <h3>{n.title}</h3>
              <p>{n.excerpt}</p>
              <div className="row-meta">
                <span>{n.tags[0]}</span>
                <time>{n.updated}</time>
                {n.group === "Sources" && <span>来源 · {n.sourceType || "阅读"}</span>}
              </div>
            </div>
            <span className="row-arrow">↗</span>
          </Link>
        ))}
      </div>
      {!filtered.length && <p className="empty">这个主题下暂时没有笔记。</p>}
      {home && (
        <Link className="all-link" href={tag ? "/tags/" + encodeURIComponent(tag) : "/Library"}>
          浏览完整知识索引 <span>→</span>
        </Link>
      )}
    </section>
  )
}
