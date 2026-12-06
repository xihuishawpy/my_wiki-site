"use client"
import { useStaticSearch, useHighlightQuery } from "fumadocs-core/search/client"
import {
  SearchDialog,
  SearchDialogContent,
  SearchDialogHeader,
  SearchDialogInput,
  SearchDialogClose,
  SearchDialogList,
  SearchDialogListItem,
  SearchDialogOverlay,
  type SearchItemType,
} from "fumadocs-ui/components/dialog/search"
import { searchOptions } from "@/lib/search-options"
import type { NoteSummary } from "@/lib/content"
function Result({
  item,
  onClick,
  notes,
  query,
}: {
  item: SearchItemType
  onClick: () => void
  notes: NoteSummary[]
  query: string
}) {
  const ref = useHighlightQuery(query)
  const note = "url" in item ? notes.find((n) => n.url === item.url.split("#")[0]) : undefined
  return (
    <SearchDialogListItem item={item} onClick={onClick}>
      <div ref={ref}>
        <div>
          {note
            ? [note.number, note.title].filter(Boolean).join(" · ")
            : "content" in item
              ? String(item.content)
              : ""}
        </div>
        {note && (
          <>
            <p className="result-excerpt">{note.excerpt}</p>
            <small className="result-tags">{note.tags.join(" · ")}</small>
          </>
        )}
      </div>
    </SearchDialogListItem>
  )
}
export function Search({
  open,
  onOpenChange,
  notes,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  notes: NoteSummary[]
}) {
  const result = useStaticSearch({ search: searchOptions })
  return (
    <SearchDialog {...result} open={open} onOpenChange={onOpenChange}>
      <SearchDialogOverlay className="modal-overlay" />
      <SearchDialogContent className="search-modal" aria-label="搜索知识库">
        <SearchDialogHeader className="search-head">
          <SearchDialogInput aria-label="搜索笔记" placeholder="搜索标题、编号、标签或正文…" />
          <SearchDialogClose aria-label="关闭搜索">Esc</SearchDialogClose>
        </SearchDialogHeader>
        <SearchDialogList
          Item={(props) => <Result {...props} notes={notes} query={result.search} />}
          className="search-results"
          Empty={() => (
            <p className="empty">
              {result.search
                ? "未找到匹配笔记，试试其他关键词。"
                : "从一个问题出发，寻找知识的连接。"}
            </p>
          )}
        />
        <div className="search-foot">↑ ↓ 选择 · Enter 打开 · 中文全文搜索 · 本地索引</div>
      </SearchDialogContent>
    </SearchDialog>
  )
}
