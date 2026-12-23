/**
 * Safe API helper for AniDubWeb.
 *
 * 1. First tries the Cloudflare Pages Function proxy (`/api/...`), which reads
 *    `RAILWAY_API_URL` securely from Cloudflare Environment Variables.
 * 2. If the proxy isn't configured yet (503 / 404 / network error in local preview),
 *    it gracefully falls back to the public read-only Jikan API so the site stays usable.
 */

const JIKAN_BASE = 'https://api.jikan.moe/v4';

export function safeHttpsUrl(raw) {
  if (typeof raw !== 'string') return '';
  try {
    const u = new URL(raw);
    return u.protocol === 'https:' ? u.toString() : '';
  } catch {
    return '';
  }
}

export function safeYoutubeEmbedUrl(raw) {
  if (typeof raw !== 'string') return '';
  try {
    const u = new URL(raw);
    const isYouTube =
      u.hostname === 'www.youtube.com' ||
      u.hostname === 'youtube.com' ||
      u.hostname === 'www.youtube-nocookie.com';
    if (u.protocol === 'https:' && isYouTube && u.pathname.startsWith('/embed/')) {
      return `https://www.youtube-nocookie.com${u.pathname}?rel=0`;
    }
    return '';
  } catch {
    return '';
  }
}

function normalizeAnime(item) {
  const images = item?.images || {};
  const poster =
    safeHttpsUrl(images?.webp?.large_image_url) ||
    safeHttpsUrl(images?.jpg?.large_image_url) ||
    safeHttpsUrl(images?.jpg?.image_url) ||
    safeHttpsUrl(item?.poster) ||
    safeHttpsUrl(item?.image) ||
    '';

  const genres = Array.isArray(item?.genres)
    ? item.genres
        .map((g) => (typeof g === 'string' ? g : g?.name))
        .filter(Boolean)
    : [];

  return {
    id: item?.mal_id ?? item?.id ?? Math.random().toString(36).slice(2),
    title: String(item?.title_english || item?.title || 'Untitled'),
    titleJp: String(item?.title_japanese || ''),
    score: typeof item?.score === 'number' ? item.score.toFixed(1) : 'N/A',
    episodes: item?.episodes ?? '?',
    status: String(item?.status || 'Unknown'),
    type: String(item?.type || 'TV'),
    year: item?.year || item?.aired?.prop?.from?.year || '',
    synopsis: String(item?.synopsis || 'No synopsis available.'),
    poster,
    genres,
    trailerUrl: safeYoutubeEmbedUrl(item?.trailer?.embed_url || ''),
  };
}

async function fetchJsonWithTimeout(url, timeoutMs = 8000) {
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

export async function fetchTrendingAnime() {
  try {
    const data = await fetchJsonWithTimeout('/api/anime/trending', 5000);
    const list = Array.isArray(data) ? data : data?.data;
    if (Array.isArray(list) && list.length > 0) {
      return { items: list.map(normalizeAnime), source: 'railway' };
    }
  } catch {
    // Fallback to public Jikan API when proxy is not configured yet
  }

  const data = await fetchJsonWithTimeout(`${JIKAN_BASE}/top/anime?limit=18`);
  const list = Array.isArray(data?.data) ? data.data : [];
  return { items: list.map(normalizeAnime), source: 'jikan' };
}

export async function searchAnime(query) {
  const clean = String(query || '').trim().slice(0, 80);
  if (!clean) return fetchTrendingAnime();

  const encoded = encodeURIComponent(clean);

  try {
    const data = await fetchJsonWithTimeout(`/api/anime/search?q=${encoded}`, 5000);
    const list = Array.isArray(data) ? data : data?.data;
    if (Array.isArray(list)) {
      return { items: list.map(normalizeAnime), source: 'railway' };
    }
  } catch {
    // Fallback to public Jikan API when proxy is not configured yet
  }

  const data = await fetchJsonWithTimeout(`${JIKAN_BASE}/anime?q=${encoded}&limit=18&sfw=true`);
  const list = Array.isArray(data?.data) ? data.data : [];
  return { items: list.map(normalizeAnime), source: 'jikan' };
}
