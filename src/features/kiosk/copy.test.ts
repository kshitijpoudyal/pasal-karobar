import { describe, expect, it } from "vitest";

import {
  KIOSK_COPY,
  kioskTranslator,
  toAsciiDigits,
  type KioskCopyKey,
} from "@/features/kiosk/copy";

const placeholders = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort();

describe("kiosk copy", () => {
  it("has the same keys and placeholders in both languages", () => {
    expect(Object.keys(KIOSK_COPY.en)).toEqual(Object.keys(KIOSK_COPY.ne));
    for (const key of Object.keys(KIOSK_COPY.ne) as KioskCopyKey[]) {
      expect(placeholders(KIOSK_COPY.en[key]), key).toEqual(
        placeholders(KIOSK_COPY.ne[key]),
      );
    }
  });

  it("fills placeholders and uses Nepali digits only in Nepali", () => {
    expect(kioskTranslator("ne")("step", { current: 1, total: 2 })).toBe("चरण १ / २");
    expect(kioskTranslator("en")("step", { current: 1, total: 2 })).toBe("Step 1 of 2");
  });

  it("reads numbers typed on a Nepali keyboard", () => {
    expect(toAsciiDigits("९८४१२३४५६७")).toBe("9841234567");
  });
});
