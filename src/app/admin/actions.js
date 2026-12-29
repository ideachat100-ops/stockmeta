"use server";

import { revalidatePath } from "next/cache";
import { queryOne, queryAll, execute, tx } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { addMonthsToDate } from "@/lib/subscription";
import { removeUpload } from "@/lib/uploads";
import { parseImages } from "@/lib/utils";
import { sendSubscriptionActivatedEmail, sendSubscriptionExpiredEmail } from "@/lib/email";

const str = (fd, k, max = 300) => String(fd.get(k) || "").trim().slice(0, max);

export async function savePlatformSettingsAction(_prev, formData) {
  await requireAdmin();
  const monthlyPrice = Number(formData.get("monthly_price"));
  if (!Number.isFinite(monthlyPrice) || monthlyPrice < 0) {
    return { error: "Monthly price must be 0 or more." };
  }

  await execute(
    `UPDATE platform_settings SET
      bank_name = ?, bank_branch = ?, bank_account_name = ?, bank_account_no = ?,
      contact_phone = ?, contact_whatsapp = ?, monthly_price = ?, note = ?
     WHERE id = 1`,
    [
      str(formData, "bank_name", 100),
      str(formData, "bank_branch", 100),
      str(formData, "bank_account_name", 100),
      str(formData, "bank_account_no", 50),
      str(formData, "contact_phone", 30),
      str(formData, "contact_whatsapp", 30),
      monthlyPrice,
      str(formData, "note", 500),
    ]
  );

  revalidatePath("/admin");
  revalidatePath("/dashboard/subscription");
  return { ok: "Bank & contact details updated.", ts: Date.now() };
}

export async function approveSubscriptionAction(formData) {
  await requireAdmin();
  const requestId = Number(formData.get("requestId"));
  const months = Math.max(1, Math.min(60, Math.floor(Number(formData.get("months")) || 1)));

  const activated = await tx(async (t) => {
    const req = await t.queryOne("SELECT * FROM subscription_requests WHERE id = ? AND status = 'PENDING'", [requestId]);
    if (!req) return null;
    const biz = await t.queryOne("SELECT id, name, email, subscription_status, subscription_expires_at FROM businesses WHERE id = ?", [req.business_id]);
    if (!biz) return null;

    const now = new Date();
    const currentExp = biz.subscription_expires_at ? new Date(biz.subscription_expires_at) : null;
    const base =
      biz.subscription_status === "ACTIVE" && currentExp && currentExp.getTime() > now.getTime()
        ? currentExp
        : now;
    const newExp = addMonthsToDate(base, months).toISOString();

    await t.execute(
      `UPDATE businesses
       SET subscription_status = 'ACTIVE', subscription_expires_at = ?, subscription_months = ?,
           expiry_warned_at = NULL, expired_notified_at = NULL
       WHERE id = ?`,
      [newExp, months, biz.id]
    );

    await t.execute(
      "UPDATE subscription_requests SET status = 'APPROVED', months_approved = ?, reviewed_at = datetime('now') WHERE id = ?",
      [months, requestId]
    );
    return { biz, newExp };
  });

  if (activated) {
    await sendSubscriptionActivatedEmail(activated.biz, months, activated.newExp).catch(() => {});
  }

  revalidatePath("/admin");
  revalidatePath("/dashboard", "layout");
}

export async function rejectSubscriptionAction(formData) {
  await requireAdmin();
  const requestId = Number(formData.get("requestId"));

  await tx(async (t) => {
    const req = await t.queryOne("SELECT * FROM subscription_requests WHERE id = ? AND status = 'PENDING'", [requestId]);
    if (!req) return;
    await t.execute("UPDATE subscription_requests SET status = 'REJECTED', reviewed_at = datetime('now') WHERE id = ?", [requestId]);

    const biz = await t.queryOne("SELECT subscription_status, subscription_expires_at FROM businesses WHERE id = ?", [req.business_id]);
    if (biz && biz.subscription_status === "PENDING") {
      const hasValid = biz.subscription_expires_at && new Date(biz.subscription_expires_at).getTime() > Date.now();
      await t.execute("UPDATE businesses SET subscription_status = ? WHERE id = ?", [hasValid ? "ACTIVE" : "NONE", req.business_id]);
    }
  });

  revalidatePath("/admin");
  revalidatePath("/dashboard", "layout");
}

export async function grantBusinessMonthsAction(formData) {
  await requireAdmin();
  const businessId = Number(formData.get("businessId"));
  const months = Math.max(1, Math.min(60, Math.floor(Number(formData.get("months")) || 1)));

  const biz = await queryOne("SELECT id, name, email, subscription_status, subscription_expires_at FROM businesses WHERE id = ?", [businessId]);
  if (!biz) return;

  const now = new Date();
  const currentExp = biz.subscription_expires_at ? new Date(biz.subscription_expires_at) : null;
  const base =
    biz.subscription_status === "ACTIVE" && currentExp && currentExp.getTime() > now.getTime()
      ? currentExp
      : now;
  const newExp = addMonthsToDate(base, months).toISOString();

  await execute(
    `UPDATE businesses
     SET subscription_status = 'ACTIVE', subscription_expires_at = ?, subscription_months = ?,
         expiry_warned_at = NULL, expired_notified_at = NULL
     WHERE id = ?`,
    [newExp, months, businessId]
  );
  await sendSubscriptionActivatedEmail(biz, months, newExp).catch(() => {});

  revalidatePath("/admin");
  revalidatePath("/dashboard", "layout");
}

export async function cancelBusinessSubscriptionAction(formData) {
  await requireAdmin();
  const businessId = Number(formData.get("businessId"));
  const biz = await queryOne("SELECT id, name, email FROM businesses WHERE id = ?", [businessId]);
  await execute(
    "UPDATE businesses SET subscription_status = 'EXPIRED', subscription_expires_at = datetime('now'), expired_notified_at = datetime('now') WHERE id = ?",
    [businessId]
  );
  if (biz) await sendSubscriptionExpiredEmail(biz).catch(() => {});
  revalidatePath("/admin");
  revalidatePath("/dashboard", "layout");
}

export async function deleteBusinessAction(formData) {
  await requireAdmin();
  const businessId = Number(formData.get("businessId"));
  if (!businessId) return;

  // Collect uploaded file references to clean up after DB deletion
  const biz = await queryOne("SELECT logo FROM businesses WHERE id = ?", [businessId]);
  if (!biz) return;
  const products = await queryAll("SELECT images FROM products WHERE business_id = ?", [businessId]);
  const orders = await queryAll("SELECT payment_slip FROM orders WHERE business_id = ?", [businessId]);
  const reqs = await queryAll("SELECT slip FROM subscription_requests WHERE business_id = ?", [businessId]);

  await tx(async (t) => {
    await t.execute("DELETE FROM order_history WHERE order_id IN (SELECT id FROM orders WHERE business_id = ?)", [businessId]);
    await t.execute("DELETE FROM order_items WHERE order_id IN (SELECT id FROM orders WHERE business_id = ?)", [businessId]);
    await t.execute("DELETE FROM orders WHERE business_id = ?", [businessId]);
    await t.execute("DELETE FROM variants WHERE product_id IN (SELECT id FROM products WHERE business_id = ?)", [businessId]);
    await t.execute("DELETE FROM products WHERE business_id = ?", [businessId]);
    await t.execute("DELETE FROM subscription_requests WHERE business_id = ?", [businessId]);
    await t.execute("DELETE FROM businesses WHERE id = ?", [businessId]);
  });

  if (biz.logo) removeUpload(biz.logo);
  for (const p of products) for (const img of parseImages(p.images)) removeUpload(img);
  for (const o of orders) if (o.payment_slip) removeUpload(o.payment_slip);
  for (const r of reqs) if (r.slip) removeUpload(r.slip);

  revalidatePath("/admin");
  revalidatePath("/", "layout");
}
