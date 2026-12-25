import { createFileRoute } from "@tanstack/react-router";
import { asLang, say } from "@/lib/copy";
import { MediaError, resolveMedia } from "@/lib/resolve-media.server";

async function handle({ request }: { request: Request }) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, error: say("ar", "badRequest") }, { status: 400 });
  }
  const record = typeof body === "object" && body ? (body as { url?: unknown; lang?: unknown }) : {};
  const lang = asLang(record.lang);
  const url = String(record.url || "");
  try {
    const card = await resolveMedia(url, lang);
    return Response.json({ ok: true, card });
  } catch (error) {
    const status = error instanceof MediaError ? error.status : 500;
    const message = error instanceof MediaError ? error.message : say(lang, "unexpected");
    return Response.json({ ok: false, error: message }, { status });
  }
}

export const Route = createFileRoute("/api/resolve")({
  server: { handlers: { POST: handle } },
});
