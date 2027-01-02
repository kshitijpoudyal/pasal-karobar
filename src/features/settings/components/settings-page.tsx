"use client";

import { AppShell } from "@/components/layout/app-shell";
import { BusinessIdentitySection } from "@/features/settings/components/business-identity-section";
import { KioskSection } from "@/features/settings/components/kiosk-section";
import { PaymentMethodsSection } from "@/features/settings/components/payment-methods-section";
import { ServiceCatalogSection } from "@/features/settings/components/service-catalog-section";
import { StaffLinkSection } from "@/features/settings/components/staff-link-section";
import { PwaInstallCard } from "@/components/pwa/pwa-install-card";
import { useActiveMember } from "@/providers/active-member-provider";

export function SettingsPage() {
  const { canEditSettings, isOwner } = useActiveMember();

  return (
    <AppShell
      desktopHeaderTitle="Settings"
      shellClassName="text-on-surface selection:bg-primary-fixed selection:text-on-primary-fixed"
      mainClassName="overflow-y-auto"
    >
      <div className="px-5 pt-6 pb-8 lg:space-y-12 lg:px-12 lg:pt-12 lg:pb-16">
        <section className="mb-8 lg:hidden">
          <h2 className="font-headline text-[28px] leading-tight font-medium text-primary">
            Settings
          </h2>
          <p className="font-body-md mt-2 text-on-surface-variant">
            {canEditSettings
              ? "Manage your business configuration and service offerings."
              : "View-only access. Ask your shop owner to change settings."}
          </p>
        </section>
        <div className="space-y-8 lg:space-y-12">
          <PwaInstallCard />
          <BusinessIdentitySection />
          {isOwner ? <StaffLinkSection /> : null}
          {isOwner ? <KioskSection /> : null}
          <ServiceCatalogSection />
          <PaymentMethodsSection />
        </div>
      </div>
    </AppShell>
  );
}
