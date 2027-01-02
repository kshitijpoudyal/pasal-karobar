"use client";

import { useId, useState } from "react";
import { Loader2 } from "lucide-react";

import {
  KioskButton,
  KioskError,
  KioskMessage,
  LanguageButton,
} from "@/features/kiosk/components/kiosk-ui";
import type { Kiosk } from "@/features/kiosk/hooks/use-kiosk";
import { FIELD_LABEL } from "@/components/ui/field";

type ScreenProps = { kiosk: Kiosk };

export function LoadingScreen({ kiosk }: ScreenProps) {
  return (
    <KioskMessage>
      <Loader2 className="size-12 animate-spin text-primary" aria-hidden />
      <p className="text-lg text-on-surface-variant">{kiosk.t("loading")}</p>
    </KioskMessage>
  );
}

export function SignedInScreen({ kiosk }: ScreenProps) {
  const { t } = kiosk;
  return (
    <KioskMessage>
      <h1 className="text-3xl font-bold">{t("signedInTitle")}</h1>
      <p className="text-lg text-on-surface-variant">{t("signedInHint")}</p>
      <KioskButton
        className="h-auto min-h-16 py-3 whitespace-normal"
        disabled={kiosk.isBusy}
        onClick={() => void kiosk.signOutAndStart()}
      >
        {t("signedInAction")}
      </KioskButton>
      <LanguageButton kiosk={kiosk} />
    </KioskMessage>
  );
}

export function UnavailableScreen({ kiosk }: ScreenProps) {
  return (
    <KioskMessage>
      <KioskError>{kiosk.error}</KioskError>
      <KioskButton onClick={() => void kiosk.start()}>
        {kiosk.t("tryAgain")}
      </KioskButton>
      <LanguageButton kiosk={kiosk} />
    </KioskMessage>
  );
}

export function SetupScreen({ kiosk }: ScreenProps) {
  const { t } = kiosk;
  const inputId = useId();
  const [code, setCode] = useState("");
  const isComplete = code.replace(/[^0-9A-Za-z]/g, "").length === 8;

  return (
    <KioskMessage>
      <h1 className="text-3xl font-bold">{t("setupTitle")}</h1>
      <p className="text-lg text-on-surface-variant">{t("setupHint")}</p>
      <form
        className="flex w-full max-w-md flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (isComplete) void kiosk.connect(code);
        }}
      >
        <label htmlFor={inputId} className={FIELD_LABEL}>
          {t("setupCode")}
        </label>
        <input
          id={inputId}
          value={code}
          onChange={(event) => setCode(event.target.value.toUpperCase())}
          placeholder="ABCD-2345"
          maxLength={9}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          className="h-16 rounded-xl border border-outline bg-surface-container-lowest px-4 text-center text-2xl font-bold tracking-widest outline-none placeholder:text-outline-variant focus-visible:ring-3 focus-visible:ring-primary-container"
        />
        <KioskError>{kiosk.error}</KioskError>
        <KioskButton type="submit" disabled={!isComplete || kiosk.isBusy}>
          {t("setupConnect")}
        </KioskButton>
      </form>
      <LanguageButton kiosk={kiosk} />
    </KioskMessage>
  );
}
