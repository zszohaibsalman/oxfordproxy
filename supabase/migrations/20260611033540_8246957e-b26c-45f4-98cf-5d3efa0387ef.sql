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
  v_url_code text;
  v_row public.agent_applications%ROWTYPE;
  v_match_type text;
BEGIN
  IF v_code = '' THEN
    RETURN;
  END IF;

  v_numeric_id := substring(v_code from '[0-9]+');
  v_url_code := replace(v_code, '-', '_');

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
    SELECT * INTO v_row
    FROM public.agent_applications a
    WHERE upper(coalesce(a.certificate_url, '')) LIKE '%' || v_code || '%'
       OR upper(coalesce(a.certificate_url, '')) LIKE '%' || v_url_code || '%'
       OR (
         v_numeric_id IS NOT NULL
         AND regexp_replace(coalesce(a.certificate_url, ''), '\D', '', 'g') LIKE '%' || v_numeric_id || '%'
       )
    ORDER BY a.updated_at DESC NULLS LAST, a.created_at DESC NULLS LAST
    LIMIT 1;

    IF FOUND THEN
      v_match_type := 'certificate_url';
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
    UPDATE public.agent_applications AS target
    SET agent_code = v_code,
        updated_at = now()
    WHERE target.id = v_row.id;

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