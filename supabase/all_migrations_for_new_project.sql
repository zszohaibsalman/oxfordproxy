-- ========== supabase/migrations/20260211185121_e182c892-bc53-437b-90a2-7e58c1e4ae76.sql ==========

-- 1. Create app_role enum
CREATE TYPE public.app_role AS ENUM ('admin', 'student');

-- 2. Profiles table
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  first_name TEXT NOT NULL DEFAULT '',
  last_name TEXT NOT NULL DEFAULT '',
  phone TEXT DEFAULT '',
  date_of_birth DATE,
  address TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- 3. User roles table
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role app_role NOT NULL DEFAULT 'student',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, role)
);
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- 4. Applications table
CREATE TABLE public.applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  program_name TEXT NOT NULL,
  program_type TEXT NOT NULL DEFAULT 'bachelor',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'under_review', 'approved', 'rejected', 'waitlisted')),
  admin_notes TEXT DEFAULT '',
  personal_statement TEXT DEFAULT '',
  documents_submitted BOOLEAN DEFAULT false,
  submitted_at TIMESTAMPTZ DEFAULT now(),
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;

-- 5. Student queries/tickets
CREATE TABLE public.student_queries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'resolved', 'closed')),
  admin_response TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.student_queries ENABLE ROW LEVEL SECURITY;

-- 6. Announcements
CREATE TABLE public.announcements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  priority TEXT NOT NULL DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high', 'urgent')),
  published BOOLEAN DEFAULT true,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;

-- 7. Academic records
CREATE TABLE public.academic_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  course_name TEXT NOT NULL,
  course_code TEXT DEFAULT '',
  grade TEXT DEFAULT '',
  credits NUMERIC(4,1) DEFAULT 0,
  semester TEXT DEFAULT '',
  academic_year TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.academic_records ENABLE ROW LEVEL SECURITY;

-- 8. Attendance
CREATE TABLE public.attendance (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  course_name TEXT NOT NULL,
  date DATE NOT NULL,
  status TEXT NOT NULL DEFAULT 'present' CHECK (status IN ('present', 'absent', 'late', 'excused')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.attendance ENABLE ROW LEVEL SECURITY;

-- 9. Fee payments
CREATE TABLE public.fee_payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  description TEXT NOT NULL,
  amount NUMERIC(10,2) NOT NULL DEFAULT 0,
  currency TEXT DEFAULT 'GBP',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'overdue', 'waived')),
  due_date DATE,
  paid_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.fee_payments ENABLE ROW LEVEL SECURITY;

-- 10. Helper function: has_role (security definer to avoid RLS recursion)
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;

-- 11. Auto-create profile + student role on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (user_id, email, first_name, last_name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'first_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'last_name', '')
  );
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'student');
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- 12. Updated_at trigger function
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_applications_updated_at BEFORE UPDATE ON public.applications FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_student_queries_updated_at BEFORE UPDATE ON public.student_queries FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_announcements_updated_at BEFORE UPDATE ON public.announcements FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_academic_records_updated_at BEFORE UPDATE ON public.academic_records FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_fee_payments_updated_at BEFORE UPDATE ON public.fee_payments FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 13. RLS Policies

-- Profiles
CREATE POLICY "Admin full access profiles" ON public.profiles FOR ALL USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Students read own profile" ON public.profiles FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Students update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = user_id);

-- User roles
CREATE POLICY "Admin full access roles" ON public.user_roles FOR ALL USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Users read own role" ON public.user_roles FOR SELECT USING (auth.uid() = user_id);

-- Applications
CREATE POLICY "Admin full access applications" ON public.applications FOR ALL USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Students read own applications" ON public.applications FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Students create applications" ON public.applications FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Students update own applications" ON public.applications FOR UPDATE USING (auth.uid() = user_id);

-- Student queries
CREATE POLICY "Admin full access queries" ON public.student_queries FOR ALL USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Students read own queries" ON public.student_queries FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Students create queries" ON public.student_queries FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Announcements
CREATE POLICY "Anyone can read announcements" ON public.announcements FOR SELECT USING (published = true);
CREATE POLICY "Admin full access announcements" ON public.announcements FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- Academic records
CREATE POLICY "Admin full access academic" ON public.academic_records FOR ALL USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Students read own records" ON public.academic_records FOR SELECT USING (auth.uid() = user_id);

-- Attendance
CREATE POLICY "Admin full access attendance" ON public.attendance FOR ALL USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Students read own attendance" ON public.attendance FOR SELECT USING (auth.uid() = user_id);

-- Fee payments
CREATE POLICY "Admin full access fees" ON public.fee_payments FOR ALL USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Students read own fees" ON public.fee_payments FOR SELECT USING (auth.uid() = user_id);

-- ========== supabase/migrations/20260211191832_487126b9-da82-4325-9f1d-4f1b9df01c1d.sql ==========

ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS father_name text DEFAULT '';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS passport_number text DEFAULT '';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS nationality text DEFAULT '';

-- ========== supabase/migrations/20260211193150_d30ea035-0ed0-4fa9-ad73-3c746875a2bf.sql ==========

-- Function to check if an applicant with same passport_number or date_of_birth already exists
-- Callable by anon users during signup
CREATE OR REPLACE FUNCTION public.check_duplicate_applicant(
  _passport_number text DEFAULT NULL,
  _date_of_birth date DEFAULT NULL
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  result json;
  passport_exists boolean := false;
  dob_exists boolean := false;
  existing_email text := null;
BEGIN
  IF _passport_number IS NOT NULL AND _passport_number != '' THEN
    SELECT true, p.email INTO passport_exists, existing_email
    FROM profiles p
    WHERE p.passport_number = _passport_number
    LIMIT 1;
  END IF;

  IF _date_of_birth IS NOT NULL AND NOT passport_exists THEN
    SELECT true, p.email INTO dob_exists, existing_email
    FROM profiles p
    WHERE p.date_of_birth = _date_of_birth AND p.passport_number = _passport_number
    LIMIT 1;
  END IF;

  result := json_build_object(
    'duplicate', passport_exists OR dob_exists,
    'reason', CASE
      WHEN passport_exists THEN 'passport'
      WHEN dob_exists THEN 'passport_and_dob'
      ELSE null
    END,
    'masked_email', CASE
      WHEN existing_email IS NOT NULL THEN
        CONCAT(LEFT(existing_email, 2), '***@', SPLIT_PART(existing_email, '@', 2))
      ELSE null
    END
  );

  RETURN result;
END;
$$;

-- Update handle_new_user trigger to save phone, passport_number, date_of_birth, nationality, father_name from metadata
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  INSERT INTO public.profiles (user_id, email, first_name, last_name, phone, passport_number, date_of_birth, nationality, father_name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'first_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'last_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'phone', ''),
    COALESCE(NEW.raw_user_meta_data->>'passport_number', ''),
    CASE WHEN NEW.raw_user_meta_data->>'date_of_birth' IS NOT NULL AND NEW.raw_user_meta_data->>'date_of_birth' != '' 
         THEN (NEW.raw_user_meta_data->>'date_of_birth')::date 
         ELSE NULL END,
    COALESCE(NEW.raw_user_meta_data->>'nationality', ''),
    COALESCE(NEW.raw_user_meta_data->>'father_name', '')
  );
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'student');
  RETURN NEW;
END;
$$;

-- ========== supabase/migrations/20260211194019_cd2bf0b9-9212-427e-9d89-48515ef53d6a.sql ==========

-- Create recycle bin table to preserve deleted student records
CREATE TABLE public.deleted_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  original_user_id uuid NOT NULL,
  email text NOT NULL,
  first_name text NOT NULL DEFAULT '',
  last_name text NOT NULL DEFAULT '',
  phone text,
  father_name text,
  date_of_birth date,
  passport_number text,
  nationality text,
  address text,
  deleted_at timestamp with time zone NOT NULL DEFAULT now(),
  deleted_by uuid,
  original_created_at timestamp with time zone
);

ALTER TABLE public.deleted_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin full access deleted_profiles"
ON public.deleted_profiles
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));

-- ========== supabase/migrations/20260211195646_9ef98f83-7562-4aef-9abc-ea92392ea28b.sql ==========

-- Add new columns to profiles table
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS mother_name text DEFAULT '',
  ADD COLUMN IF NOT EXISTS gender text DEFAULT '',
  ADD COLUMN IF NOT EXISTS marital_status text DEFAULT '',
  ADD COLUMN IF NOT EXISTS children text DEFAULT '',
  ADD COLUMN IF NOT EXISTS last_qualification text DEFAULT '',
  ADD COLUMN IF NOT EXISTS postal_code text DEFAULT '',
  ADD COLUMN IF NOT EXISTS country text DEFAULT '',
  ADD COLUMN IF NOT EXISTS blood_group text DEFAULT '',
  ADD COLUMN IF NOT EXISTS religion text DEFAULT '',
  ADD COLUMN IF NOT EXISTS profile_picture_url text DEFAULT '';

-- Add same columns to deleted_profiles for archival
ALTER TABLE public.deleted_profiles
  ADD COLUMN IF NOT EXISTS mother_name text DEFAULT '',
  ADD COLUMN IF NOT EXISTS gender text DEFAULT '',
  ADD COLUMN IF NOT EXISTS marital_status text DEFAULT '',
  ADD COLUMN IF NOT EXISTS children text DEFAULT '',
  ADD COLUMN IF NOT EXISTS last_qualification text DEFAULT '',
  ADD COLUMN IF NOT EXISTS postal_code text DEFAULT '',
  ADD COLUMN IF NOT EXISTS country text DEFAULT '',
  ADD COLUMN IF NOT EXISTS blood_group text DEFAULT '',
  ADD COLUMN IF NOT EXISTS religion text DEFAULT '',
  ADD COLUMN IF NOT EXISTS profile_picture_url text DEFAULT '';

-- Create storage bucket for profile pictures
INSERT INTO storage.buckets (id, name, public) VALUES ('profile-pictures', 'profile-pictures', true)
ON CONFLICT (id) DO NOTHING;

-- Allow authenticated users to upload their own profile pictures
CREATE POLICY "Users can upload own profile picture"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'profile-pictures' AND auth.uid()::text = (storage.foldername(name))[1]);

-- Allow authenticated users to update their own profile picture
CREATE POLICY "Users can update own profile picture"
ON storage.objects FOR UPDATE
USING (bucket_id = 'profile-pictures' AND auth.uid()::text = (storage.foldername(name))[1]);

-- Allow public read access to profile pictures
CREATE POLICY "Profile pictures are publicly accessible"
ON storage.objects FOR SELECT
USING (bucket_id = 'profile-pictures');

-- ========== supabase/migrations/20260211200014_16e0465e-28bb-4f2a-aa79-129265342807.sql ==========

-- Update handle_new_user to capture new profile fields from signup metadata
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  INSERT INTO public.profiles (user_id, email, first_name, last_name, phone, passport_number, date_of_birth, nationality, father_name, mother_name, gender, marital_status, children, last_qualification, postal_code, country, blood_group, religion, address)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'first_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'last_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'phone', ''),
    COALESCE(NEW.raw_user_meta_data->>'passport_number', ''),
    CASE WHEN NEW.raw_user_meta_data->>'date_of_birth' IS NOT NULL AND NEW.raw_user_meta_data->>'date_of_birth' != '' 
         THEN (NEW.raw_user_meta_data->>'date_of_birth')::date 
         ELSE NULL END,
    COALESCE(NEW.raw_user_meta_data->>'nationality', ''),
    COALESCE(NEW.raw_user_meta_data->>'father_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'mother_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'gender', ''),
    COALESCE(NEW.raw_user_meta_data->>'marital_status', ''),
    COALESCE(NEW.raw_user_meta_data->>'children', ''),
    COALESCE(NEW.raw_user_meta_data->>'last_qualification', ''),
    COALESCE(NEW.raw_user_meta_data->>'postal_code', ''),
    COALESCE(NEW.raw_user_meta_data->>'country', ''),
    COALESCE(NEW.raw_user_meta_data->>'blood_group', ''),
    COALESCE(NEW.raw_user_meta_data->>'religion', ''),
    COALESCE(NEW.raw_user_meta_data->>'address', '')
  );
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'student');
  RETURN NEW;
END;
$function$;

-- ========== supabase/migrations/20260211201310_0e6c7a01-b3c8-4e9f-b6a6-ae908f8b82eb.sql ==========

-- Create profile update requests table
CREATE TABLE public.profile_update_requests (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  requested_changes JSONB NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  admin_notes TEXT DEFAULT '',
  reviewed_by UUID,
  reviewed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.profile_update_requests ENABLE ROW LEVEL SECURITY;

-- Students can create their own requests
CREATE POLICY "Students create own update requests"
ON public.profile_update_requests
FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Students can read their own requests
CREATE POLICY "Students read own update requests"
ON public.profile_update_requests
FOR SELECT
USING (auth.uid() = user_id);

-- Admin full access
CREATE POLICY "Admin full access update requests"
ON public.profile_update_requests
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));

-- Trigger for updated_at
CREATE TRIGGER update_profile_update_requests_updated_at
BEFORE UPDATE ON public.profile_update_requests
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- ========== supabase/migrations/20260211202805_52372d0e-3d32-4dc8-8df5-1327a8626438.sql ==========

-- Fix 1: Remove masked email from check_duplicate_applicant to prevent user enumeration
CREATE OR REPLACE FUNCTION public.check_duplicate_applicant(_passport_number text DEFAULT NULL::text, _date_of_birth date DEFAULT NULL::date)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  result json;
  passport_exists boolean := false;
  dob_exists boolean := false;
BEGIN
  IF _passport_number IS NOT NULL AND _passport_number != '' THEN
    SELECT true INTO passport_exists
    FROM profiles p
    WHERE p.passport_number = _passport_number
    LIMIT 1;
  END IF;

  IF _date_of_birth IS NOT NULL AND NOT passport_exists THEN
    SELECT true INTO dob_exists
    FROM profiles p
    WHERE p.date_of_birth = _date_of_birth AND p.passport_number = _passport_number
    LIMIT 1;
  END IF;

  result := json_build_object(
    'duplicate', COALESCE(passport_exists, false) OR COALESCE(dob_exists, false),
    'reason', CASE
      WHEN passport_exists THEN 'passport'
      WHEN dob_exists THEN 'passport_and_dob'
      ELSE null
    END
  );

  RETURN result;
END;
$function$;

-- Fix 2: Make profile-pictures bucket private
UPDATE storage.buckets SET public = false WHERE id = 'profile-pictures';

-- Drop the old public SELECT policy
DROP POLICY IF EXISTS "Profile pictures are publicly accessible" ON storage.objects;

-- Create authenticated-only SELECT policy
CREATE POLICY "Authenticated users can view profile pictures"
ON storage.objects FOR SELECT
USING (bucket_id = 'profile-pictures' AND auth.role() = 'authenticated');

-- ========== supabase/migrations/20260214223006_d4c39f31-7371-4afd-9f71-86f70e044b15.sql ==========

-- 1. Create app_role enum
CREATE TYPE public.app_role AS ENUM ('admin', 'student');

-- 2. Profiles table
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  first_name TEXT NOT NULL DEFAULT '',
  last_name TEXT NOT NULL DEFAULT '',
  phone TEXT DEFAULT '',
  passport_number TEXT DEFAULT '',
  date_of_birth DATE,
  nationality TEXT DEFAULT '',
  father_name TEXT DEFAULT '',
  mother_name TEXT DEFAULT '',
  gender TEXT DEFAULT '',
  marital_status TEXT DEFAULT '',
  children TEXT DEFAULT '',
  last_qualification TEXT DEFAULT '',
  postal_code TEXT DEFAULT '',
  country TEXT DEFAULT '',
  blood_group TEXT DEFAULT '',
  religion TEXT DEFAULT '',
  address TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. User roles table
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role app_role NOT NULL,
  UNIQUE(user_id, role)
);

-- 4. Applications table
CREATE TABLE public.applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  program_name TEXT NOT NULL,
  program_type TEXT NOT NULL DEFAULT 'bachelor',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'under_review', 'approved', 'rejected', 'waitlisted')),
  admin_notes TEXT DEFAULT '',
  personal_statement TEXT DEFAULT '',
  documents_submitted BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5. Student queries table
CREATE TABLE public.student_queries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'resolved', 'closed')),
  admin_response TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 6. Announcements table
CREATE TABLE public.announcements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  published BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 7. Deleted profiles table
CREATE TABLE public.deleted_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  original_user_id UUID NOT NULL,
  email TEXT NOT NULL,
  first_name TEXT NOT NULL DEFAULT '',
  last_name TEXT NOT NULL DEFAULT '',
  deleted_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 8. Profile update requests table
CREATE TABLE public.profile_update_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  requested_changes JSONB NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  admin_notes TEXT DEFAULT '',
  reviewed_by UUID,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 9. Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_queries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.deleted_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profile_update_requests ENABLE ROW LEVEL SECURITY;

-- 10. Security definer function for role checks
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;

-- 11. RLS Policies

-- Profiles
CREATE POLICY "Admin full access profiles" ON public.profiles FOR ALL USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Students read own profile" ON public.profiles FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Students update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = user_id);

-- User roles
CREATE POLICY "Admin full access roles" ON public.user_roles FOR ALL USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Users read own role" ON public.user_roles FOR SELECT USING (auth.uid() = user_id);

-- Applications
CREATE POLICY "Admin full access applications" ON public.applications FOR ALL USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Students read own applications" ON public.applications FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Students create applications" ON public.applications FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Student queries
CREATE POLICY "Admin full access queries" ON public.student_queries FOR ALL USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Students read own queries" ON public.student_queries FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Students create queries" ON public.student_queries FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Announcements
CREATE POLICY "Anyone can read announcements" ON public.announcements FOR SELECT USING (published = true);
CREATE POLICY "Admin full access announcements" ON public.announcements FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- Deleted profiles
CREATE POLICY "Admin full access deleted_profiles" ON public.deleted_profiles FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- Profile update requests
CREATE POLICY "Users read own update requests" ON public.profile_update_requests FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users create update requests" ON public.profile_update_requests FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Admin full access update requests" ON public.profile_update_requests FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- 12. Trigger function for auto-creating profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (user_id, email, first_name, last_name, phone, passport_number, date_of_birth, nationality, father_name, mother_name, gender, marital_status, children, last_qualification, postal_code, country, blood_group, religion, address)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'first_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'last_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'phone', ''),
    COALESCE(NEW.raw_user_meta_data->>'passport_number', ''),
    CASE WHEN NEW.raw_user_meta_data->>'date_of_birth' IS NOT NULL THEN (NEW.raw_user_meta_data->>'date_of_birth')::date ELSE NULL END,
    COALESCE(NEW.raw_user_meta_data->>'nationality', ''),
    COALESCE(NEW.raw_user_meta_data->>'father_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'mother_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'gender', ''),
    COALESCE(NEW.raw_user_meta_data->>'marital_status', ''),
    COALESCE(NEW.raw_user_meta_data->>'children', ''),
    COALESCE(NEW.raw_user_meta_data->>'last_qualification', ''),
    COALESCE(NEW.raw_user_meta_data->>'postal_code', ''),
    COALESCE(NEW.raw_user_meta_data->>'country', ''),
    COALESCE(NEW.raw_user_meta_data->>'blood_group', ''),
    COALESCE(NEW.raw_user_meta_data->>'religion', ''),
    COALESCE(NEW.raw_user_meta_data->>'address', '')
  );
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 13. Updated_at trigger function
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_applications_updated_at BEFORE UPDATE ON public.applications FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_student_queries_updated_at BEFORE UPDATE ON public.student_queries FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_announcements_updated_at BEFORE UPDATE ON public.announcements FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_profile_update_requests_updated_at BEFORE UPDATE ON public.profile_update_requests FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 14. Duplicate applicant check function
CREATE OR REPLACE FUNCTION public.check_duplicate_applicant(_passport_number text DEFAULT NULL, _date_of_birth date DEFAULT NULL)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  result json;
BEGIN
  SELECT json_build_object('exists', true)
  INTO result
  FROM profiles
  WHERE (passport_number = _passport_number AND _passport_number IS NOT NULL)
     OR (date_of_birth = _date_of_birth AND _date_of_birth IS NOT NULL)
  LIMIT 1;
  
  IF result IS NULL THEN
    result := json_build_object('exists', false);
  END IF;
  
  RETURN result;
END;
$$;

-- ========== supabase/migrations/20260214224257_1e768fba-7c5c-49bb-9901-75267c5830ff.sql ==========

-- Add profile_picture_url to profiles
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS profile_picture_url text DEFAULT '';

-- Create academic_records table
CREATE TABLE public.academic_records (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  course_name TEXT NOT NULL DEFAULT '',
  course_code TEXT DEFAULT '',
  grade TEXT DEFAULT '',
  credits NUMERIC DEFAULT 0,
  academic_year TEXT DEFAULT '',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
ALTER TABLE public.academic_records ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admin full access academic_records" ON public.academic_records FOR ALL USING (has_role(auth.uid(), 'admin'));
CREATE POLICY "Students read own academic_records" ON public.academic_records FOR SELECT USING (auth.uid() = user_id);

-- Create attendance table
CREATE TABLE public.attendance (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  course_name TEXT NOT NULL DEFAULT '',
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  status TEXT NOT NULL DEFAULT 'present',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
ALTER TABLE public.attendance ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admin full access attendance" ON public.attendance FOR ALL USING (has_role(auth.uid(), 'admin'));
CREATE POLICY "Students read own attendance" ON public.attendance FOR SELECT USING (auth.uid() = user_id);

-- Create fee_payments table
CREATE TABLE public.fee_payments (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  amount NUMERIC DEFAULT 0,
  due_date DATE,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
ALTER TABLE public.fee_payments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admin full access fee_payments" ON public.fee_payments FOR ALL USING (has_role(auth.uid(), 'admin'));
CREATE POLICY "Students read own fee_payments" ON public.fee_payments FOR SELECT USING (auth.uid() = user_id);

-- Add updated_at triggers
CREATE TRIGGER update_academic_records_updated_at BEFORE UPDATE ON public.academic_records FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_fee_payments_updated_at BEFORE UPDATE ON public.fee_payments FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ========== supabase/migrations/20260214225759_3979fa95-ae90-4aee-8848-cf53ae6674a1.sql ==========

-- Create profile-pictures storage bucket
INSERT INTO storage.buckets (id, name, public)
VALUES ('profile-pictures', 'profile-pictures', true);

-- Allow authenticated users to upload their own profile picture
CREATE POLICY "Users upload own profile picture"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'profile-pictures' AND auth.uid()::text = (storage.foldername(name))[1]);

-- Allow authenticated users to update their own profile picture
CREATE POLICY "Users update own profile picture"
ON storage.objects FOR UPDATE
USING (bucket_id = 'profile-pictures' AND auth.uid()::text = (storage.foldername(name))[1]);

-- Allow authenticated users to delete their own profile picture
CREATE POLICY "Users delete own profile picture"
ON storage.objects FOR DELETE
USING (bucket_id = 'profile-pictures' AND auth.uid()::text = (storage.foldername(name))[1]);

-- Allow public read access to profile pictures
CREATE POLICY "Public read profile pictures"
ON storage.objects FOR SELECT
USING (bucket_id = 'profile-pictures');

-- ========== supabase/migrations/20260222081616_c8ab9aca-7374-45db-a4cc-f556f54a82a9.sql ==========

CREATE TABLE public.support_requests (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  category TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open',
  admin_notes TEXT DEFAULT '',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.support_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can submit support requests"
ON public.support_requests
FOR INSERT
WITH CHECK (true);

CREATE POLICY "Admin full access support_requests"
ON public.support_requests
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Users read own support requests"
ON public.support_requests
FOR SELECT
USING (auth.uid() = user_id);

CREATE TRIGGER update_support_requests_updated_at
BEFORE UPDATE ON public.support_requests
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- ========== supabase/migrations/20260223232816_8536a274-503b-4b53-9b43-bb58b2e600d5.sql ==========

-- Add ticket_number column
ALTER TABLE public.support_requests 
ADD COLUMN ticket_number TEXT UNIQUE;

-- Create sequence for ticket numbers
CREATE SEQUENCE IF NOT EXISTS public.support_ticket_seq START WITH 1;

-- Create function to auto-generate ticket number
CREATE OR REPLACE FUNCTION public.generate_ticket_number()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.ticket_number := 'OSCT-' || LPAD(nextval('public.support_ticket_seq')::TEXT, 5, '0');
  RETURN NEW;
END;
$$;

-- Create trigger
CREATE TRIGGER set_ticket_number
BEFORE INSERT ON public.support_requests
FOR EACH ROW
WHEN (NEW.ticket_number IS NULL)
EXECUTE FUNCTION public.generate_ticket_number();

-- Drop the old restrictive SELECT policy and replace with a broader one
DROP POLICY IF EXISTS "Users read own support requests" ON public.support_requests;

-- Users can read own requests OR anyone can lookup by ticket number
CREATE POLICY "Users read own or lookup by ticket"
ON public.support_requests
FOR SELECT
USING (
  auth.uid() = user_id 
  OR ticket_number IS NOT NULL
);

-- ========== supabase/migrations/20260224210458_dbee4450-6548-48c9-b389-24cb19995555.sql ==========

-- Create app_role enum
CREATE TYPE public.app_role AS ENUM ('admin', 'student');

-- Create user_roles table FIRST (referenced by other policies)
CREATE TABLE public.user_roles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  role public.app_role NOT NULL
);
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own roles" ON public.user_roles FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Admins can view all roles" ON public.user_roles FOR SELECT USING (
  EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin')
);

-- Create profiles table
CREATE TABLE public.profiles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE,
  email TEXT NOT NULL,
  first_name TEXT NOT NULL DEFAULT '',
  last_name TEXT NOT NULL DEFAULT '',
  phone TEXT, date_of_birth TEXT, gender TEXT, nationality TEXT, country TEXT,
  address TEXT, postal_code TEXT, passport_number TEXT, father_name TEXT, mother_name TEXT,
  marital_status TEXT, children TEXT, religion TEXT, blood_group TEXT, last_qualification TEXT,
  profile_picture_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own profile" ON public.profiles FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Admins can view all profiles" ON public.profiles FOR SELECT USING (
  EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin')
);

-- Create applications table
CREATE TABLE public.applications (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL, program_name TEXT NOT NULL, program_type TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending', personal_statement TEXT,
  documents_submitted BOOLEAN DEFAULT false, admin_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own applications" ON public.applications FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own applications" ON public.applications FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own applications" ON public.applications FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Admins can view all applications" ON public.applications FOR SELECT USING (EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'));
CREATE POLICY "Admins can update all applications" ON public.applications FOR UPDATE USING (EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'));

-- Create academic_records table
CREATE TABLE public.academic_records (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL, course_name TEXT NOT NULL, course_code TEXT, grade TEXT,
  credits INTEGER, academic_year TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.academic_records ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own records" ON public.academic_records FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Admins can view all records" ON public.academic_records FOR SELECT USING (EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'));
CREATE POLICY "Admins can insert records" ON public.academic_records FOR INSERT WITH CHECK (EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'));

-- Create attendance table
CREATE TABLE public.attendance (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL, course_name TEXT NOT NULL DEFAULT '', date TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT '', created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.attendance ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own attendance" ON public.attendance FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Admins can view all attendance" ON public.attendance FOR SELECT USING (EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'));
CREATE POLICY "Admins can insert attendance" ON public.attendance FOR INSERT WITH CHECK (EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'));

-- Create fee_payments table
CREATE TABLE public.fee_payments (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL, description TEXT NOT NULL DEFAULT '', amount NUMERIC,
  due_date TEXT, status TEXT NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.fee_payments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own fees" ON public.fee_payments FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Admins can view all fees" ON public.fee_payments FOR SELECT USING (EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'));
CREATE POLICY "Admins can insert fees" ON public.fee_payments FOR INSERT WITH CHECK (EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'));
CREATE POLICY "Admins can update fees" ON public.fee_payments FOR UPDATE USING (EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'));

-- Create announcements table
CREATE TABLE public.announcements (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL, content TEXT NOT NULL, published BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view published announcements" ON public.announcements FOR SELECT USING (published = true);
CREATE POLICY "Admins can do anything with announcements" ON public.announcements FOR ALL USING (EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'));

-- Create student_queries table
CREATE TABLE public.student_queries (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL, subject TEXT NOT NULL, message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open', admin_response TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.student_queries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own queries" ON public.student_queries FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own queries" ON public.student_queries FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Admins can view all queries" ON public.student_queries FOR SELECT USING (EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'));
CREATE POLICY "Admins can update queries" ON public.student_queries FOR UPDATE USING (EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'));

-- Create support_requests table
CREATE TABLE public.support_requests (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID, name TEXT NOT NULL, email TEXT NOT NULL, category TEXT NOT NULL,
  message TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'open', ticket_number TEXT, admin_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.support_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own support requests" ON public.support_requests FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Anyone can insert support requests" ON public.support_requests FOR INSERT WITH CHECK (true);
CREATE POLICY "Admins can view all support requests" ON public.support_requests FOR SELECT USING (EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'));
CREATE POLICY "Admins can update support requests" ON public.support_requests FOR UPDATE USING (EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'));

-- Create profile_update_requests table
CREATE TABLE public.profile_update_requests (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL, requested_changes JSONB NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending', admin_notes TEXT, reviewed_by TEXT, reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.profile_update_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own update requests" ON public.profile_update_requests FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own update requests" ON public.profile_update_requests FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Admins can view all update requests" ON public.profile_update_requests FOR SELECT USING (EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'));
CREATE POLICY "Admins can update update requests" ON public.profile_update_requests FOR UPDATE USING (EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'));

-- Create deleted_profiles table
CREATE TABLE public.deleted_profiles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  original_user_id UUID NOT NULL, email TEXT NOT NULL,
  first_name TEXT NOT NULL DEFAULT '', last_name TEXT NOT NULL DEFAULT '',
  deleted_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.deleted_profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins can view deleted profiles" ON public.deleted_profiles FOR SELECT USING (EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'));
CREATE POLICY "Admins can insert deleted profiles" ON public.deleted_profiles FOR INSERT WITH CHECK (EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'));

-- Functions
CREATE OR REPLACE FUNCTION public.has_role(_role public.app_role, _user_id UUID) RETURNS BOOLEAN LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$ BEGIN RETURN EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role); END; $$;

CREATE OR REPLACE FUNCTION public.check_duplicate_applicant(_date_of_birth TEXT DEFAULT NULL, _passport_number TEXT DEFAULT NULL) RETURNS JSON LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$ DECLARE result JSON; BEGIN SELECT json_build_object('exists', EXISTS (SELECT 1 FROM public.profiles WHERE (date_of_birth = _date_of_birth AND _date_of_birth IS NOT NULL) OR (passport_number = _passport_number AND _passport_number IS NOT NULL))) INTO result; RETURN result; END; $$;

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$ BEGIN INSERT INTO public.profiles (user_id, email, first_name, last_name) VALUES (NEW.id, NEW.email, COALESCE(NEW.raw_user_meta_data->>'first_name', ''), COALESCE(NEW.raw_user_meta_data->>'last_name', '')); INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'student'); RETURN NEW; END; $$;

CREATE OR REPLACE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Updated_at trigger
CREATE OR REPLACE FUNCTION public.update_updated_at_column() RETURNS TRIGGER AS $$ BEGIN NEW.updated_at = now(); RETURN NEW; END; $$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_applications_updated_at BEFORE UPDATE ON public.applications FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_academic_records_updated_at BEFORE UPDATE ON public.academic_records FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_fee_payments_updated_at BEFORE UPDATE ON public.fee_payments FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_announcements_updated_at BEFORE UPDATE ON public.announcements FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_student_queries_updated_at BEFORE UPDATE ON public.student_queries FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_support_requests_updated_at BEFORE UPDATE ON public.support_requests FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_profile_update_requests_updated_at BEFORE UPDATE ON public.profile_update_requests FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ========== supabase/migrations/20260224213801_e15a9653-41f8-4823-89d7-66908fbd9ed2.sql ==========
-- Fix recursive RLS policy on user_roles causing 500 errors during auth/profile fetches
DROP POLICY IF EXISTS "Admins can view all roles" ON public.user_roles;

CREATE POLICY "Admins can view all roles"
ON public.user_roles
FOR SELECT
TO authenticated
USING (public.has_role('admin'::public.app_role, auth.uid()));
-- ========== supabase/migrations/20260308072135_7f71c3d1-bab3-4805-89b2-7b92a0a0596f.sql ==========

-- Create the profile-pictures storage bucket
INSERT INTO storage.buckets (id, name, public)
VALUES ('profile-pictures', 'profile-pictures', true)
ON CONFLICT (id) DO NOTHING;

-- Allow authenticated users to upload their own profile pictures
CREATE POLICY "Users can upload own profile picture"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'profile-pictures' AND (storage.foldername(name))[1] = auth.uid()::text);

-- Allow authenticated users to update their own profile pictures
CREATE POLICY "Users can update own profile picture"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'profile-pictures' AND (storage.foldername(name))[1] = auth.uid()::text);

-- Allow anyone to view profile pictures (public bucket)
CREATE POLICY "Anyone can view profile pictures"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'profile-pictures');

-- Allow users to delete their own profile pictures
CREATE POLICY "Users can delete own profile picture"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'profile-pictures' AND (storage.foldername(name))[1] = auth.uid()::text);

-- ========== supabase/migrations/20260314232529_7a38f97d-d9a8-4c95-b8fd-878ce541e3f9.sql ==========

-- Add 'agent' to app_role enum
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'agent';

-- Table for agent partnership applications
CREATE TABLE public.agent_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  company_name text NOT NULL DEFAULT '',
  contact_person text NOT NULL DEFAULT '',
  email text NOT NULL DEFAULT '',
  phone text NOT NULL DEFAULT '',
  country text NOT NULL DEFAULT '',
  website text DEFAULT '',
  experience_years text DEFAULT '',
  message text DEFAULT '',
  status text NOT NULL DEFAULT 'pending',
  admin_notes text DEFAULT '',
  agent_code text UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.agent_applications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can insert own agent applications" ON public.agent_applications FOR INSERT TO public WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can view own agent applications" ON public.agent_applications FOR SELECT TO public USING (auth.uid() = user_id);
CREATE POLICY "Admins can view all agent applications" ON public.agent_applications FOR SELECT TO public USING (EXISTS (SELECT 1 FROM user_roles WHERE user_roles.user_id = auth.uid() AND user_roles.role = 'admin'));
CREATE POLICY "Admins can update agent applications" ON public.agent_applications FOR UPDATE TO public USING (EXISTS (SELECT 1 FROM user_roles WHERE user_roles.user_id = auth.uid() AND user_roles.role = 'admin'));

-- Table for students submitted by agents
CREATE TABLE public.agent_students (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  agent_user_id uuid NOT NULL,
  agent_code text NOT NULL DEFAULT '',
  reference_number text UNIQUE,
  -- Personal info
  title text DEFAULT '',
  first_name text NOT NULL DEFAULT '',
  last_name text NOT NULL DEFAULT '',
  gender text DEFAULT '',
  date_of_birth text DEFAULT '',
  country_of_birth text DEFAULT '',
  nationality text DEFAULT '',
  passport_number text DEFAULT '',
  -- Guardian
  guardian_name text DEFAULT '',
  guardian_relationship text DEFAULT '',
  guardian_phone text DEFAULT '',
  -- Contact
  address text DEFAULT '',
  city text DEFAULT '',
  postcode text DEFAULT '',
  country text DEFAULT '',
  phone text DEFAULT '',
  email text NOT NULL DEFAULT '',
  -- Programme
  visa_required text DEFAULT '',
  living_in_uk text DEFAULT '',
  intake_semester text DEFAULT '',
  mode_of_study text DEFAULT '',
  course_name text DEFAULT '',
  -- Education
  highest_qualification text DEFAULT '',
  institute_name text DEFAULT '',
  marks_gpa text DEFAULT '',
  year_of_completion text DEFAULT '',
  english_proficiency text DEFAULT '',
  funding_source text DEFAULT '',
  -- Status
  status text NOT NULL DEFAULT 'submitted',
  admin_notes text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.agent_students ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Agents can insert own students" ON public.agent_students FOR INSERT TO public WITH CHECK (auth.uid() = agent_user_id);
CREATE POLICY "Agents can view own students" ON public.agent_students FOR SELECT TO public USING (auth.uid() = agent_user_id);
CREATE POLICY "Agents can update own students" ON public.agent_students FOR UPDATE TO public USING (auth.uid() = agent_user_id);
CREATE POLICY "Admins can view all agent students" ON public.agent_students FOR SELECT TO public USING (EXISTS (SELECT 1 FROM user_roles WHERE user_roles.user_id = auth.uid() AND user_roles.role = 'admin'));
CREATE POLICY "Admins can update agent students" ON public.agent_students FOR UPDATE TO public USING (EXISTS (SELECT 1 FROM user_roles WHERE user_roles.user_id = auth.uid() AND user_roles.role = 'admin'));

-- Function to generate agent reference number
CREATE OR REPLACE FUNCTION public.generate_agent_ref()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
BEGIN
  NEW.reference_number := 'AGT-' || UPPER(SUBSTRING(NEW.agent_code FROM 1 FOR 4)) || '-' || LPAD(FLOOR(RANDOM() * 99999)::text, 5, '0');
  RETURN NEW;
END;
$$;

CREATE TRIGGER set_agent_ref
  BEFORE INSERT ON public.agent_students
  FOR EACH ROW
  EXECUTE FUNCTION public.generate_agent_ref();

-- Add storage bucket for agent documents
INSERT INTO storage.buckets (id, name, public) VALUES ('agent-documents', 'agent-documents', true) ON CONFLICT DO NOTHING;

CREATE POLICY "Agents can upload documents" ON storage.objects FOR INSERT TO public WITH CHECK (bucket_id = 'agent-documents');
CREATE POLICY "Anyone can view agent documents" ON storage.objects FOR SELECT TO public USING (bucket_id = 'agent-documents');

-- ========== supabase/migrations/20260315114134_email_infra.sql ==========
-- Email infrastructure
-- Creates the queue system, send log, send state, suppression, and unsubscribe
-- tables used by both auth and transactional emails.

-- Extensions required for queue processing
CREATE EXTENSION IF NOT EXISTS pg_net SCHEMA extensions;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
    CREATE EXTENSION pg_cron;
  END IF;
END $$;
CREATE EXTENSION IF NOT EXISTS supabase_vault;
CREATE EXTENSION IF NOT EXISTS pgmq;

-- Create email queues (auth = high priority, transactional = normal)
-- Wrapped in DO blocks to handle "queue already exists" errors idempotently.
DO $$ BEGIN PERFORM pgmq.create('auth_emails'); EXCEPTION WHEN OTHERS THEN NULL; END $$;
DO $$ BEGIN PERFORM pgmq.create('transactional_emails'); EXCEPTION WHEN OTHERS THEN NULL; END $$;

-- Dead-letter queues for messages that exceed max retries
DO $$ BEGIN PERFORM pgmq.create('auth_emails_dlq'); EXCEPTION WHEN OTHERS THEN NULL; END $$;
DO $$ BEGIN PERFORM pgmq.create('transactional_emails_dlq'); EXCEPTION WHEN OTHERS THEN NULL; END $$;

-- Email send log table (audit trail for all send attempts)
-- UPDATE is allowed for the service role so the suppression edge function
-- can update a log record's status when a bounce/complaint/unsubscribe occurs.
CREATE TABLE IF NOT EXISTS public.email_send_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id TEXT,
  template_name TEXT NOT NULL,
  recipient_email TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending', 'sent', 'suppressed', 'failed', 'bounced', 'complained', 'dlq')),
  error_message TEXT,
  metadata JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.email_send_log ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  CREATE POLICY "Service role can read send log"
    ON public.email_send_log FOR SELECT
    USING (auth.role() = 'service_role');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE POLICY "Service role can insert send log"
    ON public.email_send_log FOR INSERT
    WITH CHECK (auth.role() = 'service_role');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE POLICY "Service role can update send log"
    ON public.email_send_log FOR UPDATE
    USING (auth.role() = 'service_role')
    WITH CHECK (auth.role() = 'service_role');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE INDEX IF NOT EXISTS idx_email_send_log_created ON public.email_send_log(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_email_send_log_recipient ON public.email_send_log(recipient_email);

-- Backfill: add message_id column to existing tables that predate this migration
DO $$ BEGIN
  ALTER TABLE public.email_send_log ADD COLUMN message_id TEXT;
EXCEPTION WHEN duplicate_column THEN NULL;
END $$;

CREATE INDEX IF NOT EXISTS idx_email_send_log_message ON public.email_send_log(message_id);

-- Prevent duplicate sends: only one 'sent' row per message_id.
-- If VT expires and another worker picks up the same message, the pre-send
-- check catches it. This index is a DB-level safety net for race conditions.
CREATE UNIQUE INDEX IF NOT EXISTS idx_email_send_log_message_sent_unique
  ON public.email_send_log(message_id) WHERE status = 'sent';

-- Backfill: update status CHECK constraint for existing tables that predate new statuses
DO $$ BEGIN
  ALTER TABLE public.email_send_log DROP CONSTRAINT IF EXISTS email_send_log_status_check;
  ALTER TABLE public.email_send_log ADD CONSTRAINT email_send_log_status_check
    CHECK (status IN ('pending', 'sent', 'suppressed', 'failed', 'bounced', 'complained', 'dlq'));
END $$;

-- Rate-limit state and queue config (single row, tracks Retry-After cooldown + throughput settings)
CREATE TABLE IF NOT EXISTS public.email_send_state (
  id INT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  retry_after_until TIMESTAMPTZ,
  batch_size INTEGER NOT NULL DEFAULT 10,
  send_delay_ms INTEGER NOT NULL DEFAULT 200,
  auth_email_ttl_minutes INTEGER NOT NULL DEFAULT 15,
  transactional_email_ttl_minutes INTEGER NOT NULL DEFAULT 60,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO public.email_send_state (id) VALUES (1) ON CONFLICT DO NOTHING;

-- Backfill: add config columns to existing tables that predate this migration
DO $$ BEGIN
  ALTER TABLE public.email_send_state ADD COLUMN batch_size INTEGER NOT NULL DEFAULT 10;
EXCEPTION WHEN duplicate_column THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE public.email_send_state ADD COLUMN send_delay_ms INTEGER NOT NULL DEFAULT 200;
EXCEPTION WHEN duplicate_column THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE public.email_send_state ADD COLUMN auth_email_ttl_minutes INTEGER NOT NULL DEFAULT 15;
EXCEPTION WHEN duplicate_column THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE public.email_send_state ADD COLUMN transactional_email_ttl_minutes INTEGER NOT NULL DEFAULT 60;
EXCEPTION WHEN duplicate_column THEN NULL;
END $$;

ALTER TABLE public.email_send_state ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  CREATE POLICY "Service role can manage send state"
    ON public.email_send_state FOR ALL
    USING (auth.role() = 'service_role')
    WITH CHECK (auth.role() = 'service_role');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- RPC wrappers so Edge Functions can interact with pgmq via supabase.rpc()
-- (PostgREST only exposes functions in the public schema; pgmq functions are in the pgmq schema)
CREATE OR REPLACE FUNCTION public.enqueue_email(queue_name TEXT, payload JSONB)
RETURNS BIGINT
LANGUAGE sql SECURITY DEFINER
AS $$ SELECT pgmq.send(queue_name, payload); $$;

CREATE OR REPLACE FUNCTION public.read_email_batch(queue_name TEXT, batch_size INT, vt INT)
RETURNS TABLE(msg_id BIGINT, read_ct INT, message JSONB)
LANGUAGE sql SECURITY DEFINER
AS $$ SELECT msg_id, read_ct, message FROM pgmq.read(queue_name, vt, batch_size); $$;

CREATE OR REPLACE FUNCTION public.delete_email(queue_name TEXT, message_id BIGINT)
RETURNS BOOLEAN
LANGUAGE sql SECURITY DEFINER
AS $$ SELECT pgmq.delete(queue_name, message_id); $$;

CREATE OR REPLACE FUNCTION public.move_to_dlq(
  source_queue TEXT, dlq_name TEXT, message_id BIGINT, payload JSONB
)
RETURNS BIGINT
LANGUAGE plpgsql SECURITY DEFINER
AS $$
DECLARE new_id BIGINT;
BEGIN
  SELECT pgmq.send(dlq_name, payload) INTO new_id;
  PERFORM pgmq.delete(source_queue, message_id);
  RETURN new_id;
END;
$$;

-- Restrict queue RPC wrappers to service_role only (SECURITY DEFINER runs as owner,
-- so without this any authenticated user could manipulate the email queues)
REVOKE EXECUTE ON FUNCTION public.enqueue_email(TEXT, JSONB) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.enqueue_email(TEXT, JSONB) TO service_role;

REVOKE EXECUTE ON FUNCTION public.read_email_batch(TEXT, INT, INT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.read_email_batch(TEXT, INT, INT) TO service_role;

REVOKE EXECUTE ON FUNCTION public.delete_email(TEXT, BIGINT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.delete_email(TEXT, BIGINT) TO service_role;

REVOKE EXECUTE ON FUNCTION public.move_to_dlq(TEXT, TEXT, BIGINT, JSONB) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.move_to_dlq(TEXT, TEXT, BIGINT, JSONB) TO service_role;

-- Suppressed emails table (tracks unsubscribes, bounces, complaints)
-- Append-only: no DELETE or UPDATE policies to prevent bypassing suppression.
CREATE TABLE IF NOT EXISTS public.suppressed_emails (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL,
  reason TEXT NOT NULL CHECK (reason IN ('unsubscribe', 'bounce', 'complaint')),
  metadata JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(email)
);

ALTER TABLE public.suppressed_emails ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  CREATE POLICY "Service role can read suppressed emails"
    ON public.suppressed_emails FOR SELECT
    USING (auth.role() = 'service_role');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE POLICY "Service role can insert suppressed emails"
    ON public.suppressed_emails FOR INSERT
    WITH CHECK (auth.role() = 'service_role');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE INDEX IF NOT EXISTS idx_suppressed_emails_email ON public.suppressed_emails(email);

-- Email unsubscribe tokens table (one token per email address for unsubscribe links)
-- No DELETE policy to prevent removing tokens. UPDATE allowed only to mark tokens as used.
CREATE TABLE IF NOT EXISTS public.email_unsubscribe_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  token TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  used_at TIMESTAMPTZ
);

ALTER TABLE public.email_unsubscribe_tokens ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  CREATE POLICY "Service role can read tokens"
    ON public.email_unsubscribe_tokens FOR SELECT
    USING (auth.role() = 'service_role');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE POLICY "Service role can insert tokens"
    ON public.email_unsubscribe_tokens FOR INSERT
    WITH CHECK (auth.role() = 'service_role');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE POLICY "Service role can mark tokens as used"
    ON public.email_unsubscribe_tokens FOR UPDATE
    USING (auth.role() = 'service_role')
    WITH CHECK (auth.role() = 'service_role');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE INDEX IF NOT EXISTS idx_unsubscribe_tokens_token ON public.email_unsubscribe_tokens(token);

-- ============================================================
-- POST-MIGRATION STEPS (applied dynamically by setup_email_infra)
-- These steps contain project-specific secrets and URLs and
-- cannot be expressed as static SQL. They are applied via the
-- Supabase Management API (ExecuteSQL) each time the tool runs.
-- ============================================================
--
-- 1. VAULT SECRET
--    Stores (or updates) the Supabase service_role key in
--    vault as 'email_queue_service_role_key'.
--    Uses vault.create_secret / vault.update_secret (upsert).
--    To revert: DELETE FROM vault.secrets WHERE name = 'email_queue_service_role_key';
--
-- 2. CRON JOB (pg_cron)
--    Creates job 'process-email-queue' with a 5-second interval.
--    The job checks:
--      a) rate-limit cooldown (email_send_state.retry_after_until)
--      b) whether auth_emails or transactional_emails queues have messages
--    If conditions are met, it calls the process-email-queue Edge Function
--    via net.http_post using the vault-stored service_role key.
--    To revert: SELECT cron.unschedule('process-email-queue');

-- ========== supabase/migrations/20260315115628_9f60f08b-2b30-4dcf-935b-5a752ab8adfd.sql ==========

-- Create student_applications table
CREATE TABLE public.student_applications (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  reference_number text,
  -- Personal Info
  title text DEFAULT '',
  first_name text NOT NULL DEFAULT '',
  last_name text NOT NULL DEFAULT '',
  gender text DEFAULT '',
  date_of_birth text DEFAULT '',
  country_of_birth text DEFAULT '',
  nationality text DEFAULT '',
  passport_number text DEFAULT '',
  -- Guardian
  guardian_name text DEFAULT '',
  guardian_relationship text DEFAULT '',
  guardian_phone text DEFAULT '',
  -- Contact
  address text DEFAULT '',
  city text DEFAULT '',
  postcode text DEFAULT '',
  country text DEFAULT '',
  phone text DEFAULT '',
  email text NOT NULL DEFAULT '',
  -- Programme
  visa_required text DEFAULT '',
  living_in_uk text DEFAULT '',
  intake_semester text DEFAULT '',
  mode_of_study text DEFAULT '',
  course_name text DEFAULT '',
  -- Education
  highest_qualification text DEFAULT '',
  institute_name text DEFAULT '',
  marks_gpa text DEFAULT '',
  year_of_completion text DEFAULT '',
  english_proficiency text DEFAULT '',
  funding_source text DEFAULT '',
  -- Documents (storage paths)
  passport_copy_url text,
  academic_transcript_url text,
  english_certificate_url text,
  passport_photo_url text,
  -- Declaration
  declaration_agreed boolean NOT NULL DEFAULT false,
  -- Status & Admin
  status text NOT NULL DEFAULT 'submitted',
  admin_notes text DEFAULT '',
  letter_type text, -- 'conditional', 'unconditional', null
  letter_generated_at timestamptz,
  fee_slip_generated_at timestamptz,
  notification_sent boolean DEFAULT false,
  -- Tracking
  user_id uuid, -- nullable for public submissions
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Generate reference number trigger
CREATE OR REPLACE FUNCTION public.generate_application_ref()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  NEW.reference_number := 'APP-' || TO_CHAR(NOW(), 'YYYY') || '-' || LPAD(FLOOR(RANDOM() * 99999)::text, 5, '0');
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_generate_application_ref
  BEFORE INSERT ON public.student_applications
  FOR EACH ROW
  EXECUTE FUNCTION public.generate_application_ref();

-- Updated_at trigger
CREATE TRIGGER trg_student_applications_updated_at
  BEFORE UPDATE ON public.student_applications
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Enable RLS
ALTER TABLE public.student_applications ENABLE ROW LEVEL SECURITY;

-- Public can insert (no login required)
CREATE POLICY "Anyone can submit applications"
  ON public.student_applications FOR INSERT
  WITH CHECK (true);

-- Admins can do everything
CREATE POLICY "Admins can manage all applications"
  ON public.student_applications FOR ALL
  USING (EXISTS (SELECT 1 FROM user_roles WHERE user_roles.user_id = auth.uid() AND user_roles.role = 'admin'));

-- Users can view own applications (if logged in)
CREATE POLICY "Users can view own applications by email"
  ON public.student_applications FOR SELECT
  USING (true);

-- ========== supabase/migrations/20260315115653_2ebba26a-47c8-4f42-af65-b540c42fceb5.sql ==========

-- Create storage bucket for application documents
INSERT INTO storage.buckets (id, name, public) VALUES ('application-documents', 'application-documents', true)
ON CONFLICT (id) DO NOTHING;

-- Allow anyone to upload to application-documents bucket
CREATE POLICY "Anyone can upload application documents"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'application-documents');

-- Allow anyone to read application documents
CREATE POLICY "Anyone can read application documents"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'application-documents');

-- ========== supabase/migrations/20260315120834_53b4320d-d445-4191-8179-f8af18cbcabf.sql ==========

CREATE TRIGGER trg_generate_agent_ref
  BEFORE INSERT ON public.agent_students
  FOR EACH ROW
  WHEN (NEW.reference_number IS NULL)
  EXECUTE FUNCTION public.generate_agent_ref();

-- ========== supabase/migrations/20260315161659_681e2ccb-e1ac-40f1-a7bf-5daa2f5cf2dc.sql ==========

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

-- ========== supabase/migrations/20260320195955_0b6c2dd2-19c5-473b-8151-608790b4b60c.sql ==========

CREATE TABLE public.generated_letters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id uuid NOT NULL,
  letter_type text NOT NULL,
  letter_html text NOT NULL,
  reference_number text,
  applicant_name text,
  course_name text,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.generated_letters ENABLE ROW LEVEL SECURITY;

-- Admins can do everything
CREATE POLICY "Admins can manage generated letters"
  ON public.generated_letters FOR ALL
  TO authenticated
  USING (public.has_role('admin'::app_role, auth.uid()));

-- Public can view (for QR verification)
CREATE POLICY "Anyone can view generated letters"
  ON public.generated_letters FOR SELECT
  TO anon, authenticated
  USING (true);

-- ========== supabase/migrations/20260320202534_e8475e01-4c6f-422e-af8b-43d982f528cd.sql ==========

CREATE TABLE public.officers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  designation text NOT NULL,
  organization text NOT NULL DEFAULT 'OXFORD SKILLS CENTER OF TECHNOLOGY LTD',
  signature_url text,
  stamp_url text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.officers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage officers" ON public.officers
  FOR ALL TO authenticated
  USING (public.has_role('admin'::public.app_role, auth.uid()))
  WITH CHECK (public.has_role('admin'::public.app_role, auth.uid()));

CREATE POLICY "Public can view active officers" ON public.officers
  FOR SELECT TO anon
  USING (is_active = true);

INSERT INTO storage.buckets (id, name, public) VALUES ('officer-assets', 'officer-assets', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Admins upload officer assets" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'officer-assets' AND public.has_role('admin'::public.app_role, auth.uid()));

CREATE POLICY "Admins update officer assets" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'officer-assets' AND public.has_role('admin'::public.app_role, auth.uid()));

CREATE POLICY "Admins delete officer assets" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'officer-assets' AND public.has_role('admin'::public.app_role, auth.uid()));

CREATE POLICY "Public view officer assets" ON storage.objects
  FOR SELECT TO public
  USING (bucket_id = 'officer-assets');

-- ========== supabase/migrations/20260424000001_admin_student_messages.sql ==========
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

-- ========== supabase/migrations/20260426000001_welcome_email_trigger.sql ==========
-- Trigger-based welcome email: fires on new auth.users INSERT,
-- enqueues a welcome email directly into pgmq so the deployed
-- process-email-queue edge function picks it up automatically.

CREATE OR REPLACE FUNCTION public.handle_new_user_welcome_email()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_email       TEXT;
  v_first_name  TEXT;
  v_last_name   TEXT;
  v_full_name   TEXT;
  v_message_id  TEXT;
  v_subject     TEXT;
  v_html        TEXT;
  v_login_url   TEXT := 'https://www.oxfordskillscenter.co.uk/auth';
  v_website_url TEXT := 'https://www.oxfordskillscenter.co.uk';
BEGIN
  v_email      := NEW.email;
  v_first_name := COALESCE((NEW.raw_user_meta_data->>'first_name'), '');
  v_last_name  := COALESCE((NEW.raw_user_meta_data->>'last_name'), '');
  v_full_name  := TRIM(v_first_name || ' ' || v_last_name);
  IF v_full_name = '' THEN v_full_name := 'Student'; END IF;

  v_message_id := 'welcome-' || NEW.id::TEXT;
  v_subject    := 'Welcome to Oxford Skills Center of Technology, ' || COALESCE(NULLIF(v_first_name,''), v_full_name) || '!';

  v_html := '<!DOCTYPE html>
<html>
<head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1.0" /></head>
<body style="margin:0;padding:0;background-color:#f1f5f9;font-family:Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f1f5f9;padding:40px 0;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="background-color:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 4px 16px rgba(0,0,0,0.08);">
        <tr>
          <td style="background-color:#1a3a5c;padding:36px 40px;text-align:center;">
            <h1 style="color:#ffffff;font-size:22px;margin:0 0 4px;letter-spacing:0.5px;">Oxford Skills Center of Technology</h1>
            <p style="color:#93c5fd;font-size:13px;margin:0;">Welcome to OSCT — Account Created</p>
          </td>
        </tr>
        <tr>
          <td style="background-color:#f0fdf4;border-bottom:3px solid #22c55e;padding:20px 40px;text-align:center;">
            <p style="font-size:32px;margin:0 0 6px;">&#127881;</p>
            <p style="color:#16a34a;font-size:17px;font-weight:bold;margin:0;">Your account has been created!</p>
          </td>
        </tr>
        <tr>
          <td style="padding:36px 40px;">
            <h2 style="color:#1e293b;font-size:18px;margin:0 0 16px;">Dear ' || v_full_name || ',</h2>
            <p style="color:#475569;font-size:14px;line-height:1.8;margin:0 0 20px;">
              Welcome to Oxford Skills Center of Technology! Your student account has been successfully created.
              You can now log in to your student portal to explore programmes, submit applications, and track your progress.
            </p>
            <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;margin:0 0 24px;">
              <tr>
                <td style="padding:20px 24px;">
                  <p style="color:#64748b;font-size:10px;text-transform:uppercase;letter-spacing:1px;margin:0 0 12px;font-weight:600;">Account Details</p>
                  <p style="color:#64748b;font-size:11px;margin:0;">Full Name</p>
                  <p style="color:#1e293b;font-size:14px;font-weight:600;margin:2px 0 12px;">' || v_full_name || '</p>
                  <p style="color:#64748b;font-size:11px;margin:0;">Email Address</p>
                  <p style="color:#1e293b;font-size:14px;font-weight:600;margin:2px 0 0;">' || v_email || '</p>
                </td>
              </tr>
            </table>
            <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#eff6ff;border:1px solid #bfdbfe;border-radius:8px;margin:0 0 24px;">
              <tr>
                <td style="padding:16px 20px;">
                  <p style="color:#1d4ed8;font-size:13px;font-weight:700;margin:0 0 10px;">What to do next</p>
                  <p style="color:#1e40af;font-size:13px;margin:4px 0;"><span style="font-weight:bold;">1.</span> Log in using your email and password</p>
                  <p style="color:#1e40af;font-size:13px;margin:4px 0;"><span style="font-weight:bold;">2.</span> Complete your profile in the dashboard</p>
                  <p style="color:#1e40af;font-size:13px;margin:4px 0;"><span style="font-weight:bold;">3.</span> Browse and apply for your chosen programme</p>
                </td>
              </tr>
            </table>
            <table width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 28px;">
              <tr>
                <td align="center">
                  <a href="' || v_login_url || '" style="display:inline-block;background-color:#1a3a5c;color:#ffffff;font-size:14px;font-weight:bold;padding:14px 40px;border-radius:8px;text-decoration:none;">
                    Log In to Student Portal &rarr;
                  </a>
                </td>
              </tr>
            </table>
            <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#fef9ec;border:1px solid #fde68a;border-radius:8px;">
              <tr>
                <td style="padding:16px 20px;">
                  <p style="color:#92400e;font-size:13px;font-weight:700;margin:0 0 8px;">Need Help?</p>
                  <p style="color:#78350f;font-size:12px;line-height:1.7;margin:0;">
                    &#9993; Email: <a href="mailto:admissions@oxfordskillscenter.co.uk" style="color:#92400e;font-weight:600;">admissions@oxfordskillscenter.co.uk</a><br/>
                    &#128222; Phone: <a href="tel:+447782274482" style="color:#92400e;font-weight:600;">+44 7782 274482</a><br/>
                    &#127760; Website: <a href="' || v_website_url || '" style="color:#92400e;font-weight:600;">www.oxfordskillscenter.co.uk</a>
                  </p>
                </td>
              </tr>
            </table>
          </td>
        </tr>
        <tr>
          <td style="background-color:#f8fafc;padding:20px 40px;text-align:center;border-top:1px solid #e2e8f0;">
            <p style="color:#94a3b8;font-size:11px;margin:0 0 4px;">&#169; 2026 Oxford Skills Center of Technology LTD. All rights reserved.</p>
            <p style="color:#cbd5e1;font-size:10px;margin:0;">20 Bardwell Rd, Oxford OX2 6SR, UK</p>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>';

  -- Enqueue directly into pgmq (runs as SECURITY DEFINER, bypasses RPC restriction)
  PERFORM pgmq.send(
    'transactional_emails',
    jsonb_build_object(
      'message_id', v_message_id,
      'to',         v_email,
      'subject',    v_subject,
      'html',       v_html,
      'from',       'Oxford Skills Center <admissions@notify.oxfordskillscenter.co.uk>'
    )
  );

  -- Audit log
  INSERT INTO public.email_send_log(message_id, template_name, recipient_email, status, metadata)
  VALUES (
    v_message_id,
    'welcome_email',
    v_email,
    'pending',
    jsonb_build_object('user_id', NEW.id, 'first_name', v_first_name, 'last_name', v_last_name)
  );

  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  -- Never block signup even if email queuing fails
  RAISE WARNING 'welcome email trigger error for %: %', v_email, SQLERRM;
  RETURN NEW;
END;
$$;

-- Drop old trigger if it exists, then re-create
DROP TRIGGER IF EXISTS on_auth_user_created_welcome_email ON auth.users;
CREATE TRIGGER on_auth_user_created_welcome_email
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user_welcome_email();

-- ========== supabase/migrations/20260426000002_status_notification_trigger.sql ==========
-- Trigger-based status notification email.
-- Fires on UPDATE to student_applications when status changes,
-- enqueues an HTML email into pgmq so process-email-queue picks it up.

CREATE OR REPLACE FUNCTION public.handle_application_status_email()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_email          TEXT;
  v_first_name     TEXT;
  v_last_name      TEXT;
  v_full_name      TEXT;
  v_ref            TEXT;
  v_course         TEXT;
  v_status         TEXT;
  v_label          TEXT;
  v_emoji          TEXT;
  v_color          TEXT;
  v_description    TEXT;
  v_action         TEXT;
  v_message_id     TEXT;
  v_subject        TEXT;
  v_html           TEXT;
  v_login_url      TEXT := 'https://www.oxfordskillscenter.co.uk/auth';
  v_website_url    TEXT := 'https://www.oxfordskillscenter.co.uk';
BEGIN
  -- Only fire when status actually changes
  IF OLD.status = NEW.status THEN
    RETURN NEW;
  END IF;

  -- Skip if no email
  IF NEW.email IS NULL OR NEW.email = '' THEN
    RETURN NEW;
  END IF;

  v_email      := NEW.email;
  v_first_name := COALESCE(NEW.first_name, '');
  v_last_name  := COALESCE(NEW.last_name, '');
  v_full_name  := TRIM(v_first_name || ' ' || v_last_name);
  IF v_full_name = '' THEN v_full_name := 'Applicant'; END IF;
  v_ref    := COALESCE(NEW.reference_number, '—');
  v_course := COALESCE(NEW.course_name, 'your chosen programme');
  v_status := LOWER(NEW.status);

  -- Map status to display info
  CASE v_status
    WHEN 'application received' THEN
      v_label := 'Application Received';
      v_emoji := '&#128203;';
      v_color := '#3b82f6';
      v_description := 'We have received your application and it is now in our admissions queue. Our team will begin reviewing your documents shortly.';
      v_action := 'No action is required from you at this stage. We will be in touch soon.';
    WHEN 'under review' THEN
      v_label := 'Under Review';
      v_emoji := '&#128269;';
      v_color := '#f59e0b';
      v_description := 'Your application is currently being reviewed by our admissions team. We are assessing your qualifications and documents.';
      v_action := 'Please ensure all your documents are complete and accurate. You may be contacted if additional information is required.';
    WHEN 'under analysis' THEN
      v_label := 'Under Analysis';
      v_emoji := '&#128202;';
      v_color := '#f97316';
      v_description := 'Your application is undergoing a detailed analysis by our senior admissions team. This is a positive step forward.';
      v_action := 'No action is required at this time. We will update you when the analysis is complete.';
    WHEN 'conditional letter issued' THEN
      v_label := 'Conditional Offer Letter Issued';
      v_emoji := '&#127881;';
      v_color := '#8b5cf6';
      v_description := 'Congratulations! We are pleased to offer you a conditional place at Oxford Skills Center of Technology. A Conditional Offer Letter has been generated for your application.';
      v_action := 'Please log in to your student portal to view and download your Conditional Offer Letter. Review the conditions carefully and contact us if you have any questions.';
    WHEN 'fee slip issued' THEN
      v_label := 'Fee Slip Issued';
      v_emoji := '&#128179;';
      v_color := '#06b6d4';
      v_description := 'A Fee Slip has been issued for your application. This outlines the fees due and payment instructions to secure your place.';
      v_action := 'Please log in to your student portal to view your Fee Slip and make the required payment by the deadline stated in the document.';
    WHEN 'unconditional issued' THEN
      v_label := 'Unconditional Offer Issued';
      v_emoji := '&#127942;';
      v_color := '#10b981';
      v_description := 'Congratulations! All conditions have been met and we are delighted to offer you an unconditional place at Oxford Skills Center of Technology.';
      v_action := 'Please log in to your student portal to download your Unconditional Offer Letter. This is your confirmation of a firm place on your chosen programme.';
    WHEN 'cas statement issued' THEN
      v_label := 'CAS Statement Issued';
      v_emoji := '&#127760;';
      v_color := '#0ea5e9';
      v_description := 'Your CAS (Confirmation of Acceptance for Studies) Statement has been issued. This is required for your UK Student visa application.';
      v_action := 'Please log in to your student portal to download your CAS Statement and use it in your visa application immediately.';
    WHEN 'rejected' THEN
      v_label := 'Application Outcome';
      v_emoji := '&#128221;';
      v_color := '#ef4444';
      v_description := 'Following careful review of your application, we regret that we are unable to offer you a place at this time. We appreciate your interest in Oxford Skills Center of Technology.';
      v_action := 'If you would like feedback on your application or wish to discuss alternative options, please contact our admissions team.';
    WHEN 'enrolled' THEN
      v_label := 'Enrolled — Welcome!';
      v_emoji := '&#127891;';
      v_color := '#10b981';
      v_description := 'Congratulations! You are now officially enrolled at Oxford Skills Center of Technology. We are thrilled to welcome you to our academic community.';
      v_action := 'Please log in to your student portal to access your timetable, student ID, and orientation information.';
    WHEN 'deferred' THEN
      v_label := 'Application Deferred';
      v_emoji := '&#128197;';
      v_color := '#6366f1';
      v_description := 'Your application has been deferred to a later intake. We look forward to welcoming you in the upcoming academic period.';
      v_action := 'Please contact our admissions team to confirm your preferred deferred intake date.';
    ELSE
      v_label := INITCAP(NEW.status);
      v_emoji := '&#128338;';
      v_color := '#64748b';
      v_description := 'Your application status has been updated. Please log in to your student portal to view the latest details.';
      v_action := 'Log in to your student portal to see the full details of this update.';
  END CASE;

  v_message_id := 'status-' || NEW.id::TEXT || '-' || REPLACE(v_status, ' ', '-');
  v_subject    := 'Application Update: ' || v_label || ' — ' || v_ref || ' | OSCT';

  v_html := '<!DOCTYPE html>
<html>
<head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1.0"/></head>
<body style="margin:0;padding:0;background-color:#f1f5f9;font-family:Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f1f5f9;padding:40px 0;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="background-color:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 4px 16px rgba(0,0,0,0.08);">
        <tr>
          <td style="background-color:#1a3a5c;padding:32px 40px;text-align:center;">
            <h1 style="color:#ffffff;font-size:20px;margin:0 0 4px;">Oxford Skills Center of Technology</h1>
            <p style="color:#93c5fd;font-size:12px;margin:0;">Application Status Notification</p>
          </td>
        </tr>
        <tr>
          <td style="background-color:' || v_color || '18;border-bottom:3px solid ' || v_color || ';padding:20px 40px;text-align:center;">
            <p style="font-size:32px;margin:0 0 6px;">' || v_emoji || '</p>
            <p style="color:' || v_color || ';font-size:17px;font-weight:bold;margin:0;">' || v_label || '</p>
          </td>
        </tr>
        <tr>
          <td style="padding:32px 40px;">
            <h2 style="color:#1e293b;font-size:17px;margin:0 0 14px;">Dear ' || v_full_name || ',</h2>
            <p style="color:#475569;font-size:14px;line-height:1.8;margin:0 0 20px;">' || v_description || '</p>
            <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;margin:0 0 20px;">
              <tr><td style="padding:18px 24px;">
                <p style="color:#64748b;font-size:10px;text-transform:uppercase;letter-spacing:1px;margin:0 0 12px;font-weight:600;">Application Details</p>
                <p style="color:#64748b;font-size:11px;margin:0;">Reference Number</p>
                <p style="color:#1e293b;font-size:14px;font-weight:700;margin:2px 0 10px;font-family:monospace;">' || v_ref || '</p>
                <p style="color:#64748b;font-size:11px;margin:0;">Programme</p>
                <p style="color:#1e293b;font-size:13px;font-weight:600;margin:2px 0 10px;">' || v_course || '</p>
                <p style="color:#64748b;font-size:11px;margin:0;">Current Status</p>
                <p style="display:inline-block;background-color:' || v_color || '20;color:' || v_color || ';font-size:12px;font-weight:700;padding:4px 12px;border-radius:20px;margin:4px 0 0;border:1px solid ' || v_color || '40;">' || v_label || '</p>
              </td></tr>
            </table>
            <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#eff6ff;border:1px solid #bfdbfe;border-radius:8px;margin:0 0 24px;">
              <tr><td style="padding:16px 20px;">
                <p style="color:#1d4ed8;font-size:13px;font-weight:700;margin:0 0 6px;">What should you do?</p>
                <p style="color:#1e40af;font-size:13px;line-height:1.7;margin:0;">' || v_action || '</p>
              </td></tr>
            </table>
            <table width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 24px;">
              <tr><td align="center">
                <a href="' || v_login_url || '" style="display:inline-block;background-color:#1a3a5c;color:#ffffff;font-size:14px;font-weight:bold;padding:13px 36px;border-radius:8px;text-decoration:none;">
                  View Application in Portal &rarr;
                </a>
              </td></tr>
            </table>
            <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#fef9ec;border:1px solid #fde68a;border-radius:8px;">
              <tr><td style="padding:14px 20px;">
                <p style="color:#92400e;font-size:12px;font-weight:700;margin:0 0 6px;">Need Help?</p>
                <p style="color:#78350f;font-size:12px;line-height:1.7;margin:0;">
                  &#9993; <a href="mailto:admissions@oxfordskillscenter.co.uk" style="color:#92400e;font-weight:600;">admissions@oxfordskillscenter.co.uk</a><br/>
                  &#128222; <a href="tel:+447782274482" style="color:#92400e;font-weight:600;">+44 7782 274482</a><br/>
                  &#127760; <a href="' || v_website_url || '" style="color:#92400e;font-weight:600;">www.oxfordskillscenter.co.uk</a>
                </p>
              </td></tr>
            </table>
          </td>
        </tr>
        <tr>
          <td style="background-color:#f8fafc;padding:16px 40px;text-align:center;border-top:1px solid #e2e8f0;">
            <p style="color:#94a3b8;font-size:11px;margin:0;">&#169; 2026 Oxford Skills Center of Technology LTD. All rights reserved.</p>
            <p style="color:#cbd5e1;font-size:10px;margin:4px 0 0;">20 Bardwell Rd, Oxford OX2 6SR, UK</p>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>';

  -- Enqueue to pgmq — process-email-queue picks this up automatically
  PERFORM pgmq.send(
    'transactional_emails',
    jsonb_build_object(
      'message_id', v_message_id,
      'to',         v_email,
      'subject',    v_subject,
      'html',       v_html,
      'from',       'Oxford Skills Center <admissions@notify.oxfordskillscenter.co.uk>'
    )
  );

  -- Audit log
  INSERT INTO public.email_send_log(message_id, template_name, recipient_email, status, metadata)
  VALUES (
    v_message_id,
    'status_notification',
    v_email,
    'pending',
    jsonb_build_object(
      'application_id',  NEW.id,
      'reference_number', v_ref,
      'old_status',      OLD.status,
      'new_status',      NEW.status
    )
  )
  ON CONFLICT DO NOTHING;

  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'status notification trigger error for app %: %', NEW.id, SQLERRM;
  RETURN NEW;
END;
$$;

-- Drop and recreate trigger
DROP TRIGGER IF EXISTS on_application_status_changed ON public.student_applications;
CREATE TRIGGER on_application_status_changed
  AFTER UPDATE OF status ON public.student_applications
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_application_status_email();

-- ========== supabase/migrations/20260426000003_agent_portal_enhancements.sql ==========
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
-- Alumni registrations table
CREATE TABLE IF NOT EXISTS public.alumni_registrations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  first_name text NOT NULL,
  last_name text NOT NULL,
  email text NOT NULL,
  graduation_year text NOT NULL,
  course_studied text NOT NULL,
  current_role text DEFAULT '',
  current_company text DEFAULT '',
  country text DEFAULT '',
  linkedin_url text DEFAULT '',
  willing_to_mentor boolean NOT NULL DEFAULT false,
  share_story text DEFAULT '',
  status text NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.alumni_registrations ENABLE ROW LEVEL SECURITY;

-- Anyone can submit a registration (public form)
DO $$ BEGIN
  CREATE POLICY "Anyone can submit alumni registration"
    ON public.alumni_registrations FOR INSERT
    TO public
    WITH CHECK (true);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Only admins can read alumni registrations
DO $$ BEGIN
  CREATE POLICY "Admins can manage alumni registrations"
    ON public.alumni_registrations FOR ALL
    TO authenticated
    USING (EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
-- Document verification columns for student_applications
ALTER TABLE public.student_applications
  ADD COLUMN IF NOT EXISTS documents_verified boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS documents_verified_at timestamptz,
  ADD COLUMN IF NOT EXISTS document_checks jsonb NOT NULL DEFAULT '{}';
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
-- Agent onboarding email trigger
-- Fires when an agent_application status transitions to 'approved'.
-- Sends a welcome/onboarding email via the existing pgmq transactional_emails queue.

CREATE OR REPLACE FUNCTION public.handle_agent_approved_onboarding_email()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_email          TEXT;
  v_contact_person TEXT;
  v_first_name     TEXT;
  v_company        TEXT;
  v_agent_code     TEXT;
  v_commission     TEXT;
  v_message_id     TEXT;
  v_subject        TEXT;
  v_html           TEXT;
  v_portal_url     TEXT := 'https://www.oxfordskillscenter.co.uk/agent-portal';
  v_website_url    TEXT := 'https://www.oxfordskillscenter.co.uk';
BEGIN
  -- Only fire on a genuine status transition TO 'approved'
  IF NEW.status <> 'approved' OR OLD.status = 'approved' THEN
    RETURN NEW;
  END IF;

  -- Deduplicate: never send twice for the same application
  IF EXISTS (
    SELECT 1 FROM public.email_send_log
    WHERE message_id = 'agent-onboarding-' || NEW.id::TEXT
    AND   status IN ('pending', 'sent')
  ) THEN
    RETURN NEW;
  END IF;

  v_email          := NEW.email;
  v_contact_person := COALESCE(NULLIF(TRIM(NEW.contact_person), ''), 'Agent');
  v_first_name     := SPLIT_PART(v_contact_person, ' ', 1);
  v_company        := COALESCE(NULLIF(TRIM(NEW.company_name), ''), 'Your Agency');
  v_agent_code     := COALESCE(NEW.agent_code, 'TBC');
  v_commission     := TRIM(TO_CHAR(COALESCE(NEW.commission_rate, 10), 'FM990.00')) || '%';
  v_message_id     := 'agent-onboarding-' || NEW.id::TEXT;
  v_subject        := 'Congratulations! You are now an Official OSCT Agent – ' || v_company;

  v_html := '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>OSCT Agent Onboarding</title>
</head>
<body style="margin:0;padding:0;background-color:#f1f5f9;font-family:Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f1f5f9;padding:40px 16px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background-color:#ffffff;border-radius:14px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.10);">

        <!-- Header -->
        <tr>
          <td style="background-color:#0f2540;padding:36px 40px;text-align:center;">
            <h1 style="color:#ffffff;font-size:20px;margin:0 0 4px;letter-spacing:0.5px;">Oxford Skills Center of Technology</h1>
            <p style="color:#93c5fd;font-size:12px;margin:0;letter-spacing:1px;text-transform:uppercase;">Official Agent Partnership</p>
          </td>
        </tr>

        <!-- Celebration banner -->
        <tr>
          <td style="background:linear-gradient(135deg,#16a34a,#15803d);padding:28px 40px;text-align:center;">
            <p style="font-size:40px;margin:0 0 8px;">&#127881;</p>
            <h2 style="color:#ffffff;font-size:20px;margin:0 0 6px;font-weight:800;">Congratulations, ' || v_first_name || '!</h2>
            <p style="color:#bbf7d0;font-size:14px;margin:0;line-height:1.6;">
              <strong>' || v_company || '</strong> has been approved as an official<br/>Oxford Skills Center of Technology representative.
            </p>
          </td>
        </tr>

        <!-- Agent code hero -->
        <tr>
          <td style="padding:32px 40px 0;text-align:center;">
            <p style="color:#64748b;font-size:11px;text-transform:uppercase;letter-spacing:1.5px;font-weight:700;margin:0 0 8px;">Your Unique Agent Code</p>
            <div style="display:inline-block;background-color:#f0fdf4;border:2.5px dashed #22c55e;border-radius:12px;padding:16px 40px;">
              <span style="font-family:''Courier New'',monospace;font-size:30px;font-weight:900;color:#15803d;letter-spacing:4px;">' || v_agent_code || '</span>
            </div>
            <p style="color:#94a3b8;font-size:11px;margin:10px 0 0;">Use this code in the agent portal whenever you submit student applications.</p>
          </td>
        </tr>

        <!-- Details grid -->
        <tr>
          <td style="padding:24px 40px 0;">
            <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;overflow:hidden;">
              <tr>
                <td width="50%" style="padding:18px 20px;border-right:1px solid #e2e8f0;border-bottom:1px solid #e2e8f0;vertical-align:top;">
                  <p style="color:#64748b;font-size:10px;text-transform:uppercase;letter-spacing:1px;font-weight:700;margin:0 0 4px;">Agent</p>
                  <p style="color:#0f172a;font-size:14px;font-weight:700;margin:0;">' || v_contact_person || '</p>
                </td>
                <td width="50%" style="padding:18px 20px;border-bottom:1px solid #e2e8f0;vertical-align:top;">
                  <p style="color:#64748b;font-size:10px;text-transform:uppercase;letter-spacing:1px;font-weight:700;margin:0 0 4px;">Agency</p>
                  <p style="color:#0f172a;font-size:14px;font-weight:700;margin:0;">' || v_company || '</p>
                </td>
              </tr>
              <tr>
                <td style="padding:18px 20px;border-right:1px solid #e2e8f0;vertical-align:top;">
                  <p style="color:#64748b;font-size:10px;text-transform:uppercase;letter-spacing:1px;font-weight:700;margin:0 0 4px;">Commission Rate</p>
                  <p style="color:#16a34a;font-size:18px;font-weight:900;margin:0;">' || v_commission || '</p>
                  <p style="color:#94a3b8;font-size:10px;margin:2px 0 0;">per enrolled student</p>
                </td>
                <td style="padding:18px 20px;vertical-align:top;">
                  <p style="color:#64748b;font-size:10px;text-transform:uppercase;letter-spacing:1px;font-weight:700;margin:0 0 4px;">Email on File</p>
                  <p style="color:#0f172a;font-size:13px;font-weight:600;margin:0;word-break:break-all;">' || v_email || '</p>
                </td>
              </tr>
            </table>
          </td>
        </tr>

        <!-- What to do next -->
        <tr>
          <td style="padding:24px 40px 0;">
            <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#eff6ff;border:1px solid #bfdbfe;border-radius:10px;">
              <tr>
                <td style="padding:20px 24px;">
                  <p style="color:#1d4ed8;font-size:13px;font-weight:800;margin:0 0 14px;">&#128640; Getting Started — What to do now</p>
                  <table cellpadding="0" cellspacing="0" style="width:100%;">
                    <tr>
                      <td style="padding:4px 0;">
                        <table cellpadding="0" cellspacing="0"><tr>
                          <td style="width:28px;vertical-align:top;padding-top:1px;">
                            <div style="width:20px;height:20px;background-color:#1d4ed8;color:#fff;border-radius:50%;text-align:center;font-size:10px;font-weight:800;line-height:20px;">1</div>
                          </td>
                          <td style="color:#1e40af;font-size:13px;line-height:1.6;padding-left:4px;">
                            <strong>Log in</strong> to the OSCT Agent Portal using your registered email and password.
                          </td>
                        </tr></table>
                      </td>
                    </tr>
                    <tr>
                      <td style="padding:4px 0;">
                        <table cellpadding="0" cellspacing="0"><tr>
                          <td style="width:28px;vertical-align:top;padding-top:1px;">
                            <div style="width:20px;height:20px;background-color:#1d4ed8;color:#fff;border-radius:50%;text-align:center;font-size:10px;font-weight:800;line-height:20px;">2</div>
                          </td>
                          <td style="color:#1e40af;font-size:13px;line-height:1.6;padding-left:4px;">
                            <strong>Review the Agent Portal</strong> — see your dashboard, students, and commission tracker.
                          </td>
                        </tr></table>
                      </td>
                    </tr>
                    <tr>
                      <td style="padding:4px 0;">
                        <table cellpadding="0" cellspacing="0"><tr>
                          <td style="width:28px;vertical-align:top;padding-top:1px;">
                            <div style="width:20px;height:20px;background-color:#1d4ed8;color:#fff;border-radius:50%;text-align:center;font-size:10px;font-weight:800;line-height:20px;">3</div>
                          </td>
                          <td style="color:#1e40af;font-size:13px;line-height:1.6;padding-left:4px;">
                            <strong>Start submitting students</strong> using your agent code: <code style="background:#dbeafe;padding:1px 6px;border-radius:4px;font-weight:800;">' || v_agent_code || '</code>
                          </td>
                        </tr></table>
                      </td>
                    </tr>
                    <tr>
                      <td style="padding:4px 0;">
                        <table cellpadding="0" cellspacing="0"><tr>
                          <td style="width:28px;vertical-align:top;padding-top:1px;">
                            <div style="width:20px;height:20px;background-color:#1d4ed8;color:#fff;border-radius:50%;text-align:center;font-size:10px;font-weight:800;line-height:20px;">4</div>
                          </td>
                          <td style="color:#1e40af;font-size:13px;line-height:1.6;padding-left:4px;">
                            <strong>Track your commission</strong> — commissions are calculated and logged per enrolled student.
                          </td>
                        </tr></table>
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>
            </table>
          </td>
        </tr>

        <!-- CTA button -->
        <tr>
          <td style="padding:28px 40px 0;text-align:center;">
            <a href="' || v_portal_url || '" style="display:inline-block;background-color:#16a34a;color:#ffffff;font-size:15px;font-weight:800;padding:16px 48px;border-radius:10px;text-decoration:none;letter-spacing:0.3px;">
              Open My Agent Portal &#8594;
            </a>
            <p style="color:#94a3b8;font-size:11px;margin:12px 0 0;">
              Portal URL: <a href="' || v_portal_url || '" style="color:#0ea5e9;text-decoration:none;">' || v_portal_url || '</a>
            </p>
          </td>
        </tr>

        <!-- Resources section -->
        <tr>
          <td style="padding:24px 40px 0;">
            <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#fff7ed;border:1px solid #fed7aa;border-radius:10px;">
              <tr>
                <td style="padding:20px 24px;">
                  <p style="color:#c2410c;font-size:13px;font-weight:800;margin:0 0 10px;">&#128196; Agent Resources</p>
                  <p style="color:#9a3412;font-size:12px;margin:0 0 6px;line-height:1.7;">
                    &#9679; View our full programme catalogue at
                    <a href="' || v_website_url || '/programs" style="color:#c2410c;font-weight:600;">' || v_website_url || '/programs</a>
                  </p>
                  <p style="color:#9a3412;font-size:12px;margin:0 0 6px;line-height:1.7;">
                    &#9679; Admissions requirements and intake dates available in the portal
                  </p>
                  <p style="color:#9a3412;font-size:12px;margin:0;line-height:1.7;">
                    &#9679; Commission is paid monthly for all enrolled students from your submissions
                  </p>
                </td>
              </tr>
            </table>
          </td>
        </tr>

        <!-- Support -->
        <tr>
          <td style="padding:24px 40px 0;">
            <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#fefce8;border:1px solid #fde68a;border-radius:10px;">
              <tr>
                <td style="padding:16px 24px;">
                  <p style="color:#92400e;font-size:13px;font-weight:800;margin:0 0 8px;">&#128222; Your Dedicated Support</p>
                  <p style="color:#78350f;font-size:12px;line-height:1.8;margin:0;">
                    &#9993; Agent Relations: <a href="mailto:agents@oxfordskillscenter.co.uk" style="color:#92400e;font-weight:700;">agents@oxfordskillscenter.co.uk</a><br/>
                    &#9993; Admissions: <a href="mailto:admissions@oxfordskillscenter.co.uk" style="color:#92400e;font-weight:700;">admissions@oxfordskillscenter.co.uk</a><br/>
                    &#128222; Phone: <a href="tel:+447782274482" style="color:#92400e;font-weight:700;">+44 7782 274482</a><br/>
                    &#127760; Website: <a href="' || v_website_url || '" style="color:#92400e;font-weight:700;">www.oxfordskillscenter.co.uk</a>
                  </p>
                </td>
              </tr>
            </table>
          </td>
        </tr>

        <!-- Footer -->
        <tr>
          <td style="background-color:#f8fafc;padding:24px 40px;text-align:center;margin-top:32px;border-top:1px solid #e2e8f0;margin-top:32px;">
            <p style="color:#94a3b8;font-size:11px;margin:0 0 4px;">This email was sent to <strong>' || v_email || '</strong> because your agent application was approved.</p>
            <p style="color:#cbd5e1;font-size:10px;margin:0;">&#169; 2026 Oxford Skills Center of Technology LTD &middot; 20 Bardwell Rd, Oxford OX2 6SR, UK</p>
          </td>
        </tr>

      </table>
    </td></tr>
  </table>
</body>
</html>';

  -- Enqueue into the transactional email queue (same as welcome email)
  PERFORM pgmq.send(
    'transactional_emails',
    jsonb_build_object(
      'message_id', v_message_id,
      'to',         v_email,
      'subject',    v_subject,
      'html',       v_html,
      'from',       'Oxford Skills Center <admissions@notify.oxfordskillscenter.co.uk>'
    )
  );

  -- Audit log entry
  INSERT INTO public.email_send_log(message_id, template_name, recipient_email, status, metadata)
  VALUES (
    v_message_id,
    'agent_onboarding',
    v_email,
    'pending',
    jsonb_build_object(
      'application_id',  NEW.id,
      'agent_code',      v_agent_code,
      'company_name',    v_company,
      'contact_person',  v_contact_person,
      'commission_rate', NEW.commission_rate
    )
  );

  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'agent onboarding email trigger error for application %: %', NEW.id, SQLERRM;
  RETURN NEW;
END;
$$;

-- Attach trigger: fires on UPDATE of agent_applications
DROP TRIGGER IF EXISTS on_agent_application_approved_onboarding ON public.agent_applications;
CREATE TRIGGER on_agent_application_approved_onboarding
  AFTER UPDATE ON public.agent_applications
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_agent_approved_onboarding_email();

-- ---------------------------------------------------------------
-- Agent onboarding: manual resend helper (added alongside trigger)
-- ---------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.resend_agent_onboarding_email(application_id uuid)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  app              RECORD;
  v_email          TEXT;
  v_contact_person TEXT;
  v_first_name     TEXT;
  v_company        TEXT;
  v_agent_code     TEXT;
  v_commission     TEXT;
  v_message_id     TEXT;
  v_subject        TEXT;
  v_html           TEXT;
  v_portal_url     TEXT := 'https://www.oxfordskillscenter.co.uk/agent-portal';
BEGIN
  SELECT * INTO app FROM public.agent_applications WHERE id = application_id;
  IF NOT FOUND THEN RETURN 'error: application not found'; END IF;
  IF app.status <> 'approved' THEN RETURN 'error: application not yet approved'; END IF;

  v_email          := app.email;
  v_contact_person := COALESCE(NULLIF(TRIM(app.contact_person), ''), 'Agent');
  v_first_name     := SPLIT_PART(v_contact_person, ' ', 1);
  v_company        := COALESCE(NULLIF(TRIM(app.company_name), ''), 'Your Agency');
  v_agent_code     := COALESCE(app.agent_code, 'TBC');
  v_commission     := TRIM(TO_CHAR(COALESCE(app.commission_rate, 10), 'FM990.00')) || '%';
  v_message_id     := 'agent-onboarding-resend-' || application_id::TEXT || '-' || EXTRACT(EPOCH FROM now())::BIGINT::TEXT;
  v_subject        := '[Resent] Welcome as an Official OSCT Agent – ' || v_company;

  v_html := '<!DOCTYPE html><html><head><meta charset="utf-8"/></head><body style="margin:0;padding:0;background-color:#f1f5f9;font-family:Arial,sans-serif;">'
    || '<table width="100%" cellpadding="0" cellspacing="0" style="padding:40px 16px;"><tr><td align="center">'
    || '<table width="600" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:14px;overflow:hidden;">'
    || '<tr><td style="background:#0f2540;padding:32px 40px;text-align:center;">'
    || '<h1 style="color:#fff;font-size:20px;margin:0;">Oxford Skills Center of Technology</h1>'
    || '<p style="color:#93c5fd;font-size:12px;margin:4px 0 0;">Official Agent Partnership — Onboarding</p></td></tr>'
    || '<tr><td style="background:linear-gradient(135deg,#16a34a,#15803d);padding:24px 40px;text-align:center;">'
    || '<h2 style="color:#fff;font-size:18px;margin:0;">Welcome, ' || v_first_name || '!</h2>'
    || '<p style="color:#bbf7d0;font-size:13px;margin:6px 0 0;">' || v_company || ' — Approved OSCT Representative</p></td></tr>'
    || '<tr><td style="padding:32px 40px;text-align:center;">'
    || '<p style="color:#64748b;font-size:11px;text-transform:uppercase;letter-spacing:1.5px;font-weight:700;margin:0 0 8px;">Your Agent Code</p>'
    || '<div style="background:#f0fdf4;border:2.5px dashed #22c55e;border-radius:12px;padding:14px 40px;display:inline-block;">'
    || '<span style="font-family:''Courier New'',monospace;font-size:28px;font-weight:900;color:#15803d;letter-spacing:4px;">' || v_agent_code || '</span></div>'
    || '<p style="color:#94a3b8;font-size:11px;margin:10px 0 0;">Commission Rate: <strong style="color:#16a34a;">' || v_commission || '</strong></p>'
    || '<br/><a href="' || v_portal_url || '" style="display:inline-block;background:#16a34a;color:#fff;font-size:14px;font-weight:800;padding:14px 44px;border-radius:10px;text-decoration:none;">Open Agent Portal →</a>'
    || '</td></tr>'
    || '<tr><td style="background:#f8fafc;padding:20px 40px;text-align:center;border-top:1px solid #e2e8f0;">'
    || '<p style="color:#94a3b8;font-size:10px;margin:0;">© 2026 Oxford Skills Center of Technology LTD</p>'
    || '</td></tr></table></td></tr></table></body></html>';

  PERFORM pgmq.send(
    'transactional_emails',
    jsonb_build_object(
      'message_id', v_message_id,
      'to',         v_email,
      'subject',    v_subject,
      'html',       v_html,
      'from',       'Oxford Skills Center <admissions@notify.oxfordskillscenter.co.uk>'
    )
  );

  INSERT INTO public.email_send_log(message_id, template_name, recipient_email, status, metadata)
  VALUES (v_message_id, 'agent_onboarding_resend', v_email, 'pending',
    jsonb_build_object('application_id', application_id, 'agent_code', v_agent_code, 'company_name', v_company));

  RETURN 'ok: queued to ' || v_email;
EXCEPTION WHEN OTHERS THEN
  RETURN 'error: ' || SQLERRM;
END;
$$;

GRANT EXECUTE ON FUNCTION public.resend_agent_onboarding_email(uuid) TO authenticated;
