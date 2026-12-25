import { useEffect, useMemo, useState } from "react";
import { ClipboardPaste, Download, Heart, History, LoaderCircle, Share } from "lucide-react";
import { appPath } from "@/lib/app-path";
import { asLang, LANG_KEY, say, type Lang } from "@/lib/copy";
import type { JobView, MediaCard, MediaOption } from "@/lib/media-types";
import { detectPlatform, normalizeInput, platformName, type PlatformId } from "@/lib/platforms";

type HistoryItem = {
  url: string;
  title: string;
  platform: PlatformId;
  at: number;
};

type StagedFile = {
  key: string;
  file: File;
  href: string;
};

const HISTORY_KEY = "gate-history";
const LEGACY_HISTORY_KEY = "luqata-history";
const PAYPAL_URL = "https://paypal.me/AbdullahAlrahal?locale.x=en_US&country.x=SA";

const PLATFORMS: PlatformId[] = ["tiktok", "instagram", "facebook", "youtube", "x"];

function parseHistory(raw: string | null): HistoryItem[] {
  try {
    const parsed = JSON.parse(raw || "[]") as HistoryItem[];
    return Array.isArray(parsed) ? parsed.slice(0, 6) : [];
  } catch {
    return [];
  }
}

function readHistory(): HistoryItem[] {
  const current = parseHistory(localStorage.getItem(HISTORY_KEY));
  if (current.length) return current;
  return parseHistory(localStorage.getItem(LEGACY_HISTORY_KEY));
}

function saveHref(option: MediaOption, lang: Lang, fileUrl?: string): string {
  const target = fileUrl || option.readyUrl || "";
  const proxy = fileUrl ? (option.bytes ? option.bytes < 70 * 1024 * 1024 : true) : Boolean(option.proxy);
  if (!proxy) return target;
  const params = new URLSearchParams({ u: target, name: option.filename, lang });
  return appPath(`/api/save?${params.toString()}`);
}

function mimeFor(filename: string): string {
  const lower = filename.toLowerCase();
  if (lower.endsWith(".mp3") || lower.endsWith(".m4a")) return "audio/mpeg";
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".webp")) return "image/webp";
  if (lower.endsWith(".webm")) return "video/webm";
  return "video/mp4";
}

function canShareFile(file: File): boolean {
  if (!navigator.canShare) return false;
  try {
    return navigator.canShare({ files: [file] });
  } catch {
    return false;
  }
}

function downloadBlob(file: Blob, filename: string) {
  const url = URL.createObjectURL(file);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = "noopener";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 15000);
}

function openAttachment(href: string, filename: string) {
  const anchor = document.createElement("a");
  anchor.href = href;
  anchor.download = filename;
  anchor.rel = "noopener";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
}

async function readError(response: Response, lang: Lang): Promise<string> {
  try {
    const data = (await response.json()) as { error?: string };
    if (data.error) return data.error;
  } catch {
    /* ignore non-json bodies */
  }
  return say(lang, "downloadFailed");
}

async function fetchFile(
  url: string,
  filename: string,
  lang: Lang,
  onProgress: (value: number) => void,
): Promise<File> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(await readError(response, lang));
  const total = Number(response.headers.get("content-length") || 0);
  if (!response.body) {
    return new File([await response.blob()], filename, { type: mimeFor(filename) });
  }
  const reader = response.body.getReader();
  const chunks: ArrayBuffer[] = [];
  let received = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (!value) continue;
    chunks.push(value.buffer.slice(value.byteOffset, value.byteOffset + value.byteLength));
    received += value.byteLength;
    if (total > 0) onProgress(Math.min(99, Math.round((received / total) * 100)));
  }
  return new File(chunks, filename, { type: mimeFor(filename) });
}

function GateMark() {
  return (
    <svg viewBox="0 0 48 48" className="mb-4 size-14" aria-hidden="true">
      <rect width="48" height="48" rx="12" className="fill-accent" />
      <path fill="var(--color-accent-ink)" d="M13 35V15h22v20h-4.2V19.2H17.2V35H13z" />
    </svg>
  );
}

export function SaverApp() {
  const [raw, setRaw] = useState("");
  const [card, setCard] = useState<MediaCard | null>(null);
  const [sourceUrl, setSourceUrl] = useState("");
  const [selected, setSelected] = useState("");
  const [busy, setBusy] = useState<"resolve" | "prepare" | "save" | null>(null);
  const [message, setMessage] = useState("");
  const [tone, setTone] = useState<"muted" | "bad" | "good">("muted");
  const [job, setJob] = useState<JobView | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [staged, setStaged] = useState<StagedFile | null>(null);
  const [progress, setProgress] = useState(0);
  const [lang, setLang] = useState<Lang>("ar");

  useEffect(() => {
    setHistory(readHistory());
    setLang(asLang(localStorage.getItem(LANG_KEY)));
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  }, [lang]);

  function chooseLang(next: Lang) {
    localStorage.setItem(LANG_KEY, next);
    setLang(next);
  }

  const platform = useMemo(() => detectPlatform(raw), [raw]);
  const option = card?.options.find((item) => item.id === selected) ?? card?.options[0];

  function remember(url: string, next: MediaCard) {
    const item: HistoryItem = { url, title: next.title, platform: next.platform, at: Date.now() };
    const nextHistory = [item, ...readHistory().filter((entry) => entry.url !== url)].slice(0, 6);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(nextHistory));
    setHistory(nextHistory);
  }

  async function resolve(input = raw) {
    const url = normalizeInput(input);
    if (!detectPlatform(url)) {
      setTone("bad");
      setMessage(say(lang, "pastePrompt"));
      return;
    }
    setBusy("resolve");
    setTone("muted");
    setMessage(say(lang, "fetching"));
    setJob(null);
    setCard(null);
    setStaged(null);
    try {
      const response = await fetch(appPath("/api/resolve"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url, lang }),
      });
      const data = (await response.json()) as { ok?: boolean; error?: string; card?: MediaCard };
      if (!response.ok || !data.ok || !data.card) {
        throw new Error(data.error || say(lang, "fetchFailed"));
      }
      setCard(data.card);
      setSourceUrl(url);
      setSelected(data.card.options[0]?.id || "");
      setTone("good");
      setMessage(data.card.watermarkFree ? say(lang, "foundClean") : say(lang, "pickQuality"));
      remember(url, data.card);
    } catch (error) {
      setTone("bad");
      setMessage(error instanceof Error ? error.message : say(lang, "fetchFailed"));
    } finally {
      setBusy(null);
    }
  }

  async function prepare(current: MediaOption): Promise<string> {
    if (!current.formatId) throw new Error(say(lang, "noFile"));
    setMessage(say(lang, "preparingStay"));
    const started = await fetch(appPath("/api/jobs"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: sourceUrl, formatId: current.formatId, lang }),
    });
    const first = (await started.json()) as { ok?: boolean; error?: string; job?: JobView };
    if (!started.ok || !first.ok || !first.job) throw new Error(first.error || say(lang, "startSaveFailed"));
    let currentJob = first.job;
    setJob(currentJob);
    for (let attempt = 0; attempt < 80 && currentJob.status !== "completed" && currentJob.status !== "failed"; attempt += 1) {
      await new Promise((resolveWait) => setTimeout(resolveWait, 1500));
      const polled = await fetch(appPath(`/api/jobs?id=${encodeURIComponent(currentJob.id)}&lang=${lang}`));
      const next = (await polled.json()) as { ok?: boolean; error?: string; job?: JobView };
      if (!polled.ok || !next.ok || !next.job) throw new Error(next.error || say(lang, "pollFailed"));
      currentJob = next.job;
      setJob(currentJob);
      setMessage(`${currentJob.stage}${currentJob.progress ? ` · ${Math.round(currentJob.progress)}%` : ""}`);
    }
    if (currentJob.status !== "completed" || !currentJob.fileUrl) {
      throw new Error(say(lang, "prepareTimeout"));
    }
    return currentJob.fileUrl;
  }

  async function pasteClipboard() {
    try {
      const text = await navigator.clipboard.readText();
      if (!text.trim()) throw new Error("empty");
      setRaw(text.trim());
      setTone("muted");
      setMessage("");
    } catch {
      setTone("bad");
      setMessage(say(lang, "clipboardFailed"));
    }
  }

  async function saveToPhone() {
    if (!option || busy) return;
    if (staged && staged.key === option.id) {
      try {
        if (canShareFile(staged.file)) {
          await navigator.share({ files: [staged.file], title: "Gate" });
          setTone("good");
          setMessage(say(lang, "shareOpened"));
          return;
        }
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
      const coarse = window.matchMedia("(pointer: coarse)").matches;
      if (coarse) openAttachment(staged.href, staged.file.name);
      else downloadBlob(staged.file, staged.file.name);
      setTone("good");
      setMessage(say(lang, "saveStarted"));
      return;
    }

    setBusy(option.formatId && !option.readyUrl && !job?.fileUrl ? "prepare" : "save");
    setTone("muted");
    setMessage("");
    setProgress(0);
    setStaged(null);
    try {
      let href = option.readyUrl ? saveHref(option, lang) : job?.fileUrl ? saveHref(option, lang, job.fileUrl) : "";
      if (!href) {
        const fileUrl = await prepare(option);
        href = saveHref(option, lang, fileUrl);
      }
      setBusy("save");
      const file = await fetchFile(href, option.filename, lang, setProgress);
      const coarse = window.matchMedia("(pointer: coarse)").matches;
      if (coarse && canShareFile(file)) {
        try {
          await navigator.share({ files: [file], title: "Gate" });
          setTone("good");
          setMessage(say(lang, "shareOpened"));
          return;
        } catch (error) {
          if (error instanceof DOMException && error.name === "AbortError") return;
          setStaged({ key: option.id, file, href });
          setTone("good");
          setMessage(say(lang, "fileReadyShare"));
          return;
        }
      }
      if (coarse) {
        openAttachment(href, option.filename);
      } else {
        downloadBlob(file, file.name);
      }
      setTone("good");
      setMessage(say(lang, "saveStarted"));
    } catch (error) {
      setTone("bad");
      setMessage(error instanceof Error ? error.message : say(lang, "saveFailed"));
    } finally {
      setBusy(null);
      setProgress(0);
    }
  }

  const messageClass = tone === "bad" ? "text-bad" : tone === "good" ? "text-good" : "text-muted";
  const saveLabel =
    busy === "prepare"
      ? say(lang, "preparing")
      : busy === "save"
        ? progress > 0
          ? say(lang, "downloadingPct", { n: progress })
          : say(lang, "downloading")
        : staged && staged.key === option?.id
          ? say(lang, "savePhotos")
          : say(lang, "savePhone");

  return (
    <main className="mx-auto min-h-screen w-full max-w-lg px-5 py-10">
      <header className="mb-8 flex items-start justify-between gap-4">
        <div>
          <GateMark />
          <h1 className="font-display text-6xl leading-none tracking-tight text-fg">Gate</h1>
        </div>
        <button
          type="button"
          onClick={() => chooseLang(lang === "ar" ? "en" : "ar")}
          aria-label={lang === "ar" ? "English" : "العربية"}
          className="mt-1 min-h-11 shrink-0 rounded-full border border-line bg-surface px-3.5 text-sm text-fg"
        >
          {lang === "ar" ? "EN" : "ع"}
        </button>
      </header>

      <ul className="mb-4 flex gap-2 overflow-x-auto pb-1">
        {PLATFORMS.map((id) => (
          <li
            key={id}
            className={`shrink-0 rounded-full px-3 py-1.5 text-sm ${
              platform === id ? "bg-accent text-accent-ink" : "bg-surface text-muted"
            }`}
          >
            {platformName(id, lang)}
          </li>
        ))}
      </ul>

      <form
        className="rounded-card border border-line bg-surface p-3"
        onSubmit={(event) => {
          event.preventDefault();
          void resolve();
        }}
      >
        <label htmlFor="link" className="mb-2 block px-1 text-sm text-muted">
          {say(lang, "linkLabel")}
        </label>
        <input
          id="link"
          dir="ltr"
          inputMode="url"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          suppressHydrationWarning
          value={raw}
          placeholder="https://"
          onChange={(event) => setRaw(event.target.value)}
          className="min-h-12 w-full rounded-xl border border-line bg-bg px-3 text-left text-base text-fg outline-none focus:border-accent"
        />
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => void pasteClipboard()}
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-line bg-surface text-sm text-fg"
          >
            <ClipboardPaste className="size-4" aria-hidden="true" />
            {say(lang, "paste")}
          </button>
          <button
            type="submit"
            disabled={busy !== null}
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-accent text-sm font-medium text-accent-ink disabled:opacity-60"
          >
            {busy === "resolve" ? <LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" /> : null}
            {say(lang, "fetchClip")}
          </button>
        </div>
      </form>

      {message ? <p className={`mt-3 text-sm leading-6 ${messageClass}`}>{message}</p> : null}

      {card && option ? (
        <section className="mt-4 overflow-hidden rounded-card border border-line bg-surface">
          <div className="flex gap-3 p-3">
            {card.thumbnail ? (
              <img
                src={card.thumbnail}
                alt=""
                className="size-20 shrink-0 rounded-xl object-cover"
                onError={(event) => {
                  event.currentTarget.style.display = "none";
                }}
              />
            ) : (
              <div className="size-20 shrink-0 rounded-xl bg-surface-2" />
            )}
            <div className="min-w-0">
              <p className="text-sm text-muted">{card.platformLabel}</p>
              <h2 className="line-clamp-2 text-base font-medium leading-6">{card.title}</h2>
              <p className="mt-1 truncate text-sm text-muted">
                {[card.author, card.durationLabel].filter(Boolean).join(" · ")}
              </p>
            </div>
          </div>
          <div className="border-t border-line p-3">
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => void saveToPhone()}
              className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-accent text-sm font-medium text-accent-ink disabled:opacity-60"
            >
              {busy === "prepare" || busy === "save" ? (
                <LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" />
              ) : staged && staged.key === option.id ? (
                <Share className="size-4" aria-hidden="true" />
              ) : (
                <Download className="size-4" aria-hidden="true" />
              )}
              {saveLabel}
            </button>
          </div>
          <div className="border-t border-line px-2 py-2">
            {card.options.map((item) => {
              const active = item.id === option.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSelected(item.id);
                    setJob(null);
                    setStaged(null);
                  }}
                  className={`mb-1 flex min-h-12 w-full items-center justify-between gap-3 rounded-xl px-3 text-start ${
                    active ? "bg-surface-2" : "bg-transparent"
                  }`}
                >
                  <span>
                    <span className="block text-sm font-medium">{item.label}</span>
                    <span className="block text-xs text-muted">{item.detail}</span>
                  </span>
                  {item.badge ? <span className="shrink-0 text-xs text-muted">{item.badge}</span> : null}
                </button>
              );
            })}
          </div>
        </section>
      ) : null}

      {history.length ? (
        <section className="mt-8">
          <h2 className="mb-2 flex items-center gap-2 px-1 text-sm text-muted">
            <History className="size-4" aria-hidden="true" />
            {say(lang, "recent")}
          </h2>
          <ul className="grid gap-2">
            {history.map((item) => (
              <li key={`${item.url}-${item.at}`}>
                <button
                  type="button"
                  onClick={() => {
                    setRaw(item.url);
                    void resolve(item.url);
                  }}
                  className="flex min-h-12 w-full items-center justify-between gap-3 rounded-xl border border-line bg-surface px-3 text-start"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-sm">{item.title}</span>
                    <span className="block text-xs text-muted">{platformName(item.platform, lang)}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <footer className="mt-10">
        <a
          href={PAYPAL_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="flex min-h-14 items-center justify-between gap-3 rounded-card border border-line bg-surface px-4 py-3"
        >
          <span className="min-w-0">
            <span className="flex items-center gap-2 text-sm font-medium">
              <Heart className="size-4 shrink-0" aria-hidden="true" />
              {say(lang, "supportTitle")}
            </span>
            <span className="mt-1 block text-xs text-muted">{say(lang, "supportDetail")}</span>
          </span>
          <span
            dir="ltr"
            className="inline-block shrink-0 origin-center -skew-x-[10deg] text-[18px] leading-none font-bold tracking-[-0.04em]"
            style={{ fontFamily: "Verdana, Geneva, sans-serif" }}
          >
            <span style={{ color: "#003087" }}>Pay</span>
            <span style={{ color: "#009cde" }}>Pal</span>
          </span>
        </a>
      </footer>
    </main>
  );
}
