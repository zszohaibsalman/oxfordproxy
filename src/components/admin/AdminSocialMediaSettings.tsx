import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { invalidateSiteSettingsCache } from '@/hooks/useSiteSettings';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Share2, Instagram, Facebook, Twitter, Linkedin, Youtube, Send, CheckCircle, Loader2 } from 'lucide-react';

const SOCIAL_FIELDS = [
  { key: 'social_instagram', label: 'Instagram', placeholder: 'https://www.instagram.com/...', icon: <Instagram size={14} className="text-pink-500" /> },
  { key: 'social_facebook', label: 'Facebook', placeholder: 'https://www.facebook.com/...', icon: <Facebook size={14} className="text-blue-600" /> },
  { key: 'social_twitter', label: 'X (Twitter)', placeholder: 'https://x.com/...', icon: <Twitter size={14} className="text-sky-500" /> },
  { key: 'social_linkedin', label: 'LinkedIn', placeholder: 'https://linkedin.com/company/...', icon: <Linkedin size={14} className="text-blue-700" /> },
  {
    key: 'social_whatsapp', label: 'WhatsApp Link', placeholder: 'https://wa.me/447782274482',
    icon: <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="currentColor" className="text-green-500"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
  },
  {
    key: 'social_tiktok', label: 'TikTok', placeholder: 'https://www.tiktok.com/@...',
    icon: <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="currentColor" className="text-foreground"><path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1v-3.5a6.37 6.37 0 0 0-.79-.05A6.34 6.34 0 0 0 3.15 15a6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.34-6.34V8.71a8.16 8.16 0 0 0 4.76 1.52v-3.4a4.85 4.85 0 0 1-1-.14z" /></svg>
  },
  { key: 'social_youtube', label: 'YouTube', placeholder: 'https://www.youtube.com/@...', icon: <Youtube size={14} className="text-red-600" /> },
  { key: 'social_telegram', label: 'Telegram', placeholder: 'https://t.me/...', icon: <Send size={14} className="text-sky-400" /> },
];

const WHATSAPP_FIELDS = [
  { key: 'whatsapp_number', label: 'WhatsApp Number (with country code)', placeholder: '+447782274482' },
  { key: 'whatsapp_message', label: 'WhatsApp Pre-filled Message', placeholder: 'Hello! I am interested in studying at OSCT.' },
];

type SettingsMap = Record<string, string>;

export default function AdminSocialMediaSettings() {
  const [values, setValues] = useState<SettingsMap>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    (supabase.from('site_settings').select('key, value') as any)
      .then(({ data }: { data: { key: string; value: string }[] | null }) => {
        if (data) {
          const map: SettingsMap = {};
          data.forEach(row => { map[row.key] = row.value; });
          setValues(map);
        }
        setLoading(false);
      });
  }, []);

  const handleChange = (key: string, value: string) => {
    setValues(prev => ({ ...prev, [key]: value }));
    setSaved(false);
  };

  const handleSave = async () => {
    setSaving(true);
    const allFields = [...SOCIAL_FIELDS.map(f => f.key), ...WHATSAPP_FIELDS.map(f => f.key)];
    const upserts = allFields.map(key => ({ key, value: values[key] ?? '', label: '' }));
    const { error } = await (supabase.from('site_settings').upsert(upserts, { onConflict: 'key' }) as any);
    setSaving(false);
    if (!error) {
      invalidateSiteSettingsCache();
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    }
  };

  if (loading) {
    return (
      <div className="bg-card border border-border rounded-xl p-6 flex items-center justify-center gap-2 text-muted-foreground text-sm">
        <Loader2 size={16} className="animate-spin" /> Loading settings…
      </div>
    );
  }

  return (
    <div className="bg-card border border-border rounded-xl overflow-hidden">
      <div className="px-5 py-4 border-b border-border flex items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
            <Share2 size={14} className="text-primary" /> Social Media Links
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Manage which social media links appear in the site footer. Leave a field blank to hide that icon.
          </p>
        </div>
        <Button
          size="sm"
          onClick={handleSave}
          disabled={saving}
          className="shrink-0 h-8 text-xs"
        >
          {saving ? <><Loader2 size={12} className="animate-spin mr-1.5" /> Saving…</> : saved ? <><CheckCircle size={12} className="mr-1.5 text-green-400" /> Saved</> : 'Save Changes'}
        </Button>
      </div>

      <div className="p-5 space-y-5">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-3">Social Platforms</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-3">
            {SOCIAL_FIELDS.map(field => (
              <div key={field.key}>
                <Label className="text-[11px] font-semibold text-muted-foreground flex items-center gap-1.5 mb-1">
                  {field.icon} {field.label}
                </Label>
                <Input
                  value={values[field.key] ?? ''}
                  onChange={e => handleChange(field.key, e.target.value)}
                  placeholder={field.placeholder}
                  className="h-8 text-xs"
                  type="url"
                />
              </div>
            ))}
          </div>
        </div>

        <div>
          <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-3">WhatsApp Button Settings</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-3">
            {WHATSAPP_FIELDS.map(field => (
              <div key={field.key}>
                <Label className="text-[11px] font-semibold text-muted-foreground mb-1 block">{field.label}</Label>
                <Input
                  value={values[field.key] ?? ''}
                  onChange={e => handleChange(field.key, e.target.value)}
                  placeholder={field.placeholder}
                  className="h-8 text-xs"
                />
              </div>
            ))}
          </div>
          <p className="text-[10px] text-muted-foreground mt-2">
            The WhatsApp number is used for the floating chat button (e.g. <code className="font-mono bg-muted px-1 rounded">+447782274482</code>).
            The pre-filled message opens automatically when the visitor taps the button.
          </p>
        </div>
      </div>
    </div>
  );
}
