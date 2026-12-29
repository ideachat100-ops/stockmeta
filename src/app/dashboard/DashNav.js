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
  Menu,
  X,
  LogOut,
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
  const quick = [
    { href: "/dashboard", label: "Home", icon: LayoutDashboard, exact: true },
    ...(enabled.online !== false ? [{ href: "/dashboard/orders", label: "Orders", icon: ShoppingBag }] : []),
    ...(enabled.local !== false ? [{ href: "/dashboard/local", label: "Local", icon: Warehouse, exact: true }] : []),
    ...(enabled.projects !== false ? [{ href: "/dashboard/projects", label: "Projects", icon: FolderKanban, exact: true }] : []),
    { href: "/dashboard/settings", label: "Settings", icon: Settings },
  ];
  return (
    <nav className="no-print fixed inset-x-0 bottom-0 z-40 flex border-t border-slate-200/90 bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_-6px_rgba(15,23,42,0.08)] backdrop-blur-md lg:hidden">
      {quick.map((item) => {
        const Icon = item.icon;
        const active = isActive(pathname, item);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`relative flex flex-1 flex-col items-center gap-0.5 py-2.5 text-[11px] font-semibold transition ${
              active ? "text-slate-900" : "text-slate-400 hover:text-slate-600"
            }`}
          >
            <Icon size={20} strokeWidth={active ? 2.4 : 1.9} />
            {item.label}
            {item.href === "/dashboard/orders" && pendingCount > 0 && (
              <span className="absolute right-[24%] top-1.5 rounded-full bg-amber-400 px-1.5 text-[10px] font-bold text-amber-950">
                {pendingCount}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}

export function MobileMenuButton({ businessName, pendingCount = 0, enabled, logoutAction }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="btn btn-outline btn-sm px-2.5"
        aria-label="Open menu"
      >
        <Menu size={18} />
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex bg-black/40 backdrop-blur-xs lg:hidden" onClick={() => setOpen(false)}>
          <div
            className="flex h-full w-72 max-w-[85vw] flex-col bg-white p-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-extrabold text-slate-900">{businessName}</p>
                <p className="text-xs text-slate-400">StockMate Menu</p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X size={20} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto">
              <SideNav pendingCount={pendingCount} enabled={enabled} />
            </div>

            <div className="mt-3 border-t border-slate-100 pt-3">
              <form action={logoutAction}>
                <button className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-rose-600 hover:bg-rose-50">
                  <LogOut size={18} /> Log out
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
