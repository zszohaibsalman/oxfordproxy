CREATE TABLE IF NOT EXISTS public.admin_student_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_user_id uuid NOT NULL,
  subject text NOT NULL DEFAULT 'Message from Oxford Skills Center',
  message text NOT NULL,
  sent_at timestamptz NOT NULL DEFAULT now(),
  message_id text,
  email_status text DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.admin_student_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage messages"
  ON public.admin_student_messages
  FOR ALL
  USING (true)
  WITH CHECK (true);

CREATE INDEX IF NOT EXISTS idx_admin_student_messages_student
  ON public.admin_student_messages (student_user_id, sent_at DESC);
