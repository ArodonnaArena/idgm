"use client";

import { useEffect } from "react";
import { RotateCwIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Shown when part of a page fails to load. Details go to the log, never to the visitor. */
export function ErrorScreen({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => console.error(error), [error]);
  const digest = error instanceof Error && "digest" in error ? String(error.digest) : null;
  return (
    <div role="alert" className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center px-6 text-center">
      <h1 className="text-2xl font-bold">This page didn&apos;t load</h1>
      <p className="mt-2 text-muted-foreground">Something went wrong on our side. Try again, and if it keeps happening, let us know.</p>
      <Button className="mt-6" size="lg" onClick={retry}>
        <RotateCwIcon /> Try again
      </Button>
      {digest ? <p className="mt-4 text-xs text-muted-foreground">Error code: {digest}</p> : null}
    </div>
  );
}
