"use client";

import Image from "next/image";
import { useState } from "react";
import { cn } from "@/lib/utils";

/** One large photo with the rest as buttons below it. */
export function Gallery({ images, name, shape = "aspect-square" }: { images: string[]; name: string; shape?: string }) {
  const [at, setAt] = useState(0);
  const src = images[at] ?? images[0];
  return (
    <div>
      <div className={cn("relative overflow-hidden rounded-lg bg-muted", shape)}>
        <Image src={src} alt={images.length > 1 ? `${name}, photo ${at + 1} of ${images.length}` : name} fill priority sizes="(min-width: 1024px) 640px, 100vw" className="object-cover" />
      </div>
      {images.length > 1 ? (
        <div className="mt-3 flex gap-3 overflow-x-auto p-0.5">
          {images.map((u, i) => (
            <button key={u} type="button" onClick={() => setAt(i)} aria-label={`Show photo ${i + 1}`} aria-current={i === at} className={cn("relative size-18 shrink-0 overflow-hidden rounded-md ring-2", i === at ? "ring-primary" : "ring-transparent hover:ring-border")}>
              <Image src={u} alt="" fill sizes="72px" className="object-cover" />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
