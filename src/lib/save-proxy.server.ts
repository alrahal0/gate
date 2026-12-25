import { asLang, say } from "./copy";

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

function allowed(raw: string): URL | null {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || url.username || url.password) return null;
  const host = url.hostname.toLowerCase();
  if (/^\d+\.\d+\.\d+\.\d+$/.test(host) || host === "localhost" || host.endsWith(".local")) return null;
  if (host === "ytdownloaderhub.com") {
    return /^\/api\/files\/[a-f0-9]{32}$/.test(url.pathname) ? url : null;
  }
  if (host === "tikwm.com" || host.endsWith(".tikwm.com")) return url;
  const suffixes = [
    ".tiktokcdn.com",
    ".tiktokcdn-us.com",
    ".tiktokcdn-eu.com",
    ".tiktokv.com",
    ".twimg.com",
    ".cdninstagram.com",
    ".fbcdn.net",
  ];
  return suffixes.some((suffix) => host.endsWith(suffix)) ? url : null;
}

function refererFor(url: URL): string {
  const host = url.hostname.toLowerCase();
  if (host.includes("tiktok")) return "https://www.tiktok.com/";
  if (host.endsWith(".twimg.com")) return "https://x.com/";
  if (host.includes("instagram") || host.endsWith(".cdninstagram.com")) return "https://www.instagram.com/";
  if (host.endsWith(".fbcdn.net")) return "https://www.facebook.com/";
  return "https://ytdownloaderhub.com/";
}

function safeName(name: string, fallbackType: string): string {
  const cleaned = name.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
  if (cleaned) return cleaned;
  if (fallbackType.startsWith("image/")) return "gate.jpg";
  if (fallbackType.startsWith("audio/")) return "gate.mp3";
  return "gate.mp4";
}

export async function proxySave(requestUrl: string): Promise<Response> {
  const incoming = new URL(requestUrl);
  const lang = asLang(incoming.searchParams.get("lang"));
  const target = allowed(incoming.searchParams.get("u") || "");
  if (!target) {
    return Response.json({ ok: false, error: say(lang, "saveNotAllowed") }, { status: 400 });
  }
  let upstream: Response;
  try {
    upstream = await fetch(target, {
      redirect: "follow",
      headers: {
        "User-Agent": UA,
        Accept: "*/*",
        Referer: refererFor(target),
      },
      signal: AbortSignal.timeout(120000),
    });
  } catch {
    return Response.json({ ok: false, error: say(lang, "saveUnreachable") }, { status: 502 });
  }
  if (!allowed(upstream.url)) {
    return Response.json({ ok: false, error: say(lang, "saveRedirectBlocked") }, { status: 400 });
  }
  if (!upstream.ok || !upstream.body) {
    return Response.json({ ok: false, error: say(lang, "saveGone") }, { status: 502 });
  }
  const lengthHeader = upstream.headers.get("content-length");
  const length = lengthHeader ? Number(lengthHeader) : 0;
  if (length > 80 * 1024 * 1024) {
    return Response.json({ ok: false, error: say(lang, "saveTooBig") }, { status: 413 });
  }
  const type = upstream.headers.get("content-type") || "application/octet-stream";
  const filename = safeName(incoming.searchParams.get("name") || "", type);
  const ascii = filename.replace(/[^\x20-\x7E]/g, "_").replace(/["\\]/g, "") || "gate.mp4";
  const headers = new Headers();
  headers.set("content-type", "application/octet-stream");
  headers.set(
    "content-disposition",
    `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(filename)}`,
  );
  headers.set("cache-control", "no-store");
  headers.set("x-content-type-options", "nosniff");
  if (lengthHeader && length > 0) headers.set("content-length", String(length));
  return new Response(upstream.body, { status: 200, headers });
}
