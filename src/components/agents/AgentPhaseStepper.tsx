import { CheckCircle2, Lock, Circle, ShieldCheck } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface PhaseInfo {
  id: number;
  title: string;
  short: string;
  description: string;
}

export const AGENT_PHASES: PhaseInfo[] = [
  { id: 1, title: 'Initial Application',  short: 'Apply',        description: 'Agent submits company details and creates an account.' },
  { id: 2, title: 'KYC Documents',        short: 'KYC',          description: 'Incorporation docs, Director & CEO IDs, tax docs, officer photos, contact details.' },
  { id: 3, title: 'Letter of Agreement',  short: 'Agreement',    description: 'Admin issues the partnership agreement; agent reads & digitally accepts in-app.' },
  { id: 4, title: 'Certification & ID',   short: 'Certify',      description: 'Admin activates the agent — OSCT-AGNT ID is issued and an official certificate is generated.' },
  { id: 5, title: 'Portal Activation',    short: 'Activate',     description: 'Admin unlocks the full Agent Portal for student submissions and commissions.' },
  { id: 6, title: 'Portal Live',          short: 'Live',         description: 'Agent submits student applications; all records are hard-linked to the agent ID.' },
];

export interface AgentPhaseState {
  currentPhase: number;            // 1-6 (next actionable; 6 means fully live)
  completed: number[];             // ids that are done
}

/**
 * Derive phase progress from an agent_applications row.
 * Read-only logic — kept here so admin & agent views stay in sync.
 */
export function deriveAgentPhases(app: any | null | undefined): AgentPhaseState {
  const completed = new Set<number>();
  if (!app) return { currentPhase: 1, completed: [] };

  // Phase 1: application row exists (and account creation is implicit — agent must log in to reach this UI)
  if (app.id) completed.add(1);
  // Phase 2: KYC submitted
  if (app.kyc_submitted_at) completed.add(2);
  // Phase 3: agreement signed
  if (app.agreement_signed_at) completed.add(3);
  // Phase 4: agent ID issued + certificate generated
  if (app.agent_code && app.certificate_url) completed.add(4);
  // Phase 5: portal activated by admin
  if (app.onboarding_status === 'active') completed.add(5);
  // Phase 6: live (treated as complete once portal is active and agent_code exists)
  if (app.onboarding_status === 'active' && app.agent_code) completed.add(6);

  let current = 6;
  for (let i = 1; i <= 6; i++) {
    if (!completed.has(i)) { current = i; break; }
  }
  return { currentPhase: current, completed: Array.from(completed).sort() };
}

interface Props {
  app: any | null;
  mode: 'agent' | 'admin';
  onPhaseClick?: (phaseId: number) => void;
  selectedPhase?: number;
}

const AgentPhaseStepper = ({ app, mode, onPhaseClick, selectedPhase }: Props) => {
  const { currentPhase, completed } = deriveAgentPhases(app);
  const completedSet = new Set(completed);
  const allDone = completedSet.size === 6;

  const phaseStatus = (id: number): 'done' | 'current' | 'locked' => {
    if (completedSet.has(id)) return 'done';
    if (id === currentPhase) return 'current';
    return 'locked';
  };

  const canInteract = (id: number) => {
    if (mode === 'admin') return true;             // admin override
    return id === currentPhase || completedSet.has(id);
  };

  return (
    <div className="bg-card border border-border rounded-2xl p-4 sm:p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3 mb-4">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Partnership Onboarding</p>
          <h3 className="text-base sm:text-lg font-bold text-foreground mt-0.5">
            {allDone ? 'Verified Partner — All 6 Phases Complete' : `Phase ${currentPhase} of 6 — ${AGENT_PHASES[currentPhase - 1]?.title}`}
          </h3>
        </div>
        {allDone && (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-gradient-to-r from-amber-400 to-amber-500 text-amber-950 text-[10px] font-bold uppercase tracking-wide shadow">
            <ShieldCheck size={11} /> Verified
          </span>
        )}
      </div>

      {/* Stepper row */}
      <ol className="flex items-start gap-1 sm:gap-2 overflow-x-auto pb-2 -mx-1 px-1">
        {AGENT_PHASES.map((p, idx) => {
          const status = phaseStatus(p.id);
          const interactive = canInteract(p.id);
          const isSelected = selectedPhase === p.id;
          return (
            <li key={p.id} className="flex-1 min-w-[88px] flex items-stretch">
              <button
                type="button"
                disabled={!interactive || !onPhaseClick}
                onClick={() => onPhaseClick?.(p.id)}
                className={cn(
                  'flex-1 flex flex-col items-center text-center gap-1.5 px-1 py-2 rounded-lg transition-all border',
                  isSelected && 'ring-2 ring-emerald-500 ring-offset-1',
                  status === 'done' && 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800',
                  status === 'current' && 'bg-amber-50 dark:bg-amber-950/30 border-amber-300 dark:border-amber-700 shadow-sm',
                  status === 'locked' && 'bg-muted/30 border-border opacity-70',
                  interactive && onPhaseClick && 'hover:shadow-md cursor-pointer',
                  !interactive && 'cursor-not-allowed',
                )}
              >
                <div
                  className={cn(
                    'w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border-2',
                    status === 'done' && 'bg-emerald-500 border-emerald-600 text-white',
                    status === 'current' && 'bg-amber-400 border-amber-500 text-amber-950 animate-pulse',
                    status === 'locked' && 'bg-muted border-border text-muted-foreground',
                  )}
                >
                  {status === 'done' ? <CheckCircle2 size={16} /> : status === 'locked' && mode === 'agent' ? <Lock size={13} /> : p.id}
                </div>
                <p className={cn(
                  'text-[10px] font-bold uppercase tracking-wide leading-tight',
                  status === 'done' && 'text-emerald-700 dark:text-emerald-400',
                  status === 'current' && 'text-amber-700 dark:text-amber-400',
                  status === 'locked' && 'text-muted-foreground',
                )}>{p.short}</p>
                <p className="text-[9px] text-muted-foreground hidden sm:block leading-tight">P{p.id}</p>
              </button>
              {idx < AGENT_PHASES.length - 1 && (
                <div className={cn(
                  'self-center h-0.5 w-1 sm:w-2 mx-0.5',
                  completedSet.has(p.id) ? 'bg-emerald-400' : 'bg-border'
                )} />
              )}
            </li>
          );
        })}
      </ol>

      {/* Active/selected phase detail */}
      <div className="mt-4 p-3 rounded-lg bg-muted/30 border border-border">
        {(() => {
          const focusId = selectedPhase ?? currentPhase;
          const phase = AGENT_PHASES[focusId - 1];
          if (!phase) return null;
          const status = phaseStatus(phase.id);
          return (
            <>
              <div className="flex items-center justify-between gap-2 mb-1">
                <p className="text-xs font-bold text-foreground">Phase {phase.id}: {phase.title}</p>
                <span className={cn(
                  'text-[10px] font-bold uppercase px-2 py-0.5 rounded-full',
                  status === 'done' && 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
                  status === 'current' && 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300',
                  status === 'locked' && 'bg-muted text-muted-foreground',
                )}>
                  {status === 'done' ? 'Completed' : status === 'current' ? 'In progress' : (mode === 'admin' ? 'Pending' : 'Locked')}
                </span>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">{phase.description}</p>
              {mode === 'agent' && status === 'locked' && (
                <p className="text-[11px] text-muted-foreground italic mt-2 flex items-center gap-1.5">
                  <Lock size={11} /> Complete the previous phases to unlock this step.
                </p>
              )}
            </>
          );
        })()}
      </div>
    </div>
  );
};

export default AgentPhaseStepper;
