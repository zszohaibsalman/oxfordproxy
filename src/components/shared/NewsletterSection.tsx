import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Mail, CheckCircle, Loader2, Bell } from 'lucide-react';

const INTERESTS = [
  'New Programmes', 'Scholarships', 'Events & Webinars', 'Visa & Immigration', 'Career Advice',
];

export default function NewsletterSection() {
  const [email, setEmail] = useState('');
  const [firstName, setFirstName] = useState('');
  const [interests, setInterests] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  const toggleInterest = (i: string) =>
    setInterests(prev => prev.includes(i) ? prev.filter(x => x !== i) : [...prev, i]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) { setError('Please enter your email address.'); return; }
    setError('');
    setSubmitting(true);
    const { error: dbErr } = await (supabase.from('newsletter_subscribers').upsert(
      [{ email: email.trim().toLowerCase(), first_name: firstName.trim(), interests, status: 'active' }],
      { onConflict: 'email' }
    ) as any);
    setSubmitting(false);
    if (dbErr) {
      setError('Something went wrong. Please try again.');
    } else {
      setDone(true);
    }
  };

  if (done) {
    return (
      <section className="bg-gradient-to-br from-primary/5 via-primary/10 to-emerald-50 dark:from-primary/10 dark:via-primary/5 dark:to-emerald-950/20 border border-primary/20 rounded-2xl p-8 text-center">
        <div className="w-14 h-14 bg-emerald-100 dark:bg-emerald-900/40 rounded-full flex items-center justify-center mx-auto mb-4">
          <CheckCircle size={28} className="text-emerald-600" />
        </div>
        <h3 className="text-lg font-bold text-foreground">You're subscribed!</h3>
        <p className="text-sm text-muted-foreground mt-2 max-w-xs mx-auto">
          Thank you for subscribing to the OSCT newsletter. We'll keep you updated with the latest news and opportunities.
        </p>
      </section>
    );
  }

  return (
    <section className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-2xl p-8 relative overflow-hidden">
      {/* Decorative blobs */}
      <div className="absolute top-0 right-0 w-64 h-64 bg-primary/10 rounded-full blur-[80px] -mr-16 -mt-16 pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-48 h-48 bg-emerald-500/10 rounded-full blur-[60px] -ml-12 -mb-12 pointer-events-none" />

      <div className="relative z-10 max-w-2xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-center gap-6">
          {/* Left copy */}
          <div className="flex-1">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/10 border border-white/10 rounded-full text-[10px] font-bold uppercase tracking-widest text-emerald-400 mb-3">
              <Bell size={11} /> OSCT Newsletter
            </div>
            <h2 className="text-xl font-bold text-white leading-snug">
              Stay ahead with OSCT updates
            </h2>
            <p className="text-slate-400 text-xs mt-2 leading-relaxed">
              New programmes, scholarship alerts, events, visa tips, and career advice — delivered straight to your inbox. No spam, ever.
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="flex-1 space-y-3">
            <div className="flex gap-2">
              <input
                type="text"
                value={firstName}
                onChange={e => setFirstName(e.target.value)}
                placeholder="First name"
                className="flex-1 min-w-0 h-9 px-3 rounded-md bg-white/10 border border-white/20 text-white placeholder:text-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-primary/60"
              />
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="Your email address"
                required
                className="flex-[2] min-w-0 h-9 px-3 rounded-md bg-white/10 border border-white/20 text-white placeholder:text-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-primary/60"
              />
            </div>

            {/* Interest tags */}
            <div className="flex flex-wrap gap-1.5">
              {INTERESTS.map(i => (
                <button
                  key={i}
                  type="button"
                  onClick={() => toggleInterest(i)}
                  className={`text-[10px] font-semibold px-2.5 py-1 rounded-full border transition-colors ${
                    interests.includes(i)
                      ? 'bg-primary border-primary text-primary-foreground'
                      : 'bg-white/5 border-white/15 text-slate-300 hover:border-white/30'
                  }`}
                >
                  {i}
                </button>
              ))}
            </div>

            {error && <p className="text-xs text-red-400">{error}</p>}

            <button
              type="submit"
              disabled={submitting}
              className="w-full flex items-center justify-center gap-2 h-9 rounded-md bg-primary hover:bg-primary/90 text-primary-foreground text-sm font-semibold transition-colors disabled:opacity-60"
            >
              {submitting ? (
                <><Loader2 size={14} className="animate-spin" /> Subscribing…</>
              ) : (
                <><Mail size={14} /> Subscribe — it's free</>
              )}
            </button>
            <p className="text-[10px] text-slate-500 text-center">
              Unsubscribe anytime. We respect your privacy.
            </p>
          </form>
        </div>
      </div>
    </section>
  );
}
