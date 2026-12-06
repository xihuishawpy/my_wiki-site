"use client"
import { useRef, useState } from "react"
import type { NoteSummary } from "@/lib/content"
export function Graph({ notes, current }: { notes: NoteSummary[]; current: string }) {
  const modal = useRef<HTMLDialogElement>(null)
  const [zoom, setZoom] = useState(1)
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const drag = useRef<{ x: number; y: number } | null>(null)
  const focus = notes.find((n) => n.slug === current)
  const local = notes.filter(
    (n) => n.slug === current || focus?.links.includes(n.slug) || n.links.includes(current),
  )
  const nodes = focus
    ? [focus, ...local.filter((n) => n.slug !== current)].slice(0, 12)
    : notes.filter((n) => n.links.length).slice(0, 8)
  function canvas(items: NoteSummary[], global: boolean) {
    const positions = items.map((n, i) => ({
      n,
      x: 200 + Math.cos(i * 2.39996) * Math.sqrt((i + 1) / items.length) * 155,
      y: 150 + Math.sin(i * 2.39996) * Math.sqrt((i + 1) / items.length) * 115,
    }))
    const edges = positions.flatMap((a) =>
      a.n.links.flatMap((slug) => {
        const b = positions.find((b) => b.n.slug === slug)
        return b ? [{ a, b }] : []
      }),
    )
    return (
      <>
        <svg
          viewBox="0 0 400 300"
          role="img"
          aria-label={global ? "全局知识图谱" : "局部知识图谱"}
          onWheel={(e) => {
            if (global) setZoom((z) => Math.max(0.5, Math.min(4, z - e.deltaY * 0.001)))
          }}
          onPointerDown={(e) => {
            if (global && !(e.target as Element).closest("a")) {
              drag.current = { x: e.clientX, y: e.clientY }
              e.currentTarget.setPointerCapture(e.pointerId)
            }
          }}
          onPointerMove={(e) => {
            if (drag.current) {
              const scale = 400 / e.currentTarget.getBoundingClientRect().width
              setPan((p) => ({
                x: p.x + (e.clientX - drag.current!.x) * scale,
                y: p.y + (e.clientY - drag.current!.y) * scale,
              }))
              drag.current = { x: e.clientX, y: e.clientY }
            }
          }}
          onPointerUp={() => {
            drag.current = null
          }}
        >
          <g
            transform={
              global
                ? `translate(${pan.x + 200 * (1 - zoom)},${pan.y + 150 * (1 - zoom)}) scale(${zoom})`
                : undefined
            }
          >
            {edges.map(({ a, b }) => (
              <line key={a.n.slug + b.n.slug} x1={a.x} y1={a.y} x2={b.x} y2={b.y} />
            ))}
            {positions.map(({ n, x, y }) => (
              <a href={n.url} key={n.slug} aria-label={n.title}>
                <circle
                  cx={x}
                  cy={y}
                  r={n.slug === current ? 7 : 4}
                  className={n.group === "Sources" ? "source-node" : "note-node"}
                />
                <text x={x} y={y + 17} textAnchor="middle">
                  {n.number || n.title.slice(0, 6)}
                </text>
                <title>{n.title}</title>
              </a>
            ))}
          </g>
        </svg>
        <div className="graph-caption">
          {items.length} NODES <span>{edges.length} LINKS</span>
        </div>
      </>
    )
  }
  return (
    <section className="graph-section">
      <div className="rail-heading">
        知识连接{" "}
        <button
          onClick={() => {
            setZoom(1)
            setPan({ x: 0, y: 0 })
            modal.current?.showModal()
          }}
        >
          展开 ↗
        </button>
      </div>
      <div className="graph-canvas">{canvas(nodes, false)}</div>
      <dialog className="graph-modal" ref={modal}>
        <div className="modal-title">
          <div>
            <span className="eyebrow">CONNECTED KNOWLEDGE</span>
            <h2>全局知识图谱</h2>
          </div>
          <button aria-label="关闭图谱" onClick={() => modal.current?.close()}>
            ✕
          </button>
        </div>
        <div className="graph-canvas">{canvas(notes, true)}</div>
        <div className="graph-controls">
          <button aria-label="缩小图谱" onClick={() => setZoom((z) => Math.max(0.5, z - 0.25))}>
            −
          </button>
          <span>{Math.round(zoom * 100)}%</span>
          <button aria-label="放大图谱" onClick={() => setZoom((z) => Math.min(4, z + 0.25))}>
            ＋
          </button>
          <small>拖动平移 · 滚轮缩放 · 点击节点阅读</small>
        </div>
      </dialog>
    </section>
  )
}
