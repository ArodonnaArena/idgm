/**
 * Creates (or updates) the two Supabase Storage buckets the app uses. Run once per Supabase project:
 *   npm run storage:setup
 * Needs NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env (or the environment).
 */
import "dotenv/config";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "");
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY first.");
  process.exit(1);
}

const images = ["image/jpeg", "image/png", "image/webp"];
const buckets = [
  {
    id: "idgm-public",
    public: true,
    file_size_limit: 5 * 1024 * 1024,
    allowed_mime_types: images,
  },
  { id: "idgm-private", public: false, file_size_limit: 5 * 1024 * 1024, allowed_mime_types: [...images, "application/pdf"] },
];

async function call(path: string, method: string, body?: object) {
  const res = await fetch(`${url}/storage/v1${path}`, {
    method,
    headers: { Authorization: `Bearer ${key}`, apikey: key!, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { ok: res.ok, status: res.status, text: await res.text() };
}

async function main() {
  for (const b of buckets) {
    const body = { id: b.id, name: b.id, public: b.public, file_size_limit: b.file_size_limit, allowed_mime_types: b.allowed_mime_types };
    const exists = await call(`/bucket/${b.id}`, "GET");
    const res = exists.ok ? await call(`/bucket/${b.id}`, "PUT", body) : await call("/bucket", "POST", body);
    console.log(`${res.ok ? "✓" : "✗"} ${b.id} (${b.public ? "public" : "private"}) ${exists.ok ? "updated" : "created"}${res.ok ? "" : `: ${res.status} ${res.text}`}`);
    if (!res.ok) process.exitCode = 1;
  }
}

main();
