"use client";

import { useId } from "react";
import { CircleCheck, Hand, Wallet } from "lucide-react";

import {
  KioskButton,
  KioskChoice,
  KioskMessage,
  KioskScreen,
  KioskTotal,
  LanguageButton,
} from "@/features/kiosk/components/kiosk-ui";
import type { Kiosk } from "@/features/kiosk/hooks/use-kiosk";
import { getServiceIconComponent } from "@/constants/service-icons";

type ScreenProps = { kiosk: Kiosk };

const FIELD_INPUT =
  "h-16 w-full rounded-xl border border-outline bg-surface-container-lowest px-5 text-xl text-on-surface outline-none focus-visible:ring-3 focus-visible:ring-primary-container";

export function WelcomeScreen({ kiosk }: ScreenProps) {
  const { t } = kiosk;
  const actions = [
    {
      key: "in",
      icon: Hand,
      title: t("checkIn"),
      hint: t("checkInHint"),
      onClick: () => kiosk.goTo("services"),
      className: "bg-primary text-on-primary",
      hintClassName: "text-on-primary-container",
    },
    {
      key: "out",
      icon: Wallet,
      title: t("checkOut"),
      hint: t("checkOutHint"),
      onClick: () => kiosk.goTo("visits"),
      className: "bg-surface-container-high text-on-surface",
      hintClassName: "text-on-surface-variant",
    },
  ];

  return (
    <main className="mx-auto flex min-h-[100dvh] w-full max-w-5xl animate-page-enter flex-col gap-8 p-6 md:p-10">
      <div className="flex justify-end">
        <LanguageButton kiosk={kiosk} />
      </div>
      <div>
        <p className="text-2xl text-on-surface-variant">{t("welcome")}</p>
        <h1 className="mt-1 text-4xl leading-tight font-bold text-balance text-primary md:text-6xl">
          {kiosk.menu?.shop_name}
        </h1>
        <p className="mt-4 text-xl text-on-surface-variant">{t("welcomeHint")}</p>
      </div>
      <div className="grid flex-1 gap-5 md:max-h-96 md:grid-cols-2">
        {actions.map(({ key, icon: Icon, title, hint, ...action }) => (
          <button
            key={key}
            type="button"
            onClick={action.onClick}
            className={`squircle flex min-h-44 flex-col justify-between gap-6 p-7 text-left transition-[scale] duration-150 active:scale-[0.98] md:p-9 ${action.className}`}
          >
            <Icon className="size-12 md:size-14" strokeWidth={1.5} aria-hidden />
            <span>
              <span className="block text-3xl font-bold md:text-4xl">{title}</span>
              <span className={`mt-2 block text-lg ${action.hintClassName}`}>
                {hint}
              </span>
            </span>
          </button>
        ))}
      </div>
    </main>
  );
}

export function ServicesScreen({ kiosk }: ScreenProps) {
  const { t, money, menu, draft } = kiosk;
  const services = menu?.services ?? [];

  return (
    <KioskScreen
      kiosk={kiosk}
      title={t("pickServices")}
      hint={services.length > 0 ? t("pickServicesHint") : undefined}
      step={t("step", { current: 1, total: 2 })}
      onBack={kiosk.reset}
      footer={
        <>
          <KioskTotal label={t("total")} amount={money(kiosk.draftTotal)} />
          <KioskButton
            disabled={draft.serviceIds.length === 0}
            onClick={() => kiosk.goTo("details")}
          >
            {t("next")}
          </KioskButton>
        </>
      }
    >
      {services.length === 0 ? (
        <p className="text-lg text-on-surface-variant">{t("noServices")}</p>
      ) : (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
          {services.map((service) => {
            const Icon = getServiceIconComponent(service.icon);
            return (
              <KioskChoice
                key={service.id}
                selected={draft.serviceIds.includes(service.id)}
                onClick={() => kiosk.toggleService(service.id)}
                className="flex min-h-40 flex-col justify-between gap-4 p-5"
              >
                <Icon className="size-9 text-primary" strokeWidth={1.5} aria-hidden />
                <span>
                  <span className="block text-lg leading-snug font-semibold break-words">
                    {service.name}
                  </span>
                  <span className="mt-1 block text-lg tabular-nums text-on-surface-variant">
                    {money(service.price)}
                  </span>
                </span>
              </KioskChoice>
            );
          })}
        </div>
      )}
    </KioskScreen>
  );
}

export function DetailsScreen({ kiosk }: ScreenProps) {
  const { t, money, draft } = kiosk;
  const formId = useId();
  const nameId = useId();
  const phoneId = useId();

  return (
    <KioskScreen
      kiosk={kiosk}
      title={t("yourDetails")}
      step={t("step", { current: 2, total: 2 })}
      onBack={() => kiosk.goTo("services")}
      footer={
        <>
          <KioskTotal label={t("total")} amount={money(kiosk.draftTotal)} />
          <KioskButton type="submit" form={formId} disabled={kiosk.isBusy}>
            {t(kiosk.isBusy ? "sending" : "takeTicket")}
          </KioskButton>
        </>
      }
    >
      <form
        id={formId}
        noValidate
        className="flex max-w-xl flex-col gap-6"
        onSubmit={(event) => {
          event.preventDefault();
          if (!kiosk.isBusy) void kiosk.submitCheckIn();
        }}
      >
        <div className="space-y-2">
          <label htmlFor={nameId} className="block text-base font-medium">
            {t("name")}
          </label>
          <input
            id={nameId}
            autoFocus
            value={draft.name}
            onChange={(event) => kiosk.editDetails({ name: event.target.value })}
            maxLength={60}
            autoComplete="off"
            autoCapitalize="words"
            className={FIELD_INPUT}
          />
        </div>
        <div className="space-y-2">
          <label htmlFor={phoneId} className="block text-base font-medium">
            {t("phone")}
          </label>
          <input
            id={phoneId}
            type="tel"
            inputMode="numeric"
            value={draft.phone}
            onChange={(event) => kiosk.editDetails({ phone: event.target.value })}
            maxLength={16}
            autoComplete="off"
            className={FIELD_INPUT}
          />
          <p className="text-base text-on-surface-variant">{t("phoneHint")}</p>
        </div>
      </form>
    </KioskScreen>
  );
}

export function CheckedInScreen({ kiosk }: ScreenProps) {
  const { t, ticket } = kiosk;
  if (!ticket) return null;
  const firstName = kiosk.draft.name.trim().split(/\s+/)[0] ?? "";

  return (
    <KioskMessage>
      <CircleCheck className="size-16 text-secondary" strokeWidth={1.5} aria-hidden />
      <h1 className="text-3xl font-bold break-words">
        {t("checkedIn", { name: firstName })}
      </h1>
      <div className="squircle w-full max-w-sm bg-surface-container-low px-8 py-6">
        <p className="text-lg text-on-surface-variant">{t("yourNumber")}</p>
        <p className="text-8xl leading-tight font-bold text-primary tabular-nums">
          {t("number", { number: ticket.ticket_number })}
        </p>
      </div>
      <p className="text-xl font-medium">
        {ticket.ahead === 0 ? t("aheadNone") : t("aheadSome", { count: ticket.ahead })}
      </p>
      <p className="text-lg text-on-surface-variant">{t("payLater")}</p>
      <KioskButton onClick={kiosk.reset}>{t("done")}</KioskButton>
    </KioskMessage>
  );
}
