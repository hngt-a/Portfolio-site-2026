import { Marked, type Tokens } from 'marked'

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

function youtubeId(url: string): string | null {
    const m = url.match(/(?:youtube\.com\/(?:embed\/|watch\?v=)|youtu\.be\/)([\w-]{6,})/)
    return m ? m[1] : null
}

function vimeoId(url: string): string | null {
    const m = url.match(/vimeo\.com\/(?:video\/)?(\d+)/)
    return m ? m[1] : null
}

/** Markdown → HTML。画像は figure、行にURLだけの YouTube/Vimeo は埋め込みにする */
export function renderMarkdown(src: string, imageUrl: (p: string) => string): string {
    const marked = new Marked({ gfm: true, breaks: true })
    marked.use({
        renderer: {
            image({ href, text }: Tokens.Image) {
                // Obsidian の書き方 ![説明|幅](ファイル) の幅を受ける
                const m = (text || '').match(/^(.*?)\|(\d+)$/)
                const alt = m ? m[1] : text || ''
                const style = m ? ` style="max-width:${m[2]}px"` : ''
                const cap = alt ? `<figcaption>${esc(alt)}</figcaption>` : ''
                return `<figure${style}><img src="${esc(imageUrl(href))}" alt="${esc(alt)}" loading="lazy" />${cap}</figure>`
            },
            paragraph(token: Tokens.Paragraph) {
                const raw = token.raw.trim()
                if (/^https?:\/\/\S+$/.test(raw)) {
                    const yt = youtubeId(raw)
                    if (yt) return `<div class="md-embed"><iframe src="https://www.youtube.com/embed/${yt}?rel=0" title="YouTube" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen loading="lazy"></iframe></div>\n`
                    const vm = vimeoId(raw)
                    if (vm) return `<div class="md-embed"><iframe src="https://player.vimeo.com/video/${vm}" title="Vimeo" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen loading="lazy"></iframe></div>\n`
                    return `<p><a href="${esc(raw)}" target="_blank" rel="noopener noreferrer">${esc(raw)}</a></p>\n`
                }
                // 画像だけの段落は figure をそのまま出す（p で包まない）
                const inner = this.parser.parseInline(token.tokens)
                if (token.tokens.every((t) => t.type === 'image' || (t.type === 'text' && !t.raw.trim()) || t.type === 'br')) return inner + '\n'
                return `<p>${inner}</p>\n`
            },
            link({ href, tokens }: Tokens.Link) {
                const inner = this.parser.parseInline(tokens)
                const ext = /^https?:\/\//.test(href)
                return `<a href="${esc(href)}"${ext ? ' target="_blank" rel="noopener noreferrer"' : ''}>${inner}</a>`
            },
        },
    })
    return marked.parse(src, { async: false }) as string
}
