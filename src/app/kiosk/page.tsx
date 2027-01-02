import type { Metadata } from "next";

import { KioskApp } from "@/features/kiosk";

export const metadata: Metadata = {
  title: "Kiosk",
  robots: { index: false },
};

export default function KioskRoutePage() {
  return <KioskApp />;
}
