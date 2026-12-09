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
// 並び＝作品・CV・告知・ステートメント・連絡先（トップの輪・縦メニューで使う）
export const MENU_ORDER = ['works', 'cv', 'upcoming', 'statement', 'contact'].map((p) => navItems.find((i) => i.path === p)!)
export const menuLabel = labelOf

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

// トップの見え方をプレビューで切り替える（12/9 本人「全部トグルできるようにしたい」）
// menu：0 写真の下（今の形）／1 右上（ほかのページと同じ）／2 下に一列／3 無し（写真を押すと作品へ）／4 右上に ▶ だけ（押すと ▼ になって開く。PC もスマホも。12/9 本人）。name：1 花形槙を出す／0 出さない
// ringMenu：写真か輪にホバーすると標語がメニューに変わる（1 する／0 しない）。scroll：スクロールした先に縦のメニュー（1 出す／2 スマホだけ／0 出さない）（12/9 本人「ホバー＝PC、下スクロール＝スマホ」）
const LAYOUT0 = { menu: 4, name: 1, ringMenu: 1, scroll: 1 } // 12/9 21:56 本人の規定：▶だけ・名前を出す・ホバーで輪がメニュー・縦メニューを出す
type Layout = typeof LAYOUT0
const PREVIEW = process.env.NEXT_PUBLIC_VERCEL_ENV !== 'production'
export function useTopLayout(): [Layout, (v: Partial<Layout>) => void] {
    const [l, setL] = React.useState<Layout>(LAYOUT0)
    React.useEffect(() => {
        if (!PREVIEW) return
        const read = () => {
            try {
                const v = JSON.parse(window.localStorage.getItem('topLayout') ?? 'null')
                if (v && typeof v === 'object') setL({ ...LAYOUT0, ...v })
            } catch { /* 壊れた値は無視 */ }
        }
        read()
        window.addEventListener('toplayout', read)
        return () => window.removeEventListener('toplayout', read)
    }, [])
    const set = (v: Partial<Layout>) => {
        const n = { ...l, ...v }
        window.localStorage.setItem('topLayout', JSON.stringify(n))
        setL(n)
        window.dispatchEvent(new Event('toplayout'))
    }
    return [l, set]
}

export const Navigation = ({ lang }: { lang: string }) => {
    const pathname = usePathname()
    // const isEn = lang === 'en' // Not strictly needed for top nav if we just link
    const [isOpen, setIsOpen] = React.useState(false)

    // Close mobile menu when route changes
    React.useEffect(() => {
        setIsOpen(false)
    }, [pathname])

    // トップ（ランディング）では右上のメニューを出さない。メニューは写真の下（TopMenu）
    const isTopPage = /^\/[a-z]{2}\/?$/.test(pathname)
    const [tl] = useTopLayout()
    const isTop = isTopPage && tl.menu !== 1 // 「右上」を選んだ時は、トップでもほかのページと同じヘッダー
    const hideName = isTopPage && tl.name === 0
    const toggleMode = isTopPage && tl.menu === 4
    const [openT, setOpenT] = React.useState(false)
    React.useEffect(() => { setOpenT(false) }, [pathname, toggleMode])

    return (
        <>
            <nav className="w-full py-6 px-4 md:px-8 flex justify-between items-center z-50 sticky top-0 mix-blend-difference text-white">
                {/* 名前：日本語サイトは「花形槙」を Songti で（12/9 本人）。英語は今の筆記体 */}
                {toggleMode ? (
                    // 「▶だけ」：名前の代わりに左上に ▶。押すと ▼ に回ってメニューが開く（12/9 本人「名前消して、トグルメニューを左上に」「もっと鋭角の正三角形」）
                    <button onClick={() => setOpenT(!openT)} aria-expanded={openT} aria-label={lang === 'ja' ? 'メニュー' : 'Menu'}
                        className="w-8 h-8 -ml-1 flex items-center justify-center hover:opacity-60">
                        <svg viewBox="0 0 20 20" className={cn("w-[14px] h-[14px] transition-transform duration-200", openT && "rotate-90")} aria-hidden="true">
                            <polygon points="3.5,1.5 3.5,18.5 18.2,10" fill="currentColor" />
                        </svg>
                    </button>
                ) : (
                <div className={cn("relative group", hideName && "invisible", lang === 'ja' ? "font-chimeria italic text-[1.9rem] tracking-[0.15em]" : "font-pinyon text-[2.475rem]")}>
                    <Link href={`/${lang}`} className="hover:!text-white hover:!bg-transparent hover:opacity-100">
                        {lang === 'ja' ? '花形槙' : 'Shin Hanagata'}
                    </Link>
                </div>
                )}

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
            {/* ▶ で開くメニュー。写真や輪に重なっても読めるよう黒地にする */}
            {toggleMode && openT && (
                <ul className="top-menu menu-gothic fixed left-3 md:left-7 top-[4.5rem] z-50 bg-black/90 text-white px-4 py-3 flex flex-col items-start gap-0.5 tracking-[0.08em] leading-[1.6]" style={{ fontSize: '14px' }}>
                    {[...navItems.filter((i) => i.path === 'works' || i.path === 'cv'), ...navItems.filter((i) => i.path !== 'works' && i.path !== 'cv')].map((item) => (
                        <li key={item.path}>
                            <Link href={`/${lang}/${item.path}`} className="px-1 hover:bg-white hover:text-black transition-all">
                                {labelOf(item, lang)}
                            </Link>
                        </li>
                    ))}
                    <li className="flex gap-3 pt-1.5">
                        <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="block hover:opacity-60"><InstagramIcon className="w-4 h-4" /></a>
                        <a href={X_URL} target="_blank" rel="noopener noreferrer" aria-label="X" className="block hover:opacity-60"><XIcon className="w-[14px] h-[14px]" /></a>
                    </li>
                </ul>
            )}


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

// トップの写真の下に並べるメニュー（12/9）。2段：作品・CV ／ 告知・ステートメント・連絡先・Instagram・X。画面の下端に付く。言語の切り替えは右上
// 大きさ＝作品・CV 44px、ほか 30px（12/9 本人）。書体（游ゴシック／Songti）はプレビューだけ右下で選べる
const MENU_FONTS = [['menu-gothic', '游ゴシック Bold'], ['font-chimeria', 'Songti']] as const
// スマホでは 0.7 倍まで縮む
const px = (n: number) => `clamp(${Math.round(n * 0.7)}px, ${n / 13}vw, ${n}px)`
const ROW_SIZE = [36, 24] // 12/9 本人「もうちょい小さく」（44/30→36/24）
const MENU_POS = ['写真の下', '右上', '下に一列', '無し', '▶だけ'] as const
export const TopMenu = ({ lang }: { lang: string }) => {
    const by = (p: string) => navItems.find((i) => i.path === p)!
    const [tl, setTl] = useTopLayout()
    const rows = tl.menu === 2
        ? [[by('works'), by('cv'), by('upcoming'), by('statement'), by('contact')]]
        : [[by('works'), by('cv')], [by('upcoming'), by('statement'), by('contact')]]
    const size = (r: number) => (tl.menu === 2 ? ROW_SIZE[1] : ROW_SIZE[r])
    const iconRow = rows.length - 1
    const [mf, setMf] = React.useState(0)
    React.useEffect(() => {
        const f = Number(window.localStorage.getItem('menuFont') ?? 0)
        if (f === 0 || f === 1) setMf(f)
    }, [])
    const pickF = (i: number) => { setMf(i); window.localStorage.setItem('menuFont', String(i)) }
    const btn = (on: boolean) => `px-2 py-1 rounded-full border border-white/60 ${on ? 'bg-white text-black' : 'bg-black/50 text-white'}`
    return (
        <>
            {(tl.menu === 0 || tl.menu === 2) && (
            <nav aria-label="Main" className={cn("top-menu mix-blend-difference text-white mt-10 mb-2", MENU_FONTS[mf][0])} style={{ fontSize: px(24) }}>
                {rows.map((row, r) => (
                    <ul key={r} className="flex flex-wrap justify-center items-center gap-x-[1.2em] tracking-[0.08em] leading-[1.9]" style={{ fontSize: px(size(r)) }}>
                        {row.map((item) => (
                            <li key={item.path}>
                                <Link href={`/${lang}/${item.path}`} className="px-1 hover:bg-white hover:text-black transition-all">
                                    {labelOf(item, lang)}
                                </Link>
                            </li>
                        ))}
                        {r === iconRow && (<>
                            <li>
                                <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="block hover:opacity-60">
                                    <InstagramIcon className="w-[0.9em] h-[0.9em]" />
                                </a>
                            </li>
                            <li>
                                <a href={X_URL} target="_blank" rel="noopener noreferrer" aria-label="X" className="block hover:opacity-60">
                                    <XIcon className="w-[0.8em] h-[0.8em]" />
                                </a>
                            </li>
                        </>)}
                    </ul>
                ))}
            </nav>
            )}
            {PREVIEW && (
                <div className="fixed right-3 bottom-24 z-50 flex flex-col items-end gap-1 text-[11px] not-italic">
                    <div className="flex flex-wrap justify-end gap-1">
                        <span className="self-center opacity-70 mr-1">メニュー位置</span>
                        {MENU_POS.map((n, i) => (
                            <button key={n} onClick={() => setTl({ menu: i })} className={btn(i === tl.menu)}>{n}</button>
                        ))}
                    </div>
                    <div className="flex flex-wrap justify-end gap-1">
                        <span className="self-center opacity-70 mr-1">ホバーで輪がメニュー</span>
                        {['する', 'しない'].map((n, i) => (
                            <button key={n} onClick={() => setTl({ ringMenu: i === 0 ? 1 : 0 })} className={btn((i === 0) === (tl.ringMenu === 1))}>{n}</button>
                        ))}
                        <span className="self-center opacity-70 ml-2 mr-1">スクロールで縦メニュー</span>
                        {([['出す', 1], ['スマホだけ', 2], ['出さない', 0]] as const).map(([n, v]) => (
                            <button key={n} onClick={() => setTl({ scroll: v })} className={btn(tl.scroll === v)}>{n}</button>
                        ))}
                    </div>
                    <div className="flex flex-wrap justify-end gap-1">
                        <span className="self-center opacity-70 mr-1">名前</span>
                        {['出す', '消す'].map((n, i) => (
                            <button key={n} onClick={() => setTl({ name: i === 0 ? 1 : 0 })} className={btn((i === 0) === (tl.name === 1))}>{n}</button>
                        ))}
                        <span className="self-center opacity-70 ml-2 mr-1">メニュー書体</span>
                        {MENU_FONTS.map(([, n], i) => (
                            <button key={n} onClick={() => pickF(i)} className={btn(i === mf)}>{n}</button>
                        ))}
                    </div>
                </div>
            )}
        </>
    )
}

// スクロールした先に縦に並ぶメニュー（12/9 本人「スクロールしたら縦にメニューが並んでるとかはありかも」）
export const TopScrollMenu = ({ lang }: { lang: string }) => {
    const [tl] = useTopLayout()
    // スクロールして見えてきたら、ふっと現れる
    const ref = React.useRef<HTMLElement>(null)
    const [seen, setSeen] = React.useState(false)
    React.useEffect(() => {
        const el = ref.current
        if (!el) return
        const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) setSeen(true) }, { threshold: 0.25 })
        io.observe(el)
        return () => io.disconnect()
    }, [tl.scroll])
    if (tl.scroll === 0) return null
    return (
        <nav ref={ref} aria-label="Menu" className={cn("top-menu menu-gothic mix-blend-difference text-white flex justify-center py-[18svh] transition-all duration-700", tl.scroll === 2 && "min-[740px]:hidden", seen ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6")}>
            <ul className="flex flex-col items-center gap-[0.6em] tracking-[0.08em] leading-[1.4]" style={{ fontSize: px(28) }}>
                {MENU_ORDER.map((item) => (
                    <li key={item.path}>
                        <Link href={`/${lang}/${item.path}`} className="px-1 hover:bg-white hover:text-black transition-all">{labelOf(item, lang)}</Link>
                    </li>
                ))}
                <li className="flex gap-[0.8em] pt-[0.3em]">
                    <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="block hover:opacity-60"><InstagramIcon className="w-[0.9em] h-[0.9em]" /></a>
                    <a href={X_URL} target="_blank" rel="noopener noreferrer" aria-label="X" className="block hover:opacity-60"><XIcon className="w-[0.8em] h-[0.8em]" /></a>
                </li>
            </ul>
        </nav>
    )
}
