import { requireBusiness } from "@/lib/auth";
import SettingsForm from "./SettingsForm";
import { saveProfile, changePassword } from "./actions";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  const business = await requireBusiness();
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-2xl font-bold">Settings</h1>
      <p className="mb-6 text-sm text-slate-500">Edit your business profile, manage your online store link, and turn sections on or off.</p>
      <SettingsForm business={business} action={saveProfile} passwordAction={changePassword} />
    </div>
  );
}
