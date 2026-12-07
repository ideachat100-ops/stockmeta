import "server-only";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { put, del } from "@vercel/blob";
import { DATA_DIR, execute } from "./db";

export const UPLOAD_DIR = path.join(DATA_DIR, "uploads");

const IMAGE_TYPES = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};
const SLIP_TYPES = { ...IMAGE_TYPES, "application/pdf": "pdf" };

export const MIME_BY_EXT = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
  pdf: "application/pdf",
};

function isFile(f) {
  return f && typeof f === "object" && typeof f.arrayBuffer === "function" && f.size > 0;
}

/**
 * Save an uploaded File:
 * 1) Vercel Blob when BLOB_READ_WRITE_TOKEN is set
 * 2) Turso `uploaded_files` table on Vercel when Blob is not configured
 * 3) Local `data/uploads/<kind>/` in local dev/self-hosted
 */
export async function saveUpload(file, kind = "public", maxMb = 5) {
  if (!isFile(file)) return null;
  const allowed = kind === "slips" ? SLIP_TYPES : IMAGE_TYPES;
  const ext = allowed[file.type];
  if (!ext) throw new Error(kind === "slips" ? "Slip must be an image or PDF." : "Only JPG, PNG, WEBP or GIF images are allowed.");
  if (file.size > maxMb * 1024 * 1024) throw new Error(`File is too large (max ${maxMb}MB).`);

  const name = `${Date.now().toString(36)}-${crypto.randomBytes(8).toString("hex")}.${ext}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const blob = await put(`${kind}/${name}`, buffer, {
      access: "public",
      contentType: file.type,
    });
    return blob.url;
  }

  if (process.env.VERCEL) {
    await execute(
      "INSERT INTO uploaded_files (name, kind, mime, data) VALUES (?, ?, ?, ?)",
      [name, kind, file.type, buffer.toString("base64")]
    );
    return `${kind}/${name}`;
  }

  const dir = path.join(UPLOAD_DIR, kind);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, name), buffer);
  return `${kind}/${name}`;
}

export function removeUpload(rel) {
  if (!rel) return;
  if (rel.startsWith("http://") || rel.startsWith("https://")) {
    if (process.env.BLOB_READ_WRITE_TOKEN) del(rel).catch(() => {});
    return;
  }
  if (process.env.VERCEL) {
    const name = rel.split("/").pop();
    if (name) execute("DELETE FROM uploaded_files WHERE name = ?", [name]).catch(() => {});
    return;
  }
  const full = path.join(UPLOAD_DIR, rel);
  if (!full.startsWith(UPLOAD_DIR)) return;
  fs.rm(full, { force: true }, () => {});
}

export { isFile };
