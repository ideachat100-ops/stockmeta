import { notFound } from "next/navigation";
import { db, plain } from "@/lib/db";
import CheckoutForm from "./CheckoutForm";
import { placeOrderAction } from "../actions";

export const metadata = { title: "Checkout" };

export default async function CheckoutPage({ params }) {
  const { slug } = await params;
  const business = plain(
    db
      .prepare(
        "SELECT id, name, slug, phone, delivery_fee, bank_name, bank_branch, bank_account_name, bank_account_no FROM businesses WHERE slug = ?"
      )
      .get(slug)
  );
  if (!business) notFound();
  return <CheckoutForm business={business} action={placeOrderAction.bind(null, business.id)} />;
}
