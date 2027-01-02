"use client";

import { useId, useState } from "react";
import { ChevronRight, Store } from "lucide-react";

import { PaymentMethodVisual } from "@/components/payment-method-picker";
import {
  KioskButton,
  KioskChoice,
  KioskMessage,
  KioskScreen,
  KioskTotal,
} from "@/features/kiosk/components/kiosk-ui";
import { toAsciiDigits } from "@/features/kiosk/copy";
import type { Kiosk } from "@/features/kiosk/hooks/use-kiosk";
import { parseNprAmount } from "@/utils/money";

type ScreenProps = { kiosk: Kiosk };

const TIP_CHOICES = [20, 50, 100];
const MAX_TIP = 100_000;

export function VisitsScreen({ kiosk }: ScreenProps) {
  const { t, money, visits } = kiosk;

  return (
    <KioskScreen kiosk={kiosk} title={t("findYourself")} onBack={kiosk.reset}>
      {visits === null ? (
        kiosk.error ? null : (
          <p className="text-lg text-on-surface-variant">{t("loading")}</p>
        )
      ) : visits.length === 0 ? (
        <p className="text-lg text-on-surface-variant">{t("noVisits")}</p>
      ) : (
        <ul className="grid gap-4">
          {visits.map((visit) => (
            <li key={visit.id}>
              <button
                type="button"
                onClick={() => kiosk.openBill(visit)}
                className="squircle flex w-full items-center gap-5 bg-surface-container-low p-5 text-left transition-[scale] duration-150 active:scale-[0.99]"
              >
                <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-primary text-xl font-bold text-on-primary tabular-nums">
                  {t("number", { number: visit.ticket_number })}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-2xl font-semibold">
                    {visit.name}
                  </span>
                  <span className="block text-base text-on-surface-variant">
                    {visit.services.map((service) => service.name).join(" + ")}
                  </span>
                </span>
                <span className="text-xl font-semibold whitespace-nowrap tabular-nums">
                  {money(visit.subtotal)}
                </span>
                <ChevronRight
                  className="hidden size-6 shrink-0 text-on-surface-variant sm:block"
                  aria-hidden
                />
              </button>
            </li>
          ))}
        </ul>
      )}
    </KioskScreen>
  );
}

export function BillScreen({ kiosk }: ScreenProps) {
  const { t, money, bill, tip, menu } = kiosk;
  const otherTipId = useId();
  const [isOtherTip, setIsOtherTip] = useState(false);
  const [otherTip, setOtherTip] = useState("");
  if (!bill) return null;

  const methods = menu?.payment_methods ?? [];
  const total = bill.subtotal + tip;

  function chooseTip(amount: number) {
    setIsOtherTip(false);
    setOtherTip("");
    kiosk.setTip(amount);
  }

  return (
    <KioskScreen
      kiosk={kiosk}
      title={t("thanks", { name: bill.name.split(" ")[0] ?? "" })}
      onBack={() => kiosk.goTo("visits")}
      footer={
        <>
          <KioskTotal label={t("total")} amount={money(total)} />
          <KioskButton
            className="px-6 md:px-10"
            disabled={!kiosk.paymentMethodId || kiosk.isBusy}
            onClick={() => void kiosk.submitPayment()}
          >
            {kiosk.isBusy ? t("sending") : t("readyToPay", { amount: money(total) })}
          </KioskButton>
        </>
      }
    >
      <dl className="squircle bg-surface-container-low p-6 text-lg">
        {bill.services.map((service, index) => (
          <div key={index} className="flex justify-between gap-4 py-1.5">
            <dt className="min-w-0 break-words">{service.name}</dt>
            <dd className="whitespace-nowrap tabular-nums">{money(service.price)}</dd>
          </div>
        ))}
        {tip > 0 ? (
          <div className="flex justify-between gap-4 py-1.5">
            <dt>{t("tip")}</dt>
            <dd className="tabular-nums">{money(tip)}</dd>
          </div>
        ) : null}
      </dl>

      <section>
        <h2 className="mb-3 text-xl font-semibold">{t("howToPay")}</h2>
        {methods.length === 0 ? (
          <p className="text-lg text-on-surface-variant">{t("noMethods")}</p>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {methods.map((method) => (
              <KioskChoice
                key={method.id}
                selected={kiosk.paymentMethodId === method.id}
                onClick={() => kiosk.setPaymentMethodId(method.id)}
                className="flex min-h-20 items-center gap-3 py-4 pr-11 pl-4"
              >
                <PaymentMethodVisual methodCode={method.code} />
                <span className="min-w-0 text-lg font-medium break-words">
                  {method.code === "CASH" && kiosk.language === "ne"
                    ? t("cash")
                    : method.label}
                </span>
              </KioskChoice>
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-3 text-xl font-semibold">{t("addTip")}</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {[0, ...TIP_CHOICES].map((amount) => (
            <KioskChoice
              key={amount}
              selected={!isOtherTip && tip === amount}
              onClick={() => chooseTip(amount)}
              className="min-h-16 py-3 pr-11 pl-4 text-lg font-medium tabular-nums"
            >
              {amount === 0 ? t("noTip") : money(amount)}
            </KioskChoice>
          ))}
          <KioskChoice
            selected={isOtherTip}
            onClick={() => {
              setIsOtherTip(true);
              kiosk.setTip(0);
            }}
            className="min-h-16 py-3 pr-11 pl-4 text-lg font-medium"
          >
            {t("otherTip")}
          </KioskChoice>
        </div>
        {isOtherTip ? (
          <div className="mt-4 flex items-center gap-3">
            <label htmlFor={otherTipId} className="text-xl font-semibold">
              रू<span className="sr-only"> {t("otherTip")}</span>
            </label>
            <input
              id={otherTipId}
              autoFocus
              inputMode="numeric"
              autoComplete="off"
              maxLength={6}
              value={otherTip}
              onChange={(event) => {
                const digits = toAsciiDigits(event.target.value).replace(/\D/g, "");
                const amount = Math.min(parseNprAmount(digits), MAX_TIP);
                setOtherTip(digits === "" ? "" : String(amount));
                kiosk.setTip(amount);
              }}
              className="h-16 w-44 rounded-xl border border-outline bg-surface-container-lowest px-5 text-xl tabular-nums outline-none focus-visible:ring-3 focus-visible:ring-primary-container"
            />
          </div>
        ) : null}
      </section>
    </KioskScreen>
  );
}

export function PayAtCounterScreen({ kiosk }: ScreenProps) {
  const { t, money, payment, menu, bill } = kiosk;
  if (!payment) return null;
  const method = menu?.payment_methods.find((m) => m.id === kiosk.paymentMethodId);
  const methodLabel =
    method?.code === "CASH" && kiosk.language === "ne" ? t("cash") : method?.label;

  return (
    <KioskMessage>
      <Store className="size-16 text-primary" strokeWidth={1.5} aria-hidden />
      <h1 className="text-3xl font-bold md:text-4xl">{t("payAtCounter")}</h1>
      <div className="squircle w-full max-w-md bg-surface-container-low px-8 py-6">
        <p className="text-5xl font-bold whitespace-nowrap text-primary tabular-nums md:text-6xl">
          {money(payment.total)}
        </p>
        {methodLabel ? (
          <p className="mt-3 text-xl font-medium">
            {t("payWith", { method: methodLabel })}
          </p>
        ) : null}
      </div>
      <p className="text-lg text-on-surface-variant">
        {t("staffKnows", { number: payment.ticket_number })}
      </p>
      <p className="text-lg font-medium">
        {t("thanks", { name: bill?.name.split(" ")[0] ?? "" })}
      </p>
      <KioskButton onClick={kiosk.reset}>{t("done")}</KioskButton>
    </KioskMessage>
  );
}
