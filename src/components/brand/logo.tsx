import Image from "next/image";
import { cn } from "@/lib/utils";

/** The house-and-leaves mark beside the name, set like the shop sign. `tagline` adds the sign's second line.
 *  On dark backgrounds the mark sits on a white tile so its green roof doesn't disappear. */
export function Logo({ tone = "dark", tagline = false, className }: { tone?: "dark" | "light"; tagline?: boolean; className?: string }) {
  const light = tone === "light";
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <span className={cn("grid shrink-0 place-items-center", tagline ? "size-12 sm:size-14" : "size-10", light && "rounded-lg bg-white p-1")}>
        <Image src="/images/mark-green.png" alt="" width={112} height={112} className="size-full object-contain" />
      </span>
      <span className="flex flex-col">
        <span className={cn("font-heading leading-none font-extrabold tracking-tight uppercase", tagline ? "text-[1.45rem] sm:text-[1.9rem]" : "text-xl", light ? "text-white" : "text-brand")}>
          IDGM Universal <span className={light ? "text-gold" : undefined}>Ltd.</span>
        </span>
        {tagline ? (
          <span className={cn("mt-1 hidden text-[11.5px] leading-tight font-medium italic sm:block", light ? "text-white/80" : "text-ink/80")}>
            Delivering Excellence in Wholesale Food Stuff &amp; Kitchen Solutions.
          </span>
        ) : null}
      </span>
    </span>
  );
}
