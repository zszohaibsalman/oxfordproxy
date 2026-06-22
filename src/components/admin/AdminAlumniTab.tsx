import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { GraduationCap, Search, Users, Briefcase, Globe, Linkedin, CheckCircle, Clock, Mail } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { exportToCsv, fmtDate } from '@/utils/exportCsv';

type AlumniReg = {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  graduation_year: string;
  course_studied: string;
  current_role: string;
  current_company: string;
  country: string;
  linkedin_url: string;
  willing_to_mentor: boolean;
  share_story: string;
  status: string;
  created_at: string;
};

const STATUS_COLORS: Record<string, string> = {
  pending: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/20 dark:text-amber-400 dark:border-amber-800',
  approved: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/20 dark:text-emerald-400 dark:border-emerald-800',
  rejected: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/20 dark:text-red-400 dark:border-red-800',
};

export default function AdminAlumniTab() {
  const [registrations, setRegistrations] = useState<AlumniReg[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved' | 'mentor'>('all');
  const [updating, setUpdating] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    const { data } = await (supabase
      .from('alumni_registrations')
      .select('*')
      .order('created_at', { ascending: false }) as any);
    setRegistrations(data || []);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const updateStatus = async (id: string, status: string) => {
    setUpdating(id);
    await (supabase.from('alumni_registrations').update({ status }).eq('id', id) as any);
    setRegistrations(prev => prev.map(r => r.id === id ? { ...r, status } : r));
    setUpdating(null);
  };

  const filtered = registrations.filter(r => {
    const q = search.toLowerCase();
    const matchSearch = !q ||
      `${r.first_name} ${r.last_name}`.toLowerCase().includes(q) ||
      r.email.toLowerCase().includes(q) ||
      r.course_studied.toLowerCase().includes(q) ||
      r.country.toLowerCase().includes(q) ||
      r.graduation_year.includes(q);
    const matchFilter =
      filter === 'all' ||
      (filter === 'pending' && r.status === 'pending') ||
      (filter === 'approved' && r.status === 'approved') ||
      (filter === 'mentor' && r.willing_to_mentor);
    return matchSearch && matchFilter;
  });

  const mentorCount = registrations.filter(r => r.willing_to_mentor).length;
  const pendingCount = registrations.filter(r => r.status === 'pending').length;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-foreground flex items-center gap-2">
            <GraduationCap size={16} className="text-primary" /> Alumni Registrations
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">{registrations.length} total · {pendingCount} pending · {mentorCount} willing to mentor</p>
        </div>
        <button
          onClick={() => exportToCsv(`osct-alumni-${fmtDate(new Date().toISOString())}.csv`, filtered.map(r => ({
            'First Name': r.first_name, 'Last Name': r.last_name, 'Email': r.email,
            'Graduation Year': r.graduation_year, 'Course': r.course_studied,
            'Role': r.current_role, 'Company': r.current_company, 'Country': r.country,
            'LinkedIn': r.linkedin_url, 'Mentor': r.willing_to_mentor ? 'Yes' : 'No',
            'Status': r.status, 'Registered': fmtDate(r.created_at),
          })))}
          className="shrink-0 flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md border border-border bg-muted hover:bg-muted/80 transition-colors"
        >
          Export CSV
        </button>
      </div>

      {/* Stat pills */}
      <div className="flex flex-wrap gap-2">
        {[
          { label: 'All', value: 'all' as const, count: registrations.length },
          { label: 'Pending Review', value: 'pending' as const, count: pendingCount },
          { label: 'Approved', value: 'approved' as const, count: registrations.filter(r => r.status === 'approved').length },
          { label: 'Willing to Mentor', value: 'mentor' as const, count: mentorCount },
        ].map(f => (
          <button
            key={f.value}
            onClick={() => setFilter(f.value)}
            className={`flex items-center gap-1.5 px-3 py-1 text-[11px] font-semibold rounded-full border transition-colors ${filter === f.value ? 'bg-primary text-primary-foreground border-primary' : 'bg-muted border-border text-muted-foreground hover:text-foreground'}`}
          >
            {f.label} <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${filter === f.value ? 'bg-white/20' : 'bg-border'}`}>{f.count}</span>
          </button>
        ))}
      </div>

      {/* Search */}
      <div className="relative">
        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search by name, email, course, country…"
          className="pl-8 h-9 text-sm"
        />
      </div>

      {/* Results */}
      {loading ? (
        <div className="text-center py-12 text-muted-foreground text-sm">Loading registrations…</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground text-sm">
          {registrations.length === 0 ? 'No alumni registrations yet. Share the alumni page to start building your community.' : 'No registrations match your search.'}
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(r => (
            <div key={r.id} className="bg-card border border-border rounded-xl overflow-hidden">
              <div className="p-4">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  {/* Main info */}
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center shrink-0 text-primary font-bold text-sm">
                      {r.first_name[0]}{r.last_name[0]}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-sm text-foreground">{r.first_name} {r.last_name}</span>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${STATUS_COLORS[r.status] || STATUS_COLORS.pending}`}>
                          {r.status}
                        </span>
                        {r.willing_to_mentor && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full border bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/20 dark:text-blue-400 dark:border-blue-800 flex items-center gap-1">
                            <Users size={9} /> Mentor
                          </span>
                        )}
                      </div>
                      <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-muted-foreground">
                        <span className="flex items-center gap-1"><Mail size={10} /> {r.email}</span>
                        <span className="flex items-center gap-1"><GraduationCap size={10} /> Class of {r.graduation_year}</span>
                        {r.country && <span className="flex items-center gap-1"><Globe size={10} /> {r.country}</span>}
                      </div>
                      <p className="text-[11px] text-muted-foreground mt-0.5">
                        {r.course_studied}
                        {r.current_role && ` · ${r.current_role}`}
                        {r.current_company && ` at ${r.current_company}`}
                      </p>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {r.linkedin_url && (
                      <a href={r.linkedin_url} target="_blank" rel="noopener noreferrer"
                        className="flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-md bg-blue-50 dark:bg-blue-950/20 text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-800 hover:opacity-80 transition-opacity">
                        <Linkedin size={10} /> LinkedIn
                      </a>
                    )}
                    {r.status !== 'approved' && (
                      <button
                        onClick={() => updateStatus(r.id, 'approved')}
                        disabled={updating === r.id}
                        className="flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-md bg-emerald-50 dark:bg-emerald-950/20 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 hover:opacity-80 transition-opacity disabled:opacity-50"
                      >
                        <CheckCircle size={10} /> Approve
                      </button>
                    )}
                    {r.status !== 'pending' && (
                      <button
                        onClick={() => updateStatus(r.id, 'pending')}
                        disabled={updating === r.id}
                        className="flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-md bg-muted text-muted-foreground border border-border hover:opacity-80 transition-opacity disabled:opacity-50"
                      >
                        <Clock size={10} /> Set Pending
                      </button>
                    )}
                    <span className="text-[10px] text-muted-foreground">{fmtDate(r.created_at)}</span>
                  </div>
                </div>

                {/* Story */}
                {r.share_story && (
                  <div className="mt-3 pt-3 border-t border-border/60">
                    <p className="text-[11px] font-semibold text-muted-foreground flex items-center gap-1 mb-1"><Briefcase size={10} /> Their Story</p>
                    <p className="text-xs text-foreground italic leading-relaxed">"{r.share_story}"</p>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
