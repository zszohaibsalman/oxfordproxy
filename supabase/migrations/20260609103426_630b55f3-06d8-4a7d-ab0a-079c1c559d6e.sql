CREATE TABLE IF NOT EXISTS public.mail_queue (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_email text NOT NULL,
  subject text NOT NULL,
  html_content text NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'sent', 'failed')),
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.mail_queue TO authenticated;
GRANT ALL ON public.mail_queue TO service_role;

ALTER TABLE public.mail_queue ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins can manage mail queue" ON public.mail_queue;
CREATE POLICY "Admins can manage mail queue"
ON public.mail_queue
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'::public.app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

DROP POLICY IF EXISTS "Service role can manage mail queue" ON public.mail_queue;
CREATE POLICY "Service role can manage mail queue"
ON public.mail_queue
FOR ALL
TO service_role
USING (true)
WITH CHECK (true);

CREATE INDEX IF NOT EXISTS idx_mail_queue_status_created_at ON public.mail_queue(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_mail_queue_recipient_email ON public.mail_queue(recipient_email);

CREATE OR REPLACE FUNCTION public.notify_mail_queue_insert()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM pg_notify(
    'mail_queue_inserted',
    json_build_object(
      'id', NEW.id,
      'recipient_email', NEW.recipient_email,
      'subject', NEW.subject,
      'status', NEW.status,
      'created_at', NEW.created_at
    )::text
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_mail_queue_insert_notify ON public.mail_queue;
CREATE TRIGGER on_mail_queue_insert_notify
AFTER INSERT ON public.mail_queue
FOR EACH ROW
EXECUTE FUNCTION public.notify_mail_queue_insert();