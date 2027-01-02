"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { LayoutGrid, Plus, Receipt, Settings, Users } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useRecordTransactionModal } from "@/features/transactions";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/", label: "Dashboard", icon: LayoutGrid, match: "exact" as const },
  { href: "/activity", label: "Activity", icon: Receipt, match: "prefix" as const },
  { href: "/customers", label: "Customers", icon: Users, match: "prefix" as const },
  { href: "/settings", label: "Settings", icon: Settings, match: "prefix" as const },
] as const;

function NavTab({
  href,
  label,
  icon: Icon,
  active,
}: {
  href: string;
  label: string;
  icon: typeof LayoutGrid;
  active: boolean;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex min-w-0 flex-col items-center justify-center py-2 transition-[color,scale] active:scale-90 sm:px-2",
        active
          ? "font-semibold text-primary"
          : "text-on-surface-variant hover:text-on-surface",
      )}
    >
      <span
        className={cn(
          "relative mb-1 flex h-9 w-14 items-center justify-center rounded-full transition-colors duration-200",
          active && "text-on-primary",
        )}
      >
        <Icon className="size-5 sm:size-6" strokeWidth={active ? 2.25 : 1.75} />
      </span>
      <span className="max-w-full truncate text-xs leading-tight">{label}</span>
    </Link>
  );
}

function isNavActive(
  pathname: string,
  href: string,
  match: "exact" | "prefix",
): boolean {
  if (match === "exact") return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Column of each tab in the five-column bar; the middle one is the add button. */
const TAB_COLUMNS = [0, 1, 3, 4] as const;

/** Every page draws its own bar, so remember where the highlight was to slide from there. */
let lastColumn: number | null = null;

function useHighlightColumn(pathname: string): number | null {
  const index = NAV_ITEMS.findIndex((item) =>
    isNavActive(pathname, item.href, item.match),
  );
  const target = TAB_COLUMNS[index] ?? null;
  const [column, setColumn] = useState(target === null ? null : (lastColumn ?? target));

  useEffect(() => {
    lastColumn = target;
    const frame = requestAnimationFrame(() => setColumn(target));
    return () => cancelAnimationFrame(frame);
  }, [target]);

  return column;
}

export function AppMobileBottomNav() {
  const pathname = usePathname();
  const { openModal } = useRecordTransactionModal();
  const highlightColumn = useHighlightColumn(pathname);

  const [dashboard, activity, customers, settings] = NAV_ITEMS;

  return (
    <nav
      className="fixed right-0 bottom-0 left-0 z-50 rounded-t-2xl border-t border-outline-variant/60 bg-surface-container-lowest/90 pb-[max(1rem,env(safe-area-inset-bottom))] backdrop-blur-lg lg:hidden"
      aria-label="Main"
    >
      <div className="relative grid grid-cols-5 items-end pt-2">
        {highlightColumn !== null ? (
          <span
            aria-hidden
            className="slide-thumb absolute top-4 left-0 flex w-1/5 justify-center"
            style={{ translate: `${highlightColumn * 100}% 0` }}
          >
            <span className="h-9 w-14 rounded-full bg-primary" />
          </span>
        ) : null}
        <NavTab
          href={dashboard.href}
          label={dashboard.label}
          icon={dashboard.icon}
          active={isNavActive(pathname, dashboard.href, dashboard.match)}
        />
        <NavTab
          href={activity.href}
          label={activity.label}
          icon={activity.icon}
          active={isNavActive(pathname, activity.href, activity.match)}
        />
        <div className="flex justify-center pb-1">
          <Button
            type="button"
            aria-label="New Entry"
            onClick={() => openModal()}
            variant="primary"
            className="size-12 shrink-0 -translate-y-3 rounded-full shadow-[0_8px_24px_rgba(2,36,72,0.35)] sm:size-14"
          >
            <Plus className="size-7 sm:size-8" strokeWidth={2.25} />
          </Button>
        </div>
        <NavTab
          href={customers.href}
          label={customers.label}
          icon={customers.icon}
          active={isNavActive(pathname, customers.href, customers.match)}
        />
        <NavTab
          href={settings.href}
          label={settings.label}
          icon={settings.icon}
          active={isNavActive(pathname, settings.href, settings.match)}
        />
      </div>
    </nav>
  );
}
