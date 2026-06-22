-- Fix recursive RLS policy on user_roles causing 500 errors during auth/profile fetches
DROP POLICY IF EXISTS "Admins can view all roles" ON public.user_roles;

CREATE POLICY "Admins can view all roles"
ON public.user_roles
FOR SELECT
TO authenticated
USING (public.has_role('admin'::public.app_role, auth.uid()));