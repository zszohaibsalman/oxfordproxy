import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import {
  Eye, FileText, Download, Search, Printer, Users, TrendingUp, BookOpen, ChevronDown, ChevronUp,
  CheckSquare, Square, ListChecks, X, Zap, ShieldCheck, ShieldOff, CheckCircle2, Circle
} from 'lucide-react';
import ConditionalLetterEditor from './ConditionalLetterEditor';
import FeeSlipEditor from './FeeSlipEditor';
import UnconditionalLetterEditor from './UnconditionalLetterEditor';
import CASStatementEditor from './CASStatementEditor';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';

const formatDate = (d: string) => new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Europe/London' });
const formatDateTime = (d: string) => new Date(d).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true, timeZone: 'Europe/London' });

const APPLICATION_STATUSES = [
  'Application Received',
  'Under Review',
  'Under Analysis',
  'Conditional Letter Issued',
  'Fee Slip Issued',
  'Unconditional Issued',
  'CAS Statement Issued',
  'Under Scrutiny',
  'Ready to Fly',
  'Rejected',
] as const;

const statusColors: Record<string, string> = {
  'application received': 'bg-blue-100 text-blue-700',
  'submitted': 'bg-blue-100 text-blue-700',
  'under review': 'bg-amber-100 text-amber-700',
  'under analysis': 'bg-orange-100 text-orange-700',
  'conditional letter issued': 'bg-purple-100 text-purple-700',
  'conditional offer': 'bg-purple-100 text-purple-700',
  'fee slip issued': 'bg-cyan-100 text-cyan-700',
  'unconditional issued': 'bg-emerald-100 text-emerald-700',
  'unconditional offer': 'bg-emerald-100 text-emerald-700',
  'cas statement issued': 'bg-teal-100 text-teal-700',
  'under scrutiny': 'bg-yellow-100 text-yellow-700',
  'ready to fly': 'bg-green-100 text-green-700',
  'rejected': 'bg-red-100 text-red-700',
};

interface Props {
  applications: any[];
  onRefresh: () => void;
}

const AdminApplicationsTab = ({ applications, onRefresh }: Props) => {
  const { toast } = useToast();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selected, setSelected] = useState<any | null>(null);
  const [letterModal, setLetterModal] = useState<{ app: any; type: 'conditional' | 'unconditional' | 'fee_slip' | 'cas' } | null>(null);
  const [notifyOnStatusChange, setNotifyOnStatusChange] = useState(true);
  const [showBreakdown, setShowBreakdown] = useState(false);

  // Bulk selection
  const [checkedIds, setCheckedIds] = useState<Set<string>>(new Set());
  const [bulkStatus, setBulkStatus] = useState('');
  const [bulkApplying, setBulkApplying] = useState(false);

  const toggleCheck = (id: string) => setCheckedIds(prev => {
    const next = new Set(prev);
    next.has(id) ? next.delete(id) : next.add(id);
    return next;
  });

  const toggleAll = () => {
    if (checkedIds.size === filtered.length && filtered.length > 0) {
      setCheckedIds(new Set());
    } else {
      setCheckedIds(new Set(filtered.map((a: any) => a.id)));
    }
  };

  const clearSelection = () => setCheckedIds(new Set());

  // Document verification state
  const [localDocChecks, setLocalDocChecks] = useState<Record<string, boolean>>({});
  const [docVerifySaving, setDocVerifySaving] = useState(false);

  useEffect(() => {
    if (selected) {
      setLocalDocChecks(
        typeof selected.document_checks === 'object' && selected.document_checks !== null
          ? selected.document_checks
          : {}
      );
    }
  }, [selected?.id]);

  const toggleDocCheck = async (docKey: string) => {
    if (!selected) return;
    const next = { ...localDocChecks, [docKey]: !localDocChecks[docKey] };
    setLocalDocChecks(next);
    await (supabase.from('student_applications').update({ document_checks: next } as any).eq('id', selected.id) as any);
  };

  const setDocumentsVerified = async (verified: boolean) => {
    if (!selected) return;
    setDocVerifySaving(true);
    const updates: any = {
      documents_verified: verified,
      documents_verified_at: verified ? new Date().toISOString() : null,
      document_checks: localDocChecks,
    };
    await (supabase.from('student_applications').update(updates).eq('id', selected.id) as any);
    setDocVerifySaving(false);
    toast({ title: verified ? 'Documents marked as verified ✓' : 'Document verification revoked' });
    setSelected((prev: any) => prev ? { ...prev, ...updates } : prev);
    onRefresh();
  };

  const bulkUpdateStatus = async () => {
    if (!bulkStatus || checkedIds.size === 0) {
      toast({ title: 'Select at least one application and choose a target status', variant: 'destructive' });
      return;
    }
    setBulkApplying(true);
    const ids = Array.from(checkedIds);
    const { error } = await (supabase.from('student_applications').update({ status: bulkStatus } as any).in('id', ids) as any);
    setBulkApplying(false);
    if (error) {
      toast({ title: 'Bulk update failed', description: error.message, variant: 'destructive' });
    } else {
      toast({ title: `${ids.length} application${ids.length > 1 ? 's' : ''} updated to "${bulkStatus}"` });
      clearSelection();
      setBulkStatus('');
      onRefresh();
    }
  };

  // Compute summary stats
  const today = new Date().toDateString();
  const todayCount = applications.filter(a => new Date(a.created_at).toDateString() === today).length;
  const uniqueEmails = new Set(applications.map(a => a.email)).size;
  const courseCounts: Record<string, number> = {};
  applications.forEach(a => { const c = a.course_name || 'Unspecified'; courseCounts[c] = (courseCounts[c] || 0) + 1; });
  const topCourse = Object.entries(courseCounts).sort((x, y) => y[1] - x[1])[0]?.[0] || '—';

  // Per-student breakdown grouped by email
  const studentMap: Record<string, { name: string; email: string; apps: any[] }> = {};
  applications.forEach(a => {
    const key = a.email || a.id;
    if (!studentMap[key]) studentMap[key] = { name: `${a.title || ''} ${a.first_name || ''} ${a.last_name || ''}`.trim(), email: a.email, apps: [] };
    studentMap[key].apps.push(a);
  });
  const studentBreakdown = Object.values(studentMap).sort((a, b) => b.apps.length - a.apps.length);

  const filtered = applications.filter(a => {
    const matchSearch = !search || 
      `${a.first_name} ${a.last_name} ${a.email} ${a.reference_number}`.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === 'all' || a.status === statusFilter;
    return matchSearch && matchStatus;
  });

  const updateStatus = async (id: string, status: string, letterType?: string, sendEmail = true) => {
    const updates: any = { status };
    if (letterType === 'conditional' || letterType === 'unconditional') {
      updates.letter_type = letterType;
      updates.letter_generated_at = new Date().toISOString();
    }
    if (letterType === 'fee_slip') {
      updates.fee_slip_generated_at = new Date().toISOString();
    }
    const { error } = await supabase.from('student_applications').update(updates).eq('id', id) as any;
    if (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
      return;
    }

    toast({ title: 'Status updated', description: sendEmail ? 'Sending notification email...' : 'Status updated (no email)' });
    onRefresh();

    if (sendEmail) {
      const app = applications.find(a => a.id === id);
      if (app?.email) {
        try {
          await supabase.functions.invoke('send-status-notification', {
            body: {
              email: app.email,
              first_name: app.first_name,
              last_name: app.last_name,
              reference_number: app.reference_number,
              course_name: app.course_name,
              new_status: status,
            },
          });
          toast({ title: '✉ Email sent', description: `Status notification sent to ${app.email}` });
        } catch (emailErr) {
          console.error('Failed to send status notification email:', emailErr);
          toast({ title: 'Email failed', description: 'Status updated, but notification email could not be sent.', variant: 'destructive' });
        }
      }
    }
  };




  return (
    <div className="space-y-4">

      {/* Summary stats row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-950/30 dark:to-blue-900/20 border border-blue-200/50 dark:border-blue-800/30 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-1"><FileText size={14} className="text-blue-500" /><span className="text-[10px] font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wide">Total Applications</span></div>
          <p className="text-2xl font-bold text-blue-700 dark:text-blue-300">{applications.length}</p>
          <p className="text-[10px] text-blue-500/70 mt-0.5">across all entry points</p>
        </div>
        <div className="bg-gradient-to-br from-violet-50 to-purple-100 dark:from-violet-950/30 dark:to-purple-900/20 border border-violet-200/50 dark:border-violet-800/30 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-1"><Users size={14} className="text-violet-500" /><span className="text-[10px] font-semibold text-violet-600 dark:text-violet-400 uppercase tracking-wide">Unique Applicants</span></div>
          <p className="text-2xl font-bold text-violet-700 dark:text-violet-300">{uniqueEmails}</p>
          <p className="text-[10px] text-violet-500/70 mt-0.5">distinct email addresses</p>
        </div>
        <div className="bg-gradient-to-br from-emerald-50 to-green-100 dark:from-emerald-950/30 dark:to-green-900/20 border border-emerald-200/50 dark:border-emerald-800/30 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-1"><TrendingUp size={14} className="text-emerald-500" /><span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wide">Today</span></div>
          <p className="text-2xl font-bold text-emerald-700 dark:text-emerald-300">{todayCount}</p>
          <p className="text-[10px] text-emerald-500/70 mt-0.5">submitted today</p>
        </div>
        <div className="bg-gradient-to-br from-amber-50 to-orange-100 dark:from-amber-950/30 dark:to-orange-900/20 border border-amber-200/50 dark:border-amber-800/30 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-1"><BookOpen size={14} className="text-amber-500" /><span className="text-[10px] font-semibold text-amber-600 dark:text-amber-400 uppercase tracking-wide">Top Programme</span></div>
          <p className="text-xs font-bold text-amber-700 dark:text-amber-300 leading-tight mt-1 line-clamp-2">{topCourse}</p>
        </div>
      </div>

      {/* Per-student breakdown table */}
      <div className="bg-card border border-border rounded-xl overflow-hidden">
        <button
          className="w-full px-4 py-3 flex items-center justify-between text-left hover:bg-muted/30 transition-colors"
          onClick={() => setShowBreakdown(v => !v)}
          data-testid="toggle-student-breakdown"
        >
          <div>
            <p className="text-sm font-bold text-foreground">Applications by Student</p>
            <p className="text-xs text-muted-foreground mt-0.5">{studentBreakdown.length} student{studentBreakdown.length !== 1 ? 's' : ''} — click to {showBreakdown ? 'collapse' : 'expand'}</p>
          </div>
          {showBreakdown ? <ChevronUp size={16} className="text-muted-foreground" /> : <ChevronDown size={16} className="text-muted-foreground" />}
        </button>
        {showBreakdown && (
          <div className="border-t border-border overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-muted/40 border-b border-border">
                  <th className="text-left px-4 py-2.5 font-semibold text-muted-foreground uppercase tracking-wide text-[10px]">#</th>
                  <th className="text-left px-4 py-2.5 font-semibold text-muted-foreground uppercase tracking-wide text-[10px]">Student</th>
                  <th className="text-left px-4 py-2.5 font-semibold text-muted-foreground uppercase tracking-wide text-[10px]">Email</th>
                  <th className="text-center px-4 py-2.5 font-semibold text-muted-foreground uppercase tracking-wide text-[10px]">Total Apps</th>
                  <th className="text-left px-4 py-2.5 font-semibold text-muted-foreground uppercase tracking-wide text-[10px]">Programmes Applied</th>
                  <th className="text-left px-4 py-2.5 font-semibold text-muted-foreground uppercase tracking-wide text-[10px]">Latest Submission</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {studentBreakdown.map((s, i) => {
                  const sortedApps = [...s.apps].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
                  return (
                    <tr key={s.email} className="hover:bg-muted/20 transition-colors">
                      <td className="px-4 py-2.5 text-muted-foreground font-mono">{i + 1}</td>
                      <td className="px-4 py-2.5 font-semibold text-foreground whitespace-nowrap">{s.name || '—'}</td>
                      <td className="px-4 py-2.5 text-muted-foreground">{s.email}</td>
                      <td className="px-4 py-2.5 text-center">
                        <span className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-[10px] font-bold ${s.apps.length > 1 ? 'bg-amber-100 text-amber-700' : 'bg-blue-100 text-blue-700'}`}>{s.apps.length}</span>
                      </td>
                      <td className="px-4 py-2.5 max-w-[260px]">
                        <div className="space-y-0.5">
                          {sortedApps.map((a, idx) => (
                            <div key={a.id} className="flex items-center gap-1.5">
                              <span className={`shrink-0 w-1.5 h-1.5 rounded-full ${statusColors[(a.status || '').toLowerCase()] ? 'bg-current' : 'bg-muted-foreground/30'}`} style={{ color: 'inherit' }} />
                              <span className="truncate text-foreground">{a.course_name || <em className="text-muted-foreground">Unspecified</em>}</span>
                              {idx === 0 && <span className="shrink-0 text-[9px] px-1 py-0.5 rounded bg-muted text-muted-foreground font-medium">Latest</span>}
                            </div>
                          ))}
                        </div>
                      </td>
                      <td className="px-4 py-2.5 text-muted-foreground whitespace-nowrap">{sortedApps[0] ? formatDate(sortedApps[0].created_at) : '—'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {studentBreakdown.length === 0 && (
              <div className="px-4 py-8 text-center text-xs text-muted-foreground">No applications yet.</div>
            )}
          </div>
        )}
      </div>

      {/* Header info */}
      <div className="bg-card border border-border rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <h2 className="text-sm font-bold text-foreground">All Applications ({applications.length})</h2>
        <div className="flex flex-wrap gap-1.5">
          <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 border border-emerald-200">
            Intake: September 2026
          </span>
          <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 border border-blue-200">
            Course: Free Text / Pre-filled
          </span>
        </div>
      </div>


      <div className="flex flex-wrap gap-2 items-center">
        <button
          type="button"
          onClick={toggleAll}
          title={checkedIds.size === filtered.length && filtered.length > 0 ? 'Deselect all' : 'Select all visible'}
          className="flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-md border border-border bg-background hover:bg-muted transition-colors"
        >
          {checkedIds.size === filtered.length && filtered.length > 0
            ? <CheckSquare size={13} className="text-primary" />
            : <Square size={13} className="text-muted-foreground" />}
          <span className="text-muted-foreground">{checkedIds.size === filtered.length && filtered.length > 0 ? 'Deselect All' : 'Select All'}</span>
        </button>
        <div className="relative flex-1 min-w-[200px]">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search by name, email, or reference..."
            className="w-full pl-9 pr-3 py-2 text-xs border border-border rounded-md bg-background"
          />
        </div>
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
          className="text-xs border border-border rounded-md px-3 py-2 bg-background">
          <option value="all">All Status</option>
          {APPLICATION_STATUSES.map(s => (
            <option key={s} value={s.toLowerCase()}>{s}</option>
          ))}
          <option value="submitted">Submitted (Legacy)</option>
          <option value="conditional offer">Conditional Offer (Legacy)</option>
          <option value="unconditional offer">Unconditional Offer (Legacy)</option>
        </select>
        <span className="text-xs text-muted-foreground">{filtered.length} applications</span>
        <button
          type="button"
          onClick={() => setNotifyOnStatusChange(n => !n)}
          title={notifyOnStatusChange ? 'Email notifications ON — click to disable' : 'Email notifications OFF — click to enable'}
          className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-md border transition-colors ${notifyOnStatusChange ? 'bg-emerald-50 border-emerald-300 text-emerald-700 dark:bg-emerald-950/40 dark:border-emerald-700 dark:text-emerald-400' : 'bg-muted border-border text-muted-foreground'}`}
          data-testid="toggle-email-notifications"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>
          {notifyOnStatusChange ? 'Email: ON' : 'Email: OFF'}
        </button>
      </div>

      {/* Bulk action bar — visible when any selected */}
      {checkedIds.size > 0 && (
        <div className="flex flex-wrap items-center gap-2 bg-primary/5 border border-primary/20 rounded-xl px-4 py-3 animate-in fade-in slide-in-from-top-1 duration-200">
          <ListChecks size={15} className="text-primary shrink-0" />
          <span className="text-sm font-semibold text-primary">{checkedIds.size} selected</span>
          <div className="flex-1 min-w-[180px]">
            <select
              value={bulkStatus}
              onChange={e => setBulkStatus(e.target.value)}
              className="w-full text-xs border border-border rounded-md px-2 py-1.5 bg-background"
            >
              <option value="">— Choose new status —</option>
              {APPLICATION_STATUSES.map(s => (
                <option key={s} value={s.toLowerCase()}>{s}</option>
              ))}
            </select>
          </div>
          <Button
            size="sm"
            onClick={bulkUpdateStatus}
            disabled={bulkApplying || !bulkStatus}
            className="bg-primary hover:bg-primary/90 text-primary-foreground h-7 text-xs"
          >
            <Zap size={11} className="mr-1.5" />
            {bulkApplying ? 'Applying…' : `Apply to ${checkedIds.size}`}
          </Button>
          <button
            type="button"
            onClick={clearSelection}
            className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1"
          >
            <X size={12} /> Clear
          </button>
        </div>
      )}

      <div className="space-y-2">
        {filtered.map((app: any) => (
          <div key={app.id} className={`bg-card border rounded-lg p-4 hover:shadow-sm transition-shadow ${checkedIds.has(app.id) ? 'border-primary/40 bg-primary/[0.03]' : 'border-border'}`}>
            <div className="flex gap-3">
              {/* Checkbox */}
              <button
                type="button"
                onClick={() => toggleCheck(app.id)}
                className="shrink-0 mt-0.5 w-4 h-4 rounded border border-border flex items-center justify-center transition-colors hover:border-primary"
                style={{ background: checkedIds.has(app.id) ? 'hsl(var(--primary))' : 'transparent' }}
              >
                {checkedIds.has(app.id) && (
                  <svg width="9" height="9" viewBox="0 0 12 12" fill="none"><polyline points="1.5,6 4.5,9 10.5,3" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
                )}
              </button>
              <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-semibold text-sm text-foreground">
                  {app.title} {app.first_name} {app.last_name}
                </p>
                <p className="text-xs text-muted-foreground">{app.email} • {app.reference_number}</p>
                <div className="flex flex-wrap items-center gap-2 mt-1">
                  <span className="text-xs text-foreground font-medium">{app.course_name || <span className="italic text-muted-foreground">No programme specified</span>}</span>
                  {app.intake_semester && (
                    <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700">{app.intake_semester}</span>
                  )}
                  <span className="text-[10px] text-muted-foreground">{formatDateTime(app.created_at)}</span>
                </div>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${statusColors[app.status] || 'bg-muted text-muted-foreground'}`}>
                  {app.status}
                </span>
                {app.documents_verified && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400 flex items-center gap-1">
                    <ShieldCheck size={10} /> Docs ✓
                  </span>
                )}
                <Button size="sm" variant="outline" className="h-7 text-[10px]" onClick={() => setSelected(app)}>
                  <Eye size={12} className="mr-1" /> View
                </Button>
              </div>
            </div>
            {/* Status + Actions */}
            <div className="flex flex-wrap gap-2 items-center mt-3 pt-3 border-t border-border">
              <select
                value={app.status}
                onChange={(e) => {
                  const newStatus = e.target.value;
                  if (newStatus === 'conditional letter issued') {
                    setLetterModal({ app, type: 'conditional' });
                    updateStatus(app.id, newStatus, 'conditional', notifyOnStatusChange);
                  } else if (newStatus === 'unconditional issued') {
                    setLetterModal({ app, type: 'unconditional' });
                    updateStatus(app.id, newStatus, 'unconditional', notifyOnStatusChange);
                  } else if (newStatus === 'fee slip issued') {
                    setLetterModal({ app, type: 'fee_slip' });
                    updateStatus(app.id, newStatus, 'fee_slip', notifyOnStatusChange);
                  } else if (newStatus === 'cas statement issued') {
                    setLetterModal({ app, type: 'cas' });
                    updateStatus(app.id, newStatus, undefined, notifyOnStatusChange);
                  } else {
                    updateStatus(app.id, newStatus, undefined, notifyOnStatusChange);
                  }
                }}
                className="text-xs border border-border rounded-md px-2 py-1.5 bg-background flex-1 min-w-[180px]"
              >
                {APPLICATION_STATUSES.map(s => (
                  <option key={s} value={s.toLowerCase()}>{s}</option>
                ))}
              </select>
              <Button size="sm" variant="outline" className="h-7 text-[10px]"
                onClick={() => setLetterModal({ app, type: 'conditional' })}>
                <FileText size={10} className="mr-1" /> Conditional Letter
              </Button>
              <Button size="sm" variant="outline" className="h-7 text-[10px]"
                onClick={() => setLetterModal({ app, type: 'fee_slip' })}>
                <FileText size={10} className="mr-1" /> Fee Slip
              </Button>
              <Button size="sm" variant="outline" className="h-7 text-[10px]"
                onClick={() => setLetterModal({ app, type: 'unconditional' })}>
                <FileText size={10} className="mr-1" /> Unconditional Letter
              </Button>
              <Button size="sm" variant="outline" className="h-7 text-[10px]"
                onClick={() => setLetterModal({ app, type: 'cas' })}>
                <FileText size={10} className="mr-1" /> CAS Statement
              </Button>
            </div>
              </div>{/* close flex-1 */}
            </div>{/* close flex gap-3 */}
          </div>
        ))}
        {filtered.length === 0 && (
          <div className="text-center py-12 text-muted-foreground">
            <FileText size={32} className="mx-auto mb-2 opacity-40" />
            <p className="text-sm">No applications found</p>
          </div>
        )}
      </div>

      {/* View Application Detail Modal */}
      <Dialog open={!!selected} onOpenChange={() => setSelected(null)}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto" aria-describedby={undefined}>
          <DialogHeader>
            <DialogTitle>Application Detail — {selected?.reference_number}</DialogTitle>
          </DialogHeader>
          {selected && (
            <div className="space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-3">
                {[
                  ['Name', `${selected.title} ${selected.first_name} ${selected.last_name}`],
                  ['Email', selected.email],
                  ['Phone', selected.phone],
                  ['Gender', selected.gender],
                  ['DOB', selected.date_of_birth],
                  ['Country of Birth', selected.country_of_birth],
                  ['Nationality', selected.nationality],
                  ['Passport', selected.passport_number],
                  ['Country', selected.country],
                  ['City', selected.city],
                  ['Address', selected.address],
                  ['Postcode', selected.postcode],
                  ['Guardian Name', selected.guardian_name],
                  ['Guardian Relationship', selected.guardian_relationship],
                  ['Guardian Phone', selected.guardian_phone],
                  ['Visa Required', selected.visa_required],
                  ['Living in UK', selected.living_in_uk],
                  ['Programme', selected.course_name],
                  ['Mode', selected.mode_of_study],
                  ['Intake', selected.intake_semester],
                  ['Qualification', selected.highest_qualification],
                  ['Institute', selected.institute_name],
                  ['GPA / Marks', selected.marks_gpa],
                  ['Year of Completion', selected.year_of_completion],
                  ['English Proficiency', selected.english_proficiency],
                  ['Funding', selected.funding_source],
                  ['Status', selected.status],
                  ['Reference', selected.reference_number],
                  ['Submitted', formatDateTime(selected.created_at)],
                ].map(([label, val]) => (
                  <div key={label}>
                    <p className="text-[10px] text-muted-foreground uppercase font-bold">{label}</p>
                    <p className="text-foreground">{val || '—'}</p>
                  </div>
                ))}
              </div>
              {/* Documents */}
              <div className="space-y-4">

                {/* Verification status banner */}
                {selected.documents_verified ? (
                  <div className="flex items-center justify-between gap-3 bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800 rounded-lg px-4 py-3">
                    <div className="flex items-center gap-2">
                      <ShieldCheck size={16} className="text-emerald-600 shrink-0" />
                      <div>
                        <p className="text-xs font-bold text-emerald-700 dark:text-emerald-400">Documents Verified</p>
                        {selected.documents_verified_at && (
                          <p className="text-[10px] text-emerald-600/70 dark:text-emerald-500">
                            {formatDateTime(selected.documents_verified_at)}
                          </p>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDocumentsVerified(false)}
                      disabled={docVerifySaving}
                      className="flex items-center gap-1 text-[11px] font-semibold text-red-600 hover:text-red-700 transition-colors disabled:opacity-50"
                    >
                      <ShieldOff size={12} /> Revoke
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-3 bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 rounded-lg px-4 py-3">
                    <div className="flex items-center gap-2">
                      <ShieldOff size={16} className="text-amber-500 shrink-0" />
                      <p className="text-xs font-medium text-amber-700 dark:text-amber-400">
                        Documents not yet verified. Review each document below, then mark as verified.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDocumentsVerified(true)}
                      disabled={docVerifySaving}
                      className="shrink-0 flex items-center gap-1 px-3 py-1.5 text-[11px] font-bold rounded-md bg-emerald-600 hover:bg-emerald-700 text-white transition-colors disabled:opacity-50"
                    >
                      <ShieldCheck size={12} /> {docVerifySaving ? 'Saving…' : 'Mark Verified'}
                    </button>
                  </div>
                )}

                {/* Per-document rows helper */}
                {(() => {
                  const DocRow = ({ docKey, label, url }: { docKey: string; label: string; url: string | undefined }) => {
                    if (!url) return <span className="text-[11px] text-muted-foreground/50">{label}: —</span>;
                    const checked = !!localDocChecks[docKey];
                    return (
                      <div className={`flex items-center gap-1.5 border rounded-md px-2 py-1 transition-colors ${checked ? 'border-emerald-200 bg-emerald-50 dark:bg-emerald-950/20 dark:border-emerald-800' : 'border-border bg-card'}`}>
                        <button
                          type="button"
                          onClick={() => toggleDocCheck(docKey)}
                          title={checked ? 'Unmark' : 'Mark as reviewed'}
                          className={`shrink-0 transition-colors ${checked ? 'text-emerald-600' : 'text-muted-foreground/40 hover:text-emerald-500'}`}
                        >
                          {checked ? <CheckCircle2 size={13} /> : <Circle size={13} />}
                        </button>
                        <a href={url} target="_blank" rel="noopener noreferrer"
                          className="flex items-center gap-1 text-[11px] text-primary hover:underline">
                          <Download size={10} /> {label}
                        </a>
                      </div>
                    );
                  };

                  return (
                    <>
                      <div>
                        <p className="text-[10px] font-bold text-muted-foreground uppercase mb-2">A. Academic Transcripts & Degrees</p>
                        <div className="flex flex-wrap gap-2">
                          <DocRow docKey="matriculation" label="Matriculation" url={selected.matriculation_url} />
                          <DocRow docKey="intermediate" label="Intermediate" url={selected.intermediate_url} />
                          <DocRow docKey="bachelors_transcript" label="Bachelor's Transcript" url={selected.bachelors_transcript_url} />
                          <DocRow docKey="masters_transcript" label="Master's Transcript" url={selected.masters_transcript_url} />
                          <DocRow docKey="phd_doctorate" label="Ph.D / Doctorate" url={selected.phd_doctorate_url} />
                          <DocRow docKey="bed" label="B.Ed" url={selected.bed_url} />
                          <DocRow docKey="med" label="M.Ed" url={selected.med_url} />
                          <DocRow docKey="other_degrees" label="Other Degrees" url={selected.other_degrees_url} />
                        </div>
                      </div>
                      <div>
                        <p className="text-[10px] font-bold text-muted-foreground uppercase mb-2">B. Professional Documents</p>
                        <div className="flex flex-wrap gap-2">
                          <DocRow docKey="professional_qualifications" label="Professional Qualifications" url={selected.professional_qualifications_url} />
                          <DocRow docKey="cv_resume" label="CV / Resume" url={selected.cv_resume_url} />
                        </div>
                      </div>
                      <div>
                        <p className="text-[10px] font-bold text-muted-foreground uppercase mb-2">C. Personal & Identification</p>
                        <div className="flex flex-wrap gap-2">
                          <DocRow docKey="passport_photo" label="Passport Photo" url={selected.passport_photo_url} />
                          <DocRow docKey="national_id" label="National ID" url={selected.national_id_url} />
                          <DocRow docKey="passport_copy" label="Passport Copy" url={selected.passport_copy_url} />
                          <DocRow docKey="domicile_proof" label="Domicile Proof" url={selected.domicile_proof_url} />
                          <DocRow docKey="birth_certificate" label="Birth Certificate" url={selected.birth_certificate_url} />
                          <DocRow docKey="driving_licence" label="Driving Licence" url={selected.driving_licence_url} />
                          <DocRow docKey="english_certificate" label="English Test Report" url={selected.english_certificate_url} />
                        </div>
                      </div>
                    </>
                  );
                })()}

                {/* Reviewed count summary */}
                {(() => {
                  const allDocs = [
                    selected.matriculation_url, selected.intermediate_url, selected.bachelors_transcript_url,
                    selected.masters_transcript_url, selected.phd_doctorate_url, selected.bed_url, selected.med_url,
                    selected.other_degrees_url, selected.professional_qualifications_url, selected.cv_resume_url,
                    selected.passport_photo_url, selected.national_id_url, selected.passport_copy_url,
                    selected.domicile_proof_url, selected.birth_certificate_url, selected.driving_licence_url,
                    selected.english_certificate_url,
                  ].filter(Boolean);
                  const checkedCount = Object.values(localDocChecks).filter(Boolean).length;
                  if (allDocs.length === 0) return null;
                  return (
                    <p className="text-[11px] text-muted-foreground">
                      {checkedCount} of {allDocs.length} uploaded document{allDocs.length !== 1 ? 's' : ''} marked as reviewed.
                      {checkedCount < allDocs.length && ' Tick each document after reviewing before marking all as verified.'}
                    </p>
                  );
                })()}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Letter Preview Modal */}
      <Dialog open={!!letterModal} onOpenChange={() => setLetterModal(null)}>
        <DialogContent className="max-w-[95vw] max-h-[90vh] overflow-hidden" aria-describedby={undefined}>
          <DialogHeader>
            <DialogTitle>
              {letterModal?.type === 'conditional' && 'Conditional Offer Letter'}
              {letterModal?.type === 'unconditional' && 'Unconditional Offer Letter'}
              {letterModal?.type === 'fee_slip' && 'Fee Payment Slip'}
              {letterModal?.type === 'cas' && 'CAS — Confirmation of Acceptance for Studies'}
            </DialogTitle>
          </DialogHeader>
          {letterModal && letterModal.type === 'conditional' && (
            <ConditionalLetterEditor app={letterModal.app} alreadyGenerated={!!letterModal.app.letter_generated_at} />
          )}
          {letterModal && letterModal.type === 'fee_slip' && (
            <FeeSlipEditor app={letterModal.app} alreadyGenerated={!!letterModal.app.fee_slip_generated_at} />
          )}
          {letterModal && letterModal.type === 'unconditional' && (
            <UnconditionalLetterEditor app={letterModal.app} alreadyGenerated={!!letterModal.app.letter_generated_at} />
          )}
          {letterModal && letterModal.type === 'cas' && (
            <CASStatementEditor app={letterModal.app} />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminApplicationsTab;
