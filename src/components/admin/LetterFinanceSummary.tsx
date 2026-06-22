import { FinanceResult, formatGBP, formatInstallmentPlan } from '@/utils/letterFinance';

interface Props {
  finance: FinanceResult;
  /** Optional caption above the table */
  title?: string;
  /** Make text smaller for fee-slip style; default true */
  compact?: boolean;
}

const cell: React.CSSProperties = { border: '1px solid #ccc', padding: '3px 6px', verticalAlign: 'top', background: 'transparent' };
const head: React.CSSProperties = { ...cell, fontWeight: 'bold', background: 'rgba(243,244,246,0.35)' };

const LetterFinanceSummary = ({ finance, title, compact = true }: Props) => {
  const f = finance;
  const fs = compact ? '10px' : '11px';
  return (
    <div>
      {title && (
        <p style={{ fontWeight: 'bold', marginBottom: '3px', fontSize: fs, color: '#dc2626' }}>{title}</p>
      )}
      <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '8px', tableLayout: 'fixed', fontSize: fs }}>
        <colgroup><col style={{ width: '50%' }} /><col style={{ width: '50%' }} /></colgroup>
        <tbody>
          <tr>
            <td style={cell}><strong>First Year Programme Fee</strong></td>
            <td style={cell}>{formatGBP(f.gross)}</td>
          </tr>
          <tr>
            <td style={cell}><strong>Scholarship</strong> ({f.scholarshipPercent}%)</td>
            <td style={cell}>− {formatGBP(f.scholarshipAmount)}</td>
          </tr>
          <tr>
            <td style={head}>Net Payable</td>
            <td style={head}>{formatGBP(f.netPayable)}</td>
          </tr>
          <tr>
            <td style={cell}><strong>Initial Deposit</strong></td>
            <td style={cell}>− {formatGBP(f.deposit)}</td>
          </tr>
          <tr>
            <td style={head}>Remaining Balance</td>
            <td style={head}>{formatGBP(f.balance)}</td>
          </tr>
          <tr>
            <td style={cell}><strong>Installment Plan</strong></td>
            <td style={cell}>{formatInstallmentPlan(f)}</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
};

export default LetterFinanceSummary;
