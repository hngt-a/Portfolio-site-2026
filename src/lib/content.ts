// サイトの中身は content/（vault の Site/ の写し）の Markdown から読む
import fs from 'fs'
import path from 'path'
import matter from 'gray-matter'
import { renderMarkdown } from './markdown'

export type Lang = 'ja' | 'en'

export interface WorkItem {
    id: string
    title: string
    slug: string
    year: string
    coverImage: string
    meta: Record<string, string>
    order: number
}

const ROOT = path.join(process.cwd(), 'content')
export const IMAGE_BASE = process.env.SITE_IMAGE_BASE || '/site-images'

const imageUrl = (p: string) => (!p ? '' : /^https?:\/\//.test(p) ? p : `${IMAGE_BASE}/${p}`)

function readFile(kind: 'works' | 'pages', slug: string, lang: Lang) {
    const f = path.join(ROOT, kind, `${slug}.${lang}.md`)
    if (!fs.existsSync(f)) return undefined
    return matter(fs.readFileSync(f, 'utf8'))
}

function toWork(slug: string, lang: Lang, data: Record<string, unknown>): WorkItem {
    const meta: Record<string, string> = {}
    if (data.type) meta.Type = String(data.type)
    if (data.description) meta.Description = String(data.description)
    return {
        id: `${slug}-${lang}`,
        title: String(data.title ?? slug),
        slug,
        year: String(data.year ?? ''),
        coverImage: imageUrl(String(data.cover ?? '')),
        meta,
        order: Number(data.order ?? 999),
    }
}

export function getWorkItems(lang: Lang): WorkItem[] {
    const dir = path.join(ROOT, 'works')
    if (!fs.existsSync(dir)) return []
    return fs
        .readdirSync(dir)
        .filter((f) => f.endsWith(`.${lang}.md`))
        .map((f) => {
            const slug = f.slice(0, -`.${lang}.md`.length)
            const { data } = readFile('works', slug, lang)!
            return { show: data.show !== false, work: toWork(slug, lang, data) }
        })
        .filter((x) => x.show)
        .map((x) => x.work)
        .sort((a, b) => a.order - b.order)
}

export function getWork(slug: string, lang: Lang) {
    const file = readFile('works', slug, lang)
    if (!file || file.data.show === false) return undefined
    return { work: toWork(slug, lang, file.data), html: renderMarkdown(file.content, imageUrl) }
}

export function getStaticPage(slug: string, lang: Lang) {
    const file = readFile('pages', slug, lang)
    if (!file) return undefined
    return { title: String(file.data.title ?? slug), html: renderMarkdown(file.content, imageUrl) }
}
