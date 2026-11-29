
import { getStaticPage } from '@/lib/content'
import { MarkdownBody } from '@/components/MarkdownBody'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { DESCRIPTION, STATIC_PAGE_TITLES, alternates, safeLang as toLang } from '@/lib/seo'

export async function generateMetadata({
    params,
}: {
    params: Promise<{ lang: string, staticSlug: string }>
}): Promise<Metadata> {
    const { lang: l, staticSlug } = await params
    const lang = toLang(l)
    const title = STATIC_PAGE_TITLES[staticSlug]
    if (!title) return {}
    return {
        title,
        description: DESCRIPTION[lang],
        alternates: alternates(lang, `/${staticSlug}`),
    }
}


export default async function StaticPage({
    params,
}: {
    params: Promise<{ lang: string, staticSlug: string }>
}) {
    const { lang, staticSlug } = await params
    const safeLang = (lang === 'en' || lang === 'ja') ? lang : 'ja'

    const page = getStaticPage(staticSlug, safeLang)
    if (!page) notFound()

    return (
        <div className="max-w-3xl mx-auto animate-in fade-in duration-500 not-italic">
            <MarkdownBody html={page.html} />
        </div>
    )
}
