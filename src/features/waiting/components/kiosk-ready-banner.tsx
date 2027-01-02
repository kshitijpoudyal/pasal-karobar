"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight, Wallet } from "lucide-react";

import { Amount } from "@/components/ui/amount";
import { useKioskOpenVisitsQuery } from "@/hooks/queries/use-kiosk-queries";

/** Tells staff, on any screen, that a customer at the kiosk is ready to pay. */
export function KioskReadyBanner() {
  const pathname = usePathname();
  const { data } = useKioskOpenVisitsQuery();
  const ready = (data ?? []).filter((visit) => visit.status === "READY_TO_PAY");
  const first = ready[0];
  if (!first || pathname.startsWith("/waiting")) return null;

  return (
    <Link
      href="/waiting"
      role="status"
      className="squircle mx-5 mt-4 flex items-center gap-3 bg-secondary-container px-5 py-3 text-sm text-on-secondary-container lg:mx-12"
    >
      <Wallet className="size-5 shrink-0" strokeWidth={1.75} aria-hidden />
      <span className="min-w-0 flex-1 font-medium">
        {ready.length === 1 ? (
          <>
            {first.customer_name} is ready to pay{" "}
            <Amount value={first.subtotal + first.tip} />
          </>
        ) : (
          `${ready.length} customers are ready to pay`
        )}
      </span>
      <ChevronRight className="size-5 shrink-0" aria-hidden />
    </Link>
  );
}
