import { Prisma } from "@/generated/prisma/client";
import type { Db } from "@/lib/db";
import { ratesToRows, rowsToRates } from "./rates";
import type { CatalogCard } from "./types";

/**
 * Admin-only catalog maintenance (#22).
 *
 * Auth contract: `actorId` is the AUTHENTICATED user's id from the server-side session. The role
 * is re-read from the database on every call (A01), so a demoted admin is denied immediately and
 * no operation trusts a role sent by the client. Input is validated by `parseCatalogCardInput`.
 */

export type AdminDenied = { ok: false; error: "UNAUTHENTICATED" | "FORBIDDEN" };
export type AdminCatalogCard = CatalogCard & { archived: boolean };

export type ListAllCardsResult = { ok: true; cards: AdminCatalogCard[] } | AdminDenied;
export type CreateCardResult =
  { ok: true } | AdminDenied | { ok: false; error: "DUPLICATE_ID" | "DUPLICATE_NAME" };
export type UpdateCardResult =
  { ok: true } | AdminDenied | { ok: false; error: "NOT_FOUND" | "ID_MISMATCH" | "DUPLICATE_NAME" };
export type ArchiveCardResult = { ok: true } | AdminDenied | { ok: false; error: "NOT_FOUND" };

async function authorizeAdmin(db: Db, actorId: string | null): Promise<AdminDenied | null> {
  if (!actorId || actorId.trim() === "") return { ok: false, error: "UNAUTHENTICATED" };
  const actor = await db.user.findUnique({ where: { id: actorId }, select: { role: true } });
  if (!actor) return { ok: false, error: "UNAUTHENTICATED" };
  return actor.role === "ADMIN" ? null : { ok: false, error: "FORBIDDEN" };
}

const asDate = (isoDate: string) => new Date(`${isoDate}T00:00:00Z`);

function productFields(card: CatalogCard) {
  return {
    name: card.name,
    issuer: card.issuer,
    annualFeeCents: card.annualFeeCents,
    welcomeBonus: card.welcomeBonus,
    benefits: card.benefits,
    asOfDate: asDate(card.asOfDate),
  };
}

async function nameTakenByOther(db: Db, name: string, id: string): Promise<boolean> {
  const other = await db.cardProduct.findUnique({ where: { name }, select: { id: true } });
  return other !== null && other.id !== id;
}

/**
 * Maps a unique-constraint race (two admins saving the same id/name at once) to the duplicate
 * codes the pre-checks return, instead of a generic error page (security review finding 1).
 */
function duplicateError(error: unknown): "DUPLICATE_ID" | "DUPLICATE_NAME" | null {
  if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== "P2002") {
    return null;
  }
  // With the pg driver adapter the violated index is in meta.driverAdapterError.cause.constraint.
  return JSON.stringify(error.meta ?? {}).includes("CardProduct_name_key")
    ? "DUPLICATE_NAME"
    : "DUPLICATE_ID";
}

/** Every card, including archived ones, sorted by name. */
export async function listAllCards(db: Db, actorId: string | null): Promise<ListAllCardsResult> {
  const denied = await authorizeAdmin(db, actorId);
  if (denied) return denied;
  const rows = await db.cardProduct.findMany({
    include: { rewardRates: true },
    orderBy: { name: "asc" },
  });
  return {
    ok: true,
    cards: rows.map((row) => ({
      id: row.id,
      name: row.name,
      rates: rowsToRates(row.rewardRates),
      issuer: row.issuer,
      annualFeeCents: row.annualFeeCents,
      welcomeBonus: row.welcomeBonus,
      benefits: row.benefits,
      asOfDate: row.asOfDate.toISOString().slice(0, 10),
      archived: row.archivedAt !== null,
    })),
  };
}

export async function createCard(
  db: Db,
  actorId: string | null,
  card: CatalogCard,
): Promise<CreateCardResult> {
  const denied = await authorizeAdmin(db, actorId);
  if (denied) return denied;
  if (await db.cardProduct.findUnique({ where: { id: card.id }, select: { id: true } })) {
    return { ok: false, error: "DUPLICATE_ID" };
  }
  if (await nameTakenByOther(db, card.name, card.id)) return { ok: false, error: "DUPLICATE_NAME" };

  try {
    await db.cardProduct.create({
      data: {
        id: card.id,
        ...productFields(card),
        updatedById: actorId,
        rewardRates: { create: ratesToRows(card.rates) },
      },
    });
  } catch (error) {
    const duplicate = duplicateError(error);
    if (duplicate) return { ok: false, error: duplicate };
    throw error;
  }
  return { ok: true };
}

/** Replaces a card's fields and its full set of rates. The id itself never changes. */
export async function updateCard(
  db: Db,
  actorId: string | null,
  cardId: string,
  card: CatalogCard,
): Promise<UpdateCardResult> {
  const denied = await authorizeAdmin(db, actorId);
  if (denied) return denied;
  if (card.id !== cardId) return { ok: false, error: "ID_MISMATCH" };
  if (!(await db.cardProduct.findUnique({ where: { id: cardId }, select: { id: true } }))) {
    return { ok: false, error: "NOT_FOUND" };
  }
  if (await nameTakenByOther(db, card.name, cardId)) return { ok: false, error: "DUPLICATE_NAME" };

  try {
    await db.$transaction([
      db.cardRewardRate.deleteMany({ where: { cardId } }),
      db.cardProduct.update({
        where: { id: cardId },
        data: {
          ...productFields(card),
          updatedById: actorId,
          rewardRates: { create: ratesToRows(card.rates) },
        },
      }),
    ]);
  } catch (error) {
    if (duplicateError(error)) return { ok: false, error: "DUPLICATE_NAME" };
    throw error;
  }
  return { ok: true };
}

async function setArchived(
  db: Db,
  actorId: string | null,
  cardId: string,
  archivedAt: Date | null,
): Promise<ArchiveCardResult> {
  const denied = await authorizeAdmin(db, actorId);
  if (denied) return denied;
  const { count } = await db.cardProduct.updateMany({
    where: { id: cardId },
    data: { archivedAt, updatedById: actorId },
  });
  return count === 0 ? { ok: false, error: "NOT_FOUND" } : { ok: true };
}

/** Hides a card from new wallet additions. Wallets that already hold it keep reading it. */
export function archiveCard(db: Db, actorId: string | null, cardId: string) {
  return setArchived(db, actorId, cardId, new Date());
}

export function restoreCard(db: Db, actorId: string | null, cardId: string) {
  return setArchived(db, actorId, cardId, null);
}
