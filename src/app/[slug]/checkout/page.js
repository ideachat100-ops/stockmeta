import { notFound } from "next/navigation";
import { queryOne } from "@/lib/db";
import CheckoutForm from "./CheckoutForm";
import { placeOrderAction } from "../actions";

export const metadata = { title: "Checkout" };

export default async function CheckoutPage({ params }) {
  const { slug } = await params;
  const business = await queryOne(
    "SELECT id, name, slug, phone, delivery_fee, bank_name, bank_branch, bank_account_name, bank_account_no FROM businesses WHERE slug = ?",
    [slug]
  );
  if (!business) notFound();
  return <CheckoutForm business={business} action={placeOrderAction.bind(null, business.id)} />;
}
