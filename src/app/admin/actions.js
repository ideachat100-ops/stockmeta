"use server";

import { revalidatePath } from "next/cache";
import { db, tx } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { addMonthsToDate } from "@/lib/subscription";

const str = (fd, k, max = 300) => String(fd.get(k) || "").trim().slice(0, max);

export async function savePlatformSettingsAction(_prev, formData) {
  await requireAdmin();
  const monthlyPrice = Number(formData.get("monthly_price"));
  if (!Number.isFinite(monthlyPrice) || monthlyPrice < 0) {
    return { error: "Monthly price must be 0 or more." };
  }

  db.prepare(
    `UPDATE platform_settings SET
      bank_name = ?, bank_branch = ?, bank_account_name = ?, bank_account_no = ?,
      contact_phone = ?, contact_whatsapp = ?, monthly_price = ?, note = ?
     WHERE id = 1`
  ).run(
    str(formData, "bank_name", 100),
    str(formData, "bank_branch", 100),
    str(formData, "bank_account_name", 100),
    str(formData, "bank_account_no", 50),
    str(formData, "contact_phone", 30),
    str(formData, "contact_whatsapp", 30),
    monthlyPrice,
    str(formData, "note", 500)
  );

  revalidatePath("/admin");
  revalidatePath("/dashboard/subscription");
  return { ok: "Bank & contact details updated.", ts: Date.now() };
}

export async function approveSubscriptionAction(formData) {
  await requireAdmin();
  const requestId = Number(formData.get("requestId"));
  const months = Math.max(1, Math.min(60, Math.floor(Number(formData.get("months")) || 1)));

  tx(() => {
    const req = db.prepare("SELECT * FROM subscription_requests WHERE id = ? AND status = 'PENDING'").get(requestId);
    if (!req) return;
    const biz = db.prepare("SELECT id, subscription_status, subscription_expires_at FROM businesses WHERE id = ?").get(req.business_id);
    if (!biz) return;

    const now = new Date();
    const currentExp = biz.subscription_expires_at ? new Date(biz.subscription_expires_at) : null;
    const base =
      biz.subscription_status === "ACTIVE" && currentExp && currentExp.getTime() > now.getTime()
        ? currentExp
        : now;
    const newExp = addMonthsToDate(base, months).toISOString();

    db.prepare(
      "UPDATE businesses SET subscription_status = 'ACTIVE', subscription_expires_at = ?, subscription_months = ? WHERE id = ?"
    ).run(newExp, months, biz.id);

    db.prepare(
      "UPDATE subscription_requests SET status = 'APPROVED', months_approved = ?, reviewed_at = datetime('now') WHERE id = ?"
    ).run(months, requestId);
  });

  revalidatePath("/admin");
  revalidatePath("/dashboard", "layout");
}

export async function rejectSubscriptionAction(formData) {
  await requireAdmin();
  const requestId = Number(formData.get("requestId"));

  tx(() => {
    const req = db.prepare("SELECT * FROM subscription_requests WHERE id = ? AND status = 'PENDING'").get(requestId);
    if (!req) return;
    db.prepare("UPDATE subscription_requests SET status = 'REJECTED', reviewed_at = datetime('now') WHERE id = ?").run(requestId);

    const biz = db.prepare("SELECT subscription_status, subscription_expires_at FROM businesses WHERE id = ?").get(req.business_id);
    if (biz && biz.subscription_status === "PENDING") {
      const hasValid = biz.subscription_expires_at && new Date(biz.subscription_expires_at).getTime() > Date.now();
      db.prepare("UPDATE businesses SET subscription_status = ? WHERE id = ?").run(hasValid ? "ACTIVE" : "NONE", req.business_id);
    }
  });

  revalidatePath("/admin");
  revalidatePath("/dashboard", "layout");
}

export async function grantBusinessMonthsAction(formData) {
  await requireAdmin();
  const businessId = Number(formData.get("businessId"));
  const months = Math.max(1, Math.min(60, Math.floor(Number(formData.get("months")) || 1)));

  const biz = db.prepare("SELECT id, subscription_status, subscription_expires_at FROM businesses WHERE id = ?").get(businessId);
  if (!biz) return;

  const now = new Date();
  const currentExp = biz.subscription_expires_at ? new Date(biz.subscription_expires_at) : null;
  const base =
    biz.subscription_status === "ACTIVE" && currentExp && currentExp.getTime() > now.getTime()
      ? currentExp
      : now;
  const newExp = addMonthsToDate(base, months).toISOString();

  db.prepare(
    "UPDATE businesses SET subscription_status = 'ACTIVE', subscription_expires_at = ?, subscription_months = ? WHERE id = ?"
  ).run(newExp, months, businessId);

  revalidatePath("/admin");
  revalidatePath("/dashboard", "layout");
}

export async function cancelBusinessSubscriptionAction(formData) {
  await requireAdmin();
  const businessId = Number(formData.get("businessId"));
  db.prepare("UPDATE businesses SET subscription_status = 'EXPIRED', subscription_expires_at = datetime('now') WHERE id = ?").run(businessId);
  revalidatePath("/admin");
  revalidatePath("/dashboard", "layout");
}
