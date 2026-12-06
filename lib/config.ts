export const siteMode = process.env.NEXT_PUBLIC_SITE_MODE === "private" ? "private" : "public"
export const siteTitle = process.env.NEXT_PUBLIC_SITE_TITLE || "Shaw 的笔记"
export const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://mywiki-site.vercel.app"
export const repoUrl =
  process.env.NEXT_PUBLIC_REPO_URL || "https://github.com/xihuishawpy/my_wiki-site"
