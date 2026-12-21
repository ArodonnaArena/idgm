import type { PoolConfig } from "pg";

/** Connection settings shared by the app and the setup scripts. */
export function pgConfig(connectionString: string): PoolConfig {
  const url = new URL(connectionString);
  // `prisma dev` (the local database) mixes up queries that arrive on several connections at once and then
  // drops them, so use a single connection there.
  if (["localhost", "127.0.0.1"].includes(url.hostname)) return { connectionString, max: 1 };
  // Hosted database: always encrypt. Supabase signs its certificate with its own authority, so to verify
  // the server's identity as well, paste its certificate (Database → Settings → SSL) into DATABASE_CA_CERT.
  url.searchParams.delete("sslmode");
  url.searchParams.delete("pgbouncer");
  const ca = process.env.DATABASE_CA_CERT?.replace(/\\n/g, "\n");
  return {
    connectionString: url.toString(),
    ssl: ca ? { ca } : { rejectUnauthorized: false },
    // Many small server instances share Supabase's pooler, so each keeps only a few connections.
    max: 5,
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 10_000,
  };
}
