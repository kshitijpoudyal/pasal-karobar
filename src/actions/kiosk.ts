"use server";

import { cookies } from "next/headers";
import { createClient } from "@supabase/supabase-js";

import { isKioskNotInstalledError } from "@/repository/errors";
import { KioskRepository } from "@/repository/kiosk.repository";
import type {
  Database,
  KioskMenu,
  KioskOpenVisit,
  KioskPaymentRequest,
  KioskTicket,
} from "@/types/database";
import { getRequiredSupabasePublicEnv } from "@/utils/env";

/*
 * Everything the customer tablet can do. Its token lives in an httpOnly cookie, so
 * nobody using the tablet can read it, and it only opens the kiosk_* database functions.
 */

const TOKEN_COOKIE = "pasal-kiosk";
const TOKEN_MAX_AGE_S = 60 * 60 * 24 * 400;

const KNOWN_ERRORS = [
  "NOT_PAIRED",
  "BAD_CODE",
  "INVALID",
  "MENU_CHANGED",
  "BUSY",
  "VISIT_CLOSED",
] as const;

export type KioskErrorCode =
  (typeof KNOWN_ERRORS)[number] | "NOT_INSTALLED" | "FAILED" | "OFFLINE";

export type KioskResult<T> =
  { ok: true; data: T } | { ok: false; code: KioskErrorCode };

/** A signed-out client: it ignores any member session in this browser. */
function kioskRepository() {
  const { url, anonKey } = getRequiredSupabasePublicEnv();
  return new KioskRepository(
    createClient<Database>(url, anonKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    }),
  );
}

function errorCode(error: unknown): KioskErrorCode {
  if (isKioskNotInstalledError(error)) return "NOT_INSTALLED";
  const message = error instanceof Error ? error.message : "";
  const known = KNOWN_ERRORS.find((code) => message === `KIOSK_${code}`);
  if (!known) console.error("Kiosk request failed", error);
  return known ?? "FAILED";
}

async function saveToken(token: string) {
  (await cookies()).set(TOKEN_COOKIE, token, {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/kiosk",
    maxAge: TOKEN_MAX_AGE_S,
  });
}

async function withToken<T>(
  run: (repository: KioskRepository, token: string) => Promise<T>,
): Promise<KioskResult<T>> {
  const token = (await cookies()).get(TOKEN_COOKIE)?.value;
  if (!token) return { ok: false, code: "NOT_PAIRED" };
  try {
    return { ok: true, data: await run(kioskRepository(), token) };
  } catch (error) {
    return { ok: false, code: errorCode(error) };
  }
}

export async function pairKiosk(code: string): Promise<KioskResult<null>> {
  try {
    await saveToken(await kioskRepository().pair(String(code)));
    return { ok: true, data: null };
  } catch (error) {
    return { ok: false, code: errorCode(error) };
  }
}

export async function loadKioskMenu(): Promise<KioskResult<KioskMenu>> {
  return withToken((repository, token) => repository.menu(token));
}

export async function checkInAtKiosk(input: {
  requestId: string;
  name: string;
  phone: string | null;
  serviceIds: string[];
}): Promise<KioskResult<KioskTicket>> {
  return withToken((repository, token) =>
    repository.checkIn({
      p_token: token,
      p_request_id: input.requestId,
      p_name: input.name,
      p_phone: input.phone,
      p_service_ids: input.serviceIds,
    }),
  );
}

export async function listKioskOpenVisits(): Promise<KioskResult<KioskOpenVisit[]>> {
  return withToken((repository, token) => repository.openVisits(token));
}

export async function requestKioskPayment(input: {
  visitId: string;
  paymentMethodId: string;
  tip: number;
}): Promise<KioskResult<KioskPaymentRequest>> {
  return withToken((repository, token) =>
    repository.requestPayment({
      p_token: token,
      p_visit_id: input.visitId,
      p_payment_method_id: input.paymentMethodId,
      p_tip: input.tip,
    }),
  );
}
