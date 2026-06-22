import oxfordLogo from '@/assets/oxford-logo.png';
import { QRCodeCanvas } from 'qrcode.react';
import { SECRECY_OVERLAY_STYLE } from '@/utils/letterDocument';

interface CertificateMarkupProps {
  app: any;
  /** Optional explicit issue date (e.g. agreement_signed_at). Defaults to today. */
  issueDateOverride?: string | Date | null;
}

const CertificateMarkup = ({ app, issueDateOverride }: CertificateMarkupProps) => {
  const dateSource = issueDateOverride
    ? new Date(issueDateOverride)
    : new Date();
  const issueDate = dateSource.toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' });

  // Premium design tokens
  const NAVY = '#0A1D37';
  const GOLD = '#C5A059';
  const GOLD_DEEP = '#B38F43';
  const IVORY = '#FAF8F5';
  const MUTED = '#4A5468';
  const SERIF = "'Playfair Display', Georgia, 'Times New Roman', serif";
  const DISPLAY = "'Cinzel', 'Playfair Display', Georgia, serif";
  const SANS = "'Inter', 'Montserrat', -apple-system, BlinkMacSystemFont, sans-serif";

  const GUILLOCHE_SVG = `<svg xmlns='http://www.w3.org/2000/svg' width='40' height='40' viewBox='0 0 40 40'>`
    + `<g fill='none' stroke='%23E5D3B3' stroke-width='0.6' opacity='0.28'>`
    + `<path d='M0 10 Q10 5 20 10 T40 10'/>`
    + `<path d='M0 30 Q10 25 20 30 T40 30'/>`
    + `<path d='M10 0 Q5 10 10 20 T10 40'/>`
    + `<path d='M30 0 Q25 10 30 20 T30 40'/>`
    + `</g>`
    + `<g fill='%23D1D9E6' opacity='0.35'>`
    + `<circle cx='0' cy='0' r='0.7'/><circle cx='20' cy='20' r='0.7'/>`
    + `<circle cx='40' cy='0' r='0.7'/><circle cx='0' cy='40' r='0.7'/><circle cx='40' cy='40' r='0.7'/>`
    + `</g></svg>`;
  const GUILLOCHE_BG = `url("data:image/svg+xml;utf8,${GUILLOCHE_SVG}")`;

  return (
    <div
      style={{
        width: '794px',
        height: '1123px',
        position: 'relative',
        backgroundColor: IVORY,
        backgroundImage: GUILLOCHE_BG,
        backgroundRepeat: 'repeat',
        backgroundSize: '40px 40px',
        color: NAVY,
        fontFamily: SANS,
        overflow: 'hidden',
        boxSizing: 'border-box',
        padding: '56px',
      }}
    >
      <div style={{ ...SECRECY_OVERLAY_STYLE, opacity: 0.025, zIndex: 0 }} aria-hidden="true" />

      <div style={{ position: 'absolute', inset: '22px', border: `4px solid ${NAVY}`, pointerEvents: 'none', zIndex: 1 }} />
      <div style={{ position: 'absolute', inset: '34px', border: `1px solid ${GOLD}`, pointerEvents: 'none', zIndex: 1 }} />
      <div style={{ position: 'absolute', inset: '40px', border: `0.5px solid ${GOLD}55`, pointerEvents: 'none', zIndex: 1 }} />

      {(['tl','tr','bl','br'] as const).map(c => {
        const top = c.startsWith('t');
        const left = c.endsWith('l');
        return (
          <div key={c} style={{
            position: 'absolute',
            width: '54px', height: '54px',
            top: top ? '34px' : 'auto',
            bottom: top ? 'auto' : '34px',
            left: left ? '34px' : 'auto',
            right: left ? 'auto' : '34px',
            borderTop: top ? `2px solid ${GOLD}` : 'none',
            borderBottom: top ? 'none' : `2px solid ${GOLD}`,
            borderLeft: left ? `2px solid ${GOLD}` : 'none',
            borderRight: left ? 'none' : `2px solid ${GOLD}`,
            zIndex: 2,
            pointerEvents: 'none',
          }}>
            <div style={{
              position: 'absolute',
              width: '8px', height: '8px',
              top: top ? '-5px' : 'auto',
              bottom: top ? 'auto' : '-5px',
              left: left ? '-5px' : 'auto',
              right: left ? 'auto' : '-5px',
              background: GOLD,
              transform: 'rotate(45deg)',
            }} />
          </div>
        );
      })}

      <div style={{
        position: 'absolute', top: '50%', left: '50%',
        transform: 'translate(-50%, -50%)',
        width: '520px', height: '520px',
        borderRadius: '50%',
        border: `2px solid ${GOLD}55`,
        boxShadow: `inset 0 0 0 14px ${GOLD}22`,
        pointerEvents: 'none',
        zIndex: 0,
      }} />
      <img
        src={oxfordLogo}
        alt=""
        aria-hidden="true"
        crossOrigin="anonymous"
        style={{
          position: 'absolute', top: '50%', left: '50%',
          transform: 'translate(-50%, -50%)',
          width: '460px', height: '460px',
          objectFit: 'contain',
          opacity: 0.1,
          filter: 'sepia(1) saturate(3) hue-rotate(5deg) brightness(0.9)',
          pointerEvents: 'none',
          zIndex: 0,
        }}
      />

      <div style={{ position: 'relative', zIndex: 10, opacity: 1, width: '100%', height: '100%' }}>
        <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', marginTop: '28px', opacity: 1 }}>
          <img
            src={oxfordLogo}
            alt="Oxford Skills Center"
            crossOrigin="anonymous"
            style={{ width: '108px', height: '108px', objectFit: 'contain', marginBottom: '18px' }}
          />
          <p style={{ fontFamily: SANS, fontSize: '13px', letterSpacing: '8px', color: NAVY, fontWeight: 800, margin: '0 0 6px 0', textTransform: 'uppercase', textAlign: 'center' }}>
            Oxford Skills Center of Technology
          </p>
          <p style={{ fontFamily: SANS, fontSize: '9.5px', letterSpacing: '5px', color: MUTED, margin: 0, textTransform: 'uppercase', textAlign: 'center', fontWeight: 500 }}>
            United Kingdom · Established Excellence
          </p>
        </div>

        <div style={{ position: 'relative', textAlign: 'center', marginTop: '36px', opacity: 1 }}>
          <p style={{ fontFamily: SANS, fontSize: '12px', letterSpacing: '12px', color: NAVY, margin: '0 0 12px 0', textTransform: 'uppercase', fontWeight: 600 }}>
            Certificate of
          </p>
          <h1 style={{
            fontFamily: DISPLAY,
            fontSize: '60px',
            fontWeight: 800,
            color: GOLD_DEEP,
            margin: 0,
            letterSpacing: '5px',
            textTransform: 'uppercase',
            lineHeight: 1.05,
          }}>
            Official Partnership
          </h1>
          <div style={{
            margin: '18px auto 0',
            width: '220px', height: '2px',
            background: `linear-gradient(90deg, transparent, ${GOLD}, transparent)`,
          }} />
        </div>

        <div style={{ position: 'relative', textAlign: 'center', marginTop: '34px', padding: '0 66px', opacity: 1 }}>
          <p style={{ fontFamily: SANS, fontSize: '12px', color: NAVY, margin: '0 0 14px 0', letterSpacing: '3px', textTransform: 'uppercase', fontWeight: 500 }}>
            This certifies that
          </p>
          <h2 style={{
            fontFamily: SERIF,
            fontSize: '40px',
            fontWeight: 700,
            color: NAVY,
            margin: '0 0 10px 0',
            fontStyle: 'italic',
            letterSpacing: '0.5px',
            lineHeight: 1.1,
          }}>{app?.contact_person || '—'}</h2>
          <p style={{ fontFamily: SANS, fontSize: '11.5px', color: NAVY, margin: '14px 0 16px 0', letterSpacing: '4px', textTransform: 'uppercase', fontWeight: 500 }}>
            on behalf of
          </p>
          <h3 style={{
            fontFamily: SERIF,
            fontSize: '26px',
            fontWeight: 700,
            color: NAVY,
            margin: '0 0 24px 0',
            letterSpacing: '2px',
            textTransform: 'uppercase',
            fontStyle: 'italic',
          }}>{app?.company_name || '—'}</h3>
          <p style={{ fontFamily: SANS, fontSize: '13px', lineHeight: 1.8, color: NAVY, margin: 0, fontWeight: 400 }}>
            is hereby appointed as an <strong style={{ color: NAVY, fontWeight: 700 }}>Authorised Recruitment Partner</strong> of
            Oxford Skills Center of Technology Ltd, with full rights and responsibilities as set forth in the
            executed Letter of Agreement.
          </p>
        </div>

        <div style={{
          position: 'relative',
          margin: '40px auto 48px',
          width: '440px',
          padding: '18px 24px',
          background: `linear-gradient(135deg, ${GOLD} 0%, ${GOLD_DEEP} 100%)`,
          color: NAVY,
          textAlign: 'center',
          borderRadius: '4px',
          border: `1px solid ${NAVY}`,
          boxShadow: `0 6px 18px ${NAVY}22, inset 0 0 0 1px rgba(255,244,216,0.7)`,
          opacity: 1,
        }}>
          <p style={{ fontFamily: SANS, fontSize: '10px', letterSpacing: '6px', margin: '0 0 6px 0', fontWeight: 700, textTransform: 'uppercase', color: NAVY }}>
            Official Agent Identification
          </p>
          <p style={{
            fontSize: '30px',
            fontWeight: 900,
            letterSpacing: '5px',
            margin: 0,
            fontFamily: '"JetBrains Mono", "Courier New", monospace',
            color: NAVY,
          }}>{app?.agent_code || '—'}</p>
        </div>

        <div style={{
          position: 'absolute', bottom: '58px', left: '36px', right: '36px',
          display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end',
          zIndex: 10, opacity: 1,
        }}>
          <div style={{ textAlign: 'left', flex: '0 0 auto' }}>
            <div style={{ borderTop: `1px solid ${GOLD}`, paddingTop: '8px', width: '190px' }}>
              <p style={{ fontFamily: SERIF, fontSize: '13px', color: NAVY, fontWeight: 700, margin: 0, letterSpacing: '0.5px', fontStyle: 'italic' }}>
                {issueDate}
              </p>
              <p style={{ fontFamily: SANS, fontSize: '9px', color: NAVY, margin: '4px 0 0 0', letterSpacing: '3px', textTransform: 'uppercase', fontWeight: 600 }}>
                Date of Issue
              </p>
            </div>
          </div>

          <div style={{
            textAlign: 'center',
            flex: '0 0 auto',
            width: '112px',
            zIndex: 20,
            background: '#ffffff',
            padding: '8px',
            border: `1px solid ${GOLD}`,
            borderRadius: '4px',
            boxSizing: 'border-box',
            overflow: 'hidden',
            opacity: 1,
            boxShadow: `0 2px 8px ${NAVY}1a`,
          }}>
            <QRCodeCanvas
              value={`${typeof window !== 'undefined' ? window.location.origin : 'https://www.oxfordskillscenter.co.uk'}/#/verify/${app?.agent_code || 'pending'}`}
              size={84}
              fgColor={NAVY}
              bgColor="#ffffff"
              level="H"
              includeMargin={false}
              imageSettings={{
                src: oxfordLogo,
                height: 20,
                width: 20,
                excavate: true,
              }}
              style={{ width: '84px', height: '84px', display: 'block', margin: '0 auto', opacity: 1 }}
            />
            <p style={{ fontFamily: SANS, fontSize: '7.5px', color: NAVY, margin: '5px 0 0 0', letterSpacing: '2.5px', textTransform: 'uppercase', fontWeight: 700 }}>
              Scan to Verify
            </p>
          </div>

          <div className="flex flex-col items-center justify-end w-52 text-center mt-4" style={{ flex: '0 0 auto' }}>
            <img
              src="/signature.png"
              className="w-44 h-20 object-contain -mb-4"
              style={{ transform: 'rotate(-2deg)' }}
            />
            <div className="w-full border-t border-gray-400 my-1"></div>
            <p className="font-bold text-xs text-slate-800 tracking-wide" style={{ margin: 0 }}>
              OSCT Admissions Office
            </p>
            <p className="text-[9px] text-gray-400 uppercase tracking-wider mt-0.5" style={{ marginBottom: 0 }}>
              Authorising Signature
            </p>
          </div>
        </div>

        <div style={{
          position: 'absolute', bottom: '32px', left: 0, right: 0,
          textAlign: 'center', fontSize: '8.5px', color: MUTED, letterSpacing: '5px', textTransform: 'uppercase',
          zIndex: 10, opacity: 1, fontFamily: SANS, fontWeight: 600,
        }}>
          oxfordskillscenter.co.uk · Verify ID: {app?.agent_code || ''}
        </div>
      </div>
    </div>
  );
};

export default CertificateMarkup;
