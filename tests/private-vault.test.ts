import { test, after } from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs/promises"
import os from "node:os"
import path from "node:path"
const original = process.cwd()
const fixture = await fs.mkdtemp(path.join(os.tmpdir(), "wiki-private-test-"))
const files: Record<string, string> = {
  "Work Hub.md": "---\ntitle: 工作中心\n---\n# 工作中心\n\n[[Todo]] [[Work/项目 A/计划]]",
  "Todo.md": "- [ ] 完成迁移",
  "Work/项目 A/计划.md":
    "---\naliases: [项目计划]\n---\n# 计划\n\n![[./附件.svg]]\n\n[说明](./说明.txt)",
  "Work/项目 A/附件.svg": '<svg xmlns="http://www.w3.org/2000/svg"><circle r="10"/></svg>',
  "Work/项目 A/说明.txt": "private attachment fixture",
  "Work/draft.md": "---\ndraft: true\n---\nsecret draft",
  "Work/AGENTS.md": "private agent instructions",
  "Work/instructions/secret.md": "private instructions",
  "Work/instructions/secret.txt": "private instructions attachment",
}
for (const [file, body] of Object.entries(files)) {
  await fs.mkdir(path.dirname(path.join(fixture, "content", file)), { recursive: true })
  await fs.writeFile(path.join(fixture, "content", file), body)
}
process.chdir(fixture)
process.env.NEXT_PUBLIC_SITE_MODE = "private"
const { getNotes, allowedAssets, resolveAsset } = await import("../lib/content")
const { renderMarkdown } = await import("../lib/markdown")
const { GET } = await import("../app/assets/[...path]/route")
after(async () => {
  process.chdir(original)
  await fs.rm(fixture, { recursive: true, force: true })
})
test("private vault includes Work Hub, Todo, nested Work and aliases while excluding drafts/instructions", () => {
  const notes = getNotes()
  assert.deepEqual(notes.map((n) => n.slug).sort(), ["Todo", "Work-Hub", "Work/项目-A/计划"])
  assert.deepEqual(notes.find((n) => n.slug === "Work-Hub")?.links.sort(), [
    "Todo",
    "Work/项目-A/计划",
  ])
  assert.deepEqual(notes.find((n) => n.group === "Work")?.aliases, ["项目计划"])
  assert.deepEqual(allowedAssets().sort(), ["Work/项目 A/说明.txt", "Work/项目 A/附件.svg"])
})
test("nested attachment paths with spaces and Chinese characters resolve and render", async () => {
  const note = getNotes().find((n) => n.group === "Work")!
  assert.equal(resolveAsset("./附件.svg", note.slug), "Work/项目 A/附件.svg")
  const html = await renderMarkdown(note)
  assert.match(
    html,
    /<img[^>]*src="\/assets\/Work\/%E9%A1%B9%E7%9B%AE%20A\/%E9%99%84%E4%BB%B6.svg"/,
  )
  assert.match(html, /loading="lazy"/)
})
test("attachment route serves only allowlisted bytes and blocks raw markdown, instructions and traversal", async () => {
  const response = await GET(new Request("https://example.com"), {
    params: Promise.resolve({
      path: ["Work", encodeURIComponent("项目 A"), encodeURIComponent("说明.txt")],
    }),
  })
  assert.equal(response.status, 200)
  assert.equal(await response.text(), "private attachment fixture")
  assert.equal(response.headers.get("cache-control"), "no-store")
  assert.match(response.headers.get("content-security-policy")!, /sandbox/)
  for (const file of [
    "Work/draft.md",
    "Work/AGENTS.md",
    "Work/instructions/secret.txt",
    "../package.json",
  ]) {
    const rejected = await GET(new Request("https://example.com"), {
      params: Promise.resolve({ path: file.split("/") }),
    })
    assert.equal(rejected.status, 404, file)
  }
})

test("private page generation includes nested Work and aliases, and alias navigation redirects", async () => {
  const { generateStaticParams, default: Page } = await import("../app/[[...slug]]/page")
  const params = generateStaticParams().map((p) => p.slug.join("/"))
  assert.ok(params.includes("Work/项目-A/计划"))
  assert.ok(params.includes("项目计划"))
  assert.ok(!params.includes("Work/draft"))
  await assert.rejects(
    () => Page({ params: Promise.resolve({ slug: [encodeURIComponent("项目计划")] }) }),
    (error) =>
      error instanceof Error && "digest" in error && String(error.digest).includes("NEXT_REDIRECT"),
  )
})
