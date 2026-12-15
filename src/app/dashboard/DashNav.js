"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Shirt, ShoppingBag, Truck, History, Settings, CreditCard } from "lucide-react";

const items = [
  { href: "/dashboard", label: "Dashboard", short: "Home", icon: LayoutDashboard, exact: true },
  { href: "/dashboard/products", label: "Products & Stock", short: "Stock", icon: Shirt },
  { href: "/dashboard/orders", label: "Orders", short: "Orders", icon: ShoppingBag },
  { href: "/dashboard/delivery", label: "Ready to Deliver", short: "Deliver", icon: Truck },
  { href: "/dashboard/history", label: "Order History", short: "History", icon: History },
  { href: "/dashboard/settings", label: "Business Profile", short: "Profile", icon: Settings },
  { href: "/dashboard/subscription", label: "Subscription", short: "Plan", icon: CreditCard },
];

function isActive(pathname, item) {
  return item.exact ? pathname === item.href : pathname.startsWith(item.href);
}

export function SideNav({ pendingCount = 0 }) {
  const pathname = usePathname();
  return (
    <nav className="space-y-1">
      {items.map((item) => {
        const Icon = item.icon;
        const active = isActive(pathname, item);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
              active ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            }`}
          >
            <Icon size={18} />
            <span className="flex-1">{item.label}</span>
            {item.href === "/dashboard/orders" && pendingCount > 0 && (
              <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${active ? "bg-white text-slate-900" : "bg-amber-400 text-amber-950"}`}>
                {pendingCount}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}

export function BottomNav({ pendingCount = 0 }) {
  const pathname = usePathname();
  return (
    <nav className="no-print fixed inset-x-0 bottom-0 z-40 flex overflow-x-auto border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
      {items.map((item) => {
        const Icon = item.icon;
        const active = isActive(pathname, item);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`relative flex min-w-14 flex-1 flex-col items-center gap-0.5 py-2 text-[10px] font-medium ${active ? "text-slate-900" : "text-slate-400"}`}
          >
            <Icon size={20} strokeWidth={active ? 2.4 : 2} />
            {item.short}
            {item.href === "/dashboard/orders" && pendingCount > 0 && (
              <span className="absolute right-[22%] top-1 rounded-full bg-amber-400 px-1.5 text-[10px] font-bold text-amber-950">{pendingCount}</span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
