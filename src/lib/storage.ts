import "server-only";
import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { mkdir, stat, unlink } from "node:fs/promises";
import path from "node:path";

/* ───────────── File storage ─────────────
 * Production: Supabase Storage. Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY, then run
 *   npm run storage:setup   (creates the two buckets with size and type limits).
 * Development without Supabase: files go to ./.uploads and are served by /api/uploads.
 *
 * Browsers upload straight to storage with a short-lived signed URL, so files never pass through our
 * server (Vercel limits request bodies to about 4.5 MB). We check the result before using it. */

export const BUCKETS = { public: "idgm-public", private: "idgm-private" } as const;

const images = ["image/jpeg", "image/png", "image/webp"];
export const UPLOAD_RULES = {
  product: { private: false, maxBytes: 5 * 1024 * 1024, types: images },
  property: { private: false, maxBytes: 5 * 1024 * 1024, types: images },
  receipt: { private: true, maxBytes: 5 * 1024 * 1024, types: [...images, "application/pdf"] },
} as const;
export type UploadKind = keyof typeof UPLOAD_RULES;

const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "application/pdf": "pdf" };

const supabaseUrl = () => process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "");
const serviceKey = () => process.env.SUPABASE_SERVICE_ROLE_KEY;

export function storageMode(): "supabase" | "local" | "off" {
  if (supabaseUrl() && serviceKey()) return "supabase";
  // Vercel's file system is temporary, so local storage is for development only.
  return process.env.NODE_ENV === "production" ? "off" : "local";
}

export const LOCAL_DIR = path.join(process.cwd(), ".uploads");

/** Keys look like  product/<ownerId>/<uuid>.png  — the kind and owner are part of the name. */
export function newKey(kind: UploadKind, ownerId: string, type: string) {
  return `${kind}/${ownerId}/${randomUUID()}.${EXT[type] ?? "bin"}`;
}

const KEY_RE = /^(product|property|receipt)\/([A-Za-z0-9_-]+)\/[0-9a-f-]{36}\.[a-z0-9]{2,5}$/;
export function parseKey(key: string): { kind: UploadKind; ownerId: string } | null {
  const m = KEY_RE.exec(key);
  return m ? { kind: m[1] as UploadKind, ownerId: m[2] } : null;
}

const bucketFor = (kind: UploadKind) => (UPLOAD_RULES[kind].private ? BUCKETS.private : BUCKETS.public);

/** The address to show a public file. Private files (receipts) have none — see signedDownloadUrl. */
export function publicUrl(key: string) {
  if (storageMode() === "supabase") return `${supabaseUrl()}/storage/v1/object/public/${BUCKETS.public}/${key}`;
  return `/api/uploads/${key}`;
}

async function supabase(pathname: string, init: RequestInit = {}) {
  const res = await fetch(`${supabaseUrl()}/storage/v1${pathname}`, {
    ...init,
    headers: { Authorization: `Bearer ${serviceKey()}`, apikey: serviceKey()!, ...(init.body && typeof init.body === "string" ? { "Content-Type": "application/json" } : {}), ...init.headers },
    signal: AbortSignal.timeout(15_000),
  });
  return res;
}

/* ───────────── Local signed tickets (development) ───────────── */

const secret = () => process.env.BETTER_AUTH_SECRET ?? "dev-only-secret";
const sign = (payload: string) => createHmac("sha256", secret()).update(`upload:${payload}`).digest("base64url");

export function localTicket(key: string, type: string, maxBytes: number) {
  const exp = Date.now() + 10 * 60 * 1000;
  const payload = `${key}|${type}|${maxBytes}|${exp}`;
  return `${Buffer.from(payload).toString("base64url")}.${sign(payload)}`;
}

export function readLocalTicket(token: string): { key: string; type: string; maxBytes: number } | null {
  const [p, mac] = token.split(".");
  if (!p || !mac) return null;
  const payload = Buffer.from(p, "base64url").toString();
  const expected = Buffer.from(sign(payload));
  const got = Buffer.from(mac);
  if (expected.length !== got.length || !timingSafeEqual(expected, got)) return null;
  const [key, type, max, exp] = payload.split("|");
  if (Number(exp) < Date.now()) return null;
  return { key, type, maxBytes: Number(max) };
}

/* ───────────── Operations ───────────── */

export type UploadTarget = { method: "PUT"; url: string; headers: Record<string, string> };

/** Where the browser should send the file. */
export async function uploadTarget(key: string, type: string, maxBytes: number): Promise<UploadTarget> {
  const mode = storageMode();
  if (mode === "off") throw new Error("File uploads aren't set up yet. Connect Supabase Storage first (see the README).");
  if (mode === "local") {
    return { method: "PUT", url: `/api/uploads/${key}?token=${encodeURIComponent(localTicket(key, type, maxBytes))}`, headers: { "Content-Type": type } };
  }
  const kind = parseKey(key)!.kind;
  const res = await supabase(`/object/upload/sign/${bucketFor(kind)}/${key}`, { method: "POST", body: "{}" });
  if (!res.ok) throw new Error("Couldn't prepare the upload. Please try again.");
  const { url } = (await res.json()) as { url: string };
  return { method: "PUT", url: `${supabaseUrl()}/storage/v1${url}`, headers: { "Content-Type": type, "x-upsert": "false" } };
}

/** Size and type of a stored file, or null if it isn't there. */
export async function objectInfo(key: string): Promise<{ size: number; type: string | null } | null> {
  const kind = parseKey(key)?.kind;
  if (!kind) return null;
  if (storageMode() === "local") {
    try {
      const s = await stat(path.join(LOCAL_DIR, key));
      return { size: s.size, type: null };
    } catch {
      return null;
    }
  }
  const res = await supabase(`/object/info/${bucketFor(kind)}/${key}`);
  if (!res.ok) return null;
  const info = (await res.json()) as { size?: number; content_type?: string; metadata?: { size?: number; mimetype?: string } };
  return { size: info.size ?? info.metadata?.size ?? 0, type: info.content_type ?? info.metadata?.mimetype ?? null };
}

export async function deleteObject(key: string) {
  const kind = parseKey(key)?.kind;
  if (!kind) return;
  try {
    if (storageMode() === "local") await unlink(path.join(LOCAL_DIR, key));
    else await supabase(`/object/${bucketFor(kind)}`, { method: "DELETE", body: JSON.stringify({ prefixes: [key] }) });
  } catch {
    /* already gone */
  }
}

/** A link to a private file (a payment receipt) that works for a few minutes. */
export async function signedDownloadUrl(key: string): Promise<string | null> {
  if (storageMode() === "local") return `/api/uploads/${key}`;
  const res = await supabase(`/object/sign/${BUCKETS.private}/${key}`, { method: "POST", body: JSON.stringify({ expiresIn: 300 }) });
  if (!res.ok) return null;
  const { signedURL } = (await res.json()) as { signedURL: string };
  return `${supabaseUrl()}/storage/v1${signedURL}`;
}

/** Turns one of our public URLs back into its key (to tidy up replaced files). */
export function keyFromUrl(url: string | null | undefined) {
  if (!url) return null;
  const local = "/api/uploads/";
  const remote = `${supabaseUrl() ?? "\u0000"}/storage/v1/object/public/${BUCKETS.public}/`;
  const key = url.startsWith(local) ? url.slice(local.length) : url.startsWith(remote) ? url.slice(remote.length) : null;
  return key && parseKey(key) ? key : null;
}

export async function ensureLocalDir(dir: string) {
  await mkdir(dir, { recursive: true });
}
