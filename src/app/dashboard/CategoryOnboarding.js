"use client";

import { Shirt, Footprints, Gift, Sparkles, Smartphone, CakeSlice, UtensilsCrossed, ArrowRight } from "lucide-react";
import { CATEGORIES } from "@/lib/categories";
import { selectCategoryAction } from "./category-action";

const ICONS = { Shirt, Footprints, Gift, Sparkles, Smartphone, CakeSlice, UtensilsCrossed };

export default function CategoryOnboarding({ businessName }) {
  return (
    <div className="mx-auto max-w-4xl py-6">
      <div className="mb-6 text-center">
        <span className="inline-block rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
          Step 1 · Setup your store
        </span>
        <h1 className="mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl">
          Welcome, {businessName}! Choose your business category
        </h1>
        <p className="mt-1.5 text-sm text-slate-500">
          ඔබගේ ව්‍යාපාරයේ category එක තෝරන්න — එයට ගැළපෙන පරිදි Product options, Variants සහ Storefront සැකසෙනු ඇත.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {CATEGORIES.map((c) => {
          const Icon = ICONS[c.icon] || Shirt;
          return (
            <form key={c.id} action={selectCategoryAction}>
              <input type="hidden" name="category" value={c.id} />
              <button
                type="submit"
                className="card group flex h-full w-full flex-col items-start gap-3 p-5 text-left transition hover:border-indigo-500 hover:shadow-md"
              >
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-indigo-50 text-indigo-600 transition group-hover:bg-indigo-600 group-hover:text-white">
                  <Icon size={22} />
                </span>
                <div className="flex-1">
                  <p className="font-bold text-slate-900">{c.name}</p>
                  <p className="text-xs font-medium text-indigo-700">{c.si}</p>
                  <p className="mt-1.5 text-xs text-slate-500">{c.description}</p>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600">
                  Select <ArrowRight size={13} />
                </span>
              </button>
            </form>
          );
        })}
      </div>
    </div>
  );
}
