import { unified } from "unified"
import remarkParse from "remark-parse"
import remarkGfm from "remark-gfm"
import remarkMath from "remark-math"
import remarkRehype from "remark-rehype"
import rehypeRaw from "rehype-raw"
import rehypeSanitize, { defaultSchema } from "rehype-sanitize"
import rehypeSlug from "rehype-slug"
import rehypeKatex from "rehype-katex"
import rehypePrettyCode from "rehype-pretty-code"
import rehypeStringify from "rehype-stringify"
import { visit } from "unist-util-visit"
import { findAndReplace } from "mdast-util-find-and-replace"
import { toString } from "mdast-util-to-string"
import type { Root as HastRoot } from "hast"
import type { Root, Blockquote, Paragraph, PhrasingContent } from "mdast"
import { allowedAssets, fragment, getNotes, resolveAsset, resolveNote, type Note } from "./content"

function obsidian(note: Note, notes: Note[], ancestry: string[]) {
  return () => (tree: Root) => {
    const assets = allowedAssets(notes)
    findAndReplace(tree, [
      /(!?)\[\[([^\]]+)\]\]/g,
      (_, embed: string, input: string) => {
        const [target, alias] = input.split("|")
        const found = resolveNote(target, note.slug, notes)
        const label = alias || target.split("#")[0] || target
        if (found) {
          if (embed && !ancestry.includes(found.slug)) {
            let body = found.body
            const anchor = target.split("#")[1]
            if (anchor?.startsWith("^"))
              body = body.split(/\n\s*\n/).find((p) => p.includes(anchor)) || ""
            else if (anchor) {
              const lines = body.split("\n")
              const start = lines.findIndex(
                (l) => /^#+ /.test(l) && l.replace(/^#+ /, "") === anchor,
              )
              if (start >= 0) {
                const level = lines[start].match(/^#+/)![0].length
                const end = lines.findIndex(
                  (l, i) => i > start && new RegExp(`^#{1,${level}} `).test(l),
                )
                body = lines.slice(start, end < 0 ? undefined : end).join("\n")
              }
            }
            const embedded = unified()
              .use(remarkParse)
              .use(remarkGfm)
              .use(remarkMath)
              .parse(body) as Root
            obsidian(found, notes, [...ancestry, found.slug])()(embedded)
            return {
              type: "emphasis",
              data: { hName: "section", hProperties: { className: ["note-embed"] } },
              children: [
                {
                  type: "link",
                  url: found.url + fragment(target),
                  children: [{ type: "text", value: found.title }],
                },
                ...embedded.children,
              ],
            } as unknown as PhrasingContent
          }
          return {
            type: "link",
            url: found.url + fragment(target),
            data: {
              hProperties: {
                className: ["internal"],
                "data-preview": found.slug,
                title: found.excerpt,
              },
            },
            children: [
              {
                type: "text",
                value: alias || (found.number ? `${found.number} · ` : "") + found.title,
              },
            ],
          }
        }
        const asset = resolveAsset(target, note.slug, assets)
        if (asset) {
          const url = "/assets/" + asset.split("/").map(encodeURIComponent).join("/")
          if (embed && /\.(png|jpe?g|gif|webp|avif|svg)$/i.test(asset))
            return {
              type: "image",
              url,
              alt: alias || asset.split("/").pop(),
              data: {
                hProperties: /^\d+(x\d+)?$/.test(alias || "")
                  ? { width: alias.split("x")[0], height: alias.split("x")[1] }
                  : {},
              },
            }
          return { type: "link", url, children: [{ type: "text", value: label }] }
        }
        return { type: "text", value: label }
      },
    ])
    findAndReplace(tree, [
      /==([^=\n]+)==/g,
      (_, value: string) => ({
        type: "emphasis",
        data: { hName: "mark" },
        children: [{ type: "text", value }],
      }),
    ])
    visit(tree, "blockquote", (node: Blockquote) => {
      const first = node.children[0]
      if (first?.type !== "paragraph" || first.children[0]?.type !== "text") return
      const match = first.children[0].value.match(/^\[!([\w-]+)\]([+-])?\s*([^\n]*)(?:\n|$)/)
      if (!match) return
      const [, kind, fold, title] = match
      first.children[0].value = first.children[0].value.slice(match[0].length)
      node.data = {
        hName: fold ? "details" : "aside",
        hProperties: {
          className: ["callout"],
          "data-callout": kind,
          ...(fold === "+" ? { open: true } : {}),
        },
      }
      node.children.unshift({
        type: "paragraph",
        data: { hName: fold ? "summary" : "div", hProperties: { className: ["callout-title"] } },
        children: [{ type: "text", value: title || kind.toUpperCase() }],
      })
    })
    visit(tree, "paragraph", (node: Paragraph, index, parent) => {
      const tail = node.children.at(-1)
      if (tail?.type !== "text") return
      const block = tail.value.match(/(?:\s|^)\^([a-zA-Z0-9-]+)\s*$/)
      if (!block) return
      tail.value = tail.value.slice(0, block.index)
      const target = toString(node).trim() ? node : parent?.children[(index || 0) - 1] || node
      target.data = {
        ...target.data,
        hProperties: { ...target.data?.hProperties, id: "block-" + block[1] },
      }
    })
    visit(tree, "code", (node) => {
      if (node.lang === "mermaid") {
        node.data = { hName: "code", hProperties: { className: ["mermaid-source"] } }
        node.lang = undefined
      }
    })
    visit(tree, (node) => {
      if (node.type !== "link" && node.type !== "image") return
      if (/^(?:[a-z]+:|#|\/assets\/)/i.test(node.url)) return
      const target = decodeURI(node.url).replace(/^\//, "")
      const found = resolveNote(target, note.slug, notes)
      if (found) {
        node.url = found.url + fragment(target)
        node.data = {
          hProperties: {
            className: ["internal"],
            "data-preview": found.slug,
            title: found.excerpt,
          },
        }
      } else {
        const asset = resolveAsset(target, note.slug, assets)
        if (asset) node.url = "/assets/" + asset.split("/").map(encodeURIComponent).join("/")
      }
    })
  }
}
export async function renderMarkdown(note: Note, notes = getNotes()) {
  const output = await unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkMath)
    .use(obsidian(note, notes, [note.slug]))
    .use(remarkRehype, { allowDangerousHtml: true })
    .use(rehypeRaw)
    .use(() => (tree: HastRoot) => {
      visit(tree, "element", (node) => {
        if (node.tagName === "img") node.properties.loading = "lazy"
        const first = node.children[0]
        if (
          node.tagName === "pre" &&
          first?.type === "element" &&
          Array.isArray(first.properties.className) &&
          first.properties.className.includes("mermaid-source")
        ) {
          node.properties.className = ["mermaid-source"]
          node.children = first.children
        }
      })
    })
    .use(rehypeSanitize, {
      ...defaultSchema,
      clobberPrefix: "",
      tagNames: [...defaultSchema.tagNames!, "aside", "section", "mark", "summary", "details"],
      attributes: {
        ...defaultSchema.attributes,
        "*": [...defaultSchema.attributes!["*"], "className", "id", "dataCallout", "dataPreview"],
        a: [
          ...defaultSchema.attributes!.a.filter((a) => !Array.isArray(a) || a[0] !== "className"),
          "className",
        ],
        section: ["className", "dataFootnotes"],
        img: [...defaultSchema.attributes!.img, "loading"],
        code: [["className", /^language-./, "math-inline", "math-display"]],
        details: ["open"],
      },
    })
    .use(rehypeSlug)
    .use(rehypeKatex)
    .use(rehypePrettyCode, {
      theme: { dark: "github-dark", light: "github-light" },
      keepBackground: false,
    })
    .use(rehypeStringify)
    .process(note.body)
  return String(output)
}
