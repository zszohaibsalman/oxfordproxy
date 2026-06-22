CREATE OR REPLACE FUNCTION public.ensure_agent_application_agent_code(
  _application_id uuid,
  _preferred_code text DEFAULT NULL
)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_existing_code text;
  v_preferred_code text;
  v_target_code text;
  v_candidate text;
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Only admins may ensure agent codes' USING ERRCODE = '42501';
  END IF;

  SELECT agent_code
    INTO v_existing_code
  FROM public.agent_applications
  WHERE id = _application_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Agent application % not found', _application_id USING ERRCODE = 'P0002';
  END IF;

  v_preferred_code := upper(trim(coalesce(_preferred_code, '')));
  IF v_preferred_code !~ '^OSCT-AGNT-[0-9]+$' THEN
    v_preferred_code := NULL;
  END IF;

  v_existing_code := upper(trim(coalesce(v_existing_code, '')));
  IF v_existing_code !~ '^OSCT-AGNT-[0-9]+$' THEN
    v_existing_code := NULL;
  END IF;

  v_target_code := coalesce(v_preferred_code, v_existing_code);

  IF v_target_code IS NULL THEN
    LOOP
      v_candidate := 'OSCT-AGNT-' || lpad(nextval('public.agent_code_seq')::text, 5, '0');
      EXIT WHEN NOT EXISTS (
        SELECT 1 FROM public.agent_applications
        WHERE agent_code = v_candidate AND id <> _application_id
      );
    END LOOP;
    v_target_code := v_candidate;
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.agent_applications
    WHERE agent_code = v_target_code AND id <> _application_id
  ) THEN
    RAISE EXCEPTION 'Agent code % is already assigned to another application', v_target_code USING ERRCODE = '23505';
  END IF;

  UPDATE public.agent_applications
  SET agent_code = v_target_code,
      updated_at = now()
  WHERE id = _application_id;

  RETURN v_target_code;
END;
$$;

GRANT EXECUTE ON FUNCTION public.ensure_agent_application_agent_code(uuid, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.verify_agent_credential(_credential text)
RETURNS TABLE (
  id uuid,
  agent_code text,
  company_name text,
  contact_person text,
  status text,
  match_type text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_code text := upper(trim(coalesce(_credential, '')));
  v_numeric_id text;
  v_uuid_id uuid;
  v_row public.agent_applications%ROWTYPE;
  v_match_type text;
BEGIN
  IF v_code = '' THEN
    RETURN;
  END IF;

  v_numeric_id := substring(v_code from '[0-9]+');

  IF v_code ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN
    v_uuid_id := v_code::uuid;
  END IF;

  SELECT * INTO v_row
  FROM public.agent_applications a
  WHERE upper(trim(coalesce(a.agent_code, ''))) = v_code
  LIMIT 1;

  IF FOUND THEN
    v_match_type := 'agent_code';
  END IF;

  IF NOT FOUND AND v_uuid_id IS NOT NULL THEN
    SELECT * INTO v_row
    FROM public.agent_applications a
    WHERE a.id = v_uuid_id
    LIMIT 1;

    IF FOUND THEN
      v_match_type := 'uuid_id';
    END IF;
  END IF;

  IF NOT FOUND AND v_numeric_id IS NOT NULL THEN
    SELECT * INTO v_row
    FROM public.agent_applications a
    WHERE regexp_replace(coalesce(a.agent_code, ''), '\D', '', 'g') = v_numeric_id
       OR regexp_replace(coalesce(a.agent_code, ''), '\D', '', 'g') LIKE '%' || v_numeric_id
    ORDER BY a.created_at DESC NULLS LAST
    LIMIT 1;

    IF FOUND THEN
      v_match_type := 'numeric_agent_code';
    END IF;
  END IF;

  IF NOT FOUND THEN
    RETURN;
  END IF;

  IF v_match_type <> 'agent_code'
     AND v_code ~ '^OSCT-AGNT-[0-9]+$'
     AND upper(trim(coalesce(v_row.agent_code, ''))) <> v_code
     AND NOT EXISTS (
       SELECT 1 FROM public.agent_applications a
       WHERE a.agent_code = v_code AND a.id <> v_row.id
     ) THEN
    UPDATE public.agent_applications
    SET agent_code = v_code,
        updated_at = now()
    WHERE agent_applications.id = v_row.id;

    v_row.agent_code := v_code;
  END IF;

  RETURN QUERY SELECT
    v_row.id,
    v_row.agent_code,
    v_row.company_name,
    v_row.contact_person,
    v_row.status,
    v_match_type;
END;
$$;

GRANT EXECUTE ON FUNCTION public.verify_agent_credential(text) TO anon, authenticated, service_role;