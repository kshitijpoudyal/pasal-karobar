export type TransactionType = "INCOME" | "EXPENSE";

export type PaymentMethod =
  "CASH" | "ESEWA" | "KHALTI" | "FONEPAY" | "BANK_TRANSFER" | "OTHER";

export type BusinessType =
  "BARBER" | "SALON" | "GROCERY" | "PHARMACY" | "RESTAURANT" | "OTHER";

export type CalendarSystem = "AD" | "BS";

export type BusinessRecord = {
  id: string;
  name: string;
  created_at: string;
  updated_at: string;
};

/** Shop row plus profile fields loaded from `business_settings`. */
export type Business = BusinessRecord & {
  business_type: BusinessType;
  calendar_system: CalendarSystem;
  currency: string;
  timezone: string;
};

export type BusinessInsert = {
  name: string;
  business_type?: BusinessType;
  calendar_system?: CalendarSystem;
  currency?: string;
  timezone?: string;
  /** Owner display name stored in profiles during shop creation. */
  display_name?: string;
};

export type BusinessUpdate = Partial<{
  name: string;
  business_type: BusinessType;
  calendar_system: CalendarSystem;
  currency: string;
  timezone: string;
}>;

export type ServiceRecord = {
  id: string;
  business_id: string;
  name: string;
  default_price: number;
  icon: string | null;
  color: string | null;
  display_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type ServiceInsert = Pick<
  ServiceRecord,
  "business_id" | "name" | "default_price"
> &
  Partial<Pick<ServiceRecord, "icon" | "color" | "display_order" | "is_active">>;

export type ServiceUpdate = Partial<
  Pick<
    ServiceRecord,
    "name" | "default_price" | "icon" | "color" | "display_order" | "is_active"
  >
>;

export type ExpenseCategory = {
  id: string;
  business_id: string;
  name: string;
  icon: string | null;
  color: string | null;
  display_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type ExpenseCategoryInsert = Pick<ExpenseCategory, "business_id" | "name"> &
  Partial<Pick<ExpenseCategory, "icon" | "color" | "display_order" | "is_active">>;

export type ExpenseCategoryUpdate = Partial<
  Pick<ExpenseCategory, "name" | "icon" | "color" | "display_order" | "is_active">
>;

export type BusinessPaymentMethodRecord = {
  id: string;
  business_id: string;
  method_code: PaymentMethod;
  label: string;
  display_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type BusinessPaymentMethodInsert = Pick<
  BusinessPaymentMethodRecord,
  "business_id" | "method_code" | "label"
> &
  Partial<Pick<BusinessPaymentMethodRecord, "display_order" | "is_active">>;

export type BusinessPaymentMethodUpdate = Partial<
  Pick<
    BusinessPaymentMethodRecord,
    "method_code" | "label" | "display_order" | "is_active"
  >
>;

export type Customer = {
  id: string;
  business_id: string;
  phone: string;
  phone_normalized: string;
  name: string | null;
  profile_note: string | null;
  first_visit_at: string | null;
  created_at: string;
  updated_at: string;
};

export type CustomerInsert = Pick<
  Customer,
  "business_id" | "phone" | "phone_normalized"
> &
  Partial<Pick<Customer, "name" | "first_visit_at" | "profile_note">>;

export type CustomerUpdate = Partial<
  Pick<
    Customer,
    "phone" | "phone_normalized" | "name" | "first_visit_at" | "profile_note"
  >
>;

export type CustomerPhoto = {
  id: string;
  business_id: string;
  customer_id: string;
  storage_path: string;
  caption: string | null;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

export type CustomerPhotoInsert = Pick<
  CustomerPhoto,
  "business_id" | "customer_id" | "storage_path" | "sort_order"
> &
  Partial<Pick<CustomerPhoto, "caption">> & { id?: string };

export type CustomerPhotoUpdate = Partial<
  Pick<CustomerPhoto, "caption" | "sort_order">
>;

/** Row plus signed URL for display (client-only enrichment). */
export type CustomerPhotoWithUrl = CustomerPhoto & {
  signed_url: string;
};

export type MemberRole = "OWNER" | "STAFF";

export type Profile = {
  id: string;
  display_name: string;
  email: string | null;
  created_at: string;
  updated_at: string;
};

export type ProfileInsert = Pick<Profile, "id" | "display_name"> &
  Partial<Pick<Profile, "email">>;

export type ProfileUpdate = Partial<Pick<Profile, "display_name" | "email">>;

export type Transaction = {
  id: string;
  business_id: string;
  type: TransactionType;
  service_id: string | null;
  expense_category_id: string | null;
  customer_id: string | null;
  recorded_by_user_id: string | null;
  subtotal: number;
  tip: number;
  total: number;
  payment_method: PaymentMethod;
  note: string | null;
  transaction_date: string;
  created_at: string;
  updated_at: string;
};

export type IncomeTransactionInsert = {
  business_id: string;
  type: "INCOME";
  service_id: string;
  customer_id?: string | null;
  subtotal: number;
  tip?: number;
  total: number;
  payment_method: PaymentMethod;
  note?: string | null;
  transaction_date: string;
};

export type ExpenseTransactionInsert = {
  business_id: string;
  type: "EXPENSE";
  expense_category_id: string;
  subtotal: number;
  total: number;
  payment_method: PaymentMethod;
  note?: string | null;
  transaction_date: string;
};

export type TransactionRowInsert = {
  business_id: string;
  type: TransactionType;
  service_id?: string | null;
  expense_category_id?: string | null;
  customer_id?: string | null;
  recorded_by_user_id?: string | null;
  subtotal: number;
  tip?: number;
  total: number;
  payment_method: PaymentMethod;
  note?: string | null;
  transaction_date: string;
};

export type TransactionInsert = IncomeTransactionInsert | ExpenseTransactionInsert;

export type TransactionUpdate = Partial<
  Pick<
    Transaction,
    | "service_id"
    | "expense_category_id"
    | "customer_id"
    | "subtotal"
    | "tip"
    | "total"
    | "payment_method"
    | "note"
    | "transaction_date"
  >
>;

export type BusinessSetting = {
  business_id: string;
  setting_key: string;
  setting_value: string;
};

export type BusinessMember = {
  id: string;
  business_id: string;
  user_id: string;
  role: MemberRole;
  created_at: string;
};

export type StaffMemberRow = BusinessMember & {
  profile: Profile | null;
};

/** A customer tablet. The pairing code and token hashes are not readable by members. */
export type KioskDevice = {
  id: string;
  business_id: string;
  name: string;
  pairing_expires_at: string | null;
  paired_at: string | null;
  last_seen_at: string | null;
  created_at: string;
};

export type KioskVisitStatus = "WAITING" | "READY_TO_PAY" | "PAID" | "REMOVED";

export type KioskVisit = {
  id: string;
  business_id: string;
  kiosk_device_id: string | null;
  visit_date: string;
  ticket_number: number;
  customer_name: string;
  phone_normalized: string | null;
  subtotal: number;
  tip: number;
  payment_method_id: string | null;
  status: KioskVisitStatus;
  transaction_id: string | null;
  created_at: string;
  updated_at: string;
};

export type KioskVisitServiceRow = {
  id: string;
  visit_id: string;
  service_id: string | null;
  service_name: string;
  price: number;
  display_order: number;
};

export type KioskVisitWithServices = KioskVisit & {
  services: Pick<KioskVisitServiceRow, "service_name" | "price" | "display_order">[];
};

export type KioskPairingCode = { id: string; code: string; expires_at: string };

/** What the signed-out tablet may see of the shop. */
export type KioskMenu = {
  shop_name: string;
  services: { id: string; name: string; price: number; icon: string | null }[];
  payment_methods: { id: string; code: PaymentMethod; label: string }[];
};

export type KioskTicket = {
  id: string;
  ticket_number: number;
  subtotal: number;
  ahead: number;
};

/** `name` is the first name and last initial only. */
export type KioskOpenVisit = {
  id: string;
  ticket_number: number;
  name: string;
  subtotal: number;
  services: { name: string; price: number }[];
};

export type KioskPaymentRequest = { ticket_number: number; total: number };

export type Database = {
  public: {
    Tables: {
      business: {
        Row: BusinessRecord;
        Insert: Pick<BusinessRecord, "name"> & {
          id?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Pick<BusinessRecord, "name">>;
        Relationships: [];
      };
      services: {
        Row: ServiceRecord;
        Insert: ServiceInsert & { id?: string };
        Update: ServiceUpdate;
        Relationships: [];
      };
      expense_categories: {
        Row: ExpenseCategory;
        Insert: ExpenseCategoryInsert & { id?: string };
        Update: ExpenseCategoryUpdate;
        Relationships: [];
      };
      business_payment_methods: {
        Row: BusinessPaymentMethodRecord;
        Insert: BusinessPaymentMethodInsert & { id?: string };
        Update: BusinessPaymentMethodUpdate;
        Relationships: [];
      };
      customers: {
        Row: Customer;
        Insert: CustomerInsert & { id?: string };
        Update: CustomerUpdate;
        Relationships: [];
      };
      customer_photos: {
        Row: CustomerPhoto;
        Insert: CustomerPhotoInsert;
        Update: CustomerPhotoUpdate;
        Relationships: [];
      };
      transactions: {
        Row: Transaction;
        Insert: TransactionRowInsert & { id?: string };
        Update: TransactionUpdate;
        Relationships: [];
      };
      profiles: {
        Row: Profile;
        Insert: ProfileInsert;
        Update: ProfileUpdate;
        Relationships: [];
      };
      business_settings: {
        Row: BusinessSetting;
        Insert: BusinessSetting;
        Update: Partial<Pick<BusinessSetting, "setting_value">>;
        Relationships: [];
      };
      business_members: {
        Row: BusinessMember;
        Insert: Omit<BusinessMember, "id" | "created_at"> & {
          id?: string;
          created_at?: string;
        };
        Update: Partial<Pick<BusinessMember, "role">>;
        Relationships: [];
      };
      kiosk_devices: {
        Row: KioskDevice;
        Insert: never;
        Update: never;
        Relationships: [];
      };
      kiosk_visits: {
        Row: KioskVisit;
        Insert: never;
        Update: Partial<Pick<KioskVisit, "status">>;
        Relationships: [];
      };
      kiosk_visit_services: {
        Row: KioskVisitServiceRow;
        Insert: never;
        Update: never;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      is_business_member: {
        Args: { p_business_id: string };
        Returns: boolean;
      };
      create_business_for_owner: {
        Args: {
          p_name: string;
          p_business_type?: BusinessType;
          p_currency?: string;
          p_timezone?: string;
          p_display_name?: string | null;
        };
        Returns: BusinessRecord;
      };
      is_business_owner: {
        Args: { p_business_id: string };
        Returns: boolean;
      };
      create_kiosk_device: {
        Args: { p_business_id: string; p_name: string };
        Returns: KioskPairingCode;
      };
      kiosk_pair: { Args: { p_code: string }; Returns: string };
      kiosk_menu: { Args: { p_token: string }; Returns: KioskMenu };
      kiosk_check_in: {
        Args: {
          p_token: string;
          p_request_id: string;
          p_name: string;
          p_phone: string | null;
          p_service_ids: string[];
        };
        Returns: KioskTicket;
      };
      kiosk_open_visits: { Args: { p_token: string }; Returns: KioskOpenVisit[] };
      kiosk_request_payment: {
        Args: {
          p_token: string;
          p_visit_id: string;
          p_payment_method_id: string;
          p_tip: number;
        };
        Returns: KioskPaymentRequest;
      };
      kiosk_record_payment: {
        Args: {
          p_visit_id: string;
          p_payment_method_id: string;
          p_subtotal: number;
          p_tip: number;
        };
        Returns: string;
      };
    };
    Enums: {
      transaction_type: TransactionType;
      payment_method: PaymentMethod;
      business_type: BusinessType;
      member_role: MemberRole;
    };
    CompositeTypes: Record<string, never>;
  };
};

export type Tables<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Row"];

export type TablesInsert<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Insert"];

export type TablesUpdate<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Update"];
