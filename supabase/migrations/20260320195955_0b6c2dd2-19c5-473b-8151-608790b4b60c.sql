
CREATE TABLE public.generated_letters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id uuid NOT NULL,
  letter_type text NOT NULL,
  letter_html text NOT NULL,
  reference_number text,
  applicant_name text,
  course_name text,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.generated_letters ENABLE ROW LEVEL SECURITY;

-- Admins can do everything
CREATE POLICY "Admins can manage generated letters"
  ON public.generated_letters FOR ALL
  TO authenticated
  USING (public.has_role('admin'::app_role, auth.uid()));

-- Public can view (for QR verification)
CREATE POLICY "Anyone can view generated letters"
  ON public.generated_letters FOR SELECT
  TO anon, authenticated
  USING (true);
