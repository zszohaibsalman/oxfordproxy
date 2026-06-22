-- Agent portal enhancements:
-- 1. Commission rate on agent_applications
-- 2. Document URLs on agent_students
-- 3. Agent-admin messaging table

-- Add commission rate to agent_applications (default 10%)
DO $$ BEGIN
  ALTER TABLE public.agent_applications ADD COLUMN commission_rate NUMERIC(5,2) NOT NULL DEFAULT 10.00;
EXCEPTION WHEN duplicate_column THEN NULL; END $$;

-- Add document URLs to agent_students
DO $$ BEGIN ALTER TABLE public.agent_students ADD COLUMN passport_copy_url text; EXCEPTION WHEN duplicate_column THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE public.agent_students ADD COLUMN academic_transcript_url text; EXCEPTION WHEN duplicate_column THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE public.agent_students ADD COLUMN english_certificate_url text; EXCEPTION WHEN duplicate_column THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE public.agent_students ADD COLUMN passport_photo_url text; EXCEPTION WHEN duplicate_column THEN NULL; END $$;

-- Agent <-> Admin messaging table
CREATE TABLE IF NOT EXISTS public.agent_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  agent_user_id uuid NOT NULL,
  agent_code text NOT NULL DEFAULT '',
  direction text NOT NULL CHECK (direction IN ('agent_to_admin', 'admin_to_agent')),
  subject text NOT NULL DEFAULT '',
  body text NOT NULL DEFAULT '',
  read_by_admin boolean NOT NULL DEFAULT false,
  read_by_agent boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.agent_messages ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  CREATE POLICY "Agents can view own messages"
    ON public.agent_messages FOR SELECT
    TO authenticated
    USING (auth.uid() = agent_user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "Agents can insert own messages"
    ON public.agent_messages FOR INSERT
    TO authenticated
    WITH CHECK (auth.uid() = agent_user_id AND direction = 'agent_to_admin');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "Agents can mark messages read"
    ON public.agent_messages FOR UPDATE
    TO authenticated
    USING (auth.uid() = agent_user_id)
    WITH CHECK (auth.uid() = agent_user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "Admins can manage all agent messages"
    ON public.agent_messages FOR ALL
    TO authenticated
    USING (EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE INDEX IF NOT EXISTS idx_agent_messages_agent ON public.agent_messages(agent_user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_agent_messages_unread_admin ON public.agent_messages(read_by_admin) WHERE read_by_admin = false;
