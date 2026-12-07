import "server-only";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { DATA_DIR } from "./db";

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
 * Save an uploaded File. kind: "public" (logos / product photos) or "slips" (private payment slips).
 * Returns the stored relative name, e.g. "public/abc.jpg", or null when no file was given.
 */
export async function saveUpload(file, kind = "public", maxMb = 5) {
  if (!isFile(file)) return null;
  const allowed = kind === "slips" ? SLIP_TYPES : IMAGE_TYPES;
  const ext = allowed[file.type];
  if (!ext) throw new Error(kind === "slips" ? "Slip must be an image or PDF." : "Only JPG, PNG, WEBP or GIF images are allowed.");
  if (file.size > maxMb * 1024 * 1024) throw new Error(`File is too large (max ${maxMb}MB).`);
  const dir = path.join(UPLOAD_DIR, kind);
  fs.mkdirSync(dir, { recursive: true });
  const name = `${Date.now().toString(36)}-${crypto.randomBytes(8).toString("hex")}.${ext}`;
  fs.writeFileSync(path.join(dir, name), Buffer.from(await file.arrayBuffer()));
  return `${kind}/${name}`;
}

export function removeUpload(rel) {
  if (!rel) return;
  const full = path.join(UPLOAD_DIR, rel);
  if (!full.startsWith(UPLOAD_DIR)) return;
  fs.rm(full, { force: true }, () => {});
}

export { isFile };
