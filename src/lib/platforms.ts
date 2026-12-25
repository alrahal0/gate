import { say, type Lang } from "./copy";

export type PlatformId = "tiktok" | "instagram" | "facebook" | "youtube" | "x";

export const PLATFORM_LABEL: Record<PlatformId, string> = {
  tiktok: "تيك توك",
  instagram: "إنستغرام",
  facebook: "فيسبوك",
  youtube: "يوتيوب",
  x: "إكس",
};

export function platformName(id: PlatformId, lang: Lang = "ar"): string {
  return say(lang, id);
}

export function normalizeInput(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^(www\.|vm\.|vt\.|m\.|youtu\.be|music\.)/i.test(trimmed) || trimmed.includes(".")) {
    return `https://${trimmed}`;
  }
  return trimmed;
}

export function detectPlatform(raw: string): PlatformId | null {
  let url: URL;
  try {
    url = new URL(normalizeInput(raw));
  } catch {
    return null;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return null;
  const host = url.hostname.toLowerCase().replace(/^www\./, "");
  if (host === "youtu.be" || host.endsWith("youtube.com") || host.endsWith("youtube-nocookie.com")) {
    return "youtube";
  }
  if (host.endsWith("tiktok.com") || host === "vm.tiktok.com" || host === "vt.tiktok.com") return "tiktok";
  if (host.endsWith("instagram.com")) return "instagram";
  if (
    host.endsWith("facebook.com") ||
    host === "fb.watch" ||
    host === "fb.me" ||
    host.endsWith("fb.com")
  ) {
    return "facebook";
  }
  if (host === "x.com" || host.endsWith("twitter.com")) return "x";
  return null;
}

export function statusIdFromX(raw: string): string | null {
  const match = normalizeInput(raw).match(/status\/(\d+)/);
  return match?.[1] ?? null;
}

export function safeFileBase(title: string): string {
  const clean = title.replace(/[\\/:*?"<>|]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 60);
  return clean || "gate";
}

export function formatBytes(bytes?: number | null, lang: Lang = "ar"): string {
  if (!bytes || bytes <= 0) return "";
  const mb = bytes / 1048576;
  if (lang === "en") {
    if (mb < 0.1) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
    const rounded = mb >= 10 ? String(Math.round(mb)) : mb.toFixed(1);
    return `${rounded} MB`;
  }
  if (mb < 0.1) return `${Math.max(1, Math.round(bytes / 1024))} ك.ب`;
  const rounded = mb >= 10 ? String(Math.round(mb)) : mb.toFixed(1);
  return `${rounded} م.ب`;
}

export function formatDuration(seconds?: number | null): string {
  if (!seconds || seconds <= 0) return "";
  const total = Math.round(seconds);
  const minutes = Math.floor(total / 60);
  const rest = total % 60;
  return `${minutes}:${String(rest).padStart(2, "0")}`;
}
