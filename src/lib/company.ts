/** Facts about the company, from its CAC registration. Contact details are edited in Admin → Settings. */
export const company = {
  name: "IDGM Universal",
  legalName: "IDGM Universal Limited",
  rc: "8559613",
  registered: "17 June 2025",
  activities: "Agricultural products and kitchenware; real estate development, brokerage, leasing and facility management",
  directors: ["Makanjuola Bolanle", "Makanjuola Ebenezer"],
} as const;

export const states = [
  "Abia", "Adamawa", "Akwa Ibom", "Anambra", "Bauchi", "Bayelsa", "Benue", "Borno", "Cross River", "Delta", "Ebonyi", "Edo", "Ekiti", "Enugu",
  "FCT", "Gombe", "Imo", "Jigawa", "Kaduna", "Kano", "Katsina", "Kebbi", "Kogi", "Kwara", "Lagos", "Nasarawa", "Niger", "Ogun", "Ondo", "Osun",
  "Oyo", "Plateau", "Rivers", "Sokoto", "Taraba", "Yobe", "Zamfara",
] as const;
export const stateLabel = (s: string) => (s === "FCT" ? "FCT (Abuja)" : s);
