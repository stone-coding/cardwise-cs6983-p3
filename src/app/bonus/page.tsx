import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/guards";
import { signInPath } from "@/lib/auth/route-protection";
import { addYearsUtc, todayUtc } from "@/lib/bonus/dates";
import { MAX_DEADLINE_YEARS } from "@/lib/bonus/parse-tracker-input";
import { bonusProgress } from "@/lib/bonus/progress";
import { MAX_TRACKERS_PER_USER } from "@/lib/bonus/limits";
import { listTrackers } from "@/lib/bonus/repository";
import { getCatalogCards } from "@/lib/catalog/repository";
import { getDb } from "@/lib/db";
import { createTrackerAction, deleteTrackerAction, updateSpentAction } from "./actions";
import { BonusTracker } from "./bonus-tracker";

export default async function BonusPage() {
  const user = await requireUser("/bonus");
  const db = getDb();
  const [list, catalog] = await Promise.all([listTrackers(db, user.id), getCatalogCards(db)]);
  if (!list.ok) redirect(signInPath("/bonus"));

  // "Today" is the server's UTC date (owner decision 3, #20).
  const today = todayUtc();
  const trackers = list.trackers.map((tracker) => {
    const result = bonusProgress({ ...tracker, today });
    return { ...tracker, progress: result.ok ? result.progress : null };
  });

  return (
    <main className="mx-auto max-w-2xl p-6">
      <h1 className="text-2xl font-semibold">Welcome Bonus Tracker</h1>
      <p className="mt-2 mb-6 text-slate-600">
        Track a welcome bonus: how much you still need to spend and how many days you have left. You
        enter your spending yourself; CardWise never connects to your bank.
      </p>
      <BonusTracker
        trackers={trackers}
        cardOptions={catalog.map((card) => ({ id: card.id, name: card.name }))}
        today={today}
        maxDeadline={addYearsUtc(today, MAX_DEADLINE_YEARS)}
        maxTrackers={MAX_TRACKERS_PER_USER}
        onCreate={createTrackerAction}
        onUpdateSpent={updateSpentAction}
        onDelete={deleteTrackerAction}
      />
    </main>
  );
}
