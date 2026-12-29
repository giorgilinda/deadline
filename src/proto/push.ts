import { supabase } from "@/lib/supabase";

export const VAPID_PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

export const pushSupported = () =>
  typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

const toBytes = (base64: string) => {
  const raw = atob((base64 + "=".repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
};

/** Chiede il permesso e registra questo dispositivo per le notifiche. */
export async function enablePush(): Promise<string> {
  if (!supabase || !VAPID_PUBLIC_KEY) return "Notifiche non configurate.";
  if ((await Notification.requestPermission()) !== "granted") return "Permesso per le notifiche negato.";
  const registration = await navigator.serviceWorker.register("/sw.js");
  await navigator.serviceWorker.ready;
  const subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: toBytes(VAPID_PUBLIC_KEY) });
  const { data } = await supabase.auth.getUser();
  if (!data.user) return "Accedi prima con Google.";
  const { error } = await supabase.from("push_subscriptions").upsert({
    endpoint: subscription.endpoint,
    user_id: data.user.id,
    subscription: subscription.toJSON(),
    time_zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  });
  return error ? "Non riesco a registrare il dispositivo." : "Notifiche attive su questo dispositivo.";
}

export async function testPush(): Promise<string> {
  const token = (await supabase?.auth.getSession())?.data.session?.access_token;
  const response = await fetch("/api/push-test", { method: "POST", headers: { authorization: `Bearer ${token}` } });
  return ((await response.json()) as { message: string }).message;
}

/** All'uscita il dispositivo smette di ricevere i promemoria dell'account. */
export async function disablePush() {
  if (!supabase || !pushSupported()) return;
  const registration = await navigator.serviceWorker.getRegistration();
  const subscription = await registration?.pushManager.getSubscription();
  if (!subscription) return;
  await supabase.from("push_subscriptions").delete().eq("endpoint", subscription.endpoint);
  await subscription.unsubscribe();
}
