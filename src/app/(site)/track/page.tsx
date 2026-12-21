import type { Metadata } from "next";
import { TrackForm } from "@/components/shop/track-form";

export const metadata: Metadata = { title: "Find my order" };

export default function TrackPage() {
  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <h1 className="text-4xl font-bold">Find my order</h1>
      <p className="mt-2 mb-7 text-muted-foreground">Your order number is in the email we sent you.</p>
      <TrackForm />
    </div>
  );
}
