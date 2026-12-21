"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOutIcon, PackageIcon, SettingsIcon, StoreIcon } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { signOut } from "@/lib/auth-client";
import { initials } from "@/lib/format";

export function UserMenuClient({ user }: { user: { name: string; email: string; staff: boolean } }) {
  const router = useRouter();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="flex h-10 items-center gap-2 rounded-lg px-1.5 text-[15px] font-medium outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring" aria-label="Account menu">
        <Avatar className="size-8">
          <AvatarFallback className="bg-ink text-xs font-semibold text-white">{initials(user.name)}</AvatarFallback>
        </Avatar>
        <span className="hidden max-w-28 truncate sm:inline">{user.name.split(" ")[0]}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="flex flex-col gap-0.5">
            <span className="truncate font-semibold text-foreground">{user.name}</span>
            <span className="truncate text-xs font-normal">{user.email}</span>
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        {user.staff ? <DropdownMenuItem render={<Link href="/admin" />}><StoreIcon /> Manage the business</DropdownMenuItem> : null}
        <DropdownMenuItem render={<Link href="/account" />}><PackageIcon /> My orders</DropdownMenuItem>
        <DropdownMenuItem render={<Link href="/account/settings" />}><SettingsIcon /> Account settings</DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          onClick={async () => {
            await signOut();
            router.push("/");
            router.refresh();
          }}
        >
          <LogOutIcon /> Log out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
