import { cacheLife } from "next/cache";

// Reading the clock is only allowed inside a cached scope with Cache Components; the year is refreshed daily.
export async function CopyrightYear() {
  "use cache";
  cacheLife("days");
  return <>{new Date().getFullYear()}</>;
}
