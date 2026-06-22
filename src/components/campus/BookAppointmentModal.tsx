import { useState } from 'react';
import { z } from 'zod';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { CalendarCheck } from 'lucide-react';

const PURPOSES = ['Campus Tour', 'Clinic', 'Counseling', 'Admissions', 'Other'];

const schema = z.object({
  student_name: z.string().trim().min(1, 'Name required').max(100),
  email: z.string().trim().email('Invalid email').max(255),
  phone: z.string().trim().min(5, 'Phone required').max(30),
  purpose: z.string().min(1, 'Purpose required'),
  preferred_date: z.string().min(1, 'Date required'),
  preferred_time: z.string().min(1, 'Time required'),
  notes: z.string().max(500).optional(),
});

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function BookAppointmentModal({ open, onOpenChange }: Props) {
  const { toast } = useToast();
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    student_name: '', email: '', phone: '', purpose: 'Campus Tour',
    preferred_date: '', preferred_time: '', notes: '',
  });

  const update = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }));

  const reset = () => setForm({
    student_name: '', email: '', phone: '', purpose: 'Campus Tour',
    preferred_date: '', preferred_time: '', notes: '',
  });

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = schema.safeParse(form);
    if (!parsed.success) {
      toast({ title: 'Please check the form', description: parsed.error.issues[0]?.message, variant: 'destructive' });
      return;
    }
    setSubmitting(true);
    const { error } = await (supabase.from('appointments') as any).insert(parsed.data);
    setSubmitting(false);
    if (error) {
      toast({ title: 'Booking failed', description: error.message, variant: 'destructive' });
      return;
    }
    toast({ title: 'Appointment booked', description: 'We will confirm shortly via email.' });
    reset();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><CalendarCheck size={18} className="text-primary" /> Book an Appointment</DialogTitle>
          <DialogDescription>Reserve a slot with our campus team.</DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-3">
          <div>
            <Label htmlFor="ap-name">Student Name</Label>
            <Input id="ap-name" value={form.student_name} onChange={e => update('student_name', e.target.value)} maxLength={100} required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="ap-email">Email</Label>
              <Input id="ap-email" type="email" value={form.email} onChange={e => update('email', e.target.value)} maxLength={255} required />
            </div>
            <div>
              <Label htmlFor="ap-phone">Phone</Label>
              <Input id="ap-phone" value={form.phone} onChange={e => update('phone', e.target.value)} maxLength={30} required />
            </div>
          </div>
          <div>
            <Label htmlFor="ap-purpose">Purpose</Label>
            <select id="ap-purpose" value={form.purpose} onChange={e => update('purpose', e.target.value)}
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm">
              {PURPOSES.map(p => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="ap-date">Preferred Date</Label>
              <Input id="ap-date" type="date" value={form.preferred_date} onChange={e => update('preferred_date', e.target.value)} required />
            </div>
            <div>
              <Label htmlFor="ap-time">Preferred Time</Label>
              <Input id="ap-time" type="time" value={form.preferred_time} onChange={e => update('preferred_time', e.target.value)} required />
            </div>
          </div>
          <div>
            <Label htmlFor="ap-notes">Notes (optional)</Label>
            <Textarea id="ap-notes" value={form.notes} onChange={e => update('notes', e.target.value)} maxLength={500} rows={2} />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={submitting}>{submitting ? 'Submitting…' : 'Book Appointment'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
