import { test } from "node:test"
import assert from "node:assert/strict"
import { NextRequest } from "next/server"
import { authorize } from "../lib/auth"
const token = Buffer.from("tester:test-password").toString("base64")
const request = (authorization?: string, path = "/") =>
  new NextRequest("https://example.com" + path, { headers: authorization ? { authorization } : {} })
test("public site is accessible without credentials", () => {
  assert.equal(authorize(request(), { NEXT_PUBLIC_SITE_MODE: "public" }).status, 200)
})
test("private mode fails closed without configured token even with a Basic header", () => {
  for (const auth of [undefined, "Basic ", "Basic " + token]) {
    const r = authorize(request(auth), { NEXT_PUBLIC_SITE_MODE: "private" })
    assert.equal(r.status, 401)
  }
})
test("all private resource paths reject missing or incorrect credentials with defensive headers", () => {
  for (const p of [
    "/",
    "/api/search",
    "/sitemap.xml",
    "/rss.xml",
    "/assets/Work/test.pdf",
    "/_next/static/app.js",
  ])
    for (const auth of [undefined, "Basic wrong", "Bearer " + token]) {
      const r = authorize(request(auth, p), {
        NEXT_PUBLIC_SITE_MODE: "private",
        WORK_SITE_AUTH_TOKEN: token,
      })
      assert.equal(r.status, 401)
      assert.equal(r.headers.get("www-authenticate"), 'Basic realm="My Wiki Work"')
      assert.equal(r.headers.get("cache-control"), "no-store")
      assert.equal(r.headers.get("x-robots-tag"), "noindex, nofollow, noarchive")
    }
})
test("valid Basic token proceeds and still prevents caching and indexing", () => {
  const r = authorize(request("Basic " + token), {
    NEXT_PUBLIC_SITE_MODE: "private",
    WORK_SITE_AUTH_TOKEN: token,
  })
  assert.equal(r.status, 200)
  assert.equal(r.headers.get("x-middleware-next"), "1")
  assert.equal(r.headers.get("x-robots-tag"), "noindex, nofollow, noarchive")
  assert.equal(r.headers.get("cache-control"), "no-store")
})
test("explicit auth flag protects public-mode deployment too", () => {
  assert.equal(
    authorize(request(), {
      NEXT_PUBLIC_SITE_MODE: "public",
      WORK_SITE_AUTH_REQUIRED: "true",
      WORK_SITE_AUTH_TOKEN: token,
    }).status,
    401,
  )
})
