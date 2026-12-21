"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { CheckCircle2Icon, EyeIcon, EyeOffIcon, Loader2Icon, MailCheckIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authClient } from "@/lib/auth-client";

export function ForgotPasswordForm() {
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (sentTo) {
    return (
      <div role="status">
        <MailCheckIcon className="size-10 text-primary" />
        <h1 className="mt-4 text-3xl font-bold">Check your email</h1>
        <p className="mt-2 text-muted-foreground">
          If <strong className="text-foreground">{sentTo}</strong> has an account, we&apos;ve sent a link to reset the password. It works for one hour.
        </p>
        <p className="mt-6 text-sm text-muted-foreground">
          No email after a few minutes? Check your spam folder, or{" "}
          <button type="button" className="font-medium text-primary hover:underline" onClick={() => setSentTo(null)}>
            try again
          </button>
          .
        </p>
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-3xl font-bold">Forgot your password?</h1>
      <p className="mt-2 text-muted-foreground">Enter your email and we&apos;ll send you a link to choose a new one.</p>
      <form
        className="mt-8 space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          const email = String(new FormData(e.currentTarget).get("email") ?? "").trim();
          setPending(true);
          setError(null);
          const { error } = await authClient.requestPasswordReset({ email, redirectTo: "/reset-password" });
          setPending(false);
          // The same message whether or not the address has an account, so it can't be used to look people up.
          if (error && error.status === 429) setError("Too many attempts. Please wait a minute and try again.");
          else setSentTo(email);
        }}
      >
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input id="email" name="email" type="email" autoComplete="email" required className="h-11" />
        </div>
        {error ? (
          <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {error}
          </p>
        ) : null}
        <Button type="submit" className="h-11 w-full text-base" disabled={pending}>
          {pending ? <Loader2Icon className="animate-spin" /> : null} Send reset link
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        Remembered it?{" "}
        <Link href="/login" className="font-medium text-primary hover:underline">
          Log in
        </Link>
      </p>
    </div>
  );
}

export function ResetPasswordForm() {
  const params = useSearchParams();
  const router = useRouter();
  const token = params.get("token");
  const linkError = params.get("error");
  const [show, setShow] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  if (!token || linkError) {
    return (
      <div>
        <h1 className="text-3xl font-bold">This link has expired</h1>
        <p className="mt-2 text-muted-foreground">Reset links work once, for one hour. Ask for a new one and use it straight away.</p>
        <Button className="mt-8 h-11 w-full text-base" render={<Link href="/forgot-password" />}>
          Send a new link
        </Button>
      </div>
    );
  }

  if (done) {
    return (
      <div role="status">
        <CheckCircle2Icon className="size-10 text-success" />
        <h1 className="mt-4 text-3xl font-bold">Password changed</h1>
        <p className="mt-2 text-muted-foreground">You&apos;ve been signed out on other devices. Log in with your new password.</p>
        <Button className="mt-8 h-11 w-full text-base" onClick={() => router.push("/login")}>
          Log in
        </Button>
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-3xl font-bold">Choose a new password</h1>
      <p className="mt-2 text-muted-foreground">Use at least 8 characters. A short phrase is easy to remember and hard to guess.</p>
      <form
        className="mt-8 space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          const password = String(f.get("password") ?? "");
          if (password !== String(f.get("confirm") ?? "")) return setError("The two passwords don't match.");
          setPending(true);
          setError(null);
          const { error } = await authClient.resetPassword({ newPassword: password, token });
          setPending(false);
          if (!error) return setDone(true);
          setError(
            error.code === "INVALID_TOKEN"
              ? "This link has expired or was already used. Ask for a new one."
              : error.code === "PASSWORD_TOO_SHORT"
                ? "Use at least 8 characters."
                : (error.message ?? "Something went wrong. Please try again."),
          );
        }}
      >
        <div className="space-y-2">
          <Label htmlFor="password">New password</Label>
          <div className="relative">
            <Input id="password" name="password" type={show ? "text" : "password"} autoComplete="new-password" required minLength={8} maxLength={128} className="h-11 pr-11" />
            <button
              type="button"
              onClick={() => setShow((s) => !s)}
              className="absolute top-1/2 right-1 grid size-9 -translate-y-1/2 place-items-center rounded-md text-muted-foreground hover:bg-muted"
              aria-label={show ? "Hide password" : "Show password"}
            >
              {show ? <EyeOffIcon className="size-4" /> : <EyeIcon className="size-4" />}
            </button>
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="confirm">Type it again</Label>
          <Input id="confirm" name="confirm" type={show ? "text" : "password"} autoComplete="new-password" required minLength={8} maxLength={128} className="h-11" />
        </div>
        {error ? (
          <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {error}
          </p>
        ) : null}
        <Button type="submit" className="h-11 w-full text-base" disabled={pending}>
          {pending ? <Loader2Icon className="animate-spin" /> : null} Save new password
        </Button>
      </form>
    </div>
  );
}
