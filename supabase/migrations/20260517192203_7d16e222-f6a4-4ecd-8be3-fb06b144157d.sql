
CREATE TABLE IF NOT EXISTS public.officers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  designation text NOT NULL,
  organization text NOT NULL DEFAULT 'Oxford Skills Center',
  signature_url text,
  stamp_url text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.officers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin full access officers"
  ON public.officers FOR ALL
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Anyone can read active officers"
  ON public.officers FOR SELECT
  USING (is_active = true);

CREATE TRIGGER update_officers_updated_at
  BEFORE UPDATE ON public.officers
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

INSERT INTO storage.buckets (id, name, public)
VALUES ('officer-assets', 'officer-assets', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Public read officer assets"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'officer-assets');

CREATE POLICY "Admins upload officer assets"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'officer-assets' AND public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins update officer assets"
  ON storage.objects FOR UPDATE
  USING (bucket_id = 'officer-assets' AND public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins delete officer assets"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'officer-assets' AND public.has_role(auth.uid(), 'admin'));
