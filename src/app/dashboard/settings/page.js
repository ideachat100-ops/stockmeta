import { requireBusiness } from "@/lib/auth";
import SettingsForm from "./SettingsForm";
import { saveProfile, changePassword } from "./actions";

export const metadata = { title: "Business Profile" };

export default async function SettingsPage() {
  const business = await requireBusiness();
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-2xl font-bold">Business profile</h1>
      <p className="mb-6 text-sm text-slate-500">These details appear on your storefront, invoices and shipping labels.</p>
      <SettingsForm business={business} action={saveProfile} passwordAction={changePassword} />
    </div>
  );
}
