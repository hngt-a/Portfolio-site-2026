import type { MetadataRoute } from 'next'
import { SITE_URL, STATIC_PAGE_TITLES } from '@/lib/seo'
import { getWorkItems } from '@/lib/notion'

export const dynamic = 'force-dynamic'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    const langs = ['ja', 'en'] as const
    const paths = ['', ...Object.keys(STATIC_PAGE_TITLES).map((s) => `/${s}`)]

    // 作品ページは作品一覧から（取れなければ固定ページだけ出す）
    try {
        const works = await getWorkItems('ja')
        for (const w of works) if (w.slug) paths.push(`/works/${w.slug}`)
    } catch (e) {
        console.error('sitemap: works fetch failed', e)
    }

    return paths.flatMap((p) =>
        langs.map((lang) => ({
            url: `${SITE_URL}/${lang}${p}`,
            alternates: {
                languages: { ja: `${SITE_URL}/ja${p}`, en: `${SITE_URL}/en${p}` },
            },
        })),
    )
}
