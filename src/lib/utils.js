// Shared helpers – safe to import from both server and client components.

export const ORDER_FLOW = ["PENDING", "CONFIRMED", "PACKING", "DISPATCHED", "DELIVERED"];

export const STATUS_META = {
  PENDING: { label: "Pending", si: "අපේක්ෂිත", cls: "bg-amber-100 text-amber-800 ring-amber-200" },
  CONFIRMED: { label: "Confirmed", si: "තහවුරුයි", cls: "bg-blue-100 text-blue-800 ring-blue-200" },
  PACKING: { label: "Packing", si: "ඇසුරුම් කරමින්", cls: "bg-violet-100 text-violet-800 ring-violet-200" },
  DISPATCHED: { label: "Dispatched", si: "යවා ඇත", cls: "bg-cyan-100 text-cyan-800 ring-cyan-200" },
  DELIVERED: { label: "Delivered", si: "භාර දී ඇත", cls: "bg-emerald-100 text-emerald-800 ring-emerald-200" },
  CANCELLED: { label: "Cancelled", si: "අවලංගුයි", cls: "bg-rose-100 text-rose-800 ring-rose-200" },
  RETURNED: { label: "Returned", si: "ආපසු ලැබුණි", cls: "bg-slate-200 text-slate-700 ring-slate-300" },
};

/** Statuses whose stock has been taken out of inventory and count towards revenue */
export const REVENUE_STATUSES = ["CONFIRMED", "PACKING", "DISPATCHED", "DELIVERED"];

export const LOW_STOCK_THRESHOLD = 5;

export const DEFAULT_SIZES = ["XS", "S", "M", "L", "XL", "XXL", "3XL"];

export const RESERVED_SLUGS = new Set([
  "api", "login", "register", "logout", "dashboard", "track", "invoice", "admin",
  "_next", "static", "public", "favicon.ico", "robots.txt", "sitemap.xml", "about", "help",
]);

export function formatMoney(n) {
  const v = Number(n || 0);
  return "Rs. " + v.toLocaleString("en-LK", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function formatDate(s, withTime = true) {
  if (!s) return "";
  // SQLite datetime('now') is UTC without a zone designator
  const d = new Date(s.includes("T") ? s : s.replace(" ", "T") + "Z");
  return d.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
    timeZone: "Asia/Colombo",
  });
}

export function slugify(s) {
  return String(s || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}

/** Normalise a (Sri Lankan by default) phone number for wa.me links. 0771234567 -> 94771234567 */
export function waNumber(phone) {
  let p = String(phone || "").replace(/[^0-9]/g, "");
  if (p.startsWith("00")) p = p.slice(2);
  if (p.startsWith("0")) p = "94" + p.slice(1);
  else if (p.length === 9) p = "94" + p;
  return p;
}

export function waLink(phone, text) {
  return `https://wa.me/${waNumber(phone)}?text=${encodeURIComponent(text)}`;
}

export function fileUrl(name) {
  if (!name) return null;
  if (name.startsWith("http://") || name.startsWith("https://")) return name;
  return `/api/files/${name}`;
}

export function parseImages(json) {
  try {
    const arr = JSON.parse(json || "[]");
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

/** WhatsApp message sent to the customer when the order status changes */
export function whatsappStatusMessage(order, businessName, origin) {
  const track = `${origin}/track/${order.code}`;
  const hi = `Hi ${order.customer_name},`;
  const lines = {
    PENDING: `${hi} we have received your order ${order.code} 🛍️. We will confirm it shortly.`,
    CONFIRMED: `${hi} your order ${order.code} is CONFIRMED ✅\nTotal: ${formatMoney(order.total)} (${order.payment_status === "PAID" ? "Paid" : order.payment_method === "COD" ? "Cash on Delivery" : "Bank transfer"})${order.invoice_no ? `\nInvoice ${order.invoice_no}: ${origin}/track/${order.code}/invoice` : ""}`,
    PACKING: `${hi} your order ${order.code} is being packed 📦.`,
    DISPATCHED: `${hi} your order ${order.code} has been DISPATCHED 🚚 and will reach you soon.${order.payment_method === "COD" && order.payment_status !== "PAID" ? `\nPlease keep ${formatMoney(order.total)} ready (COD).` : ""}`,
    DELIVERED: `${hi} your order ${order.code} has been DELIVERED 🎉. Thank you for shopping with ${businessName}!`,
    CANCELLED: `${hi} your order ${order.code} has been cancelled. Please contact us if you have any questions.`,
    RETURNED: `${hi} your order ${order.code} has been marked as returned.`,
  };
  return `${lines[order.status] || `${hi} update on your order ${order.code}: ${order.status}`}\n\nTrack your order: ${track}\n- ${businessName}`;
}

export function paymentLabel(order) {
  if (order.payment_status === "PAID") return "PAID";
  if (order.payment_method === "COD") return "COD";
  return "BANK TRANSFER - UNVERIFIED";
}
