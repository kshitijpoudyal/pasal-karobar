"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import { AppShell } from "@/components/layout/app-shell";
import { QueryState } from "@/components/layout/query-state";
import { StaffSection } from "@/features/staff-manager/components/staff-section";
import { useActiveMember } from "@/providers/active-member-provider";

export function StaffManagerPage() {
  const router = useRouter();
  const { role, isOwner, error, retry } = useActiveMember();
  // `role` is null until the lookup finishes, so only redirect once it is known.
  const isKnownNonOwner = role !== null && !isOwner;

  useEffect(() => {
    if (isKnownNonOwner) router.replace("/");
  }, [isKnownNonOwner, router]);

  if (isKnownNonOwner) return null;

  return (
    <AppShell
      desktopHeaderTitle="Staff Manager"
      shellClassName="curator-activity text-on-surface selection:bg-primary-fixed selection:text-on-primary-fixed"
      mainClassName="overflow-y-auto"
    >
      <div className="px-5 pt-6 pb-8 lg:space-y-12 lg:px-12 lg:pt-12 lg:pb-16">
        <section className="mb-8 lg:hidden">
          <h2 className="font-headline text-[28px] leading-tight font-medium text-primary">
            Staff Manager
          </h2>
          <p className="font-body-md mt-2 text-on-surface-variant">
            Register staff accounts and manage who can sign in to your shop.
          </p>
        </section>
        {isOwner ? (
          <StaffSection />
        ) : (
          <QueryState isLoading={!error} error={error} onRetry={retry}>
            {null}
          </QueryState>
        )}
      </div>
    </AppShell>
  );
}
