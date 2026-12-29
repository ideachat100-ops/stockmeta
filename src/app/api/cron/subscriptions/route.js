import { NextResponse } from "next/server";
import { queryAll } from "@/lib/db";
import { syncSubscriptionExpiry } from "@/lib/subscription";

export const dynamic = "force-dynamic";

/**
 * Daily cron endpoint to check active subscriptions, send 5-day expiry warnings,
 * and mark expired subscriptions as EXPIRED + send expired notification emails.
 */
export async function GET(req) {
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }

  const active = await queryAll("SELECT * FROM businesses WHERE subscription_status = 'ACTIVE'");
  let checked = 0;
  for (const b of active) {
    await syncSubscriptionExpiry(b);
    checked++;
  }

  return NextResponse.json({ ok: true, checked });
}
