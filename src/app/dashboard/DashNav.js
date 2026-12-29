"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Shirt,
  ShoppingBag,
  Truck,
  History,
  Settings,
  CreditCard,
  Warehouse,
  ClipboardList,
  FolderKanban,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
} from "lucide-react";

const SECTIONS = [
  {
    key: "main",
    title: null,
    items: [{ href: "/dashboard", label: "Dashboard", short: "Home", icon: LayoutDashboard, exact: true }],
  },
  {
    key: "online",
    title: "Online Stock",
    collapsible: true,
    items: [
      { href: "/dashboard/products", label: "Online Products", short: "Online", icon: Shirt },
      { href: "/dashboard/orders", label: "Orders", short: "Orders", icon: ShoppingBag },
      { href: "/dashboard/delivery", label: "Ready to Deliver", short: "Deliver", icon: Truck },
      { href: "/dashboard/history", label: "Order History", short: "History", icon: History },
    ],
  },
  {
    key: "local",
    title: "Local Stock",
    collapsible: true,
    items: [
      { href: "/dashboard/local", label: "Local Inventory", short: "Local", icon: Warehouse, exact: true },
      { href: "/dashboard/local/history", label: "Stock Log & Sales", short: "Log", icon: ClipboardList },
    ],
  },
  {
    key: "projects",
    title: "Projects & Ledger",
    collapsible: true,
    items: [
      { href: "/dashboard/projects", label: "Active Projects", short: "Projects", icon: FolderKanban, exact: true },
      { href: "/dashboard/projects/finished", label: "Finished Projects", short: "Done", icon: CheckCircle2 },
    ],
  },
  {
    key: "account",
    title: "Account",
    items: [
      { href: "/dashboard/settings", label: "Settings", short: "Settings", icon: Settings },
      { href: "/dashboard/subscription", label: "Subscription", short: "Plan", icon: CreditCard },
    ],
  },
];

function visibleSections(enabled) {
  return SECTIONS.filter((s) => enabled?.[s.key] !== false);
}

function isActive(pathname, item) {
  return item.exact ? pathname === item.href : pathname.startsWith(item.href);
}

export function SideNav({ pendingCount = 0, enabled = { online: true, local: true, projects: true } }) {
  const pathname = usePathname();
  const [openSections, setOpenSections] = useState({ online: true, local: true, projects: true });
  const sections = visibleSections(enabled);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("sm_nav_sections") || "{}");
      if (saved && typeof saved === "object") {
        setOpenSections((cur) => ({ ...cur, ...saved }));
      }
    } catch {
      // ignore
    }
  }, []);

  const toggle = (key) => {
    setOpenSections((cur) => {
      const next = { ...cur, [key]: !cur[key] };
      try {
        localStorage.setItem("sm_nav_sections", JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  return (
    <nav className="space-y-4 overflow-y-auto pr-1">
      {sections.map((sec) => {
        const hasActiveChild = sec.items.some((it) => isActive(pathname, it));
        const isOpen = !sec.collapsible || openSections[sec.key] !== false || hasActiveChild;

        return (
          <div key={sec.key} className="space-y-1">
            {sec.title && (
              sec.collapsible ? (
                <button
                  type="button"
                  onClick={() => toggle(sec.key)}
                  className="flex w-full items-center justify-between rounded-lg px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                >
                  <span className="flex items-center gap-2">
                    {sec.title}
                    {!isOpen && sec.key === "online" && pendingCount > 0 && (
                      <span className="rounded-full bg-amber-400 px-1.5 py-0.2 text-[10px] font-bold text-amber-950">
                        {pendingCount}
                      </span>
                    )}
                  </span>
                  {isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                </button>
              ) : (
                <p className="px-3 pb-0.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  {sec.title}
                </p>
              )
            )}
            {isOpen && sec.items.map((item) => {
              const Icon = item.icon;
              const active = isActive(pathname, item);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition ${
                    active ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  <Icon size={17} />
                  <span className="flex-1 truncate">{item.label}</span>
                  {item.href === "/dashboard/orders" && pendingCount > 0 && (
                    <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${active ? "bg-white text-slate-900" : "bg-amber-400 text-amber-950"}`}>
                      {pendingCount}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        );
      })}
    </nav>
  );
}

export function BottomNav({ pendingCount = 0, enabled = { online: true, local: true, projects: true } }) {
  const pathname = usePathname();
  const items = visibleSections(enabled).flatMap((s) => s.items);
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
            <Icon size={19} strokeWidth={active ? 2.4 : 2} />
            {item.short}
            {item.href === "/dashboard/orders" && pendingCount > 0 && (
              <span className="absolute right-[20%] top-1 rounded-full bg-amber-400 px-1.5 text-[10px] font-bold text-amber-950">{pendingCount}</span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
