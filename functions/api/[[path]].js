/**
 * Cloudflare Pages Function — Secure Server-Side Proxy for Railway API
 *
 * Reads `env.RAILWAY_API_URL` from Cloudflare Pages Environment Variables so the
 * Railway backend URL is NEVER exposed in frontend JavaScript bundles.
 *
 * Security protections:
 * - Blocks path traversal (`..`, null bytes, absolute URL injection)
 * - Allows only safe HTTP methods (GET, HEAD, OPTIONS)
 * - Strips sensitive request headers (Cookie, Authorization, Host)
 * - Adds security headers to every proxied response
 */

const ALLOWED_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

const SECURITY_HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Cache-Control": "public, max-age=60, s-maxage=120",
};

export async function onRequest(context) {
  const { request, env, params } = context;

  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: SECURITY_HEADERS });
  }

  if (!ALLOWED_METHODS.has(request.method)) {
    return jsonError("Method not allowed", 405);
  }

  const rawBaseUrl = (env.RAILWAY_API_URL || "").trim().replace(/\/+$/, "");
  if (!rawBaseUrl) {
    return jsonError("Backend proxy is not configured (missing RAILWAY_API_URL).", 503);
  }

  let parsedBase;
  try {
    parsedBase = new URL(rawBaseUrl);
    if (parsedBase.protocol !== "https:") {
      return jsonError("Invalid backend configuration (HTTPS required).", 500);
    }
  } catch {
    return jsonError("Invalid backend URL configuration.", 500);
  }

  const pathSegments = Array.isArray(params.path)
    ? params.path
    : params.path
      ? [params.path]
      : [];

  // Prevent path traversal and empty/dangerous segments
  const safeSegments = [];
  for (const seg of pathSegments) {
    let decoded;
    try {
      decoded = decodeURIComponent(seg);
    } catch {
      return jsonError("Invalid path encoding.", 400);
    }
    if (
      !decoded ||
      decoded === "." ||
      decoded === ".." ||
      decoded.includes("/") ||
      decoded.includes("\\") ||
      decoded.includes("\0")
    ) {
      return jsonError("Invalid request path.", 400);
    }
    safeSegments.push(encodeURIComponent(decoded));
  }

  const incomingUrl = new URL(request.url);
  const targetUrl = new URL(`/api/${safeSegments.join("/")}${incomingUrl.search}`, parsedBase);

  // Double-check origin never escaped the configured Railway host
  if (targetUrl.origin !== parsedBase.origin) {
    return jsonError("Forbidden target.", 403);
  }

  // Forward only safe headers (strip Cookie, Authorization, etc.)
  const forwardHeaders = new Headers();
  forwardHeaders.set("Accept", request.headers.get("Accept") || "application/json");
  forwardHeaders.set("User-Agent", "AniDubWeb-Cloudflare-Proxy/1.0");

  try {
    const upstream = await fetch(targetUrl.toString(), {
      method: request.method,
      headers: forwardHeaders,
      redirect: "manual",
    });

    const responseHeaders = new Headers(SECURITY_HEADERS);
    const contentType = upstream.headers.get("Content-Type");
    if (contentType) {
      responseHeaders.set("Content-Type", contentType);
    }

    return new Response(upstream.body, {
      status: upstream.status,
      headers: responseHeaders,
    });
  } catch {
    return jsonError("Upstream backend is currently unreachable.", 502);
  }
}

function jsonError(message, status) {
  return new Response(JSON.stringify({ error: message }), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...SECURITY_HEADERS,
    },
  });
}
