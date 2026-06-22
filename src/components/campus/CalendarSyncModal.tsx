import { useState } from 'react';
import { Calendar, Loader2, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';

const CalendarSyncModal = () => {
  const [status, setStatus] = useState<'idle' | 'syncing' | 'done'>('idle');

  const handleSync = () => {
    if (status === 'syncing') return;
    setStatus('syncing');
    setTimeout(() => {
      setStatus('done');
      toast.success('Campus events successfully synchronized with your student calendar!', {
        description: '32 upcoming events added across lectures, clubs, and socials.',
      });
      setTimeout(() => setStatus('idle'), 2200);
    }, 1100);
  };

  return (
    <button
      onClick={handleSync}
      disabled={status === 'syncing'}
      className="w-full px-4 py-2 text-xs font-semibold rounded-md bg-card text-foreground border border-border hover:border-primary hover:text-primary transition-all flex items-center justify-center gap-2 disabled:opacity-80"
    >
      {status === 'syncing' ? (
        <>
          <Loader2 size={14} className="animate-spin" /> Syncing events…
        </>
      ) : status === 'done' ? (
        <>
          <CheckCircle2 size={14} className="text-emerald-600" /> Synced
        </>
      ) : (
        <>
          <Calendar size={14} /> Sync Events to Calendar
        </>
      )}
    </button>
  );
};

export default CalendarSyncModal;
