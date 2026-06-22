interface PrintLetterArgs {
  sourceElement: HTMLElement;
  fileName: string;
}

export const sanitizePrintFileName = (fileName: string) =>
  fileName.replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim() || 'Student Letter';

const escapeHtml = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/**
 * Renders the letter as real HTML text inside a same-window preview iframe.
 * The user previews the document first, then clicks "Print / Save as PDF".
 * Because printing uses the browser's native print pipeline (not canvas or
 * screenshots), saved PDFs keep selectable/copyable text.
 *
 * The document title is set to the desired file name so the Save dialog is
 * pre-filled (e.g. "Zohaib Salman Conditional").
 */
export const downloadLetterPdf = async ({ sourceElement, fileName }: PrintLetterArgs) => {
  const safeFileName = sanitizePrintFileName(fileName);
  const escapedFileName = escapeHtml(safeFileName);

  // Clone the letter content. Keep watermark elements so they appear in the
  // printed/saved PDF (they are only stripped from the DB-stored copy used
  // for verification, which happens at save-time in each editor).
  const clone = sourceElement.cloneNode(true) as HTMLElement;
  const contentHtml = clone.innerHTML;
  const sourceClasses = sourceElement.className || '';
  // SVG with natively faint colors baked in (no opacity dependency).
  // Stroke colors are pre-lightened so print engines can't drop them for being
  // "too faint" via stroke-opacity — every line is rendered at full opacity 1.
  const secrecyPatternSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="210mm" height="297mm" viewBox="0 0 2100 2970" shape-rendering="geometricPrecision">
  <defs>
    <pattern id="fineGrid" width="72" height="72" patternUnits="userSpaceOnUse">
      <path d="M0 36H72M36 0V72" fill="none" stroke="#b8c6d6" stroke-width="1"/>
      <path d="M0 0L72 72M72 0L0 72" fill="none" stroke="#e0c4cc" stroke-width="1"/>
    </pattern>
    <pattern id="rings" width="260" height="260" patternUnits="userSpaceOnUse">
      <circle cx="130" cy="130" r="28" fill="none" stroke="#b8c6d6" stroke-width="1.5"/>
      <circle cx="130" cy="130" r="62" fill="none" stroke="#e0c4cc" stroke-width="1.5"/>
      <circle cx="130" cy="130" r="96" fill="none" stroke="#c8d2dc" stroke-width="1.5"/>
    </pattern>
    <pattern id="waves" width="420" height="180" patternUnits="userSpaceOnUse">
      <path d="M-40 45 C60 -15 150 105 250 45 S440 -15 520 45" fill="none" stroke="#b8c6d6" stroke-width="1.5"/>
      <path d="M-40 95 C60 35 150 155 250 95 S440 35 520 95" fill="none" stroke="#e0c4cc" stroke-width="1.5"/>
      <path d="M-40 145 C60 85 150 205 250 145 S440 85 520 145" fill="none" stroke="#c8d2dc" stroke-width="1.5"/>
    </pattern>
  </defs>
  <rect width="2100" height="2970" fill="#fdfcf5"/>
  <rect width="2100" height="2970" fill="url(#fineGrid)"/>
  <rect width="2100" height="2970" fill="url(#rings)"/>
  <rect width="2100" height="2970" fill="url(#waves)"/>
  <g fill="none" stroke="#d0d8e0" stroke-width="2.5">
    <circle cx="290" cy="430" r="220"/><circle cx="1810" cy="2450" r="260"/>
    <circle cx="1050" cy="1485" r="420"/><circle cx="1050" cy="1485" r="620"/>
  </g>
</svg>`;
  const secrecyPatternSrc = `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(secrecyPatternSvg)}`;
  const escapedSecrecyPatternSrc = escapeHtml(secrecyPatternSrc);

  // Pull global styles (Tailwind + app CSS) so the iframe renders identically.
  const headStyles = Array.from(
    document.querySelectorAll('style, link[rel="stylesheet"]')
  )
    .map(node => node.outerHTML)
    .join('\n');

  const printCss = `
    @page { size: A4; margin: 0 !important; }
    html, body, #root, .app-container, .letter-root, .security-paper, .border-wrapper-outer, .border-wrapper-middle, .border-wrapper-inner, .letter-safe-zone {
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
      color-adjust: exact !important;
      image-rendering: -webkit-optimize-contrast !important;
    }
    html, body, #root, .app-container {
      margin: 0 !important;
      padding: 0 !important;
      width: 100% !important;
      max-width: none !important;
      background: transparent !important;
    }
    html, body {
      min-width: 100% !important;
      height: 100% !important;
      overflow: hidden !important;
      color: #000;
      font-family: 'Times New Roman', serif;
      font-size: 9pt;
      line-height: 1.2;
    }
    /* Strict A4 outer wrapper — full bleed, no padding. Transparent so the
       physical image underneath shows through in PDFs. */
    .letter-root {
      box-sizing: border-box !important;
      width: 210mm !important;
      height: 297mm !important;
      max-height: 297mm !important;
      padding: 0 !important;
      margin: 0 !important;
      position: relative !important;
      z-index: 0 !important;
      isolation: isolate !important;
      overflow: hidden !important;
      page-break-inside: avoid;
      page-break-after: avoid;
      border-radius: 0 !important;
      box-shadow: none !important;
      border: 0 !important;
      display: block !important;
      background: transparent !important;
      background-color: transparent !important;
    }
    /* Neutralise the original .security-paper CSS background — PDF engines
       strip pseudo-element/background patterns. The physical img below
       replaces it reliably. */
    .security-paper, .letter-root, .safe-zone, .letter-safe-zone, .border-wrapper-outer, .border-wrapper-middle, .border-wrapper-inner, table, td {
      background: transparent !important;
      background-color: transparent !important;
      background-image: none !important;
    }
    .security-paper::before,
    .security-paper::after {
      display: none !important;
      content: none !important;
      background: none !important;
      border: 0 !important;
      box-shadow: none !important;
    }

    /* Dedicated physical image background — PDF-safe vector SVG with
       natively faint colors baked in. Opacity stays at 1 so print engines
       never drop it. */
    .hardcoded-print-bg {
      position: absolute !important;
      top: 0 !important;
      left: 0 !important;
      width: 100% !important;
      height: 100% !important;
      object-fit: cover !important;
      z-index: -10 !important;
      pointer-events: none !important;
      display: block !important;
      opacity: 1 !important;
      filter: none !important;
      -webkit-filter: none !important;
      mix-blend-mode: normal !important;
      isolation: isolate !important;
      margin: 0 !important;
      padding: 0 !important;
      border: 0 !important;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
      color-adjust: exact !important;
    }

    .border-wrapper-outer {
      position: relative !important;
      z-index: 2 !important;
      box-sizing: border-box;
      width: 100%;
      height: 100%;
      padding: 3px !important;
      border: 1px solid #1a237e !important;
      background: transparent !important;
      display: block !important;
    }
    .border-wrapper-middle {
      position: relative !important;
      box-sizing: border-box;
      width: 100%;
      height: 100%;
      padding: 3px !important;
      border: 1px dashed #1a237e !important;
      background: transparent !important;
      display: block !important;
    }
    .border-wrapper-inner {
      position: relative !important;
      box-sizing: border-box;
      width: 100%;
      height: 100%;
      padding: 10mm 15mm 50px 15mm !important;
      border: 3px double #1a237e !important;
      background: transparent !important;
      display: flex !important;
      flex-direction: column !important;
    }
    .border-wrapper-inner h1,
    .border-wrapper-inner h2,
    .border-wrapper-inner h3,
    .border-wrapper-inner h4 {
      margin-top: 6px !important;
      margin-bottom: 4px !important;
      line-height: 1.15 !important;
    }
    .border-wrapper-inner p,
    .border-wrapper-inner ul,
    .border-wrapper-inner ol,
    .border-wrapper-inner li {
      margin-bottom: 4px !important;
      line-height: 1.3 !important;
    }
    .border-wrapper-inner table td,
    .border-wrapper-inner table th {
      padding: 3px 6px !important;
    }
    .border-wrapper-inner table {
      margin-bottom: 8px !important;
    }
    /* Inner safe zone — holds text/tables/signatures only. */
    .letter-safe-zone {
      position: relative;
      z-index: 2 !important;
      box-sizing: border-box;
      width: 100%;
      height: 100%;
      padding: 0 !important;
      display: flex;
      flex-direction: column;
      background: transparent !important;
      background-color: transparent !important;
      border: 0 !important;
      outline: none !important;
      box-shadow: none !important;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    .letter-safe-zone::before { display: none !important; content: none !important; }
    .letter-safe-zone > *:not([data-letter-footer]):not([data-watermark]) {
      position: relative;
      z-index: 2;
    }

    /* Compress typography & spacing */
    h1, h2, h3, h4 { margin: 0 0 4px 0 !important; line-height: 1.15 !important; }
    p { margin: 0 0 4px 0 !important; }
    ol, ul { margin: 0 0 4px 0 !important; padding-left: 14px !important; }
    li { margin-bottom: 2px !important; }
    table { font-size: 8.5pt !important; border-collapse: collapse !important; margin-bottom: 4px !important; width: 100% !important; }
    table td, table th { padding: 2px 4px !important; line-height: 1.2 !important; }
    /* Crisp, high-contrast borders that survive print ink-saving */
    .letter-safe-zone table,
    .border-wrapper-inner table {
      border-collapse: collapse !important;
      width: 100% !important;
      background: transparent !important;
    }
    .letter-safe-zone th,
    .letter-safe-zone td,
    .border-wrapper-inner th,
    .border-wrapper-inner td {
      border: 1px solid #1a237e !important;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    .letter-safe-zone th,
    .border-wrapper-inner th {
      background-color: rgba(26, 35, 126, 0.05) !important;
      font-weight: bold !important;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    .mb-3, .mb-4 { margin-bottom: 4px !important; }
    .mt-3, .mt-4 { margin-top: 4px !important; }

    [data-letterhead-logo] img, .letterhead-logo img { max-height: 56px !important; width: auto !important; }
    [data-signature] img, .signature-img { max-height: 34px !important; width: auto !important; }
    [data-letter-signatures] {
      margin-top: 15px !important;
      margin-bottom: 40px !important;
      break-inside: avoid !important;
      page-break-inside: avoid !important;
    }
    [data-letter-signatures] > p:first-child {
      margin-bottom: 5px !important;
    }
    [data-letter-signatures] img {
      max-width: 95px !important;
      max-height: 95px !important;
      object-fit: contain !important;
    }
    [data-letter-signatures] img[alt="Signature"] {
      transform: scale(1.4) rotate(-8deg) !important;
      transform-origin: bottom left !important;
    }
    [data-letter-signatures] img[alt="Stamp"] {
      transform: scale(1.4) !important;
      transform-origin: bottom center !important;
    }
    [data-letter-signatures] > div {
      align-items: flex-end !important;
    }
    [data-letter-signatures] svg {
      width: 70px !important;
      height: 70px !important;
    }

    /* Navy footer: fixed to the print viewport so no parent padding/max-width can trap it */
    [data-letter-footer] {
      position: fixed !important;
      bottom: 0 !important;
      left: 0 !important;
      right: auto !important;
      width: 100vw !important;
      max-width: none !important;
      margin: 0 !important;
      padding: 8px 15mm !important;
      display: flex !important;
      align-items: center !important;
      justify-content: center !important;
      text-align: center !important;
      box-sizing: border-box !important;
      font-size: 8pt !important;
      line-height: 1.15 !important;
      border-radius: 0 !important;
      z-index: 10 !important;
    }
    [data-letter-footer] > * { margin: 0 !important; }

    img { max-width: 100%; }
    [data-watermark] {
      position: absolute !important;
      top: 0 !important; left: 0 !important;
      width: 100% !important; height: 100% !important;
      display: flex !important;
      align-items: center !important;
      justify-content: center !important;
      pointer-events: none !important;
      z-index: 1 !important;
      opacity: 0.07 !important;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    [data-watermark] img { width: 260px !important; height: 260px !important; object-fit: contain; }
    table, tr, td, th, p, div { page-break-inside: avoid; }

    @media print {
      html, body, #root, .app-container {
        margin: 0 !important;
        padding: 0 !important;
        width: 100% !important;
        max-width: none !important;
        background: transparent !important;
      }
      .security-paper { box-shadow: none !important; border-radius: 0 !important; }
      .letter-root { page-break-inside: avoid; page-break-after: avoid; }
      [data-letter-footer] {
        position: fixed !important;
        bottom: 0 !important;
        left: 0 !important;
        width: 100vw !important;
        margin: 0 !important;
      }
    }
  `;


  const html = `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<title>${escapedFileName}</title>
${headStyles}
<style>${printCss}</style>
</head>
<body>
<div class="letter-root ${sourceClasses}"><img src="${escapedSecrecyPatternSrc}" alt="" class="hardcoded-print-bg" /><div class="border-wrapper-outer"><div class="border-wrapper-middle"><div class="border-wrapper-inner"><div class="letter-safe-zone">${contentHtml}</div></div></div></div></div>
</body>
</html>`;

  document.querySelectorAll('[data-print-preview="true"]').forEach(el => el.remove());

  // Hidden iframe — print directly without showing a preview overlay.
  const iframe = document.createElement('iframe');
  iframe.setAttribute('data-print-preview', 'true');
  iframe.setAttribute('data-print-frame', 'true');
  iframe.title = `${safeFileName} PDF`;
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.style.opacity = '0';
  iframe.style.pointerEvents = 'none';
  document.body.appendChild(iframe);

  const doc = iframe.contentDocument || iframe.contentWindow?.document;
  if (!doc) {
    iframe.remove();
    return;
  }

  doc.open();
  doc.write(html);
  doc.close();

  const originalTitle = document.title;
  document.title = safeFileName;
  try { doc.title = safeFileName; } catch { /* ignore */ }

  const waitForImages = () => {
    const imgs = Array.from(doc.images || []);
    if (imgs.length === 0) return Promise.resolve();
    return Promise.all(
      imgs.map(img =>
        img.complete
          ? Promise.resolve()
          : new Promise<void>(res => {
              img.addEventListener('load', () => res());
              img.addEventListener('error', () => res());
            })
      )
    );
  };

  const cleanup = () => {
    document.title = originalTitle;
    setTimeout(() => iframe.remove(), 1000);
  };

  const triggerPrint = async () => {
    await waitForImages();
    await new Promise(r => setTimeout(r, 300));
    try { doc.title = safeFileName; } catch { /* ignore */ }
    document.title = safeFileName;
    const win = iframe.contentWindow;
    if (!win) { cleanup(); return; }
    win.addEventListener('afterprint', cleanup);
    win.focus();
    win.print();
  };

  triggerPrint();
};
