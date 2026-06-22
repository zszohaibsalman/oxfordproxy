// Pre-fill defaults for letters based on the application's program_type.
// Values mirror the Fee Structure (2026/27) shown on the Fees & Scholarships page.
// All values are editable in the letter editors — these are just starting points.

export interface ProgramDefaults {
  /** Per-year or per-course fee string as displayed (e.g. "£14,000 / year") */
  tuitionFee: string;
  /** Numeric value of single billing unit (year or total) in GBP, no symbol */
  tuitionFeeAmount: string;
  /** Course duration string (e.g. "4 Years") */
  courseLength: string;
  /** Total programme fee in GBP (numeric, no symbol). For per-year programmes
   *  this multiplies by the typical full-time duration. */
  totalFee: string;
  /** Friendly level label (e.g. "Bachelor's Degree") */
  level: string;
}

const TABLE: Record<string, ProgramDefaults> = {
  bachelor:    { tuitionFee: '£14,000 / year',  tuitionFeeAmount: '14000', courseLength: '4 Years',                                 totalFee: '56000', level: "Bachelor's Degree" },
  master:      { tuitionFee: '£9,000 / year',   tuitionFeeAmount: '9000',  courseLength: '2 Years',                                 totalFee: '18000', level: "Master's Degree" },
  phd:         { tuitionFee: '£8,000 / year',   tuitionFeeAmount: '8000',  courseLength: 'Full-Time: 3–4 Years | Part-Time: 6–7 Years', totalFee: '24000', level: 'Ph.D' },
  diploma:     { tuitionFee: '£6,000 / total',  tuitionFeeAmount: '6000',  courseLength: '6–12 Months',                             totalFee: '6000',  level: 'Diploma' },
  certificate: { tuitionFee: '£6,000 / total',  tuitionFeeAmount: '6000',  courseLength: '3–6 Months',                              totalFee: '6000',  level: 'Certificate' },
  training:    { tuitionFee: '£1,700 / total',  tuitionFeeAmount: '1700',  courseLength: '2–4 Weeks',                               totalFee: '1700',  level: 'Training' },
};

export const getProgramDefaults = (programType?: string | null): ProgramDefaults => {
  const key = (programType || 'bachelor').toString().trim().toLowerCase();
  return TABLE[key] || TABLE.bachelor;
};
