"use client"
import { useEffect, useState } from "react"
import { usePathname } from "next/navigation"
import type { NoteSummary } from "@/lib/content"
export function ArticleEnhancements({ notes }: { notes: NoteSummary[] }) {
  const pathname = usePathname()
  const [preview, setPreview] = useState<{ note: NoteSummary; x: number; y: number } | null>(null)
  useEffect(() => {
    setPreview(null)
    const over = (e: Event) => {
      const target = (e.target as HTMLElement).closest<HTMLAnchorElement>("a[data-preview]")
      if (!target || !matchMedia("(hover: hover)").matches) return
      const note = notes.find((n) => n.slug === target.dataset.preview)
      if (note) {
        const rect = target.getBoundingClientRect()
        setPreview({
          note,
          x: Math.max(12, Math.min(rect.left, window.innerWidth - 340)),
          y: Math.min(rect.bottom + 8, window.innerHeight - 200),
        })
      }
    }
    const out = () => setPreview(null)
    document.addEventListener("mouseover", over)
    document.addEventListener("focusin", over)
    document.addEventListener("mouseout", out)
    document.addEventListener("focusout", out)
    let cancelled = false
    const diagrams = [...document.querySelectorAll<HTMLElement>(".mermaid-source")].map((el) => ({
      el,
      source: el.textContent || "",
    }))
    let generation = 0
    const renderDiagrams = async () => {
      if (!diagrams.length) return
      const run = ++generation
      const { default: mermaid } = await import("mermaid")
      mermaid.initialize({
        startOnLoad: false,
        securityLevel: "strict",
        theme: document.documentElement.dataset.theme === "dark" ? "dark" : "default",
      })
      for (const [i, { el, source }] of diagrams.entries()) {
        try {
          const { svg } = await mermaid.render(`diagram-${i}-${run}-${Date.now()}`, source)
          if (!cancelled && run === generation) el.innerHTML = svg
        } catch {
          if (!cancelled) el.setAttribute("aria-label", "Mermaid 语法无法解析，显示源代码")
        }
      }
    }
    void renderDiagrams()
    const observer = new MutationObserver(() => {
      void renderDiagrams()
    })
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    })
    return () => {
      cancelled = true
      observer.disconnect()
      document.removeEventListener("mouseover", over)
      document.removeEventListener("focusin", over)
      document.removeEventListener("mouseout", out)
      document.removeEventListener("focusout", out)
    }
  }, [pathname, notes])
  return preview ? (
    <div className="link-preview" role="tooltip" style={{ left: preview.x, top: preview.y }}>
      <span className="eyebrow">
        {preview.note.number} · {preview.note.group}
      </span>
      <h3>{preview.note.title}</h3>
      <p>{preview.note.excerpt}</p>
    </div>
  ) : null
}
