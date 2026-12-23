import { Badge } from "@/components/ui/badge";
import { statusLabel, type OrderStatus } from "@/lib/order-status";
import { cn } from "@/lib/utils";

const tones = {
  green: "bg-success/12 text-success",
  gold: "bg-accent text-accent-foreground",
  red: "bg-destructive/10 text-destructive",
  grey: "bg-muted text-muted-foreground",
  ink: "bg-ink text-white",
} as const;

export function Tone({ tone, children }: { tone: keyof typeof tones; children: React.ReactNode }) {
  return <Badge className={cn("border-transparent font-semibold", tones[tone])}>{children}</Badge>;
}

const orderTone = { AWAITING_PAYMENT: "gold", PAID: "ink", SHIPPED: "green", DELIVERED: "grey", CANCELLED: "red" } as const;
export function OrderBadge({ status, method }: { status: OrderStatus; method?: "DELIVERY" | "PICKUP" }) {
  return <Tone tone={orderTone[status]}>{statusLabel(status, method)}</Tone>;
}

/** A Paystack payment left PENDING means the customer opened the payment page and never finished. Nothing to act on. */
export function PaymentBadge({ state, provider }: { state: "PENDING" | "SUCCESS" | "FAILED" | "REJECTED" | "REFUNDED"; provider: "PAYSTACK" | "BANK_TRANSFER" }) {
  if (state === "PENDING") return provider === "PAYSTACK" ? <Tone tone="grey">Not completed</Tone> : <Tone tone="gold">Check this</Tone>;
  const map = { SUCCESS: ["green", "Paid"], FAILED: ["grey", "Failed"], REJECTED: ["red", "Rejected"], REFUNDED: ["red", "Refunded"] } as const;
  return <Tone tone={map[state][0]}>{map[state][1]}</Tone>;
}

export function ProductBadge({ status }: { status: "DRAFT" | "ACTIVE" | "ARCHIVED" }) {
  const map = { DRAFT: ["grey", "Draft"], ACTIVE: ["green", "On sale"], ARCHIVED: ["red", "Archived"] } as const;
  return <Tone tone={map[status][0]}>{map[status][1]}</Tone>;
}

export const propertyStatusLabel = { DRAFT: "Draft", AVAILABLE: "Available", UNDER_OFFER: "Under offer", CLOSED: "Sold or let" } as const;
export function PropertyBadge({ status }: { status: keyof typeof propertyStatusLabel }) {
  const tone = { DRAFT: "grey", AVAILABLE: "green", UNDER_OFFER: "gold", CLOSED: "red" } as const;
  return <Tone tone={tone[status]}>{propertyStatusLabel[status]}</Tone>;
}

export function RoleBadge({ role }: { role: "CUSTOMER" | "STAFF" | "ADMIN" }) {
  const map = { CUSTOMER: ["grey", "Customer"], STAFF: ["green", "Shop manager"], ADMIN: ["ink", "Admin"] } as const;
  return <Tone tone={map[role][0]}>{map[role][1]}</Tone>;
}
