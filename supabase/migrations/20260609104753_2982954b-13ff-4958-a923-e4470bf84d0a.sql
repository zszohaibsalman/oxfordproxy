CREATE OR REPLACE FUNCTION public.activate_agent_portal(application_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  app_row RECORD;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Only admins may activate agent portals';
  END IF;

  SELECT * INTO app_row FROM public.agent_applications WHERE id = application_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Agent application % not found', application_id;
  END IF;
  IF app_row.user_id IS NULL THEN
    RAISE EXCEPTION 'This agent has no linked auth user. They must create their account first.';
  END IF;

  UPDATE public.agent_applications
    SET onboarding_status = 'active',
        portal_status = 'active',
        status = 'approved',
        updated_at = now()
    WHERE id = application_id;

  RETURN jsonb_build_object('email', app_row.email, 'user_id', app_row.user_id);
END;
$$;

GRANT EXECUTE ON FUNCTION public.activate_agent_portal(uuid) TO authenticated;