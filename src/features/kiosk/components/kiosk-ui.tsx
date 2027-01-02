"use client";

import type { ComponentProps, ReactNode } from "react";
import { ArrowLeft, Check } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { Kiosk } from "@/features/kiosk/hooks/use-kiosk";
import { cn } from "@/lib/utils";

/** Read and tapped while standing, so bigger than the app's own buttons. */
export function KioskButton({ className, ...props }: ComponentProps<typeof Button>) {
  return (
    <Button
      type="button"
      size="prominent"
      className={cn("h-16 px-10 text-xl", className)}
      {...props}
    />
  );
}

export function LanguageButton({ kiosk }: { kiosk: Kiosk }) {
  return (
    <Button
      type="button"
      variant="secondary"
      size="prominent"
      lang={kiosk.language === "ne" ? "en" : "ne"}
      onClick={kiosk.toggleLanguage}
    >
      {kiosk.t("switchLanguage")}
    </Button>
  );
}

export function KioskError({ children }: { children: ReactNode }) {
  if (!children) return null;
  return (
    <p
      role="alert"
      className="rounded-squircle-sm bg-error-container px-5 py-4 text-center text-base font-medium text-on-error-container"
    >
      {children}
    </p>
  );
}

type KioskScreenProps = {
  kiosk: Kiosk;
  title: string;
  hint?: string;
  step?: string;
  onBack: () => void;
  footer?: ReactNode;
  children: ReactNode;
};

/** A working screen: back and language on top, one question, actions at the bottom. */
export function KioskScreen({
  kiosk,
  title,
  hint,
  step,
  onBack,
  footer,
  children,
}: KioskScreenProps) {
  return (
    <div className="flex h-[100dvh] flex-col">
      <header className="flex items-center justify-between gap-4 px-5 py-4 md:px-8">
        <Button type="button" variant="secondary" size="prominent" onClick={onBack}>
          <ArrowLeft className="size-6" aria-hidden />
          {kiosk.t("back")}
        </Button>
        {step ? (
          <p className="hidden text-base text-on-surface-variant sm:block">{step}</p>
        ) : null}
        <LanguageButton kiosk={kiosk} />
      </header>
      <main className="min-h-0 flex-1 animate-page-enter overflow-y-auto px-5 pt-4 pb-10 md:px-8">
        <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
          <div>
            <h1 className="text-3xl font-bold text-on-surface md:text-4xl">{title}</h1>
            {hint ? (
              <p className="mt-2 text-lg text-on-surface-variant">{hint}</p>
            ) : null}
          </div>
          <KioskError>{kiosk.error}</KioskError>
          {children}
        </div>
      </main>
      {footer ? (
        <footer className="border-t border-outline-variant bg-surface-container-lowest px-5 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] md:px-8">
          <div className="mx-auto flex w-full max-w-4xl items-center justify-between gap-5">
            {footer}
          </div>
        </footer>
      ) : null}
    </div>
  );
}

/** A screen with one message in the middle. */
export function KioskMessage({ children }: { children: ReactNode }) {
  return (
    <main className="mx-auto flex min-h-[100dvh] max-w-2xl animate-page-enter flex-col items-center justify-center gap-6 p-6 text-center">
      {children}
    </main>
  );
}

export function KioskTotal({ label, amount }: { label: string; amount: string }) {
  return (
    <p className="min-w-0">
      <span className="block text-sm text-on-surface-variant">{label}</span>
      <span className="block text-2xl font-bold whitespace-nowrap tabular-nums md:text-3xl">
        {amount}
      </span>
    </p>
  );
}

type ChoiceProps = ComponentProps<"button"> & { selected: boolean };

/** A tile the customer picks. The tick means it isn't told apart by colour alone. */
export function KioskChoice({ selected, className, children, ...props }: ChoiceProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={cn(
        "squircle relative border-2 text-left transition-[background-color,border-color,scale] duration-150 active:scale-[0.98]",
        selected
          ? "border-primary bg-primary-fixed"
          : "border-transparent bg-surface-container-low",
        className,
      )}
      {...props}
    >
      {children}
      {selected ? (
        <span className="absolute top-3 right-3 flex size-7 items-center justify-center rounded-full bg-primary text-on-primary">
          <Check className="size-4" strokeWidth={3} aria-hidden />
        </span>
      ) : null}
    </button>
  );
}
