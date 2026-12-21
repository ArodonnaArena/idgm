"use client";

import { useState, useTransition } from "react";
import { Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { updateProfile } from "@/lib/actions/account";
import { authClient } from "@/lib/auth-client";

export function ProfileForm({ initial }: { initial: { name: string; phone: string } }) {
  const [pending, start] = useTransition();
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        start(async () => {
          const res = await updateProfile({
            name: String(f.get("name") ?? ""),
            phone: String(f.get("phone") ?? ""),
          });
          if (res.ok) toast.success("Details saved");
          else toast.error(res.error);
        });
      }}
    >
      <div className="space-y-2">
        <Label htmlFor="name">Full name</Label>
        <Input id="name" name="name" defaultValue={initial.name} required minLength={2} className="h-10" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="phone">Phone</Label>
        <Input id="phone" name="phone" type="tel" autoComplete="tel" defaultValue={initial.phone} className="h-10" />
      </div>
      <Button type="submit" disabled={pending} className="h-10 px-5">
        {pending ? <Loader2Icon className="animate-spin" /> : null} Save details
      </Button>
    </form>
  );
}

export function PasswordForm() {
  const [pending, setPending] = useState(false);
  return (
    <form
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const f = new FormData(form);
        const newPassword = String(f.get("new") ?? "");
        if (newPassword !== String(f.get("confirm") ?? "")) {
          toast.error("The new passwords don't match.");
          return;
        }
        setPending(true);
        const res = await authClient.changePassword({
          currentPassword: String(f.get("current") ?? ""),
          newPassword,
          revokeOtherSessions: true,
        });
        setPending(false);
        if (res.error) toast.error(res.error.status === 400 ? "Your current password is incorrect." : (res.error.message ?? "Couldn't change password."));
        else {
          toast.success("Password changed. Other devices have been logged out.");
          form.reset();
        }
      }}
    >
      <div className="space-y-2">
        <Label htmlFor="current">Current password</Label>
        <Input id="current" name="current" type="password" autoComplete="current-password" required className="h-10" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="new">New password</Label>
          <Input id="new" name="new" type="password" autoComplete="new-password" required minLength={8} className="h-10" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="confirm">Confirm new password</Label>
          <Input id="confirm" name="confirm" type="password" autoComplete="new-password" required minLength={8} className="h-10" />
        </div>
      </div>
      <Button type="submit" variant="outline" disabled={pending} className="h-10 px-5">
        {pending ? <Loader2Icon className="animate-spin" /> : null} Change password
      </Button>
    </form>
  );
}
