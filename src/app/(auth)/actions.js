"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { queryOne, execute } from "@/lib/db";
import { createSession, destroySession } from "@/lib/auth";
import { slugify, RESERVED_SLUGS } from "@/lib/utils";
import { CATEGORY_MAP } from "@/lib/categories";
import { sendWelcomeEmail } from "@/lib/email";

async function uniqueSlug(base) {
  let slug = slugify(base) || "store";
  if (RESERVED_SLUGS.has(slug)) slug = `${slug}-store`;
  let candidate = slug;
  let i = 2;
  while (await queryOne("SELECT 1 FROM businesses WHERE slug = ?", [candidate])) {
    candidate = `${slug}-${i++}`;
  }
  return candidate;
}

export async function registerAction(_prev, formData) {
  const name = String(formData.get("name") || "").trim();
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const password = String(formData.get("password") || "");
  const phone = String(formData.get("phone") || "").trim();
  const rawCat = String(formData.get("category") || "").trim();
  const category = CATEGORY_MAP[rawCat] ? rawCat : "";

  if (name.length < 2) return { error: "Please enter your business name." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Please enter a valid email address." };
  if (password.length < 8) return { error: "Password must be at least 8 characters." };
  if (await queryOne("SELECT 1 FROM businesses WHERE email = ?", [email])) {
    return { error: "An account with this email already exists." };
  }

  const hash = await bcrypt.hash(password, 10);
  const slug = await uniqueSlug(name);
  const res = await execute(
    "INSERT INTO businesses (email, password_hash, name, slug, category, phone, whatsapp) VALUES (?, ?, ?, ?, ?, ?, ?)",
    [email, hash, name, slug, category, phone, phone]
  );
  await sendWelcomeEmail({ email, name }).catch(() => {});
  await createSession(res.lastInsertRowid);
  redirect("/dashboard?welcome=1");
}

export async function loginAction(_prev, formData) {
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const password = String(formData.get("password") || "");
  const row = await queryOne("SELECT id, password_hash FROM businesses WHERE email = ?", [email]);
  const ok = row ? await bcrypt.compare(password, row.password_hash) : false;
  if (!row || !ok) return { error: "Invalid email or password." };
  await createSession(row.id);
  redirect("/dashboard");
}

export async function logoutAction() {
  await destroySession();
  redirect("/login");
}
