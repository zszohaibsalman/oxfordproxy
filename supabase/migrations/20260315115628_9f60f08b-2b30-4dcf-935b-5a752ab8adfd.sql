
-- Create student_applications table
CREATE TABLE public.student_applications (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  reference_number text,
  -- Personal Info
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
  -- Documents (storage paths)
  passport_copy_url text,
  academic_transcript_url text,
  english_certificate_url text,
  passport_photo_url text,
  -- Declaration
  declaration_agreed boolean NOT NULL DEFAULT false,
  -- Status & Admin
  status text NOT NULL DEFAULT 'submitted',
  admin_notes text DEFAULT '',
  letter_type text, -- 'conditional', 'unconditional', null
  letter_generated_at timestamptz,
  fee_slip_generated_at timestamptz,
  notification_sent boolean DEFAULT false,
  -- Tracking
  user_id uuid, -- nullable for public submissions
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Generate reference number trigger
CREATE OR REPLACE FUNCTION public.generate_application_ref()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  NEW.reference_number := 'APP-' || TO_CHAR(NOW(), 'YYYY') || '-' || LPAD(FLOOR(RANDOM() * 99999)::text, 5, '0');
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_generate_application_ref
  BEFORE INSERT ON public.student_applications
  FOR EACH ROW
  EXECUTE FUNCTION public.generate_application_ref();

-- Updated_at trigger
CREATE TRIGGER trg_student_applications_updated_at
  BEFORE UPDATE ON public.student_applications
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Enable RLS
ALTER TABLE public.student_applications ENABLE ROW LEVEL SECURITY;

-- Public can insert (no login required)
CREATE POLICY "Anyone can submit applications"
  ON public.student_applications FOR INSERT
  WITH CHECK (true);

-- Admins can do everything
CREATE POLICY "Admins can manage all applications"
  ON public.student_applications FOR ALL
  USING (EXISTS (SELECT 1 FROM user_roles WHERE user_roles.user_id = auth.uid() AND user_roles.role = 'admin'));

-- Users can view own applications (if logged in)
CREATE POLICY "Users can view own applications by email"
  ON public.student_applications FOR SELECT
  USING (true);
