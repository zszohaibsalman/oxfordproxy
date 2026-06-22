// Shared secrecy-pattern SVG + base document CSS used by both the print
// pipeline (printLetter.ts) and the on-screen verification page so they
// render the letter identically (1:1 pixel parity, minus print-only rules).
import type { CSSProperties } from 'react';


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

export const SECRECY_PATTERN_SRC = `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(secrecyPatternSvg)}`;

// Shared tamper-evident background overlay. Use as an absolutely-positioned
// div inside a `position: relative` container so it sits BEHIND the document
// content. Opacity is intentionally tiny (~4%) for printer-friendly output
// and full html2canvas / html2pdf support (uses inline-encoded SVG data URI).
export const SECRECY_OVERLAY_STYLE: CSSProperties = {
  position: 'absolute',
  inset: 0,
  backgroundImage: `url("${SECRECY_PATTERN_SRC}")`,
  backgroundSize: '420px 420px',
  backgroundRepeat: 'repeat',
  opacity: 0.05,
  pointerEvents: 'none',
  zIndex: 0,
};

// A4 dimensions used by the on-screen renderer (96 DPI equivalent of 210×297 mm)
export const A4_WIDTH_PX = 794;
export const A4_HEIGHT_PX = 1123;
