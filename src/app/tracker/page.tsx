import type { Metadata } from "next";
import { TrackerManager } from "@/app/tracker/tracker-manager";
import { requireUser } from "@/lib/auth/guards";
import { getCatalogCards } from "@/lib/catalog/repository";
import { getDb } from "@/lib/db";
import { listTrackers } from "@/lib/tracker/repository";
import { trackerProgress } from "@/lib/tracker/tracker";

export const metadata: Metadata = { title: "Welcome Bonus Tracker" };

export default async function TrackerPage() {
  const user = await requireUser("/tracker");
  const db = getDb();
  const [trackers, catalog] = await Promise.all([listTrackers(db, user.id), getCatalogCards(db)]);

  // Calendar day in UTC; deadlines are stored as plain dates.
  const today = new Date().toISOString().slice(0, 10);
  const names = new Map(catalog.map((card) => [card.id, card.name]));

  return (
    <main className="mx-auto max-w-2xl p-6">
      <h1 className="text-2xl font-semibold">Welcome Bonus Tracker</h1>
      <p className="mt-2 mb-6 text-slate-600">
        Track how close you are to each welcome-bonus spending target before its deadline.
      </p>
      <TrackerManager
        cards={catalog.map(({ id, name }) => ({ id, name }))}
        trackers={trackers.map((tracker) => ({
          ...tracker,
          cardName: tracker.cardProductId ? (names.get(tracker.cardProductId) ?? null) : null,
          progress: trackerProgress(tracker, today),
        }))}
      />
    </main>
  );
}
