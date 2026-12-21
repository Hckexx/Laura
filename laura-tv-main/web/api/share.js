// Link previews: when WhatsApp, Telegram, Discord and similar bots open /movie/123 or /tv/123,
// they get a tiny page with the title, poster and blurb. Real people still get the normal app (see vercel.json).
const API = (process.env.VITE_API_BASE_URL || 'https://ibrax-server.onrender.com/api/v1').replace(/\/+$/, '')
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))

export default async function handler(req, res) {
  const type = req.query.type === 'tv' ? 'tv' : req.query.type === 'movie' ? 'movie' : ''
  const id = Number(req.query.id)
  const origin = `https://${req.headers.host}`
  let title = 'LauraTV'
  let desc = 'Watch movies, series and anime on LauraTV.'
  let image = `${origin}/icon-512.png`
  if (type && Number.isInteger(id) && id > 0) {
    try {
      const ctl = new AbortController()
      const t = setTimeout(() => ctl.abort(), 6000)
      const r = await fetch(`${API}/${type === 'tv' ? 'tv' : 'movies'}/${id}`, { signal: ctl.signal })
      clearTimeout(t)
      if (r.ok) {
        const j = await r.json()
        const d = j && typeof j === 'object' && 'data' in j && !('id' in j) ? j.data : j
        const name = d?.title || d?.name
        if (name) {
          const year = String(d?.release_date || d?.first_air_date || '').slice(0, 4)
          title = `${name}${year ? ` (${year})` : ''} on LauraTV`
          if (d?.overview) desc = String(d.overview).slice(0, 200)
          const p = d?.poster_path
          if (typeof p === 'string' && p) image = p.startsWith('http') ? p : `https://image.tmdb.org/t/p/w500${p}`
        }
      }
    } catch { /* fall back to the generic preview */ }
  }
  const url = `${origin}/${type || ''}${type ? `/${id}` : ''}`
  res.setHeader('Content-Type', 'text/html; charset=utf-8')
  res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400')
  res.status(200).send(`<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta property="og:type" content="website"><meta property="og:site_name" content="LauraTV">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${esc(image)}"><meta property="og:url" content="${esc(url)}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(desc)}"><meta name="twitter:image" content="${esc(image)}">
</head><body><a href="${esc(url)}">${esc(title)}</a></body></html>`)
}
