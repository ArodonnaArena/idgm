import { createWriteStream } from "node:fs";
import { readFile, rename, unlink } from "node:fs/promises";
import path from "node:path";
import { Readable, Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import { getCurrentUser } from "@/lib/session";
import { ensureLocalDir, LOCAL_DIR, parseKey, readLocalTicket, storageMode, UPLOAD_RULES } from "@/lib/storage";

/* Local file storage for development (production uses Supabase Storage and this route answers 404). */

const TYPES: Record<string, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp", pdf: "application/pdf" };

const keyOf = async (params: Promise<{ key: string[] }>) => (await params).key.join("/");

export async function PUT(req: Request, { params }: RouteContext<"/api/uploads/[...key]">) {
  if (storageMode() !== "local") return new Response("Not found", { status: 404 });
  const key = await keyOf(params);
  const ticket = readLocalTicket(new URL(req.url).searchParams.get("token") ?? "");
  if (!ticket || ticket.key !== key || !parseKey(key)) return new Response("Upload link expired", { status: 403 });
  if (req.headers.get("content-type") !== ticket.type) return new Response("Wrong file type", { status: 415 });
  if (!req.body) return new Response("Empty file", { status: 400 });

  const file = path.join(LOCAL_DIR, key);
  const temp = `${file}.part`;
  await ensureLocalDir(path.dirname(file));
  let seen = 0;
  const limit = new Transform({
    transform(chunk: Buffer, _enc, done) {
      seen += chunk.length;
      done(seen > ticket.maxBytes ? new Error("too big") : null, chunk);
    },
  });
  try {
    await pipeline(Readable.fromWeb(req.body as import("node:stream/web").ReadableStream), limit, createWriteStream(temp, { flags: "wx" }));
    await rename(temp, file);
  } catch {
    await unlink(temp).catch(() => {});
    return new Response(seen > ticket.maxBytes ? "File too big" : "Upload failed", { status: seen > ticket.maxBytes ? 413 : 500 });
  }
  return new Response(null, { status: 201 });
}

export async function GET(_req: Request, { params }: RouteContext<"/api/uploads/[...key]">) {
  if (storageMode() !== "local") return new Response("Not found", { status: 404 });
  const key = await keyOf(params);
  const parsed = parseKey(key);
  if (!parsed) return new Response("Not found", { status: 404 });
  const isPrivate = UPLOAD_RULES[parsed.kind].private;
  if (isPrivate) {
    // Receipts hold bank details, so only admins can open them.
    const user = await getCurrentUser();
    if (user?.role !== "ADMIN") return new Response("Not found", { status: 404 });
  }
  let body: Buffer;
  try {
    body = await readFile(path.join(LOCAL_DIR, key));
  } catch {
    return new Response("Not found", { status: 404 });
  }
  const ext = key.split(".").pop()!;
  const type = TYPES[ext] ?? "application/octet-stream";
  const inline = type.startsWith("image/") || type === "application/pdf";
  return new Response(new Uint8Array(body), {
    headers: {
      "Content-Type": type,
      "X-Content-Type-Options": "nosniff",
      "Content-Disposition": inline ? "inline" : "attachment",
      "Cache-Control": isPrivate ? "private, no-store" : "public, max-age=31536000, immutable",
    },
  });
}

