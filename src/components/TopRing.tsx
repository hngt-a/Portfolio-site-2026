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
// 日本語の標語は2案を比べる（12/9 本人「肉体を捻転する。世界を降格させる。にしたらどうかな」）。プレビューだけ切り替え
const JA_TEXTS = ['肉体を捻転せよ。現実を降格させよ。', '肉体を捻転する。世界を降格させる。'] as const
const EN_TEXT = 'TWIST THIS BODY ・ DEMOTE THIS REALITY ・ '
const LAPS_TEXT = 3 // 一周に標語が何回入るか（12/9 本人「もっと小さく、2/3位」＝2→3）
// 輪の動き（12/9 本人「回転速度をブラウンノイズ的に変える、カクカク移動するパターンの2つがみたい。1文字ずつたまに点滅」）
// プレビューだけ左下「動き」で全部いじれる。決まったら既定値をここで書き換える
const MODES = ['一定', 'ブラウン', 'カクカク', 'ブラウン＋カクカク', '静止'] as const // 静止＝回さず点滅だけ（12/9 本人「回転させずに。明滅するだけ」）
type Motion = {
    mode: number
    lap: number // 基本の速さ＝1周の秒数
    vol: number // ブラウン：ゆらぎの強さ
    pull: number // ブラウン：基本の速さへ戻る力
    rev: number // ブラウン：逆回転を許す（0/1）
    step: number // カクカク：一歩の長さ（文字数）
    hold: number // カクカク：止まる時間（ms）
    move: number // カクカク：動く時間（ms。0＝瞬間移動）
    jit: number // カクカク：止まる時間のばらつき（0〜1）
    blink: number // 点滅：1秒あたりの回数（0＝点滅なし）
    blen: number // 点滅：消えている時間（ms）
    bn: number // 点滅：一度に消える文字数
    bon: number // 点滅のオン・オフ（12/9 本人「明滅もトグルしたい」）
    skew: number // 文字の傾き（度）。12/9 本人「ありえないくらいイタリックにする」
}
// 既定＝12/9 19:29 本人のパネルの値（ブラウン・14秒・ゆらぎ5・戻る力3・逆回転あり・点滅20回/秒・290ms・1文字）
const MOTION0: Motion = { mode: 1, lap: 14, vol: 5, pull: 3, rev: 1, step: 1, hold: 600, move: 0, jit: 0.5, blink: 20, blen: 290, bn: 1, bon: 1, skew: 40 }
const SLIDERS: [keyof Motion, string, number, number, number, number[]][] = [
    // [キー, 名前, 最小, 最大, 刻み, どのモードで出すか]
    ['lap', '1周の秒数', 2, 300, 1, [0, 1, 2, 3]],
    ['vol', 'ゆらぎの強さ', 0, 15, 0.1, [1, 3]],
    ['pull', '戻る力', 0, 10, 0.05, [1, 3]],
    ['rev', '逆回転あり', 0, 1, 1, [1, 3]],
    ['step', '一歩（文字）', 0.25, 8, 0.25, [2, 3]],
    ['hold', '止まる ms', 0, 4000, 10, [2, 3]],
    ['move', '動く ms', 0, 1500, 10, [2, 3]],
    ['jit', 'ばらつき', 0, 1, 0.05, [2, 3]],
    ['blink', '点滅 回/秒', 0, 60, 0.1, [0, 1, 2, 3, 4]],
    ['blen', '点滅 ms', 20, 2000, 10, [0, 1, 2, 3, 4]],
    ['bn', '点滅 文字数', 1, 8, 1, [0, 1, 2, 3, 4]],
    ['skew', '傾き（度）', -10, 75, 1, [0, 1, 2, 3, 4]],
]

export function TopRing({ lang }: { lang: 'ja' | 'en' }) {
    const box = useRef<HTMLDivElement>(null)
    const img = useRef<HTMLImageElement>(null)
    const pathRef = useRef<SVGPathElement>(null)
    const unitRef = useRef<SVGTextElement>(null)
    const [shape, setShape] = useState(1) // 既定＝四角（12/9 本人「四角がどっちかというといい」）
    const [fs, setFs] = useState(28)
    const [jf, setJf] = useState(0)
    const [mo, setMo] = useState<Motion>(MOTION0)
    const moRef = useRef<Motion>(MOTION0)
    const [panel, setPanel] = useState(false)
    const textRef = useRef<SVGGElement>(null)
    const [tv, setTv] = useState(1) // 標語の案（0=〜せよ 1=〜する）
    const [geo, setGeo] = useState({ W: 0, H: 0, d: '' })
    const [len, setLen] = useState(0)
    const preview = process.env.NEXT_PUBLIC_VERCEL_ENV !== 'production'
    const text = lang === 'ja' ? JA_TEXTS[tv] : EN_TEXT

    useEffect(() => {
        const s = Number(window.localStorage.getItem('topShape2') ?? 1)
        // eslint-disable-next-line react-hooks/set-state-in-effect
        if (s === 0 || s === 1) setShape(s)
        const f = Number(window.localStorage.getItem('ringFont') ?? 0)
        if (f >= 0 && f < JA_FONTS.length) setJf(f)
        const t = Number(window.localStorage.getItem('ringText') ?? 1)
        if (t === 0 || t === 1) setTv(t)
        try {
            const m = JSON.parse(window.localStorage.getItem('ringMotion') ?? 'null')
            if (m && typeof m === 'object') setMo({ ...MOTION0, ...m })
        } catch { /* 読めなければ既定 */ }
    }, [])
    useEffect(() => {
        window.localStorage.setItem('topShape2', String(shape))
        window.localStorage.setItem('ringFont', String(jf))
        window.localStorage.setItem('ringText', String(tv))
    }, [shape, jf, tv])
    useEffect(() => {
        moRef.current = mo
        window.localStorage.setItem('ringMotion', JSON.stringify(mo))
    }, [mo])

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
    }, [geo, fs, lang, jf, tv])

    // 右回り：道は時計回りに引いてあるので、startOffset を増やす。動き方は moRef（パネルでいじると即反映）
    useEffect(() => {
        const p = pathRef.current, u = unitRef.current, g = textRef.current
        if (!p || !u || !g || !len) return
        const unit = len / LAPS_TEXT
        const chars = Array.from(g.querySelectorAll('text'))
        const n = text.length
        const charLen = unit / Math.max(1, n)
        // 1文字ずつ置く（傾けるため textPath をやめた）。文字幅を測って、標語1回ぶんが道の 1/LAPS に収まるよう字間を広げる
        const w = Array.from(text).map((_, i) => { try { return u.getSubStringLength(i, 1) } catch { return charLen } })
        const sc = unit / (w.reduce((a, b) => a + b, 0) || 1)
        const ctr: number[] = []
        let acc = 0
        for (const x of w) { ctr.push(acc + (x * sc) / 2); acc += x * sc }
        const place = (shown: number, skew: number) => {
            for (let k = 0; k < chars.length; k++) {
                const c = Math.floor(k / n), i = k % n
                const d = (((shown + c * unit + ctr[i]) % len) + len) % len
                const a = p.getPointAtLength(d), b = p.getPointAtLength((d + 0.5) % len)
                const ang = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI
                chars[k].setAttribute('transform', `translate(${a.x} ${a.y}) rotate(${ang}) skewX(${-skew})`)
            }
        }
        if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { place(0, moRef.current.skew); return }
        let raf = 0, off = 0, last = performance.now()
        let v = 1 // ブラウン：基本の速さに対する倍率
        let vo = 0 // ブラウン＋カクカク：見えない「本当の位置」。見える位置はこれに一歩ずつ追いつく
        let moving = false, until = last, from = 0, to = 0, t0 = last
        const off2 = new Map<Element, number>() // 点滅中の文字 → 戻す時刻
        const gauss = () => Math.sqrt(-2 * Math.log(Math.random() || 1e-9)) * Math.cos(2 * Math.PI * Math.random())
        const tick = (now: number) => {
            const m = moRef.current
            const dt = Math.max(0, Math.min(0.1, (now - last) / 1000)) // 最初の1コマは now < last のことがある（負だとブラウンが NaN になって止まる）
            last = now
            const base = len / m.lap // px/秒
            if (m.mode === 1 || m.mode === 3) {
                v += m.pull * (1 - v) * dt + m.vol * Math.sqrt(dt) * gauss()
                if (!m.rev && v < 0) v = 0
                if (!Number.isFinite(v)) v = 1
            }
            if (m.mode === 4) { /* 静止 */ }
            else if (m.mode === 0) off += base * dt
            else if (m.mode === 1) off += base * v * dt
            else {
                const q = m.step * charLen
                if (m.mode === 3) vo += base * v * dt
                else vo = off
                if (!moving && now >= until) {
                    from = off
                    to = m.mode === 2 ? off + q : Math.round(vo / q) * q
                    t0 = now
                    moving = true
                }
                if (moving) {
                    const k = m.move <= 0 ? 1 : Math.min(1, (now - t0) / m.move)
                    off = from + (to - from) * (k * k * (3 - 2 * k))
                    if (k >= 1) {
                        moving = false
                        until = now + m.hold * (1 + m.jit * (Math.random() * 2 - 1))
                    }
                }
            }
            if (!Number.isFinite(off) || !Number.isFinite(vo)) { off = 0; vo = 0 }
            const shown = ((off % unit) + unit) % unit
            place(shown, m.skew)
            // 点滅：1文字（〜数文字）ずつ、たまに消える
            if (m.bon && m.blink > 0 && chars.length && Math.random() < m.blink * dt) {
                const i = Math.floor(Math.random() * chars.length)
                for (let j = 0; j < m.bn; j++) {
                    const c = chars[(i + j) % chars.length]
                    c.setAttribute('opacity', '0')
                    off2.set(c, now + m.blen)
                }
            }
            for (const [c, t] of off2) if (now >= t) { c.removeAttribute('opacity'); off2.delete(c) }
            raf = requestAnimationFrame(tick)
        }
        raf = requestAnimationFrame(tick)
        return () => { cancelAnimationFrame(raf); for (const c of off2.keys()) c.removeAttribute('opacity') }
    }, [len, lang, text])

    const fontClass = lang === 'ja' ? JA_FONTS[jf][0] : 'ring-en'

    return (
        <div ref={box} className="relative w-full min-h-[calc(100svh-25rem)] flex items-center justify-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
                ref={img}
                src={PHOTO.src}
                width={PHOTO.w}
                height={PHOTO.h}
                alt={PHOTO.alt}
                className="block h-auto w-auto max-h-[40svh] max-w-[62vw] select-none"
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
                    <g ref={textRef} className={fontClass} fontSize={fs} fill="#fff" style={{ fontStyle: 'normal' }}>
                        {Array.from(text.repeat(LAPS_TEXT)).map((ch, i) => (
                            <text key={i} textAnchor="middle" dominantBaseline="middle">{ch}</text>
                        ))}
                    </g>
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
                    <button onClick={() => setPanel(!panel)}
                        className={`ml-2 px-2 py-1 rounded-full border border-white/60 ${panel ? 'bg-white text-black' : 'bg-black/50 text-white'}`}>
                        動き {panel ? '▾' : '▸'}
                    </button>
                    {lang === 'ja' && (<>
                        <span className="self-center opacity-70 ml-2 mr-1">標語</span>
                        {['〜せよ', '〜する'].map((n, i) => (
                            <button key={n} onClick={() => setTv(i)}
                                className={`px-2 py-1 rounded-full border border-white/60 ${i === tv ? 'bg-white text-black' : 'bg-black/50 text-white'}`}>
                                {n}
                            </button>
                        ))}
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
            {preview && panel && (
                <div className="fixed left-3 bottom-12 z-50 w-[300px] max-w-[92vw] rounded-lg bg-black/85 border border-white/30 p-3 text-[11px] not-italic leading-tight">
                    <div className="flex flex-wrap gap-1 mb-2">
                        {MODES.map((n, i) => (
                            <button key={n} onClick={() => setMo({ ...mo, mode: i })}
                                className={`px-2 py-1 rounded-full border border-white/60 ${i === mo.mode ? 'bg-white text-black' : 'bg-black/50 text-white'}`}>{n}</button>
                        ))}
                        <button onClick={() => setMo({ ...mo, bon: mo.bon ? 0 : 1 })}
                            className={`px-2 py-1 rounded-full border border-white/60 ${mo.bon ? 'bg-white text-black' : 'bg-black/50 text-white'}`}>点滅 {mo.bon ? 'ON' : 'OFF'}</button>
                        <button onClick={() => setMo(MOTION0)} className="ml-auto px-2 py-1 rounded-full border border-white/30 opacity-70">戻す</button>
                    </div>
                    {SLIDERS.filter(([, , , , , ms]) => ms.includes(mo.mode)).map(([k, n, lo, hi, st]) => (
                        <label key={k} className="flex items-center gap-2 py-[3px]">
                            <span className="w-[78px] shrink-0 opacity-80">{n}</span>
                            <input type="range" min={lo} max={hi} step={st} value={mo[k]}
                                onChange={(e) => setMo({ ...mo, [k]: Number(e.target.value) })}
                                className="flex-1 accent-white" />
                            <span className="w-[40px] text-right tabular-nums">{mo[k]}</span>
                        </label>
                    ))}
                </div>
            )}
        </div>
    )
}
