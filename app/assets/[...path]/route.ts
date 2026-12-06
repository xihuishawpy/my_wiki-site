import fs from "node:fs/promises"
import path from "node:path"
import { allowedAssets, contentRoot } from "@/lib/content"
import { siteMode } from "@/lib/config"
const mime: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".avif": "image/avif",
  ".pdf": "application/pdf",
  ".mp3": "audio/mpeg",
  ".mp4": "video/mp4",
  ".txt": "text/plain;charset=utf-8",
}
export async function GET(_: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const { path: parts } = await params
  const file = parts.map(decodeURIComponent).join("/")
  if (!allowedAssets().includes(file)) return new Response("Not found", { status: 404 })
  const data = await fs.readFile(path.join(contentRoot, file))
  return new Response(new Uint8Array(data), {
    headers: {
      "Content-Type": mime[path.extname(file).toLowerCase()] || "application/octet-stream",
      "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(path.basename(file))}`,
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "sandbox; default-src 'none'; style-src 'unsafe-inline'",
      "Cache-Control": siteMode === "private" ? "no-store" : "public, max-age=3600",
    },
  })
}
