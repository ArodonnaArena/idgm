import { cn } from "@/lib/utils";

/** A heading set in a green pill between two gold rules, as on the reference design. */
export function SectionTitle({ children, id, className }: { children: React.ReactNode; id?: string; className?: string }) {
  return (
    <div className={cn("flex items-center gap-4 sm:gap-6", className)}>
      <span className="h-0.5 flex-1 rounded-full bg-gold" aria-hidden />
      <h2 id={id} className="rounded-full bg-linear-to-b from-[#0a7a26] to-brand px-6 py-2 text-center font-heading text-2xl leading-tight font-bold text-white italic shadow-[0_8px_18px_-10px_rgb(0_0_0/0.6)] sm:px-9 sm:text-[2rem]">
        {children}
      </h2>
      <span className="h-0.5 flex-1 rounded-full bg-gold" aria-hidden />
    </div>
  );
}
