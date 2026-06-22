import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Cookie, X, ChevronDown, ChevronUp, Shield } from 'lucide-react';

type ConsentState = {
  necessary: true;
  functional: boolean;
  analytics: boolean;
};

const CONSENT_KEY = 'osct_cookie_consent';
const CONSENT_VERSION = '1';

const defaultConsent: ConsentState = {
  necessary: true,
  functional: false,
  analytics: false,
};

export function useCookieConsent() {
  const getStored = () => {
    try {
      const raw = localStorage.getItem(CONSENT_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed.version !== CONSENT_VERSION) return null;
      return parsed as ConsentState & { version: string; decided: boolean };
    } catch {
      return null;
    }
  };
  return getStored();
}

const CookieConsentBanner = () => {
  const [visible, setVisible] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [prefs, setPrefs] = useState<ConsentState>(defaultConsent);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(CONSENT_KEY);
      if (!raw) {
        const timer = setTimeout(() => setVisible(true), 800);
        return () => clearTimeout(timer);
      }
      const stored = JSON.parse(raw);
      if (stored.version !== CONSENT_VERSION) {
        localStorage.removeItem(CONSENT_KEY);
        const timer = setTimeout(() => setVisible(true), 800);
        return () => clearTimeout(timer);
      }
    } catch {
      const timer = setTimeout(() => setVisible(true), 800);
      return () => clearTimeout(timer);
    }
  }, []);

  const saveConsent = (consent: ConsentState) => {
    localStorage.setItem(CONSENT_KEY, JSON.stringify({
      ...consent,
      version: CONSENT_VERSION,
      decided: true,
      timestamp: new Date().toISOString(),
    }));
    setLeaving(true);
    setTimeout(() => setVisible(false), 400);
  };

  const handleAcceptAll = () => saveConsent({ necessary: true, functional: true, analytics: true });
  const handleRejectAll = () => saveConsent({ necessary: true, functional: false, analytics: false });
  const handleSavePrefs = () => saveConsent(prefs);

  if (!visible) return null;

  return (
    <div
      className={`fixed bottom-0 left-0 right-0 z-[9999] transition-transform duration-400 print:hidden ${leaving ? 'translate-y-full' : 'translate-y-0'}`}
      role="dialog"
      aria-label="Cookie consent"
      aria-modal="false"
      data-testid="cookie-consent-banner"
    >
      {/* Backdrop gradient */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent pointer-events-none -top-8" />

      <div className="relative bg-card border-t border-border shadow-2xl">
        {/* Top accent bar */}
        <div className="h-0.5 bg-gradient-to-r from-primary via-emerald-500 to-primary" />

        <div className="max-w-5xl mx-auto px-4 py-4">
          {/* Main row */}
          <div className="flex flex-col md:flex-row md:items-start gap-4">
            {/* Icon + text */}
            <div className="flex items-start gap-3 flex-1 min-w-0">
              <div className="p-2 bg-primary/10 rounded-xl border border-primary/20 shrink-0 mt-0.5">
                <Cookie size={16} className="text-primary" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-foreground mb-0.5">We use cookies</p>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Oxford Skills Center of Technology uses cookies to improve your experience, remember your preferences, and analyse site traffic. By clicking "Accept All" you consent to our use of all cookies. See our{' '}
                  <Link to="/privacy-policy#cookies" className="text-primary hover:underline font-medium">
                    Privacy Policy
                  </Link>{' '}
                  for details. Strictly necessary cookies are always active.
                </p>

                {/* Expandable preferences */}
                {expanded && (
                  <div className="mt-4 space-y-3 border border-border rounded-xl p-4 bg-muted/40">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Manage Preferences</p>

                    {/* Necessary */}
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <p className="text-xs font-semibold text-foreground">Strictly Necessary</p>
                        <p className="text-[11px] text-muted-foreground">Authentication sessions, security tokens, sidebar state. Required for the site to work.</p>
                      </div>
                      <div className="shrink-0">
                        <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 px-2 py-0.5 rounded-full">Always On</span>
                      </div>
                    </div>

                    {/* Functional */}
                    <div className="flex items-center justify-between gap-4 pt-2 border-t border-border">
                      <div>
                        <p className="text-xs font-semibold text-foreground">Functional</p>
                        <p className="text-[11px] text-muted-foreground">Remember your preferences, language, and display settings between visits.</p>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={prefs.functional}
                        onClick={() => setPrefs(p => ({ ...p, functional: !p.functional }))}
                        className={`shrink-0 relative inline-flex h-5 w-9 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-1 ${prefs.functional ? 'bg-primary' : 'bg-muted-foreground/30'}`}
                        data-testid="toggle-functional-cookies"
                      >
                        <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-sm transition-transform ${prefs.functional ? 'translate-x-4.5' : 'translate-x-0.5'}`} />
                      </button>
                    </div>

                    {/* Analytics */}
                    <div className="flex items-center justify-between gap-4 pt-2 border-t border-border">
                      <div>
                        <p className="text-xs font-semibold text-foreground">Analytics</p>
                        <p className="text-[11px] text-muted-foreground">Understand how visitors use our site (pages visited, session duration). Helps us improve.</p>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={prefs.analytics}
                        onClick={() => setPrefs(p => ({ ...p, analytics: !p.analytics }))}
                        className={`shrink-0 relative inline-flex h-5 w-9 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-1 ${prefs.analytics ? 'bg-primary' : 'bg-muted-foreground/30'}`}
                        data-testid="toggle-analytics-cookies"
                      >
                        <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-sm transition-transform ${prefs.analytics ? 'translate-x-4.5' : 'translate-x-0.5'}`} />
                      </button>
                    </div>
                  </div>
                )}

                {/* Expand toggle */}
                <button
                  type="button"
                  onClick={() => setExpanded(e => !e)}
                  className="mt-2 flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground transition-colors"
                  data-testid="button-manage-preferences"
                >
                  {expanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                  {expanded ? 'Hide preferences' : 'Manage preferences'}
                </button>
              </div>
            </div>

            {/* Action buttons */}
            <div className="flex flex-col gap-2 shrink-0 md:pt-0.5 min-w-[160px]">
              <button
                type="button"
                onClick={handleAcceptAll}
                className="px-5 py-2 bg-primary text-primary-foreground text-xs font-bold rounded-xl hover:bg-primary/90 transition-colors whitespace-nowrap w-full"
                data-testid="button-accept-all-cookies"
              >
                Accept All
              </button>
              {expanded ? (
                <button
                  type="button"
                  onClick={handleSavePrefs}
                  className="px-5 py-2 bg-muted text-foreground text-xs font-bold rounded-xl hover:bg-muted/80 transition-colors whitespace-nowrap w-full border border-border"
                  data-testid="button-save-cookie-preferences"
                >
                  Save Preferences
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleRejectAll}
                  className="px-5 py-2 bg-muted text-foreground text-xs font-bold rounded-xl hover:bg-muted/80 transition-colors whitespace-nowrap w-full border border-border"
                  data-testid="button-reject-cookies"
                >
                  Reject Non-Essential
                </button>
              )}
              <div className="flex items-center gap-1 justify-center text-[10px] text-muted-foreground">
                <Shield size={9} />
                <span>UK GDPR Compliant</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CookieConsentBanner;
