import type { Metadata } from "next";
import { PasswordForm, ProfileForm } from "@/components/account/settings-forms";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Account settings", robots: { index: false } };

export default async function AccountSettings() {
  const user = await requireUser("/account/settings");
  return (
    <div className="mx-auto max-w-xl px-4 py-10">
      <h1 className="text-4xl font-bold">Account settings</h1>
      <p className="mt-1 mb-8 text-muted-foreground">{user.email}</p>
      <ProfileForm initial={{ name: user.name, phone: user.phone ?? "" }} />
      <h2 className="mt-12 mb-5 border-t pt-8 text-2xl font-bold">Password</h2>
      <PasswordForm />
    </div>
  );
}
