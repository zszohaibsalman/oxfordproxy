import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Input } from '@/components/ui/input';
import { Mail, Search, Users, CheckCircle, XCircle, Download, RefreshCw } from 'lucide-react';
import { exportToCsv, fmtDate, fmtDateTime } from '@/utils/exportCsv';

type Subscriber = {
  id: string;
  email: string;
  first_name: string;
  status: string;
  interests: string[];
  subscribed_at: string;
  unsubscribed_at: string | null;
};

export default function AdminNewsletterPanel() {
  const [subs, setSubs] = useState<Subscriber[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'active' | 'unsubscribed'>('active');
  const [updating, setUpdating] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    const { data } = await (supabase
      .from('newsletter_subscribers')
      .select('*')
      .order('subscribed_at', { ascending: false }) as any);
    setSubs(data || []);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const setStatus = async (id: string, status: string) => {
    setUpdating(id);
    const update: any = { status };
    if (status === 'unsubscribed') update.unsubscribed_at = new Date().toISOString();
    if (status === 'active') update.unsubscribed_at = null;
    await (supabase.from('newsletter_subscribers').update(update).eq('id', id) as any);
    setSubs(prev => prev.map(s => s.id === id ? { ...s, ...update } : s));
    setUpdating(null);
  };

  const filtered = subs.filter(s => {
    const q = search.toLowerCase();
    const matchSearch = !q || s.email.toLowerCase().includes(q) || s.first_name.toLowerCase().includes(q);
    const matchFilter =
      filter === 'all' ||
      (filter === 'active' && s.status === 'active') ||
      (filter === 'unsubscribed' && s.status === 'unsubscribed');
    return matchSearch && matchFilter;
  });

  const activeCount = subs.filter(s => s.status === 'active').length;
  const unsubCount = subs.filter(s => s.status === 'unsubscribed').length;

  return (
    <div className="bg-card border border-border rounded-xl overflow-hidden">
      {/* Header */}
      <div className="px-5 py-4 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
            <Mail size={14} className="text-primary" /> Newsletter Subscribers
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            {activeCount} active · {unsubCount} unsubscribed · {subs.length} total
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={load}
            className="flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-semibold rounded-md border border-border bg-muted hover:bg-muted/80 transition-colors"
          >
            <RefreshCw size={11} /> Refresh
          </button>
          <button
            onClick={() => exportToCsv(
              `osct-newsletter-${fmtDate(new Date().toISOString())}.csv`,
              filtered.map(s => ({
                'Email': s.email,
                'First Name': s.first_name,
                'Status': s.status,
                'Interests': (s.interests || []).join(', '),
                'Subscribed': fmtDateTime(s.subscribed_at),
                'Unsubscribed': s.unsubscribed_at ? fmtDateTime(s.unsubscribed_at) : '',
              }))
            )}
            className="flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-semibold rounded-md border border-border bg-muted hover:bg-muted/80 transition-colors"
          >
            <Download size={11} /> Export CSV
          </button>
        </div>
      </div>

      <div className="p-4 space-y-3">
        {/* Stats pills */}
        <div className="flex flex-wrap gap-2">
          {[
            { label: 'Active', value: 'active' as const, count: activeCount, color: 'text-emerald-700' },
            { label: 'All', value: 'all' as const, count: subs.length, color: 'text-foreground' },
            { label: 'Unsubscribed', value: 'unsubscribed' as const, count: unsubCount, color: 'text-muted-foreground' },
          ].map(f => (
            <button
              key={f.value}
              onClick={() => setFilter(f.value)}
              className={`flex items-center gap-1.5 px-3 py-1 text-[11px] font-semibold rounded-full border transition-colors ${filter === f.value ? 'bg-primary text-primary-foreground border-primary' : 'bg-muted border-border text-muted-foreground hover:text-foreground'}`}
            >
              <Users size={10} /> {f.label}
              <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${filter === f.value ? 'bg-white/20' : 'bg-border'}`}>{f.count}</span>
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="relative">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search by email or name…"
            className="pl-8 h-8 text-xs"
          />
        </div>

        {/* List */}
        {loading ? (
          <div className="py-8 text-center text-sm text-muted-foreground">Loading subscribers…</div>
        ) : filtered.length === 0 ? (
          <div className="py-8 text-center text-sm text-muted-foreground">
            {subs.length === 0
              ? 'No subscribers yet. Add the newsletter widget to your site to start collecting emails.'
              : 'No subscribers match your search.'}
          </div>
        ) : (
          <div className="border border-border rounded-lg overflow-hidden">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-muted/40 border-b border-border">
                  <th className="text-left px-3 py-2 font-semibold text-muted-foreground uppercase tracking-wide text-[10px]">Email</th>
                  <th className="text-left px-3 py-2 font-semibold text-muted-foreground uppercase tracking-wide text-[10px] hidden sm:table-cell">Name</th>
                  <th className="text-left px-3 py-2 font-semibold text-muted-foreground uppercase tracking-wide text-[10px] hidden md:table-cell">Interests</th>
                  <th className="text-center px-3 py-2 font-semibold text-muted-foreground uppercase tracking-wide text-[10px]">Status</th>
                  <th className="text-left px-3 py-2 font-semibold text-muted-foreground uppercase tracking-wide text-[10px] hidden lg:table-cell">Subscribed</th>
                  <th className="px-3 py-2" />
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {filtered.map(s => (
                  <tr key={s.id} className="hover:bg-muted/20 transition-colors">
                    <td className="px-3 py-2.5 text-foreground font-medium">{s.email}</td>
                    <td className="px-3 py-2.5 text-muted-foreground hidden sm:table-cell">{s.first_name || '—'}</td>
                    <td className="px-3 py-2.5 hidden md:table-cell max-w-[180px]">
                      {(s.interests || []).length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {(s.interests || []).map(i => (
                            <span key={i} className="text-[9px] font-semibold px-1.5 py-0.5 rounded-full bg-primary/10 text-primary">{i}</span>
                          ))}
                        </div>
                      ) : <span className="text-muted-foreground/50">—</span>}
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                        s.status === 'active'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/20 dark:text-emerald-400 dark:border-emerald-800'
                          : 'bg-muted text-muted-foreground border-border'
                      }`}>
                        {s.status === 'active' ? <CheckCircle size={9} /> : <XCircle size={9} />}
                        {s.status}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-muted-foreground whitespace-nowrap hidden lg:table-cell">{fmtDate(s.subscribed_at)}</td>
                    <td className="px-3 py-2.5">
                      {s.status === 'active' ? (
                        <button
                          onClick={() => setStatus(s.id, 'unsubscribed')}
                          disabled={updating === s.id}
                          className="text-[10px] font-semibold text-muted-foreground hover:text-red-600 transition-colors disabled:opacity-40 whitespace-nowrap"
                        >
                          Unsub
                        </button>
                      ) : (
                        <button
                          onClick={() => setStatus(s.id, 'active')}
                          disabled={updating === s.id}
                          className="text-[10px] font-semibold text-muted-foreground hover:text-emerald-600 transition-colors disabled:opacity-40 whitespace-nowrap"
                        >
                          Re-activate
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Mailing tip */}
        <div className="bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800 rounded-lg px-4 py-3 text-xs text-blue-700 dark:text-blue-400">
          <strong>Sending a newsletter?</strong> Export the active subscriber list as CSV, then use your Zoho Mail account (help@oxfordskillscenter.co.uk) to send a campaign to the exported addresses. Bulk sending directly from this panel is on the roadmap.
        </div>
      </div>
    </div>
  );
}
