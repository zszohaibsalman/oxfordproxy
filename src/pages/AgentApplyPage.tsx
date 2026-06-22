import { useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Handshake, Building2, User, Mail, Phone, Globe, Briefcase, MessageSquare } from 'lucide-react';
import SEOHead from '@/components/shared/SEOHead';

const AgentApplyPage = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    company_name: '',
    contact_person: '',
    email: '',
    phone: '',
    country: '',
    website: '',
    experience_years: '',
    message: '',
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      toast({ title: 'Please sign in first', variant: 'destructive' });
      navigate('/auth');
      return;
    }
    if (!form.company_name || !form.contact_person || !form.email) {
      toast({ title: 'Please fill required fields', variant: 'destructive' });
      return;
    }
    setSubmitting(true);
    const { error } = await supabase.from('agent_applications').insert({
      user_id: user.id,
      ...form,
    } as any);
    setSubmitting(false);
    if (error) {
      toast({ title: 'Error submitting application', description: error.message, variant: 'destructive' });
    } else {
      toast({ title: 'Partnership application submitted!', description: 'We will review your application and get back to you.' });
      navigate('/agents');
    }
  };

  return (
    <div className="animate-fadeIn pb-12 font-sans max-w-2xl mx-auto px-4">
      <SEOHead title="Agent Application" description="Apply to become an authorised recruitment agent for Oxford Skills Center of Technology." />
      
      <div className="text-center mb-8 pt-6">
        <div className="inline-flex items-center gap-2 bg-primary/10 text-primary px-4 py-2 rounded-full mb-4">
          <Handshake className="w-5 h-5" />
          <span className="font-semibold text-sm">Agent Partnership Application</span>
        </div>
        <h1 className="text-3xl font-bold text-foreground">Become Our Partner</h1>
        <p className="text-muted-foreground mt-2">Fill in your details to apply as an official Oxford Skills Center representative.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Building2 className="w-5 h-5" /> Company Details</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="flex items-center gap-1"><Building2 className="w-4 h-4" /> Company / Agency Name *</Label>
                <Input name="company_name" value={form.company_name} onChange={handleChange} required />
              </div>
              <div className="space-y-2">
                <Label className="flex items-center gap-1"><User className="w-4 h-4" /> Contact Person *</Label>
                <Input name="contact_person" value={form.contact_person} onChange={handleChange} required />
              </div>
              <div className="space-y-2">
                <Label className="flex items-center gap-1"><Mail className="w-4 h-4" /> Email *</Label>
                <Input name="email" type="email" value={form.email} onChange={handleChange} required />
              </div>
              <div className="space-y-2">
                <Label className="flex items-center gap-1"><Phone className="w-4 h-4" /> Phone</Label>
                <Input name="phone" value={form.phone} onChange={handleChange} />
              </div>
              <div className="space-y-2">
                <Label className="flex items-center gap-1"><Globe className="w-4 h-4" /> Country</Label>
                <Input name="country" value={form.country} onChange={handleChange} />
              </div>
              <div className="space-y-2">
                <Label className="flex items-center gap-1"><Globe className="w-4 h-4" /> Website</Label>
                <Input name="website" value={form.website} onChange={handleChange} />
              </div>
              <div className="space-y-2">
                <Label className="flex items-center gap-1"><Briefcase className="w-4 h-4" /> Years of Experience</Label>
                <Input name="experience_years" value={form.experience_years} onChange={handleChange} />
              </div>
            </div>
            <div className="space-y-2">
              <Label className="flex items-center gap-1"><MessageSquare className="w-4 h-4" /> Why do you want to partner with us?</Label>
              <Textarea name="message" value={form.message} onChange={handleChange} rows={4} />
            </div>
            <Button type="submit" disabled={submitting} className="w-full">
              {submitting ? 'Submitting...' : 'Submit Partnership Application'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default AgentApplyPage;
