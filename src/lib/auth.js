import "server-only";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";
import { db, DATA_DIR, plain } from "./db";
import { isAdmin, syncSubscriptionExpiry } from "./subscription";

const COOKIE = "sm_session";
const MAX_AGE = 60 * 60 * 24 * 30; // 30 days

function getSecret() {
  if (process.env.AUTH_SECRET) return new TextEncoder().encode(process.env.AUTH_SECRET);
  // Fallback: generate a random secret once and persist it locally
  const file = path.join(DATA_DIR, ".auth-secret");
  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(file)) fs.writeFileSync(file, crypto.randomBytes(48).toString("hex"));
  return new TextEncoder().encode(fs.readFileSync(file, "utf8").trim());
}

export async function createSession(businessId) {
  const token = await new SignJWT({ bid: businessId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE}s`)
    .sign(getSecret());
  const jar = await cookies();
  jar.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production" && process.env.INSECURE_COOKIES !== "1",
    path: "/",
    maxAge: MAX_AGE,
  });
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
    const row = db.prepare("SELECT * FROM businesses WHERE id = ?").get(payload.bid);
    if (!row) return null;
    const b = plain(row);
    delete b.password_hash;
    return syncSubscriptionExpiry(b);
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

/** Use in /admin pages / actions – only ideachat100@gmail.com is allowed */
export async function requireAdmin() {
  const b = await requireBusiness();
  if (!isAdmin(b)) redirect("/dashboard");
  return b;
}
