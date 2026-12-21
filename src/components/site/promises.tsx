import { BadgeCheckIcon, CoinsIcon, HeadsetIcon, TruckIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/** The four promises from the reference design, in a row divided by gold rules. */
const promises = [
  { icon: BadgeCheckIcon, lines: ["Quality", "Products"], tone: "text-brand" },
  { icon: CoinsIcon, lines: ["Affordable", "Prices"], tone: "text-gold-deep" },
  { icon: TruckIcon, lines: ["Reliable", "Delivery"], tone: "text-brand" },
  { icon: HeadsetIcon, lines: ["Excellent", "Customer Service"], tone: "text-brand" },
];

export function Promises({ className }: { className?: string }) {
  return (
    <ul className={cn("grid grid-cols-2 gap-y-8 lg:grid-cols-4", className)}>
      {promises.map(({ icon: Icon, lines, tone }, i) => (
        <li key={lines.join(" ")} className={cn("flex items-center justify-center gap-3.5 px-3", i % 2 === 1 && "border-l-2 border-gold", i === 2 && "lg:border-l-2 lg:border-gold")}>
          <Icon className={cn("size-12 shrink-0 stroke-[1.75] sm:size-14", tone)} aria-hidden />
          <span className="font-heading text-xl leading-tight font-bold text-brand italic sm:text-2xl">
            {lines[0]}
            <br />
            {lines[1]}
          </span>
        </li>
      ))}
    </ul>
  );
}
