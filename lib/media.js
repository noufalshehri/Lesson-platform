// Free stock images for the studio's media library and the AI assistant, searched on the server so API keys stay secret.
//   GET /api/media/search?q=&kind=&page=   kind: '' (all) | photograph | illustration
//   GET /api/media/img?u=<url>             an image re-served from our origin: lets the browser store the chosen one, and
//                                          shows Openverse thumbnails, which browsers now refuse to load from other sites
// Providers, in order: Pixabay (env PIXABAY_KEY: photos, illustrations and vectors, reviewed, SafeSearch on) and
// Pexels (env PEXELS_KEY: photos only). With neither key the search answers 404 no_provider and the browser falls back
// to Openverse. Pixabay asks that results be cached for 24 hours, which also keeps us far inside its rate limit.

const JSONH = { 'content-type': 'application/json; charset=utf-8' };
const json = (data, status = 200, extra = {}) => new Response(JSON.stringify(data), { status, headers: { ...JSONH, ...extra } });
const err = (code, status) => json({ error: code }, status, { 'cache-control': 'no-store' });
const DAY = 86400;
const PER = 24;
// only these hosts may be fetched through /media/img (no open proxy)
const IMG_HOSTS = new Set(['pixabay.com', 'cdn.pixabay.com', 'images.pexels.com', 'api.openverse.org']);
const UA = 'MadbotLessons/1.0 (+https://app.madbot.store)';
const MAX_IMG = 6 * 1024 * 1024;

export const mediaProviders = env => [env.PIXABAY_KEY && 'pixabay', env.PEXELS_KEY && 'pexels'].filter(Boolean);

// cache keys live on our own origin: Cloudflare's cache only stores keys on the site's zone
const cacheStore = () => (typeof caches !== 'undefined' && caches.default) || null;
async function cached(key, ttl, make) {
  const c = cacheStore(), req = c && new Request(key);
  if (c) { const hit = await c.match(req); if (hit) return hit; }
  const res = await make();
  if (c && res.ok) await c.put(req, new Response(res.clone().body, { status: res.status, headers: { ...Object.fromEntries(res.headers), 'cache-control': `public, max-age=${ttl}` } }));
  return res;
}

async function pixabay(env, q, kind, page, f) {
  const type = kind === 'photograph' ? 'photo' : kind === 'illustration' ? 'illustration' : 'all';
  const u = `https://pixabay.com/api/?key=${encodeURIComponent(env.PIXABAY_KEY)}&q=${encodeURIComponent(q)}&image_type=${type}&safesearch=true&per_page=${PER}&page=${page}&lang=en`;
  const r = await f(u);
  if (r.status === 429) return { busy: true };
  if (!r.ok) return null;
  const j = await r.json();
  const items = (j.hits || []).filter(h => h.webformatURL).map(h => ({ id: 'pb' + h.id, thumb: h.previewURL || h.webformatURL, full: h.webformatURL, t: h.tags || '', tags: h.tags || '', kind: h.type || '' }));
  return { provider: 'pixabay', items, more: page * PER < Math.min(j.totalHits || 0, 500) };
}

async function pexels(env, q, kind, page, f) {
  if (kind === 'illustration') return { provider: 'pexels', items: [], more: false };
  const r = await f(`https://api.pexels.com/v1/search?query=${encodeURIComponent(q)}&per_page=${PER}&page=${page}&locale=en-US`, { headers: { authorization: env.PEXELS_KEY } });
  if (r.status === 429) return { busy: true };
  if (!r.ok) return null;
  const j = await r.json();
  const items = (j.photos || []).filter(p => p.src).map(p => ({ id: 'px' + p.id, thumb: p.src.tiny || p.src.medium, full: p.src.medium || p.src.large, t: p.alt || '', tags: p.alt || '', credit: p.photographer || '' }));
  return { provider: 'pexels', items, more: !!j.next_page };
}

export async function handleMedia(request, env, me, sub, f = fetch) {
  const url = new URL(request.url);
  if (sub === 'search') {
    if (!me) return err('auth', 401);
    const q = String(url.searchParams.get('q') || '').trim().toLowerCase().slice(0, 80);
    const kind = ['photograph', 'illustration'].includes(url.searchParams.get('kind')) ? url.searchParams.get('kind') : '';
    const page = Math.min(Math.max(parseInt(url.searchParams.get('page'), 10) || 1, 1), 20);
    const provs = mediaProviders(env);
    if (!provs.length) return err('no_provider', 404);
    if (!q) return json({ provider: provs[0], items: [], more: false });
    const key = `${url.origin}/api/media/_cache/search?q=${encodeURIComponent(q)}&k=${kind}&p=${page}&v=${provs.join('.')}`;
    return cached(key, DAY, async () => {
      let busy = false;
      for (const p of provs) {
        const out = await (p === 'pixabay' ? pixabay : pexels)(env, q, kind, page, f).catch(() => null);
        if (out && out.busy) { busy = true; continue; }
        if (out && (out.items.length || p === provs[provs.length - 1])) return json(out, 200, { 'cache-control': `private, max-age=${DAY}` });
      }
      return busy ? err('busy', 429) : err('provider_failed', 502);
    });
  }
  if (sub === 'img') {
    let target;
    try { target = new URL(url.searchParams.get('u') || ''); } catch { return err('bad_url', 400); }
    if (target.protocol !== 'https:' || !IMG_HOSTS.has(target.hostname)) return err('bad_url', 400);
    return cached(url.origin + '/api/media/_cache/img?u=' + encodeURIComponent(target.href), DAY, async () => {
      const r = await f(target.href, { redirect: 'manual', headers: { 'user-agent': UA } });
      if (!r.ok) return err('not_found', 404);
      const type = r.headers.get('content-type') || '';
      if (!/^image\/(jpeg|png|webp|gif)/.test(type)) return err('not_image', 415);
      const buf = await r.arrayBuffer();
      if (buf.byteLength > MAX_IMG) return err('too_large', 413);
      return new Response(buf, { headers: { 'content-type': type, 'cache-control': `private, max-age=${DAY}` } });
    });
  }
  return err('not_found', 404);
}
