import type { Metadata } from "next";
import { forbidden } from "next/navigation";
import { AdminCatalog } from "@/app/admin/admin-catalog";
import { requireAdmin } from "@/lib/auth/guards";
import { listAllCards } from "@/lib/catalog/admin-repository";
import { getDb } from "@/lib/db";

export const metadata: Metadata = { title: "Catalog admin" };

export default async function AdminPage() {
  const admin = await requireAdmin("/admin");
  const result = await listAllCards(getDb(), admin.id);
  // The repository re-reads the role; a role revoked mid-request still gets a 403.
  if (!result.ok) forbidden();

  return (
    <main className="mx-auto max-w-3xl p-6">
      <h1 className="text-2xl font-semibold">Catalog admin</h1>
      <p className="mt-2 mb-6 text-slate-600">
        Create, edit, archive and restore the curated card products.
      </p>
      <AdminCatalog cards={result.cards} />
    </main>
  );
}
