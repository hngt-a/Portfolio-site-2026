import type { Metadata } from 'next'
import { headers } from 'next/headers'
import { SITE_URL, SITE_TITLE, DESCRIPTION, personJsonLd } from '@/lib/seo'
import { Pinyon_Script, Noto_Sans_JP } from 'next/font/google'
import { Analytics } from '@vercel/analytics/next'
// Import react-notion-x styles
import 'react-notion-x/src/styles.css'
import './globals.css'
import 'prismjs/themes/prism-tomorrow.css' // Optional for code blocks
import 'katex/dist/katex.min.css' // Optional for math

const pinyon = Pinyon_Script({
  weight: '400',
  subsets: ['latin'],
  variable: '--font-pinyon'
})

const notoSans = Noto_Sans_JP({
  subsets: ['latin'],
  variable: '--font-noto'
})

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_TITLE,
    template: `%s｜${SITE_TITLE}`,
  },
  description: DESCRIPTION.ja,
  openGraph: {
    title: SITE_TITLE,
    description: DESCRIPTION.ja,
    url: SITE_URL,
    siteName: SITE_TITLE,
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 800,
      },
    ],
    locale: 'ja_JP',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: SITE_TITLE,
    description: DESCRIPTION.ja,
    images: ['/og-image.jpg'],
  },
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  // proxy.ts が URL の言語を x-lang に入れる（/ja → ja）
  const lang = (await headers()).get('x-lang') === 'ja' ? 'ja' : 'en'
  return (
    <html lang={lang}>
      <body className={`${notoSans.variable} ${pinyon.variable} font-sans`}>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd) }}
        />
        {children}
        <Analytics />
      </body>
    </html>
  )
}
