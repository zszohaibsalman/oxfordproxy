-- Alumni registrations table
CREATE TABLE IF NOT EXISTS public.alumni_registrations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  first_name text NOT NULL,
  last_name text NOT NULL,
  email text NOT NULL,
  graduation_year text NOT NULL,
  course_studied text NOT NULL,
  current_role text DEFAULT '',
  current_company text DEFAULT '',
  country text DEFAULT '',
  linkedin_url text DEFAULT '',
  willing_to_mentor boolean NOT NULL DEFAULT false,
  share_story text DEFAULT '',
  status text NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.alumni_registrations ENABLE ROW LEVEL SECURITY;

-- Anyone can submit a registration (public form)
DO $$ BEGIN
  CREATE POLICY "Anyone can submit alumni registration"
    ON public.alumni_registrations FOR INSERT
    TO public
    WITH CHECK (true);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Only admins can read alumni registrations
DO $$ BEGIN
  CREATE POLICY "Admins can manage alumni registrations"
    ON public.alumni_registrations FOR ALL
    TO authenticated
    USING (EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
