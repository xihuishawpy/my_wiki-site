import { createHash, timingSafeEqual } from "node:crypto"
import { NextResponse, type NextRequest } from "next/server"

export function authorize(
  request: NextRequest,
  env: Record<string, string | undefined> = process.env,
) {
  if (env.NEXT_PUBLIC_SITE_MODE !== "private" && env.WORK_SITE_AUTH_REQUIRED !== "true")
    return NextResponse.next()
  const token = env.WORK_SITE_AUTH_TOKEN
  const supplied = request.headers.get("authorization") || ""
  const expected = `Basic ${token || ""}`
  const valid =
    !!token &&
    timingSafeEqual(
      createHash("sha256").update(supplied).digest(),
      createHash("sha256").update(expected).digest(),
    )
  const response = valid
    ? NextResponse.next()
    : new NextResponse("Unauthorized", {
        status: 401,
        headers: { "WWW-Authenticate": 'Basic realm="My Wiki Work"' },
      })
  response.headers.set("Cache-Control", "no-store")
  response.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive")
  return response
}
