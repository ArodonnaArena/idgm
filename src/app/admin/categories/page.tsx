import type { Metadata } from "next";
import { ActionButton } from "@/components/console/action-button";
import { PageHeader } from "@/components/console/console-shell";
import { CategoryForm } from "@/components/console/small-forms";
import { deleteCategory } from "@/lib/actions/admin-catalog";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/session";

export const metadata: Metadata = { title: "Categories" };

export default async function AdminCategories() {
  await requireRole(["STAFF"], "/admin/categories");
  const rows = await db.category.findMany({ orderBy: [{ position: "asc" }, { name: "asc" }], include: { _count: { select: { products: true } } } });
  return (
    <div className="max-w-3xl">
      <PageHeader title="Categories" description="Lower numbers come first in the shop." />
      <ul className="space-y-4">
        {rows.map((c) => (
          <li key={c.id} className="rounded-lg border p-4">
            <CategoryForm id={c.id} initial={{ name: c.name, description: c.description ?? "", position: c.position }} />
            <div className="mt-3 flex items-center justify-between text-sm text-muted-foreground">
              {c._count.products} {c._count.products === 1 ? "product" : "products"}
              {c._count.products ? null : <ActionButton variant="destructive" action={deleteCategory.bind(null, c.id)} confirm={{ title: `Delete ${c.name}?`, confirmLabel: "Delete", destructive: true }}>Delete</ActionButton>}
            </div>
          </li>
        ))}
      </ul>
      <h2 className="mt-10 mb-3 text-xl font-bold">Add a category</h2>
      <div className="rounded-lg border p-4"><CategoryForm key={rows.length} id={null} initial={{ name: "", description: "", position: rows.length + 1 }} /></div>
    </div>
  );
}
