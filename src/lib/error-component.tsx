import type { ErrorComponentProps } from "@tanstack/react-router";
import { TriangleAlert } from "lucide-react";
import { say } from "@/lib/copy";

function showingEnglish(): boolean {
  return typeof document !== "undefined" && document.documentElement.lang === "en";
}

export function AppErrorComponent({ error }: ErrorComponentProps) {
  const lang = showingEnglish() ? "en" : "ar";
  const message = error instanceof Error && error.message ? error.message : say(lang, "pageErrorFallback");
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-3 bg-bg px-6 text-center text-fg">
      <span className="text-bad" aria-hidden="true">
        <TriangleAlert className="size-10" strokeWidth={2} />
      </span>
      <h1 className="text-lg font-semibold">{say(lang, "pageError")}</h1>
      <p className="max-w-md text-sm break-words text-muted">{message}</p>
    </main>
  );
}