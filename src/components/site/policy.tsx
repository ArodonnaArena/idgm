export function Policy({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <article className="prose-page mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <h1 className="mb-6 text-4xl font-bold">{title}</h1>
      {children}
    </article>
  );
}
