import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

export type SiteSettings = Record<string, string>;

const DEFAULT_SETTINGS: SiteSettings = {
  social_instagram: 'https://www.instagram.com/oxfordskillscenteroftechnology',
  social_facebook: 'https://www.facebook.com/oxfordskillscenteroftechnologyltd',
  social_twitter: 'https://x.com/oxford_skills',
  social_linkedin: 'https://linkedin.com/company/oxford-skills-center-of-technology-ltd',
  social_whatsapp: '',
  social_tiktok: '',
  social_youtube: '',
  social_telegram: 'https://t.me/oxfordskillscenteroftechnology',
  whatsapp_number: '+447782274482',
  whatsapp_message: 'Hello! I am interested in studying at OSCT.',
};

let cachedSettings: SiteSettings | null = null;
let fetchPromise: Promise<SiteSettings> | null = null;

async function fetchSettings(): Promise<SiteSettings> {
  if (cachedSettings) return cachedSettings;
  if (fetchPromise) return fetchPromise;

  fetchPromise = (async () => {
    try {
      const { data, error } = await (supabase.from('site_settings').select('key, value') as any);
      if (error || !data) return { ...DEFAULT_SETTINGS };
      const result: SiteSettings = { ...DEFAULT_SETTINGS };
      (data as { key: string; value: string }[]).forEach(row => {
        result[row.key] = row.value;
      });
      cachedSettings = result;
      return result;
    } catch {
      return { ...DEFAULT_SETTINGS };
    } finally {
      fetchPromise = null;
    }
  })();

  return fetchPromise;
}

export function invalidateSiteSettingsCache() {
  cachedSettings = null;
}

export function useSiteSettings() {
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchSettings().then(s => {
      setSettings(s);
      setLoading(false);
    });
  }, []);

  return { settings, loading };
}
