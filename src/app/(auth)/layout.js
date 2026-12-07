import Link from "next/link";
import { Shirt } from "lucide-react";

export const dynamic = "force-dynamic";

export default function AuthLayout({ children }) {
  const missingTurso = !!process.env.VERCEL && !process.env.TURSO_DATABASE_URL;
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-slate-100 via-white to-indigo-50 px-4 py-10">
      <Link href="/" className="mb-8 flex items-center gap-2 text-xl font-extrabold text-slate-900">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-slate-900 text-white"><Shirt size={22} /></span>
        StockMate
      </Link>
      {missingTurso && (
        <div className="mb-4 w-full max-w-md rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950">
          <p className="font-bold">Cloud database not connected yet</p>
          <p className="mt-1">
            Add <b>TURSO_DATABASE_URL</b> and <b>TURSO_AUTH_TOKEN</b> in Vercel → Settings → Environment Variables, then Redeploy. Otherwise new accounts cannot persist across requests.
          </p>
        </div>
      )}
      <div className="card w-full max-w-md p-6 sm:p-8">{children}</div>
    </div>
  );
}
