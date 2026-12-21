"use client";

import type { UploadTarget } from "@/lib/storage";

type Ticket = { ok: true; key: string; target: UploadTarget } | { ok: false; error: string };
export type UploadResult = { ok: true; key: string } | { ok: false; error: string };

/** Uploads a file straight to storage, reporting progress from 0 to 1. Returns the stored file's key. */
export async function uploadFile(request: (file: { type: string; size: number }) => Promise<Ticket>, file: File, onProgress?: (p: number) => void): Promise<UploadResult> {
  const ticket = await request({ type: file.type, size: file.size });
  if (!ticket.ok) return ticket;
  return new Promise((resolve) => {
    const xhr = new XMLHttpRequest();
    xhr.open(ticket.target.method, ticket.target.url);
    for (const [k, v] of Object.entries(ticket.target.headers)) xhr.setRequestHeader(k, v);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress?.(e.loaded / e.total);
    xhr.onload = () =>
      resolve(
        xhr.status >= 200 && xhr.status < 300
          ? { ok: true, key: ticket.key }
          : { ok: false, error: xhr.status === 413 ? "That file is too big." : "The upload didn't go through. Please try again." },
      );
    xhr.onerror = () => resolve({ ok: false, error: "The upload stopped — check your connection and try again." });
    xhr.send(file);
  });
}
