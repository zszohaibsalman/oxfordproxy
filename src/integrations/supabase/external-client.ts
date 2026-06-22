// External Supabase client — points at the user's own Supabase project,
// NOT Lovable Cloud's managed instance.
//
// IMPORTANT: This client is intentionally typed as `any` for the schema,
// because the auto-generated `./types` file only describes Lovable Cloud's
// managed database. The external project has many additional tables
// (alumni_registrations, student_applications, site_settings, officers,
// generated_letters, newsletter_subscribers, admin_student_messages, etc.)
// that the generated types cannot see. Using a permissive client lets the
// app compile and call those tables without TypeScript errors.
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export const EXTERNAL_SUPABASE_URL = 'https://pvjecvyqrrmmreehizrz.supabase.co';
export const EXTERNAL_SUPABASE_ANON_KEY =
  'sb_publishable_aKVBLXC_wtHoYPxPSz-CKA_xgJeJn-L';

export const externalSupabase: SupabaseClient<any, 'public', any> = createClient(
  EXTERNAL_SUPABASE_URL,
  EXTERNAL_SUPABASE_ANON_KEY,
  {
    auth: {
      storage: typeof window !== 'undefined' ? localStorage : undefined,
      persistSession: true,
      autoRefreshToken: true,
    },
  }
);
