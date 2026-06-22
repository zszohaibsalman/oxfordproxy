DROP POLICY IF EXISTS "Service role can manage mail queue" ON public.mail_queue;

REVOKE EXECUTE ON FUNCTION public.notify_mail_queue_insert() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.notify_mail_queue_insert() FROM anon;
REVOKE EXECUTE ON FUNCTION public.notify_mail_queue_insert() FROM authenticated;
GRANT EXECUTE ON FUNCTION public.notify_mail_queue_insert() TO service_role;