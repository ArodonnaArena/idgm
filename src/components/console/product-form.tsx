"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import { Field, selectClass } from "@/components/console/fields";
import { Photos, type Photo } from "@/components/console/photos";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { saveProduct } from "@/lib/actions/admin-catalog";

type Initial = {
  name: string; sku: string; unit: string; description: string; categoryId: string; price: string; salePrice: string; saleEndsAt: string;
  stock: number; lowStockAt: number; weightKg: number; status: "DRAFT" | "ACTIVE" | "ARCHIVED"; featured: boolean; images: string[];
};

export function ProductForm({ id, initial, categories }: { id: string | null; initial: Initial; categories: { id: string; name: string }[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  // The stock this form started from. Kept here, so a background refresh can't hide that someone bought one.
  const [stockWas, setStockWas] = useState(initial.stock);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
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
          const r = await saveProduct(id, {
            name: s("name"), sku: s("sku"), unit: s("unit"), description: s("description"), categoryId: s("categoryId"), price: s("price"), salePrice: s("salePrice"), saleEndsAt: s("saleEndsAt"),
            stock: s("stock"), lowStockAt: s("lowStockAt"), weightKg: s("weightKg"), status: s("status") as Initial["status"], featured: f.get("featured") === "on", images: photos.map((p) => p.value), stockWas: id ? stockWas : undefined,
          });
          if (!r.ok) return setError(r.error);
          toast.success(r.message);
          if (id) {
            // The new photos now have real addresses.
            setPhotos(r.images.map((u) => ({ value: u, preview: u })));
            setStockWas(r.stock);
          } else {
            // Next.js keeps recent pages in memory, so clear this one for the next time it is opened.
            form.reset();
            setPhotos([]);
            router.replace(`/admin/products/${r.id}`);
          }
        });
      }}
    >
      <Photos kind="product" photos={photos} onChange={setPhotos} max={8} onBusy={setUploading} />
      <Field label="Name" name="name" required minLength={2} maxLength={120} defaultValue={initial.name} />
      <div className="grid gap-5 sm:grid-cols-3">
        <Field label="Category" name="categoryId"><select id="categoryId" name="categoryId" required defaultValue={initial.categoryId} className={selectClass}><option value="">Choose one</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
        <Field label="Product code" name="sku" required defaultValue={initial.sku} placeholder="AGR-RICE-025" />
        <Field label="What one item is" name="unit" defaultValue={initial.unit} placeholder="25 kg bag" />
      </div>
      <Field label="Description" name="description"><Textarea id="description" name="description" rows={6} maxLength={5000} defaultValue={initial.description} /></Field>
      <div className="grid gap-5 sm:grid-cols-3">
        <Field label="Price (₦)" name="price" inputMode="decimal" required defaultValue={initial.price} />
        <Field label="Sale price (₦)" name="salePrice" inputMode="decimal" defaultValue={initial.salePrice} hint="Leave empty if it isn't on sale." />
        <Field label="Sale ends" name="saleEndsAt" type="date" defaultValue={initial.saleEndsAt} hint="Leave empty to keep it going." />
        <Field label="In stock" name="stock" type="number" min={0} required defaultValue={initial.stock} hint="Goes down when an order is paid." />
        <Field label="Warn me at" name="lowStockAt" type="number" min={0} required defaultValue={initial.lowStockAt} />
        <Field label="Weight of one (kg)" name="weightKg" type="number" min={0} step="any" required defaultValue={initial.weightKg} hint="Used for the delivery price." />
      </div>
      <fieldset className="rounded-xl border-2 border-primary/30 bg-primary/5 p-4">
        <legend className="px-1 font-semibold">Publish</legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {([
            ["ACTIVE", "Published", "On sale in the shop"],
            ["DRAFT", "Draft", "Hidden; only managers and admins see it"],
            ["ARCHIVED", "Archived", "Hidden; kept for old orders"],
          ] as const).map(([value, title, note]) => (
            <label key={value} className="flex cursor-pointer items-start gap-3 rounded-lg border bg-background p-3 has-[:checked]:border-primary has-[:checked]:ring-2 has-[:checked]:ring-primary/30">
              <input type="radio" name="status" value={value} defaultChecked={initial.status === value} className="mt-1 size-4 accent-primary" />
              <span><span className="block font-medium">{title}</span><span className="block text-sm text-muted-foreground">{note}</span></span>
            </label>
          ))}
        </div>
        <label className="mt-3 flex items-center gap-2"><input type="checkbox" name="featured" defaultChecked={initial.featured} className="size-5 accent-primary" /> Show it first on the home page</label>
        <p className="mt-2 text-sm text-muted-foreground">A published product with 0 in stock shows as sold out.</p>
      </fieldset>
      {error ? <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-destructive">{error}</p> : null}
      <Button type="submit" size="lg" disabled={pending || uploading}>{pending ? <Loader2Icon className="animate-spin" /> : null} Save product</Button>
    </form>
  );
}
