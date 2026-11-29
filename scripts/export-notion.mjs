// 今の Notion の中身を Markdown に書き出す（サイトを Obsidian 正本に移すための1回きりの移行用）
// ※ 2026-11-29 の移行で使った記録。notion-client はもう入れていないので、このままでは動かない
// 出力: OUT/works/<slug>.<lang>.md, OUT/pages/<slug>.<lang>.md, 画像は IMG/<slug>/
import { NotionAPI } from 'notion-client'
import fs from 'fs'
import path from 'path'
const [,, OUT, IMG, IDS] = process.argv
const env = Object.fromEntries(fs.readFileSync('.env.local','utf8').split('\n').filter(l=>l.includes('=')).map(l=>[l.slice(0,l.indexOf('=')).trim(), l.slice(l.indexOf('=')+1).trim().replace(/^"|"$/g,'')]))
const api = new NotionAPI({ ofetchOptions: { headers: { 'user-agent':'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36', accept:'*/*', origin:'https://www.notion.so', referer:'https://www.notion.so/' } } })
const V = b => b?.value?.value || b?.value
// Notion の装飾付きテキスト → Markdown。同じ装飾が続く所はひとまとめにし、記号の内側に空白や改行を入れない
const rt = (t) => {
  const segs = (t||[]).map(([text, d]) => {
    const f = { b:false, i:false, s:false, c:false, a:null }
    for (const dec of (d||[])) { if (dec[0]==='a') f.a = dec[1]; else if ('bisc'.includes(dec[0])) f[dec[0]] = true }
    return { text, ...f }
  })
  const groups = []
  for (const g of segs) {
    const last = groups[groups.length-1]
    if (last && last.b===g.b && last.i===g.i && last.s===g.s && last.c===g.c) last.items.push(g)
    else groups.push({ b:g.b, i:g.i, s:g.s, c:g.c, items:[g] })
  }
  const linkify = (it) => {
    if (!it.a) return it.text
    if (it.text.trim() === it.a) return `<${it.a}>`
    return `[${it.text}](${it.a})`
  }
  return groups.map(g => {
    const inner = g.items.map(linkify).join('')
    const open = (g.c?'`':'') + (g.s?'~~':'') + (g.b?'**':'') + (g.i?'*':'')
    const close = open.split('').reverse().join('')
    if (!open) return inner
    // 行ごとに包む。前後の空白は記号の外へ
    return inner.split('\n').map(line => {
      const m = line.match(/^(\s*)([\s\S]*?)(\s*)$/)
      return m[2] ? `${m[1]}${open}${m[2]}${close}${m[3]}` : line
    }).join('\n')
  }).join('')
}
const report = []
async function dl(url, dir, name) {
  fs.mkdirSync(dir, { recursive: true })
  const r = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0' } })
  if (!r.ok) throw new Error('HTTP '+r.status)
  const ct = r.headers.get('content-type')||''
  const ext = ct.includes('png')?'png':ct.includes('gif')?'gif':ct.includes('webp')?'webp':'jpg'
  const f = `${name}.${ext}`
  fs.writeFileSync(path.join(dir, f), Buffer.from(await r.arrayBuffer()))
  return f
}
async function render(rm, id, slug, depth, ctx) {
  const b = V(rm.block[id]); if (!b) return ''
  const kids = async (ind) => { let s=''; for (const c of (b.content||[])) s += await render(rm, c, slug, depth+1, {...ctx, indent: ind}); return s }
  const ind = ctx.indent||''
  const t = rt(b.properties?.title)
  switch (b.type) {
    case 'page': return depth===0 ? await kids('') : `${ind}- [${t}]\n`
    // 空の段落は Notion では空白行として見えている＝残す
    case 'text': return (t.trim() ? `${ind}${t}\n\n` : `&nbsp;\n\n`) + await kids(ind)
    // 見出しにも子がある（開閉できる見出し）＝子も書き出す
    case 'header': return `## ${t}\n\n` + await kids('')
    case 'sub_header': return `### ${t}\n\n` + await kids('')
    case 'sub_sub_header': return `#### ${t}\n\n` + await kids('')
    case 'bulleted_list': return `${ind}- ${t}\n` + await kids(ind+'  ')
    case 'numbered_list': return `${ind}1. ${t}\n` + await kids(ind+'   ')
    case 'to_do': return `${ind}- [ ] ${t}\n`
    case 'quote': return `> ${t.replace(/\n/g,'\n> ')}\n\n`
    case 'callout': return `> ${t}\n\n` + await kids(ind)
    case 'toggle': return `${ind}- ${t}\n` + await kids(ind+'  ') + '\n'
    case 'divider': return `---\n\n`
    case 'column_list': case 'column': return await kids(ind)
    case 'code': return '```\n'+(b.properties?.title||[]).map(x=>x[0]).join('')+'\n```\n\n'
    case 'image': {
      const raw = b.format?.display_source || b.properties?.source?.[0]?.[0]
      // 公開ページの画像は notion.so/image を通すと取れる（react-notion-x と同じやり方）
      const src = raw && (raw.startsWith('attachment:') || raw.includes('amazonaws.com') || raw.includes('notion-static') || raw.startsWith('/'))
        ? `https://www.notion.so/image/${encodeURIComponent(raw)}?table=block&id=${b.id}&cache=v2`
        : raw
      const cap = rt(b.properties?.caption)
      if (!src) { report.push(`${slug}: image without src ${id}`); return '' }
      try {
        const n = String(++ctx.n.i).padStart(2,'0')
        const f = await dl(src, path.join(IMG, slug), n)
        // 幅を指定した画像は Obsidian の書き方（![説明|幅](ファイル)）で残す
        const w = b.format?.block_width && !b.format?.block_full_width && !b.format?.block_page_width ? `|${Math.round(b.format.block_width)}` : ''
        return `![${cap}${w}](${slug}/${f})\n\n`
      } catch (e) { report.push(`${slug}: image download failed ${id} ${e.message} ${src.slice(0,80)}`); return `![${cap}](${src})\n\n` }
    }
    case 'video': case 'embed': case 'bookmark': {
      const src = b.format?.display_source || b.properties?.source?.[0]?.[0] || b.properties?.link?.[0]?.[0]
      return src ? `${src}\n\n` : ''
    }
    case 'table': {
      const order = b.format?.table_block_column_order || []
      let rows = []
      for (const r of (b.content||[])) { const rb = V(rm.block[r]); rows.push(order.map(k => rt(rb?.properties?.[k]).replace(/\|/g,'\\|').replace(/\n/g,' '))) }
      if (!rows.length) return ''
      return '| '+rows[0].join(' | ')+' |\n|'+rows[0].map(()=>' --- |').join('')+'\n'+rows.slice(1).map(r=>'| '+r.join(' | ')+' |').join('\n')+'\n\n'
    }
    default: report.push(`${slug}: unhandled ${b.type}`); return t ? `${ind}${t}\n\n` : await kids(ind)
  }
}
function props(rm, id) {
  const b = V(rm.block[id]); const coll = Object.values(rm.collection||{}).map(V)[0]
  const out = { title: rt(b?.properties?.title) }
  if (coll?.schema) for (const [k, s] of Object.entries(coll.schema)) {
    if (k==='title') continue
    const v = b?.properties?.[k]; if (!v) continue
    out[s.name] = s.type==='checkbox' ? v[0][0]==='Yes' : rt(v)
  }
  out.cover = b?.format?.page_cover || ''
  return out
}
const yaml = o => '---\n'+Object.entries(o).map(([k,v])=>`${JSON.stringify(k).slice(1,-1).includes(' ')?JSON.stringify(k):k}: ${typeof v==='boolean'?v:JSON.stringify(v)}`).join('\n')+'\n---\n\n'
const jobs = fs.readFileSync(IDS,'utf8').trim().split('\n').map(l=>{const [lang,slug,id]=l.split(' ');return {kind:'works',lang,slug,id}})
for (const s of ['upcoming','cv','statement','contact']) for (const [lang,k] of [['ja','JP'],['en','EN']]) jobs.push({kind:'pages',lang,slug:s,id:env[`NOTION_${s.toUpperCase()}_ID_${k}`]})
for (const j of jobs.filter(j => !process.env.ONLY || process.env.ONLY.split(',').includes(`${j.kind}:${j.slug}`))) {
  try {
    const rm = await api.getPage(j.id, { signFileUrls: true })
    // 開閉できる見出しの中身は getPage では来ない＝足りないブロックを取り足す
    for (let round = 0; round < 6; round++) {
      const miss = [...new Set(Object.values(rm.block).flatMap(b => V(b)?.content || []))].filter(k => !rm.block[k])
      if (!miss.length) break
      const more = await api.getBlocks(miss)
      Object.assign(rm.block, more?.recordMap?.block || {})
    }
    const pid = Object.keys(rm.block).find(k => k.replace(/-/g,'')===j.id.replace(/-/g,'')) || Object.keys(rm.block)[0]
    let meta = j.kind==='works' ? props(rm, pid) : { title: j.slug }
    const target = path.join(OUT, j.kind, `${j.slug}.${j.lang}.md`)
    if (fs.existsSync(target)) {
      // 前に足した項目（年・種類・説明・順番・表紙など）は残す
      const fm = fs.readFileSync(target,'utf8').split('\n---\n')[0].replace(/^---\n/,'')
      const keep = {}
      for (const l of fm.split('\n')) { const m = l.match(/^(title|year|type|description|order|show|cover):\s*(.*)$/); if (m) keep[m[1]] = m[2]==='true'?true:m[2]==='false'?false:/^\d+$/.test(m[2])?Number(m[2]):JSON.parse(m[2]) }
      meta = { ...keep }
    }
    const imgslug = `${j.kind==='works'?'':'page-'}${j.slug}-${j.lang}`
    const body = await render(rm, pid, imgslug, 0, { n: { i: 0 } })
    fs.mkdirSync(path.join(OUT, j.kind), { recursive: true })
    fs.writeFileSync(path.join(OUT, j.kind, `${j.slug}.${j.lang}.md`), yaml({ ...meta, slug: j.slug, lang: j.lang, notion_id: j.id }) + body.replace(/\n{3,}/g,'\n\n'))
    console.log('ok', j.kind, j.slug, j.lang, body.length)
  } catch (e) { console.log('FAIL', j.kind, j.slug, j.lang, e.message) }
}
console.log('--- report'); console.log(report.join('\n'))
