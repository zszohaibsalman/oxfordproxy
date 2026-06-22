-- Site settings table for admin-configurable values
CREATE TABLE IF NOT EXISTS public.site_settings (
  key text PRIMARY KEY,
  value text NOT NULL DEFAULT '',
  label text NOT NULL DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;

-- Anyone can read site settings (needed for footer on public pages)
DO $$ BEGIN
  CREATE POLICY "Public can read site settings"
    ON public.site_settings FOR SELECT
    TO public
    USING (true);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Only admins can modify site settings
DO $$ BEGIN
  CREATE POLICY "Admins can manage site settings"
    ON public.site_settings FOR ALL
    TO authenticated
    USING (EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Seed default values
INSERT INTO public.site_settings (key, label, value) VALUES
  ('social_instagram', 'Instagram', 'https://www.instagram.com/oxfordskillscenteroftechnology'),
  ('social_facebook', 'Facebook', 'https://www.facebook.com/oxfordskillscenteroftechnologyltd'),
  ('social_twitter', 'X (Twitter)', 'https://x.com/oxford_skills'),
  ('social_linkedin', 'LinkedIn', 'https://linkedin.com/company/oxford-skills-center-of-technology-ltd'),
  ('social_whatsapp', 'WhatsApp Link', ''),
  ('social_tiktok', 'TikTok', ''),
  ('social_youtube', 'YouTube', ''),
  ('social_telegram', 'Telegram', 'https://t.me/oxfordskillscenteroftechnology'),
  ('whatsapp_number', 'WhatsApp Number (with country code)', '+447782274482'),
  ('whatsapp_message', 'WhatsApp Pre-filled Message', 'Hello! I am interested in studying at OSCT.')
ON CONFLICT (key) DO NOTHING;
