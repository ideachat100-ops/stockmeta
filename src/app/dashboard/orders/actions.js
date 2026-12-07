"use server";

import { revalidatePath } from "next/cache";
import { requireBusiness } from "@/lib/auth";
import { changeOrderStatus, setPaymentStatus, getOwnerOrder, OrderError, TRANSITIONS } from "@/lib/orders";

export async function updateStatusAction(orderId, _prev, formData) {
  const business = await requireBusiness();
  const status = String(formData.get("status") || "");
  const note = String(formData.get("note") || "").slice(0, 300);
  try {
    await changeOrderStatus(business.id, orderId, status, note);
  } catch (e) {
    if (e instanceof OrderError) return { error: e.message, ts: Date.now() };
    throw e;
  }
  revalidatePath("/dashboard", "layout");
  return { ok: true, status, ts: Date.now() };
}

export async function paymentAction(formData) {
  const business = await requireBusiness();
  const orderId = Number(formData.get("orderId"));
  await setPaymentStatus(business.id, orderId, String(formData.get("payment_status")));
  revalidatePath("/dashboard", "layout");
}

/** Bulk status change from the Ready-to-Deliver page */
export async function bulkStatusAction(_prev, formData) {
  const business = await requireBusiness();
  const status = String(formData.get("status") || "");
  const ids = formData.getAll("ids").map(Number).filter(Boolean);
  if (!ids.length) return { error: "Select at least one order." };
  const errors = [];
  let done = 0;
  for (const id of ids) {
    try {
      let target = status;
      if (status === "NEXT") {
        const o = await getOwnerOrder(business.id, id);
        target = (TRANSITIONS[o?.status] || []).find((s) => s !== "CANCELLED" && s !== "RETURNED");
        if (!target) continue;
      }
      await changeOrderStatus(business.id, id, target);
      done++;
    } catch (e) {
      errors.push(e.message);
    }
  }
  revalidatePath("/dashboard", "layout");
  return { ok: true, message: `${done} order(s) updated.`, error: errors.length ? errors.join(" ") : null, ts: Date.now() };
}
