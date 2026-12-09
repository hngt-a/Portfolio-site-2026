'use client'

import { useEffect, useRef, useState } from 'react'

// トップ：写真のまわりを標語がぐるぐる回る（2026-12-09 本人指示）。
// 文字は Shin Hanagata のロゴと同じく mix-blend-difference＝背景の補色に見える。
// JA は「肉体を捻転せよ。現実を降格させよ。」（游ゴシック Bold）、EN は英文（Songti）。
// 輪の形（楕円／写真の縁に沿った四角）と写真は、プレビューだけ右下で切り替えられる。

const PHOTOS = [
    { src: '/top/chimeria-room.jpg', w: 1800, h: 1347, name: '黄色い部屋', alt: 'CHIMERIA' },
    { src: '/top/chimeria-stage.jpg', w: 1800, h: 1200, name: '白い体', alt: 'CHIMERIA' },
] as const
const SHAPES = ['楕円', '四角'] as const // 番号は変えない（0=楕円 1=四角）
const TEXT = {
    ja: '肉体を捻転せよ。現実を降格させよ。',
    en: 'TWIST THIS BODY ・ DEMOTE THIS REALITY ・ ',
}
const SECONDS_PER_LAP = 60

export function TopRing({ lang }: { lang: 'ja' | 'en' }) {
    const box = useRef<HTMLDivElement>(null)
    const img = useRef<HTMLImageElement>(null)
    const pathRef = useRef<SVGPathElement>(null)
    const tpRef = useRef<SVGTextPathElement>(null)
    const unitRef = useRef<SVGTextElement>(null)
    const [pi, setPi] = useState(0)
    const [shape, setShape] = useState(1) // 既定＝四角（12/9 本人「四角がどっちかというといい」）
    const [geo, setGeo] = useState({ W: 0, H: 0, d: '', fs: 20 })
    const [reps, setReps] = useState({ n: 0, len: 0 })
    const preview = process.env.NEXT_PUBLIC_VERCEL_ENV !== 'production'
    const photo = PHOTOS[pi]

    // 保存した選択を読む（画面に出てから）
    useEffect(() => {
        const p = Number(window.localStorage.getItem('topPhoto') ?? 0)
        const s = Number(window.localStorage.getItem('topShape2') ?? 1)
        // eslint-disable-next-line react-hooks/set-state-in-effect
        if (p === 0 || p === 1) setPi(p)
        if (s === 0 || s === 1) setShape(s)
    }, [])
    useEffect(() => {
        window.localStorage.setItem('topPhoto', String(pi))
        window.localStorage.setItem('topShape2', String(shape))
    }, [pi, shape])

    // 写真の大きさから輪の道を作る
    useEffect(() => {
        const b = box.current, im = img.current
        if (!b || !im) return
        const calc = () => {
            const W = b.clientWidth, H = b.clientHeight
            // 写真は箱の真ん中に置いてあるので、位置は箱から決める（測る時期のずれを避ける）
            const w = im.clientWidth, h = im.clientHeight
            const x0 = (W - w) / 2, y0 = (H - h) / 2
            // 12/9 本人「フォントサイズ大きくして回そう」＝前の約2倍
            const fs = Math.max(22, Math.min(54, Math.min(W, H) * 0.064))
            const cx = x0 + w / 2, cy = y0 + h / 2
            let d = ''
            if (shape === 0) {
                // 楕円：写真の角に少しかかるくらい
                // 画面からはみ出さないように（スマホは幅が足りない）
                const rx = Math.min((w / 2) * 1.18 + fs, W / 2 - fs * 0.7), ry = Math.min((h / 2) * 1.2 + fs, H / 2 - fs * 0.7)
                d = `M ${cx - rx} ${cy} A ${rx} ${ry} 0 1 1 ${cx + rx} ${cy} A ${rx} ${ry} 0 1 1 ${cx - rx} ${cy} Z`
            } else {
                // 四角：写真の縁から少し外。角は丸めて文字が曲がれるように
                const m = fs * 0.9, k = fs * 1.2
                const L = x0 - m, T = y0 - m, R = x0 + w + m, B = y0 + h + m
                d = `M ${L + k} ${T} H ${R - k} Q ${R} ${T} ${R} ${T + k} V ${B - k} Q ${R} ${B} ${R - k} ${B} H ${L + k} Q ${L} ${B} ${L} ${B - k} V ${T + k} Q ${L} ${T} ${L + k} ${T} Z`
            }
            setGeo({ W, H, d, fs })
        }
        const ro = new ResizeObserver(calc)
        ro.observe(b)
        ro.observe(im)
        if (im.complete) calc()
        im.addEventListener('load', calc)
        return () => { ro.disconnect(); im.removeEventListener('load', calc) }
    }, [shape, pi])

    // 道の長さに文字がちょうど何回入るかを決める（つなぎ目をなくすため）
    useEffect(() => {
        const p = pathRef.current, u = unitRef.current
        if (!p || !u || !geo.d) return
        const P = p.getTotalLength()
        const U = u.getComputedTextLength()
        if (!P || !U) return
        const n = Math.max(1, Math.round(P / U))
        setReps({ n, len: P })
    }, [geo, lang])

    // 回す（startOffset を一単位ぶん動かしては戻す）
    useEffect(() => {
        const tp = tpRef.current
        if (!tp || !reps.n) return
        const unit = reps.len / reps.n
        if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
        let raf = 0, off = 0, last = performance.now()
        const tick = (now: number) => {
            const dt = (now - last) / 1000
            last = now
            off = (off + (dt * reps.len) / SECONDS_PER_LAP) % unit
            tp.setAttribute('startOffset', String(-off))
            raf = requestAnimationFrame(tick)
        }
        raf = requestAnimationFrame(tick)
        return () => cancelAnimationFrame(raf)
    }, [reps])

    const text = TEXT[lang]
    const fontClass = lang === 'ja' ? 'ring-ja' : 'ring-en'

    return (
        <div ref={box} className="relative w-full min-h-[calc(100svh-14rem)] flex items-center justify-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
                ref={img}
                src={photo.src}
                width={photo.w}
                height={photo.h}
                alt={photo.alt}
                className="block h-auto w-auto max-h-[50svh] max-w-[70vw] md:max-w-[60%] select-none"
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
                {/* 一単位の長さを測るための見えない文字 */}
                <text ref={unitRef} className={fontClass} fontSize={geo.fs} opacity={0}>
                    {text}
                </text>
                {reps.n > 0 && (
                    <text className={fontClass} fontSize={geo.fs} fill="#fff" dominantBaseline="middle">
                        <textPath
                            ref={tpRef}
                            href="#top-ring"
                            textLength={(reps.len / reps.n) * (reps.n + 1)}
                            lengthAdjust="spacing"
                        >
                            {text.repeat(reps.n + 1)}
                        </textPath>
                    </text>
                )}
            </svg>

            {preview && (
                <div className="fixed left-3 bottom-3 z-50 flex flex-wrap gap-1 text-[11px]">
                    <span className="self-center opacity-70 mr-1">写真</span>
                    {PHOTOS.map((p, i) => (
                        <button key={p.src} onClick={() => setPi(i)}
                            className={`px-2 py-1 rounded-full border border-white/60 ${i === pi ? 'bg-white text-black' : 'bg-black/50 text-white'}`}>
                            {p.name}
                        </button>
                    ))}
                    <span className="self-center opacity-70 mx-1">輪</span>
                    {SHAPES.map((s, i) => (
                        <button key={s} onClick={() => setShape(i)}
                            className={`px-2 py-1 rounded-full border border-white/60 ${i === shape ? 'bg-white text-black' : 'bg-black/50 text-white'}`}>
                            {s}
                        </button>
                    ))}
                </div>
            )}
        </div>
    )
}
