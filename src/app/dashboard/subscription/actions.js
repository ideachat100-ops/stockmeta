"use server";

import { revalidatePath } from "next/cache";
import { tx } from "@/lib/db";
import { requireBusiness } from "@/lib/auth";
import { saveUpload, removeUpload } from "@/lib/uploads";
import { getPlatformSettings } from "@/lib/subscription";

export async function requestSubscriptionAction(_prev, formData) {
  const business = await requireBusiness();
  const months = Math.max(1, Math.min(24, Math.floor(Number(formData.get("months")) || 1)));
  const reference = String(formData.get("reference") || "").trim().slice(0, 100);
  const note = String(formData.get("note") || "").trim().slice(0, 300);

  const settings = await getPlatformSettings();
  const amount = Number(settings?.monthly_price || 0) * months;

  let slip = null;
  try {
    slip = await saveUpload(formData.get("slip"), "slips", 8);
  } catch (e) {
    return { error: e.message };
  }

  if (!slip && !reference) {
    return { error: "Please upload your payment slip or enter the bank transfer reference." };
  }

  try {
    await tx(async (t) => {
      await t.execute(
        `INSERT INTO subscription_requests (business_id, months_requested, amount, slip, reference, note, status)
         VALUES (?, ?, ?, ?, ?, ?, 'PENDING')`,
        [business.id, months, amount, slip, reference, note]
      );

      if (business.subscription_status !== "ACTIVE") {
        await t.execute("UPDATE businesses SET subscription_status = 'PENDING' WHERE id = ?", [business.id]);
      }
    });
  } catch (e) {
    if (slip) removeUpload(slip);
    throw e;
  }

  revalidatePath("/dashboard", "layout");
  revalidatePath("/admin");
  return { ok: "Payment request sent! You will be activated once the admin confirms your payment.", ts: Date.now() };
}
