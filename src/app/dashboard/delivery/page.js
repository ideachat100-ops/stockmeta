import { requireBusiness } from "@/lib/auth";
import { db, plainAll } from "@/lib/db";
import DeliveryBoard from "./DeliveryBoard";
import { bulkStatusAction } from "../orders/actions";

export const metadata = { title: "Ready to Deliver" };

export default async function DeliveryPage({ searchParams }) {
  const business = await requireBusiness();
  const sp = await searchParams;
  const tab = sp?.tab === "dispatched" ? "dispatched" : "ready";
  const statuses = tab === "dispatched" ? ["DISPATCHED"] : ["CONFIRMED", "PACKING"];

  const orders = plainAll(
    db
      .prepare(
        `SELECT * FROM orders WHERE business_id = ? AND status IN (${statuses.map(() => "?").join(",")}) ORDER BY id ASC`
      )
      .all(business.id, ...statuses)
  );
  const ids = orders.map((o) => o.id);
  const items = ids.length
    ? plainAll(db.prepare(`SELECT * FROM order_items WHERE order_id IN (${ids.map(() => "?").join(",")})`).all(...ids))
    : [];
  const withItems = orders.map((o) => ({ ...o, items: items.filter((i) => i.order_id === o.id) }));

  const counts = db
    .prepare(
      `SELECT SUM(status IN ('CONFIRMED','PACKING')) AS ready, SUM(status = 'DISPATCHED') AS dispatched FROM orders WHERE business_id = ?`
    )
    .get(business.id);

  return (
    <div className="mx-auto max-w-7xl">
      <h1 className="text-2xl font-bold">Ready to Deliver</h1>
      <p className="mb-5 text-sm text-slate-500">Confirmed orders waiting to be packed and handed to the courier. Export for your courier or print parcel labels.</p>
      <DeliveryBoard
        key={tab}
        tab={tab}
        orders={withItems}
        counts={{ ready: counts.ready || 0, dispatched: counts.dispatched || 0 }}
        bulkAction={bulkStatusAction}
      />
    </div>
  );
}
