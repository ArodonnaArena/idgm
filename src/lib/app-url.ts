/**
 * The site's public address, without a trailing slash. NEXT_PUBLIC_APP_URL wins; otherwise Vercel supplies the
 * project's production domain (a custom domain once one is added), and local development uses localhost.
 */
export const appUrl = (
  process.env.NEXT_PUBLIC_APP_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3100")
).replace(/\/$/, "");
