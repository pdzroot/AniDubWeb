/**
 * API helper for AniDubFlix.
 *
 * Uses the Cloudflare Pages Function proxy (`/api/...`) first, and if the proxy
 * is not configured yet it falls back directly to the public AniDubFlix gateway.
 */

const GATEWAY_FALLBACK = 'https://getapiantiflix.up.railway.app';

export function safeHttpsUrl(raw) {
  if (typeof raw !== 'string') return '';
  try {
    const u = new URL(raw);
    return u.protocol === 'https:' ? u.toString() : '';
  } catch {
    return '';
  }
}

function normalizeAnime(item) {
  return {
    id: String(item?.id ?? item?.mal_id ?? ''),
    title: String(item?.title || item?.title_english || 'Untitled'),
    titleJp: String(item?.title_japanese || ''),
    score: String(item?.rating ?? item?.score ?? '8.5'),
    episodes: Number(item?.totalEpisodes ?? item?.episodes ?? 12) || 12,
    language: String(item?.language || (item?.hasHindiDub ? 'Hindi Dub' : 'Sub')),
    hasHindiDub: Boolean(item?.hasHindiDub),
    status: String(item?.status || 'Available'),
    type: String(item?.type || 'Series'),
    year: String(item?.year || ''),
    synopsis: String(item?.synopsis || 'Watch in HD on AniDubFlix.'),
    poster: safeHttpsUrl(item?.poster || item?.image || ''),
    banner: safeHttpsUrl(item?.banner || item?.poster || ''),
    genres: Array.isArray(item?.genres)
      ? item.genres.map((g) => (typeof g === 'string' ? g : g?.name)).filter(Boolean)
      : [],
    episodeList: Array.isArray(item?.episodes) ? item.episodes : null,
  };
}

async function fetchJsonWithTimeout(url, timeoutMs = 12000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

async function fetchFromGateway(path, timeoutMs = 12000) {
  try {
    return await fetchJsonWithTimeout(`/api${path}`, timeoutMs);
  } catch {
    return await fetchJsonWithTimeout(`${GATEWAY_FALLBACK}/api${path}`, timeoutMs);
  }
}

export async function fetchTrendingAnime() {
  const data = await fetchFromGateway('/home', 12000);
  const list = Array.isArray(data?.results) ? data.results : Array.isArray(data?.data) ? data.data : [];
  return { items: list.map(normalizeAnime).filter((a) => a.id), source: 'anidubflix' };
}

export async function searchAnime(query) {
  const clean = String(query || '').trim().slice(0, 80);
  if (!clean) return fetchTrendingAnime();
  const data = await fetchFromGateway(`/search?q=${encodeURIComponent(clean)}`, 12000);
  const list = Array.isArray(data?.results) ? data.results : Array.isArray(data?.data) ? data.data : [];
  return { items: list.map(normalizeAnime).filter((a) => a.id), source: 'anidubflix' };
}

export async function fetchAnimeDetails(id) {
  const data = await fetchFromGateway(`/anime/${encodeURIComponent(id)}`, 12000);
  return data?.data ? normalizeAnime(data.data) : null;
}

export async function fetchWatchStream(episodeId, { provider = 'auto', lang = 'dub' } = {}) {
  const qs = `provider=${encodeURIComponent(provider)}&lang=${encodeURIComponent(lang)}`;
  return await fetchFromGateway(`/watch/${encodeURIComponent(episodeId)}?${qs}`, 20000);
}
