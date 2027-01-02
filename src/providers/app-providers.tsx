"use client";

import { usePathname } from "next/navigation";

import { QueryProvider } from "@/providers/query-provider";
import { AuthProvider } from "@/providers/auth-provider";
import { BusinessProvider } from "@/providers/business-provider";
import { ActiveMemberProvider } from "@/providers/active-member-provider";
import { BusinessGate } from "@/components/layout/business-gate";
import { SupabaseGate } from "@/components/layout/supabase-gate";
import { AppNavProvider } from "@/providers/app-nav-provider";
import { ConfirmDrawerProvider } from "@/components/confirm-drawer";
import { ToastViewport } from "@/components/toast";
import { RecordTransactionModalProvider } from "@/features/transactions";
import { ConnectivityProvider } from "@/providers/connectivity-provider";
import { PwaInstallProvider } from "@/providers/pwa-install-provider";
import { AmountVisibilityProvider } from "@/providers/amount-visibility-provider";

type AppProvidersProps = {
  children: React.ReactNode;
};

export function AppProviders({ children }: AppProvidersProps) {
  // The customer tablet is never signed in, so it loads none of the shop's data.
  const isKiosk = usePathname() === "/kiosk";
  if (isKiosk) return children;

  return (
    <QueryProvider>
      <PwaInstallProvider>
        <AuthProvider>
          <BusinessProvider>
            <ActiveMemberProvider>
              <SupabaseGate>
                <BusinessGate>
                  <ConnectivityProvider>
                    <AppNavProvider>
                      <AmountVisibilityProvider>
                        <ConfirmDrawerProvider>
                          <RecordTransactionModalProvider>
                            {children}
                            <ToastViewport />
                          </RecordTransactionModalProvider>
                        </ConfirmDrawerProvider>
                      </AmountVisibilityProvider>
                    </AppNavProvider>
                  </ConnectivityProvider>
                </BusinessGate>
              </SupabaseGate>
            </ActiveMemberProvider>
          </BusinessProvider>
        </AuthProvider>
      </PwaInstallProvider>
    </QueryProvider>
  );
}
