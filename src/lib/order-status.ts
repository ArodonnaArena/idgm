export type OrderStatus = "AWAITING_PAYMENT" | "PAID" | "SHIPPED" | "DELIVERED" | "CANCELLED";

/** The words customers and staff see for each stage. Collection orders read differently from deliveries. */
export function statusLabel(status: OrderStatus, method: "DELIVERY" | "PICKUP" = "DELIVERY") {
  const pickup = method === "PICKUP";
  return {
    AWAITING_PAYMENT: "Awaiting payment",
    PAID: "Paid, being prepared",
    SHIPPED: pickup ? "Ready to collect" : "On its way",
    DELIVERED: pickup ? "Collected" : "Delivered",
    CANCELLED: "Cancelled",
  }[status];
}
