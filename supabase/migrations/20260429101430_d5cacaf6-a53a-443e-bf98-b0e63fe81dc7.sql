-- ========== Initial schema (idempotent restoration) ==========

DO $do$ BEGIN CREATE TYPE public.app_role AS ENUM ('admin', 'student'); EXCEPTION WHEN duplicate_object THEN null; END $do$;

CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  first_name TEXT NOT NULL DEFAULT '',
  last_name TEXT NOT NULL DEFAULT '',
  phone TEXT DEFAULT '',
  date_of_birth DATE,
  address TEXT DEFAULT '',
  father_name text DEFAULT '',
  passport_number text DEFAULT '',
  nationality text DEFAULT '',
  mother_name text DEFAULT '',
  gender text DEFAULT '',
  marital_status text DEFAULT '',
  children text DEFAULT '',
  last_qualification text DEFAULT '',
  postal_code text DEFAULT '',
  country text DEFAULT '',
  blood_group text DEFAULT '',
  religion text DEFAULT '',
  profile_picture_url text DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role app_role NOT NULL DEFAULT 'student',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, role)
);
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  program_name TEXT NOT NULL,
  program_type TEXT NOT NULL DEFAULT 'bachelor',
  status TEXT NOT NULL DEFAULT 'pending',
  admin_notes TEXT DEFAULT '',
  personal_statement TEXT DEFAULT '',
  documents_submitted BOOLEAN DEFAULT false,
  submitted_at TIMESTAMPTZ DEFAULT now(),
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.student_queries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open',
  admin_response TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.student_queries ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.announcements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  priority TEXT NOT NULL DEFAULT 'normal',
  published BOOLEAN DEFAULT true,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.academic_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  course_name TEXT NOT NULL DEFAULT '',
  course_code TEXT DEFAULT '',
  grade TEXT DEFAULT '',
  credits NUMERIC(4,1) DEFAULT 0,
  semester TEXT DEFAULT '',
  academic_year TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.academic_records ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.attendance (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  course_name TEXT NOT NULL DEFAULT '',
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  status TEXT NOT NULL DEFAULT 'present',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.attendance ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.fee_payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  amount NUMERIC(10,2) NOT NULL DEFAULT 0,
  currency TEXT DEFAULT 'GBP',
  status TEXT NOT NULL DEFAULT 'pending',
  due_date DATE,
  paid_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.fee_payments ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.deleted_profiles (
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
  mother_name text DEFAULT '',
  gender text DEFAULT '',
  marital_status text DEFAULT '',
  children text DEFAULT '',
  last_qualification text DEFAULT '',
  postal_code text DEFAULT '',
  country text DEFAULT '',
  blood_group text DEFAULT '',
  religion text DEFAULT '',
  profile_picture_url text DEFAULT '',
  deleted_at timestamptz NOT NULL DEFAULT now(),
  deleted_by uuid,
  original_created_at timestamptz
);
ALTER TABLE public.deleted_profiles ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.profile_update_requests (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  requested_changes JSONB NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  admin_notes TEXT DEFAULT '',
  reviewed_by UUID,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.profile_update_requests ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.support_requests (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  category TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open',
  admin_notes TEXT DEFAULT '',
  ticket_number TEXT UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.support_requests ENABLE ROW LEVEL SECURITY;

CREATE SEQUENCE IF NOT EXISTS public.support_ticket_seq START WITH 1;

-- ===== Functions =====
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$ SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role) $$;

CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$ BEGIN NEW.updated_at = now(); RETURN NEW; END; $$ LANGUAGE plpgsql SET search_path = public;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (user_id, email, first_name, last_name, phone, passport_number, date_of_birth, nationality, father_name, mother_name, gender, marital_status, children, last_qualification, postal_code, country, blood_group, religion, address)
  VALUES (
    NEW.id, NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'first_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'last_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'phone', ''),
    COALESCE(NEW.raw_user_meta_data->>'passport_number', ''),
    CASE WHEN NEW.raw_user_meta_data->>'date_of_birth' IS NOT NULL AND NEW.raw_user_meta_data->>'date_of_birth' != '' THEN (NEW.raw_user_meta_data->>'date_of_birth')::date ELSE NULL END,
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
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'student');
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.check_duplicate_applicant(_passport_number text DEFAULT NULL, _date_of_birth date DEFAULT NULL)
RETURNS json LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE result json; passport_exists boolean := false; dob_exists boolean := false;
BEGIN
  IF _passport_number IS NOT NULL AND _passport_number != '' THEN
    SELECT true INTO passport_exists FROM profiles p WHERE p.passport_number = _passport_number LIMIT 1;
  END IF;
  IF _date_of_birth IS NOT NULL AND NOT passport_exists THEN
    SELECT true INTO dob_exists FROM profiles p WHERE p.date_of_birth = _date_of_birth AND p.passport_number = _passport_number LIMIT 1;
  END IF;
  result := json_build_object('duplicate', COALESCE(passport_exists, false) OR COALESCE(dob_exists, false), 'reason', CASE WHEN passport_exists THEN 'passport' WHEN dob_exists THEN 'passport_and_dob' ELSE null END);
  RETURN result;
END; $$;

CREATE OR REPLACE FUNCTION public.generate_ticket_number()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public
AS $$ BEGIN NEW.ticket_number := 'OSCT-' || LPAD(nextval('public.support_ticket_seq')::TEXT, 5, '0'); RETURN NEW; END; $$;

-- ===== Triggers =====
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

DROP TRIGGER IF EXISTS update_profiles_updated_at ON public.profiles;
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
DROP TRIGGER IF EXISTS update_applications_updated_at ON public.applications;
CREATE TRIGGER update_applications_updated_at BEFORE UPDATE ON public.applications FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
DROP TRIGGER IF EXISTS update_student_queries_updated_at ON public.student_queries;
CREATE TRIGGER update_student_queries_updated_at BEFORE UPDATE ON public.student_queries FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
DROP TRIGGER IF EXISTS update_announcements_updated_at ON public.announcements;
CREATE TRIGGER update_announcements_updated_at BEFORE UPDATE ON public.announcements FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
DROP TRIGGER IF EXISTS update_academic_records_updated_at ON public.academic_records;
CREATE TRIGGER update_academic_records_updated_at BEFORE UPDATE ON public.academic_records FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
DROP TRIGGER IF EXISTS update_fee_payments_updated_at ON public.fee_payments;
CREATE TRIGGER update_fee_payments_updated_at BEFORE UPDATE ON public.fee_payments FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
DROP TRIGGER IF EXISTS update_profile_update_requests_updated_at ON public.profile_update_requests;
CREATE TRIGGER update_profile_update_requests_updated_at BEFORE UPDATE ON public.profile_update_requests FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
DROP TRIGGER IF EXISTS update_support_requests_updated_at ON public.support_requests;
CREATE TRIGGER update_support_requests_updated_at BEFORE UPDATE ON public.support_requests FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
DROP TRIGGER IF EXISTS set_ticket_number ON public.support_requests;
CREATE TRIGGER set_ticket_number BEFORE INSERT ON public.support_requests FOR EACH ROW WHEN (NEW.ticket_number IS NULL) EXECUTE FUNCTION public.generate_ticket_number();

-- ===== Storage =====
INSERT INTO storage.buckets (id, name, public) VALUES ('profile-pictures', 'profile-pictures', false) ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Users can upload own profile picture" ON storage.objects;
CREATE POLICY "Users can upload own profile picture" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'profile-pictures' AND auth.uid()::text = (storage.foldername(name))[1]);
DROP POLICY IF EXISTS "Users can update own profile picture" ON storage.objects;
CREATE POLICY "Users can update own profile picture" ON storage.objects FOR UPDATE USING (bucket_id = 'profile-pictures' AND auth.uid()::text = (storage.foldername(name))[1]);
DROP POLICY IF EXISTS "Authenticated users can view profile pictures" ON storage.objects;
CREATE POLICY "Authenticated users can view profile pictures" ON storage.objects FOR SELECT USING (bucket_id = 'profile-pictures' AND auth.role() = 'authenticated');

-- ===== RLS Policies =====
DROP POLICY IF EXISTS "Admin full access profiles" ON public.profiles;
CREATE POLICY "Admin full access profiles" ON public.profiles FOR ALL USING (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Students read own profile" ON public.profiles;
CREATE POLICY "Students read own profile" ON public.profiles FOR SELECT USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Students update own profile" ON public.profiles;
CREATE POLICY "Students update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Admin full access roles" ON public.user_roles;
CREATE POLICY "Admin full access roles" ON public.user_roles FOR ALL USING (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Users read own role" ON public.user_roles;
CREATE POLICY "Users read own role" ON public.user_roles FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Admin full access applications" ON public.applications;
CREATE POLICY "Admin full access applications" ON public.applications FOR ALL USING (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Students read own applications" ON public.applications;
CREATE POLICY "Students read own applications" ON public.applications FOR SELECT USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Students create applications" ON public.applications;
CREATE POLICY "Students create applications" ON public.applications FOR INSERT WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Students update own applications" ON public.applications;
CREATE POLICY "Students update own applications" ON public.applications FOR UPDATE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Admin full access queries" ON public.student_queries;
CREATE POLICY "Admin full access queries" ON public.student_queries FOR ALL USING (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Students read own queries" ON public.student_queries;
CREATE POLICY "Students read own queries" ON public.student_queries FOR SELECT USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Students create queries" ON public.student_queries;
CREATE POLICY "Students create queries" ON public.student_queries FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Anyone can read announcements" ON public.announcements;
CREATE POLICY "Anyone can read announcements" ON public.announcements FOR SELECT USING (published = true);
DROP POLICY IF EXISTS "Admin full access announcements" ON public.announcements;
CREATE POLICY "Admin full access announcements" ON public.announcements FOR ALL USING (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Admin full access academic" ON public.academic_records;
CREATE POLICY "Admin full access academic" ON public.academic_records FOR ALL USING (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Students read own records" ON public.academic_records;
CREATE POLICY "Students read own records" ON public.academic_records FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Admin full access attendance" ON public.attendance;
CREATE POLICY "Admin full access attendance" ON public.attendance FOR ALL USING (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Students read own attendance" ON public.attendance;
CREATE POLICY "Students read own attendance" ON public.attendance FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Admin full access fees" ON public.fee_payments;
CREATE POLICY "Admin full access fees" ON public.fee_payments FOR ALL USING (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Students read own fees" ON public.fee_payments;
CREATE POLICY "Students read own fees" ON public.fee_payments FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Admin full access deleted_profiles" ON public.deleted_profiles;
CREATE POLICY "Admin full access deleted_profiles" ON public.deleted_profiles FOR ALL USING (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Students create own update requests" ON public.profile_update_requests;
CREATE POLICY "Students create own update requests" ON public.profile_update_requests FOR INSERT WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Students read own update requests" ON public.profile_update_requests;
CREATE POLICY "Students read own update requests" ON public.profile_update_requests FOR SELECT USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Admin full access update requests" ON public.profile_update_requests;
CREATE POLICY "Admin full access update requests" ON public.profile_update_requests FOR ALL USING (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Anyone can submit support requests" ON public.support_requests;
CREATE POLICY "Anyone can submit support requests" ON public.support_requests FOR INSERT WITH CHECK (true);
DROP POLICY IF EXISTS "Admin full access support_requests" ON public.support_requests;
CREATE POLICY "Admin full access support_requests" ON public.support_requests FOR ALL USING (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Users read own or lookup by ticket" ON public.support_requests;
CREATE POLICY "Users read own or lookup by ticket" ON public.support_requests FOR SELECT USING (auth.uid() = user_id OR ticket_number IS NOT NULL);
