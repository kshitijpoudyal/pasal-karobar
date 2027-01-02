import { beforeEach, describe, expect, it, vi } from "vitest";

import type { BusinessRepository } from "@/repository/business.repository";
import type { BusinessSettingRepository } from "@/repository/business-setting.repository";
import { BusinessService } from "@/services/business.service";
import type { ExpenseCategoryService } from "@/services/expense-category.service";
import { DEFAULT_BOOTSTRAP_BUSINESS } from "@/services/onboarding-defaults";
import type { OwnerGuard } from "@/services/owner-guard";
import type { ServiceCatalogService } from "@/services/service-catalog.service";

const record = {
  id: "shop-1",
  name: "Existing shop",
  created_at: "2026-01-01T00:00:00Z",
  updated_at: "2026-01-01T00:00:00Z",
};

describe("BusinessService.ensureForCurrentUser", () => {
  const repository = {
    listForCurrentUser: vi.fn(),
    findById: vi.fn(),
    create: vi.fn(),
  };
  const settings = {
    listByBusinessIds: vi.fn().mockResolvedValue([]),
    listByBusinessId: vi.fn().mockResolvedValue([]),
    upsertMany: vi.fn().mockResolvedValue([]),
  };
  const catalog = {
    listByBusinessId: vi.fn().mockResolvedValue([{ id: "seeded" }]),
    create: vi.fn(),
  };
  const service = new BusinessService(
    repository as unknown as BusinessRepository,
    settings as unknown as BusinessSettingRepository,
    catalog as unknown as ServiceCatalogService,
    catalog as unknown as ExpenseCategoryService,
    {} as OwnerGuard,
  );

  beforeEach(() => {
    repository.listForCurrentUser.mockReset();
    repository.create.mockReset().mockResolvedValue(record);
    repository.findById.mockReset().mockResolvedValue(record);
  });

  it("creates a shop when the user has none", async () => {
    repository.listForCurrentUser.mockResolvedValue([]);
    await service.ensureForCurrentUser(DEFAULT_BOOTSTRAP_BUSINESS);
    expect(repository.create).toHaveBeenCalledTimes(1);
  });

  it("returns the existing shop instead of creating another", async () => {
    repository.listForCurrentUser.mockResolvedValue([record]);
    const business = await service.ensureForCurrentUser(DEFAULT_BOOTSTRAP_BUSINESS);
    expect(business.id).toBe("shop-1");
    expect(repository.create).not.toHaveBeenCalled();
  });

  it("creates nothing when the shop list cannot be read", async () => {
    repository.listForCurrentUser.mockRejectedValue(new Error("permission denied"));
    await expect(
      service.ensureForCurrentUser(DEFAULT_BOOTSTRAP_BUSINESS),
    ).rejects.toThrow("permission denied");
    expect(repository.create).not.toHaveBeenCalled();
  });
});
