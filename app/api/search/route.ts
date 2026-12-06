import { createSearchAPI } from "fumadocs-core/search/server"
import { getNotes } from "@/lib/content"
import { searchOptions } from "@/lib/search-options"
export const dynamic = "force-static"
export const { staticGET: GET } = createSearchAPI("simple", {
  search: searchOptions,
  indexes: getNotes().map((n) => ({
    title: [n.number, n.title].filter(Boolean).join(" · "),
    description: n.excerpt,
    content: n.body,
    keywords: [n.number, ...n.tags, ...n.aliases].join(" "),
    url: n.url,
  })),
})
