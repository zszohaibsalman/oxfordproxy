import { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import oxfordLogo from '@/assets/oxford-logo.png';
import SEOHead from '@/components/shared/SEOHead';
import CertificateMarkup from '@/components/agents/CertificateMarkup';
import { ShieldCheck, XCircle, Loader2, BadgeCheck } from 'lucide-react';

interface AgentRecord {
  id?: string;
  agent_code: string;
  contact_person: string;
  company_name: string;
  status?: string | null;
  match_type?: string | null;
}

const formatDatabaseDebugStatus = (error: any, context = 'Database Debug Status') => {
  const code = error?.code ? `${error.code}: ` : '';
  const message = error?.message || String(error || 'Unknown database error');
  const details = error?.details ? ` Details: ${error.details}` : '';
  const hint = error?.hint ? ` Hint: ${error.hint}` : '';
  return `${context}: ${code}${message}${details}${hint}`;
};

const stringifyDebug = (value: unknown) => {
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
};

const NAVY = '#0A1D37';
const GOLD = '#C5A059';
const IVORY = '#FDFDFB';

const VerifyAgentPage = () => {
  const params = useParams<{ agentId?: string; id?: string }>();
  const code = ((params.agentId || params.id) || '').trim().toUpperCase();
  const [loading, setLoading] = useState(true);
  const [agent, setAgent] = useState<AgentRecord | null>(null);
  const [debugError, setDebugError] = useState<string | null>(null);

  // Responsive scaling: shrink the 794px-wide certificate to fit the viewport.
  const wrapRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const compute = () => {
      const w = wrapRef.current?.clientWidth ?? window.innerWidth;
      const s = Math.min(1, w / 794);
      setScale(s);
    };
    compute();
    window.addEventListener('resize', compute);
    return () => window.removeEventListener('resize', compute);
  }, [agent]);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      setLoading(true);
      setAgent(null);
      setDebugError(null);
      if (!code) { setLoading(false); return; }
      try {
        const { data, error } = await (supabase as any).rpc('verify_agent_credential', {
          _credential: code,
        });

        if (cancelled) return;

        if (error) {
          console.log('Supabase RPC Error Details:', error.message);
          setDebugError(formatDatabaseDebugStatus(error, 'verify_agent_credential RPC Error'));
          return;
        }

        const row = Array.isArray(data) ? data[0] : data;
        if (row) {
          setAgent(row as AgentRecord);
          return;
        }

        setDebugError([
          'Database Debug Status: verify_agent_credential returned no matching rows.',
          `Scanned credential: ${code}`,
          `RPC data: ${stringifyDebug(data)}`,
        ].join('\n'));
      } catch (e: any) {

        if (!cancelled) setDebugError(formatDatabaseDebugStatus(e));
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    run();
    return () => { cancelled = true; };
  }, [code]);

  const isValid = !!agent;

  return (
    <div
      className="min-h-screen"
      style={{
        background: `radial-gradient(circle at 50% 0%, ${IVORY} 0%, #f1ece1 60%, #e9e3d2 100%)`,
        fontFamily: "'Inter', system-ui, sans-serif",
      }}
    >
      <SEOHead
        title={`Verify Partner ${code} | Oxford Skills Center`}
        description="Verify the authenticity of an Oxford Skills Center of Technology Authorised Recruitment Partner."
      />

      {/* Sticky high-trust verification banner */}
      {isValid && agent && (
        <div
          className="sticky top-0 z-40 w-full"
          style={{
            background: 'linear-gradient(90deg, #047857 0%, #10b981 100%)',
            boxShadow: '0 6px 18px rgba(4, 120, 87, 0.25)',
            color: '#ffffff',
          }}
        >
          <div className="max-w-3xl mx-auto px-4 py-3 flex items-center gap-3">
            <div
              className="flex items-center justify-center rounded-full shrink-0"
              style={{ width: 36, height: 36, background: 'rgba(255,255,255,0.2)' }}
            >
              <ShieldCheck size={20} color="#ffffff" strokeWidth={2.6} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[11px] sm:text-xs font-extrabold uppercase tracking-[0.18em] leading-tight">
                ✓ Officially Verified Security Credential
              </p>
              <p className="text-[10px] sm:text-[11px] opacity-90 leading-snug mt-0.5">
                This digital record matches the official physical credential issued by Oxford Skills Center of Technology Ltd.
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="max-w-3xl mx-auto px-4 py-6 sm:py-10">
        {/* Header */}
        <div className="flex flex-col items-center text-center mb-6">
          <img src={oxfordLogo} alt="OSCT" style={{ width: 64, height: 64, objectFit: 'contain' }} />
          <p className="mt-3 text-[11px] font-bold uppercase" style={{ color: NAVY, letterSpacing: '6px' }}>
            Oxford Skills Center of Technology
          </p>
          <p className="mt-1 text-[9px] uppercase" style={{ color: '#4A5468', letterSpacing: '4px', fontWeight: 500 }}>
            Official Partner Verification
          </p>
        </div>

        {loading && (
          <div className="flex flex-col items-center text-center py-16">
            <Loader2 className="animate-spin" size={36} style={{ color: NAVY }} />
            <p className="mt-4 text-sm" style={{ color: NAVY }}>
              Verifying credential <span className="font-mono font-bold">{code}</span>…
            </p>
          </div>
        )}

        {!loading && isValid && agent && (
          <>
            {/* Live visual certificate (scaled to fit the viewport) */}
            <div
              ref={wrapRef}
              className="w-full mx-auto rounded-xl overflow-hidden"
              style={{
                background: '#ffffff',
                border: `1px solid ${GOLD}55`,
                boxShadow: `0 20px 60px ${NAVY}22, 0 0 0 1px ${NAVY}11`,
              }}
            >
              <div
                style={{
                  width: '100%',
                  height: 1123 * scale,
                  overflow: 'hidden',
                  position: 'relative',
                }}
              >
                <div
                  style={{
                    transform: `scale(${scale})`,
                    transformOrigin: 'top left',
                    width: 794,
                    height: 1123,
                  }}
                >
                  <CertificateMarkup
                    app={agent}
                  />
                </div>
              </div>
            </div>

            <div
              className="mt-4 flex items-center justify-center gap-2 text-[11px] uppercase"
              style={{ color: '#047857', letterSpacing: '3px', fontWeight: 700 }}
            >
              <BadgeCheck size={14} />
              Active credential issued by OSCT Admissions Office
            </div>
          </>
        )}

        {!loading && !isValid && (
          <div
            className="rounded-2xl overflow-hidden"
            style={{
              background: '#ffffff',
              border: `1px solid ${GOLD}55`,
              boxShadow: `0 20px 60px ${NAVY}22, 0 0 0 1px ${NAVY}11`,
            }}
          >
            <div className="flex flex-col items-center text-center py-12 px-6">
              <div className="w-16 h-16 rounded-full flex items-center justify-center mb-4" style={{ background: '#fee2e2' }}>
                <XCircle size={40} color="#dc2626" strokeWidth={2.2} />
              </div>
              <p className="text-[10px] font-bold uppercase" style={{ letterSpacing: '5px', color: '#991b1b' }}>
                Verification Failed
              </p>
              <h1 className="mt-2 text-lg font-bold" style={{ color: '#7f1d1d' }}>
                Invalid Credential ID
              </h1>
              <p className="mt-2 text-sm max-w-sm" style={{ color: '#4A5468' }}>
                The credential <span className="font-mono font-semibold">{code || '—'}</span> could not be verified as an
                official partner of Oxford Skills Center of Technology Ltd.
              </p>
              <p className="mt-3 text-[11px]" style={{ color: '#6b7280' }}>
                If you believe this is an error, contact{' '}
                <a href="mailto:admissions@oxfordskillscenter.co.uk" className="underline" style={{ color: NAVY }}>
                  admissions@oxfordskillscenter.co.uk
                </a>
                .
              </p>
              {debugError && (
                <div
                  className="mt-5 w-full text-left p-3 rounded-md font-mono text-[11px] break-all"
                  style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#991b1b' }}
                >
                  {debugError}
                </div>
              )}
            </div>
          </div>
        )}

        <div className="mt-8 text-center">
          <p className="text-[10px] uppercase" style={{ color: '#6b7280', letterSpacing: '3px' }}>
            oxfordskillscenter.co.uk · Secure Verification System
          </p>
        </div>
      </div>
    </div>
  );
};

export default VerifyAgentPage;
