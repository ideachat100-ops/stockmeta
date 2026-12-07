"use client";

import Link from "next/link";
import { useActionState } from "react";
import { loginAction } from "../actions";
import SubmitButton from "@/components/SubmitButton";

export default function LoginPage() {
  const [state, action] = useActionState(loginAction, null);
  return (
    <>
      <h1 className="text-2xl font-bold">Welcome back</h1>
      <p className="mt-1 text-sm text-slate-500">Log in to manage your stock and orders.</p>
      <form action={action} className="mt-6 space-y-4">
        <div>
          <label className="label" htmlFor="email">Email</label>
          <input className="input" id="email" name="email" type="email" autoComplete="email" required />
        </div>
        <div>
          <label className="label" htmlFor="password">Password</label>
          <input className="input" id="password" name="password" type="password" autoComplete="current-password" required />
        </div>
        {state?.error && <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{state.error}</p>}
        <SubmitButton className="btn btn-primary w-full py-3" pendingText="Logging in…">Log in</SubmitButton>
      </form>
      <p className="mt-6 text-center text-sm text-slate-500">
        New here? <Link href="/register" className="font-semibold text-brand-600 hover:underline">Create a business account</Link>
      </p>
    </>
  );
}
