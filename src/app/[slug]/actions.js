"use server";

import { queryOne } from "@/lib/db";
import { createOrder, OrderError } from "@/lib/orders";
import { saveUpload, removeUpload } from "@/lib/uploads";

export async function placeOrderAction(businessId, _prev, formData) {
  const business = await queryOne("SELECT id FROM businesses WHERE id = ?", [businessId]);
  if (!business) return { error: "Store not found." };

  const name = String(formData.get("customer_name") || "").trim().slice(0, 100);
  const phone = String(formData.get("phone") || "").trim().slice(0, 30);
  const address = String(formData.get("address") || "").trim().slice(0, 400);
  const city = String(formData.get("city") || "").trim().slice(0, 80);
  const note = String(formData.get("note") || "").trim().slice(0, 300);
  const paymentMethod = formData.get("payment_method") === "BANK" ? "BANK" : "COD";

  if (name.length < 2) return { error: "Please enter your full name." };
  if (phone.replace(/[^0-9]/g, "").length < 9) return { error: "Please enter a valid phone number." };
  if (address.length < 5) return { error: "Please enter your full delivery address." };

  let items;
  try {
    items = JSON.parse(String(formData.get("items") || "[]"));
  } catch {
    return { error: "Invalid cart items." };
  }

  let paymentSlip = null;
  if (paymentMethod === "BANK") {
    try {
      paymentSlip = await saveUpload(formData.get("payment_slip"), "slips", 8);
    } catch (e) {
      return { error: e.message };
    }
    if (!paymentSlip) {
      return { error: "Please upload your bank transfer payment slip." };
    }
  }

  try {
    const code = await createOrder({
      businessId,
      items,
      customer: { name, phone, address, city, note },
      paymentMethod,
      paymentSlip,
    });
    return { ok: true, code };
  } catch (e) {
    if (paymentSlip) removeUpload(paymentSlip);
    if (e instanceof OrderError) return { error: e.message };
    throw e;
  }
}
