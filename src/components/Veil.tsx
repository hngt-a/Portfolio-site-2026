'use client'

import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'

// トップ以外のページで、背景の上に敷くもの（読みやすさ）。何パターンか比べるための仮の切り替え。
// プレビュー（本番以外）だけ右下に切り替えボタンが出る。?veil=0〜7 でも選べる。選んだものはこの端末に覚える。
// 5〜7 は上に敷かず、背景の配色そのものを変える（ReactionBackground が読む）
const PATTERNS = ['なし', '薄い黒', '濃い黒', 'ぼかし', '文字の下だけ黒', '配色を暗く', '緑と灰を黒に', 'ライトグレーに'] as const

export function Veil() {
    const path = usePathname() || '/'
    const top = /^\/[a-z]{2}\/?$/.test(path)
    const [v, setV] = useState(1)
    const preview = process.env.NEXT_PUBLIC_VERCEL_ENV !== 'production'

    useEffect(() => {
        const q = new URLSearchParams(window.location.search).get('veil')
        const saved = window.localStorage.getItem('veil')
        const n = Number(q ?? saved ?? 1)
        // 保存値は画面に出てから読む（サーバーの描画とずらさないため）
        // eslint-disable-next-line react-hooks/set-state-in-effect
        if (n >= 0 && n < PATTERNS.length) setV(n)
    }, [])
    useEffect(() => {
        const el = document.documentElement
        el.dataset.veil = String(v)
        el.dataset.top = top ? '1' : '0'
        window.localStorage.setItem('veil', String(v))
    }, [v, top])

    const style: React.CSSProperties =
        top || v === 0 || v >= 4 ? { display: 'none' }
            : v === 1 ? { background: 'rgba(0,0,0,.4)' }
                : v === 2 ? { background: 'rgba(0,0,0,.7)' }
                    : { background: 'rgba(0,0,0,.35)', backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)' }

    return (
        <>
            <div className="fixed inset-0 z-[-1] pointer-events-none" style={style} />
            {preview && (
                <div className="fixed right-3 bottom-3 z-50 flex flex-wrap justify-end gap-1 max-w-[90vw] text-[11px]">
                    <span className="self-center opacity-70 mr-1">読みやすさ（トップ以外）</span>
                    {PATTERNS.map((name, i) => (
                        <button
                            key={name}
                            onClick={() => setV(i)}
                            className={`px-2 py-1 rounded-full border border-white/60 ${i === v ? 'bg-white text-black' : 'bg-black/50 text-white'}`}
                        >
                            {i} {name}
                        </button>
                    ))}
                </div>
            )}
        </>
    )
}
