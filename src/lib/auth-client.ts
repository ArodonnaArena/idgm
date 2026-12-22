import { createAuthClient } from "better-auth/react";
import { appUrl } from "@/lib/app-url";

// In the browser, talk to the address the page was opened on (www, without www, or the vercel.app address).
// Passing it explicitly also stops the library reading BETTER_AUTH_URL-style settings, where a value without
// https:// would otherwise fail the whole build.
export const authClient = createAuthClient({ baseURL: typeof window === "undefined" ? appUrl : window.location.origin });

export const { signIn, signUp, signOut, useSession } = authClient;
