# Database

**Database:** PostgreSQL  
**Backend:** Supabase  
**Version:** MVP

---

# Design Principles

- UUID primary keys
- Soft deletes where appropriate
- `created_at`
- `updated_at`
- Foreign Keys
- Indexes
- Multi-tenant ready

---

# Relationships

```
Business
├── Services
├── Expense Categories
├── Customers
├── Transactions
└── Business Settings
```

---

# Tables

## `business`

| Column     | Notes |
| ---------- | ----- |
| id         |       |
| name       |       |
| created_at |       |
| updated_at |       |

Shop profile fields **`business_type`**, **`currency`**, and **`timezone`** live in [`business_settings`](#business_settings) (keys of the same name). The app hydrates them onto the `Business` type after load.

---

## `business_settings`

| Column        | Notes |
| ------------- | ----- |
| business_id   |       |
| setting_key   |       |
| setting_value |       |

Primary key: `(business_id, setting_key)`.

**Profile keys (MVP):**

| setting_key     | Example value    |
| --------------- | ---------------- |
| `business_type` | `BARBER`         |
| `currency`      | `NPR`            |
| `timezone`      | `Asia/Kathmandu` |

---

## `services`

| Column        | Notes |
| ------------- | ----- |
| id            |       |
| business_id   |       |
| name          |       |
| default_price |       |
| icon          |       |
| color         |       |
| display_order |       |
| is_active     |       |
| created_at    |       |
| updated_at    |       |

**Remove from catalog (app):** sets `is_active = false` (soft remove). Income rows keep their `service_id`; no FK cascade or check-constraint updates.

---

## `expense_categories`

| Column        | Notes |
| ------------- | ----- |
| id            |       |
| business_id   |       |
| name          |       |
| icon          |       |
| color         |       |
| display_order |       |
| is_active     |       |
| created_at    |       |
| updated_at    |       |

---

## `customers`

| Column           | Notes                                                    |
| ---------------- | -------------------------------------------------------- |
| id               |                                                          |
| business_id      |                                                          |
| phone            | Display formatting (as entered)                          |
| phone_normalized | Dedup key; unique per business (10-digit Nepal mobile)   |
| name             | Optional profile label                                   |
| profile_note     | Optional free-text note (hairstyle preferences, etc.)    |
| first_visit_at   | First linked income; used for new vs returning analytics |
| created_at       |                                                          |
| updated_at       |                                                          |

Unique: `(business_id, phone_normalized)`.

Phone normalization (app): strip spaces/dashes; accept `98xxxxxxxx`, `977…`, `+977…`; store **`phone_normalized`** as 10 digits (e.g. `9841234567`).

---

## `customer_photos`

Hairstyle reference images for a customer profile (max **5** per customer enforced in app).

| Column       | Notes                                   |
| ------------ | --------------------------------------- |
| id           |                                         |
| business_id  |                                         |
| customer_id  | FK → `customers` (CASCADE on delete)    |
| storage_path | Key in Storage bucket `customer-photos` |
| caption      | Optional label (e.g. “Fade”)            |
| sort_order   | `0`–`4` display order                   |
| created_at   |                                         |
| updated_at   |                                         |

Files live in private bucket **`customer-photos`** at path `{business_id}/{customer_id}/{photo_id}.{ext}`. RLS on `storage.objects` uses `is_business_member` on the first path segment.

---

## `transactions`

| Column              | Notes                                        |
| ------------------- | -------------------------------------------- |
| id                  |                                              |
| business_id         |                                              |
| type                |                                              |
| service_id          |                                              |
| expense_category_id |                                              |
| customer_id         | Optional; income only (links to `customers`) |
| recorded_by_user_id | Optional; FK → `auth.users`; set by DB trigger on insert from `auth.uid()` |
| subtotal            |                                              |
| tip                 |                                              |
| total               |                                              |
| payment_method      |                                              |
| note                |                                              |
| transaction_date    |                                              |
| created_at          |                                              |
| updated_at          |                                              |

### Rules

**Income**

- `service_id` required when recording new income (nullable on existing rows if the service was removed)
- `expense_category_id` null

**Expense**

- `expense_category_id` required when recording new expenses (nullable on existing rows if the category was removed)
- `service_id` null

---

## `business_members` (tenancy / RLS)

Links Supabase Auth users to a business for row-level isolation. Each member has a **role** (`OWNER` or `STAFF`). All members share the same shop data (transactions, customers, settings) via `is_business_member(business_id)` RLS.

| Column      | Notes                                |
| ----------- | ------------------------------------ |
| id          | UUID primary key                     |
| business_id | FK → `business`                      |
| user_id     | FK → `auth.users`                    |
| role        | `OWNER` or `STAFF` (default `STAFF`) |
| created_at  |                                      |

Unique `(business_id, user_id)`. On `business` insert, the creator is added via trigger when authenticated. The app creates businesses through `create_business_for_owner(..., p_display_name)` so membership, owner profile, and RLS stay consistent.

Staff accounts are created by the owner in **Staff Manager** (`/staff-manager`, linked from Settings) using the Supabase Admin API (`SUPABASE_SERVICE_ROLE_KEY` on the server). Staff cannot self-sign-up or bootstrap a new business.

**Seeded data:** `supabase/seed.sql` does not insert `business_members`. After sign-in, either let the app bootstrap a new business (owner sign-up only) or link your user in the SQL editor:

```sql
INSERT INTO public.business_members (business_id, user_id, role)
SELECT b.id, auth.uid(), 'OWNER'
FROM public.business b
WHERE b.name = 'Royal Cuts Barber Shop'
ON CONFLICT DO NOTHING;
```

(Run while authenticated in the SQL editor, or substitute your user UUID for `auth.uid()`.)

---

## `profiles`

Display names for auth users (owners and staff).

| Column       | Notes                    |
| ------------ | ------------------------ |
| id           | PK → `auth.users`        |
| display_name | Required                 |
| email        | Optional cache from auth |
| created_at   |                          |
| updated_at   |                          |

Members can read profiles of users in the same business. Used for **Logged by {name}** on activity entries.

---

## Kiosk (`kiosk_devices`, `kiosk_visits`, `kiosk_visit_services`)

- `kiosk_devices`: one row per tablet. Holds only hashes of the one-time code and the token; members can't read either.
- `kiosk_visits`: one row per check-in, with a daily `ticket_number` and a `status`: `WAITING`, `READY_TO_PAY`, `PAID` or `REMOVED`. `transaction_id` is unique.
- `kiosk_visit_services`: the services on a visit, with name and price copied at check-in.

The tablet is signed out and has no table access. It calls `kiosk_pair`, `kiosk_menu`, `kiosk_check_in`, `kiosk_open_visits` and `kiosk_request_payment`. Each checks the code or token, and none returns a phone number or writes a transaction. Income is added only when a member calls `kiosk_record_payment`, which runs under their own RLS. The owner adds a tablet with `create_kiosk_device`.

---

# Migrations

SQL migrations live in `supabase/migrations/`.

| Migration                                           | Description                                                                |
| --------------------------------------------------- | -------------------------------------------------------------------------- |
| `20260330183000_initial_schema.sql`                 | MVP schema + RLS                                                           |
| `20260730194500_create_business_for_owner.sql`      | Onboarding RPC (avoids business INSERT 403)                                |
| `20260807150000_business_profile_to_settings.sql`   | Profile fields → `business_settings`; slim `business`                      |
| `20260807153000_seed_default_catalog_on_create.sql` | Default services/categories on create; `seed_default_business_catalog` RPC |
| `20260808120000_customers.sql`                      | `customers` table; `transactions.customer_id`; RLS                         |
| `20260809140000_customer_profile_photos.sql`        | `profile_note`; `customer_photos`; Storage bucket `customer-photos`        |
| `20260812120000_staff_profiles_and_attribution.sql` | `profiles`, `business_members.role`, `transactions.recorded_by_user_id`, attribution trigger |
| `20270102120000_kiosk.sql` | Kiosk tables, access rules and functions |

Apply with the Supabase CLI (`supabase db push`) or the SQL editor in the Supabase dashboard.

**Order matters.** Always apply `20260330183000_initial_schema.sql` before `20260730194500_create_business_for_owner.sql`. If the SQL editor reports `type public.business_type does not exist`, the initial schema has not been applied yet.

### Supabase SQL Editor (empty project)

1. Open **SQL → New query**.
2. Paste and run the **full** contents of `supabase/migrations/20260330183000_initial_schema.sql`.
3. Paste and run `supabase/migrations/20260730194500_create_business_for_owner.sql`.
   (Same SQL is copied at `supabase/sql/create_business_for_owner.sql` for convenience.)
4. Paste and run `supabase/migrations/20260807150000_business_profile_to_settings.sql`
   (or `supabase/sql/business_profile_to_settings.sql` — same script for SQL Editor).
5. Paste and run `supabase/migrations/20260807153000_seed_default_catalog_on_create.sql`
   (or `supabase/sql/seed_default_catalog_on_create.sql`).
6. Paste and run `supabase/migrations/20260808120000_customers.sql`
   (or `supabase/sql/customers.sql` when present).
7. Paste and run `supabase/migrations/20260809140000_customer_profile_photos.sql`
   (or `supabase/sql/customer_profile_photos.sql`).
8. Paste and run `supabase/migrations/20260812120000_staff_profiles_and_attribution.sql`.
9. Optional: run `supabase/seed.sql` for demo rows (then link your auth user in `business_members`; see above).

Set `SUPABASE_SERVICE_ROLE_KEY` in `.env.local` for owner **Register staff** in Staff Manager (server-only; never expose to the client).

### Daily mock transactions (dev / demo)

Add more **today** rows without resetting the database:

1. Set `SUPABASE_SERVICE_ROLE_KEY` in `.env.local` (Supabase → **Project Settings → API → service_role**).
2. Run:

```bash
npm run seed:daily
```

Optional flags: `npm run seed:daily -- --income 60 --expense 5`. Env overrides: `SEED_BUSINESS_ID`, `SEED_INCOME_COUNT`, `SEED_EXPENSE_COUNT`, `SEED_TIMEZONE` (default `Asia/Kathmandu`).

Schedule locally (macOS cron example, 8:00 daily):

```cron
0 8 * * * cd /path/to/pasal-karobar && npm run seed:daily >> /tmp/pasal-seed-daily.log 2>&1
```

### RPC 404 but function exists in SQL

If `SELECT proname ... create_business_for_owner` returns a row but the app still gets `POST .../rpc/create_business_for_owner 404`:

1. In SQL Editor, run:

```sql
NOTIFY pgrst, 'reload schema';
```

2. Wait ~10 seconds, hard-refresh the app, sign out and sign in again.

3. Confirm execute grant:

```sql
SELECT has_function_privilege(
  'authenticated',
  'public.create_business_for_owner(text, public.business_type, text, text)',
  'EXECUTE'
) AS authenticated_can_execute;
```

`authenticated_can_execute` should be `t`. If not, re-run `supabase/sql/create_business_for_owner.sql`.

4. In the browser Network tab, a successful bootstrap should show **200** on `rpc/create_business_for_owner` (or a **201** on `business` if the app fallback runs).

---

# Enums

## `transaction_type`

- `INCOME`
- `EXPENSE`

## `payment_method`

- `CASH`
- `ESEWA`
- `KHALTI`
- `FONEPAY`
- `BANK_TRANSFER`
- `OTHER`

## `business_payment_methods`

Per-business payment catalog: `method_code`, display `label`, `display_order`, `is_active`. Custom labels use `method_code` = `OTHER`. New businesses get Cash, eSewa, Khalti, eBank, fonPay via `seed_default_business_payment_methods`.

## `business_type`

- `BARBER`
- `SALON`
- `GROCERY`
- `PHARMACY`
- `RESTAURANT`
- `OTHER`

---

# Indexes

## `transactions`

- `business_id`
- `transaction_date`
- `type`
- `payment_method`

## `services`

- `business_id`
- `display_order`

## `expense_categories`

- `business_id`
- `display_order`

---

# Analytics Supported

- Revenue
- Expenses
- Profit
- Revenue by Service
- Top Services
- Revenue Trends
- Peak Hours
- Peak Days
- Average Sale
- Cash vs Digital
- Expense Breakdown
- Monthly Revenue
- Quarterly Revenue
- Yearly Revenue
- Forecasting

---

# Future Tables

- appointments
- employees
- inventory
- suppliers
- branches
- subscriptions
- audit_logs
- roles
- permissions
- reports

---

# Migration Rules

All schema changes require:

- SQL migration
- Updated TypeScript types
- Updated repository
- Updated documentation
- Updated Supabase policies

---

# Row Level Security

Every table must enforce business-level isolation.

Users should only access records belonging to their own business.

Policies should be enabled for every table before production.
