"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import { Field, selectClass } from "@/components/console/fields";
import { Photos, type Photo } from "@/components/console/photos";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { saveProperty } from "@/lib/actions/admin-catalog";
import { stateLabel, states } from "@/lib/company";

type Input = Parameters<typeof saveProperty>[1];
type Initial = { title: string; description: string; listing: Input["listing"]; type: Input["type"]; status: Input["status"]; featured: boolean; price: string; rentPeriod: string; area: string; city: string; state: string; hideLocation: boolean; bedrooms: string; bathrooms: string; sizeSqm: string; features: string; images: string[] };

export function PropertyForm({ id, initial }: { id: string | null; initial: Initial }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [listing, setListing] = useState(initial.listing);
  const [type, setType] = useState(initial.type);
  const [hidden, setHidden] = useState(initial.hideLocation);
  const [photos, setPhotos] = useState<Photo[]>(initial.images.map((u) => ({ value: u, preview: u })));
  return (
    <form
      className="space-y-6"
      onSubmit={(e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const f = new FormData(form);
        const s = (k: string) => String(f.get(k) ?? "");
        setError(null);
        start(async () => {
          const r = await saveProperty(id, {
            title: s("title"), description: s("description"), listing, type, status: s("status") as Input["status"], featured: f.get("featured") === "on", price: s("price"), rentPeriod: (s("rentPeriod") || "year") as Input["rentPeriod"],
            area: s("area"), city: s("city"), state: s("state") as Input["state"], hideLocation: hidden, bedrooms: s("bedrooms"), bathrooms: s("bathrooms"), sizeSqm: s("sizeSqm"), features: s("features"), images: photos.map((p) => p.value),
          });
          if (!r.ok) return setError(r.error);
          toast.success(r.message);
          if (id) {
            // The new photos now have real addresses.
            setPhotos(r.images.map((u) => ({ value: u, preview: u })));
          } else {
            // Next.js keeps recent pages in memory, so clear this one for the next time it is opened.
            form.reset();
            setPhotos([]);
            router.replace(`/admin/properties/${r.id}`);
          }
        });
      }}
    >
      <Photos kind="property" photos={photos} onChange={setPhotos} max={20} onBusy={setUploading} />
      <Field label="Title" name="title" required minLength={5} maxLength={140} defaultValue={initial.title} placeholder="Four-bedroom duplex with parking" />
      <div className="grid gap-5 sm:grid-cols-3">
        <Field label="For" name="listing"><select id="listing" value={listing} onChange={(e) => setListing(e.target.value as Input["listing"])} className={selectClass}><option value="SALE">Sale</option><option value="RENT">Rent</option></select></Field>
        <Field label="Type" name="type"><select id="type" value={type} onChange={(e) => setType(e.target.value as Input["type"])} className={selectClass}><option value="HOUSE">House</option><option value="APARTMENT">Apartment</option><option value="LAND">Land</option><option value="COMMERCIAL">Commercial</option></select></Field>
        <Field label="Status" name="status"><select id="status" name="status" defaultValue={initial.status} className={selectClass}><option value="DRAFT">Draft (hidden)</option><option value="AVAILABLE">Available</option><option value="UNDER_OFFER">Under offer</option><option value="CLOSED">Sold or let (hidden)</option></select></Field>
        <Field label="Price (₦)" name="price" inputMode="numeric" defaultValue={initial.price} hint="Empty shows “Price on request”." />
        {listing === "RENT" ? <Field label="Rent is per" name="rentPeriod"><select id="rentPeriod" name="rentPeriod" defaultValue={initial.rentPeriod} className={selectClass}><option value="year">Year</option><option value="month">Month</option></select></Field> : null}
      </div>
      <div className="grid gap-5 sm:grid-cols-3">
        <Field label="Area" name="area" required defaultValue={initial.area} hint={hidden ? "Kept private: only the state is shown." : "Shown to everyone. Don't put the full address."} />
        <Field label="Town or city" name="city" required defaultValue={initial.city} />
        <Field label="State" name="state"><select id="state" name="state" required defaultValue={initial.state} className={selectClass}><option value="">Choose one</option>{states.map((s) => <option key={s} value={s}>{stateLabel(s)}</option>)}</select></Field>
        {type === "LAND" ? null : (
          <>
            <Field label="Bedrooms" name="bedrooms" type="number" min={0} defaultValue={initial.bedrooms} />
            <Field label="Bathrooms" name="bathrooms" type="number" min={0} defaultValue={initial.bathrooms} />
          </>
        )}
        <Field label="Size (m²)" name="sizeSqm" type="number" min={0} defaultValue={initial.sizeSqm} />
      </div>
      <label className="flex items-start gap-2">
        <input type="checkbox" checked={hidden} onChange={(e) => setHidden(e.target.checked)} className="mt-1 size-5 accent-primary" />
        <span>
          Keep the location private
          <span className="block text-sm text-muted-foreground">The website shows only the state. The area and town stay in the admin area, for you to share when someone books a viewing. Leave the place out of the title, description and photos too.</span>
        </span>
      </label>
      <Field label="Description" name="description"><Textarea id="description" name="description" rows={7} maxLength={8000} defaultValue={initial.description} /></Field>
      <Field label="Features, one per line" name="features"><Textarea id="features" name="features" rows={5} defaultValue={initial.features} placeholder={"Borehole\nFenced compound"} /></Field>
      <label className="flex items-center gap-2"><input type="checkbox" name="featured" defaultChecked={initial.featured} className="size-5 accent-primary" /> Show it first on the home page</label>
      {error ? <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-destructive">{error}</p> : null}
      <Button type="submit" size="lg" disabled={pending || uploading}>{pending ? <Loader2Icon className="animate-spin" /> : null} Save property</Button>
    </form>
  );
}
