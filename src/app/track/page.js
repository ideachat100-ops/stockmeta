import Link from "next/link";
import { redirect } from "next/navigation";
import { Search, Shirt, PackageSearch } from "lucide-react";

export const metadata = { title: "Track Order" };

export default async function TrackLookupPage({ searchParams }) {
  const sp = await searchParams;
  const code = String(sp?.code || "").trim().toUpperCase();
  if (code) redirect(`/track/${encodeURIComponent(code)}`);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-slate-100 via-white to-indigo-50 px-4">
      <Link href="/" className="mb-8 flex items-center gap-2 text-xl font-extrabold text-slate-900">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-slate-900 text-white"><Shirt size={22} /></span>
        StockMate
      </Link>
      <div className="card w-full max-w-md space-y-5 p-6 sm:p-8">
        <div className="flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-indigo-50 text-indigo-600"><PackageSearch size={22} /></span>
          <div>
            <h1 className="text-xl font-bold">Track your order</h1>
            <p className="text-xs text-slate-500">Enter the Order ID you received at checkout.</p>
          </div>
        </div>
        <form action="/track" method="GET" className="space-y-3">
          <div className="relative">
            <Search size={16} className="absolute left-3.5 top-3.5 text-slate-400" />
            <input name="code" className="input pl-10 font-mono uppercase" placeholder="e.g. TS-8X9K2M4P" required />
          </div>
          <button type="submit" className="btn btn-primary w-full py-3">Check status</button>
        </form>
      </div>
    </div>
  );
}
