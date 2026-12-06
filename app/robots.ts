import type { MetadataRoute } from "next"
import { siteMode, siteUrl } from "@/lib/config"
export const dynamic = "force-static"
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", ...(siteMode === "private" ? { disallow: "/" } : { allow: "/" }) },
    ...(siteMode === "public" ? { sitemap: new URL("/sitemap.xml", siteUrl).href } : {}),
  }
}
