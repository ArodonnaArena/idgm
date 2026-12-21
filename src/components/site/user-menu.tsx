import Link from "next/link";
import { UserIcon } from "lucide-react";
import { UserMenuClient } from "@/components/site/user-menu-client";
import { getCurrentUser } from "@/lib/session";

/** Reads the session, so it must be rendered inside <Suspense>. */
export async function UserMenu() {
  const user = await getCurrentUser();
  if (!user)
    return (
      <Link href="/login" className="inline-flex h-10 items-center gap-2 rounded-full px-2.5 text-[15px] font-semibold text-brand hover:bg-secondary">
        <UserIcon className="size-5" /> <span className="max-2xl:sr-only">Log in</span>
      </Link>
    );
  return <UserMenuClient user={{ name: user.name, email: user.email, staff: user.role !== "CUSTOMER" }} />;
}

export function UserMenuSkeleton() {
  return <div className="size-10 animate-pulse rounded-full bg-muted" aria-hidden />;
}
