'use client'

import { useEffect, useRef } from 'react'

// 背景のグラデーション画像（/bg-gradient.jpg）を WebGL でぐにゃぐにゃ動かす。
// 元は CHIMERIA のサイト（xsrnvirz.org）の meat.js の domain warp。明滅は入れない（文字が読めなくなるため）。
// WebGL が無い・動きを減らす設定の時は、下の静止画がそのまま見える。

const VS = 'attribute vec2 p;varying vec2 v;void main(){v=p*0.5+0.5;gl_Position=vec4(p,0.0,1.0);}'

const FS = `
precision mediump float;
varying vec2 v;
uniform sampler2D tex;
uniform float t;
uniform float amp;
void main(){
  vec2 uv = v;
  vec2 w;
  w.x = sin(uv.y*5.0 + t*0.45) + 0.6*sin(uv.y*13.0 - t*0.31) + 0.4*sin((uv.x+uv.y)*9.0 + t*0.2);
  w.y = cos(uv.x*4.0 - t*0.38) + 0.6*cos(uv.x*11.0 + t*0.27);
  vec2 uv2 = uv + w*amp;
  w.x = sin(uv2.y*19.0 + t*0.6);
  w.y = cos(uv2.x*17.0 - t*0.52);
  uv2 += w*amp*0.3;
  uv2 = clamp(uv2, 0.001, 0.999);
  gl_FragColor = vec4(texture2D(tex, uv2).rgb, 1.0);
}`

export function WarpBackground({ src = '/bg-gradient.jpg', amp = 0.07 }: { src?: string; amp?: number }) {
    const ref = useRef<HTMLCanvasElement>(null)

    useEffect(() => {
        const cv = ref.current
        if (!cv) return
        if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
        const gl = cv.getContext('webgl')
        if (!gl) return

        const sh = (type: number, s: string) => {
            const o = gl.createShader(type)!
            gl.shaderSource(o, s)
            gl.compileShader(o)
            return gl.getShaderParameter(o, gl.COMPILE_STATUS) ? o : null
        }
        const vs = sh(gl.VERTEX_SHADER, VS)
        const fs = sh(gl.FRAGMENT_SHADER, FS)
        if (!vs || !fs) return
        const pr = gl.createProgram()!
        gl.attachShader(pr, vs)
        gl.attachShader(pr, fs)
        gl.linkProgram(pr)
        if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return
        gl.useProgram(pr)

        const buf = gl.createBuffer()
        gl.bindBuffer(gl.ARRAY_BUFFER, buf)
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
        const loc = gl.getAttribLocation(pr, 'p')
        gl.enableVertexAttribArray(loc)
        gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)

        const uT = gl.getUniformLocation(pr, 't')
        const uA = gl.getUniformLocation(pr, 'amp')
        gl.uniform1f(uA, amp)

        const tex = gl.createTexture()
        gl.bindTexture(gl.TEXTURE_2D, tex)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)

        let raf = 0
        let alive = true
        const size = () => {
            const d = Math.min(window.devicePixelRatio || 1, 1.5)
            cv.width = Math.floor(window.innerWidth * d)
            cv.height = Math.floor(window.innerHeight * d)
            gl.viewport(0, 0, cv.width, cv.height)
        }
        const t0 = performance.now()
        const draw = () => {
            if (!alive) return
            gl.uniform1f(uT, (performance.now() - t0) / 1000)
            gl.drawArrays(gl.TRIANGLES, 0, 3)
            raf = requestAnimationFrame(draw)
        }

        const im = new Image()
        im.onload = () => {
            if (!alive) return
            gl.bindTexture(gl.TEXTURE_2D, tex)
            gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im)
            size()
            cv.style.opacity = '1'
            draw()
        }
        im.src = src
        window.addEventListener('resize', size)

        // タブが隠れている間は止める
        const vis = () => {
            cancelAnimationFrame(raf)
            if (!document.hidden) raf = requestAnimationFrame(draw)
        }
        document.addEventListener('visibilitychange', vis)

        return () => {
            alive = false
            cancelAnimationFrame(raf)
            window.removeEventListener('resize', size)
            document.removeEventListener('visibilitychange', vis)
        }
    }, [src, amp])

    return (
        <>
            {/* 静止画（WebGL が無い時もこれが見える） */}
            <div
                className="fixed inset-0 z-[-3] bg-center bg-no-repeat bg-[length:100%_100%]"
                style={{ backgroundImage: `url(${src})` }}
            />
            <canvas
                ref={ref}
                aria-hidden="true"
                className="fixed inset-0 z-[-2] w-full h-full opacity-0 transition-opacity duration-700"
            />
        </>
    )
}
