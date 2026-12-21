import type { Metadata } from "next";
import { PageHeader } from "@/components/console/console-shell";
import { SettingsForms } from "@/components/console/settings-forms";
import { paystackConfigured } from "@/lib/paystack";
import { requireRole } from "@/lib/session";
import { getBankDetails, getContact, getDelivery } from "@/lib/settings";

export const metadata: Metadata = { title: "Settings" };

export default async function AdminSettings() {
  await requireRole([], "/admin/settings");
  const [contact, bank, { settings: d, rates }] = await Promise.all([getContact(), getBankDetails(), getDelivery()]);
  const n = (kobo: number) => (kobo ? String(kobo / 100) : "");
  return (
    <div className="max-w-3xl">
      <PageHeader title="Settings" />
      <SettingsForms
        paystack={paystackConfigured()}
        emailOn={!!process.env.RESEND_API_KEY}
        contact={contact}
        bank={bank ?? { bankName: "", accountName: "", accountNumber: "" }}
        delivery={{ otherFee: String(d.otherFeeKobo / 100), otherEta: d.otherEta, includedKg: d.includedKg, extraKg: n(d.extraKgKobo), freeOver: n(d.freeOverKobo), pickup: d.pickup, pickupNote: d.pickupNote, rates: rates.map((r) => ({ state: r.state, fee: String(r.feeKobo / 100), eta: r.eta })) }}
      />
    </div>
  );
}
