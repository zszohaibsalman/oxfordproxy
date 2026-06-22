import { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import oxfordLogo from '@/assets/oxford-logo.png';
import SEOHead from '@/components/shared/SEOHead';
import { SECRECY_PATTERN_SRC, A4_WIDTH_PX, A4_HEIGHT_PX } from '@/utils/letterDocument';

// Base CSS mirroring printLetter.ts so the verification page looks 1:1 with
// the printed PDF. Print-only @media print rules are intentionally omitted.
const documentCss = `
  .verify-letter-root, .verify-letter-root * { box-sizing: border-box; }
  .verify-letter-root {
    width: ${A4_WIDTH_PX}px;
    height: ${A4_HEIGHT_PX}px;
    position: relative;
    overflow: hidden;
    background: transparent;
    font-family: 'Times New Roman', serif;
    color: #000;
    font-size: 9pt;
    line-height: 1.2;
    isolation: isolate;
  }
  .verify-letter-root .hardcoded-print-bg {
    position: absolute !important;
    top: 0 !important;
    left: 0 !important;
    width: 100% !important;
    height: 100% !important;
    object-fit: cover !important;
    z-index: -10 !important;
    opacity: 1 !important;
    pointer-events: none !important;
    display: block !important;
  }
  .verify-letter-root .border-wrapper-outer {
    position: relative;
    z-index: 2;
    width: 100%;
    height: 100%;
    padding: 3px;
    border: 1px solid #1a237e;
    background: transparent;
  }
  .verify-letter-root .border-wrapper-middle {
    position: relative;
    width: 100%;
    height: 100%;
    padding: 3px;
    border: 1px dashed #1a237e;
    background: transparent;
  }
  .verify-letter-root .border-wrapper-inner {
    position: relative;
    width: 100%;
    height: 100%;
    padding: 10mm 15mm 50px 15mm;
    border: 3px double #1a237e;
    background: transparent;
    display: flex;
    flex-direction: column;
  }
  .verify-letter-root .letter-safe-zone {
    position: relative;
    z-index: 2;
    width: 100%;
    height: 100%;
    display: flex;
    flex-direction: column;
  }
  .verify-letter-root h1, .verify-letter-root h2, .verify-letter-root h3, .verify-letter-root h4 {
    margin: 0 0 4px 0; line-height: 1.15;
  }
  .verify-letter-root p { margin: 0 0 4px 0; }
  .verify-letter-root ol, .verify-letter-root ul { margin: 0 0 4px 0; padding-left: 14px; }
  .verify-letter-root li { margin-bottom: 2px; }
  .verify-letter-root table {
    table-layout: fixed; width: 100%;
    font-size: 8.5pt; border-collapse: collapse; margin-bottom: 4px;
  }
  .verify-letter-root table td, .verify-letter-root table th {
    padding: 2px 4px; line-height: 1.2;
    overflow-wrap: break-word; word-break: break-word;
  }
  .verify-letter-root table .w-28 { width: 112px !important; }
  .verify-letter-root [data-letterhead-logo] img, .verify-letter-root .letterhead-logo img {
    max-height: 56px !important; width: auto !important;
  }
  .verify-letter-root [data-signature] img, .verify-letter-root .signature-img {
    max-height: 34px !important; width: auto !important;
  }
  .verify-letter-root [data-letter-signatures] {
    margin-top: 15px !important;
    margin-bottom: 40px !important;
  }
  .verify-letter-root [data-letter-signatures] > p:first-child { margin-bottom: 5px !important; }
  .verify-letter-root [data-letter-signatures] img {
    max-width: 95px !important; max-height: 95px !important; object-fit: contain !important;
  }
  .verify-letter-root [data-letter-signatures] img[alt="Signature"] {
    transform: scale(1.4) rotate(-8deg) !important; transform-origin: bottom left !important;
  }
  .verify-letter-root [data-letter-signatures] img[alt="Stamp"] {
    transform: scale(1.4) !important; transform-origin: bottom center !important;
  }
  .verify-letter-root [data-letter-signatures] > div { align-items: flex-end !important; }
  .verify-letter-root [data-letter-signatures] svg { width: 70px !important; height: 70px !important; }
  .verify-letter-root [data-letter-footer] {
    position: absolute !important;
    bottom: 0 !important; left: 0 !important; right: 0 !important;
    width: 100% !important;
    margin: 0 !important;
    padding: 8px 15mm !important;
    display: flex !important;
    align-items: center !important;
    justify-content: center !important;
    text-align: center !important;
    font-size: 8pt !important;
    line-height: 1.15 !important;
    border-radius: 0 !important;
    z-index: 10 !important;
  }
  .verify-letter-root [data-letter-footer] > * { margin: 0 !important; }
  .verify-letter-root [data-watermark],
  .verify-letter-root .verify-watermark {
    position: absolute !important;
    top: 0 !important; left: 0 !important;
    width: 100% !important; height: 100% !important;
    display: flex !important;
    align-items: center !important;
    justify-content: center !important;
    pointer-events: none !important;
    z-index: 0 !important;
    opacity: 0.08 !important;
  }
  .verify-letter-root [data-watermark] img,
  .verify-letter-root .verify-watermark img {
    width: 340px !important; height: 340px !important; object-fit: contain !important;
  }
  .verify-letter-root .border-wrapper-inner { position: relative; }
  .verify-letter-root .letter-safe-zone { position: relative; z-index: 2; background: transparent !important; }
  .verify-letter-root .letter-safe-zone > * { position: relative; z-index: 2; }
  .verify-letter-root img { max-width: 100%; }
  /* Neutralise the original .security-paper CSS — physical img provides the bg */
  .verify-letter-root .security-paper { background: transparent !important; box-shadow: none !important; }
  .verify-letter-root .security-paper::before,
  .verify-letter-root .security-paper::after { display: none !important; content: none !important; }
`;

const VerifyLetterPage = () => {
  const { id } = useParams<{ id: string }>();
  const [letter, setLetter] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [scale, setScale] = useState(1);

  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fetchLetter = async () => {
      if (!id) { setError('No verification ID provided.'); setLoading(false); return; }
      const { data, error: err } = await supabase
        .from('generated_letters')
        .select('*')
        .eq('id', id)
        .maybeSingle();
      if (err || !data) {
        setError('Document not found or invalid verification code.');
      } else {
        const div = document.createElement('div');
        div.innerHTML = data.letter_html || '';
        setLetter({ ...data, letter_html: div.innerHTML });
      }
      setLoading(false);
    };
    fetchLetter();
  }, [id]);

  useEffect(() => {
    if (!letter) return;
    const compute = () => {
      if (!wrapRef.current) return;
      const available = wrapRef.current.clientWidth;
      setScale(Math.min(1, available / A4_WIDTH_PX));
    };
    compute();
    window.addEventListener('resize', compute);
    return () => window.removeEventListener('resize', compute);
  }, [letter]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <SEOHead title="Document Verification" description="Verify the authenticity of a document or letter issued by Oxford Skills Center of Technology." />
        <div className="text-center">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#1a3a5c] mx-auto mb-4" />
          <p className="text-sm text-gray-500">Verifying document...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
        <div className="text-center max-w-sm w-full p-8 bg-white rounded-lg shadow-md">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-red-600 text-2xl font-bold">✕</span>
          </div>
          <h1 className="text-lg font-bold text-gray-900 mb-2">Verification Failed</h1>
          <p className="text-sm text-gray-500">{error}</p>
        </div>
      </div>
    );
  }

  const scaledWidth = Math.round(A4_WIDTH_PX * scale);
  const scaledHeight = Math.round(A4_HEIGHT_PX * scale);

  return (
    <div className="verification-page-container min-h-screen bg-gray-100 py-6 px-3">
      <style>{documentCss}</style>

      {/* Verification Banner */}
      <div className="max-w-[794px] mx-auto mb-4">
        <div className="bg-green-50 border border-green-200 rounded-lg p-4 flex items-start gap-3">
          <div className="w-9 h-9 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
            <span className="text-green-600 text-lg font-bold">✓</span>
          </div>
          <div className="min-w-0">
            <p className="font-bold text-green-800 text-sm">Document Verified</p>
            <p className="text-xs text-green-700 mt-1 leading-relaxed">
              This is an authentic document issued by Oxford Skills Center of Technology LTD.
            </p>
            <div className="flex flex-wrap gap-x-3 gap-y-1 mt-1 text-xs text-green-700">
              <span><span className="font-semibold">Type:</span> {letter.letter_type}</span>
              <span><span className="font-semibold">Applicant:</span> {letter.applicant_name}</span>
              <span><span className="font-semibold">Issued:</span> {new Date(letter.created_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</span>
            </div>
          </div>
        </div>
      </div>

      {/* A4 letter — scaled to fit screen width on mobile */}
      <div ref={wrapRef} className="max-w-[794px] mx-auto">
        <div
          className="bg-white shadow-lg rounded-lg overflow-hidden mx-auto"
          style={{ width: `${scaledWidth}px`, height: `${scaledHeight}px` }}
        >
          <div
            className="verify-letter-root"
            style={{ transform: `scale(${scale})`, transformOrigin: 'top left' }}
          >
            <img src={SECRECY_PATTERN_SRC} alt="" className="hardcoded-print-bg" />
            <div className="border-wrapper-outer">
              <div className="border-wrapper-middle">
                <div className="border-wrapper-inner">
                  <div className="verify-watermark" aria-hidden="true">
                    <img src={oxfordLogo} alt="" />
                  </div>
                  <div
                    className="letter-safe-zone"
                    dangerouslySetInnerHTML={{ __html: letter.letter_html }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="max-w-[794px] mx-auto mt-4 text-center">
        <p className="text-[10px] text-gray-400">
          Verified at {window.location.origin} &bull; Oxford Skills Center of Technology LTD
        </p>
      </div>
    </div>
  );
};

export default VerifyLetterPage;
