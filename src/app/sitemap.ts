import type { MetadataRoute } from 'next'
import { SITE_URL, STATIC_PAGE_TITLES } from '@/lib/seo'
import { getWorkItems } from '@/lib/content'


export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    const langs = ['ja', 'en'] as const
    const paths = ['', '/works', ...Object.keys(STATIC_PAGE_TITLES).map((s) => `/${s}`)]

    for (const w of getWorkItems('ja')) paths.push(`/works/${w.slug}`)

    return paths.flatMap((p) =>
        langs.map((lang) => ({
            url: `${SITE_URL}/${lang}${p}`,
            alternates: {
                languages: { ja: `${SITE_URL}/ja${p}`, en: `${SITE_URL}/en${p}` },
            },
        })),
    )
}
