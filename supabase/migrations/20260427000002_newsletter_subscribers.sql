-- Newsletter subscribers table
CREATE TABLE IF NOT EXISTS public.newsletter_subscribers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL,
  first_name text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'active',
  unsubscribe_token text NOT NULL DEFAULT encode(gen_random_bytes(24), 'hex'),
  interests text[] DEFAULT '{}',
  subscribed_at timestamptz NOT NULL DEFAULT now(),
  unsubscribed_at timestamptz,
  CONSTRAINT newsletter_subscribers_email_unique UNIQUE (email)
);

ALTER TABLE public.newsletter_subscribers ENABLE ROW LEVEL SECURITY;

-- Anyone can subscribe (public form)
DO $$ BEGIN
  CREATE POLICY "Anyone can subscribe to newsletter"
    ON public.newsletter_subscribers FOR INSERT
    TO public
    WITH CHECK (true);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Anyone can unsubscribe themselves (by token match - handled in code)
DO $$ BEGIN
  CREATE POLICY "Anyone can update their own subscription"
    ON public.newsletter_subscribers FOR UPDATE
    TO public
    USING (true);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Admins can read and manage all subscriptions
DO $$ BEGIN
  CREATE POLICY "Admins can manage newsletter subscribers"
    ON public.newsletter_subscribers FOR ALL
    TO authenticated
    USING (EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
