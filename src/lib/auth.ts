import "server-only";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { db } from "@/lib/db";
import { emails, sendLater } from "@/lib/email";
import { appUrl, toOrigin } from "@/lib/app-url";

export const auth = betterAuth({
  appName: "IDGM Universal",
  baseURL: toOrigin(process.env.BETTER_AUTH_URL) ?? appUrl,
  secret: process.env.BETTER_AUTH_SECRET,
  // Only BETTER_AUTH_URL is trusted by default, so in development signing up or logging in from this
  // computer's network address (http://192.168.x.x:3100, e.g. a phone on the same Wi-Fi) failed with
  // "Invalid origin". In development only, a request's own origin is trusted when it's a private address.
  // The live site is unchanged.
  trustedOrigins: process.env.NODE_ENV === "development" ? (request) => [localDevOrigin(request)] : undefined,
  database: prismaAdapter(db, { provider: "postgresql" }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    autoSignIn: true,
    resetPasswordTokenExpiresIn: 60 * 60,
    // A reset signs out every other device, in case someone else had the old password.
    revokeSessionsOnPasswordReset: true,
    // Sent after the response, so response time never reveals whether an email address has an account.
    sendResetPassword: async ({ user, url }) => {
      sendLater(emails.passwordReset(user, url));
    },
  },
  user: {
    additionalFields: {
      // `input: false` means a visitor can never set these while signing up — only the server can.
      role: { type: "string", defaultValue: "CUSTOMER", input: false },
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 30,
    updateAge: 60 * 60 * 24,
    cookieCache: { enabled: true, maxAge: 5 * 60 },
  },
  // Counted in the database, because each server instance on Vercel has its own memory.
  rateLimit: { enabled: true, window: 60, max: 30, storage: "database" },
  plugins: [nextCookies()],
});

const PRIVATE_ORIGIN = /^http:\/\/(localhost|127\.0\.0\.1|192\.168\.\d{1,3}\.\d{1,3}|10\.\d{1,3}\.\d{1,3}\.\d{1,3})(:\d+)?$/;

/** The request's origin if it's this computer or another device on the local network, otherwise nothing. */
function localDevOrigin(request?: Request) {
  const origin = request?.headers.get("origin");
  return origin && PRIVATE_ORIGIN.test(origin) ? origin : null;
}
