import { say, type Lang } from "./copy";
import type { MediaCard, MediaOption, JobView } from "./media-types";
import {
  detectPlatform,
  formatBytes,
  formatDuration,
  normalizeInput,
  platformName,
  safeFileBase,
  statusIdFromX,
  type PlatformId,
} from "./platforms";

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
const HUB = "https://ytdownloaderhub.com";

const hits: number[] = [];

function tooMany(): boolean {
  const now = Date.now();
  while (hits.length && now - hits[0]! > 60_000) hits.shift();
  if (hits.length >= 36) return true;
  hits.push(now);
  return false;
}

export class MediaError extends Error {
  status: number;
  code: string;
  constructor(message: string, status = 400, code = "") {
    super(message);
    this.status = status;
    this.code = code;
  }
}

async function readJson(url: string, init: RequestInit = {}, ms = 25000): Promise<{ status: number; data: unknown }> {
  const response = await fetch(url, {
    ...init,
    signal: AbortSignal.timeout(ms),
    headers: {
      Accept: "application/json",
      "User-Agent": UA,
      ...init.headers,
    },
  });
  const text = await response.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  return { status: response.status, data };
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" ? (value as Record<string, unknown>) : null;
}

function humanize(message: string, lang: Lang): string {
  const text = message.toLowerCase();
  if (text.includes("private") || text.includes("login")) return say(lang, "privateClip");
  if (text.includes("paused") || text.includes("youtube downloads")) return say(lang, "youtubePaused");
  if (text.includes("no mp4") || text.includes("no downloadable") || text.includes("usable")) {
    return say(lang, "noDownloadable");
  }
  if (text.includes("too many") || text.includes("rate")) return say(lang, "rateNow");
  return say(lang, "prepareFailed");
}

function proxyFor(bytes?: number | null): boolean {
  if (!bytes || bytes <= 0) return true;
  return bytes < 70 * 1024 * 1024;
}

function sizeFromUrl(file: string): { width: number; height: number } {
  const match = file.match(/(\d{2,5})x(\d{2,5})/);
  if (!match) return { width: 0, height: 0 };
  return { width: Number(match[1]), height: Number(match[2]) };
}

function videoLabel(height: number, lang: Lang): string {
  if (height >= 2160) return "4K";
  if (height >= 1440) return "2K";
  if (height >= 1080) return "Full HD";
  if (height >= 720) return "HD";
  if (height >= 480) return "480";
  if (height > 0) return `${height}p`;
  return say(lang, "video");
}

function optionDetail(parts: Array<string | undefined>): string {
  return parts.filter(Boolean).join(" · ");
}

async function resolveTikTok(url: string, lang: Lang): Promise<MediaCard> {
  const endpoint = new URL("https://www.tikwm.com/api/");
  endpoint.searchParams.set("url", url);
  endpoint.searchParams.set("hd", "1");
  const { data } = await readJson(endpoint.toString());
  const root = asRecord(data);
  const payload = asRecord(root?.data);
  if (!payload || root?.code !== 0) {
    throw new MediaError(say(lang, "tiktokReadFailed"));
  }
  const title = String(payload.title || say(lang, "tiktokClip")).slice(0, 180);
  const authorRecord = asRecord(payload.author);
  const author = String(authorRecord?.nickname || authorRecord?.unique_id || payload.author || "");
  const cover = String(payload.cover || payload.origin_cover || "");
  const duration = Number(payload.duration || 0);
  const base = safeFileBase(title);
  const options: MediaOption[] = [];
  const hd = String(payload.hdplay || "");
  const play = String(payload.play || "");
  if (hd) {
    const bytes = Number(payload.hd_size || 0) || null;
    options.push({
      id: "hd",
      label: say(lang, "hdNoMark"),
      detail: optionDetail(["HD", formatBytes(bytes, lang), say(lang, "withAudio")]),
      kind: "video",
      badge: say(lang, "noWatermark"),
      bytes,
      filename: `${base}.mp4`,
      readyUrl: hd,
      proxy: proxyFor(bytes),
    });
  }
  if (play && play !== hd) {
    const bytes = Number(payload.size || 0) || null;
    options.push({
      id: "sd",
      label: say(lang, "sourceQuality"),
      detail: optionDetail([formatBytes(bytes, lang), say(lang, "noWatermark")]),
      kind: "video",
      badge: say(lang, "noWatermark"),
      bytes,
      filename: `${base}.mp4`,
      readyUrl: play,
      proxy: proxyFor(bytes),
    });
  }
  const images = Array.isArray(payload.images) ? payload.images : [];
  images.forEach((item, index) => {
    const image = typeof item === "string" ? item : String(asRecord(item)?.url || "");
    if (!image) return;
    options.push({
      id: `img-${index}`,
      label: say(lang, "photoN", { n: index + 1 }),
      detail: say(lang, "noWatermark"),
      kind: "image",
      badge: say(lang, "imageBadge"),
      filename: `${base}-${index + 1}.jpg`,
      readyUrl: image,
      proxy: true,
    });
  });
  const music = String(payload.music || "");
  if (music) {
    options.push({
      id: "audio",
      label: say(lang, "audioOnly"),
      detail: say(lang, "audioFile"),
      kind: "audio",
      badge: say(lang, "audioBadge"),
      filename: `${base}.mp3`,
      readyUrl: music,
      proxy: true,
    });
  }
  if (!options.length) throw new MediaError(say(lang, "noSavableClip"), 400, "empty");
  return {
    platform: "tiktok",
    platformLabel: platformName("tiktok", lang),
    title,
    author,
    thumbnail: cover,
    durationLabel: formatDuration(duration),
    watermarkFree: true,
    options,
  };
}

async function resolveX(url: string, lang: Lang): Promise<MediaCard> {
  const id = statusIdFromX(url);
  if (!id) throw new MediaError(say(lang, "xIncomplete"));
  const { status, data } = await readJson(`https://api.fxtwitter.com/2/status/${id}`);
  const root = asRecord(data);
  const post = asRecord(root?.status);
  if (!post || status >= 400) {
    throw new MediaError(say(lang, "postMissing"));
  }
  const text = String(post.text || say(lang, "xPost")).replace(/\s+/g, " ").trim().slice(0, 180);
  const author = asRecord(post.author);
  const authorName = String(author?.name || author?.screen_name || "");
  const media = asRecord(post.media);
  const videos = Array.isArray(media?.videos) ? media.videos : [];
  const photos = Array.isArray(media?.photos) ? media.photos : [];
  const base = safeFileBase(text);
  const options: MediaOption[] = [];
  let thumb = "";
  let duration = 0;

  videos.forEach((entry, index) => {
    const video = asRecord(entry);
    if (!video) return;
    if (!thumb) thumb = String(video.thumbnail_url || "");
    duration = duration || Number(video.duration || 0);
    const formats = Array.isArray(video.formats) ? video.formats : [];
    const mp4s = formats
      .map((item) => asRecord(item))
      .filter((item): item is Record<string, unknown> => Boolean(item))
      .filter((item) => {
        const container = String(item.container || "");
        const file = String(item.url || "");
        return container === "mp4" || file.includes(".mp4");
      })
      .map((item) => {
        const file = String(item.url || "");
        const parsed = sizeFromUrl(file);
        return {
          url: file,
          height: Number(item.height || parsed.height || 0),
          width: Number(item.width || parsed.width || 0),
          bitrate: Number(item.bitrate || 0),
          size: Number(item.size || 0),
        };
      })
      .sort((a, b) => Number(b.height || b.bitrate || 0) - Number(a.height || a.bitrate || 0));
    const fallback = String(video.url || "");
    const chosen = mp4s.length
      ? mp4s
      : fallback && !fallback.includes(".m3u8")
        ? [{ url: fallback, height: Number(video.height || sizeFromUrl(fallback).height || 0), bitrate: 0, size: 0 }]
        : [];
    const seen = new Set<number>();
    chosen.forEach((item, formatIndex) => {
      const file = String(item.url || "");
      const height = Number(item.height || 0);
      if (!file || file.includes(".m3u8") || (height && seen.has(height))) return;
      if (height) seen.add(height);
      const bytes = Number(item.size || 0) || null;
      const label = videoLabel(height, lang);
      options.push({
        id: `x-${index}-${formatIndex}`,
        label,
        detail: optionDetail([formatBytes(bytes, lang), say(lang, "originalFile")]),
        kind: "video",
        badge: say(lang, "noMarkShort"),
        bytes,
        filename: `${base}.mp4`,
        readyUrl: file,
        proxy: proxyFor(bytes),
      });
    });
  });

  photos.forEach((entry, index) => {
    const photo = asRecord(entry);
    const file = String(photo?.url || "");
    if (!file) return;
    if (!thumb) thumb = file;
    options.push({
      id: `photo-${index}`,
      label: photos.length > 1 ? say(lang, "photoN", { n: index + 1 }) : say(lang, "photo"),
      detail: say(lang, "originalQuality"),
      kind: "image",
      badge: say(lang, "imageBadge"),
      filename: `${base}-${index + 1}.jpg`,
      readyUrl: file,
      proxy: true,
    });
  });

  if (!options.length) throw new MediaError(say(lang, "noMediaPost"), 400, "empty");
  await Promise.all(
    options.map(async (option) => {
      if (option.kind !== "video" || option.bytes || !option.readyUrl) return;
      try {
        const response = await fetch(option.readyUrl, {
          method: "HEAD",
          redirect: "follow",
          signal: AbortSignal.timeout(7000),
          headers: { "User-Agent": UA, Referer: "https://x.com/" },
        });
        const bytes = Number(response.headers.get("content-length") || 0) || null;
        if (!bytes) {
          if (option.label === "4K" || option.label === "2K" || option.label === "Full HD") option.proxy = false;
          return;
        }
        option.bytes = bytes;
        option.detail = optionDetail([formatBytes(bytes, lang), say(lang, "originalFile")]);
        option.proxy = proxyFor(bytes);
      } catch {
        if (option.label === "4K" || option.label === "2K" || option.label === "Full HD") option.proxy = false;
      }
    }),
  );
  return {
    platform: "x",
    platformLabel: platformName("x", lang),
    title: text,
    author: authorName,
    thumbnail: thumb,
    durationLabel: formatDuration(duration),
    watermarkFree: true,
    options,
  };
}

function hubLabel(option: Record<string, unknown>, lang: Lang): { label: string; kind: MediaOption["kind"] } {
  const ext = String(option.ext || "");
  const kindRaw = String(option.kind || "");
  if (kindRaw.startsWith("audio") || ext === "mp3" || ext === "m4a") {
    return { label: ext === "m4a" ? say(lang, "audioM4a") : say(lang, "audioMp3"), kind: "audio" };
  }
  const height = Number(option.quality_height || 0);
  if (height >= 2160) return { label: "4K", kind: "video" };
  if (height >= 1440) return { label: "2K", kind: "video" };
  if (height >= 1080) return { label: "Full HD", kind: "video" };
  if (height >= 720) return { label: "HD", kind: "video" };
  if (height >= 480) return { label: "480", kind: "video" };
  if (height > 0) return { label: `${height}p`, kind: "video" };
  return { label: say(lang, "videoWord"), kind: "video" };
}

async function resolveHub(url: string, platform: PlatformId, lang: Lang): Promise<MediaCard> {
  const { status, data } = await readJson(
    `${HUB}/api/info`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: HUB,
        Referer: `${HUB}/`,
      },
      body: JSON.stringify({ url }),
    },
    40000,
  );
  const root = asRecord(data);
  if (!root || root.ok !== true || status >= 400) {
    const message = typeof root?.error === "string" ? root.error : "";
    throw new MediaError(humanize(message || "fail", lang), status === 429 ? 429 : 422);
  }
  const list = Array.isArray(root.options) ? root.options : [];
  const title = String(root.title || platformName(platform, lang)).slice(0, 180);
  const base = safeFileBase(title);
  const options: MediaOption[] = [];
  list.forEach((entry, index) => {
    const option = asRecord(entry);
    if (!option || option.size_over_limit === true) return;
    const formatId = String(option.format_id || "");
    if (!formatId) return;
    const mapped = hubLabel(option, lang);
    const bytes = Number(option.filesize || 0) || null;
    const audioNote =
      option.has_audio === false ? say(lang, "noEmbeddedAudio") : option.has_audio === true ? say(lang, "withAudio") : undefined;
    const ext = mapped.kind === "audio" ? (String(option.ext || "mp3") === "m4a" ? "m4a" : "mp3") : "mp4";
    options.push({
      id: `hub-${index}`,
      label: mapped.label,
      detail: optionDetail([formatBytes(bytes, lang), audioNote]),
      kind: mapped.kind,
      badge: platform === "tiktok" ? say(lang, "noWatermark") : mapped.kind === "audio" ? say(lang, "audioBadge") : undefined,
      bytes,
      filename: `${base}.${ext}`,
      formatId,
      proxy: false,
    });
  });
  if (!options.length) throw new MediaError(say(lang, "noQualities"), 400, "empty");
  options.sort((a, b) => {
    const rank = (item: MediaOption) => (item.kind === "video" ? 0 : item.kind === "audio" ? 1 : 2);
    return rank(a) - rank(b);
  });
  return {
    platform,
    platformLabel: platformName(platform, lang),
    title,
    author: String(root.uploader || ""),
    thumbnail: String(root.thumbnail || ""),
    durationLabel: formatDuration(Number(root.duration || 0)),
    watermarkFree: platform === "tiktok",
    options,
  };
}

export async function resolveMedia(raw: string, lang: Lang = "ar"): Promise<MediaCard> {
  if (tooMany()) throw new MediaError(say(lang, "tooMany"), 429);
  const url = normalizeInput(raw);
  const platform = detectPlatform(url);
  if (!platform) {
    throw new MediaError(say(lang, "pastePrompt"));
  }
  if (platform === "tiktok") {
    try {
      return await resolveTikTok(url, lang);
    } catch (error) {
      if (error instanceof MediaError && error.status === 429) throw error;
      try {
        return await resolveHub(url, platform, lang);
      } catch {
        throw error instanceof MediaError ? error : new MediaError(say(lang, "tiktokFetchFailed"));
      }
    }
  }
  if (platform === "x") {
    try {
      return await resolveX(url, lang);
    } catch (error) {
      if (!(error instanceof MediaError) || error.code === "empty") {
        try {
          return await resolveHub(url, platform, lang);
        } catch {
          /* fall through */
        }
      }
      throw error instanceof MediaError ? error : new MediaError(say(lang, "xFetchFailed"));
    }
  }
  return resolveHub(url, platform, lang);
}

function stageLabel(status: string, lang: Lang): string {
  if (status === "queued") return say(lang, "stageQueued");
  if (status === "downloading") return say(lang, "stageDownloading");
  if (status === "processing") return say(lang, "stageProcessing");
  if (status === "completed") return say(lang, "stageCompleted");
  if (status === "failed") return say(lang, "stageFailed");
  if (status === "cancelled") return say(lang, "stageCancelled");
  return say(lang, "stageWorking");
}

function viewJob(raw: unknown, lang: Lang): JobView {
  const job = asRecord(raw);
  if (!job || typeof job.id !== "string") throw new MediaError(say(lang, "unexpectedPrepare"));
  const status = String(job.status || "queued");
  const path = typeof job.download_url === "string" ? job.download_url : "";
  const fileUrl = path.startsWith("/") ? `${HUB}${path}` : path || undefined;
  const progress = Number(job.progress || 0);
  return {
    id: job.id,
    status,
    progress: Number.isFinite(progress) ? progress : 0,
    stage: stageLabel(status, lang),
    fileUrl: status === "completed" ? fileUrl : undefined,
    filename: typeof job.filename === "string" ? job.filename : undefined,
    bytes: Number(job.size || job.filesize || 0) || null,
  };
}

export async function startPrepare(rawUrl: string, formatId: string, lang: Lang = "ar"): Promise<JobView> {
  if (tooMany()) throw new MediaError(say(lang, "tooMany"), 429);
  const url = normalizeInput(rawUrl);
  if (!detectPlatform(url)) throw new MediaError(say(lang, "unsupportedLink"));
  if (!/^[\w:.+-]{1,160}$/.test(formatId)) throw new MediaError(say(lang, "badQuality"));
  const { status, data } = await readJson(
    `${HUB}/api/download`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: HUB,
        Referer: `${HUB}/`,
      },
      body: JSON.stringify({ url, format_id: formatId }),
    },
    90000,
  );
  const root = asRecord(data);
  if (!root || root.ok !== true || status >= 400) {
    const message = typeof root?.error === "string" ? root.error : "";
    throw new MediaError(humanize(message || "fail", lang), status === 429 ? 429 : 422);
  }
  return viewJob(root.job, lang);
}

export async function readPrepare(jobId: string, lang: Lang = "ar"): Promise<JobView> {
  if (!/^[a-f0-9]{32}$/.test(jobId)) throw new MediaError(say(lang, "badJobId"));
  const { status, data } = await readJson(`${HUB}/api/jobs/${jobId}`, {
    headers: { Origin: HUB, Referer: `${HUB}/` },
  }, 20000);
  const root = asRecord(data);
  if (!root || root.ok !== true || status >= 400) {
    throw new MediaError(status === 404 ? say(lang, "jobExpired") : say(lang, "followFailed"), status || 502);
  }
  return viewJob(root.job, lang);
}
