// Known static asset extensions. Anything else is treated as an SPA route
// and served as index.html with text/html, so browsers never get a download
// prompt or "Not Found" plain-text page on direct links / refresh.
const STATIC_ASSET_EXTENSIONS = new Set([
  "js", "mjs", "css", "map",
  "png", "jpg", "jpeg", "gif", "webp", "avif", "svg", "ico", "bmp",
  "woff", "woff2", "ttf", "otf", "eot",
  "json", "xml", "txt", "webmanifest", "pdf",
  "mp3", "mp4", "webm", "ogg", "wav", "mov",
  "zip", "wasm",
]);

const isStaticAsset = (pathname) => {
  const lastDot = pathname.lastIndexOf(".");
  const lastSlash = pathname.lastIndexOf("/");
  if (lastDot <= lastSlash) return false;
  const ext = pathname.slice(lastDot + 1).toLowerCase();
  return STATIC_ASSET_EXTENSIONS.has(ext);
};

const serveIndexHtml = async (request, env) => {
  const indexUrl = new URL("/index.html", request.url);
  const response = await env.ASSETS.fetch(new Request(indexUrl, request));
  const headers = new Headers(response.headers);
  headers.set("content-type", "text/html; charset=utf-8");
  headers.set("cache-control", "no-cache, must-revalidate, max-age=0");
  return new Response(response.body, {
    status: 200,
    statusText: "OK",
    headers,
  });
};

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // Real assets: serve from the bundle as-is (correct content-type).
    if (isStaticAsset(url.pathname)) {
      return env.ASSETS.fetch(request);
    }

    // Everything else (page routes, deep links, refreshes, unknown paths):
    // always return the SPA shell as text/html.
    return serveIndexHtml(request, env);
  },
};
