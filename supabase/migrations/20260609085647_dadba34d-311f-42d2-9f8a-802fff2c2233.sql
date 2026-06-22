
-- Sequence for OSCT-AGNT agent codes
CREATE SEQUENCE IF NOT EXISTS public.agent_code_seq START 1001;

CREATE TABLE IF NOT EXISTS public.agent_applications (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  agent_code TEXT UNIQUE DEFAULT ('OSCT-AGNT-' || lpad(nextval('public.agent_code_seq')::text, 5, '0')),
  company_name TEXT,
  contact_person TEXT,
  email TEXT,
  phone TEXT,
  country TEXT,
  website TEXT,
  experience_years TEXT,
  message TEXT,
  personal_statement TEXT,
  program_name TEXT,
  program_type TEXT,
  status TEXT DEFAULT 'pending',
  onboarding_status TEXT DEFAULT 'kyc_pending',
  portal_status TEXT DEFAULT 'pending',
  commission_rate NUMERIC,
  admin_notes TEXT,
  kyc_documents JSONB DEFAULT '[]'::jsonb,
  kyc_submitted_at TIMESTAMPTZ,
  agreement_content TEXT,
  agreement_sent_at TIMESTAMPTZ,
  agreement_signed_at TIMESTAMPTZ,
  agreement_signed_ip TEXT,
  certificate_url TEXT,
  submitted_at TIMESTAMPTZ DEFAULT now(),
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.agent_applications TO authenticated;
GRANT SELECT, INSERT ON public.agent_applications TO anon;
GRANT ALL ON public.agent_applications TO service_role;
GRANT USAGE ON SEQUENCE public.agent_code_seq TO authenticated, anon, service_role;

ALTER TABLE public.agent_applications ENABLE ROW LEVEL SECURITY;

-- Allow anyone (incl. anon during signup) to insert their own application
CREATE POLICY "Anyone can submit an agent application"
  ON public.agent_applications FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

-- Agents can view their own row (by user_id or by matching email)
CREATE POLICY "Agents can view their own application"
  ON public.agent_applications FOR SELECT
  TO authenticated
  USING (
    user_id = auth.uid()
    OR email = (SELECT email FROM auth.users WHERE id = auth.uid())
    OR public.has_role(auth.uid(), 'admin')
  );

-- Agents can update their own row; admins can update all
CREATE POLICY "Agents and admins can update applications"
  ON public.agent_applications FOR UPDATE
  TO authenticated
  USING (
    user_id = auth.uid()
    OR email = (SELECT email FROM auth.users WHERE id = auth.uid())
    OR public.has_role(auth.uid(), 'admin')
  )
  WITH CHECK (
    user_id = auth.uid()
    OR email = (SELECT email FROM auth.users WHERE id = auth.uid())
    OR public.has_role(auth.uid(), 'admin')
  );

-- Only admins delete (soft-delete also runs through UPDATE policy above)
CREATE POLICY "Admins can delete agent applications"
  ON public.agent_applications FOR DELETE
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE TRIGGER update_agent_applications_updated_at
  BEFORE UPDATE ON public.agent_applications
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX IF NOT EXISTS idx_agent_applications_user_id ON public.agent_applications(user_id);
CREATE INDEX IF NOT EXISTS idx_agent_applications_email ON public.agent_applications(email);
CREATE INDEX IF NOT EXISTS idx_agent_applications_deleted_at ON public.agent_applications(deleted_at);
