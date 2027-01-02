import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

/** The standard panel. Override padding with className when a card needs more room. */
export function Card({ className, ...props }: ComponentProps<"section">) {
  return (
    <section
      className={cn(
        "squircle min-w-0 bg-surface-container-low p-5 lg:p-6 xl:p-8",
        className,
      )}
      {...props}
    />
  );
}
