"use server";

import crypto from "node:crypto";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { queryOne, queryAll, execute, tx } from "@/lib/db";
import { requireBusiness } from "@/lib/auth";
import { saveUpload, removeUpload } from "@/lib/uploads";

const str = (fd, k, max = 200) => String(fd.get(k) || "").trim().slice(0, max);

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function randomShareCode() {
  const bytes = crypto.randomBytes(8);
  let s = "PS-";
  for (let i = 0; i < 8; i++) s += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  return s;
}

export async function createProjectAction(_prev, formData) {
  const business = await requireBusiness();
  const name = str(formData, "name", 120);
  const projectDate = str(formData, "project_date", 20) || new Date().toISOString().slice(0, 10);
  const connectLocal = formData.get("connect_local") ? 1 : 0;
  const note = str(formData, "note", 300);

  if (name.length < 1) return { error: "Please enter a project name." };

  const res = await execute(
    "INSERT INTO projects (business_id, name, project_date, status, connect_local, note) VALUES (?, ?, ?, 'ACTIVE', ?, ?)",
    [business.id, name, projectDate, connectLocal, note]
  );

  revalidatePath("/dashboard/projects");
  redirect(`/dashboard/projects/${res.lastInsertRowid}`);
}

export async function finishProjectAction(formData) {
  const business = await requireBusiness();
  const id = Number(formData.get("id"));
  await execute(
    "UPDATE projects SET status = 'FINISHED', finished_at = datetime('now') WHERE id = ? AND business_id = ?",
    [id, business.id]
  );
  revalidatePath("/dashboard/projects");
  revalidatePath("/dashboard/projects/finished");
  revalidatePath(`/dashboard/projects/${id}`);
}

export async function reopenProjectAction(formData) {
  const business = await requireBusiness();
  const id = Number(formData.get("id"));
  await execute(
    "UPDATE projects SET status = 'ACTIVE', finished_at = NULL WHERE id = ? AND business_id = ?",
    [id, business.id]
  );
  revalidatePath("/dashboard/projects");
  revalidatePath("/dashboard/projects/finished");
  revalidatePath(`/dashboard/projects/${id}`);
}

export async function deleteProjectAction(formData) {
  const business = await requireBusiness();
  const id = Number(formData.get("id"));
  if (!id) return;

  const entries = await queryAll(
    "SELECT bill_photo FROM project_entries WHERE project_id = ? AND business_id = ?",
    [id, business.id]
  );

  await tx(async (t) => {
    await t.execute("DELETE FROM project_entries WHERE project_id = ? AND business_id = ?", [id, business.id]);
    await t.execute("DELETE FROM projects WHERE id = ? AND business_id = ?", [id, business.id]);
  });

  for (const e of entries) if (e.bill_photo) removeUpload(e.bill_photo);
  revalidatePath("/dashboard/projects");
  revalidatePath("/dashboard/projects/finished");
  redirect("/dashboard/projects");
}

export async function addProjectExpenseAction(projectId, _prev, formData) {
  const business = await requireBusiness();
  const project = await queryOne("SELECT id FROM projects WHERE id = ? AND business_id = ?", [projectId, business.id]);
  if (!project) return { error: "Project not found." };

  const title = str(formData, "title", 140);
  const amount = Number(formData.get("amount"));
  const note = str(formData, "note", 300);
  const entryDate = str(formData, "entry_date", 20);

  if (title.length < 1) return { error: "Expense title is required." };
  if (!Number.isFinite(amount) || amount <= 0) return { error: "Please enter a valid expense price." };

  let billPhoto = null;
  try {
    billPhoto = await saveUpload(formData.get("bill_photo"), "public", 5);
  } catch (e) {
    return { error: e.message };
  }

  await execute(
    `INSERT INTO project_entries (project_id, business_id, kind, title, amount, bill_photo, note, entry_date)
     VALUES (?, ?, 'EXPENSE', ?, ?, ?, ?, COALESCE(NULLIF(?, ''), datetime('now')))`,
    [projectId, business.id, title, amount, billPhoto, note, entryDate]
  );

  revalidatePath(`/dashboard/projects/${projectId}`);
  revalidatePath("/dashboard/projects");
  return { ok: "Expense added.", ts: Date.now() };
}

export async function addProjectSaleAction(projectId, _prev, formData) {
  const business = await requireBusiness();
  const project = await queryOne("SELECT id FROM projects WHERE id = ? AND business_id = ?", [projectId, business.id]);
  if (!project) return { error: "Project not found." };

  const title = str(formData, "title", 140);
  const amount = Number(formData.get("amount"));
  const qty = Math.max(0.01, Number(formData.get("qty")) || 1);
  const unit = str(formData, "unit", 20) || "pcs";
  const customerName = str(formData, "customer_name", 100);
  const customerPhone = str(formData, "customer_phone", 30);
  const note = str(formData, "note", 300);
  const entryDate = str(formData, "entry_date", 20);
  const localItemId = Number(formData.get("local_item_id") || 0);

  if (title.length < 1) return { error: "Sale title / item is required." };
  if (!Number.isFinite(amount) || amount <= 0) return { error: "Please enter a valid sale amount." };

  let saleId;
  try {
    saleId = await tx(async (t) => {
      if (localItemId > 0) {
        const lItem = await t.queryOne("SELECT * FROM local_items WHERE id = ? AND business_id = ?", [localItemId, business.id]);
        if (!lItem) throw new Error("Selected local stock item not found.");
        const newStock = Number(lItem.stock) - qty;
        if (newStock < 0) throw new Error(`Not enough local stock for ${lItem.name} (Available: ${lItem.stock} ${lItem.unit}).`);
        await t.execute("UPDATE local_items SET stock = ?, updated_at = datetime('now') WHERE id = ?", [newStock, lItem.id]);
      }

      await t.execute("UPDATE businesses SET invoice_seq = invoice_seq + 1 WHERE id = ?", [business.id]);
      const { invoice_seq } = await t.queryOne("SELECT invoice_seq FROM businesses WHERE id = ?", [business.id]);
      const invoiceNo = `PRJ-${new Date().getFullYear()}-${String(invoice_seq).padStart(5, "0")}`;
      const shareCode = randomShareCode();

      const res = await t.execute(
        `INSERT INTO project_entries (project_id, business_id, kind, title, amount, qty, unit, customer_name, customer_phone, invoice_no, share_code, note, entry_date)
         VALUES (?, ?, 'SALE', ?, ?, ?, ?, ?, ?, ?, ?, ?, COALESCE(NULLIF(?, ''), datetime('now')))`,
        [projectId, business.id, title, amount, qty, unit, customerName, customerPhone, invoiceNo, shareCode, note, entryDate]
      );
      return res.lastInsertRowid;
    });
  } catch (e) {
    return { error: e.message || "Could not record sale." };
  }

  revalidatePath(`/dashboard/projects/${projectId}`);
  revalidatePath("/dashboard/projects");
  revalidatePath("/dashboard/local");
  revalidatePath("/dashboard/local/history");
  return { ok: "Sale added.", saleId, ts: Date.now() };
}

export async function deleteProjectEntryAction(formData) {
  const business = await requireBusiness();
  const entryId = Number(formData.get("entryId"));
  const projectId = Number(formData.get("projectId"));

  const entry = await queryOne(
    "SELECT id, bill_photo FROM project_entries WHERE id = ? AND business_id = ?",
    [entryId, business.id]
  );
  if (!entry) return;

  await execute("DELETE FROM project_entries WHERE id = ? AND business_id = ?", [entryId, business.id]);
  if (entry.bill_photo) removeUpload(entry.bill_photo);

  revalidatePath(`/dashboard/projects/${projectId}`);
  revalidatePath("/dashboard/projects");
}
