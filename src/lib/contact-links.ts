/** Links people can tap to reach the company, built from the contact details in Admin → Settings. */
export const telHref = (phone: string) => `tel:${phone.replace(/[^\d+]/g, "")}`;

/** wa.me wants the full international number with no plus sign: 0803… becomes 234803… */
export function whatsappHref(number: string, text?: string) {
  const n = number.replace(/\D/g, "").replace(/^0/, "234");
  return `https://wa.me/${n}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}
