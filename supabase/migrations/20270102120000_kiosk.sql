-- Customer kiosk: a shared tablet where customers check in and ask to pay.
--
-- The tablet is never signed in to a shop account. The owner creates a one-time
-- code, the tablet swaps it for a random token, and only the token's hash is kept.
-- Signed-out callers reach the kiosk through the kiosk_* functions below and have
-- no access to any table. They can't read phone numbers or write transactions:
-- a signed-in member confirms the money with kiosk_record_payment.

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

CREATE TABLE public.kiosk_devices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.business (id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (char_length(trim(name)) BETWEEN 1 AND 60),
  pairing_code_hash TEXT UNIQUE,
  pairing_expires_at TIMESTAMPTZ,
  token_hash TEXT UNIQUE,
  paired_at TIMESTAMPTZ,
  last_seen_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_kiosk_devices_business_id ON public.kiosk_devices (business_id);

CREATE TABLE public.kiosk_visits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.business (id) ON DELETE CASCADE,
  kiosk_device_id UUID REFERENCES public.kiosk_devices (id) ON DELETE SET NULL,
  visit_date DATE NOT NULL,
  ticket_number INTEGER NOT NULL,
  customer_name TEXT NOT NULL CHECK (char_length(trim(customer_name)) BETWEEN 1 AND 60),
  phone_normalized TEXT CHECK (phone_normalized ~ '^9[78][0-9]{8}$'),
  subtotal NUMERIC(12, 2) NOT NULL CHECK (subtotal >= 0),
  tip NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (tip >= 0),
  payment_method_id UUID REFERENCES public.business_payment_methods (id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'WAITING'
    CHECK (status IN ('WAITING', 'READY_TO_PAY', 'PAID', 'REMOVED')),
  transaction_id UUID UNIQUE REFERENCES public.transactions (id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT kiosk_visits_ticket_unique UNIQUE (business_id, visit_date, ticket_number)
);

CREATE INDEX idx_kiosk_visits_device_id ON public.kiosk_visits (kiosk_device_id);
CREATE INDEX idx_kiosk_visits_payment_method_id ON public.kiosk_visits (payment_method_id);

CREATE TRIGGER kiosk_visits_set_updated_at
BEFORE UPDATE ON public.kiosk_visits
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

-- Name and price are copied at check-in, so later catalog edits don't change a visit.
CREATE TABLE public.kiosk_visit_services (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  visit_id UUID NOT NULL REFERENCES public.kiosk_visits (id) ON DELETE CASCADE,
  service_id UUID REFERENCES public.services (id) ON DELETE SET NULL,
  service_name TEXT NOT NULL,
  price NUMERIC(12, 2) NOT NULL CHECK (price >= 0),
  display_order INTEGER NOT NULL,
  CONSTRAINT kiosk_visit_services_order_unique UNIQUE (visit_id, display_order)
);

CREATE INDEX idx_kiosk_visit_services_service_id ON public.kiosk_visit_services (service_id);

-- ---------------------------------------------------------------------------
-- Row level security and table privileges
-- ---------------------------------------------------------------------------

ALTER TABLE public.kiosk_devices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kiosk_visits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kiosk_visit_services ENABLE ROW LEVEL SECURITY;

-- Supabase grants new tables to anon and authenticated by default; start from nothing.
REVOKE ALL ON public.kiosk_devices, public.kiosk_visits, public.kiosk_visit_services
  FROM PUBLIC, anon, authenticated;

-- The two hash columns are left out: members can't read them.
GRANT SELECT (id, business_id, name, pairing_expires_at, paired_at, last_seen_at, created_at)
  ON public.kiosk_devices TO authenticated;
GRANT DELETE ON public.kiosk_devices TO authenticated;
GRANT SELECT ON public.kiosk_visits TO authenticated;
GRANT UPDATE (subtotal, tip, payment_method_id, status, transaction_id)
  ON public.kiosk_visits TO authenticated;
GRANT SELECT ON public.kiosk_visit_services TO authenticated;

CREATE POLICY kiosk_devices_select ON public.kiosk_devices
  FOR SELECT TO authenticated
  USING (public.is_business_member(business_id));

CREATE POLICY kiosk_devices_delete ON public.kiosk_devices
  FOR DELETE TO authenticated
  USING (public.is_business_owner(business_id));

CREATE POLICY kiosk_visits_select ON public.kiosk_visits
  FOR SELECT TO authenticated
  USING (public.is_business_member(business_id));

CREATE POLICY kiosk_visits_update ON public.kiosk_visits
  FOR UPDATE TO authenticated
  USING (public.is_business_member(business_id))
  WITH CHECK (public.is_business_member(business_id));

CREATE POLICY kiosk_visit_services_select ON public.kiosk_visit_services
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.kiosk_visits v
      WHERE v.id = visit_id
        AND public.is_business_member(v.business_id)
    )
  );

-- ---------------------------------------------------------------------------
-- Internal helpers (not callable through the API)
-- ---------------------------------------------------------------------------

CREATE FUNCTION public.kiosk_hash(p_value TEXT)
RETURNS TEXT
LANGUAGE sql
IMMUTABLE
SET search_path = ''
AS $$
  SELECT encode(sha256(convert_to(p_value, 'UTF8')), 'hex');
$$;

/* Today's date at the shop. Falls back to Nepal time if the setting is missing or wrong. */
CREATE FUNCTION public.kiosk_today(p_business_id UUID)
RETURNS DATE
LANGUAGE plpgsql
STABLE
SET search_path = ''
AS $$
DECLARE
  v_tz TEXT;
BEGIN
  SELECT s.setting_value INTO v_tz
  FROM public.business_settings s
  WHERE s.business_id = p_business_id AND s.setting_key = 'timezone';

  RETURN (now() AT TIME ZONE COALESCE(NULLIF(trim(v_tz), ''), 'Asia/Kathmandu'))::date;
EXCEPTION WHEN invalid_parameter_value THEN
  RETURN (now() AT TIME ZONE 'Asia/Kathmandu')::date;
END;
$$;

/* The paired tablet behind a token, or an error. */
CREATE FUNCTION public.kiosk_device_for_token(p_token TEXT)
RETURNS public.kiosk_devices
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
  v_device public.kiosk_devices;
BEGIN
  SELECT d.* INTO v_device
  FROM public.kiosk_devices d
  WHERE d.token_hash = public.kiosk_hash(p_token);

  IF v_device.id IS NULL THEN
    RAISE EXCEPTION 'KIOSK_NOT_PAIRED' USING ERRCODE = '42501';
  END IF;

  IF v_device.last_seen_at IS NULL OR v_device.last_seen_at < now() - interval '1 minute' THEN
    UPDATE public.kiosk_devices SET last_seen_at = now() WHERE id = v_device.id;
  END IF;

  RETURN v_device;
END;
$$;

-- ---------------------------------------------------------------------------
-- Owner: add a tablet
-- ---------------------------------------------------------------------------

CREATE FUNCTION public.create_kiosk_device(p_business_id UUID, p_name TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  -- 32 characters that are hard to confuse: no 0, O, 1 or I.
  c_alphabet CONSTANT TEXT := '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  v_bytes BYTEA := uuid_send(gen_random_uuid());
  v_code TEXT := '';
  v_i INTEGER;
  v_id UUID;
  v_expires TIMESTAMPTZ := now() + interval '15 minutes';
BEGIN
  IF NOT public.is_business_owner(p_business_id) THEN
    RAISE EXCEPTION 'Only the shop owner can add a kiosk.' USING ERRCODE = '42501';
  END IF;

  -- Bytes 6 and 8 of a UUID hold fixed version bits, so skip them.
  FOREACH v_i IN ARRAY ARRAY[0, 1, 2, 3, 4, 5, 9, 10] LOOP
    v_code := v_code || substr(c_alphabet, (get_byte(v_bytes, v_i) % 32) + 1, 1);
  END LOOP;

  DELETE FROM public.kiosk_devices
  WHERE business_id = p_business_id AND paired_at IS NULL AND pairing_expires_at < now();

  INSERT INTO public.kiosk_devices (business_id, name, pairing_code_hash, pairing_expires_at)
  VALUES (p_business_id, trim(p_name), public.kiosk_hash(v_code), v_expires)
  RETURNING id INTO v_id;

  RETURN jsonb_build_object('id', v_id, 'code', v_code, 'expires_at', v_expires);
END;
$$;

-- ---------------------------------------------------------------------------
-- Tablet (signed out): every call proves itself with the code or the token
-- ---------------------------------------------------------------------------

/*
 * Codes are single use, last 15 minutes and have 32^8 (about a trillion) values, so
 * guessing isn't practical. There is no shared attempt limit on purpose: anyone could
 * use one to stop real shops from pairing.
 */
CREATE FUNCTION public.kiosk_pair(p_code TEXT)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_token TEXT := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
  v_id UUID;
BEGIN
  UPDATE public.kiosk_devices
  SET token_hash = public.kiosk_hash(v_token),
      pairing_code_hash = NULL,
      pairing_expires_at = NULL,
      paired_at = now(),
      last_seen_at = now()
  WHERE pairing_code_hash = public.kiosk_hash(upper(regexp_replace(p_code, '[^0-9A-Za-z]', '', 'g')))
    AND pairing_expires_at > now()
  RETURNING id INTO v_id;

  IF v_id IS NULL THEN
    RAISE EXCEPTION 'KIOSK_BAD_CODE' USING ERRCODE = '42501';
  END IF;

  RETURN v_token;
END;
$$;

CREATE FUNCTION public.kiosk_menu(p_token TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_device public.kiosk_devices := public.kiosk_device_for_token(p_token);
BEGIN
  RETURN jsonb_build_object(
    'shop_name', (SELECT b.name FROM public.business b WHERE b.id = v_device.business_id),
    'services', COALESCE((
      SELECT jsonb_agg(
        jsonb_build_object('id', s.id, 'name', s.name, 'price', s.default_price, 'icon', s.icon)
        ORDER BY s.display_order, s.name
      )
      FROM public.services s
      WHERE s.business_id = v_device.business_id AND s.is_active
    ), '[]'::jsonb),
    'payment_methods', COALESCE((
      SELECT jsonb_agg(
        jsonb_build_object('id', m.id, 'code', m.method_code, 'label', m.label)
        ORDER BY m.display_order, m.label
      )
      FROM public.business_payment_methods m
      WHERE m.business_id = v_device.business_id AND m.is_active
    ), '[]'::jsonb)
  );
END;
$$;

/* p_request_id is made by the tablet, so a retry returns the first visit instead of a second. */
CREATE FUNCTION public.kiosk_check_in(
  p_token TEXT,
  p_request_id UUID,
  p_name TEXT,
  p_phone TEXT,
  p_service_ids UUID[]
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_device public.kiosk_devices := public.kiosk_device_for_token(p_token);
  v_today DATE := public.kiosk_today(v_device.business_id);
  v_visit public.kiosk_visits;
  v_name TEXT := regexp_replace(trim(COALESCE(p_name, '')), '\s+', ' ', 'g');
  v_phone TEXT := NULLIF(trim(COALESCE(p_phone, '')), '');
  v_ids UUID[];
  v_found INTEGER;
  v_subtotal NUMERIC(12, 2);
  v_count INTEGER;
BEGIN
  -- One check-in at a time per shop keeps ticket numbers in order.
  PERFORM pg_advisory_xact_lock(hashtextextended('kiosk:' || v_device.business_id::text, 0));

  SELECT v.* INTO v_visit FROM public.kiosk_visits v WHERE v.id = p_request_id;

  IF v_visit.id IS NOT NULL AND v_visit.business_id <> v_device.business_id THEN
    RAISE EXCEPTION 'KIOSK_INVALID' USING ERRCODE = '22023';
  END IF;

  IF v_visit.id IS NULL THEN
    SELECT array_agg(DISTINCT x) INTO v_ids FROM unnest(p_service_ids) AS x;

    IF p_request_id IS NULL
      OR char_length(v_name) NOT BETWEEN 1 AND 60
      OR (v_phone IS NOT NULL AND v_phone !~ '^9[78][0-9]{8}$')
      OR COALESCE(cardinality(v_ids), 0) NOT BETWEEN 1 AND 20
    THEN
      RAISE EXCEPTION 'KIOSK_INVALID' USING ERRCODE = '22023';
    END IF;

    SELECT count(*), sum(s.default_price) INTO v_found, v_subtotal
    FROM public.services s
    WHERE s.id = ANY (v_ids) AND s.business_id = v_device.business_id AND s.is_active;

    IF v_found <> cardinality(v_ids) THEN
      RAISE EXCEPTION 'KIOSK_MENU_CHANGED' USING ERRCODE = '22023';
    END IF;

    SELECT COALESCE(max(v.ticket_number), 0) INTO v_count
    FROM public.kiosk_visits v
    WHERE v.business_id = v_device.business_id AND v.visit_date = v_today;

    IF v_count >= 500 THEN
      RAISE EXCEPTION 'KIOSK_BUSY' USING ERRCODE = '54000';
    END IF;

    INSERT INTO public.kiosk_visits (
      id, business_id, kiosk_device_id, visit_date, ticket_number,
      customer_name, phone_normalized, subtotal
    )
    VALUES (
      p_request_id, v_device.business_id, v_device.id, v_today, v_count + 1,
      v_name, v_phone, v_subtotal
    )
    RETURNING * INTO v_visit;

    INSERT INTO public.kiosk_visit_services (visit_id, display_order, service_id, service_name, price)
    SELECT v_visit.id, row_number() OVER (ORDER BY s.display_order, s.name), s.id, s.name, s.default_price
    FROM public.services s
    WHERE s.id = ANY (v_ids) AND s.business_id = v_device.business_id;
  END IF;

  RETURN jsonb_build_object(
    'id', v_visit.id,
    'ticket_number', v_visit.ticket_number,
    'subtotal', v_visit.subtotal,
    'ahead', (
      SELECT count(*)
      FROM public.kiosk_visits v
      WHERE v.business_id = v_visit.business_id
        AND v.visit_date = v_visit.visit_date
        AND v.status = 'WAITING'
        AND v.ticket_number < v_visit.ticket_number
    )
  );
END;
$$;

/* Today's customers who haven't asked to pay: first name and last initial only, no phone. */
CREATE FUNCTION public.kiosk_open_visits(p_token TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_device public.kiosk_devices := public.kiosk_device_for_token(p_token);
BEGIN
  RETURN COALESCE((
    SELECT jsonb_agg(
      jsonb_build_object(
        'id', v.id,
        'ticket_number', v.ticket_number,
        'name', split_part(v.customer_name, ' ', 1)
          || CASE
               WHEN v.customer_name LIKE '% %'
               THEN ' ' || left(regexp_replace(v.customer_name, '^.* ', ''), 1) || '.'
               ELSE ''
             END,
        'subtotal', v.subtotal,
        'services', (
          SELECT jsonb_agg(jsonb_build_object('name', vs.service_name, 'price', vs.price) ORDER BY vs.display_order)
          FROM public.kiosk_visit_services vs
          WHERE vs.visit_id = v.id
        )
      )
      ORDER BY v.ticket_number
    )
    FROM public.kiosk_visits v
    WHERE v.business_id = v_device.business_id
      AND v.visit_date = public.kiosk_today(v_device.business_id)
      AND v.status = 'WAITING'
  ), '[]'::jsonb);
END;
$$;

/* "I'm ready to pay": tells staff the method and tip. It records no income. */
CREATE FUNCTION public.kiosk_request_payment(
  p_token TEXT,
  p_visit_id UUID,
  p_payment_method_id UUID,
  p_tip NUMERIC
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_device public.kiosk_devices := public.kiosk_device_for_token(p_token);
  v_visit public.kiosk_visits;
BEGIN
  IF p_tip IS NULL OR p_tip NOT BETWEEN 0 AND 100000 OR p_tip <> trunc(p_tip)
    OR NOT EXISTS (
      SELECT 1 FROM public.business_payment_methods m
      WHERE m.id = p_payment_method_id AND m.business_id = v_device.business_id AND m.is_active
    )
  THEN
    RAISE EXCEPTION 'KIOSK_INVALID' USING ERRCODE = '22023';
  END IF;

  UPDATE public.kiosk_visits v
  SET status = 'READY_TO_PAY', tip = p_tip, payment_method_id = p_payment_method_id
  WHERE v.id = p_visit_id
    AND v.business_id = v_device.business_id
    AND v.visit_date = public.kiosk_today(v_device.business_id)
    AND v.status IN ('WAITING', 'READY_TO_PAY')
  RETURNING v.* INTO v_visit;

  IF v_visit.id IS NULL THEN
    RAISE EXCEPTION 'KIOSK_VISIT_CLOSED' USING ERRCODE = '22023';
  END IF;

  RETURN jsonb_build_object(
    'ticket_number', v_visit.ticket_number,
    'total', v_visit.subtotal + v_visit.tip
  );
END;
$$;

-- ---------------------------------------------------------------------------
-- Staff (signed in): confirm the money
-- ---------------------------------------------------------------------------

/*
 * Records the income and closes the visit in one step, so a visit can't be paid twice.
 * SECURITY INVOKER: the member's own row level security applies to every statement.
 */
CREATE FUNCTION public.kiosk_record_payment(
  p_visit_id UUID,
  p_payment_method_id UUID,
  p_subtotal NUMERIC,
  p_tip NUMERIC
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_visit public.kiosk_visits;
  v_method public.payment_method;
  v_customer_id UUID;
  v_service_id UUID;
  v_names TEXT;
  v_service_count INTEGER;
  v_transaction_id UUID;
BEGIN
  SELECT v.* INTO v_visit FROM public.kiosk_visits v WHERE v.id = p_visit_id FOR UPDATE;

  IF v_visit.id IS NULL THEN
    RAISE EXCEPTION 'This visit was not found.' USING ERRCODE = '42501';
  END IF;
  IF v_visit.status NOT IN ('WAITING', 'READY_TO_PAY') THEN
    RAISE EXCEPTION 'This visit is already closed.' USING ERRCODE = '22023';
  END IF;
  IF p_subtotal IS NULL OR p_subtotal <= 0 OR p_tip IS NULL OR p_tip < 0 THEN
    RAISE EXCEPTION 'Enter an amount above zero.' USING ERRCODE = '22023';
  END IF;

  SELECT m.method_code INTO v_method
  FROM public.business_payment_methods m
  WHERE m.id = p_payment_method_id AND m.business_id = v_visit.business_id;
  IF v_method IS NULL THEN
    RAISE EXCEPTION 'Choose how the customer paid.' USING ERRCODE = '22023';
  END IF;

  IF v_visit.phone_normalized IS NOT NULL THEN
    INSERT INTO public.customers AS c (business_id, phone, phone_normalized, name, first_visit_at)
    VALUES (
      v_visit.business_id, v_visit.phone_normalized, v_visit.phone_normalized,
      v_visit.customer_name, v_visit.created_at
    )
    -- Typed on a shared tablet, so it fills gaps and never replaces a saved name.
    ON CONFLICT (business_id, phone_normalized) DO UPDATE
    SET name = COALESCE(NULLIF(trim(c.name), ''), EXCLUDED.name),
        first_visit_at = COALESCE(c.first_visit_at, EXCLUDED.first_visit_at)
    RETURNING c.id INTO v_customer_id;
  END IF;

  SELECT (array_agg(vs.service_id ORDER BY vs.display_order))[1],
         string_agg(vs.service_name, ' + ' ORDER BY vs.display_order),
         count(*)
  INTO v_service_id, v_names, v_service_count
  FROM public.kiosk_visit_services vs
  WHERE vs.visit_id = v_visit.id;

  -- Same shape as the app's own entries: first service, and all names in the note.
  INSERT INTO public.transactions (
    business_id, type, service_id, customer_id, subtotal, tip, total,
    payment_method, note, transaction_date
  )
  VALUES (
    v_visit.business_id, 'INCOME', v_service_id, v_customer_id, p_subtotal, p_tip,
    p_subtotal + p_tip, v_method, CASE WHEN v_service_count > 1 THEN v_names END, now()
  )
  RETURNING id INTO v_transaction_id;

  UPDATE public.kiosk_visits
  SET status = 'PAID', subtotal = p_subtotal, tip = p_tip,
      payment_method_id = p_payment_method_id, transaction_id = v_transaction_id
  WHERE id = v_visit.id;

  RETURN v_transaction_id;
END;
$$;

-- ---------------------------------------------------------------------------
-- Who may call what
-- ---------------------------------------------------------------------------

REVOKE ALL ON FUNCTION
  public.kiosk_hash(TEXT),
  public.kiosk_today(UUID),
  public.kiosk_device_for_token(TEXT),
  public.create_kiosk_device(UUID, TEXT),
  public.kiosk_pair(TEXT),
  public.kiosk_menu(TEXT),
  public.kiosk_check_in(TEXT, UUID, TEXT, TEXT, UUID[]),
  public.kiosk_open_visits(TEXT),
  public.kiosk_request_payment(TEXT, UUID, UUID, NUMERIC),
  public.kiosk_record_payment(UUID, UUID, NUMERIC, NUMERIC)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
  public.kiosk_pair(TEXT),
  public.kiosk_menu(TEXT),
  public.kiosk_check_in(TEXT, UUID, TEXT, TEXT, UUID[]),
  public.kiosk_open_visits(TEXT),
  public.kiosk_request_payment(TEXT, UUID, UUID, NUMERIC)
TO anon;

GRANT EXECUTE ON FUNCTION
  public.create_kiosk_device(UUID, TEXT),
  public.kiosk_record_payment(UUID, UUID, NUMERIC, NUMERIC)
TO authenticated;

NOTIFY pgrst, 'reload schema';
