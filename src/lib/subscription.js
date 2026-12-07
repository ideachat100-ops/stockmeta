import "server-only";
import { queryOne, execute } from "./db";

export const ADMIN_EMAIL = "ideachat100@gmail.com";
export const EXPIRY_WARNING_DAYS = 7;

export function isAdmin(business) {
  return !!business && String(business.email || "").toLowerCase() === ADMIN_EMAIL;
}

/**
 * Automatically expires an ACTIVE subscription once its expiry timestamp has passed.
 * Returns the updated business object.
 */
export async function syncSubscriptionExpiry(business) {
  if (!business) return business;
  if (business.subscription_status === "ACTIVE" && business.subscription_expires_at) {
    const exp = new Date(business.subscription_expires_at);
    if (!Number.isNaN(exp.getTime()) && exp.getTime() <= Date.now()) {
      await execute("UPDATE businesses SET subscription_status = 'EXPIRED' WHERE id = ?", [business.id]);
      return { ...business, subscription_status: "EXPIRED" };
    }
  }
  return business;
}

export function getSubscriptionInfo(business) {
  if (!business) return { active: false, status: "NONE", expiresAt: null, daysLeft: 0, expiringSoon: false };
  if (isAdmin(business)) {
    return { active: true, status: "ACTIVE", expiresAt: null, daysLeft: 9999, expiringSoon: false };
  }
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
