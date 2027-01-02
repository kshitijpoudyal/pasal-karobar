"use client";

import { createContext, useContext, useEffect, useMemo, useRef } from "react";

import {
  useBusinessListQuery,
  useEnsureBusinessMutation,
} from "@/hooks/queries/use-business-queries";
import {
  readCachedBusiness,
  readCachedBusinessId,
  writeCachedBusiness,
} from "@/offline/cached-business";
import { isBrowserOnline } from "@/offline/pending-transaction";
import { DEFAULT_BOOTSTRAP_BUSINESS } from "@/services/onboarding-defaults";
import { useAuth } from "@/providers/auth-provider";
import type { Business } from "@/types/database";
import { canCreateBusiness, displayNameFromUser } from "@/utils/auth-metadata";
import { isSupabaseConfigured } from "@/utils/env";

type BusinessContextValue = {
  business: Business | null;
  businessId: string;
  isLoading: boolean;
  error: Error | null;
};

const BusinessContext = createContext<BusinessContextValue | null>(null);

const DEMO_BUSINESS_ID = "11111111-1111-1111-1111-111111111111";

export function BusinessProvider({ children }: { children: React.ReactNode }) {
  const { session } = useAuth();
  // One automatic attempt per user; "Try again" reloads the page for another.
  const setupAttemptedFor = useRef<string | null>(null);

  const enabled = isSupabaseConfigured() && Boolean(session);
  const listQuery = useBusinessListQuery({ enabled });
  const setupMutation = useEnsureBusinessMutation();

  const { mutate: setUpBusiness } = setupMutation;

  const userId = session?.user.id ?? null;
  const mayBootstrap = canCreateBusiness(session?.user ?? null);
  // An empty list only means "no shop yet" when it actually loaded.
  const hasNoBusiness = listQuery.isSuccess && listQuery.data.length === 0;

  useEffect(() => {
    if (!enabled || !mayBootstrap || !hasNoBusiness) return;
    if (!isBrowserOnline()) return;
    if (setupAttemptedFor.current === userId) return;

    setupAttemptedFor.current = userId;
    const displayName = displayNameFromUser(session?.user ?? null) ?? "Admin";
    setUpBusiness({ ...DEFAULT_BOOTSTRAP_BUSINESS, display_name: displayName });
  }, [enabled, mayBootstrap, hasNoBusiness, userId, session?.user, setUpBusiness]);

  const businessFromList = useMemo(() => {
    const list = listQuery.data ?? [];
    if (list.length === 0) return null;
    return list.find((b) => b.id === DEMO_BUSINESS_ID) ?? list[0] ?? null;
  }, [listQuery.data]);

  useEffect(() => {
    if (!businessFromList) return;
    writeCachedBusiness(businessFromList);
  }, [businessFromList]);

  const business = useMemo(() => {
    if (businessFromList) return businessFromList;
    if (!isBrowserOnline()) {
      return readCachedBusiness();
    }
    return null;
  }, [businessFromList]);

  const bootstrapPending =
    mayBootstrap &&
    enabled &&
    hasNoBusiness &&
    (setupMutation.isPending ||
      (setupAttemptedFor.current !== userId && !setupMutation.isError));

  const cachedBusinessId = readCachedBusinessId();
  const offlineWithCache =
    !isBrowserOnline() && Boolean(business?.id ?? cachedBusinessId);

  const value = useMemo<BusinessContextValue>(
    () => ({
      business,
      businessId: business?.id ?? cachedBusinessId ?? "",
      isLoading:
        !isSupabaseConfigured() ||
        !session ||
        (offlineWithCache
          ? false
          : listQuery.isLoading || setupMutation.isPending || bootstrapPending),
      error: offlineWithCache
        ? null
        : ((listQuery.error ?? setupMutation.error) as Error | null),
    }),
    [
      business,
      cachedBusinessId,
      session,
      listQuery.isLoading,
      listQuery.error,
      setupMutation.isPending,
      setupMutation.error,
      bootstrapPending,
      offlineWithCache,
    ],
  );

  return <BusinessContext.Provider value={value}>{children}</BusinessContext.Provider>;
}

export function useActiveBusiness() {
  const ctx = useContext(BusinessContext);
  if (!ctx) {
    throw new Error("useActiveBusiness must be used within BusinessProvider");
  }
  return ctx;
}
