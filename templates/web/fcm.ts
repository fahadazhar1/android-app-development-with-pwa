// TEMPLATE (server only): needs env FIREBASE_SERVICE_ACCOUNT_B64 = base64 of the Firebase service-account JSON. Never ship it to the browser or commit it.
import "server-only";
import { createSign } from "node:crypto";

/** Firebase Cloud Messaging (HTTP v1) sender. Service-account JSON lives in FIREBASE_SERVICE_ACCOUNT_B64 (server env only). */
type Account = { client_email: string; private_key: string; project_id: string };

let cached: { token: string; exp: number } | null = null;

function account(): Account | null {
  const b64 = process.env.FIREBASE_SERVICE_ACCOUNT_B64;
  if (!b64) return null;
  try {
    return JSON.parse(Buffer.from(b64, "base64").toString("utf8")) as Account;
  } catch {
    return null;
  }
}

export const pushConfigured = () => account() !== null;

const b64url = (v: Buffer | string) => Buffer.from(v).toString("base64url");

async function accessToken(acc: Account): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  if (cached && cached.exp - 60 > now) return cached.token;
  const head = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claim = b64url(JSON.stringify({ iss: acc.client_email, scope: "https://www.googleapis.com/auth/firebase.messaging", aud: "https://oauth2.googleapis.com/token", iat: now, exp: now + 3600 }));
  const sig = createSign("RSA-SHA256").update(`${head}.${claim}`).sign(acc.private_key).toString("base64url");
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: `${head}.${claim}.${sig}` }),
  });
  const j = (await res.json()) as { access_token?: string; expires_in?: number };
  if (!res.ok || !j.access_token) throw new Error("Could not authorise with Firebase.");
  cached = { token: j.access_token, exp: now + (j.expires_in ?? 3600) };
  return cached.token;
}

export type PushResult = { delivered: number; failed: number; dead: string[] };

/** Sends one notification to many device tokens. `dead` lists tokens Firebase says no longer exist, so the caller can delete them. */
export async function sendPush(tokens: string[], msg: { title: string; body: string; url?: string }): Promise<PushResult> {
  const acc = account();
  if (!acc) throw new Error("Push is not configured on the server.");
  const at = await accessToken(acc);
  const out: PushResult = { delivered: 0, failed: 0, dead: [] };
  for (let i = 0; i < tokens.length; i += 20) {
    await Promise.all(
      tokens.slice(i, i + 20).map(async (token) => {
        const res = await fetch(`https://fcm.googleapis.com/v1/projects/${acc.project_id}/messages:send`, {
          method: "POST",
          headers: { Authorization: `Bearer ${at}`, "Content-Type": "application/json" },
          body: JSON.stringify({
            message: {
              token,
              notification: { title: msg.title, body: msg.body },
              data: msg.url ? { url: msg.url } : undefined,
              android: { priority: "HIGH", notification: { channel_id: "app_default", icon: "ic_stat_app", color: "#FF7A18" } },
            },
          }),
        });
        if (res.ok) out.delivered++;
        else {
          out.failed++;
          const j = (await res.json().catch(() => null)) as { error?: { status?: string } } | null;
          if (j?.error?.status === "NOT_FOUND" || j?.error?.status === "UNREGISTERED" || j?.error?.status === "INVALID_ARGUMENT") out.dead.push(token);
        }
      }),
    );
  }
  return out;
}
