import type { Metadata } from "next"
import { Shell } from "@/components/shell"
import { summaries } from "@/lib/content"
import { siteMode, siteTitle, siteUrl, repoUrl } from "@/lib/config"
import "./tokens.css"
import "./globals.css"
import "katex/dist/katex.min.css"
export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: siteTitle, template: `%s · ${siteTitle}` },
  description: "关于智能系统、产品、工程与个人成长的持续思考。",
  robots: siteMode === "private" ? { index: false, follow: false } : { index: true, follow: true },
}
const boot = `(function(){var d=document.documentElement,p='nocturne',c='dark';try{var s=localStorage.getItem('wiki-preset'),t=localStorage.getItem('wiki-color');if(['nocturne','folio','swiss','garden'].includes(s))p=s;if(t==='light'||t==='dark')c=t}catch(e){}d.dataset.themePreset=p;d.dataset.theme=c;d.classList.toggle('dark',c==='dark')})();`
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="zh-CN"
      data-theme-preset="nocturne"
      data-theme="dark"
      data-site-mode={siteMode}
      className="dark"
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: boot }} />
      </head>
      <body>
        <a className="skip-link" href="#main">
          跳到正文
        </a>
        <Shell notes={summaries()} mode={siteMode} title={siteTitle} repo={repoUrl}>
          {children}
        </Shell>
      </body>
    </html>
  )
}
