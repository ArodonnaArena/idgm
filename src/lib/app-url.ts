/**
 * Turns an address typed into a setting into a clean origin such as "https://www.idgmuniversal.com.ng":
 * trims spaces and quotes, adds https:// when it's missing, drops any path or trailing slash.
 * Returns null for anything that still isn't a web address, so one mistyped setting can't break the site.
 */
export function toOrigin(raw: string | undefined | null): string | null {
  const v = raw?.trim().replace(/^["']|["']$/g, "").trim();
  if (!v) return null;
  try {
    const url = new URL(/^https?:\/\//i.test(v) ? v : `https://${v}`);
    return url.protocol === "http:" || url.protocol === "https:" ? url.origin : null;
  } catch {
    return null;
  }
}

/**
 * The site's public address, without a trailing slash. NEXT_PUBLIC_APP_URL wins; otherwise Vercel supplies the
 * project's production domain (a custom domain once one is added), and local development uses localhost.
 */
export const appUrl = toOrigin(process.env.NEXT_PUBLIC_APP_URL) ?? toOrigin(process.env.VERCEL_PROJECT_PRODUCTION_URL) ?? "http://localhost:3100";
