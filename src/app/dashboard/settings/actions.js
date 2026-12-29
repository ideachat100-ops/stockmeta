"use server";

import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";
import { queryOne, execute } from "@/lib/db";
import { requireBusiness } from "@/lib/auth";
import { saveUpload, removeUpload } from "@/lib/uploads";
import { slugify, RESERVED_SLUGS } from "@/lib/utils";
import { CATEGORY_MAP } from "@/lib/categories";

const str = (fd, k, max = 300) => String(fd.get(k) || "").trim().slice(0, max);

export async function saveProfile(_prev, formData) {
  const business = await requireBusiness();
  const name = str(formData, "name", 80);
  const slug = slugify(str(formData, "slug", 60));
  const rawCat = str(formData, "category", 40);
  const category = CATEGORY_MAP[rawCat] ? rawCat : business.category || "clothing";
  const fee = Number(formData.get("delivery_fee"));
  const enableOnline = formData.get("enable_online") ? 1 : 0;
  const enableLocal = formData.get("enable_local") ? 1 : 0;
  const enableProjects = formData.get("enable_projects") ? 1 : 0;

  if (name.length < 2) return { error: "Business name is required." };
  if (slug.length < 3) return { error: "Store link must have at least 3 letters or numbers." };
  if (RESERVED_SLUGS.has(slug)) return { error: "That store link is reserved. Please choose another." };
  if (await queryOne("SELECT 1 FROM businesses WHERE slug = ? AND id != ?", [slug, business.id])) {
    return { error: "That store link is already taken." };
  }
  if (!Number.isFinite(fee) || fee < 0) return { error: "Delivery fee must be 0 or more." };

  let logo = business.logo;
  try {
    const uploaded = await saveUpload(formData.get("logo"), "public", 3);
    if (uploaded) {
      removeUpload(business.logo);
      logo = uploaded;
    }
  } catch (e) {
    return { error: e.message };
  }
  if (formData.get("removeLogo") && !formData.get("logo")?.size) {
    removeUpload(business.logo);
    logo = null;
  }

  await execute(
    `UPDATE businesses SET name = ?, slug = ?, category = ?, tagline = ?, logo = ?, address = ?, phone = ?, whatsapp = ?,
      bank_name = ?, bank_branch = ?, bank_account_name = ?, bank_account_no = ?, delivery_fee = ?,
      enable_online = ?, enable_local = ?, enable_projects = ? WHERE id = ?`,
    [
      name, slug, category, str(formData, "tagline", 140), logo, str(formData, "address", 400), str(formData, "phone", 30),
      str(formData, "whatsapp", 30), str(formData, "bank_name", 80), str(formData, "bank_branch", 80),
      str(formData, "bank_account_name", 80), str(formData, "bank_account_no", 40), fee,
      enableOnline, enableLocal, enableProjects, business.id,
    ]
  );
  revalidatePath("/", "layout");
  return { ok: "Profile saved.", ts: Date.now() };
}

export async function changePassword(_prev, formData) {
  const business = await requireBusiness();
  const current = String(formData.get("current") || "");
  const next = String(formData.get("next") || "");
  const row = await queryOne("SELECT password_hash FROM businesses WHERE id = ?", [business.id]);
  if (!(await bcrypt.compare(current, row.password_hash))) return { error: "Current password is incorrect." };
  if (next.length < 8) return { error: "New password must be at least 8 characters." };
  await execute("UPDATE businesses SET password_hash = ? WHERE id = ?", [await bcrypt.hash(next, 10), business.id]);
  return { ok: "Password changed.", ts: Date.now() };
}
