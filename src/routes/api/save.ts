import { createFileRoute } from "@tanstack/react-router";
import { proxySave } from "@/lib/save-proxy.server";

export const Route = createFileRoute("/api/save")({
  server: {
    handlers: {
      GET: ({ request }: { request: Request }) => proxySave(request.url),
    },
  },
});
