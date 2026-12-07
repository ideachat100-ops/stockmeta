import Link from "next/link";
import { Shirt, Boxes, Store, Truck, FileText, BarChart3, ArrowRight } from "lucide-react";
import { getBusiness } from "@/lib/auth";

export const dynamic = "force-dynamic";

const features = [
  { icon: Boxes, title: "Size & colour stock", text: "Track S / M / L / XL and every colour separately. Low-stock alerts below 5 pcs." },
  { icon: Store, title: "Your own storefront", text: "A mobile-friendly shop link for your brand, with COD and bank transfer checkout." },
  { icon: Truck, title: "Order tracking", text: "Pending → Confirmed → Packing → Dispatched → Delivered, with WhatsApp updates." },
  { icon: FileText, title: "Auto invoices", text: "Branded PDF invoices, shipping labels and courier CSV / Excel export." },
  { icon: BarChart3, title: "Profit dashboard", text: "Revenue and estimated net profit calculated from your cost prices." },
  { icon: Shirt, title: "Built for apparel", text: "Made for T-shirt brands, print shops and small clothing businesses." },
];

export default async function Home() {
  const business = await getBusiness();
  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-800 text-white">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
        <Link href="/" className="flex items-center gap-2 text-lg font-extrabold">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-white text-slate-900"><Shirt size={20} /></span>
          StockMate
        </Link>
        <nav className="flex items-center gap-2 text-sm">
          <Link href="/track" className="hidden rounded-lg px-3 py-2 text-slate-300 hover:text-white sm:block">Track order</Link>
          {business ? (
            <Link href="/dashboard" className="btn bg-white text-slate-900 hover:bg-slate-200">Dashboard</Link>
          ) : (
            <>
              <Link href="/login" className="rounded-lg px-3 py-2 text-slate-300 hover:text-white">Log in</Link>
              <Link href="/register" className="btn bg-white text-slate-900 hover:bg-slate-200">Get started</Link>
            </>
          )}
        </nav>
      </header>

      <section className="mx-auto max-w-6xl px-5 pb-16 pt-12 text-center sm:pt-20">
        <p className="mx-auto mb-4 inline-block rounded-full border border-white/15 bg-white/5 px-4 py-1 text-xs font-medium text-slate-300">
          ඇඳුම් ව්‍යාපාර සඳහා Stock • Store • Orders – එකම තැනක
        </p>
        <h1 className="mx-auto max-w-3xl text-4xl font-extrabold leading-tight tracking-tight sm:text-6xl">
          Run your T-shirt brand <span className="bg-gradient-to-r from-indigo-300 to-cyan-300 bg-clip-text text-transparent">without the spreadsheets</span>
        </h1>
        <p className="mx-auto mt-5 max-w-xl text-base text-slate-300 sm:text-lg">
          Manage stock by size and colour, take orders on your own storefront, print invoices and labels, and see your real profit.
        </p>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link href={business ? "/dashboard" : "/register"} className="btn bg-white px-6 py-3 text-base text-slate-900 hover:bg-slate-200">
            {business ? "Open dashboard" : "Create your free store"} <ArrowRight size={18} />
          </Link>
          <Link href="/track" className="btn border border-white/20 px-6 py-3 text-base text-white hover:bg-white/10">Track an order</Link>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-4 px-5 pb-24 sm:grid-cols-2 lg:grid-cols-3">
        {features.map(({ icon: Icon, title, text }) => (
          <div key={title} className="rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur">
            <Icon className="mb-3 text-indigo-300" />
            <h3 className="font-semibold">{title}</h3>
            <p className="mt-1 text-sm text-slate-400">{text}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
