import "server-only";
import { queryOne, execute } from "./db";
import { sendExpiryWarningEmail, sendSubscriptionExpiredEmail } from "./email";

export const ADMIN_EMAIL = "ideachat100@gmail.com";
export const EXPIRY_WARNING_DAYS = 5;

export function isAdmin(business) {
  return !!business && String(business.email || "").toLowerCase() === ADMIN_EMAIL;
}

/**
 * Automatically expires an ACTIVE subscription once its expiry timestamp has passed,
 * and sends 5-day warning / expired emails once per cycle.
 */
export async function syncSubscriptionExpiry(business) {
  if (!business) return business;
  if (business.subscription_status === "ACTIVE" && business.subscription_expires_at) {
    const exp = new Date(business.subscription_expires_at);
    if (Number.isNaN(exp.getTime())) return business;

    const msLeft = exp.getTime() - Date.now();
    if (msLeft <= 0) {
      await execute("UPDATE businesses SET subscription_status = 'EXPIRED' WHERE id = ?", [business.id]);
      if (!business.expired_notified_at) {
        await execute("UPDATE businesses SET expired_notified_at = datetime('now') WHERE id = ?", [business.id]);
        await sendSubscriptionExpiredEmail(business).catch(() => {});
      }
      return { ...business, subscription_status: "EXPIRED" };
    }

    const daysLeft = Math.ceil(msLeft / 86400000);
    if (daysLeft <= EXPIRY_WARNING_DAYS && !business.expiry_warned_at) {
      await execute("UPDATE businesses SET expiry_warned_at = datetime('now') WHERE id = ?", [business.id]);
      await sendExpiryWarningEmail(business, daysLeft, business.subscription_expires_at).catch(() => {});
      return { ...business, expiry_warned_at: new Date().toISOString() };
    }
  }
  return business;
}

export function getSubscriptionInfo(business) {
  if (!business) return { active: false, status: "NONE", expiresAt: null, daysLeft: 0, expiringSoon: false };
  const status = business.subscription_status || "NONE";
  const expiresAt = business.subscription_expires_at || null;
  let daysLeft = 0;
  let active = false;
  if (status === "ACTIVE" && expiresAt) {
    const ms = new Date(expiresAt).getTime() - Date.now();
    if (ms > 0) {
      active = true;
      daysLeft = Math.ceil(ms / 86400000);
    }
  }
  const expiringSoon = active && daysLeft <= EXPIRY_WARNING_DAYS;
  return { active, status: active ? "ACTIVE" : status === "ACTIVE" ? "EXPIRED" : status, expiresAt, daysLeft, expiringSoon };
}

export async function getPlatformSettings() {
  return queryOne("SELECT * FROM platform_settings WHERE id = 1");
}

export function addMonthsToDate(baseDate, months) {
  const d = new Date(baseDate.getTime());
  d.setMonth(d.getMonth() + Number(months));
  return d;
}
