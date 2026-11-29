// SEO の定数と構造化データ。
// 「花形慎」は誤記。サイトの見える所には出さず、検索エンジン向けの構造化データ（alternateName）にだけ入れる（本人 2026-11-29）。

export const SITE_URL = 'https://www.shinhanagata.com'

export const NAME_JA = '花形槙'
export const NAME_EN = 'Shin Hanagata'
export const SITE_TITLE = `${NAME_JA} Shin Hanagata`

// 説明文は本人がサイトの CV に書いたプロフィール文から取った（言い換えていない）。直すなら本人
export const DESCRIPTION = {
    ja: '花形槙（Shin Hanagata）。1995年東京都生まれ。テクノロジーと資本主義によって徹底的に規格化される「人間」というモジュールに対し、自らの肉体の構造や感覚器を再配線し、存在の変容を起こす「捻転（Twisting）」を実践する。主な受賞に「PRIX ARS ELECTRONICA 2026」Interactive Art+ 部門 Award of Distinction（2026）など。',
    en: 'Born in Tokyo in 1995. Shin Hanagata (花形槙) practices "Twisting"—a physical rewiring of his own anatomical structure and sensorium to trigger existential mutation. Hanagata was awarded the Award of Distinction of Interactive Art+ Category at PRIX ARS ELECTRONICA 2026.',
} as const

// ナビと同じ語を title に使う
export const STATIC_PAGE_TITLES: Record<string, string> = {
    upcoming: 'Upcoming',
    cv: 'CV',
    statement: 'Statement',
    contact: 'Contact',
}

export type Lang = 'ja' | 'en'

export const safeLang = (lang: string): Lang => (lang === 'en' ? 'en' : 'ja')

/** hreflang 用。path は言語の後ろ（'' / '/cv' / '/works/chimeria'）。 */
export function alternates(lang: Lang, path: string) {
    return {
        canonical: `${SITE_URL}/${lang}${path}`,
        languages: {
            ja: `${SITE_URL}/ja${path}`,
            en: `${SITE_URL}/en${path}`,
            'x-default': `${SITE_URL}/en${path}`,
        },
    }
}

export const personJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    '@id': `${SITE_URL}/#person`,
    name: NAME_JA,
    alternateName: ['Shin Hanagata', 'HANAGATA Shin', '花形 槙', 'はながた しん', '花形慎'],
    url: SITE_URL,
    image: `${SITE_URL}/og-image.jpg`,
    birthDate: '1995',
    birthPlace: { '@type': 'Place', name: 'Tokyo, Japan' },
    jobTitle: 'Artist',
    description: DESCRIPTION.en,
    award: ['Prix Ars Electronica 2026, Interactive Art+, Award of Distinction (CHIMERIA)'],
    sameAs: [
        'https://www.instagram.com/shin.hanagata/',
        'https://x.com/a_hngt',
        'https://www.facebook.com/shin.hanagata/',
        'https://www.youtube.com/@ahngt9079',
        'https://ars.electronica.art/negotiatinghumanity/en/view/shin-hanagata-39438ddb450c81449dabc6630bb7ef66/',
    ],
}
