import Link from "next/link";
import { Shirt } from "lucide-react";

export default function AuthLayout({ children }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-slate-100 via-white to-indigo-50 px-4 py-10">
      <Link href="/" className="mb-8 flex items-center gap-2 text-xl font-extrabold text-slate-900">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-slate-900 text-white"><Shirt size={22} /></span>
        StockMate
      </Link>
      <div className="card w-full max-w-md p-6 sm:p-8">{children}</div>
    </div>
  );
}
