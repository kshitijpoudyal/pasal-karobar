import type { TransactionListFilters } from "@/repository";

export const staffQueryKeys = {
  all: ["staff"] as const,
  list: (businessId: string) =>
    [...staffQueryKeys.all, "list", businessId] as const,
  stats: (businessId: string, timeframe: string, calendarSystem: string) =>
    [...staffQueryKeys.all, "stats", businessId, timeframe, calendarSystem] as const,
};

export const queryKeys = {
  business: {
    all: ["business"] as const,
    list: () => [...queryKeys.business.all, "list"] as const,
    detail: (id: string) => [...queryKeys.business.all, "detail", id] as const,
  },
  serviceCatalog: {
    all: ["service-catalog"] as const,
    list: (businessId: string) =>
      [...queryKeys.serviceCatalog.all, "list", businessId] as const,
    detail: (id: string) => [...queryKeys.serviceCatalog.all, "detail", id] as const,
  },
  expenseCategory: {
    all: ["expense-category"] as const,
    list: (businessId: string) =>
      [...queryKeys.expenseCategory.all, "list", businessId] as const,
    detail: (id: string) => [...queryKeys.expenseCategory.all, "detail", id] as const,
  },
  businessPaymentMethod: {
    all: ["business-payment-method"] as const,
    list: (businessId: string) =>
      [...queryKeys.businessPaymentMethod.all, "list", businessId] as const,
  },
  transactions: {
    all: ["transactions"] as const,
    list: (businessId: string, filters?: TransactionListFilters) =>
      [...queryKeys.transactions.all, "list", businessId, filters ?? {}] as const,
    incomeSummary: (businessId: string) =>
      [...queryKeys.transactions.all, "income-summary", businessId] as const,
    detail: (id: string) => [...queryKeys.transactions.all, "detail", id] as const,
  },
  businessSettings: {
    all: ["business-settings"] as const,
    list: (businessId: string) =>
      [...queryKeys.businessSettings.all, "list", businessId] as const,
    detail: (businessId: string, settingKey: string) =>
      [...queryKeys.businessSettings.all, "detail", businessId, settingKey] as const,
  },
  dashboard: {
    all: ["dashboard"] as const,
    summary: (businessId: string) =>
      [...queryKeys.dashboard.all, "summary", businessId] as const,
  },
  customers: {
    all: ["customers"] as const,
    list: (businessId: string) =>
      [...queryKeys.customers.all, "list", businessId] as const,
    detail: (id: string) => [...queryKeys.customers.all, "detail", id] as const,
    pendingLabels: (businessId: string) =>
      [...queryKeys.customers.all, "pending-labels", businessId] as const,
  },
  customerPhotos: {
    all: ["customer-photos"] as const,
    list: (customerId: string) =>
      [...queryKeys.customerPhotos.all, "list", customerId] as const,
  },
  members: {
    all: ["members"] as const,
    active: (businessId: string, userId: string) =>
      [...queryKeys.members.all, "active", businessId, userId] as const,
  },
  profiles: {
    all: ["profiles"] as const,
    byIds: (userIds: string[]) =>
      [...queryKeys.profiles.all, "by-ids", ...userIds] as const,
  },
  staff: staffQueryKeys,
  kiosk: {
    all: ["kiosk"] as const,
    devices: (businessId: string) =>
      [...queryKeys.kiosk.all, "devices", businessId] as const,
    openVisits: (businessId: string, dateKey: string) =>
      [...queryKeys.kiosk.all, "open-visits", businessId, dateKey] as const,
  },
} as const;
