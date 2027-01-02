"use client";

import type { ComponentType } from "react";

import {
  CheckedInScreen,
  DetailsScreen,
  ServicesScreen,
  WelcomeScreen,
} from "@/features/kiosk/components/check-in-screens";
import { KioskButton } from "@/features/kiosk/components/kiosk-ui";
import {
  BillScreen,
  PayAtCounterScreen,
  VisitsScreen,
} from "@/features/kiosk/components/pay-screens";
import {
  LoadingScreen,
  SetupScreen,
  SignedInScreen,
  UnavailableScreen,
} from "@/features/kiosk/components/setup-screens";
import { useKiosk, type Kiosk, type KioskStep } from "@/features/kiosk/hooks/use-kiosk";

const SCREENS: Record<KioskStep, ComponentType<{ kiosk: Kiosk }>> = {
  loading: LoadingScreen,
  signedIn: SignedInScreen,
  setup: SetupScreen,
  unavailable: UnavailableScreen,
  welcome: WelcomeScreen,
  services: ServicesScreen,
  details: DetailsScreen,
  checkedIn: CheckedInScreen,
  visits: VisitsScreen,
  bill: BillScreen,
  payAtCounter: PayAtCounterScreen,
};

/** The customer tablet at /kiosk. It runs outside the signed-in app. */
export function KioskApp() {
  const kiosk = useKiosk();
  const Screen = SCREENS[kiosk.step];

  return (
    <div
      lang={kiosk.language}
      className="min-h-[100dvh] touch-manipulation overscroll-none bg-surface text-on-surface select-none [&_input]:select-text"
    >
      <Screen key={kiosk.step} kiosk={kiosk} />
      {kiosk.idleWarning ? (
        <div className="modal-overlay fixed inset-0 z-50 flex items-center justify-center p-6">
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="kiosk-idle-title"
            className="dialog-panel squircle flex max-w-md flex-col items-center gap-5 bg-surface-container-lowest p-8 text-center"
          >
            <h2 id="kiosk-idle-title" className="text-2xl font-bold">
              {kiosk.t("moreTime")}
            </h2>
            <p className="text-lg text-on-surface-variant">{kiosk.t("moreTimeHint")}</p>
            <KioskButton autoFocus onClick={kiosk.keepGoing}>
              {kiosk.t("moreTimeYes")}
            </KioskButton>
          </div>
        </div>
      ) : null}
    </div>
  );
}
