import { createClient } from "@supabase/supabase-js";
import * as webpush from "web-push";
import type { PushSubscription } from "web-push";
import { isPushEndpoint } from "@/proto/endpoint";
import { dueReminders, localNow } from "@/proto/notify";
import type { AppState } from "@/proto/state";

export const dynamic = "force-dynamic";

interface Row {
  endpoint: string;
  user_id: string;
  subscription: PushSubscription;
  time_zone: string;
}

/** Chiamata ogni pochi minuti dal programmatore di Supabase. */
export async function POST(request: Request) {
  const {
    NEXT_PUBLIC_SUPABASE_URL: url,
    SUPABASE_SERVICE_ROLE_KEY: serviceKey,
    NEXT_PUBLIC_VAPID_PUBLIC_KEY: publicKey,
    VAPID_PRIVATE_KEY: privateKey,
    CRON_SECRET: secret,
  } = process.env;
  if (!url || !serviceKey || !publicKey || !privateKey || !secret) return new Response("Non configurato", { status: 503 });
  if (request.headers.get("authorization") !== `Bearer ${secret}`) return new Response("Non autorizzato", { status: 401 });

  webpush.setVapidDetails(new URL(request.url).origin.replace(/^http:/, "https:"), publicKey, privateKey);
  const db = createClient(url, serviceKey, { auth: { persistSession: false } });

  const { data: subscriptions, error } = await db.from("push_subscriptions").select("*");
  if (error) return new Response("Errore nel leggere le iscrizioni", { status: 500 });

  let sent = 0;
  const rows = (subscriptions as Row[]).filter((r) => isPushEndpoint(r.subscription?.endpoint));
  for (const userId of new Set(rows.map((r) => r.user_id))) {
    const devices = rows.filter((r) => r.user_id === userId);
    const { data } = await db.from("app_state").select("data").eq("user_id", userId).maybeSingle();
    if (!data) continue;

    for (const reminder of dueReminders(data.data as AppState, localNow(new Date(), devices[0].time_zone))) {
      // La chiave primaria impedisce di inviare due volte lo stesso promemoria.
      const { error: duplicate } = await db.from("sent_reminders").insert({ user_id: userId, reminder_key: reminder.key });
      if (duplicate) continue;

      for (const device of devices) {
        try {
          await webpush.sendNotification(device.subscription, JSON.stringify(reminder), { urgency: "high" });
          sent++;
        } catch (failure) {
          const status = (failure as { statusCode?: number }).statusCode;
          console.error(`Invio notifica fallito: ${status}`);
          if (status === 404 || status === 410) await db.from("push_subscriptions").delete().eq("endpoint", device.endpoint);
        }
      }
    }
  }
  return Response.json({ sent });
}
