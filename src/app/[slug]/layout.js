import Link from "next/link";
import { notFound } from "next/navigation";
import { Shirt, MessageCircle, Search } from "lucide-react";
import { db, plain } from "@/lib/db";
import { fileUrl, waLink } from "@/lib/utils";
import { StoreProvider, CartButton } from "./StoreContext";

export const dynamic = "force-dynamic";

export default async function StoreLayout({ children, params }) {
  const { slug } = await params;
  const business = plain(
    db
      .prepare("SELECT id, name, slug, tagline, logo, address, phone, whatsapp, delivery_fee FROM businesses WHERE slug = ?")
      .get(slug)
  );
  if (!business) notFound();

  return (
    <StoreProvider business={business}>
      <div className="flex min-h-screen flex-col bg-slate-50">
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
          <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
            <Link href={`/${business.slug}`} className="flex min-w-0 items-center gap-3">
              {business.logo ? (
                <img src={fileUrl(business.logo)} alt={business.name} className="h-10 w-10 shrink-0 rounded-xl object-cover ring-1 ring-slate-200" />
              ) : (
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-slate-900 text-white"><Shirt size={20} /></span>
              )}
              <div className="min-w-0">
                <p className="truncate text-base font-extrabold text-slate-900">{business.name}</p>
                {business.tagline && <p className="truncate text-xs text-slate-500">{business.tagline}</p>}
              </div>
            </Link>

            <div className="ml-auto flex items-center gap-2">
              <Link href="/track" className="btn btn-outline btn-sm hidden sm:inline-flex">
                <Search size={14} /> Track order
              </Link>
              {(business.whatsapp || business.phone) && (
                <a
                  href={waLink(business.whatsapp || business.phone, `Hi ${business.name}, I have a question about your T-shirts.`)}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-whatsapp btn-sm"
                  title="Chat on WhatsApp"
                >
                  <MessageCircle size={15} />
                  <span className="hidden sm:inline">WhatsApp</span>
                </a>
              )}
              <CartButton />
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:py-8">{children}</main>

        <footer className="border-t border-slate-200 bg-white py-6 text-center text-xs text-slate-500">
          <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 sm:flex-row">
            <p>
              <b>{business.name}</b>
              {business.phone ? ` · ${business.phone}` : ""}
              {business.address ? ` · ${business.address.replace(/\n/g, ", ")}` : ""}
            </p>
            <div className="flex items-center gap-4">
              <Link href="/track" className="hover:underline">Track order</Link>
              <Link href="/" className="text-slate-400 hover:underline">Powered by StockMate</Link>
            </div>
          </div>
        </footer>
      </div>
    </StoreProvider>
  );
}
