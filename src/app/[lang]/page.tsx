
import Link from 'next/link'
import { getWorkItems } from '@/lib/content'
import { WorksGrid } from '@/components/WorksGrid'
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
            {/* トップ：標語 → そのまま Statement へ */}
            <section className="font-chimeria min-h-[calc(100svh-9rem)] flex flex-col justify-center items-center text-center not-italic select-none">
                <h1 className="font-bold tracking-[0.06em] leading-[1.1] whitespace-nowrap text-[clamp(1.35rem,6vw,4.2rem)]">
                    TWIST THIS BODY
                    <br />
                    DEMOTE THIS REALITY
                </h1>
                <p className="mt-6 font-bold tracking-[0.2em] text-[clamp(0.85rem,2.6vw,1.6rem)]">
                    肉体を捻転せよ。現実を降格させよ。
                </p>
                <Link
                    href={`/${safeLang}/statement`}
                    className="mt-12 text-sm tracking-[0.3em] underline underline-offset-8 decoration-1 px-2"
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
