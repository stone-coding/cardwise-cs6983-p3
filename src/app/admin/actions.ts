"use server";

import { revalidatePath } from "next/cache";
import { authorizeRequest } from "@/lib/auth/guards";
import {
  archiveCard,
  createCard,
  restoreCard,
  updateCard,
  type AdminDenied,
} from "@/lib/catalog/admin-repository";
import { parseCatalogCardInput, type CatalogInputError } from "@/lib/catalog/validate";
import { getDb } from "@/lib/db";

/**
 * Admin catalog mutations. Each action authorizes ADMIN on the server first (A01), then validates
 * every field (A03). The actor id comes only from the session; the repository re-checks the role.
 */
export type AdminActionError =
  | AdminDenied["error"]
  | CatalogInputError
  | "DUPLICATE_ID"
  | "DUPLICATE_NAME"
  | "NOT_FOUND"
  | "ID_MISMATCH";

export type AdminActionState = { ok: true } | { ok: false; error: AdminActionError } | null;

type RepoResult = { ok: true } | { ok: false; error: AdminActionError };

/** Form fields as raw values; a repeated field becomes an array so the validator rejects it. */
function rawFields(data: FormData): Record<string, unknown> {
  // No prototype: a `__proto__` form field stays a plain key (security review finding 2).
  const raw: Record<string, unknown> = Object.create(null);
  for (const key of new Set(data.keys())) {
    const values = data.getAll(key);
    raw[key] = values.length === 1 ? values[0] : values;
  }
  return raw;
}

async function adminId(): Promise<{ ok: true; id: string } | AdminDenied> {
  const auth = await authorizeRequest("ADMIN");
  return auth.ok ? { ok: true, id: auth.user.id } : auth;
}

function cardIdOf(data: FormData): string | null {
  const value = data.get("cardId");
  return typeof value === "string" && value !== "" ? value : null;
}

function done(result: RepoResult): AdminActionState {
  if (!result.ok) return result;
  // Catalog changes show up on every page that reads the catalog.
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function createCardAction(
  _prev: AdminActionState,
  data: FormData,
): Promise<AdminActionState> {
  const admin = await adminId();
  if (!admin.ok) return admin;
  const parsed = parseCatalogCardInput(rawFields(data));
  if (!parsed.ok) return parsed;
  return done(await createCard(getDb(), admin.id, parsed.card));
}

export async function updateCardAction(
  _prev: AdminActionState,
  data: FormData,
): Promise<AdminActionState> {
  const admin = await adminId();
  if (!admin.ok) return admin;
  const cardId = cardIdOf(data);
  if (!cardId) return { ok: false, error: "NOT_FOUND" };
  const raw = rawFields(data);
  delete raw.cardId;
  const parsed = parseCatalogCardInput(raw);
  if (!parsed.ok) return parsed;
  return done(await updateCard(getDb(), admin.id, cardId, parsed.card));
}

async function toggleArchive(data: FormData, op: typeof archiveCard): Promise<AdminActionState> {
  const admin = await adminId();
  if (!admin.ok) return admin;
  const cardId = cardIdOf(data);
  if (!cardId) return { ok: false, error: "NOT_FOUND" };
  return done(await op(getDb(), admin.id, cardId));
}

export async function archiveCardAction(
  _prev: AdminActionState,
  data: FormData,
): Promise<AdminActionState> {
  return toggleArchive(data, archiveCard);
}

export async function restoreCardAction(
  _prev: AdminActionState,
  data: FormData,
): Promise<AdminActionState> {
  return toggleArchive(data, restoreCard);
}
