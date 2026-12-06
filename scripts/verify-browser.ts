import { chromium, expect } from "@playwright/test"
import fs from "node:fs/promises"
import { getNotes, parseNote } from "../lib/content"
import { renderMarkdown } from "../lib/markdown"
const out = process.env.VERIFY_OUTPUT || "/Users/shaw/orca/designs/wiki-fumadocs-verify"
const origin = process.env.VERIFY_URL || "http://localhost:3100"
await fs.mkdir(out, { recursive: true })
const browser = await chromium.launch({ channel: "chrome", headless: true })
const context = await browser.newContext({
  viewport: { width: 1440, height: 1050 },
  deviceScaleFactor: 1,
})
const page = await context.newPage()
const errors: string[] = []
page.on("pageerror", (error) => errors.push(error.message))
const shot = (name: string) =>
  page.screenshot({
    path: `${out}/${name}.png`,
    fullPage: ![
      "source-nocturne",
      "graph-global",
      "search-chinese",
      "mobile-drawer",
      "mermaid",
    ].includes(name),
  })
try {
  await page.goto(origin, { waitUntil: "domcontentloaded" })
  await expect(page.locator("html")).toHaveAttribute("data-theme-preset", "nocturne")
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark")
  await expect(page.locator("h1")).toHaveCount(1)
  await expect(page.locator("h1")).toHaveText("让知识，彼此照亮。")
  await shot("home-nocturne")
  for (const theme of ["folio", "swiss", "garden"]) {
    await page.getByLabel("视觉主题").selectOption(theme)
    await page.getByLabel("切换亮色", { exact: true }).click()
    await expect(page.locator("html")).toHaveAttribute("data-theme-preset", theme)
    await shot("home-" + theme)
    await page.reload({ waitUntil: "domcontentloaded" })
    await expect(page.locator("html")).toHaveAttribute("data-theme-preset", theme)
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light")
    await page.getByLabel("切换暗色", { exact: true }).click()
  }
  await page.getByLabel("视觉主题").selectOption("nocturne")
  await page.keyboard.press("Meta+k")
  await page.getByRole("combobox", { name: "搜索笔记" }).fill("记忆")
  await expect(page.getByRole("option").first()).toBeVisible()
  await shot("search-chinese")
  await page.keyboard.press("Enter")
  await expect(page.locator(".search-modal")).not.toBeVisible()
  const notes = getNotes()
  for (const note of notes) {
    const response = await context.request.get(origin + note.url)
    expect(response.status(), note.url).toBe(200)
    expect(await response.text()).not.toContain("NEXT_HTTP_ERROR_FALLBACK;404")
  }
  for (const number of ["N003", "N010", "S009"]) {
    const n = notes.find((n) => n.number === number)!
    await page.goto(origin + n.url, { waitUntil: "domcontentloaded" })
    await expect(page.locator("h1")).toHaveCount(1)
    await expect(page.locator("h1")).toHaveText(n.title)
    await expect(page.locator(".backlinks")).toBeVisible()
    if (number === "N010") {
      await page.locator("a[data-preview]").first().hover()
      await expect(page.getByRole("tooltip")).toBeVisible()
      await page.mouse.move(0, 0)
    }
    await shot(
      number === "N003" ? "note-nocturne" : number === "N010" ? "note-n010" : "source-nocturne",
    )
  }
  await page.getByRole("button", { name: "展开 ↗" }).click()
  await expect(page.locator(".graph-modal")).toBeVisible()
  await page.getByLabel("放大图谱").click()
  await expect(page.locator(".graph-controls")).toContainText("125%")
  await shot("graph-global")
  await page.getByLabel("关闭图谱").click()
  await page.getByLabel("阅读专注模式").click()
  await expect(page.locator(".left-rail")).not.toBeVisible()
  await page.getByLabel("阅读专注模式").click()
  for (const [url, name] of [
    ["/Library", "library"],
    ["/tags/产品与设计", "tag-products"],
  ]) {
    await page.goto(origin + url, { waitUntil: "domcontentloaded" })
    await expect(page.locator(".note-row").first()).toBeVisible()
    await shot(name)
  }
  await page.goto(origin + notes.find((n) => n.title === "用多模型交叉评审打磨可执行 PRD")!.url, {
    waitUntil: "domcontentloaded",
  })
  await expect(page.locator(".mermaid-source svg")).toBeVisible({ timeout: 20000 })
  await shot("mermaid")
  await page.getByLabel("切换亮色", { exact: true }).click()
  await expect(page.locator(".mermaid-source svg")).toBeVisible()
  await page.getByLabel("切换暗色", { exact: true }).click()
  await page.goto(origin, { waitUntil: "domcontentloaded" })
  const fixture = parseNote(
    "Notes/fixture.md",
    "> [!note] 笔记提示\n> 把值得保留的思考连接起来。\n\n> [!tip]+ 阅读建议\n> 双链帮助知识生长。\n\n> [!warning]- 展开注意事项\n> 折叠内容可通过键盘和触控打开。\n\n==高亮重点== 与 $x^2$。\n\n- [x] 任务列表\n- [ ] 下一步",
  )
  const fixtureHtml = await renderMarkdown(fixture, [fixture])
  await page.locator(".main-content").evaluate((el, html) => {
    el.innerHTML = '<h1>Obsidian 渲染验收</h1><div class="prose">' + html + "</div>"
  }, fixtureHtml)
  await expect(page.locator(".callout")).toHaveCount(3)
  await page.locator('details[data-callout="warning"] summary').click()
  await expect(page.locator('details[data-callout="warning"]')).toHaveAttribute("open", "")
  for (const theme of ["nocturne", "folio", "swiss", "garden"]) {
    await page.getByLabel("视觉主题").selectOption(theme)
    await shot("callouts-" + theme)
  }
  await page.getByLabel("视觉主题").selectOption("nocturne")
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto(origin, { waitUntil: "domcontentloaded" })
  await expect(page.locator("body")).toHaveJSProperty("scrollWidth", 375)
  await shot("mobile-nocturne")
  await page.getByLabel("打开导航").click()
  await expect(page.locator(".drawer")).toBeVisible()
  await shot("mobile-drawer")
  await page.locator(".drawer .nav-note").first().click()
  await expect(page.locator(".drawer")).not.toBeVisible()
  await expect(page.locator("body")).toHaveJSProperty("scrollWidth", 375)
  await shot("mobile-note")
  await page.getByRole("button", { name: "展开 ↗" }).click()
  await expect(page.locator(".graph-modal")).toBeVisible()
  await page.getByLabel("关闭图谱").click()
  if (errors.length) throw new Error("Browser errors: " + errors.join("\n"))
  await fs.writeFile(
    `${out}/browser-results.json`,
    JSON.stringify(
      {
        passed: true,
        checked: [
          "four presets and persistence",
          "light/dark",
          "Chinese search and Enter",
          "N003 N010 S009",
          "backlinks and popover",
          "local/global graph and zoom",
          "focus",
          "Library/tags",
          "Mermaid",
          "375px drawer and no overflow",
        ],
        errors,
      },
      null,
      2,
    ),
  )
  console.log("Browser acceptance passed. Screenshots: " + out)
} finally {
  await browser.close()
}
