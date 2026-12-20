"use client";

import { useEffect } from "react";

type Perm = { receive: "granted" | "denied" | "prompt" | string };
type PushPlugin = {
  checkPermissions(): Promise<Perm>;
  requestPermissions(): Promise<Perm>;
  register(): Promise<void>;
  createChannel(c: { id: string; name: string; importance: number; description?: string }): Promise<void>;
  addListener(ev: string, cb: (e: never) => void): Promise<unknown>;
};
type Cap = { isNativePlatform?: () => boolean; Plugins?: { PushNotifications?: PushPlugin } };

/**
 * Only does anything inside the MyApp Android app (Capacitor shell). On the second launch it asks the parent
 * whether they want notifications; if yes, the phone's Firebase token is sent to /api/push/register.
 * On the normal website it renders nothing and does nothing.
 */
export function NativePush() {
  useEffect(() => {
    const cap = (window as unknown as { Capacitor?: Cap }).Capacitor;
    const push = cap?.isNativePlatform?.() ? cap.Plugins?.PushNotifications : undefined;
    if (!push) return;
    let launches = 0;
    try {
      launches = Number(localStorage.getItem("app.launches") || "0") + 1;
      localStorage.setItem("app.launches", String(launches));
    } catch {}
    void (async () => {
      try {
        await push.addListener("registration", ((e: { value: string }) => {
          void fetch("/api/push/register", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token: e.value }), keepalive: true });
        }) as never);
        await push.addListener("pushNotificationActionPerformed", ((e: { notification?: { data?: { url?: string } } }) => {
          const url = e.notification?.data?.url;
          if (url && /^https:\/\/example\.com(\/|$)/.test(url)) window.location.href = url;
        }) as never);
        await push.createChannel({ id: "app_default", name: "App updates", importance: 4, description: "What is new in the app" });
        let perm = await push.checkPermissions();
        if (perm.receive === "prompt" && launches >= 2) perm = await push.requestPermissions();
        if (perm.receive === "granted") await push.register();
      } catch {}
    })();
  }, []);
  return null;
}
