import fs from "node:fs"
import path from "node:path"
import matter from "gray-matter"
import GithubSlugger, { slug as headingSlug } from "github-slugger"
import { siteMode } from "./config"

export type Mode = "public" | "private"
export type Note = {
  slug: string
  url: string
  title: string
  number: string
  group: string
  tags: string[]
  aliases: string[]
  created: string
  updated: string
  type: string
  sourceType: string
  author: string
  sourceUrl: string
  body: string
  excerpt: string
  links: string[]
}
export type NoteSummary = Omit<Note, "body">
export const contentRoot = path.join(process.cwd(), "content")
export function excluded(file: string) {
  return file
    .split("/")
    .some(
      (p) =>
        p.toLowerCase() === "instructions" || p.toLowerCase() === "agents.md" || p.startsWith("."),
    )
}
export function isPublished(file: string, data: Record<string, unknown>, mode: Mode) {
  if (excluded(file)) return false
  if (mode === "private") return data.draft !== true
  return data.publish === true && !/^(Work\/|Todo\.md$|Work Hub\.md$)/i.test(file)
}
export function normalizeSlug(value: string) {
  return value
    .replace(/\\/g, "/")
    .replace(/^\/+|\/+$/g, "")
    .replace(/\.md$/i, "")
    .replace(/ /g, "-")
}
export function noteUrl(slug: string) {
  return slug === "index" ? "/" : "/" + slug.split("/").map(encodeURIComponent).join("/")
}
const list = (value: unknown): string[] =>
  (Array.isArray(value) ? value : value ? [value] : []).map(String)
const date = (value: unknown) =>
  value instanceof Date ? value.toISOString().slice(0, 10) : value ? String(value).slice(0, 10) : ""
export function parseNote(file: string, raw: string): Note {
  const { data, content } = matter(raw)
  const slug = normalizeSlug(file)
  const heading = content.match(/^# (.+)$/m)?.[1]
  const number = String(data["article-number"] || "")
  const rawTitle = String(data.title || heading || path.basename(file, ".md"))
  const title = number
    ? rawTitle.replace(new RegExp(`^(?:${number}\\s*[·:：—-]\\s*)+`), "")
    : rawTitle
  const body = content
    .replace(/^\s*# [^\n]+\n/, "")
    .replace(/(`+|~{3,})[\s\S]*?\1|%%[\s\S]*?%%/g, (match) => (match.startsWith("%%") ? "" : match))
  const excerpt =
    body
      .replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, target, alias) => alias || target)
      .replace(/[#>*`=\[\]]/g, "")
      .split("\n")
      .map((s) => s.trim())
      .find((s) => s.length > 35) || title
  return {
    slug,
    url: noteUrl(slug),
    title,
    number,
    group: file.split("/").length > 1 ? file.split("/")[0] : "Pages",
    tags: list(data.tags),
    aliases: list(data.aliases || data.alias),
    created: date(data.created),
    updated: date(data.updated || data.created),
    type: String(data.type || "note"),
    sourceType: String(data["source-type"] || ""),
    author: list(data.author).join("、"),
    sourceUrl: String(data.url || ""),
    body,
    excerpt: excerpt.slice(0, 220),
    links: [],
  }
}
export function resolveNote(target: string, from: string, notes: Note[]) {
  const raw = target.split("#")[0].split("|")[0]
  if (!raw) return notes.find((n) => n.slug === from)
  const clean = normalizeSlug(raw)
  const relative = normalizeSlug(
    path.posix.normalize(path.posix.join(path.posix.dirname(from), raw)),
  )
  return (
    notes.find((n) => n.slug === relative) ||
    notes.find((n) => n.slug === clean) ||
    notes.find((n) => n.slug.endsWith("/" + clean)) ||
    notes.find((n) => n.aliases.some((a) => normalizeSlug(a) === clean))
  )
}
export function fragment(target: string) {
  const anchor = target.split("#").slice(1).join("#")
  return anchor
    ? "#" + (anchor.startsWith("^") ? "block-" + anchor.slice(1) : headingSlug(anchor))
    : ""
}
export function walk(root: string, base = ""): string[] {
  if (!fs.existsSync(root)) return []
  return fs.readdirSync(path.join(root, base), { withFileTypes: true }).flatMap((entry) => {
    const file = base ? `${base}/${entry.name}` : entry.name
    if (excluded(file) || entry.isSymbolicLink()) return []
    return entry.isDirectory() ? walk(root, file) : [file]
  })
}
let cached: Note[] | undefined
export function getNotes(): Note[] {
  if (cached) return cached
  cached = walk(contentRoot)
    .filter((f) => f.endsWith(".md"))
    .flatMap((file) => {
      const raw = fs.readFileSync(path.join(contentRoot, file), "utf8")
      return isPublished(file, matter(raw).data, siteMode) ? [parseNote(file, raw)] : []
    })
  for (const note of cached) {
    const links = note.body.replace(/(`+|~{3,})[\s\S]*?\1/g, "")
    const wiki = [...links.matchAll(/!?\[\[([^\]]+)\]\]/g)].map((m) => m[1].split("|")[0])
    const markdown = [...links.matchAll(/\]\(([^ )]+)(?:\s+[^)]*)?\)/g)].map((m) => decodeURI(m[1]))
    note.links = [
      ...new Set(
        [...wiki, ...markdown]
          .map((t) => resolveNote(t, note.slug, cached!)?.slug)
          .filter((s): s is string => !!s && s !== note.slug),
      ),
    ]
  }
  return cached
}
export function summaries(notes = getNotes()): NoteSummary[] {
  return notes.map(({ body, ...note }) => note)
}
export function getTOC(body: string) {
  const slugger = new GithubSlugger()
  return [...body.replace(/```[\s\S]*?```/g, "").matchAll(/^(#{1,6})\s+(.+)$/gm)].map((m) => ({
    title: m[2],
    url: "#" + slugger.slug(m[2]),
    depth: m[1].length,
  }))
}
export function resolveAsset(target: string, from: string, files = walk(contentRoot)) {
  const clean = target.split("#")[0]
  const relative = path.posix.normalize(path.posix.join(path.posix.dirname(from), clean))
  return (
    files.find((f) => normalizeSlug(f) === normalizeSlug(relative)) ||
    files.find((f) => normalizeSlug(f) === normalizeSlug(clean.replace(/^\//, ""))) ||
    files.find((f) => f.endsWith("/" + clean))
  )
}
export function allowedAssets(
  notes = getNotes(),
  mode: Mode = siteMode,
  files = walk(contentRoot),
) {
  const attachments = files.filter((f) => !f.endsWith(".md") && !excluded(f))
  if (mode === "private") return attachments
  const used = new Set<string>()
  for (const note of notes) {
    const links = note.body.replace(/(`+|~{3,})[\s\S]*?\1/g, "")
    const refs = [
      ...links.matchAll(
        /!?\[\[([^\]|#]+)[^\]]*\]\]|\]\(([^ )]+)(?:\s+[^)]*)?\)|(?:src|href)=["']([^"']+)["']/g,
      ),
    ]
    for (const ref of refs) {
      const target = resolveAsset(decodeURI(ref[1] || ref[2] || ref[3]), note.slug, attachments)
      if (target && !/^Work\//i.test(target)) used.add(target)
    }
  }
  return [...used]
}
