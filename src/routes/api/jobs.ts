import { createFileRoute } from "@tanstack/react-router";
import { asLang, say, type Lang } from "@/lib/copy";
import { MediaError, readPrepare, startPrepare } from "@/lib/resolve-media.server";

function fail(error: unknown, lang: Lang) {
  const status = error instanceof MediaError ? error.status : 500;
  const message = error instanceof MediaError ? error.message : say(lang, "unexpected");
  return Response.json({ ok: false, error: message }, { status });
}

async function post({ request }: { request: Request }) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, error: say("ar", "badRequest") }, { status: 400 });
  }
  const record =
    typeof body === "object" && body ? (body as { url?: unknown; formatId?: unknown; lang?: unknown }) : {};
  const lang = asLang(record.lang);
  try {
    const job = await startPrepare(String(record.url || ""), String(record.formatId || ""), lang);
    return Response.json({ ok: true, job });
  } catch (error) {
    return fail(error, lang);
  }
}

async function get({ request }: { request: Request }) {
  const query = new URL(request.url).searchParams;
  const lang = asLang(query.get("lang"));
  const id = query.get("id") || "";
  try {
    const job = await readPrepare(id, lang);
    return Response.json({ ok: true, job });
  } catch (error) {
    return fail(error, lang);
  }
}

export const Route = createFileRoute("/api/jobs")({
  server: { handlers: { POST: post, GET: get } },
});
