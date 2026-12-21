"use client";

import { useState, useTransition } from "react";
import { Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type Result = { ok: true; message?: string } | { ok: false; error: string };

type Props = {
  /** A server action, usually bound to its target: approveTransfer.bind(null, id). */
  action: (reason?: string) => Promise<Result>;
  children: React.ReactNode;
  variant?: "default" | "outline" | "destructive" | "secondary" | "ghost";
  size?: "default" | "sm" | "xs";
  className?: string;
  /** Ask before running. With `reasonLabel`, a reason is required and passed to the action. */
  confirm?: { title: string; body?: React.ReactNode; confirmLabel?: string; reasonLabel?: string; destructive?: boolean };
};

export function ActionButton({ action, children, variant = "outline", size = "sm", className, confirm }: Props) {
  const [pending, start] = useTransition();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");

  const run = (why?: string) =>
    start(async () => {
      const res = await action(why);
      if (res.ok) {
        toast.success(res.message ?? "Done.");
        setOpen(false);
        setReason("");
      } else toast.error(res.error);
    });

  if (!confirm) {
    return (
      <Button variant={variant} size={size} className={className} disabled={pending} onClick={() => run()}>
        {pending ? <Loader2Icon className="animate-spin" /> : null}
        {children}
      </Button>
    );
  }

  return (
    <>
      <Button variant={variant} size={size} className={className} disabled={pending} onClick={() => setOpen(true)}>
        {children}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              run(confirm.reasonLabel ? reason : undefined);
            }}
            className="grid gap-4"
          >
            <DialogHeader>
              <DialogTitle>{confirm.title}</DialogTitle>
              {confirm.body ? <DialogDescription>{confirm.body}</DialogDescription> : null}
            </DialogHeader>
            {confirm.reasonLabel ? (
              <div className="grid gap-2">
                <Label htmlFor="action-reason">{confirm.reasonLabel}</Label>
                <Textarea id="action-reason" value={reason} onChange={(e) => setReason(e.target.value)} rows={3} required minLength={3} maxLength={500} autoFocus />
              </div>
            ) : null}
            <DialogFooter>
              <DialogClose render={<Button type="button" variant="outline" />}>Cancel</DialogClose>
              <Button type="submit" variant={confirm.destructive ? "destructive" : "default"} disabled={pending}>
                {pending ? <Loader2Icon className="animate-spin" /> : null}
                {confirm.confirmLabel ?? "Confirm"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
