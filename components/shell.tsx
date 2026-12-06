"use client"
import { useEffect, useRef, useState, type ReactNode } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  BookOpen,
  Search as SearchIcon,
  Moon,
  Sun,
  PanelLeftClose,
  Menu,
  X,
  ArrowUpRight,
} from "lucide-react"
import { RootProvider } from "fumadocs-ui/provider/next"
import type { NoteSummary } from "@/lib/content"
import { Search } from "./search"
export const presets = {
  nocturne: "墨夜书匣",
  folio: "纸墨期刊",
  swiss: "瑞士索引",
  garden: "苔原花园",
}
function NavigationTree({
  notes,
  prefix,
  pathname,
}: {
  notes: NoteSummary[]
  prefix: string
  pathname: string
}) {
  const direct = notes.filter((n) => n.slug.slice(prefix.length + 1).split("/").length === 1)
  const folders = [
    ...new Set(
      notes
        .filter((n) => !direct.includes(n))
        .map((n) => n.slug.slice(prefix.length + 1).split("/")[0]),
    ),
  ].sort()
  return (
    <>
      {direct
        .sort((a, b) => a.number.localeCompare(b.number) || a.title.localeCompare(b.title, "zh-CN"))
        .map((n) => (
          <Link
            className={"nav-note " + (decodeURI(pathname) === decodeURI(n.url) ? "active" : "")}
            href={n.url}
            title={n.title}
            key={n.slug}
          >
            <code>{n.number || "·"}</code>
            <span>{n.title}</span>
          </Link>
        ))}
      {folders.map((folder) => (
        <details className="nav-folder" key={folder} open>
          <summary>{folder.replace(/-/g, " ")}</summary>
          <NavigationTree
            notes={notes.filter((n) => n.slug.startsWith(prefix + "/" + folder + "/"))}
            prefix={prefix + "/" + folder}
            pathname={pathname}
          />
        </details>
      ))}
    </>
  )
}
export function Shell({
  children,
  notes,
  mode,
  title,
  repo,
}: {
  children: ReactNode
  notes: NoteSummary[]
  mode: string
  title: string
  repo?: string
}) {
  const [preset, setPreset] = useState("nocturne")
  const [dark, setDark] = useState(true)
  const [focus, setFocus] = useState(false)
  const [search, setSearch] = useState(false)
  const [drawer, setDrawer] = useState(false)
  const drawerRef = useRef<HTMLDialogElement>(null)
  const pathname = usePathname()
  useEffect(() => {
    setPreset(document.documentElement.dataset.themePreset || "nocturne")
    setDark(document.documentElement.dataset.theme === "dark")
  }, [])
  useEffect(() => {
    setDrawer(false)
  }, [pathname])
  useEffect(() => {
    if (drawer) drawerRef.current?.showModal()
    else drawerRef.current?.close()
  }, [drawer])
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        setSearch((v) => !v)
      }
    }
    window.addEventListener("keydown", handler)
    return () => window.removeEventListener("keydown", handler)
  }, [])
  const changePreset = (value: string) => {
    setPreset(value)
    document.documentElement.dataset.themePreset = value
    try {
      localStorage.setItem("wiki-preset", value)
    } catch {}
  }
  const toggleDark = () => {
    const value = !dark
    setDark(value)
    document.documentElement.dataset.theme = value ? "dark" : "light"
    document.documentElement.classList.toggle("dark", value)
    try {
      localStorage.setItem("wiki-color", value ? "dark" : "light")
    } catch {}
  }
  const nav = (
    <>
      <Link className="nav-home" href="/">
        ⌂ <span>{mode === "private" ? "个人工作台" : "知识花园"}</span>
      </Link>
      <Link className="nav-home" href="/Library">
        ▤{" "}
        <span>
          知识索引 <small>Library</small>
        </span>
      </Link>
      {mode === "private" &&
        notes
          .filter((n) => /^(Todo|Work-Hub)$/.test(n.slug))
          .map((n) => (
            <Link className="nav-home" href={n.url} key={n.slug}>
              {n.title}
            </Link>
          ))}
      {["Notes", "Sources", ...(mode === "private" ? ["Work"] : [])].map((group) => (
        <details key={group} open className="nav-group">
          <summary>
            {group === "Notes" ? "知识笔记" : group === "Sources" ? "来源与摘录" : "工作空间"}{" "}
            <span>
              {group} / {notes.filter((n) => n.group === group).length}
            </span>
          </summary>
          <NavigationTree
            notes={notes.filter((n) => n.group === group)}
            prefix={group}
            pathname={pathname}
          />
        </details>
      ))}
      <div className="nav-footer">
        持续记录，慢慢连接。
        {repo && (
          <a href={repo} target="_blank" rel="noreferrer">
            GitHub <ArrowUpRight size={12} />
          </a>
        )}
      </div>
    </>
  )
  return (
    <RootProvider
      theme={{ enabled: false }}
      search={{ enabled: false }}
      i18n={{
        locale: "zh-CN",
        translations: {
          Search: "搜索标题、编号、标签或正文…",
          "Close Search": "关闭搜索",
          "No results found": "未找到匹配笔记",
        },
      }}
    >
      <div className={focus ? "site reader" : "site"}>
        <header className="topbar">
          <button
            className="icon-button mobile-menu"
            aria-label="打开导航"
            onClick={() => setDrawer(true)}
          >
            <Menu size={20} />
          </button>
          <Link className="brand" href="/">
            <BookOpen size={22} />
            <span>{title}</span>
          </Link>
          <span className="site-badge">
            {mode === "private" ? "私有库" : "公开刊"}
            <small>{mode === "private" ? "PRIVATE" : "PUBLIC"}</small>
          </span>
          <button
            className="search-trigger"
            onClick={() => setSearch(true)}
            aria-label="搜索知识库"
          >
            <SearchIcon size={16} />
            <span>搜索知识与灵感</span>
            <kbd>⌘ K</kbd>
          </button>
          <div className="top-actions">
            <select
              aria-label="视觉主题"
              value={preset}
              onChange={(e) => changePreset(e.target.value)}
            >
              {Object.entries(presets).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
            <button
              className="icon-button"
              aria-label={dark ? "切换亮色" : "切换暗色"}
              onClick={toggleDark}
            >
              {dark ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <button
              className="icon-button focus-toggle"
              aria-label="阅读专注模式"
              aria-pressed={focus}
              onClick={() => setFocus(!focus)}
            >
              <PanelLeftClose size={18} />
            </button>
          </div>
        </header>
        <div className="workspace">
          <aside className="left-rail">
            <div className="rail-label">
              EXPLORER <span>知识目录</span>
            </div>
            <nav>{nav}</nav>
          </aside>
          {children}
        </div>
        <dialog
          ref={drawerRef}
          className="drawer"
          onCancel={() => setDrawer(false)}
          onClick={(e) => {
            if (e.target === e.currentTarget) setDrawer(false)
          }}
        >
          <div className="drawer-top">
            <b>知识目录</b>
            <button className="icon-button" aria-label="关闭导航" onClick={() => setDrawer(false)}>
              <X size={20} />
            </button>
          </div>
          <nav
            onClick={(e) => {
              if ((e.target as HTMLElement).closest("a")) setDrawer(false)
            }}
          >
            {nav}
          </nav>
        </dialog>
        <Search notes={notes} open={search} onOpenChange={setSearch} />
      </div>
    </RootProvider>
  )
}
