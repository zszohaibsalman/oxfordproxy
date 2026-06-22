
ALTER TABLE public.student_applications
  ADD COLUMN IF NOT EXISTS matriculation_url TEXT,
  ADD COLUMN IF NOT EXISTS intermediate_url TEXT,
  ADD COLUMN IF NOT EXISTS bachelors_transcript_url TEXT,
  ADD COLUMN IF NOT EXISTS masters_transcript_url TEXT,
  ADD COLUMN IF NOT EXISTS phd_doctorate_url TEXT,
  ADD COLUMN IF NOT EXISTS other_degrees_url TEXT,
  ADD COLUMN IF NOT EXISTS bed_url TEXT,
  ADD COLUMN IF NOT EXISTS med_url TEXT,
  ADD COLUMN IF NOT EXISTS professional_qualifications_url TEXT,
  ADD COLUMN IF NOT EXISTS cv_resume_url TEXT,
  ADD COLUMN IF NOT EXISTS national_id_url TEXT,
  ADD COLUMN IF NOT EXISTS domicile_proof_url TEXT,
  ADD COLUMN IF NOT EXISTS birth_certificate_url TEXT,
  ADD COLUMN IF NOT EXISTS driving_licence_url TEXT;
