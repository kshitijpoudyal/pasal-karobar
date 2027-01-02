"use client";

import { useAmountFormat } from "@/hooks/use-amount-format";
import { cn } from "@/lib/utils";

const TONES = {
  plain: "",
  in: "text-secondary",
  out: "text-tertiary",
} as const;

type AmountProps = {
  value: number;
  /** Green for money in, amber with a minus sign for money out. */
  tone?: keyof typeof TONES;
  className?: string;
};

/** A rupee figure. Hides its digits when the owner has amounts hidden. */
export function Amount({ value, tone = "plain", className }: AmountProps) {
  const { formatNpr } = useAmountFormat();

  return (
    <span className={cn("whitespace-nowrap tabular-nums", TONES[tone], className)}>
      {tone === "out" ? "−" : ""}
      {formatNpr(value)}
    </span>
  );
}
