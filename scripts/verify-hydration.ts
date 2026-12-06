import { chromium, expect } from "@playwright/test"
import assert from "node:assert/strict"
const origin = process.env.VERIFY_URL || "http://localhost:3100"
const browser = await chromium.launch({ channel: "chrome", headless: true })
try {
  for (const locale of ["en-US", "zh-CN"]) {
    const context = await browser.newContext({
      locale,
      ...(process.env.VERIFY_PRIVATE === "true"
        ? { httpCredentials: { username: "verify", password: "local-only" } }
        : {}),
    })
    const page = await context.newPage()
    const errors: string[] = []
    page.on("pageerror", (error) => errors.push(error.message))
    await page.goto(origin, { waitUntil: "networkidle" })
    await page.getByLabel("视觉主题").selectOption("folio")
    await expect(page.locator("html")).toHaveAttribute("data-theme-preset", "folio")
    console.log(`${locale}: ${errors.length} page errors`)
    assert.equal(
      errors.length,
      0,
      `Hydration must match in ${locale}: ${errors.map((e) => e.split("\n")[0]).join("; ")}`,
    )
    await context.close()
  }
} finally {
  await browser.close()
}
