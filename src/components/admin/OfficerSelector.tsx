import { Label } from '@/components/ui/label';
import { X } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { DbOfficer } from '@/hooks/useOfficers';

interface Officer {
  name: string;
  designation: string;
  organization: string;
}

interface OfficerSelectorProps {
  officers: Officer[];
  setOfficers: React.Dispatch<React.SetStateAction<Officer[]>>;
  dbOfficers: DbOfficer[];
}

const OfficerSelector = ({ officers, setOfficers, dbOfficers }: OfficerSelectorProps) => {
  const addFromDb = (id: string) => {
    const dbO = dbOfficers.find(d => d.id === id);
    if (!dbO || officers.some(o => o.name === dbO.name)) return;
    setOfficers(prev => [...prev, { name: dbO.name, designation: dbO.designation, organization: dbO.organization }]);
  };

  const removeOfficer = (index: number) => {
    setOfficers(prev => prev.filter((_, i) => i !== index));
  };

  const available = dbOfficers.filter(d => !officers.some(o => o.name === d.name));

  return (
    <div className="space-y-3">
      <p className="text-xs font-bold text-muted-foreground flex items-center gap-1">✍️ Officers / Signatories</p>

      {officers.map((o, i) => {
        const matched = dbOfficers.find(d => d.name.toLowerCase().trim() === o.name.toLowerCase().trim());
        return (
          <div key={i} className="flex items-center gap-2 border border-border rounded p-2 bg-card">
            <div className="flex items-center gap-2 flex-1 min-w-0">
              {matched?.signature_url && (
                <img src={matched.signature_url} alt="" className="h-6 object-contain opacity-60" />
              )}
              <div className="min-w-0">
                <p className="text-xs font-bold text-foreground truncate">{o.name}</p>
                <p className="text-[10px] text-muted-foreground truncate">{o.designation}</p>
              </div>
            </div>
            <button onClick={() => removeOfficer(i)} className="text-destructive hover:text-destructive/80 shrink-0">
              <X size={14} />
            </button>
          </div>
        );
      })}

      {available.length > 0 && (
        <div className="space-y-1">
          <Label className="text-[10px] uppercase font-bold text-muted-foreground">Add Officer</Label>
          <Select onValueChange={addFromDb} value="">
            <SelectTrigger className="h-8 text-xs">
              <SelectValue placeholder="Select an officer to add..." />
            </SelectTrigger>
            <SelectContent>
              {available.map(d => (
                <SelectItem key={d.id} value={d.id} className="text-xs">
                  <span className="font-medium">{d.name}</span>
                  <span className="text-muted-foreground ml-1">— {d.designation}</span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {dbOfficers.length === 0 && (
        <p className="text-[10px] text-muted-foreground italic">No officers configured. Add officers in Settings → Officers & Signatures.</p>
      )}
    </div>
  );
};

export default OfficerSelector;
