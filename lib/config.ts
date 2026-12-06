export const siteMode = process.env.NEXT_PUBLIC_SITE_MODE === "private" ? "private" : "public"
export const siteTitle = process.env.NEXT_PUBLIC_SITE_TITLE || "Shaw 的笔记"
export const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"
export const repoUrl = process.env.NEXT_PUBLIC_REPO_URL
