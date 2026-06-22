# Fix: "Could not find the table 'public.generated_letters' in the schema cache"

## Root cause

This app does NOT talk to Lovable Cloud for data. `src/integrations/supabase/client.ts` re-exports `externalSupabase`, which points at your own Supabase project:

```
https://pvjecvyqrrmmreehizrz.supabase.co
```

A migration for `generated_letters` exists in `supabase/migrations/` — but Lovable's migration tool applies migrations to **Lovable Cloud's** database (`fneccmjfqfsogcmjtnop`), not to your external project. So the table was never actually created where the app reads/writes (`pvjecvyqrrmmreehizrz`). That's why every letter editor (Conditional, Unconditional, CAS, FeeSlip) fails on Save & Print with the schema-cache error.

`StudentDashboardPage` and `VerifyLetterPage` also query the same missing table, so student-side letter listing/verification is silently broken too.

## Plan

Create the table directly in **your external Supabase project** by running this SQL in its SQL Editor (Supabase dashboard for project `pvjecvyqrrmmreehizrz`):

```sql
CREATE TABLE IF NOT EXISTS public.generated_letters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id uuid NOT NULL,
  letter_type text NOT NULL,
  letter_html text NOT NULL,
  reference_number text,
  applicant_name text,
  course_name text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.generated_letters ENABLE ROW LEVEL SECURITY;

-- Admins can do everything (assumes has_role(app_role, uuid) exists in that project)
CREATE POLICY "Admins can manage generated letters"
  ON public.generated_letters FOR ALL
  TO authenticated
  USING (public.has_role('admin'::app_role, auth.uid()))
  WITH CHECK (public.has_role('admin'::app_role, auth.uid()));

-- Public can view (for QR verification)
CREATE POLICY "Anyone can view generated letters"
  ON public.generated_letters FOR SELECT
  TO anon, authenticated
  USING (true);
```

After running, Save & Print will work and student dashboard/verification pages will start populating.

## Important question for you

Lovable can only auto-apply migrations to Lovable Cloud, not to your external Supabase project. Do you want to:

1. **Run the SQL yourself** in the external project's SQL Editor (fastest, recommended), OR
2. **Switch the app to Lovable Cloud** so I can manage migrations from here (bigger change — would require re-pointing the client and migrating existing data), OR
3. Have me check whether any other tables used by the app (e.g. `student_applications`, `site_settings`, `officers`, `admin_student_messages`, `newsletter_subscribers`, `alumni_registrations`) are also missing in the external project, and produce a single SQL bundle for you to run?

Tell me which option, and I'll proceed.
