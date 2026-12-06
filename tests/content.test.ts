import { test } from "node:test"
import assert from "node:assert/strict"
import {
  parseNote,
  isPublished,
  resolveNote,
  fragment,
  allowedAssets,
  getNotes,
  getTOC,
} from "../lib/content"
import { renderMarkdown } from "../lib/markdown"
const note = (file: string, body = "", extra = "") =>
  parseNote(file, `---\npublish: true\n${extra}\n---\n${body}`)
test("shortest path, qualified path, relative path, aliases and self anchors resolve deterministically", () => {
  const a = note("Notes/A.md", "", "aliases: [别名]")
  const b = note("Work/A.md")
  const c = note("Notes/B.md")
  const notes = [a, b, c]
  assert.equal(resolveNote("A", "Notes/B", notes), a)
  assert.equal(resolveNote("Work/A", "Notes/B", notes), b)
  assert.equal(resolveNote("../Work/A.md", "Notes/B", notes), b)
  assert.equal(resolveNote("别名|展示名", "Sources/Z", notes), a)
  assert.equal(resolveNote("#标题", "Notes/B", notes), c)
  assert.equal(resolveNote("missing", "Notes/B", notes), undefined)
  assert.equal(fragment("A#中文 标题"), "#中文-标题")
  assert.equal(fragment("A#^my-block"), "#block-my-block")
})
test("frontmatter title and body never duplicate article number or H1", () => {
  const n = note(
    "Notes/A.md",
    "# N003 · 中文标题\n\n正文",
    "title: N003 · 中文标题\narticle-number: N003\ntags: [AI, 产品]\ncreated: 2026-08-21\nauthor: [甲, 乙]",
  )
  assert.equal(n.title, "中文标题")
  assert.equal(n.number, "N003")
  assert.equal(n.body.trim(), "正文")
  assert.equal(n.created, "2026-08-21")
  assert.equal(n.author, "甲、乙")
  assert.deepEqual(n.tags, ["AI", "产品"])
  assert.equal(note("index.md", "# Home\n\n内容").body.trim(), "内容")
})
test("public requires explicit boolean publish and excludes private paths; private rejects draft and instructions at every depth", () => {
  for (const file of [
    "Work/secret.md",
    "Todo.md",
    "Work Hub.md",
    "AGENTS.md",
    "Notes/AGENTS.md",
    "instructions/a.md",
    "Work/instructions/a.md",
  ])
    assert.equal(isPublished(file, { publish: true }, "public"), false, file)
  for (const data of [{}, { publish: false }, { publish: "true" }])
    assert.equal(isPublished("Notes/a.md", data, "public"), false)
  assert.equal(isPublished("Notes/a.md", { publish: true }, "public"), true)
  assert.equal(isPublished("Work/a.md", { publish: false }, "private"), true)
  assert.equal(isPublished("Work/a.md", { draft: true }, "private"), false)
  for (const file of [
    "AGENTS.md",
    "Notes/AGENTS.md",
    "instructions/a.md",
    "Work/instructions/a.md",
  ])
    assert.equal(isPublished(file, {}, "private"), false)
})
test("public attachment allowlist requires a published reference and excludes Work", () => {
  const files = [
    "images/yes.png",
    "images/no.png",
    "Work/secret.pdf",
    "Work/AGENTS.md",
    "Work/instructions/hidden.pdf",
  ]
  const n = note("Notes/A.md", "![[yes.png]] ![[secret.pdf]]")
  assert.deepEqual(allowedAssets([n], "public", files), ["images/yes.png"])
  assert.deepEqual(allowedAssets([n], "private", files), [
    "images/yes.png",
    "images/no.png",
    "Work/secret.pdf",
  ])
})
test("real repository exports have unique numbers, links resolve to allowed notes and no duplicate H1", () => {
  const notes = getNotes()
  assert.ok(notes.length > 40)
  for (const n of notes) {
    for (const link of n.links) assert.ok(notes.some((t) => t.slug === link))
    assert.doesNotMatch(n.body, /^# /)
  }
  assert.equal(
    new Set(notes.filter((n) => n.number).map((n) => n.number)).size,
    notes.filter((n) => n.number).length,
  )
})
test("Obsidian renderer supports callouts, blocks, highlights, comments, math, Mermaid, embeds and safe HTML", async () => {
  const target = note("Notes/B.md", "## 标题\n\n目标段落 ^abc\n\n==重点==")
  const a = note(
    "Notes/A.md",
    "[[B#标题|别名]] [[B#^abc]]\n\n![[B#^abc]]\n\n> [!warning]- 小心\n> 重要内容\n\n==高亮== %%不要显示%%\n\n公式 $x^2$\n\n```mermaid\ngraph TD; A-->B;\n```\n\n```js\nconst x = 1;\n```\n\n<script>alert(1)</script>",
  )
  const html = await renderMarkdown(a, [a, target])
  assert.match(decodeURI(html), /href="\/Notes\/B#标题"/)
  assert.match(html, />别名<\/a>/)
  assert.match(html, /block-abc/)
  assert.match(html, /<details[^>]*data-callout="warning"/)
  assert.doesNotMatch(html, /<details[^>]* open/)
  assert.match(html, /<summary/)
  assert.match(html, /<mark>高亮<\/mark>/)
  assert.doesNotMatch(html, /不要显示/)
  assert.match(html, /katex/)
  assert.match(html, /mermaid-source/)
  assert.match(html, /data-language="js"/)
  assert.doesNotMatch(html, /<script/)
  const b = await renderMarkdown(target, [a, target])
  assert.match(b, /id="block-abc"/)
})
test("TOC anchors disambiguate duplicate headings", () => {
  assert.deepEqual(
    getTOC("## 标题\n## 标题").map((x) => x.url),
    ["#标题", "#标题-1"],
  )
})

test("Obsidian comments do not consume literal code examples", () => {
  const n = note(
    "Notes/code.md",
    "%%hidden%%\n\n`%%literal%%`\n\n```js\nconst demo = '%%code%%';\n```\n",
  )
  assert.doesNotMatch(n.body, /hidden/)
  assert.match(n.body, /%%literal%%/)
  assert.match(n.body, /%%code%%/)
})
