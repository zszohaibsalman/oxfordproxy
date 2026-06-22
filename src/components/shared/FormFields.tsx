import { COUNTRIES, NATIONALITIES } from '@/data/countries';

interface DOBInputProps {
  value: string; // ISO yyyy-mm-dd
  onChange: (val: string) => void;
  className?: string;
}

/** Date of Birth input — unified native date picker, type to enter or click to open calendar. */
export function DateOfBirthInput({ value, onChange, className = '' }: DOBInputProps) {

  return (
    <input
      type="date"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={`w-full ${className}`}
      placeholder="DD/MM/YYYY"
      aria-label="Date of birth"
    />
  );
}

interface SelectProps {
  name: string;
  value: string;
  onChange: (e: any) => void;
  className?: string;
  required?: boolean;
}

export function CountrySelect({ name, value, onChange, className = '', required }: SelectProps) {
  return (
    <select name={name} value={value} onChange={onChange} className={className} required={required}>
      <option value="">Select country…</option>
      {COUNTRIES.map((c) => <option key={c} value={c}>{c}</option>)}
    </select>
  );
}

export function NationalitySelect({ name, value, onChange, className = '', required }: SelectProps) {
  return (
    <select name={name} value={value} onChange={onChange} className={className} required={required}>
      <option value="">Select nationality…</option>
      {NATIONALITIES.map((n) => <option key={n} value={n}>{n}</option>)}
    </select>
  );
}
