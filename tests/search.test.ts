import { test } from "node:test"
import assert from "node:assert/strict"
import { createSearchAPI } from "fumadocs-core/search/server"
import { getNotes } from "../lib/content"
import { searchOptions } from "../lib/search-options"
test("Fumadocs static index searches Chinese titles, numbers, tags and body text", async () => {
  const notes = getNotes()
  const search = createSearchAPI("simple", {
    search: searchOptions,
    indexes: notes.map((n) => ({
      title: n.number + " " + n.title,
      content: n.body,
      keywords: n.tags.join(" "),
      description: n.excerpt,
      url: n.url,
    })),
  })
  const memory = notes.find((n) => n.number === "N003")!
  for (const query of ["记忆", "N003"])
    assert.ok(
      (await search.search(query)).some((r) => r.url === memory.url),
      query,
    )
  const leadership = notes.filter((n) => n.tags.includes("领导与管理"))
  assert.ok(
    (await search.search("领导与管理")).some((r) => leadership.some((n) => n.url === r.url)),
  )
  assert.ok(
    (await search.search("append-only")).some(
      (r) => notes.find((n) => n.number === "N010")?.url === r.url,
    ),
  )
  const exported = await search.staticGET()
  assert.equal(exported.status, 200)
  assert.ok((await exported.text()).length > 1000)
})
