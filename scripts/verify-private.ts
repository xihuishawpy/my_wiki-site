import assert from "node:assert/strict"
import { chromium, expect } from "@playwright/test"
import fs from "node:fs/promises"
const origin = process.env.VERIFY_URL || "http://localhost:3101"
const closed = process.env.VERIFY_CLOSED_URL || "http://localhost:3102"
const out = process.env.VERIFY_OUTPUT || "/Users/shaw/orca/designs/wiki-fumadocs-verify"
const token = Buffer.from("verify:local-only").toString("base64")
const headers = { Authorization: "Basic " + token }
const html = await (await fetch(origin, { headers })).text()
const chunk = html.match(/src="([^" ]*\/_next\/static\/[^" ]+)"/)?.[1]
assert.ok(chunk, "Page must contain a real Next.js chunk")
const paths = [
  "/",
  "/Library",
  "/api/search",
  "/robots.txt",
  "/rss.xml",
  "/sitemap.xml",
  "/assets/Work/test.pdf",
  chunk,
  "/Library?_rsc=verification",
]
for (const path of paths) {
  for (const auth of [undefined, "Basic wrong"]) {
    const response = await fetch(origin + path, { headers: auth ? { Authorization: auth } : {} })
    assert.equal(response.status, 401, path)
    assert.equal(response.headers.get("www-authenticate"), 'Basic realm="My Wiki Work"', path)
    assert.equal(response.headers.get("cache-control"), "no-store", path)
    assert.equal(response.headers.get("x-robots-tag"), "noindex, nofollow, noarchive", path)
  }
  const response = await fetch(origin + path, { headers })
  assert.equal(response.status, path.startsWith("/assets") ? 404 : 200, path)
  assert.equal(response.headers.get("x-robots-tag"), "noindex, nofollow, noarchive", path)
  assert.match(response.headers.get("cache-control") || "", /no-store/, path)
  const missing = await fetch(closed + path, { headers })
  assert.equal(missing.status, 401, "missing secret: " + path)
}
const browser = await chromium.launch({ channel: "chrome", headless: true })
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1050 },
    httpCredentials: { username: "verify", password: "local-only" },
  })
  const errors: string[] = []
  page.on("pageerror", (e) => errors.push(e.message))
  await page.goto(origin, { waitUntil: "domcontentloaded" })
  await expect(page.locator("h1")).toHaveText("书房已就绪。")
  await expect(page.locator("html")).toHaveAttribute("data-site-mode", "private")
  await expect(page.locator("html")).toHaveAttribute("data-theme-preset", "nocturne")
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark")
  await page.screenshot({ path: out + "/private-home-nocturne.png", fullPage: true })
  for (const [preset, darkAccent, lightAccent] of [
    ["nocturne", "#56a88a", "#256851"],
    ["folio", "#7da4c4", "#2e4a62"],
    ["swiss", "#f59e0b", "#b45309"],
    ["garden", "#e08b6c", "#b45a3c"],
  ]) {
    await page.getByLabel("视觉主题").selectOption(preset)
    assert.equal(
      await page.evaluate(() =>
        getComputedStyle(document.documentElement).getPropertyValue("--accent").trim(),
      ),
      darkAccent,
    )
    await page.getByLabel("切换亮色", { exact: true }).click()
    assert.equal(
      await page.evaluate(() =>
        getComputedStyle(document.documentElement).getPropertyValue("--accent").trim(),
      ),
      lightAccent,
    )
    await page.getByLabel("切换暗色", { exact: true }).click()
  }
  await page.getByLabel("视觉主题").selectOption("nocturne")
  await page.keyboard.press("Meta+k")
  await page.getByRole("combobox", { name: "搜索笔记" }).fill("N003")
  await expect(page.getByRole("option").first()).toBeVisible()
  assert.deepEqual(errors, [])
  await fs.writeFile(
    out + "/private-results.json",
    JSON.stringify(
      {
        passed: true,
        paths,
        checks: [
          "anonymous and wrong credentials 401",
          "missing secret fail-closed",
          "valid credentials + noindex + no-store",
          "static chunks and RSC guarded",
          "private default theme and static search",
        ],
        errors,
      },
      null,
      2,
    ),
  )
  console.log("Private HTTP and browser acceptance passed.")
} finally {
  await browser.close()
}
