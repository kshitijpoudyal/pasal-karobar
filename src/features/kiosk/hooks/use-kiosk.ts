"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  checkInAtKiosk,
  listKioskOpenVisits,
  loadKioskMenu,
  pairKiosk,
  requestKioskPayment,
  type KioskErrorCode,
  type KioskResult,
} from "@/actions/kiosk";
import {
  kioskTranslator,
  toAsciiDigits,
  toNepaliDigits,
  type KioskCopyKey,
  type KioskLanguage,
} from "@/features/kiosk/copy";
import { QUERY_PERSIST_KEY } from "@/lib/query-persist";
import { clearCachedBusiness } from "@/offline/cached-business";
import { createSupabaseBrowserClient } from "@/supabase/client";
import type {
  KioskMenu,
  KioskOpenVisit,
  KioskPaymentRequest,
  KioskTicket,
} from "@/types/database";
import { formatNpr } from "@/utils/format";
import { parseNepalPhone } from "@/utils/phone-np";

export type KioskStep =
  // Before customers can use it
  | "loading"
  | "signedIn"
  | "setup"
  | "unavailable"
  | "welcome"
  // Check in
  | "services"
  | "details"
  | "checkedIn"
  // Pay
  | "visits"
  | "bill"
  | "payAtCounter";

const IDLE_WARN_MS = 90_000;
const IDLE_RESET_MS = 110_000;
export const DONE_RESET_MS = 20_000;
const MENU_REFRESH_MS = 60_000;
const VISITS_REFRESH_MS = 10_000;

/** Screens a customer can walk away from. */
const IDLE_STEPS: KioskStep[] = ["services", "details", "visits", "bill"];

const ERROR_COPY: Partial<Record<KioskErrorCode, KioskCopyKey>> = {
  OFFLINE: "errorOffline",
  MENU_CHANGED: "errorMenuChanged",
  BUSY: "errorBusy",
  VISIT_CLOSED: "errorVisitClosed",
  BAD_CODE: "setupBadCode",
  NOT_INSTALLED: "setupNotInstalled",
};

/** A server action throws when the tablet is offline. */
async function attempt<T>(run: () => Promise<KioskResult<T>>): Promise<KioskResult<T>> {
  try {
    return await run();
  } catch {
    return { ok: false, code: "OFFLINE" };
  }
}

const EMPTY_VISIT = {
  serviceIds: [] as string[],
  name: "",
  phone: "",
  requestId: "",
};

export function useKiosk() {
  const [step, setStep] = useState<KioskStep>("loading");
  const [language, setLanguage] = useState<KioskLanguage>("ne");
  const [menu, setMenu] = useState<KioskMenu | null>(null);
  const [errorKey, setErrorKey] = useState<KioskCopyKey | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [idleWarning, setIdleWarning] = useState(false);

  const [draft, setDraft] = useState(EMPTY_VISIT);
  const [ticket, setTicket] = useState<KioskTicket | null>(null);

  const [visits, setVisits] = useState<KioskOpenVisit[] | null>(null);
  const [bill, setBill] = useState<KioskOpenVisit | null>(null);
  const [tip, setTip] = useState(0);
  const [paymentMethodId, setPaymentMethodId] = useState<string | null>(null);
  const [payment, setPayment] = useState<KioskPaymentRequest | null>(null);

  const t = useMemo(() => kioskTranslator(language), [language]);
  const money = useCallback(
    (amount: number) =>
      language === "ne" ? toNepaliDigits(formatNpr(amount)) : formatNpr(amount),
    [language],
  );

  const showError = useCallback((code: KioskErrorCode) => {
    if (code === "NOT_PAIRED") {
      setErrorKey(null);
      setStep("setup");
      return;
    }
    setErrorKey(ERROR_COPY[code] ?? "errorFailed");
  }, []);

  /** Back to the start with nothing left from the last customer. */
  const reset = useCallback(() => {
    setStep("welcome");
    setLanguage("ne");
    setErrorKey(null);
    setIdleWarning(false);
    setDraft(EMPTY_VISIT);
    setTicket(null);
    setVisits(null);
    setBill(null);
    setTip(0);
    setPaymentMethodId(null);
    setPayment(null);
  }, []);

  const start = useCallback(async () => {
    setErrorKey(null);
    const { data } = await createSupabaseBrowserClient().auth.getSession();
    if (data.session) {
      setStep("signedIn");
      return;
    }
    const result = await attempt(loadKioskMenu);
    if (result.ok) {
      setMenu(result.data);
      reset();
    } else if (result.code === "NOT_PAIRED") {
      setStep("setup");
    } else {
      showError(result.code);
      setStep("unavailable");
    }
  }, [reset, showError]);

  useEffect(() => {
    void start();
  }, [start]);

  // Pick up new services and prices, and a disconnected tablet, between customers.
  useEffect(() => {
    if (step !== "welcome") return;
    const timer = setInterval(async () => {
      const result = await attempt(loadKioskMenu);
      if (result.ok) setMenu(result.data);
      else if (result.code === "NOT_PAIRED") setStep("setup");
    }, MENU_REFRESH_MS);
    return () => clearInterval(timer);
  }, [step]);

  // Come back by itself after a dropped connection.
  useEffect(() => {
    if (step !== "unavailable") return;
    const timer = setInterval(() => void start(), VISITS_REFRESH_MS);
    return () => clearInterval(timer);
  }, [step, start]);

  const loadVisits = useCallback(async () => {
    const result = await attempt(listKioskOpenVisits);
    if (result.ok) {
      setVisits(result.data);
      setErrorKey(null);
    } else {
      showError(result.code);
    }
  }, [showError]);

  useEffect(() => {
    if (step !== "visits") return;
    void loadVisits();
    const timer = setInterval(() => void loadVisits(), VISITS_REFRESH_MS);
    return () => clearInterval(timer);
  }, [step, loadVisits]);

  // Confirmation screens close by themselves.
  useEffect(() => {
    if (step !== "checkedIn" && step !== "payAtCounter") return;
    const timer = setTimeout(reset, DONE_RESET_MS);
    return () => clearTimeout(timer);
  }, [step, reset]);

  // Someone walked away: ask, then clear what they typed.
  const lastTouch = useRef(0);
  useEffect(() => {
    if (!IDLE_STEPS.includes(step)) return;
    lastTouch.current = Date.now();
    const touch = () => {
      lastTouch.current = Date.now();
    };
    window.addEventListener("pointerdown", touch);
    window.addEventListener("keydown", touch);
    const timer = setInterval(() => {
      const idle = Date.now() - lastTouch.current;
      if (idle > IDLE_RESET_MS) reset();
      else if (idle > IDLE_WARN_MS) setIdleWarning(true);
    }, 1000);
    return () => {
      window.removeEventListener("pointerdown", touch);
      window.removeEventListener("keydown", touch);
      clearInterval(timer);
    };
  }, [step, reset]);

  const keepGoing = useCallback(() => {
    lastTouch.current = Date.now();
    setIdleWarning(false);
  }, []);

  const goTo = useCallback((next: KioskStep) => {
    setErrorKey(null);
    setStep(next);
  }, []);

  async function connect(code: string) {
    setIsBusy(true);
    setErrorKey(null);
    const result = await attempt(() => pairKiosk(code));
    if (result.ok) await start();
    else showError(result.code);
    setIsBusy(false);
  }

  /** Signs out this tablet only, and clears the shop data the app kept on it. */
  async function signOutAndStart() {
    setIsBusy(true);
    await createSupabaseBrowserClient().auth.signOut({ scope: "local" });
    window.localStorage.removeItem(QUERY_PERSIST_KEY);
    clearCachedBusiness();
    await start();
    setIsBusy(false);
  }

  function toggleService(id: string) {
    setErrorKey(null);
    setDraft((current) => ({
      ...current,
      serviceIds: current.serviceIds.includes(id)
        ? current.serviceIds.filter((serviceId) => serviceId !== id)
        : [...current.serviceIds, id],
    }));
  }

  function editDetails(change: Partial<Pick<typeof EMPTY_VISIT, "name" | "phone">>) {
    setErrorKey(null);
    setDraft((current) => ({ ...current, ...change }));
  }

  async function submitCheckIn() {
    const name = draft.name.trim();
    if (!name) {
      setErrorKey("nameMissing");
      return;
    }
    let phone: string | null = null;
    if (draft.phone.trim()) {
      const parsed = parseNepalPhone(toAsciiDigits(draft.phone));
      if (!parsed.ok) {
        setErrorKey("phoneWrong");
        return;
      }
      phone = parsed.normalized;
    }

    // Kept for a retry, so a lost reply can't check the same person in twice.
    const requestId = draft.requestId || crypto.randomUUID();
    setDraft((current) => ({ ...current, requestId }));
    setIsBusy(true);
    setErrorKey(null);
    const result = await attempt(() =>
      checkInAtKiosk({ requestId, name, phone, serviceIds: draft.serviceIds }),
    );
    setIsBusy(false);

    if (result.ok) {
      setTicket(result.data);
      setStep("checkedIn");
      return;
    }
    if (result.code === "MENU_CHANGED") {
      const fresh = await attempt(loadKioskMenu);
      if (fresh.ok) setMenu(fresh.data);
      setDraft((current) => ({ ...current, serviceIds: [] }));
      setStep("services");
    }
    showError(result.code);
  }

  function openBill(visit: KioskOpenVisit) {
    setBill(visit);
    setTip(0);
    setPaymentMethodId(null);
    goTo("bill");
  }

  async function submitPayment() {
    if (!bill || !paymentMethodId) return;
    setIsBusy(true);
    setErrorKey(null);
    const result = await attempt(() =>
      requestKioskPayment({ visitId: bill.id, paymentMethodId, tip }),
    );
    setIsBusy(false);
    if (result.ok) {
      setPayment(result.data);
      setStep("payAtCounter");
    } else {
      showError(result.code);
    }
  }

  const chosenServices = (menu?.services ?? []).filter((service) =>
    draft.serviceIds.includes(service.id),
  );

  return {
    step,
    goTo,
    start,
    reset,
    t,
    money,
    language,
    toggleLanguage: () => setLanguage((current) => (current === "ne" ? "en" : "ne")),
    menu,
    error: errorKey ? t(errorKey) : null,
    isBusy,
    idleWarning,
    keepGoing,
    connect,
    signOutAndStart,
    draft,
    chosenServices,
    draftTotal: chosenServices.reduce((sum, service) => sum + service.price, 0),
    toggleService,
    editDetails,
    submitCheckIn,
    ticket,
    visits,
    openBill,
    bill,
    tip,
    setTip,
    paymentMethodId,
    setPaymentMethodId,
    submitPayment,
    payment,
  };
}

export type Kiosk = ReturnType<typeof useKiosk>;
