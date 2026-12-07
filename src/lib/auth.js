import "server-only";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";
import { queryOne, DATA_DIR } from "./db";
import { ADMIN_EMAIL, syncSubscriptionExpiry } from "./subscription";

const COOKIE = "sm_session";
const ADMIN_COOKIE = "sm_admin_session";
const MAX_AGE = 60 * 60 * 24 * 30; // 30 days

function getSecret() {
  if (process.env.AUTH_SECRET) return new TextEncoder().encode(process.env.AUTH_SECRET);
  if (process.env.VERCEL) {
    // On Vercel serverless, /tmp is not shared across instances—use a deterministic fallback when AUTH_SECRET is unset
    const seed = process.env.VERCEL_PROJECT_ID || process.env.TURSO_DATABASE_URL || "stockmate-vercel-secret";
    return new TextEncoder().encode(crypto.createHash("sha256").update(seed).digest("hex"));
  }
  try {
    const file = path.join(DATA_DIR, ".auth-secret");
    fs.mkdirSync(DATA_DIR, { recursive: true });
    if (!fs.existsSync(file)) fs.writeFileSync(file, crypto.randomBytes(48).toString("hex"));
    return new TextEncoder().encode(fs.readFileSync(file, "utf8").trim());
  } catch {
    return new TextEncoder().encode("stockmate-fallback-secret-set-AUTH_SECRET-in-env");
  }
}

function cookieOpts(maxAge = MAX_AGE) {
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production" && process.env.INSECURE_COOKIES !== "1",
    path: "/",
    maxAge,
  };
}

export async function createSession(businessId) {
  const token = await new SignJWT({ bid: businessId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE}s`)
    .sign(getSecret());
  const jar = await cookies();
  jar.set(COOKIE, token, cookieOpts());
}

export async function destroySession() {
  const jar = await cookies();
  jar.delete(COOKIE);
}

/** Returns the logged-in business (without password hash) or null */
export async function getBusiness() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getSecret());
    const row = await queryOne("SELECT * FROM businesses WHERE id = ?", [payload.bid]);
    if (!row) return null;
    delete row.password_hash;
    return await syncSubscriptionExpiry(row);
  } catch {
    return null;
  }
}

/** Use in dashboard pages / actions – redirects to login when not authenticated */
export async function requireBusiness() {
  const b = await getBusiness();
  if (!b) redirect("/login");
  return b;
}

/* ── Platform Admin Session (separate from business accounts) ── */

export async function createAdminSession() {
  const token = await new SignJWT({ role: "admin", email: ADMIN_EMAIL })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE}s`)
    .sign(getSecret());
  const jar = await cookies();
  jar.set(ADMIN_COOKIE, token, cookieOpts());
}

export async function destroyAdminSession() {
  const jar = await cookies();
  jar.delete(ADMIN_COOKIE);
}

export async function getAdminSession() {
  const jar = await cookies();
  const token = jar.get(ADMIN_COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getSecret());
    if (payload.role === "admin" && payload.email === ADMIN_EMAIL) {
      return { email: ADMIN_EMAIL };
    }
    return null;
  } catch {
    return null;
  }
}

/** Use in /admin pages / actions – redirects to /admin/login when not signed in as admin */
export async function requireAdmin() {
  const admin = await getAdminSession();
  if (!admin) redirect("/admin/login");
  return admin;
}
