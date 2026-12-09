
import Link from 'next/link'
import { getWorkItems } from '@/lib/content'
import { WorksGrid } from '@/components/WorksGrid'
import { TopRing } from '@/components/TopRing'
import type { Metadata } from 'next'
import { DESCRIPTION, SITE_TITLE, alternates, safeLang as toLang } from '@/lib/seo'

export async function generateMetadata({
    params,
}: {
    params: Promise<{ lang: string }>
}): Promise<Metadata> {
    const lang = toLang((await params).lang)
    return {
        title: { absolute: SITE_TITLE },
        description: DESCRIPTION[lang],
        alternates: alternates(lang, ''),
        openGraph: { locale: lang === 'ja' ? 'ja_JP' : 'en_US', description: DESCRIPTION[lang] },
    }
}



export default async function TopPage({
    params,
}: {
    params: Promise<{ lang: string }>
}) {
    const { lang } = await params
    // Validate Lang
    const safeLang = (lang === 'en' || lang === 'ja') ? lang : 'ja'

    const works = getWorkItems(safeLang)

    return (
        <div className="space-y-8">
            {/* トップ：写真のまわりを標語が回る → Statement へ（12/9） */}
            <section className="flex flex-col items-center select-none">
                <h1 className="sr-only">TWIST THIS BODY / DEMOTE THIS REALITY — 肉体を捻転せよ。現実を降格させよ。</h1>
                <TopRing lang={safeLang} />
                <Link
                    href={`/${safeLang}/statement`}
                    className="font-chimeria not-italic -mt-6 mb-8 text-sm tracking-[0.3em] underline underline-offset-8 decoration-1 px-2"
                >
                    STATEMENT →
                </Link>
            </section>

            <section>
                {/* Maybe a hidden H1 for SEO */}
                <h2 className="sr-only">Works</h2>
                <WorksGrid works={works} lang={safeLang} />
            </section>
        </div>
    )
}
