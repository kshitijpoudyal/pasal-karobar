import Link from "next/link";
import { ChevronRight, Users } from "lucide-react";

export function StaffLinkSection() {
  return (
    <Link
      href="/staff-manager"
      className="squircle flex items-center gap-4 bg-surface-container-low p-5 transition-colors hover:bg-surface-container-high"
    >
      <span className="squircle flex size-12 shrink-0 items-center justify-center bg-primary-container text-on-primary-container">
        <Users className="size-6" strokeWidth={1.75} aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="font-headline block text-xl font-semibold text-on-surface">
          Staff
        </span>
        <span className="mt-1 block text-sm text-on-surface-variant">
          Add staff with their own login, or remove someone who has left.
        </span>
      </span>
      <ChevronRight
        className="size-5 shrink-0 text-on-surface-variant"
        strokeWidth={1.75}
        aria-hidden
      />
    </Link>
  );
}
