"use client";

import Link from "next/link";
import { useActionState } from "react";
import { registerAction } from "../actions";
import SubmitButton from "@/components/SubmitButton";
import { CATEGORIES } from "@/lib/categories";

export default function RegisterPage() {
  const [state, action] = useActionState(registerAction, null);
  return (
    <>
      <h1 className="text-2xl font-bold">Create your business</h1>
      <p className="mt-1 text-sm text-slate-500">Your public storefront link is created automatically.</p>
      <form action={action} className="mt-6 space-y-4">
        <div>
          <label className="label" htmlFor="name">Business / brand name</label>
          <input className="input" id="name" name="name" placeholder="e.g. Lanka Tees" required />
        </div>
        <div>
          <label className="label" htmlFor="category">Business category</label>
          <select className="input" id="category" name="category" defaultValue="">
            <option value="">Choose later after login</option>
            {CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>{c.name} ({c.si})</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="phone">Phone / WhatsApp</label>
          <input className="input" id="phone" name="phone" type="tel" placeholder="07X XXX XXXX" />
        </div>
        <div>
          <label className="label" htmlFor="email">Email</label>
          <input className="input" id="email" name="email" type="email" autoComplete="email" required />
        </div>
        <div>
          <label className="label" htmlFor="password">Password</label>
          <input className="input" id="password" name="password" type="password" minLength={8} autoComplete="new-password" required />
          <p className="mt-1 text-xs text-slate-400">At least 8 characters.</p>
        </div>
        {state?.error && <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{state.error}</p>}
        <SubmitButton className="btn btn-primary w-full py-3" pendingText="Creating…">Create account</SubmitButton>
      </form>
      <p className="mt-6 text-center text-sm text-slate-500">
        Already have an account? <Link href="/login" className="font-semibold text-brand-600 hover:underline">Log in</Link>
      </p>
    </>
  );
}
