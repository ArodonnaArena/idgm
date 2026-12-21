"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { CheckIcon, CopyIcon, Loader2Icon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { payOrder, requestReceiptUpload, submitTransfer } from "@/lib/actions/checkout";
import { uploadFile } from "@/lib/upload-client";

/** Looks again every few seconds while Paystack confirms, for up to a minute. */
export function OrderRefresher() {
  const router = useRouter();
  useEffect(() => {
    let n = 0;
    const t = setInterval(() => (++n > 12 ? clearInterval(t) : router.refresh()), 5000);
    return () => clearInterval(t);
  }, [router]);
  return null;
}

function Copy({ text, label }: { text: string; label: string }) {
  const [done, setDone] = useState(false);
  return (
    <button type="button" className="grid size-9 place-items-center rounded-md hover:bg-muted" aria-label={done ? "Copied" : `Copy ${label}`} onClick={() => void navigator.clipboard?.writeText(text).then(() => { setDone(true); setTimeout(() => setDone(false), 2000); }, () => {})}>
      {done ? <CheckIcon className="size-4 text-success" /> : <CopyIcon className="size-4" />}
    </button>
  );
}

type Props = {
  number: string; orderKey: string | null; total: string; card: boolean; preferBank: boolean; rejected: string | null;
  bank: { bankName: string; accountName: string; accountNumber: string } | null;
};

export function PayPanel({ number, orderKey, total, card, bank, rejected, preferBank }: Props) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<number | null>(null);

  const cardPart = card ? (
    <section key="card" className="rounded-lg border p-6">
      <h2 className="text-xl font-bold">Pay online</h2>
      <p className="mt-1 text-muted-foreground">Card, bank or USSD, on Paystack&apos;s secure page.</p>
      <Button size="lg" variant={preferBank && bank ? "outline" : "default"} className="mt-4" disabled={pending} onClick={() => start(async () => { setError(null); const r = await payOrder(number, orderKey); if (r.ok) window.location.assign(r.url); else setError(r.error); })}>
        {pending ? <Loader2Icon className="animate-spin" /> : null} Pay {total}
      </Button>
    </section>
  ) : null;

  const bankPart = bank ? (
    <section key="bank" className="rounded-lg border p-6">
      <h2 className="text-xl font-bold">Pay by bank transfer</h2>
      {rejected ? <p role="alert" className="mt-3 rounded-lg bg-destructive/10 px-4 py-3 text-destructive">We couldn&apos;t confirm your last transfer: {rejected}</p> : null}
      <dl className="mt-4 grid grid-cols-[auto_1fr] items-center gap-x-6 gap-y-1">
        <dt className="text-muted-foreground">Amount</dt><dd className="text-lg font-bold">{total}</dd>
        <dt className="text-muted-foreground">Bank</dt><dd className="font-medium">{bank.bankName}</dd>
        <dt className="text-muted-foreground">Account number</dt><dd className="flex items-center gap-1 text-lg font-bold tabular-nums">{bank.accountNumber} <Copy text={bank.accountNumber} label="account number" /></dd>
        <dt className="text-muted-foreground">Account name</dt><dd className="font-medium">{bank.accountName}</dd>
        <dt className="text-muted-foreground">Description</dt><dd className="flex items-center gap-1 font-medium">{number} <Copy text={number} label="order number" /></dd>
      </dl>
      <form
        className="mt-6 space-y-4 border-t pt-5"
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          const file = f.get("receipt") as File | null;
          setError(null);
          start(async () => {
            let receipt: string | undefined;
            if (file?.size) {
              setProgress(0);
              const up = await uploadFile((info) => requestReceiptUpload(number, orderKey, info), file, setProgress);
              setProgress(null);
              if (!up.ok) return setError(up.error);
              receipt = up.key;
            }
            const res = await submitTransfer(number, orderKey, { senderName: String(f.get("senderName")), bankRef: String(f.get("bankRef")), receipt });
            if (!res.ok) setError(res.error);
          });
        }}
      >
        <h3 className="font-semibold">When you&apos;ve sent it, tell us</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2"><Label htmlFor="senderName">Name on your account</Label><Input id="senderName" name="senderName" required minLength={2} autoComplete="name" className="h-11" /></div>
          <div className="space-y-2"><Label htmlFor="bankRef">Transfer reference or session ID</Label><Input id="bankRef" name="bankRef" required minLength={4} autoComplete="off" className="h-11" /></div>
        </div>
        <div className="space-y-2"><Label htmlFor="receipt">Receipt (optional, photo or PDF, up to 5 MB)</Label><Input id="receipt" name="receipt" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" className="h-11 py-2" /></div>
        <Button type="submit" size="lg" variant={card && !preferBank ? "outline" : "default"} disabled={pending}>{pending ? <Loader2Icon className="animate-spin" /> : null} {progress !== null ? `Uploading ${Math.round(progress * 100)}%` : "I've sent the transfer"}</Button>
      </form>
    </section>
  ) : null;

  return (
    <div className="mt-8 space-y-4 print:hidden">
      {error ? <p role="alert" className="rounded-lg bg-destructive/10 px-4 py-3 text-destructive">{error}</p> : null}
      {preferBank ? [bankPart, cardPart] : [cardPart, bankPart]}
    </div>
  );
}
