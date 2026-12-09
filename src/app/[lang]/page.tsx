
import { TopRing } from '@/components/TopRing'
import { TopMenu, TopScrollMenu } from '@/components/Navigation'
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

    return (
        // トップ＝ランディング：写真のまわりを標語が回り、その下にメニュー（12/9）。作品一覧は /works へ
        <>
        <section className="flex flex-col items-center select-none min-h-[calc(100svh-11rem)]">
            <h1 className="sr-only">TWIST THIS BODY / DEMOTE THIS REALITY — 肉体を捻転せよ。現実を降格させよ。</h1>
            <TopRing lang={safeLang} />
            <TopMenu lang={safeLang} />
        </section>
        <TopScrollMenu lang={safeLang} />
        </>
    )
}
