'use client'

import React from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs))
}

// 日本語サイトはメニューも日本語（12/9 本人）。Upcoming＝告知（本人）。連絡先は本人「連絡先？」＝仮
const navItems = [
    { label: 'Upcoming', ja: '告知', path: 'upcoming' },
    { label: 'Works', ja: '作品', path: 'works' },
    { label: 'CV', ja: 'CV', path: 'cv' },
    { label: 'Statement', ja: 'ステートメント', path: 'statement' },
    { label: 'Contact', ja: '連絡先', path: 'contact' },
]
const labelOf = (item: (typeof navItems)[number], lang: string) => (lang === 'ja' ? item.ja : item.label)

const INSTAGRAM_URL = 'https://www.instagram.com/shin.hanagata'
const X_URL = 'https://x.com/a_hngt' // contact ページと同じ

const InstagramIcon = ({ className }: { className?: string }) => (
    <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className={className}
    >
        <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
        <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
        <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
    </svg>
)

export const Navigation = ({ lang }: { lang: string }) => {
    const pathname = usePathname()
    // const isEn = lang === 'en' // Not strictly needed for top nav if we just link
    const [isOpen, setIsOpen] = React.useState(false)

    // Close mobile menu when route changes
    React.useEffect(() => {
        setIsOpen(false)
    }, [pathname])

    // トップ（ランディング）では右上のメニューを出さない。メニューは写真の下（TopMenu）
    const isTop = /^\/[a-z]{2}\/?$/.test(pathname)

    return (
        <>
            <nav className="w-full py-6 px-4 md:px-8 flex justify-between items-center z-50 sticky top-0 mix-blend-difference text-white">
                {/* 名前：日本語サイトは「花形槙」を Songti で（12/9 本人）。英語は今の筆記体 */}
                <div className={cn("relative group", lang === 'ja' ? "font-chimeria italic text-[1.9rem] tracking-[0.15em]" : "font-pinyon text-[2.475rem]")}>
                    <Link href={`/${lang}`} className="hover:!text-white hover:!bg-transparent hover:opacity-100">
                        {lang === 'ja' ? '花形槙' : 'Shin Hanagata'}
                    </Link>
                </div>

                {/* DESKTOP MENU (> 700px) */}
                <ul className={cn("hidden gap-4 text-sm items-center", isTop ? "flex" : "min-[740px]:flex")}>
                    {!isTop && navItems.map((item) => {
                        const href = item.path === '' ? `/${lang}` : `/${lang}/${item.path}`
                        const isActive = pathname === href || pathname.startsWith(href + '/')

                        return (
                            <li key={item.path}>
                                <Link
                                    href={href}
                                    className={cn(
                                        "transition-all decoration-1 underline-offset-4 hover:bg-white hover:text-black hover:no-underline px-1",
                                        isActive ? "underline font-bold opacity-100" : "opacity-100"
                                    )}
                                >
                                    {labelOf(item, lang)}
                                </Link>
                            </li>
                        )
                    })}
                    {/* Instagram（トップでは真ん中のメニューにある） */}
                    <li className={cn(isTop && "hidden")}>
                        <a
                            href={INSTAGRAM_URL}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label="Instagram"
                            className="block transition-opacity hover:opacity-60"
                        >
                            <InstagramIcon className="w-5 h-5" />
                        </a>
                    </li>
                    {/* Language Switcher */}
                    <li>
                        <Link
                            href={pathname.replace(`/${lang}`, `/${lang === 'en' ? 'ja' : 'en'}`)}
                            className="transition-all border border-white rounded-full w-8 h-8 flex items-center justify-center text-xs hover:bg-white hover:text-black"
                        >
                            {lang === 'en' ? 'JA' : 'EN'}
                        </Link>
                    </li>
                </ul>

                {/* MOBILE TOGGLE (<= 700px) */}
                <button
                    className={cn("min-[740px]:hidden z-50 relative p-2", isTop && "hidden")}
                    onClick={() => setIsOpen(!isOpen)}
                    aria-label="Toggle menu"
                >
                    <div className="w-6 flex flex-col items-end gap-1.5">
                        <span className={cn("block w-full h-0.5 bg-white transition-transform duration-300", isOpen && "rotate-45 translate-y-2")} />
                        <span className={cn("block w-full h-0.5 bg-white transition-opacity duration-300", isOpen && "opacity-0")} />
                        <span className={cn("block w-full h-0.5 bg-white transition-transform duration-300", isOpen && "-rotate-45 -translate-y-2")} />
                    </div>
                </button>
            </nav>

            {/* MOBILE OVERLAY */}
            <div
                className={cn(
                    "fixed inset-0 bg-black z-40 transition-all duration-300 flex flex-col items-center justify-center gap-8 min-[740px]:hidden",
                    isOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
                )}
            >
                <ul className="flex flex-col items-center gap-8 text-xl">
                    {navItems.map((item) => {
                        const href = item.path === '' ? `/${lang}` : `/${lang}/${item.path}`
                        const isActive = pathname === href || pathname.startsWith(href + '/')

                        return (
                            <li key={item.path}>
                                <Link
                                    href={href}
                                    className={cn(
                                        "transition-all decoration-1 underline-offset-8 hover:bg-white hover:text-black hover:no-underline px-2",
                                        isActive ? "underline font-bold" : ""
                                    )}
                                >
                                    {labelOf(item, lang)}
                                </Link>
                            </li>
                        )
                    })}
                    {/* Instagram Mobile */}
                    <li>
                        <a
                            href={INSTAGRAM_URL}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label="Instagram"
                            className="block transition-opacity hover:opacity-60"
                        >
                            <InstagramIcon className="w-5 h-5" />
                        </a>
                    </li>
                    {/* Language Switcher Mobile */}
                    <li className="mt-4">
                        <Link
                            href={pathname.replace(`/${lang}`, `/${lang === 'en' ? 'ja' : 'en'}`)}
                            className="border border-white rounded-full w-12 h-12 flex items-center justify-center text-sm transition-all hover:bg-white hover:text-black"
                        >
                            {lang === 'en' ? 'JA' : 'EN'}
                        </Link>
                    </li>
                </ul>
            </div>
        </>
    )
}

const XIcon = ({ className }: { className?: string }) => (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
)

// トップの写真の下に並べるメニュー（12/9）。3段：作品・CV ／ 告知・ステートメント・連絡先 ／ Instagram・X。言語の切り替えは右上
// 書体（游ゴシック／Songti）と大きさは、プレビューだけ右下で選べる（12/9 本人「フォントサイズは選べるようにしたい」）
const MENU_FONTS = [['', '游ゴシック'], ['font-chimeria', 'Songti']] as const
const MENU_SIZES = [24, 30, 36, 44, 52] as const
export const TopMenu = ({ lang }: { lang: string }) => {
    const by = (p: string) => navItems.find((i) => i.path === p)!
    const rows = [[by('works'), by('cv')], [by('upcoming'), by('statement'), by('contact')]]
    const [mf, setMf] = React.useState(0)
    const [ms, setMs] = React.useState(36)
    const preview = process.env.NEXT_PUBLIC_VERCEL_ENV !== 'production'
    React.useEffect(() => {
        const f = Number(window.localStorage.getItem('menuFont') ?? 0)
        const z = Number(window.localStorage.getItem('menuSize') ?? 36)
        if (f === 0 || f === 1) setMf(f)
        if ((MENU_SIZES as readonly number[]).includes(z)) setMs(z)
    }, [])
    const pickF = (i: number) => { setMf(i); window.localStorage.setItem('menuFont', String(i)) }
    const pickS = (z: number) => { setMs(z); window.localStorage.setItem('menuSize', String(z)) }
    // スマホでは 0.7 倍
    const size = `clamp(${Math.round(ms * 0.7)}px, ${ms / 13}vw, ${ms}px)`
    return (
        <>
            <nav aria-label="Main" className={cn("top-menu mix-blend-difference text-white -mt-2 mb-10", MENU_FONTS[mf][0])} style={{ fontSize: size }}>
                {rows.map((row, r) => (
                    <ul key={r} className="flex flex-wrap justify-center items-center gap-x-[1.2em] tracking-[0.08em] leading-[1.3]">
                        {row.map((item) => (
                            <li key={item.path}>
                                <Link href={`/${lang}/${item.path}`} className="px-1 hover:bg-white hover:text-black transition-all">
                                    {labelOf(item, lang)}
                                </Link>
                            </li>
                        ))}
                    </ul>
                ))}
                <ul className="flex justify-center items-center gap-x-[1em] mt-[0.3em]">
                    <li>
                        <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="block hover:opacity-60">
                            <InstagramIcon className="w-[0.85em] h-[0.85em]" />
                        </a>
                    </li>
                    <li>
                        <a href={X_URL} target="_blank" rel="noopener noreferrer" aria-label="X" className="block hover:opacity-60">
                            <XIcon className="w-[0.75em] h-[0.75em]" />
                        </a>
                    </li>
                </ul>
            </nav>
            {preview && (
                <div className="fixed right-3 bottom-24 z-50 flex flex-wrap justify-end gap-1 text-[11px] not-italic">
                    <span className="self-center opacity-70 mr-1">メニュー</span>
                    {MENU_FONTS.map(([, n], i) => (
                        <button key={n} onClick={() => pickF(i)}
                            className={`px-2 py-1 rounded-full border border-white/60 ${i === mf ? 'bg-white text-black' : 'bg-black/50 text-white'}`}>{n}</button>
                    ))}
                    {MENU_SIZES.map((z) => (
                        <button key={z} onClick={() => pickS(z)}
                            className={`px-2 py-1 rounded-full border border-white/60 ${z === ms ? 'bg-white text-black' : 'bg-black/50 text-white'}`}>{z}</button>
                    ))}
                </div>
            )}
        </>
    )
}
