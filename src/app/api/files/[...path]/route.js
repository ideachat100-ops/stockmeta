import fs from "node:fs";
import path from "node:path";
import { UPLOAD_DIR, MIME_BY_EXT } from "@/lib/uploads";
import { getBusiness } from "@/lib/auth";
import { isAdmin } from "@/lib/subscription";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(_req, { params }) {
  const { path: parts } = await params;
  if (!Array.isArray(parts) || parts.length !== 2) return new Response("Not found", { status: 404 });
  const [kind, name] = parts;
  if (!["public", "slips"].includes(kind) || !/^[a-z0-9-]+\.[a-z0-9]+$/i.test(name)) {
    return new Response("Not found", { status: 404 });
  }

  // Payment slips are private: only the owning business or platform admin may view them
  if (kind === "slips") {
    const business = await getBusiness();
    const rel = `slips/${name}`;
    const owns =
      business &&
      (isAdmin(business) ||
        db.prepare("SELECT 1 FROM orders WHERE business_id = ? AND payment_slip = ?").get(business.id, rel) ||
        db.prepare("SELECT 1 FROM subscription_requests WHERE business_id = ? AND slip = ?").get(business.id, rel));
    if (!owns) return new Response("Forbidden", { status: 403 });
  }

  const full = path.join(UPLOAD_DIR, kind, name);
  if (!full.startsWith(UPLOAD_DIR) || !fs.existsSync(full)) return new Response("Not found", { status: 404 });
  const ext = name.split(".").pop().toLowerCase();
  const data = fs.readFileSync(full);
  return new Response(data, {
    headers: {
      "Content-Type": MIME_BY_EXT[ext] || "application/octet-stream",
      "Cache-Control": kind === "public" ? "public, max-age=31536000, immutable" : "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
