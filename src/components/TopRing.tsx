'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useTopLayout, MENU_ORDER, menuLabel } from './Navigation'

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
const JA_TEXTS = ['肉体を捻転せよ。現実を降格させよ。', '肉体を捻転する。現実を降格させる。', '全ての技術-可塑的な肉体たちへ。', '全ての技術-可塑的な肉体たちに捧ぐ。'] as const // 3つ目＝12/9 本人「全ての技術-可塑的な肉体たちへ.」「とも迷う」→「.じゃなくて。だ」。4つ目＝「全ての技術-可塑的な肉体たちに捧ぐ。かな」 // 12/9 本人「世界ではなく現実に変更」
// 英語は標語の選択に合わせる：〜せよ・〜する＝TWIST…／〜たちへ・〜捧ぐ＝DEAR ALL…（12/9 本人「英語の方もDEAR ALL TECHNO-PLASTIC FLESHES にしよう」）
const EN_TEXTS = ['TWIST THIS BODY ・ DEMOTE THIS REALITY ・ ', 'TWIST THIS BODY ・ DEMOTE THIS REALITY ・ ', 'DEAR ALL TECHNO-PLASTIC FLESHES ・ ', 'DEAR ALL TECHNO-PLASTIC FLESHES ・ '] as const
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
    ji: number // 字形（12/9 本人）：0 通常（斜めにしない）／1 逆向きの斜体＋縦長／2 横長・一辺に一句
    tall: number // 縦長の倍率
    wide: number // 横長の倍率（12/9 本人「横長スライダーもつけたい」）。横長・一辺一句は句が辺に収まるよう自動なので効かない
}
// 既定＝12/9 19:29 本人のパネルの値（ブラウン・14秒・ゆらぎ5・戻る力3・逆回転あり・点滅20回/秒・290ms・1文字）
// 既定＝12/9 21:56 本人のスクショの値（「今日はこれを規定として終了」）：一定・1周300秒・点滅0.3回/秒・20ms・1文字・傾き0・縦1・横1.3・字形 通常
const MOTION0: Motion = { mode: 0, lap: 300, vol: 5, pull: 3, rev: 1, step: 1, hold: 600, move: 0, jit: 0.5, blink: 0.3, blen: 20, bn: 1, bon: 1, skew: 0, ji: 0, tall: 1, wide: 1.3 }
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
    ['skew', '傾き（度）', -75, 75, 1, [0, 1, 2, 3, 4]],
    ['tall', '縦長の倍率', 1, 3, 0.05, [0, 1, 2, 3, 4]],
    ['wide', '横長の倍率', 1, 3, 0.05, [0, 1, 2, 3, 4]],
]

export function TopRing({ lang }: { lang: 'ja' | 'en' }) {
    const box = useRef<HTMLDivElement>(null)
    const img = useRef<HTMLImageElement>(null)
    const pathRef = useRef<SVGPathElement>(null)
    const unitRef = useRef<SVGTextElement>(null)
    const [shape, setShape] = useState(0) // 既定＝楕円（12/9 21:56 本人の規定）
    const [fs, setFs] = useState(28)
    const [jf, setJf] = useState(0)
    const [mo, setMo] = useState<Motion>(MOTION0)
    const moRef = useRef<Motion>(MOTION0)
    const [panel, setPanel] = useState(false)
    const textRef = useRef<SVGGElement>(null)
    const offRef = useRef(0)
    // 写真の下にメニューが無い時（右上・無し・▶だけ）は、写真と輪を画面のまん中に置く（transform だとプレビューの固定ボタンまで動くので top でずらす）（12/9 本人「中心に置く（今は下よりになってる」）
    const [tl] = useTopLayout()
    const centerIt = tl.menu === 1 || tl.menu === 3 || tl.menu === 4
    const [dy, setDy] = useState(0)
    useEffect(() => {
        const sec = box.current?.parentElement
        if (!sec) return
        const calc = () => {
            const r = sec.getBoundingClientRect()
            setDy(centerIt ? Math.round(window.innerHeight / 2 - (r.top + window.scrollY + r.height / 2)) : 0)
        }
        const raf = requestAnimationFrame(calc)
        const ro = new ResizeObserver(calc)
        ro.observe(sec)
        window.addEventListener('resize', calc)
        return () => { cancelAnimationFrame(raf); ro.disconnect(); window.removeEventListener('resize', calc) }
    }, [centerIt])
    const [tv, setTv] = useState(0) // 標語の案（0=〜せよ 1=〜する 2=〜たちへ 3=〜捧ぐ）。既定＝〜せよ（12/9 21:56 本人の規定）
    const [geo, setGeo] = useState({ W: 0, H: 0, d: '', st: 0 })
    const [len, setLen] = useState(0)
    const preview = process.env.NEXT_PUBLIC_VERCEL_ENV !== 'production'
    const slogan = lang === 'ja' ? JA_TEXTS[tv] : EN_TEXTS[tv]
    // 輪にホバーすると標語がメニューに変わる（12/9 本人「文字にホバーしたら、文字がメニューに変わるようにする？」）
    const router = useRouter()
    const [hov, setHovRaw] = useState(false)
    // 写真と輪のどちらに触れていてもメニュー。間を移る時にちらつかないよう、離れてから少し待って戻す（12/9 本人「写真にホバーしたら円にメニューが現れる」）
    const hovT = useRef<ReturnType<typeof setTimeout> | null>(null)
    const setHov = (on: boolean) => {
        if (hovT.current) clearTimeout(hovT.current)
        if (on) setHovRaw(true)
        else hovT.current = setTimeout(() => { setHovRaw(false); setHp(null) }, 180)
    }
    const [hp, setHp] = useState<string | null>(null) // いま指している項目
    const menuOn = tl.ringMenu === 1 && hov
    const sep = lang === 'ja' ? '・' : ' ・ '
    const menuSegs = MENU_ORDER.map((it) => menuLabel(it, lang) + sep)
    const menuPath: string[] = []
    MENU_ORDER.forEach((it, k) => { for (let j = 0; j < Array.from(menuSegs[k]).length; j++) menuPath.push(it.path) })
    const text = menuOn ? menuSegs.join('') : slogan

    useEffect(() => {
        const s = Number(window.localStorage.getItem('topShape2') ?? 0)
        // eslint-disable-next-line react-hooks/set-state-in-effect
        if (s === 0 || s === 1) setShape(s)
        const f = Number(window.localStorage.getItem('ringFont') ?? 0)
        if (f >= 0 && f < JA_FONTS.length) setJf(f)
        const t = Number(window.localStorage.getItem('ringText') ?? 0)
        if (t >= 0 && t < JA_TEXTS.length) setTv(t)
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
            let d = '', st = 0
            if (shape === 0) {
                const rx = Math.min((w / 2) * 1.18 + fs, W / 2 - fs * 0.7), ry = Math.min((h / 2) * 1.2 + fs, H / 2 - fs * 0.7)
                d = `M ${cx - rx} ${cy} A ${rx} ${ry} 0 1 1 ${cx + rx} ${cy} A ${rx} ${ry} 0 1 1 ${cx - rx} ${cy} Z`
            } else {
                // 写真の縁から少し外。角は丸めて文字が曲がれるように。左上から時計回り
                // 縦長の時は文字が写真にかからないよう、少し外へ
                const m = fs * (0.9 + (mo.ji === 1 ? 0.5 * (mo.tall - 1) : 0)), k = fs * 1.1
                const L = x0 - m, T = y0 - m, R = x0 + w + m, B = y0 + h + m
                d = `M ${L + k} ${T} H ${R - k} Q ${R} ${T} ${R} ${T + k} V ${B - k} Q ${R} ${B} ${R - k} ${B} H ${L + k} Q ${L} ${B} ${L} ${B - k} V ${T + k} Q ${L} ${T} ${L + k} ${T} Z`
                st = 2 * (R - L - 2 * k) + 2 * (B - T - 2 * k) // まっすぐな部分の合計（角の長さを出して、句を辺の真ん中に寄せるため）
            }
            setGeo({ W, H, d, st })
        }
        const ro = new ResizeObserver(calc)
        ro.observe(b)
        ro.observe(im)
        if (im.complete) calc()
        im.addEventListener('load', calc)
        return () => { ro.disconnect(); im.removeEventListener('load', calc) }
    }, [shape, fs, mo.ji, mo.tall])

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
        // メニューの時は横に伸ばさない（伸ばすと字が重なる・12/9 本人「ホバー時は横長にせず1倍で」）
        const ji = menuOn && moRef.current.ji === 2 ? 0 : moRef.current.ji
        const laps = ji === 2 ? 2 : LAPS_TEXT // 横長は一周に標語2回＝一辺に一句
        const unit = len / laps
        const chars = Array.from(g.querySelectorAll('text'))
        const n = text.length
        const charLen = unit / Math.max(1, n)
        // 1文字ずつ置く（傾けるため textPath をやめた）。文字幅を測る（大きさは一周3回の時のまま＝高さを保つ）
        const w = Array.from(text).map((_, i) => { try { return u.getSubStringLength(i, 1) } catch { return charLen } })
        const ctr: number[] = [], sx: number[] = []
        if (ji === 2) {
            // 句（。や・で区切る）ごとに、句の幅がちょうど一辺ぶん（unit / 句の数）になるよう文字を横に伸ばす
            const segs: number[][] = []
            let cur: number[] = []
            Array.from(text).forEach((ch, i) => { cur.push(i); if (ch === '。' || ch === '・') { segs.push(cur); cur = [] } })
            if (cur.length) { if (segs.length && cur.every((i) => text[i] === ' ')) segs[segs.length - 1].push(...cur); else segs.push(cur) }
            const target = unit / segs.length
            let acc = 0
            for (const sg of segs) {
                const sw = sg.reduce((a, i) => a + w[i], 0) || 1
                const k = target / sw
                for (const i of sg) { ctr[i] = acc + (w[i] * k) / 2; sx[i] = k; acc += w[i] * k }
            }
        } else {
            const sc = unit / (w.reduce((a, b) => a + b, 0) || 1)
            let acc = 0
            w.forEach((x, i) => { ctr[i] = acc + (x * sc) / 2; sx[i] = 1; acc += x * sc })
        }
        // 四角の時は、句の頭が辺の頭に来るよう、角の半分だけ前へずらす
        const corner = geo.st ? Math.max(0, (len - geo.st) / 4) : 0
        const shift = -corner / 2
        const place = (shown: number, m: Motion) => {
            const skew = m.ji === 0 ? 0 : m.ji === 1 ? -m.skew : m.skew // 通常＝斜めにしない（12/9 本人）
            const sy = m.ji === 1 ? m.tall : 1
            const wx = m.ji === 2 || menuOn ? 1 : m.wide || 1
            for (let k = 0; k < chars.length; k++) {
                const c = Math.floor(k / n), i = k % n
                const d = (((shown + shift + c * unit + ctr[i]) % len) + len) % len
                const a = p.getPointAtLength(d), b = p.getPointAtLength((d + 0.5) % len)
                const ang = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI
                chars[k].setAttribute('transform', `translate(${a.x} ${a.y}) rotate(${ang}) skewX(${-skew}) scale(${sx[i] * wx} ${sy})`)
            }
        }
        if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { place(0, moRef.current); return }
        let raf = 0, off = offRef.current, last = performance.now() // 標語⇄メニューの切り替えで位置が飛ばないよう、回った量を持ち越す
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
            place(shown, m)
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
        return () => { cancelAnimationFrame(raf); offRef.current = off; for (const c of off2.keys()) c.removeAttribute('opacity') }
    }, [len, lang, text, mo.ji, geo.st, menuOn])

    const fontClass = lang === 'ja' ? JA_FONTS[jf][0] : 'ring-en'
    // 指した所にいちばん近い文字の項目（文字が細いので、帯のどこを押しても一番近い項目へ）
    const nearest = (x: number, y: number): string | null => {
        const g = textRef.current
        if (!g || !menuOn) return null
        let best: Element | null = null, bd = Infinity
        for (const c of Array.from(g.querySelectorAll('text'))) {
            const r = c.getBoundingClientRect()
            const d = Math.hypot(r.x + r.width / 2 - x, r.y + r.height / 2 - y)
            if (d < bd) { bd = d; best = c }
        }
        return bd < fs * 2 ? best?.getAttribute('data-path') ?? null : null
    }

    return (
        <div ref={box} className="relative w-full flex-1 min-h-[52svh] flex items-center justify-center" style={dy ? { top: dy } : undefined}>
            {/* 写真を押すと作品一覧へ（12/9 本人） */}
            <Link href={`/${lang}/works`} aria-label={lang === 'ja' ? '作品' : 'Works'} className="block"
                onMouseEnter={() => tl.ringMenu === 1 && setHov(true)} onMouseLeave={() => setHov(false)}>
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
            </Link>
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
                    <g onMouseEnter={() => setHov(true)} onMouseLeave={() => setHov(false)}
                        onMouseMove={(e) => setHp(nearest(e.clientX, e.clientY))}
                        onClick={(e) => {
                            if (tl.ringMenu !== 1) return
                            if (!menuOn) { setHov(true); return } // スマホ：1回目のタップでメニューに変わる
                            const p = nearest(e.clientX, e.clientY)
                            if (p) router.push(`/${lang}/${p}`)
                        }}
                        style={{ cursor: menuOn ? 'pointer' : undefined }}>
                        {/* 輪の帯：ここに触れるとメニューに変わる（文字の隙間でも反応するよう、見えない太い線） */}
                        {tl.ringMenu === 1 && <path d={geo.d} fill="none" stroke="#000" strokeOpacity={0} strokeWidth={fs * 2.4} pointerEvents="stroke" />}
                        <g ref={textRef} className={fontClass} fontSize={fs} fill="#fff" style={{ fontStyle: 'normal' }}>
                            {Array.from(text.repeat(mo.ji === 2 && !menuOn ? 2 : LAPS_TEXT)).map((ch, i) => {
                                const p = menuOn ? menuPath[i % menuPath.length] : undefined
                                return (
                                    <text key={i} textAnchor="middle" dominantBaseline="middle" data-path={p}
                                        fillOpacity={menuOn && hp && p !== hp ? 0.35 : 1}>{ch}</text>
                                )
                            })}
                        </g>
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
                    <span className="self-center opacity-70 ml-2 mr-1">字形</span>
                    {['通常', '逆斜体＋縦長', '横長・一辺一句'].map((n, i) => (
                        <button key={n} onClick={() => setMo({ ...mo, ji: i })}
                            className={`px-2 py-1 rounded-full border border-white/60 ${i === mo.ji ? 'bg-white text-black' : 'bg-black/50 text-white'}`}>
                            {n}
                        </button>
                    ))}
                    <button onClick={() => setPanel(!panel)}
                        className={`ml-2 px-2 py-1 rounded-full border border-white/60 ${panel ? 'bg-white text-black' : 'bg-black/50 text-white'}`}>
                        動き {panel ? '▾' : '▸'}
                    </button>
                    <span className="self-center opacity-70 ml-2 mr-1">標語</span>
                        {['〜せよ', '〜する', '〜たちへ', '〜捧ぐ'].map((n, i) => (
                            <button key={n} onClick={() => setTv(i)}
                                className={`px-2 py-1 rounded-full border border-white/60 ${i === tv ? 'bg-white text-black' : 'bg-black/50 text-white'}`}>
                                {n}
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
