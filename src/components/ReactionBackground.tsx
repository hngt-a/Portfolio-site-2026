'use client'

import { useEffect, useRef } from 'react'

// 背景＝反応拡散（Gray-Scott）。試作B3（2026-12-09 本人「これで決定かも」）の設定で固定。
// 型 蠕虫（f .078 / k .061）・色 サイト2（bg-gradient.jpg の色を左から右の順）・模様 特大・速さ 0.02・階調 2・ディザ。
// 元のデモ：~/Studio/CV+Portfolio/Portfolio-site/B2/bg-shader-B/index.html
// WebGL2 が無い時は下の静止画（グラデーション）が見える。動きを減らす設定・重い端末では、育てた1枚で止める。

const F = 0.078, K = 0.061, VA = 0.35, ADV = 0.3, VOR = 0.15 * 0.25
// 画面の 1/SZ で計算して引き伸ばす。大きいほど模様が大きい。既定 9（本人「もっと模様拡大したい」12/9）。
// プレビューでは Veil.tsx の切り替えが html の data-scale に書く
const SZ_DEFAULT = 9
const sz = () => Number(document.documentElement.dataset.scale) || SZ_DEFAULT
const SPEED = 0.02 // 本人「早さ0.02くらいがいいかも」12/9
const LEVELS = 2

const VS = `#version 300 es
in vec2 a; out vec2 uv; void main(){ uv = a*.5+.5; gl_Position = vec4(a,0.,1.); }`

const NOISE = `
float h(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
float n(vec2 p){ vec2 i=floor(p), f=fract(p); vec2 u=f*f*(3.-2.*f);
  return mix(mix(h(i),h(i+vec2(1,0)),u.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),u.x), u.y); }
float fbm(vec2 p){ float a=.5, s=0.; mat2 m=mat2(1.6,1.2,-1.2,1.6);
  for(int k=0;k<4;k++){ s+=a*n(p); p=m*p; a*=.5; } return s/.9375; }`

const INIT = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform float seed; uniform vec2 res;
${NOISE}
void main(){ vec2 p = uv*res/40.;
  float s = step(.78, n(p + seed*13.1)) * step(.4, h(floor(uv*res/6.) + seed));
  o = vec4(1., s*.5 + .02*h(uv*res+seed), 0., 1.); }`

const SIM = `#version 300 es
precision highp float; in vec2 uv; out vec4 o;
uniform sampler2D S; uniform vec2 res; uniform float F, K, va, adv, vor, t; uniform vec3 br;
${NOISE}
vec2 at(vec2 q){ return texture(S, q).rg; }
void main(){
  vec2 px = 1./res;
  vec2 p = uv*vec2(res.x/res.y,1.);
  float e = .01; vec2 np = p*1.6 + vec2(t*.004, -t*.003);
  float ps = fbm(np);
  vec2 vel = vec2(fbm(np+vec2(0,e))-ps, -(fbm(np+vec2(e,0))-ps))/e * adv * .6;
  vec2 c = (uv-.5)*vec2(res.x/res.y,1.);
  vel += vec2(-c.y, c.x) * vor * 1.2 / (.25 + length(c));
  vec2 q = uv - vel*px;
  vec2 m = at(q);
  vec2 L = -m
    + .2*(at(q+vec2(px.x,0))+at(q-vec2(px.x,0))+at(q+vec2(0,px.y))+at(q-vec2(0,px.y)))
    + .05*(at(q+px)+at(q-px)+at(q+vec2(px.x,-px.y))+at(q+vec2(-px.x,px.y)));
  float f = F + va*.014*(fbm(p*1.3 + vec2(t*.006, 3.1)) - .5)*2.;
  float k = K + va*.0035*(fbm(p*1.1 + vec2(7.7, -t*.005)) - .5)*2.;
  float A = m.r, B = m.g, r = A*B*B;
  A += 1.*L.r - r + f*(1.-A);
  B += .5*L.g + r - (k+f)*B;
  if (br.z > 0. && length((uv-br.xy)*vec2(res.x/res.y,1.)) < br.z) B = max(B, .5);
  o = vec4(clamp(A,0.,1.), clamp(B,0.,1.), 0., 1.);
}`

const DRAW = `#version 300 es
precision highp float; in vec2 uv; out vec4 o;
uniform sampler2D S, S0; uniform vec2 sres; uniform float lv, fr; uniform int tone;
float V(vec2 q){ return mix(texture(S0, q).g, texture(S, q).g, fr); }
// サイトのグラデーション画像の色を、左から右の順に（黒→暗い赤→赤→茶→緑→くすんだ緑→灰）
vec3 site(float x){
  vec3 P[7] = vec3[7](vec3(0.), vec3(.263,0.,.027), vec3(.529,0.,.059), vec3(.329,.29,.161),
                      vec3(.039,.706,.31), vec3(.216,.341,.271), vec3(.259));
  // 読みやすさ 6：緑と灰を黒に寄せた配色
  if (tone == 2) P = vec3[7](vec3(0.), vec3(.15,0.,.015), vec3(.3,0.,.035), vec3(.16,.14,.08),
                             vec3(.02,.33,.15), vec3(.08,.13,.1), vec3(.1));
  float s = clamp(x,0.,.9999)*6.; int i = int(floor(s)); return mix(P[i], P[min(i+1,6)], fract(s)); }
float bayer(vec2 p){ ivec2 i = ivec2(mod(p,4.)); int k = i.x + i.y*4;
  int b[16] = int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5); return (float(b[k])+.5)/16. - .5; }
void main(){
  vec2 px = 1./sres;
  float v = V(uv);
  float vb = (V(uv+3.*px) + V(uv-3.*px) + V(uv+vec2(3.,-3.)*px) + V(uv+vec2(-3.,3.)*px))*.25;
  vec3 c = site(clamp(mix(v, vb, .5)*2.6, 0., 1.));
  // 読みやすさ 5：コントラストと鮮やかさを下げて暗く／7：ライトグレーに寄せる
  if (tone == 1) { float l = dot(c, vec3(.3,.59,.11)); c = mix(vec3(l), c, .6) * .45; }
  if (tone == 3) c = mix(c, vec3(.78), .65);
  vec2 sc = uv - .5; c *= mix(.6, 1., smoothstep(0.,.5, 1.-length(sc*vec2(1.,.9))*1.2));
  float L = lv - 1.;
  c = floor(c*L + .5 + bayer(gl_FragCoord.xy)) / L;
  o = vec4(clamp(c,0.,1.), 1.);
}`

export function ReactionBackground({ src = '/bg-gradient.jpg' }: { src?: string }) {
    const ref = useRef<HTMLCanvasElement>(null)

    useEffect(() => {
        const cv = ref.current
        if (!cv) return
        const gl = cv.getContext('webgl2', { antialias: false })
        if (!gl || !gl.getExtension('EXT_color_buffer_float')) return
        const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

        const sh = (type: number, s: string) => {
            const o = gl.createShader(type)!
            gl.shaderSource(o, s)
            gl.compileShader(o)
            return gl.getShaderParameter(o, gl.COMPILE_STATUS) ? o : null
        }
        const prog = (fs: string) => {
            const v = sh(gl.VERTEX_SHADER, VS), f = sh(gl.FRAGMENT_SHADER, fs)
            if (!v || !f) return null
            const p = gl.createProgram()!
            gl.attachShader(p, v)
            gl.attachShader(p, f)
            gl.bindAttribLocation(p, 0, 'a')
            gl.linkProgram(p)
            if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null
            const U: Record<string, WebGLUniformLocation | null> = {}
            return { p, u: (name: string) => (name in U ? U[name] : (U[name] = gl.getUniformLocation(p, name))) }
        }
        const P_INIT = prog(INIT), P_SIM = prog(SIM), P_DRAW = prog(DRAW)
        if (!P_INIT || !P_SIM || !P_DRAW) return

        const buf = gl.createBuffer()
        gl.bindBuffer(gl.ARRAY_BUFFER, buf)
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
        gl.enableVertexAttribArray(0)
        gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)

        let W = 0, H = 0, SW = 0, SH = 0, cur = 0
        let tex: WebGLTexture[] = [], fb: WebGLFramebuffer[] = []
        let acc = 0, tt = 0, autoT = 0, brush: [number, number, number] = [0, 0, 0]

        const mk = (): [WebGLTexture, WebGLFramebuffer] => {
            const t = gl.createTexture()!
            gl.bindTexture(gl.TEXTURE_2D, t)
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, SW, SH, 0, gl.RGBA, gl.HALF_FLOAT, null)
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT)
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT)
            const f = gl.createFramebuffer()!
            gl.bindFramebuffer(gl.FRAMEBUFFER, f)
            gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0)
            return [t, f]
        }
        const step = (n: number) => {
            gl.useProgram(P_SIM.p)
            gl.viewport(0, 0, SW, SH)
            gl.activeTexture(gl.TEXTURE0)
            gl.uniform2f(P_SIM.u('res'), SW, SH)
            gl.uniform1f(P_SIM.u('F'), F)
            gl.uniform1f(P_SIM.u('K'), K)
            gl.uniform1f(P_SIM.u('va'), VA)
            gl.uniform1f(P_SIM.u('adv'), ADV)
            gl.uniform1f(P_SIM.u('vor'), VOR)
            gl.uniform1f(P_SIM.u('t'), tt)
            for (let i = 0; i < n; i++) {
                gl.uniform3f(P_SIM.u('br'), brush[0], brush[1], i === 0 ? brush[2] : 0)
                gl.bindTexture(gl.TEXTURE_2D, tex[cur])
                gl.bindFramebuffer(gl.FRAMEBUFFER, fb[1 - cur])
                gl.drawArrays(gl.TRIANGLES, 0, 3)
                cur = 1 - cur
            }
            brush[2] = 0
        }
        const alloc = () => {
            tex.forEach(t => gl.deleteTexture(t))
            fb.forEach(f => gl.deleteFramebuffer(f))
            const SZ = sz()
            SW = Math.max(48, Math.round(window.innerWidth / SZ))
            SH = Math.max(48, Math.round(window.innerHeight / SZ))
            tex = []; fb = []
            for (let i = 0; i < 2; i++) { const [t, f] = mk(); tex.push(t); fb.push(f) }
            cur = 0
            gl.useProgram(P_INIT.p)
            gl.viewport(0, 0, SW, SH)
            gl.uniform1f(P_INIT.u('seed'), Math.random() * 100)
            gl.uniform2f(P_INIT.u('res'), SW, SH)
            gl.bindFramebuffer(gl.FRAMEBUFFER, fb[cur])
            gl.drawArrays(gl.TRIANGLES, 0, 3)
            step(1500) // 開いた時にはもう模様ができている
        }
        const size = () => {
            const d = Math.min(window.devicePixelRatio || 1, 2)
            W = Math.round(window.innerWidth * d)
            H = Math.round(window.innerHeight * d)
            cv.width = W
            cv.height = H
        }
        const draw = () => {
            gl.useProgram(P_DRAW.p)
            gl.bindFramebuffer(gl.FRAMEBUFFER, null)
            gl.viewport(0, 0, W, H)
            gl.activeTexture(gl.TEXTURE1)
            gl.bindTexture(gl.TEXTURE_2D, tex[1 - cur])
            gl.activeTexture(gl.TEXTURE0)
            gl.bindTexture(gl.TEXTURE_2D, tex[cur])
            gl.uniform1i(P_DRAW.u('S'), 0)
            gl.uniform1i(P_DRAW.u('S0'), 1)
            gl.uniform1f(P_DRAW.u('fr'), acc)
            gl.uniform2f(P_DRAW.u('sres'), SW, SH)
            gl.uniform1f(P_DRAW.u('lv'), LEVELS)
            // 読みやすさの切り替え（Veil.tsx が html に書く）。5〜7 は配色そのものを変える。トップは変えない
            const ds = document.documentElement.dataset
            const vv = Number(ds.veil || 0)
            gl.uniform1i(P_DRAW.u('tone'), ds.top !== '1' && vv >= 5 ? vv - 4 : 0)
            gl.drawArrays(gl.TRIANGLES, 0, 3)
        }

        size()
        alloc()
        draw()
        cv.style.opacity = '1'
        if (still) return

        let raf = 0, alive = true, last = performance.now()
        // 重い端末の見張り：最初の3秒の平均が 1コマ 45ms を超えたら、その場で止める
        let probeT = 0, probeN = 0, stopped = false
        const frame = (now: number) => {
            if (!alive || stopped) return
            const dt = Math.min(0.1, (now - last) / 1000)
            last = now
            if (probeT < 3) {
                probeT += dt; probeN++
                if (probeT >= 3 && probeT / probeN > 0.045) { stopped = true; return }
            }
            tt += dt * 60 * SPEED
            acc += 4 * SPEED
            const n = Math.floor(acc)
            acc -= n
            autoT += dt * SPEED
            if (autoT > 7) { autoT = 0; brush = [Math.random(), Math.random(), 0.012] }
            if (n > 0) step(n)
            draw()
            raf = requestAnimationFrame(frame)
        }
        raf = requestAnimationFrame(frame)

        // スマホはスクロールでアドレスバーが出入りして高さが変わる。幅が変わった時だけ育て直す
        let rt = 0, lastW = window.innerWidth
        const onResize = () => {
            clearTimeout(rt)
            rt = window.setTimeout(() => {
                size()
                if (window.innerWidth !== lastW) { lastW = window.innerWidth; alloc() }
                draw()
            }, 200)
        }
        window.addEventListener('resize', onResize)
        const vis = () => {
            cancelAnimationFrame(raf)
            if (!document.hidden && !stopped) { last = performance.now(); raf = requestAnimationFrame(frame) }
        }
        document.addEventListener('visibilitychange', vis)
        // 読みやすさを切り替えた時、止まっていても描き直す
        let lastSZ = sz()
        const mo = new MutationObserver(() => {
            if (sz() !== lastSZ) { lastSZ = sz(); alloc() }
            draw()
        })
        mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-veil', 'data-top', 'data-scale'] })

        return () => {
            alive = false
            cancelAnimationFrame(raf)
            clearTimeout(rt)
            window.removeEventListener('resize', onResize)
            document.removeEventListener('visibilitychange', vis)
            mo.disconnect()
        }
    }, [])

    return (
        <>
            {/* 静止画（WebGL2 が無い時もこれが見える） */}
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
