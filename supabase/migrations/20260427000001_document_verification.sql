-- Document verification columns for student_applications
ALTER TABLE public.student_applications
  ADD COLUMN IF NOT EXISTS documents_verified boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS documents_verified_at timestamptz,
  ADD COLUMN IF NOT EXISTS document_checks jsonb NOT NULL DEFAULT '{}';
