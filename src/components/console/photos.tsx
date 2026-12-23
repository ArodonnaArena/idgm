"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { ArrowLeftIcon, ImagePlusIcon, Loader2Icon, XIcon } from "lucide-react";
import { toast } from "sonner";
import { requestPhotoUpload } from "@/lib/actions/admin-catalog";
import { uploadFile } from "@/lib/upload-client";

/**
 * Redraws a photo before it is uploaded. Phone photos carry hidden details, often the GPS position where
 * they were taken, which would give away a private property's location. Redrawing keeps only the picture.
 * It also turns it the right way up and makes very large photos smaller.
 */
async function cleanPhoto(file: File): Promise<File> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, 2400 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const type = file.type === "image/png" ? "image/png" : "image/jpeg";
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, type, 0.86));
  if (!blob) throw new Error("This photo couldn't be read.");
  return new File([blob], file.name.replace(/\.[^.]+$/, "") + (type === "image/png" ? ".png" : ".jpg"), { type });
}

/** `value` is what gets saved (an address or a new upload's key); `preview` is what is shown. */
export type Photo = { value: string; preview: string };

export function Photos({ kind, photos, onChange, max, onBusy }: { kind: "product" | "property"; photos: Photo[]; onChange: (fn: (p: Photo[]) => Photo[]) => void; max: number; onBusy: (busy: boolean) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(0);
  const pick = async (files: FileList | null) => {
    const list = [...(files ?? [])].slice(0, max - photos.length);
    if (files && files.length > list.length) toast.info(`You can have up to ${max} photos.`);
    setBusy(list.length);
    onBusy(true);
    for (const original of list) {
      const file = await cleanPhoto(original).catch(() => null);
      if (!file) {
        toast.error(`${original.name}: this photo couldn't be read. Try a JPG or PNG.`);
        setBusy((n) => n - 1);
        continue;
      }
      const r = await uploadFile((f) => requestPhotoUpload(kind, f), file).catch(() => ({ ok: false as const, error: "The upload didn't go through." }));
      if (r.ok) onChange((p) => [...p, { value: r.key, preview: URL.createObjectURL(file) }]);
      else toast.error(`${file.name}: ${r.error}`);
      setBusy((n) => n - 1);
    }
    onBusy(false);
    if (input.current) input.current.value = "";
  };
  return (
    <div>
      <p className="text-sm font-medium">Photos</p>
      <p className="text-xs text-muted-foreground">The first one is the main photo. JPG, PNG or WebP, up to 5 MB each.</p>
      <ul className="mt-2 flex flex-wrap gap-3">
        {photos.map((p, i) => (
          <li key={p.value} className="relative size-28 overflow-hidden rounded-lg border bg-muted">
            <Image src={p.preview} alt={`Photo ${i + 1}`} fill unoptimized sizes="112px" className="object-cover" />
            <button type="button" onClick={() => onChange((l) => l.filter((x) => x.value !== p.value))} aria-label={`Remove photo ${i + 1}`} className="absolute top-1 right-1 grid size-7 place-items-center rounded-md bg-white/95 hover:bg-white"><XIcon className="size-4" /></button>
            {i ? <button type="button" onClick={() => onChange((l) => { const n = [...l]; [n[i - 1], n[i]] = [n[i], n[i - 1]]; return n; })} aria-label={`Move photo ${i + 1} earlier`} className="absolute bottom-1 left-1 grid size-7 place-items-center rounded-md bg-white/95 hover:bg-white"><ArrowLeftIcon className="size-4" /></button> : null}
          </li>
        ))}
        {photos.length < max ? (
          <li>
            <label className="grid size-28 cursor-pointer place-items-center rounded-lg border border-dashed border-input text-center text-sm text-muted-foreground hover:bg-muted has-focus-visible:ring-3 has-focus-visible:ring-ring/40">
              <span>{busy ? <Loader2Icon className="mx-auto mb-1 size-5 animate-spin" /> : <ImagePlusIcon className="mx-auto mb-1 size-5" />}{busy ? "Uploading" : "Add photos"}</span>
              <input ref={input} type="file" multiple accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={busy > 0} onChange={(e) => void pick(e.target.files)} />
            </label>
          </li>
        ) : null}
      </ul>
    </div>
  );
}
