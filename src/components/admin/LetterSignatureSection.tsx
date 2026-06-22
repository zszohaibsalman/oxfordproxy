import { QRCodeSVG } from 'qrcode.react';
import type { DbOfficer } from '@/hooks/useOfficers';

interface LetterSignatureSectionProps {
  officers: { name: string; designation: string; organization: string }[];
  dbOfficers: DbOfficer[];
  qrData: string;
  label?: string;
}

const LetterSignatureSection = ({ officers, dbOfficers, qrData, label = 'Sincerely Yours' }: LetterSignatureSectionProps) => {
  const getAssets = (name: string) => {
    const match = dbOfficers.find(d => d.name.toLowerCase().trim() === name.toLowerCase().trim());
    return { signature_url: match?.signature_url || null, stamp_url: match?.stamp_url || null };
  };

  const assetSize = 80;

  return (
    <div data-letter-signatures style={{ marginTop: '6px' }}>
      <p style={{ fontStyle: 'italic', fontSize: '10px', marginBottom: '4px', marginTop: 0 }}>{label}</p>

      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: '8px' }}>

        {/* LEFT: Officer names & designations */}
        <div style={{ flex: '1 1 35%', textAlign: 'left' }}>
          {officers.map((o, i) => (
            <div key={`info-${i}`} style={{ marginBottom: i < officers.length - 1 ? '12px' : '0' }}>
              <p style={{ fontWeight: 'bold', fontSize: '11px', margin: 0, lineHeight: 1.4, textTransform: 'uppercase', letterSpacing: '0.5px' }}>{o.name}</p>
              <p style={{ fontSize: '10px', margin: 0, lineHeight: 1.4, color: '#333', fontWeight: 600 }}>{o.designation}</p>
              <p style={{ fontSize: '9px', margin: 0, lineHeight: 1.4, color: '#444', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '0.3px' }}>OXFORD SKILLS CENTER OF TECHNOLOGY LTD</p>
            </div>
          ))}
        </div>

        {/* CENTER: Signatures & Stamps — always rendered, placeholder if no images */}
        <div style={{ flex: '1 1 35%', textAlign: 'center' }}>
          {officers.map((o, i) => {
            const assets = getAssets(o.name);
            const hasAssets = assets.signature_url || assets.stamp_url;
            return (
              <div
                key={`assets-${i}`}
                style={{
                  marginBottom: i < officers.length - 1 ? '10px' : '0',
                  display: 'flex',
                  alignItems: 'flex-end',
                  justifyContent: 'center',
                  minHeight: `${assetSize}px`,
                }}
              >
                {assets.signature_url && (
                  <img
                    src={assets.signature_url}
                    alt="Signature"
                    style={{
                      width: `${assetSize}px`,
                      height: `${assetSize}px`,
                      objectFit: 'contain',
                      marginRight: '-20px',
                      position: 'relative',
                      zIndex: 1,
                      transform: 'rotate(-8deg)',
                    }}
                  />
                )}
                {assets.stamp_url && (
                  <img
                    src={assets.stamp_url}
                    alt="Stamp"
                    style={{
                      width: `${assetSize}px`,
                      height: `${assetSize}px`,
                      objectFit: 'contain',
                      position: 'relative',
                      zIndex: 0,
                    }}
                  />
                )}
                {!hasAssets && (
                  /* Placeholder when no signature/stamp uploaded yet */
                  <div style={{ textAlign: 'center', width: '100%' }}>
                    <div style={{ display: 'inline-flex', gap: '12px', alignItems: 'flex-end', justifyContent: 'center' }}>
                      <div style={{ textAlign: 'center' }}>
                        <div style={{ width: '80px', height: '60px', border: '1px dashed #bbb', borderRadius: '4px', marginBottom: '2px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          <span style={{ fontSize: '7px', color: '#bbb', lineHeight: 1.2, textAlign: 'center' }}>Signature</span>
                        </div>
                      </div>
                      <div style={{ textAlign: 'center' }}>
                        <div style={{ width: '70px', height: '70px', border: '1px dashed #bbb', borderRadius: '50%', marginBottom: '2px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          <span style={{ fontSize: '7px', color: '#bbb', lineHeight: 1.2, textAlign: 'center' }}>Stamp</span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* RIGHT: QR Code */}
        <div style={{ flex: '0 0 auto', textAlign: 'center' }}>
          <QRCodeSVG value={qrData} size={70} level="M" />
          <p style={{ fontSize: '7px', marginTop: '3px', color: '#666', fontWeight: 'bold', letterSpacing: '0.5px' }}>SCAN TO VERIFY</p>
        </div>

      </div>
    </div>
  );
};

export default LetterSignatureSection;
