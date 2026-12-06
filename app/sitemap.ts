import type { MetadataRoute } from "next"
import { getNotes } from "@/lib/content"
import { siteMode, siteUrl } from "@/lib/config"
export const dynamic = "force-static"
export default function sitemap(): MetadataRoute.Sitemap {
  return siteMode === "private"
    ? []
    : getNotes().map((n) => ({
        url: new URL(n.url, siteUrl).href,
        ...(n.updated ? { lastModified: n.updated } : {}),
      }))
}
