import { useEffect, useMemo, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Users, UserPlus, Eye, TrendingUp, Download } from 'lucide-react';

interface Profile {
  user_id: string;
  email: string;
  first_name: string;
  last_name: string;
  created_at: string;
}

interface Visit {
  id: string;
  session_id: string;
  user_id: string | null;
  path: string;
  referrer: string;
  created_at: string;
}

const AdminUserLogTab = () => {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [visits, setVisits] = useState<Visit[]>([]);
  const [loading, setLoading] = useState(true);
  const [days, setDays] = useState(30);

  useEffect(() => {
    (async () => {
      setLoading(true);
      const since = new Date(Date.now() - days * 86400000).toISOString();
      const [{ data: prof }, { data: vis }] = await Promise.all([
        supabase.from('profiles').select('user_id,email,first_name,last_name,created_at').order('created_at', { ascending: false }),
        (supabase.from('site_visits') as any).select('id,session_id,user_id,path,referrer,created_at').gte('created_at', since).order('created_at', { ascending: false }).limit(5000),
      ]);
      setProfiles((prof as any) || []);
      setVisits((vis as any) || []);
      setLoading(false);
    })();
  }, [days]);

  const stats = useMemo(() => {
    const totalSignups = profiles.length;
    const signupsInRange = profiles.filter(p => Date.now() - new Date(p.created_at).getTime() < days * 86400000).length;
    const totalVisits = visits.length;
    const uniqueSessions = new Set(visits.map(v => v.session_id)).size;
    const authVisits = visits.filter(v => v.user_id).length;
    const conversion = uniqueSessions > 0 ? ((signupsInRange / uniqueSessions) * 100).toFixed(1) : '0';
    return { totalSignups, signupsInRange, totalVisits, uniqueSessions, authVisits, conversion };
  }, [profiles, visits, days]);

  const dailyHistory = useMemo(() => {
    const map = new Map<string, { date: string; visits: number; sessions: Set<string>; signups: number }>();
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000).toISOString().slice(0, 10);
      map.set(d, { date: d, visits: 0, sessions: new Set(), signups: 0 });
    }
    visits.forEach(v => {
      const d = v.created_at.slice(0, 10);
      const row = map.get(d);
      if (row) { row.visits++; row.sessions.add(v.session_id); }
    });
    profiles.forEach(p => {
      const d = p.created_at.slice(0, 10);
      const row = map.get(d);
      if (row) row.signups++;
    });
    return Array.from(map.values()).map(r => ({ date: r.date, visits: r.visits, sessions: r.sessions.size, signups: r.signups }));
  }, [visits, profiles, days]);

  const exportCsv = () => {
    const rows = [['Date', 'Visits', 'Unique Sessions', 'Signups'], ...dailyHistory.map(r => [r.date, r.visits, r.sessions, r.signups])];
    const csv = rows.map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `user-log-${days}d.csv`; a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) return <div className="p-8 text-center text-muted-foreground">Loading user log…</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h2 className="text-xl font-bold">User Log & Visitor History</h2>
        <div className="flex gap-2 items-center">
          <select value={days} onChange={e => setDays(Number(e.target.value))} className="text-xs border border-border rounded px-2 py-1 bg-background">
            <option value={7}>Last 7 days</option>
            <option value={30}>Last 30 days</option>
            <option value={90}>Last 90 days</option>
          </select>
          <button onClick={exportCsv} className="text-xs flex items-center gap-1 bg-primary text-primary-foreground px-3 py-1.5 rounded hover:opacity-90">
            <Download size={12} /> Export CSV
          </button>
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <StatCard icon={Users} label="Total Accounts" value={stats.totalSignups} color="text-blue-600" />
        <StatCard icon={UserPlus} label={`New (${days}d)`} value={stats.signupsInRange} color="text-emerald-600" />
        <StatCard icon={Eye} label={`Visits (${days}d)`} value={stats.totalVisits} color="text-purple-600" />
        <StatCard icon={Users} label="Unique Sessions" value={stats.uniqueSessions} color="text-amber-600" />
        <StatCard icon={Eye} label="Logged-in Visits" value={stats.authVisits} color="text-cyan-600" />
        <StatCard icon={TrendingUp} label="Conversion %" value={`${stats.conversion}%`} color="text-rose-600" />
      </div>

      {/* Daily history */}
      <div className="bg-card border border-border rounded-lg">
        <div className="p-4 border-b border-border font-semibold text-sm">Daily History — Visits vs Account Signups</div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-muted">
              <tr>
                <th className="text-left p-2">Date</th>
                <th className="text-right p-2">Visits</th>
                <th className="text-right p-2">Unique Sessions</th>
                <th className="text-right p-2">New Accounts</th>
                <th className="text-left p-2 w-1/3">Visit Volume</th>
              </tr>
            </thead>
            <tbody>
              {[...dailyHistory].reverse().map(r => {
                const max = Math.max(1, ...dailyHistory.map(d => d.visits));
                const pct = (r.visits / max) * 100;
                return (
                  <tr key={r.date} className="border-t border-border hover:bg-muted/40">
                    <td className="p-2 font-mono">{r.date}</td>
                    <td className="p-2 text-right">{r.visits}</td>
                    <td className="p-2 text-right">{r.sessions}</td>
                    <td className="p-2 text-right font-semibold text-emerald-600">{r.signups}</td>
                    <td className="p-2">
                      <div className="h-2 bg-muted rounded overflow-hidden">
                        <div className="h-full bg-primary" style={{ width: `${pct}%` }} />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Registered users log */}
      <div className="bg-card border border-border rounded-lg">
        <div className="p-4 border-b border-border font-semibold text-sm">Registered Users ({profiles.length})</div>
        <div className="overflow-x-auto max-h-[500px] overflow-y-auto">
          <table className="w-full text-xs">
            <thead className="bg-muted sticky top-0">
              <tr>
                <th className="text-left p-2">#</th>
                <th className="text-left p-2">Name</th>
                <th className="text-left p-2">Email</th>
                <th className="text-left p-2">Signed Up</th>
              </tr>
            </thead>
            <tbody>
              {profiles.map((p, i) => (
                <tr key={p.user_id} className="border-t border-border hover:bg-muted/40">
                  <td className="p-2 text-muted-foreground">{profiles.length - i}</td>
                  <td className="p-2">{`${p.first_name || ''} ${p.last_name || ''}`.trim() || '—'}</td>
                  <td className="p-2 font-mono text-[11px]">{p.email}</td>
                  <td className="p-2">{new Date(p.created_at).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

const StatCard = ({ icon: Icon, label, value, color }: { icon: any; label: string; value: any; color: string }) => (
  <div className="bg-card border border-border rounded-lg p-3">
    <div className={`flex items-center gap-1.5 text-[11px] ${color} font-medium`}><Icon size={12} /> {label}</div>
    <div className="text-2xl font-bold mt-1">{value}</div>
  </div>
);

export default AdminUserLogTab;
