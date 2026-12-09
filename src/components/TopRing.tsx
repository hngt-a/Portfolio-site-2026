'use client'

import { useEffect, useRef, useState } from 'react'

// トップ：写真のまわりを標語が右回り（時計回り）に回る（2026-12-09 本人指示）。
// 写真＝白い体（CHIMERIA・志村さん撮影）を正方形に切ったもの。撮影者表記は入れない（本人）。
// 大きさ＝四角の一辺に「肉体を捻転せよ。」、一辺に「現実を降格させよ。」が入るくらい（＝一周に標語が2回）。
// 文字は Shin Hanagata のロゴと同じく mix-blend-difference＝背景の補色に見える。
// JA は日本語（游ゴシック Bold）、EN は英文（Songti）。輪の形はプレビューだけ左下で楕円にも切り替えられる。

const PHOTO = { src: '/top/chimeria-stage-square.jpg', w: 1600, h: 1600, alt: 'CHIMERIA' }
const SHAPES = ['楕円', '四角'] as const // 番号は変えない（0=楕円 1=四角）
// 日本語の輪の書体を比べる（12/9 本人「游明朝、Songtiと比較したい」）。プレビューだけ切り替え
const JA_FONTS = [['ring-ja', '游ゴシック'], ['ring-ja-mincho', '游明朝'], ['ring-ja-songti', 'Songti']] as const
const TEXT = {
    ja: '肉体を捻転せよ。現実を降格させよ。',
    en: 'TWIST THIS BODY ・ DEMOTE THIS REALITY ・ ',
}
const LAPS_TEXT = 3 // 一周に標語が何回入るか（12/9 本人「もっと小さく、2/3位」＝2→3）
const SECONDS_PER_LAP = 60

export function TopRing({ lang }: { lang: 'ja' | 'en' }) {
    const box = useRef<HTMLDivElement>(null)
    const img = useRef<HTMLImageElement>(null)
    const pathRef = useRef<SVGPathElement>(null)
    const tpRef = useRef<SVGTextPathElement>(null)
    const unitRef = useRef<SVGTextElement>(null)
    const [shape, setShape] = useState(1) // 既定＝四角（12/9 本人「四角がどっちかというといい」）
    const [fs, setFs] = useState(28)
    const [jf, setJf] = useState(0)
    const [geo, setGeo] = useState({ W: 0, H: 0, d: '' })
    const [len, setLen] = useState(0)
    const preview = process.env.NEXT_PUBLIC_VERCEL_ENV !== 'production'

    useEffect(() => {
        const s = Number(window.localStorage.getItem('topShape2') ?? 1)
        // eslint-disable-next-line react-hooks/set-state-in-effect
        if (s === 0 || s === 1) setShape(s)
        const f = Number(window.localStorage.getItem('ringFont') ?? 0)
        if (f >= 0 && f < JA_FONTS.length) setJf(f)
    }, [])
    useEffect(() => {
        window.localStorage.setItem('topShape2', String(shape))
        window.localStorage.setItem('ringFont', String(jf))
    }, [shape, jf])

    // 写真の大きさから輪の道を作る（写真は箱の真ん中）
    useEffect(() => {
        const b = box.current, im = img.current
        if (!b || !im) return
        const calc = () => {
            const W = b.clientWidth, H = b.clientHeight
            const w = im.clientWidth, h = im.clientHeight
            const x0 = (W - w) / 2, y0 = (H - h) / 2
            const cx = x0 + w / 2, cy = y0 + h / 2
            let d = ''
            if (shape === 0) {
                const rx = Math.min((w / 2) * 1.18 + fs, W / 2 - fs * 0.7), ry = Math.min((h / 2) * 1.2 + fs, H / 2 - fs * 0.7)
                d = `M ${cx - rx} ${cy} A ${rx} ${ry} 0 1 1 ${cx + rx} ${cy} A ${rx} ${ry} 0 1 1 ${cx - rx} ${cy} Z`
            } else {
                // 写真の縁から少し外。角は丸めて文字が曲がれるように。左上から時計回り
                const m = fs * 0.9, k = fs * 1.1
                const L = x0 - m, T = y0 - m, R = x0 + w + m, B = y0 + h + m
                d = `M ${L + k} ${T} H ${R - k} Q ${R} ${T} ${R} ${T + k} V ${B - k} Q ${R} ${B} ${R - k} ${B} H ${L + k} Q ${L} ${B} ${L} ${B - k} V ${T + k} Q ${L} ${T} ${L + k} ${T} Z`
            }
            setGeo({ W, H, d })
        }
        const ro = new ResizeObserver(calc)
        ro.observe(b)
        ro.observe(im)
        if (im.complete) calc()
        im.addEventListener('load', calc)
        return () => { ro.disconnect(); im.removeEventListener('load', calc) }
    }, [shape, fs])

    // 標語1回ぶんが道の 1/2 になる文字の大きさに合わせる（数回で落ち着く）
    useEffect(() => {
        const p = pathRef.current, u = unitRef.current
        if (!p || !u || !geo.d) return
        const P = p.getTotalLength(), U = u.getComputedTextLength()
        if (!P || !U) return
        const want = fs * (P / LAPS_TEXT) / U
        if (Math.abs(want - fs) / fs > 0.02) setFs(Math.max(12, Math.min(72, want)))
        else setLen(P)
    }, [geo, fs, lang, jf])

    // 右回り：道は時計回りに引いてあるので、startOffset を増やす
    useEffect(() => {
        const tp = tpRef.current
        if (!tp || !len) return
        const unit = len / LAPS_TEXT
        if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
        let raf = 0, off = 0, last = performance.now()
        const tick = (now: number) => {
            const dt = (now - last) / 1000
            last = now
            off = (off + (dt * len) / SECONDS_PER_LAP) % unit
            tp.setAttribute('startOffset', String(off - unit))
            raf = requestAnimationFrame(tick)
        }
        raf = requestAnimationFrame(tick)
        return () => cancelAnimationFrame(raf)
    }, [len])

    const text = TEXT[lang]
    const fontClass = lang === 'ja' ? JA_FONTS[jf][0] : 'ring-en'

    return (
        <div ref={box} className="relative w-full min-h-[calc(100svh-21rem)] flex items-center justify-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
                ref={img}
                src={PHOTO.src}
                width={PHOTO.w}
                height={PHOTO.h}
                alt={PHOTO.alt}
                className="block h-auto w-auto max-h-[44svh] max-w-[62vw] select-none"
                draggable={false}
            />
            <svg
                className="absolute inset-0 w-full h-full pointer-events-none mix-blend-difference overflow-visible"
                width={geo.W}
                height={geo.H}
                aria-hidden="true"
            >
                <defs>
                    <path id="top-ring" ref={pathRef} d={geo.d} />
                </defs>
                {/* 標語1回ぶんの長さを測るための見えない文字 */}
                <text ref={unitRef} className={fontClass} fontSize={fs} opacity={0}>
                    {text}
                </text>
                {len > 0 && (
                    <text className={fontClass} fontSize={fs} fill="#fff" dominantBaseline="middle">
                        <textPath
                            ref={tpRef}
                            href="#top-ring"
                            textLength={(len / LAPS_TEXT) * (LAPS_TEXT + 1)}
                            lengthAdjust="spacing"
                        >
                            {text.repeat(LAPS_TEXT + 1)}
                        </textPath>
                    </text>
                )}
            </svg>

            {preview && (
                <div className="fixed left-3 bottom-3 z-50 flex flex-wrap gap-1 text-[11px]">
                    <span className="self-center opacity-70 mr-1">輪</span>
                    {SHAPES.map((s, i) => (
                        <button key={s} onClick={() => setShape(i)}
                            className={`px-2 py-1 rounded-full border border-white/60 ${i === shape ? 'bg-white text-black' : 'bg-black/50 text-white'}`}>
                            {s}
                        </button>
                    ))}
                    {lang === 'ja' && (<>
                        <span className="self-center opacity-70 ml-2 mr-1">書体</span>
                        {JA_FONTS.map(([, n], i) => (
                            <button key={n} onClick={() => setJf(i)}
                                className={`px-2 py-1 rounded-full border border-white/60 ${i === jf ? 'bg-white text-black' : 'bg-black/50 text-white'}`}>
                                {n}
                            </button>
                        ))}
                    </>)}
                </div>
            )}
        </div>
    )
}
