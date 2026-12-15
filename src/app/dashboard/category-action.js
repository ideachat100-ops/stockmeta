"use server";

import { revalidatePath } from "next/cache";
import { execute } from "@/lib/db";
import { requireBusiness } from "@/lib/auth";
import { CATEGORY_MAP } from "@/lib/categories";

export async function selectCategoryAction(formData) {
  const business = await requireBusiness();
  const cat = String(formData.get("category") || "").trim();
  if (!CATEGORY_MAP[cat]) return;
  await execute("UPDATE businesses SET category = ? WHERE id = ?", [cat, business.id]);
  revalidatePath("/", "layout");
}
