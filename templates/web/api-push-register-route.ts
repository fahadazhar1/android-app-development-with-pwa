// TEMPLATE: createServiceClient = your server-only DB client (service role / admin credentials). Keep it out of browser bundles. Rate-limit is in-memory: use a shared store (Redis/KV) if you run many server instances.
import { createServiceClient } from "@/lib/supabase/server";

/** The MyApp Android app posts its Firebase device token here after the parent allows notifications. Anonymous: stores the token only. */
const TOKEN = /^[A-Za-z0-9_:\-]{50,4096}$/;
const hits = new Map<string, { n: number; at: number }>();
const res = (status: number) => new Response(null, { status, headers: { "Cache-Control": "no-store" } });

function limited(ip: string) {
  const now = Date.now();
  const h = hits.get(ip);
  if (!h || now - h.at > 3_600_000) {
    if (hits.size > 5000) hits.clear();
    hits.set(ip, { n: 1, at: now });
    return false;
  }
  return ++h.n > 20;
}

export async function POST(req: Request) {
  if (limited(req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "?")) return res(429);
  const body = (await req.json().catch(() => null)) as { token?: unknown } | null;
  const token = typeof body?.token === "string" ? body.token : "";
  if (!TOKEN.test(token)) return res(400);
  const { error } = await createServiceClient().from("push_devices").upsert({ token, last_seen: new Date().toISOString() }, { onConflict: "token" });
  return res(error ? 500 : 204);
}
