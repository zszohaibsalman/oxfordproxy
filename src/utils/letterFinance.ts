// Shared financial calculations used across all letter editors so that
// Programme Fee, Scholarship %, Initial Deposit and Installments stay
// mathematically linked everywhere.

export interface FinanceInput {
  /** Gross programme fee in GBP (string or number, symbols allowed) */
  totalFee: string | number;
  /** Scholarship percentage 0-100 */
  scholarshipPercent: string | number;
  /** Initial deposit in GBP */
  depositAmount: string | number;
  /** Number of installments for the remaining balance */
  installments: string | number;
}

export interface FinanceResult {
  gross: number;
  scholarshipPercent: number;
  scholarshipAmount: number;
  netPayable: number;
  deposit: number;
  balance: number;
  installments: number;
  perInstallment: number;
}

/** Parse a string/number that may contain £, commas, spaces. */
export const parseAmount = (v: string | number | undefined | null): number => {
  if (v === null || v === undefined) return 0;
  if (typeof v === 'number') return isFinite(v) ? v : 0;
  const cleaned = v.toString().replace(/[^0-9.\-]/g, '');
  const n = parseFloat(cleaned);
  return isFinite(n) ? n : 0;
};

/** Format a number as GBP (e.g. £14,000.00 or £14,000 if whole). */
export const formatGBP = (n: number, opts: { decimals?: boolean } = {}): string => {
  const decimals = opts.decimals ?? !Number.isInteger(n);
  return `£${n.toLocaleString('en-GB', {
    minimumFractionDigits: decimals ? 2 : 0,
    maximumFractionDigits: decimals ? 2 : 0,
  })}`;
};

export const computeFinance = (input: FinanceInput): FinanceResult => {
  const gross = Math.max(0, parseAmount(input.totalFee));
  const scholarshipPercent = Math.min(100, Math.max(0, parseAmount(input.scholarshipPercent)));
  const scholarshipAmount = +(gross * scholarshipPercent / 100).toFixed(2);
  const netPayable = +(gross - scholarshipAmount).toFixed(2);
  const deposit = Math.max(0, Math.min(netPayable, parseAmount(input.depositAmount)));
  const balance = +(netPayable - deposit).toFixed(2);
  const installments = Math.max(0, Math.floor(parseAmount(input.installments)));
  const perInstallment = installments > 0 ? +(balance / installments).toFixed(2) : 0;
  return {
    gross,
    scholarshipPercent,
    scholarshipAmount,
    netPayable,
    deposit,
    balance,
    installments,
    perInstallment,
  };
};

/** Human-readable installment summary, e.g. "6 × £1,500.00 = £9,000.00". */
export const formatInstallmentPlan = (f: FinanceResult): string => {
  if (f.installments <= 0 || f.balance <= 0) return 'Lump sum (no installments)';
  return `${f.installments} × ${formatGBP(f.perInstallment)} = ${formatGBP(f.balance)}`;
};
