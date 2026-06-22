import { useEffect, useState, useRef } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Users, FileText, PlusCircle, Clock, CheckCircle2, XCircle, Loader2,
  Handshake, Copy, Lock, Eye, EyeOff, MessageCircle, DollarSign,
  Search, Send, Bell, TrendingUp, AlertCircle, RefreshCw, Mail
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import StatusBadge from '@/components/shared/StatusBadge';
import SEOHead from '@/components/shared/SEOHead';
import AgentPhaseStepper, { AGENT_PHASES, deriveAgentPhases } from '@/components/agents/AgentPhaseStepper';
import AgentKycPanel from '@/components/agents/AgentKycPanel';
import AgentAgreementPanel from '@/components/agents/AgentAgreementPanel';
import AgentCertificatePanel from '@/components/agents/AgentCertificatePanel';
import AgentActivationPanel from '@/components/agents/AgentActivationPanel';
import AgentLedgerPanel from '@/components/agents/AgentLedgerPanel';

const TABS = [
  { id: 'overview', label: 'Overview', icon: TrendingUp },
  { id: 'students', label: 'Students', icon: Users },
  { id: 'commission', label: 'Commission', icon: DollarSign },
  { id: 'messages', label: 'Messages', icon: MessageCircle },
];

const STATUS_COLORS: Record<string, string> = {
  submitted: 'bg-blue-100 text-blue-700',
  approved: 'bg-emerald-100 text-emerald-700',
  rejected: 'bg-red-100 text-red-700',
  enrolled: 'bg-purple-100 text-purple-700',
  'under review': 'bg-amber-100 text-amber-700',
};

const AgentPortalPage = () => {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [agentApp, setAgentApp] = useState<any>(null);
  const [students, setStudents] = useState<any[]>([]);
  const [messages, setMessages] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [search, setSearch] = useState('');

  // Password change
  const [mustChangePassword, setMustChangePassword] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);

  // Messaging
  const [msgSubject, setMsgSubject] = useState('');
  const [msgBody, setMsgBody] = useState('');
  const [sendingMsg, setSendingMsg] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!authLoading && !user) { navigate('/auth'); return; }
    if (user) {
      if (user.user_metadata?.must_change_password) setMustChangePassword(true);
      fetchData();
    }
  }, [user, authLoading]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const fetchData = async () => {
    setLoading(true);
    const userEmail = user?.email?.trim();
    const filters = [`user_id.eq.${user!.id}`];
    if (userEmail) filters.push(`email.ilike.${userEmail}`);
    const { data: apps } = await (supabase
      .from('agent_applications')
      .select('*')
      .or(filters.join(','))
      .order('created_at', { ascending: false })
      .limit(1) as any);
    if (apps && apps.length > 0) {
      if (!apps[0].user_id) {
        await (supabase.from('agent_applications').update({ user_id: user!.id }).eq('id', apps[0].id) as any);
        apps[0].user_id = user!.id;
      }
      setAgentApp(apps[0]);
      if (apps[0].status === 'approved') {
        const [studs, msgs] = await Promise.all([
          (supabase.from('agent_students').select('*').eq('agent_user_id', user!.id).order('created_at', { ascending: false }) as any),
          (supabase.from('agent_messages').select('*').eq('agent_user_id', user!.id).order('created_at', { ascending: true }) as any),
        ]);
        setStudents(studs.data || []);
        setMessages(msgs.data || []);
        // Mark admin messages as read
        const unread = (msgs.data || []).filter((m: any) => m.direction === 'admin_to_agent' && !m.read_by_agent);
        if (unread.length > 0) {
          await (supabase.from('agent_messages').update({ read_by_agent: true }).in('id', unread.map((m: any) => m.id)) as any);
        }
      }
    }
    setLoading(false);
  };

  const handleChangePassword = async () => {
    if (newPassword.length < 6) { toast({ title: 'Password must be at least 6 characters', variant: 'destructive' }); return; }
    if (newPassword !== confirmPassword) { toast({ title: 'Passwords do not match', variant: 'destructive' }); return; }
    setChangingPassword(true);
    const { error } = await supabase.auth.updateUser({ password: newPassword, data: { must_change_password: false } });
    setChangingPassword(false);
    if (error) toast({ title: 'Error', description: error.message, variant: 'destructive' });
    else { setMustChangePassword(false); toast({ title: 'Password changed!' }); }
  };

  const sendMessage = async () => {
    if (!msgSubject.trim() || !msgBody.trim()) { toast({ title: 'Please fill in subject and message', variant: 'destructive' }); return; }
    setSendingMsg(true);
    const { error } = await (supabase.from('agent_messages').insert({
      agent_user_id: user!.id,
      agent_code: agentApp?.agent_code || '',
      direction: 'agent_to_admin',
      subject: msgSubject.trim(),
      body: msgBody.trim(),
    }) as any);
    if (error) toast({ title: 'Failed to send', description: error.message, variant: 'destructive' });
    else {
      toast({ title: '✉ Message sent to admin' });
      setMsgSubject('');
      setMsgBody('');
      await fetchData();
    }
    setSendingMsg(false);
  };

  const copyCode = () => {
    if (agentApp?.agent_code) { navigator.clipboard.writeText(agentApp.agent_code); toast({ title: 'Agent code copied!' }); }
  };

  if (authLoading || loading) return (
    <div className="min-h-screen flex items-center justify-center">
      <SEOHead title="Agent Portal" description="Authorised agent portal for managing student referrals and applications at Oxford Skills Center of Technology." />
      
      <Loader2 className="w-8 h-8 animate-spin text-primary" />
    </div>
  );

  // Force password change
  if (mustChangePassword) return (
    <div className="animate-fadeIn min-h-[60vh] flex items-center justify-center px-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center space-y-2">
          <div className="mx-auto w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center"><Lock className="w-8 h-8 text-primary" /></div>
          <CardTitle className="text-2xl">Change Your Password</CardTitle>
          <p className="text-sm text-muted-foreground">For security, please set a new password before accessing the portal.</p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>New Password</Label>
            <div className="relative">
              <Input type={showNew ? 'text' : 'password'} value={newPassword} onChange={e => setNewPassword(e.target.value)} placeholder="Min 6 characters" />
              <button type="button" onClick={() => setShowNew(!showNew)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">{showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}</button>
            </div>
          </div>
          <div className="space-y-2">
            <Label>Confirm Password</Label>
            <div className="relative">
              <Input type={showConfirm ? 'text' : 'password'} value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} placeholder="Re-enter password" />
              <button type="button" onClick={() => setShowConfirm(!showConfirm)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">{showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}</button>
            </div>
          </div>
          <Button onClick={handleChangePassword} disabled={changingPassword} className="w-full">{changingPassword ? 'Updating...' : 'Set New Password'}</Button>
        </CardContent>
      </Card>
    </div>
  );

  if (!agentApp) return (
    <div className="animate-fadeIn pb-12 font-sans max-w-2xl mx-auto px-4 text-center pt-20">
      <Handshake className="w-16 h-16 mx-auto text-primary mb-4" />
      <h1 className="text-2xl font-bold mb-2">Agent Portal</h1>
      <p className="text-muted-foreground mb-6">You haven't applied for partnership yet.</p>
      <Button onClick={() => navigate('/agents/apply')}>Apply for Partnership</Button>
    </div>
  );

  // Master portal lock — blocked / removed agents cannot use the portal
  if (agentApp.portal_status === 'blocked' || agentApp.portal_status === 'removed') return (
    <div className="animate-fadeIn pb-12 font-sans max-w-2xl mx-auto px-4 text-center pt-20">
      <Lock className="w-16 h-16 mx-auto text-destructive mb-4" />
      <h1 className="text-2xl font-bold mb-2">Portal Access Suspended</h1>
      <p className="text-muted-foreground">Your portal access has been temporarily suspended. Please contact administration.</p>
    </div>
  );

  if (agentApp.status === 'rejected') return (
    <div className="animate-fadeIn pb-12 font-sans max-w-2xl mx-auto px-4 text-center pt-20">
      <XCircle className="w-16 h-16 mx-auto text-destructive mb-4" />
      <h1 className="text-2xl font-bold mb-2">Application Not Approved</h1>
      <p className="text-muted-foreground mb-2">Unfortunately your application was not approved.</p>
      {agentApp.admin_notes && <p className="text-sm italic text-muted-foreground">Note: {agentApp.admin_notes}</p>}
    </div>
  );

  // Onboarding dashboard — shown until all 6 phases are complete & portal status === 'active'
  const phaseState = deriveAgentPhases(agentApp);
  const onboardingComplete = phaseState.completed.length === 6 && agentApp.onboarding_status === 'active';
  if (!onboardingComplete) return (
    <div className="animate-fadeIn pb-16 font-sans space-y-6 px-2 max-w-3xl mx-auto">
      <SEOHead title="Agent Onboarding" description="Complete your OSCT partnership onboarding." />
      <div className="bg-gradient-to-r from-slate-800 to-slate-700 rounded-2xl p-5 text-white shadow-lg">
        <div className="flex items-center gap-2 mb-1">
          <Handshake className="w-5 h-5 text-emerald-400" />
          <span className="text-xs font-bold uppercase tracking-widest text-slate-400">Agent Onboarding</span>
        </div>
        <h1 className="text-xl font-bold">Welcome, {agentApp.contact_person}</h1>
        <p className="text-slate-400 text-sm">{agentApp.company_name}</p>
      </div>

      <AgentPhaseStepper app={agentApp} mode="agent" />

      {phaseState.currentPhase === 2 ? (
        <AgentKycPanel app={agentApp} mode="agent" onChange={fetchData} />
      ) : phaseState.currentPhase === 3 ? (
        <AgentAgreementPanel app={agentApp} mode="agent" onChange={fetchData} />
      ) : phaseState.currentPhase === 4 ? (
        <AgentCertificatePanel app={agentApp} mode="agent" onChange={fetchData} />
      ) : phaseState.currentPhase === 5 ? (
        <AgentActivationPanel app={agentApp} mode="agent" onChange={fetchData} />
      ) : phaseState.currentPhase === 6 ? (
        <AgentActivationPanel app={agentApp} mode="agent" onChange={fetchData} />
      ) : (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Next Step</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-foreground font-semibold mb-1">
              Phase {phaseState.currentPhase}: {AGENT_PHASES[phaseState.currentPhase - 1]?.title}
            </p>
            <p className="text-xs text-muted-foreground mb-4">{AGENT_PHASES[phaseState.currentPhase - 1]?.description}</p>
            <div className="rounded-lg border border-dashed border-border bg-muted/30 p-4 text-center text-xs text-muted-foreground">
              <Clock className="w-5 h-5 mx-auto mb-2 opacity-50" />
              The interactive workflow for this phase will appear here once your admin enables it. You'll receive a notification.
            </div>
          </CardContent>
        </Card>
      )}

      {/* Always show submitted KYC (read-only) once past phase 2 */}
      {phaseState.currentPhase > 2 && agentApp.kyc_submitted_at && (
        <AgentKycPanel app={agentApp} mode="agent" onChange={fetchData} />
      )}

      {/* Always show signed agreement (read-only) once past phase 3 */}
      {phaseState.currentPhase > 3 && agentApp.agreement_signed_at && (
        <AgentAgreementPanel app={agentApp} mode="agent" onChange={fetchData} />
      )}

      {/* Always show issued certificate once past phase 4 */}
      {phaseState.currentPhase > 4 && agentApp.certificate_url && !agentApp.certificate_url.startsWith('pending://') && (
        <AgentCertificatePanel app={agentApp} mode="agent" onChange={fetchData} />
      )}
    </div>
  );

  // === Approved — full portal ===
  const commissionRate = agentApp.commission_rate ?? 10;
  const enrolledStudents = students.filter(s => ['enrolled', 'approved', 'unconditional issued', 'cas statement issued'].includes((s.status || '').toLowerCase()));
  const pendingStudents = students.filter(s => ['submitted', 'under review', 'under analysis'].includes((s.status || '').toLowerCase()));
  const unreadFromAdmin = messages.filter(m => m.direction === 'admin_to_agent' && !m.read_by_agent).length;

  const filteredStudents = students.filter(s =>
    !search || `${s.first_name} ${s.last_name} ${s.email} ${s.course_name} ${s.reference_number}`.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="animate-fadeIn pb-16 font-sans space-y-6 px-2 max-w-5xl mx-auto">
      {/* Header */}
      <div className="bg-gradient-to-r from-slate-800 to-slate-700 rounded-2xl p-5 text-white shadow-lg">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Handshake className="w-5 h-5 text-emerald-400" />
              <span className="text-xs font-bold uppercase tracking-widest text-slate-400">Agent Portal</span>
            </div>
            <h1 className="text-xl font-bold">{agentApp.contact_person}</h1>
            <p className="text-slate-400 text-sm">{agentApp.company_name}</p>
          </div>
          <div className="flex items-center gap-2">
            <div className="bg-white/10 rounded-xl px-4 py-2 font-mono text-sm tracking-widest border border-white/20">{agentApp.agent_code}</div>
            <button onClick={copyCode} className="bg-white/10 hover:bg-white/20 p-2 rounded-lg transition-colors border border-white/20"><Copy className="w-4 h-4" /></button>
            <Button size="sm" onClick={() => navigate('/agents/portal/submit-student')} className="bg-emerald-500 hover:bg-emerald-600 text-white border-0">
              <PlusCircle className="w-4 h-4 mr-1.5" /> Submit Student
            </Button>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-muted/50 rounded-xl p-1 border border-border">
        {TABS.map(tab => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          const showBadge = tab.id === 'messages' && unreadFromAdmin > 0;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all relative ${isActive ? 'bg-white dark:bg-slate-800 text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
            >
              <Icon size={14} />
              <span className="hidden sm:inline">{tab.label}</span>
              {showBadge && <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-red-500 text-white text-[9px] font-bold flex items-center justify-center">{unreadFromAdmin}</span>}
            </button>
          );
        })}
      </div>

      {/* ===== OVERVIEW TAB ===== */}
      {activeTab === 'overview' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: 'Total Students', value: students.length, icon: Users, color: 'text-blue-600', bg: 'bg-blue-50 dark:bg-blue-950/20' },
              { label: 'Enrolled', value: enrolledStudents.length, icon: CheckCircle2, color: 'text-emerald-600', bg: 'bg-emerald-50 dark:bg-emerald-950/20' },
              { label: 'In Progress', value: pendingStudents.length, icon: Clock, color: 'text-amber-600', bg: 'bg-amber-50 dark:bg-amber-950/20' },
              { label: 'Commission Rate', value: `${commissionRate}%`, icon: DollarSign, color: 'text-purple-600', bg: 'bg-purple-50 dark:bg-purple-950/20' },
            ].map(stat => (
              <div key={stat.label} className={`${stat.bg} rounded-xl p-4 border border-border`}>
                <stat.icon size={18} className={`${stat.color} mb-2`} />
                <p className="text-xl font-bold text-foreground">{stat.value}</p>
                <p className="text-[11px] text-muted-foreground">{stat.label}</p>
              </div>
            ))}
          </div>

          {/* Recent students */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center justify-between">
                <span>Recent Submissions</span>
                <button onClick={() => setActiveTab('students')} className="text-xs text-primary font-normal hover:underline">View all →</button>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {students.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground text-sm">
                  <Users className="w-8 h-8 mx-auto mb-2 opacity-30" />
                  No students submitted yet.
                  <div className="mt-3"><Button size="sm" onClick={() => navigate('/agents/portal/submit-student')}><PlusCircle className="w-3.5 h-3.5 mr-1.5" /> Submit First Student</Button></div>
                </div>
              ) : (
                <div className="space-y-2">
                  {students.slice(0, 5).map(s => (
                    <div key={s.id} className="flex items-center justify-between gap-3 py-2 border-b border-border last:border-0">
                      <div>
                        <p className="text-sm font-semibold">{s.first_name} {s.last_name}</p>
                        <p className="text-xs text-muted-foreground">{s.course_name || '—'} · <span className="font-mono">{s.reference_number}</span></p>
                      </div>
                      <span className={`text-[10px] font-bold px-2 py-1 rounded-full ${STATUS_COLORS[(s.status || '').toLowerCase()] || 'bg-muted text-muted-foreground'}`}>{s.status}</span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Quick links */}
          <div className="grid grid-cols-2 gap-3">
            <button onClick={() => { setActiveTab('messages'); }} className="flex items-center gap-3 p-4 rounded-xl border border-border bg-card hover:bg-muted/40 transition-colors text-left">
              <div className="w-9 h-9 rounded-lg bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center shrink-0"><MessageCircle size={16} className="text-blue-600" /></div>
              <div><p className="text-sm font-semibold">Message Admin</p><p className="text-xs text-muted-foreground">Get support or ask questions</p></div>
            </button>
            <button onClick={() => { setActiveTab('commission'); }} className="flex items-center gap-3 p-4 rounded-xl border border-border bg-card hover:bg-muted/40 transition-colors text-left">
              <div className="w-9 h-9 rounded-lg bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center shrink-0"><DollarSign size={16} className="text-emerald-600" /></div>
              <div><p className="text-sm font-semibold">Commission Summary</p><p className="text-xs text-muted-foreground">View your earnings history</p></div>
            </button>
          </div>
        </div>
      )}

      {/* ===== STUDENTS TAB ===== */}
      {activeTab === 'students' && (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input placeholder="Search by name, email, course, reference…" value={search} onChange={e => setSearch(e.target.value)} className="pl-8 text-sm" />
            </div>
            <Button size="sm" onClick={() => navigate('/agents/portal/submit-student')} className="shrink-0">
              <PlusCircle className="w-3.5 h-3.5 mr-1.5" /> New
            </Button>
          </div>

          {filteredStudents.length === 0 ? (
            <div className="text-center py-16 text-muted-foreground">
              <Users className="w-10 h-10 mx-auto mb-3 opacity-30" />
              <p className="text-sm">{search ? 'No students match your search.' : 'No students submitted yet.'}</p>
            </div>
          ) : (
            <div className="space-y-2">
              {filteredStudents.map(s => (
                <div key={s.id} className="bg-card border border-border rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-bold">{s.first_name} {s.last_name}</p>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${STATUS_COLORS[(s.status || '').toLowerCase()] || 'bg-muted text-muted-foreground'}`}>{s.status}</span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">{s.email}</p>
                    <p className="text-xs text-muted-foreground">{s.course_name || '—'} · <span className="font-mono">{s.reference_number}</span></p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-[11px] text-muted-foreground">{new Date(s.created_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ===== COMMISSION TAB ===== */}
      {activeTab === 'commission' && (
        <AgentLedgerPanel app={agentApp} mode="agent" />
      )}

      {/* ===== MESSAGES TAB ===== */}
      {activeTab === 'messages' && (
        <div className="space-y-4">
          {/* Message thread */}
          <div className="bg-card border border-border rounded-xl overflow-hidden">
            <div className="bg-muted/40 px-4 py-3 border-b border-border flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MessageCircle size={15} className="text-primary" />
                <span className="text-sm font-semibold">Conversation with Admin</span>
              </div>
              <button onClick={fetchData} className="p-1.5 rounded-lg hover:bg-muted transition-colors text-muted-foreground"><RefreshCw size={13} /></button>
            </div>

            <div className="h-80 overflow-y-auto p-4 space-y-3 flex flex-col">
              {messages.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground">
                  <Mail size={32} className="mb-3 opacity-30" />
                  <p className="text-sm">No messages yet. Send a message to admin below.</p>
                </div>
              ) : (
                <>
                  {messages.map(msg => {
                    const fromAgent = msg.direction === 'agent_to_admin';
                    return (
                      <div key={msg.id} className={`flex ${fromAgent ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-[80%] rounded-2xl px-4 py-3 ${fromAgent ? 'bg-primary text-primary-foreground rounded-tr-sm' : 'bg-muted text-foreground rounded-tl-sm'}`}>
                          <p className={`text-[10px] font-bold mb-1 ${fromAgent ? 'text-primary-foreground/70' : 'text-muted-foreground'}`}>
                            {fromAgent ? 'You' : 'OSCT Admin'} · {msg.subject}
                          </p>
                          <p className="text-sm leading-relaxed">{msg.body}</p>
                          <p className={`text-[9px] mt-1.5 ${fromAgent ? 'text-primary-foreground/50' : 'text-muted-foreground'}`}>
                            {new Date(msg.created_at).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                  <div ref={messagesEndRef} />
                </>
              )}
            </div>
          </div>

          {/* Compose */}
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-sm">New Message to Admin</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <div>
                <Label className="text-xs">Subject</Label>
                <Input placeholder="e.g. Commission query, student update request…" value={msgSubject} onChange={e => setMsgSubject(e.target.value)} className="text-sm mt-1" />
              </div>
              <div>
                <Label className="text-xs">Message</Label>
                <Textarea placeholder="Write your message here…" value={msgBody} onChange={e => setMsgBody(e.target.value)} rows={4} className="text-sm mt-1 resize-none" />
              </div>
              <Button onClick={sendMessage} disabled={sendingMsg} className="w-full sm:w-auto">
                {sendingMsg ? <><Loader2 size={14} className="animate-spin mr-2" />Sending…</> : <><Send size={14} className="mr-2" />Send Message</>}
              </Button>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
};

export default AgentPortalPage;
