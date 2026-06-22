import { useEffect, useMemo, useRef, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { MessageSquare, Send, Loader2, ShieldCheck, User } from 'lucide-react';

interface PhaseNote {
  id: string;
  agent_application_id: string;
  phase_identifier: string;
  sender_role: 'admin' | 'agent';
  sender_user_id: string | null;
  message_text: string;
  created_at: string;
}

interface Props {
  /** agent_applications.id */
  agentApplicationId: string;
  /** e.g. 'kyc', 'agreement', 'certification', 'activation', 'ledger' */
  phaseIdentifier: string;
  /** Who is viewing/posting in this panel */
  mode: 'admin' | 'agent';
  /** Optional human label shown in the header */
  phaseLabel?: string;
}

const PhaseNoteBox = ({ agentApplicationId, phaseIdentifier, mode, phaseLabel }: Props) => {
  const { toast } = useToast();
  const [notes, setNotes] = useState<PhaseNote[]>([]);
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const load = async () => {
    setLoading(true);
    const { data, error } = await (supabase
      .from('phase_notes')
      .select('*')
      .eq('agent_application_id', agentApplicationId)
      .eq('phase_identifier', phaseIdentifier)
      .order('created_at', { ascending: true }) as any);
    setLoading(false);
    if (error) {
      // Silent fail on read — most often just "no rows" or RLS during initial load
      return;
    }
    setNotes((data || []) as PhaseNote[]);
    // Defer scroll until after paint
    requestAnimationFrame(() => {
      if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    });
  };

  useEffect(() => {
    if (!agentApplicationId || !phaseIdentifier) return;
    load();

    const channel = supabase
      .channel(`phase_notes:${agentApplicationId}:${phaseIdentifier}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'phase_notes',
          filter: `agent_application_id=eq.${agentApplicationId}`,
        },
        (payload: any) => {
          const n = payload.new as PhaseNote;
          if (n.phase_identifier !== phaseIdentifier) return;
          setNotes(prev => (prev.some(p => p.id === n.id) ? prev : [...prev, n]));
          requestAnimationFrame(() => {
            if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
          });
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [agentApplicationId, phaseIdentifier]);

  const send = async () => {
    const text = draft.trim();
    if (text.length === 0) return;
    if (text.length > 4000) {
      toast({ title: 'Note too long', description: 'Please keep notes under 4,000 characters.', variant: 'destructive' });
      return;
    }
    setSending(true);
    const { data: userData } = await supabase.auth.getUser();
    const uid = userData?.user?.id;
    if (!uid) {
      setSending(false);
      toast({ title: 'Not signed in', description: 'Please sign in to post a note.', variant: 'destructive' });
      return;
    }
    const { error } = await (supabase
      .from('phase_notes')
      .insert({
        agent_application_id: agentApplicationId,
        phase_identifier: phaseIdentifier,
        sender_role: mode,
        sender_user_id: uid,
        message_text: text,
      }) as any);
    setSending(false);
    if (error) {
      toast({ title: 'Failed to send note', description: error.message, variant: 'destructive' });
      return;
    }
    setDraft('');
    // Realtime will push the row; also refresh for the sender immediately
    load();
  };

  const headerLabel = useMemo(() => {
    const base = 'Phase Notes & Feedback';
    return phaseLabel ? `${base} — ${phaseLabel}` : base;
  }, [phaseLabel]);

  return (
    <div className="mt-4 rounded-lg border border-border bg-muted/30 overflow-hidden">
      <div className="px-3 py-2 border-b border-border bg-card flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs font-bold text-foreground">
          <MessageSquare size={13} className="text-amber-600" />
          {headerLabel}
        </div>
        <span className="text-[10px] uppercase tracking-widest text-muted-foreground">
          {notes.length} {notes.length === 1 ? 'note' : 'notes'}
        </span>
      </div>

      <div
        ref={scrollRef}
        className="max-h-64 overflow-y-auto p-3 space-y-2 bg-card"
      >
        {loading ? (
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Loader2 size={12} className="animate-spin" /> Loading notes…
          </div>
        ) : notes.length === 0 ? (
          <p className="text-xs text-muted-foreground italic">
            No notes yet. Use the box below to leave a question or feedback for this phase.
          </p>
        ) : (
          notes.map(n => {
            const mine = n.sender_role === mode;
            const isAdmin = n.sender_role === 'admin';
            return (
              <div key={n.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={[
                    'max-w-[85%] rounded-lg px-3 py-2 text-xs shadow-sm border',
                    isAdmin
                      ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-100'
                      : 'bg-sky-50 dark:bg-sky-950/30 border-sky-200 dark:border-sky-800 text-sky-900 dark:text-sky-100',
                  ].join(' ')}
                >
                  <div className="flex items-center gap-1 mb-1 text-[10px] uppercase tracking-widest font-bold opacity-80">
                    {isAdmin ? <ShieldCheck size={10} /> : <User size={10} />}
                    {isAdmin ? 'OSCT Admin' : 'Agent'}
                    <span className="opacity-60 ml-1">
                      · {new Date(n.created_at).toLocaleString('en-GB')}
                    </span>
                  </div>
                  <p className="whitespace-pre-wrap leading-relaxed">{n.message_text}</p>
                </div>
              </div>
            );
          })
        )}
      </div>

      <div className="p-3 border-t border-border bg-muted/30 space-y-2">
        <Textarea
          value={draft}
          onChange={e => setDraft(e.target.value)}
          placeholder={
            mode === 'admin'
              ? 'Leave a note or request a modification from the agent…'
              : 'Ask a question or reply to the OSCT admin…'
          }
          className="min-h-[72px] text-xs bg-background"
          maxLength={4000}
        />
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] text-muted-foreground">
            {draft.length}/4000
          </span>
          <Button
            size="sm"
            onClick={send}
            disabled={sending || draft.trim().length === 0}
            className="bg-amber-600 hover:bg-amber-700 text-white"
          >
            {sending ? <Loader2 size={12} className="mr-1 animate-spin" /> : <Send size={12} className="mr-1" />}
            Send Note
          </Button>
        </div>
      </div>
    </div>
  );
};

export default PhaseNoteBox;
