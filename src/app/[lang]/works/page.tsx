import { getWorkItems } from '@/lib/content'
import { WorksGrid } from '@/components/WorksGrid'
import type { Metadata } from 'next'
import { DESCRIPTION, alternates, safeLang as toLang } from '@/lib/seo'

// 作品一覧（12/9 トップをランディングにしたので、ここへ移した）
export async function generateMetadata({
    params,
}: {
    params: Promise<{ lang: string }>
}): Promise<Metadata> {
    const lang = toLang((await params).lang)
    return {
        title: 'Works',
        description: DESCRIPTION[lang],
        alternates: alternates(lang, '/works'),
    }
}

export default async function WorksPage({
    params,
}: {
    params: Promise<{ lang: string }>
}) {
    const lang = toLang((await params).lang)
    const works = getWorkItems(lang)
    return (
        <section>
            <h1 className="sr-only">Works</h1>
            <WorksGrid works={works} lang={lang} />
        </section>
    )
}
