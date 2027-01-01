import app from '@tanstack/react-start/server-entry'

type Env = { ONEUP_VERSION?: { id: string } }
type Context = { waitUntil(task: Promise<unknown>): void }

function publicTTL(request: Request, url: URL) {
  if (request.method !== 'GET' || url.search ||
      !['https://1upcat.com', 'http://127.0.0.1:4819'].includes(url.origin)) return 0
  for (const key of ['authorization', 'range', 'upgrade', 'x-tsr-serverfn']) {
    if (request.headers.has(key)) return 0
  }
  // Render public HTML with no cookies or client-controlled forwarding headers.
  if (url.pathname === '/sitemap.xml') return 3600
  if (!/^(?:\*\/\*|text\/html)/i.test(request.headers.get('accept') ?? '*/*')) return 0
  if (/^\/(en|ja|zh-CN)$/.test(url.pathname)) return 180
  return /^\/(en|ja|zh-CN)\/(about|privacy-policy|terms-of-service|blog(?:\/[\w-]+)?|games\/[\w-]+)$/.test(url.pathname) ? 600 : 0
}

function tagged(response: Response, status: string, xml: boolean) {
  const result = new Response(response.body, response)
  result.headers.set('X-1UpCat-Cache', status)
  result.headers.set('Cache-Control', xml ? 'public, max-age=3600, s-maxage=86400' : 'private, no-cache')
  return result
}

export default {
  async fetch(request: Request, env: Env, ctx: Context) {
    const url = new URL(request.url)
    const ttl = publicTTL(request, url)
    const cache = (caches as CacheStorage & { default?: Cache }).default
    const version = env.ONEUP_VERSION?.id
    if (!ttl || !cache || !version) return app.fetch(request)
    const xml = url.pathname === '/sitemap.xml'
    const key = new Request(url.href + '?__public_build=' + encodeURIComponent(version))
    const hit = await cache.match(key).catch(() => undefined)
    if (hit) return tagged(hit, 'HIT', xml)

    const response = await app.fetch(new Request(url.href, {
      headers: { accept: xml ? 'application/xml' : 'text/html' },
    }))
    const h = response.headers
    if (response.status !== 200 || h.has('set-cookie') || h.has('vary') ||
        /private|no-store|no-cache/i.test(h.get('cache-control') ?? '') ||
        !h.get('content-type')?.startsWith(xml ? 'application/xml' : 'text/html')) {
      return response
    }
    const copy = new Response(response.clone().body, response)
    copy.headers.set('Cache-Control', 'public, max-age=' + ttl)
    ctx.waitUntil(cache.put(key, copy).catch(() => console.warn('Public cache write failed')))
    return tagged(response, 'MISS', xml)
  },
}
