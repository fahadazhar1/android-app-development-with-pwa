// TEMPLATE: adapt the helpers below to your project: getAdminMembership = "is this request from a signed-in admin?" (return null otherwise); createServiceClient = server-only DB client; fail/ok = your own result helpers. Never allow anonymous callers to send pushes.
"use server";

import { getAdminMembership, createServiceClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { pushConfigured, sendPush } from "@/lib/fcm";
import { fail, ok, type Result } from "@/lib/result";

/** Sends one notification to every phone that has the MyApp Android app and allowed notifications. Admins only. */
export async function sendPushAction(input: { title: string; body: string; path: string }): Promise<Result<{ delivered: number; failed: number }>> {
  if (!isSupabaseConfigured) return fail("unavailable", "The server isn’t connected to its database.");
  const me = await getAdminMembership();
  if (!me) return fail("fmyappdden", "This account doesn’t have admin access.");
  if (!pushConfigured()) return fail("unavailable", "Notifications are not set up on the server yet.");
  const title = (input.title ?? "").trim();
  const body = (input.body ?? "").trim();
  let path = (input.path ?? "").trim();
  if (!title || title.length > 60) return fail("validation", "Enter a title (up to 60 characters).");
  if (!body || body.length > 180) return fail("validation", "Enter a message (up to 180 characters).");
  if (path && !/^\/[A-Za-z0-9/_\-?=&%.]*$/.test(path)) return fail("validation", "The page must start with / (for example /sale), or be left empty.");
  if (!path) path = "/";
  const sb = createServiceClient();
  const { data, error } = await sb.from("push_devices").select("token").limit(5000);
  if (error) return fail("unknown", "Couldn’t read the list of devices.");
  const tokens = (data ?? []).map((r) => r.token as string);
  if (!tokens.length) return fail("validation", "No phones have allowed notifications yet.");
  let r;
  try {
    r = await sendPush(tokens, { title, body, url: `https://example.com${path}` });
  } catch {
    return fail("unknown", "Couldn’t reach the notification service. Try again.");
  }
  if (r.dead.length) await sb.from("push_devices").delete().in("token", r.dead);
  await sb.from("push_log").insert({ sent_by: me.email, title, body, path, delivered: r.delivered, failed: r.failed });
  return ok({ delivered: r.delivered, failed: r.failed });
}
