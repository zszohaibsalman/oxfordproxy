import { useEffect, useMemo, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DollarSign, Lock, CheckCircle2, ShieldCheck, Loader2, AlertTriangle, Plane, Fingerprint, Wallet, GraduationCap } from 'lucide-react';
import PhaseNoteBox from './PhaseNoteBox';

/**
 * Phase 6 — Commission & Portfolio Ledger
 *
 * Pulls every agent_students row for an agent and exposes the triple-lock
 * payout system. Commission only "clears" when admin has toggled all three
 * conditions on the student row.
 *
 *   Locked  -> commission shown but greyed/locked icon
 *   Cleared -> commission shown in emerald + counted into the cleared total
 *
 * Tier rates (applied to tuition_paid):
 *   medical / nursing / pharmacy / allied keywords   -> 20%
 *   phd / master / msc / mba                          -> 15%
 *   bachelor / bsc / ba / undergraduate / hnd         -> 12%
 *   everything else (certificate / diploma)           -> 10%
 */

interface Props {
  app: any;                       // agent_applications row
  mode: 'admin' | 'agent';
  filterByAgentUserId?: string;   // when admin views one specific agent
}

const LOCK_KEYS = [
  { key: 'fee_paid',             label: 'Fee Paid',                 icon: Wallet },
  { key: 'arrived_at_institute', label: 'Arrived at Institute',     icon: Plane },
  { key: 'biometrics_completed', label: 'Biometrics & Enrolment',   icon: Fingerprint },
] as const;

const tierFor = (courseName: string): { rate: number; label: string } => {
  const c = (courseName || '').toLowerCase();
  if (/(medical|medicine|nursing|pharmacy|allied health|dental|midwif)/.test(c)) return { rate: 0.20, label: 'Medical / Nursing' };
  if (/(phd|doctorate|master|msc|m\.sc|mba|postgraduate)/.test(c))              return { rate: 0.15, label: 'Postgraduate' };
  if (/(bachelor|bsc|b\.sc|ba |b\.a|undergraduate|hnd|honours)/.test(c))         return { rate: 0.12, label: 'Undergraduate' };
  return { rate: 0.10, label: 'Certificate / Diploma' };
};

const fmtGBP = (n: number) => new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP', maximumFractionDigits: 0 }).format(n || 0);

const AgentLedgerPanel = ({ app, mode, filterByAgentUserId }: Props) => {
  const { toast } = useToast();
  const [students, setStudents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);

  const agentUserId = filterByAgentUserId || app?.user_id;

  const load = async () => {
    setLoading(true);
    let q = (supabase.from('agent_students').select('*').order('created_at', { ascending: false }) as any);
    if (agentUserId) q = q.eq('agent_user_id', agentUserId);
    const { data, error } = await q;
    setLoading(false);
    if (error) {
      toast({ title: 'Could not load ledger', description: error.message, variant: 'destructive' });
    } else {
      setStudents(data || []);
    }
  };

  useEffect(() => { if (agentUserId) load(); }, [agentUserId]);

  const updateStudent = async (id: string, patch: Record<string, any>) => {
    if (mode !== 'admin') return;
    setSavingId(id);
    const { error } = await (supabase.from('agent_students').update(patch).eq('id', id) as any);
    setSavingId(null);
    if (error) {
      const hint = /column .* does not exist/i.test(error.message)
        ? ' — run the Phase 5/6 setup SQL from the Activation panel first.'
        : '';
      toast({ title: 'Update failed', description: error.message + hint, variant: 'destructive' });
    } else {
      setStudents(prev => prev.map(s => s.id === id ? { ...s, ...patch } : s));
    }
  };

  const summary = useMemo(() => {
    let pending = 0, cleared = 0, lockedAmt = 0, clearedAmt = 0;
    students.forEach(s => {
      const tuition = Number(s.tuition_paid || 0);
      const { rate } = tierFor(s.course_name);
      const commission = tuition * rate;
      const isCleared = !!(s.fee_paid && s.arrived_at_institute && s.biometrics_completed);
      if (isCleared) { cleared++; clearedAmt += commission; }
      else            { pending++; lockedAmt += commission; }
    });
    return { pending, cleared, lockedAmt, clearedAmt, total: students.length };
  }, [students]);

  if (loading) return (
    <Card><CardContent className="py-8 text-center"><Loader2 className="w-5 h-5 animate-spin mx-auto text-muted-foreground" /></CardContent></Card>
  );

  return (
    <div className="space-y-4">
      {/* Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-xl border border-border bg-card p-3">
          <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Students</p>
          <p className="text-2xl font-black text-foreground">{summary.total}</p>
        </div>
        <div className="rounded-xl border border-amber-200 bg-amber-50 dark:bg-amber-950/20 p-3">
          <p className="text-[10px] font-bold uppercase tracking-widest text-amber-700 dark:text-amber-400">Pending</p>
          <p className="text-2xl font-black text-amber-800 dark:text-amber-300">{summary.pending}</p>
          <p className="text-[10px] text-amber-700 dark:text-amber-400 mt-0.5 font-mono">{fmtGBP(summary.lockedAmt)} locked</p>
        </div>
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 dark:bg-emerald-950/20 p-3">
          <p className="text-[10px] font-bold uppercase tracking-widest text-emerald-700 dark:text-emerald-400">Cleared</p>
          <p className="text-2xl font-black text-emerald-800 dark:text-emerald-300">{summary.cleared}</p>
          <p className="text-[10px] text-emerald-700 dark:text-emerald-400 mt-0.5 font-mono">{fmtGBP(summary.clearedAmt)} ready</p>
        </div>
        <div className="rounded-xl border border-emerald-300 bg-gradient-to-br from-emerald-500 to-emerald-600 text-white p-3">
          <p className="text-[10px] font-bold uppercase tracking-widest text-emerald-50/90">Cleared Payout</p>
          <p className="text-2xl font-black">{fmtGBP(summary.clearedAmt)}</p>
          <p className="text-[10px] text-emerald-50/90 mt-0.5">Annual · 30 March</p>
        </div>
      </div>

      <div className="rounded-lg border border-amber-200 bg-amber-50 dark:bg-amber-950/20 p-2.5 text-[11px] text-amber-800 dark:text-amber-300 flex items-start gap-2">
        <AlertTriangle size={14} className="shrink-0 mt-0.5" />
        <span>
          <strong>Triple-Lock Payout Policy.</strong> Commission per student is locked until the admin confirms
          <em> Fee Paid, Arrived at Institute,</em> and <em>Biometrics &amp; Official Enrolment</em>. Cleared commissions
          are processed and disbursed annually on <strong>30 March</strong>.
        </span>
      </div>

      {/* Roster */}
      {students.length === 0 ? (
        <Card><CardContent className="py-10 text-center text-sm text-muted-foreground">
          {mode === 'agent'
            ? 'You have not submitted any students yet. Use “Submit New Student” to add your first application.'
            : 'This agent has not submitted any students yet.'}
        </CardContent></Card>
      ) : (
        <div className="space-y-3">
          {students.map(s => {
            const tier = tierFor(s.course_name);
            const tuition = Number(s.tuition_paid || 0);
            const commission = tuition * tier.rate;
            const allChecks = !!(s.fee_paid && s.arrived_at_institute && s.biometrics_completed);
            const checkedCount = LOCK_KEYS.filter(k => !!s[k.key]).length;

            return (
              <Card key={s.id} className={allChecks ? 'border-emerald-300/70' : 'border-border'}>
                <CardContent className="p-4 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold text-foreground truncate">
                        {s.first_name} {s.last_name}
                        {s.reference_number && <span className="ml-2 text-[10px] font-mono text-muted-foreground">({s.reference_number})</span>}
                      </p>
                      <p className="text-xs text-muted-foreground flex items-center gap-1.5 mt-0.5">
                        <GraduationCap size={11} /> {s.course_name || '—'}
                        <span className="px-1.5 py-0.5 rounded bg-muted text-[9px] font-bold uppercase">{tier.label} · {(tier.rate * 100).toFixed(0)}%</span>
                      </p>
                      <p className="text-[10px] text-muted-foreground mt-0.5 capitalize">Status: {s.status || 'submitted'}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Commission</p>
                      {allChecks ? (
                        <p className="text-lg font-black text-emerald-700 dark:text-emerald-400 flex items-center gap-1 justify-end">
                          <ShieldCheck size={14} /> {fmtGBP(commission)}
                        </p>
                      ) : (
                        <p className="text-lg font-black text-muted-foreground flex items-center gap-1 justify-end opacity-70">
                          <Lock size={14} /> {fmtGBP(commission)}
                        </p>
                      )}
                      <p className="text-[10px] text-muted-foreground">{allChecks ? 'Cleared' : `Locked · ${checkedCount}/3`}</p>
                    </div>
                  </div>

                  {/* Tuition input (admin) / display (agent) */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 items-end">
                    <div className="sm:col-span-1">
                      <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Tuition Paid (GBP)</label>
                      {mode === 'admin' ? (
                        <Input
                          type="number"
                          min={0}
                          step={50}
                          defaultValue={tuition}
                          disabled={savingId === s.id}
                          onBlur={e => {
                            const v = Number(e.target.value || 0);
                            if (v !== tuition) updateStudent(s.id, { tuition_paid: v });
                          }}
                          className="h-9 text-sm font-mono"
                        />
                      ) : (
                        <p className="font-mono text-sm font-semibold text-foreground">{fmtGBP(tuition)}</p>
                      )}
                    </div>
                    <div className="sm:col-span-2 grid grid-cols-3 gap-2">
                      {LOCK_KEYS.map(({ key, label, icon: Icon }) => {
                        const on = !!s[key];
                        const interactive = mode === 'admin';
                        return (
                          <button
                            key={key}
                            type="button"
                            disabled={!interactive || savingId === s.id}
                            onClick={() => interactive && updateStudent(s.id, { [key]: !on })}
                            className={`relative rounded-lg border px-2 py-2 text-left transition-all ${on
                              ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-300'
                              : 'bg-muted/40 border-border text-muted-foreground'} ${interactive ? 'hover:shadow-sm cursor-pointer' : 'cursor-default'}`}
                          >
                            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide">
                              <Icon size={10} /> {label}
                            </div>
                            <div className="flex items-center justify-between mt-1">
                              <span className="text-[10px]">{on ? 'Confirmed' : 'Pending'}</span>
                              {on && <CheckCircle2 size={12} className="text-emerald-600" />}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <PhaseNoteBox
        agentApplicationId={app.id}
        phaseIdentifier="ledger"
        mode={mode}
        phaseLabel="Commission & Portfolio Ledger"
      />
    </div>
  );
};

export default AgentLedgerPanel;
