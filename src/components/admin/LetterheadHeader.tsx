import oxfordLogo from '@/assets/oxford-logo.png';

const LetterheadHeader = () => {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', paddingBottom: '10px', borderBottom: '2px solid #1a3a5c' }}>
      <div style={{ flex: 1 }}>
        <h1 style={{ fontSize: '20px', fontWeight: 'bold', color: '#1a3a5c', margin: 0, lineHeight: 1.1, fontFamily: "'Times New Roman', serif" }}>
          OXFORD SKILLS CENTER
        </h1>
        <p style={{ fontSize: '13px', fontWeight: 'bold', color: '#1a3a5c', margin: 0, lineHeight: 1.2, fontFamily: "'Times New Roman', serif" }}>
          OF TECHNOLOGY LTD
        </p>
        <p style={{ fontSize: '10px', color: '#555', margin: '2px 0 0 0', lineHeight: 1.4 }}>
          ✉ admissions@oxfordskillscenter.co.uk
        </p>
        <p style={{ fontSize: '10px', color: '#555', margin: 0, lineHeight: 1.4 }}>
          🌐 www.oxfordskillscenter.co.uk
        </p>
        <p style={{ fontSize: '10px', color: '#555', margin: 0, lineHeight: 1.4 }}>
          📞 +44 7782 274482
        </p>
      </div>
      <img 
        src={oxfordLogo} 
        alt="Oxford Skills Center Logo" 
        style={{ width: '75px', height: '75px', objectFit: 'contain', flexShrink: 0 }} 
      />
    </div>
  );
};

export const getLetterheadHTML = (logoSrc: string) => `
  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;padding-bottom:10px;border-bottom:2px solid #1a3a5c;">
    <div style="flex:1;">
      <h1 style="font-size:20px;font-weight:bold;color:#1a3a5c;margin:0;line-height:1.1;font-family:'Times New Roman',serif;">OXFORD SKILLS CENTER</h1>
      <p style="font-size:13px;font-weight:bold;color:#1a3a5c;margin:0;line-height:1.2;font-family:'Times New Roman',serif;">OF TECHNOLOGY LTD</p>
      <p style="font-size:10px;color:#555;margin:2px 0 0 0;line-height:1.4;">✉ admissions@oxfordskillscenter.co.uk</p>
      <p style="font-size:10px;color:#555;margin:0;line-height:1.4;">🌐 www.oxfordskillscenter.co.uk</p>
      <p style="font-size:10px;color:#555;margin:0;line-height:1.4;">📞 +44 7782 274482</p>
    </div>
    <img src="${logoSrc}" alt="Logo" style="width:75px;height:75px;object-fit:contain;flex-shrink:0;" />
  </div>
`;

export default LetterheadHeader;
