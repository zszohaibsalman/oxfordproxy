import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { X, Check, Clock } from 'lucide-react';
import { getRegistrationDeadline } from '@/utils/deadline';
import oxfordLogo from '@/assets/oxford-logo.png';

const STORAGE_KEY = 'osct_welcome_popup_seen';

const WelcomePopup = () => {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    try {
      if (typeof window === 'undefined') return;
      if (sessionStorage.getItem(STORAGE_KEY) === '1') return;
      const t = window.setTimeout(() => setOpen(true), 600);
      return () => window.clearTimeout(t);
    } catch {
      setOpen(true);
    }
  }, []);

  const close = () => {
    setOpen(false);
    try {
      sessionStorage.setItem(STORAGE_KEY, '1');
    } catch {
      /* ignore */
    }
  };

  const go = (path: string) => {
    close();
    navigate(path);
  };

  if (!open) return null;

  const deadline = getRegistrationDeadline();

  const bullets = [
    'Fast-Track to UK Shortage Occupation Roles',
    'End-to-End UK Admission & Visa Support',
    'Recognized Top Vocational Institute 2025',
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="welcome-popup-title"
      className="fixed inset-0 z-[10001] flex items-center justify-center p-4 bg-black/50 backdrop-blur-md animate-in fade-in duration-200"
      onClick={close}
    >
      <div
        className="relative w-full max-w-md bg-card text-card-foreground rounded-2xl shadow-2xl border border-border overflow-hidden animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={close}
          aria-label="Close"
          className="absolute top-3 right-3 p-1.5 rounded-full text-muted-foreground hover:bg-muted hover:text-foreground transition-colors z-10"
        >
          <X size={18} />
        </button>

        <div className="px-6 pt-6 pb-5 text-center">
          <img
            src={oxfordLogo}
            alt="Oxford Skills Center"
            className="h-14 w-auto mx-auto mb-4"
          />
          <h2 id="welcome-popup-title" className="text-xl sm:text-2xl font-bold text-foreground leading-tight">
            Launch Your Tech Career in the UK
          </h2>
          <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
            Secure your future with industry-accredited vocational training designed
            specifically to meet the demands of the global job market.
          </p>

          <ul className="mt-5 space-y-2.5 text-left">
            {bullets.map((b) => (
              <li key={b} className="flex items-start gap-2.5 text-sm text-foreground">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <Check size={13} strokeWidth={3} />
                </span>
                <span>{b}</span>
              </li>
            ))}
          </ul>

          <div className="mt-5 flex items-center justify-center gap-2 rounded-lg bg-destructive/10 px-3 py-2 text-xs sm:text-sm font-semibold text-destructive">
            <Clock size={14} />
            <span>Urgent: Registration Closes on {deadline}</span>
          </div>

          <div className="mt-5 flex flex-col sm:flex-row gap-2.5">
            <button
              onClick={() => go('/apply')}
              className="flex-1 px-4 py-2.5 text-sm font-semibold rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm transition-colors"
            >
              Start Application
            </button>
            <button
              onClick={() => go('/programs')}
              className="flex-1 px-4 py-2.5 text-sm font-semibold rounded-lg border border-border bg-background text-foreground hover:bg-muted transition-colors"
            >
              Browse Programmes
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default WelcomePopup;
