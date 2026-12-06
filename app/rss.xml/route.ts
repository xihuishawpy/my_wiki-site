import { getNotes } from "@/lib/content"
import { siteMode, siteTitle, siteUrl } from "@/lib/config"
export const dynamic = "force-static"
const xml = (s: string) =>
  s.replace(
    /[<>&"']/g,
    (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;" })[c]!,
  )
export function GET() {
  const items =
    siteMode === "private"
      ? []
      : getNotes()
          .filter((n) => n.group === "Notes")
          .sort((a, b) => b.updated.localeCompare(a.updated))
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>${xml(siteTitle)}</title><link>${xml(siteUrl)}</link><description>持续生长的知识笔记</description>${items.map((n) => `<item><title>${xml(n.title)}</title><link>${xml(new URL(n.url, siteUrl).href)}</link><guid>${xml(new URL(n.url, siteUrl).href)}</guid><description>${xml(n.excerpt)}</description></item>`).join("")}</channel></rss>`,
    { headers: { "Content-Type": "application/rss+xml;charset=utf-8" } },
  )
}
