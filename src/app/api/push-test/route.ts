import { isPushEndpoint } from "@/proto/endpoint";
import { createClient } from "@supabase/supabase-js";
import * as webpush from "web-push";
import type { PushSubscription } from "web-push";

const reply = (message: string, status = 200) => Response.json({ message }, { status });

/** Manda subito una notifica ai dispositivi di chi la chiede, per verificare che arrivi. */
export async function POST(request: Request) {
  const en = new URL(request.url).searchParams.get("lang") === "en";
  const say = (it: string, english: string) => (en ? english : it);
  const {
    NEXT_PUBLIC_SUPABASE_URL: url,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: key,
    NEXT_PUBLIC_VAPID_PUBLIC_KEY: publicKey,
    VAPID_PRIVATE_KEY: privateKey,
  } = process.env;
  if (!url || !key || !publicKey || !privateKey) return reply(say("Notifiche non configurate.", "Notifications are not configured."), 503);

  const authorization = request.headers.get("authorization") ?? "";
  if (!authorization.startsWith("Bearer ")) return reply(say("Accedi per provare le notifiche.", "Sign in to test notifications."), 401);
  // Con il token di chi chiede, il database mostra solo i suoi dispositivi.
  const db = createClient(url, key, { auth: { persistSession: false }, global: { headers: { Authorization: authorization } } });
  const { data, error } = await db.from("push_subscriptions").select("subscription");
  if (error) return reply(`${say("Non riesco a leggere i dispositivi", "I can't read your devices")}: ${error.message}`, 500);
  const devices = data.map((row) => row.subscription as PushSubscription).filter((s) => isPushEndpoint(s?.endpoint));
  if (!devices.length) return reply(say("Nessun dispositivo registrato: premi prima “Attiva le notifiche”.", "No device registered: press “Turn on notifications” first."), 404);

  webpush.setVapidDetails(new URL(request.url).origin.replace(/^http:/, "https:"), publicKey, privateKey);
  const results = await Promise.allSettled(
    devices.map((device) => webpush.sendNotification(device, JSON.stringify({ title: "Deadline", body: say("Le notifiche funzionano.", "Notifications work.") }), { urgency: "high" })),
  );
  const failed = results.flatMap((r) => (r.status === "rejected" ? [(r.reason as { statusCode?: number }).statusCode ?? "?"] : []));
  const sent = results.length - failed.length;
  return reply(`${say("Inviata a", "Sent to")} ${sent} ${say("dispositivi", "devices")}${failed.length ? `; ${say("errori", "errors")}: ${failed.join(", ")}` : ""}.`);
}
