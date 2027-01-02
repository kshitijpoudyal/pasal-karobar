import { describe, expect, it } from "vitest";

import { formatCompactNpr, formatNpr, maskFormattedAmount } from "@/utils/format";

describe("rupee amounts", () => {
  it("groups by lakh and crore", () => {
    expect(formatNpr(2790)).toBe("रू 2,790");
    expect(formatNpr(1252000)).toBe("रू 12,52,000");
  });

  it("stays exact below one lakh and shortens above it", () => {
    expect(formatCompactNpr(2790)).toBe("रू 2,790");
    expect(formatCompactNpr(99999)).toBe("रू 99,999");
    expect(formatCompactNpr(125200)).toBe("रू 1.25 lakh");
    expect(formatCompactNpr(9999999)).toBe("रू 1 crore");
    expect(formatCompactNpr(12500000)).toBe("रू 1.25 crore");
  });

  it("treats losses the same way", () => {
    expect(formatCompactNpr(-2790)).toBe("रू -2,790");
    expect(formatCompactNpr(-125200)).toBe("रू -1.25 lakh");
  });

  it("hides digits but keeps the shape", () => {
    expect(maskFormattedAmount("रू 1.25 lakh")).toBe("रू X.XX lakh");
  });
});
