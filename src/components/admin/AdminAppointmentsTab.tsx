import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { CalendarCheck, Search, Trash2, RefreshCw } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

type Appointment = {
  id: string;
  student_name: string;
  email: string;
  phone: string;
  purpose: string;
  preferred_date: string;
  preferred_time: string;
  notes: string | null;
  status: string;
  created_at: string;
};

const STATUSES = ['pending', 'confirmed', 'cancelled', 'completed'];

const STATUS_COLORS: Record<string, string> = {
  pending: 'bg-amber-50 text-amber-700 border-amber-200',
  confirmed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  cancelled: 'bg-red-50 text-red-700 border-red-200',
  completed: 'bg-slate-100 text-slate-700 border-slate-200',
};

export default function AdminAppointmentsTab() {
  const { toast } = useToast();
  const [rows, setRows] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<string>('all');

  const load = async () => {
    setLoading(true);
    const { data, error } = await (supabase
      .from('appointments') as any)
      .select('*')
      .order('created_at', { ascending: false });
    if (error) toast({ title: 'Failed to load', description: error.message, variant: 'destructive' });
    setRows((data as Appointment[]) || []);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const updateStatus = async (id: string, status: string) => {
    const { error } = await (supabase.from('appointments') as any).update({ status }).eq('id', id);
    if (error) return toast({ title: 'Update failed', description: error.message, variant: 'destructive' });
    setRows(rs => rs.map(r => r.id === id ? { ...r, status } : r));
    toast({ title: 'Status updated' });
  };

  const remove = async (id: string) => {
    if (!confirm('Delete this appointment?')) return;
    const { error } = await (supabase.from('appointments') as any).delete().eq('id', id);
    if (error) return toast({ title: 'Delete failed', description: error.message, variant: 'destructive' });
    setRows(rs => rs.filter(r => r.id !== id));
    toast({ title: 'Appointment deleted' });
  };

  const filtered = rows.filter(r => {
    if (filter !== 'all' && r.status !== filter) return false;
    if (search) {
      const s = search.toLowerCase();
      return r.student_name.toLowerCase().includes(s) ||
        r.email.toLowerCase().includes(s) ||
        r.phone.toLowerCase().includes(s) ||
        r.purpose.toLowerCase().includes(s);
    }
    return true;
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
          <CalendarCheck size={18} className="text-primary" /> Appointments ({rows.length})
        </h2>
        <Button size="sm" variant="outline" onClick={load}><RefreshCw size={14} className="mr-1" /> Refresh</Button>
      </div>

      <div className="flex flex-wrap gap-2 items-center">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Search name, email, phone, purpose" value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
        </div>
        <div className="flex gap-1 flex-wrap">
          {['all', ...STATUSES].map(s => (
            <button key={s} onClick={() => setFilter(s)}
              className={`px-3 py-1.5 text-xs rounded-md border ${filter === s ? 'bg-primary text-primary-foreground border-primary' : 'bg-card text-foreground border-border hover:bg-muted'}`}>
              {s.charAt(0).toUpperCase() + s.slice(1)}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-card border border-border rounded-xl overflow-x-auto">
        {loading ? (
          <p className="p-6 text-sm text-muted-foreground">Loading…</p>
        ) : filtered.length === 0 ? (
          <p className="p-6 text-sm text-muted-foreground">No appointments found.</p>
        ) : (
          <table className="w-full text-xs">
            <thead className="bg-muted/50 text-muted-foreground">
              <tr>
                <th className="text-left p-3">Student</th>
                <th className="text-left p-3">Contact</th>
                <th className="text-left p-3">Purpose</th>
                <th className="text-left p-3">Date / Time</th>
                <th className="text-left p-3">Status</th>
                <th className="text-left p-3">Submitted</th>
                <th className="text-right p-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(r => (
                <tr key={r.id} className="border-t border-border align-top">
                  <td className="p-3">
                    <div className="font-medium text-foreground">{r.student_name}</div>
                    {r.notes && <div className="text-[10px] text-muted-foreground mt-1 max-w-[180px]">{r.notes}</div>}
                  </td>
                  <td className="p-3">
                    <div>{r.email}</div>
                    <div className="text-muted-foreground">{r.phone}</div>
                  </td>
                  <td className="p-3">{r.purpose}</td>
                  <td className="p-3">
                    <div>{r.preferred_date}</div>
                    <div className="text-muted-foreground">{r.preferred_time}</div>
                  </td>
                  <td className="p-3">
                    <select value={r.status} onChange={e => updateStatus(r.id, e.target.value)}
                      className={`text-xs rounded-md border px-2 py-1 ${STATUS_COLORS[r.status] || ''}`}>
                      {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </td>
                  <td className="p-3 text-muted-foreground">{new Date(r.created_at).toLocaleString('en-GB')}</td>
                  <td className="p-3 text-right">
                    <Button size="sm" variant="ghost" onClick={() => remove(r.id)} className="text-red-600 hover:text-red-700">
                      <Trash2 size={14} />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
