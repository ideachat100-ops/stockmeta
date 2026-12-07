"use client";

import { useActionState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { ShieldCheck, Lock } from "lucide-react";
import SubmitButton from "@/components/SubmitButton";
import { adminLoginAction } from "./actions";

const ERR_MESSAGES = {
  google_not_configured:
    "Google One-Click Login requires GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in .env. Use email & password below, or add Google OAuth keys.",
  unauthorized_email:
    "Access denied: Only the authorized admin Google account (ideachat100@gmail.com) can sign in here.",
  google_failed: "Google sign-in failed or was cancelled. Please try again.",
};

function AdminLoginForm() {
  const [state, action] = useActionState(adminLoginAction, null);
  const sp = useSearchParams();
  const urlError = ERR_MESSAGES[sp.get("error")] || null;

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800 px-4 py-10">
      <div className="mb-6 flex items-center gap-3 text-white">
        <span className="grid h-11 w-11 place-items-center rounded-xl bg-white text-slate-900">
          <ShieldCheck size={24} />
        </span>
        <div>
          <h1 className="text-xl font-extrabold leading-tight">StockMate Admin</h1>
          <p className="text-xs text-slate-400">Business Management System</p>
        </div>
      </div>

      <div className="card w-full max-w-md space-y-5 p-6 sm:p-8">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Admin Sign In</h2>
          <p className="mt-1 text-xs text-slate-500">Restricted to platform administrator only.</p>
        </div>

        {urlError && (
          <p className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
            {urlError}
          </p>
        )}

        {/* One-Click Google Sign-In */}
        <a
          href="/api/auth/google"
          className="flex w-full items-center justify-center gap-3 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-800 shadow-xs transition hover:bg-slate-50"
        >
          <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
            <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z" />
            <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z" />
            <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z" />
          </svg>
          Continue with Google
        </a>

        <div className="relative flex items-center py-1">
          <div className="flex-grow border-t border-slate-200" />
          <span className="mx-3 shrink text-xs uppercase text-slate-400">or sign in with password</span>
          <div className="flex-grow border-t border-slate-200" />
        </div>

        <form action={action} className="space-y-4">
          <div>
            <label className="label" htmlFor="email">Admin Email</label>
            <input
              className="input"
              id="email"
              name="email"
              type="email"
              placeholder="ideachat100@gmail.com"
              autoComplete="username"
              required
            />
          </div>
          <div>
            <label className="label" htmlFor="password">Password</label>
            <input
              className="input"
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
            />
          </div>
          {state?.error && <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{state.error}</p>}
          <SubmitButton className="btn btn-primary w-full py-3" pendingText="Signing in…">
            <Lock size={15} /> Sign in to Admin Panel
          </SubmitButton>
        </form>
      </div>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-950" />}>
      <AdminLoginForm />
    </Suspense>
  );
}
