
CREATE TABLE public.officers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  designation text NOT NULL,
  organization text NOT NULL DEFAULT 'OXFORD SKILLS CENTER OF TECHNOLOGY LTD',
  signature_url text,
  stamp_url text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.officers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage officers" ON public.officers
  FOR ALL TO authenticated
  USING (public.has_role('admin'::public.app_role, auth.uid()))
  WITH CHECK (public.has_role('admin'::public.app_role, auth.uid()));

CREATE POLICY "Public can view active officers" ON public.officers
  FOR SELECT TO anon
  USING (is_active = true);

INSERT INTO storage.buckets (id, name, public) VALUES ('officer-assets', 'officer-assets', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Admins upload officer assets" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'officer-assets' AND public.has_role('admin'::public.app_role, auth.uid()));

CREATE POLICY "Admins update officer assets" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'officer-assets' AND public.has_role('admin'::public.app_role, auth.uid()));

CREATE POLICY "Admins delete officer assets" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'officer-assets' AND public.has_role('admin'::public.app_role, auth.uid()));

CREATE POLICY "Public view officer assets" ON storage.objects
  FOR SELECT TO public
  USING (bucket_id = 'officer-assets');
