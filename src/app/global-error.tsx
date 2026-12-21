"use client";

/** Last resort, when even the root layout fails. Uses inline styles because the stylesheet may not have loaded. */
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, minHeight: "100vh", display: "grid", placeItems: "center", background: "#12372A", color: "#fff", fontFamily: "system-ui, sans-serif", textAlign: "center" }}>
        <title>Something went wrong · IDGM Universal</title>
        <main style={{ padding: 24 }}>
          <h1 style={{ fontSize: 28 }}>Something went wrong</h1>
          <p style={{ opacity: 0.75 }}>Please try again in a moment.</p>
          <button type="button" onClick={retry} style={{ marginTop: 16, padding: "12px 24px", border: 0, borderRadius: 10, background: "#E3A52B", color: "#12372A", fontSize: 16, fontWeight: 600, cursor: "pointer" }}>
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
