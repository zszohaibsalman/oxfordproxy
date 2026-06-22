
-- Add 'agent' to app_role enum
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'agent';

-- Table for agent partnership applications
CREATE TABLE public.agent_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  company_name text NOT NULL DEFAULT '',
  contact_person text NOT NULL DEFAULT '',
  email text NOT NULL DEFAULT '',
  phone text NOT NULL DEFAULT '',
  country text NOT NULL DEFAULT '',
  website text DEFAULT '',
  experience_years text DEFAULT '',
  message text DEFAULT '',
  status text NOT NULL DEFAULT 'pending',
  admin_notes text DEFAULT '',
  agent_code text UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.agent_applications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can insert own agent applications" ON public.agent_applications FOR INSERT TO public WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can view own agent applications" ON public.agent_applications FOR SELECT TO public USING (auth.uid() = user_id);
CREATE POLICY "Admins can view all agent applications" ON public.agent_applications FOR SELECT TO public USING (EXISTS (SELECT 1 FROM user_roles WHERE user_roles.user_id = auth.uid() AND user_roles.role = 'admin'));
CREATE POLICY "Admins can update agent applications" ON public.agent_applications FOR UPDATE TO public USING (EXISTS (SELECT 1 FROM user_roles WHERE user_roles.user_id = auth.uid() AND user_roles.role = 'admin'));

-- Table for students submitted by agents
CREATE TABLE public.agent_students (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  agent_user_id uuid NOT NULL,
  agent_code text NOT NULL DEFAULT '',
  reference_number text UNIQUE,
  -- Personal info
  title text DEFAULT '',
  first_name text NOT NULL DEFAULT '',
  last_name text NOT NULL DEFAULT '',
  gender text DEFAULT '',
  date_of_birth text DEFAULT '',
  country_of_birth text DEFAULT '',
  nationality text DEFAULT '',
  passport_number text DEFAULT '',
  -- Guardian
  guardian_name text DEFAULT '',
  guardian_relationship text DEFAULT '',
  guardian_phone text DEFAULT '',
  -- Contact
  address text DEFAULT '',
  city text DEFAULT '',
  postcode text DEFAULT '',
  country text DEFAULT '',
  phone text DEFAULT '',
  email text NOT NULL DEFAULT '',
  -- Programme
  visa_required text DEFAULT '',
  living_in_uk text DEFAULT '',
  intake_semester text DEFAULT '',
  mode_of_study text DEFAULT '',
  course_name text DEFAULT '',
  -- Education
  highest_qualification text DEFAULT '',
  institute_name text DEFAULT '',
  marks_gpa text DEFAULT '',
  year_of_completion text DEFAULT '',
  english_proficiency text DEFAULT '',
  funding_source text DEFAULT '',
  -- Status
  status text NOT NULL DEFAULT 'submitted',
  admin_notes text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.agent_students ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Agents can insert own students" ON public.agent_students FOR INSERT TO public WITH CHECK (auth.uid() = agent_user_id);
CREATE POLICY "Agents can view own students" ON public.agent_students FOR SELECT TO public USING (auth.uid() = agent_user_id);
CREATE POLICY "Agents can update own students" ON public.agent_students FOR UPDATE TO public USING (auth.uid() = agent_user_id);
CREATE POLICY "Admins can view all agent students" ON public.agent_students FOR SELECT TO public USING (EXISTS (SELECT 1 FROM user_roles WHERE user_roles.user_id = auth.uid() AND user_roles.role = 'admin'));
CREATE POLICY "Admins can update agent students" ON public.agent_students FOR UPDATE TO public USING (EXISTS (SELECT 1 FROM user_roles WHERE user_roles.user_id = auth.uid() AND user_roles.role = 'admin'));

-- Function to generate agent reference number
CREATE OR REPLACE FUNCTION public.generate_agent_ref()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
BEGIN
  NEW.reference_number := 'AGT-' || UPPER(SUBSTRING(NEW.agent_code FROM 1 FOR 4)) || '-' || LPAD(FLOOR(RANDOM() * 99999)::text, 5, '0');
  RETURN NEW;
END;
$$;

CREATE TRIGGER set_agent_ref
  BEFORE INSERT ON public.agent_students
  FOR EACH ROW
  EXECUTE FUNCTION public.generate_agent_ref();

-- Add storage bucket for agent documents
INSERT INTO storage.buckets (id, name, public) VALUES ('agent-documents', 'agent-documents', true) ON CONFLICT DO NOTHING;

CREATE POLICY "Agents can upload documents" ON storage.objects FOR INSERT TO public WITH CHECK (bucket_id = 'agent-documents');
CREATE POLICY "Anyone can view agent documents" ON storage.objects FOR SELECT TO public USING (bucket_id = 'agent-documents');
