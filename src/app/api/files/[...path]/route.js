import fs from "node:fs";
import path from "node:path";
import { UPLOAD_DIR, MIME_BY_EXT } from "@/lib/uploads";
import { getBusiness, getAdminSession } from "@/lib/auth";
import { queryOne } from "@/lib/db";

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
    const [business, admin] = await Promise.all([getBusiness(), getAdminSession()]);
    const rel = `slips/${name}`;
    const owns =
      !!admin ||
      (business &&
        ((await queryOne("SELECT 1 FROM orders WHERE business_id = ? AND payment_slip = ?", [business.id, rel])) ||
          (await queryOne("SELECT 1 FROM subscription_requests WHERE business_id = ? AND slip = ?", [business.id, rel]))));
    if (!owns) return new Response("Forbidden", { status: 403 });
  }

  const full = path.join(UPLOAD_DIR, kind, name);
  if (full.startsWith(UPLOAD_DIR) && fs.existsSync(full)) {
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

  // Fallback to Turso DB-stored uploads (used on Vercel when Vercel Blob is not configured)
  const row = await queryOne("SELECT mime, data FROM uploaded_files WHERE name = ? AND kind = ?", [name, kind]);
  if (!row) return new Response("Not found", { status: 404 });

  return new Response(Buffer.from(row.data, "base64"), {
    headers: {
      "Content-Type": row.mime || "application/octet-stream",
      "Cache-Control": kind === "public" ? "public, max-age=31536000, immutable" : "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
