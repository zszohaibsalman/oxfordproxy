import { useEffect, useState, useRef } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { useNavigate, useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import {
  Users, FileText, MessageCircle, Bell, BarChart, CreditCard,
  Calendar, LogOut, Plus, Save, Trash2, Shield, Eye, RotateCcw, Archive, Edit3, CheckCircle, XCircle, Clock,
  KeyRound, Ban, ShieldCheck, Headphones, Handshake, Copy, Settings, Send, RefreshCw, ChevronDown, ChevronUp,
  GraduationCap, Unlock, UploadCloud, AlertTriangle, Pencil
} from 'lucide-react';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import OfficersManagement from '@/components/admin/OfficersManagement';
import AdminSocialMediaSettings from '@/components/admin/AdminSocialMediaSettings';
import AdminAlumniTab from '@/components/admin/AdminAlumniTab';
import AdminNewsletterPanel from '@/components/admin/AdminNewsletterPanel';
import StudentDetailModal from '@/components/admin/StudentDetailModal';
import AdminAnalytics from '@/components/admin/AdminAnalytics';
import AdminApplicationsTab from '@/components/admin/AdminApplicationsTab';
import AdminUserLogTab from '@/components/admin/AdminUserLogTab';
import AdminAppointmentsTab from '@/components/admin/AdminAppointmentsTab';
import { Checkbox } from '@/components/ui/checkbox';
import { exportToCsv, fmtDate, fmtDateTime } from '@/utils/exportCsv';
import { Download, Mail, Info } from 'lucide-react';
import SEOHead from '@/components/shared/SEOHead';
import AgentPhaseStepper, { AGENT_PHASES, deriveAgentPhases } from '@/components/agents/AgentPhaseStepper';
import AgentKycPanel from '@/components/agents/AgentKycPanel';
import AgentAgreementPanel from '@/components/agents/AgentAgreementPanel';
import AgentCertificatePanel from '@/components/agents/AgentCertificatePanel';
import AgentActivationPanel from '@/components/agents/AgentActivationPanel';
import AgentLedgerPanel from '@/components/agents/AgentLedgerPanel';

const formatOxfordDate = (dateStr: string) =>
  new Date(dateStr).toLocaleDateString('en-GB', { timeZone: 'Europe/London' });

const formatOxfordDateTime = (dateStr: string) =>
  new Date(dateStr).toLocaleString('en-GB', { timeZone: 'Europe/London' });

const AdminDashboardPage = () => {
  const { user, isAdmin, signOut, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();

  // Sync active tab with URL hash
  const getTabFromHash = () => {
    const hash = location.hash.replace('#', '');
    const validTabs = ['overview','students','user_log','student_applications','academics','attendance','fees','queries','announcements','update_requests','support_requests','agents','appointments','alumni','recycle_bin','settings'];
    return validTabs.includes(hash) ? hash : 'overview';
  };

  const [activeTab, setActiveTab] = useState(getTabFromHash);

  // When hash changes externally (e.g. breadcrumb navigation), sync the tab
  useEffect(() => {
    setActiveTab(getTabFromHash());
  }, [location.hash]);

  // When user clicks a tab, update the URL hash
  const handleTabChange = (tabId: string) => {
    setActiveTab(tabId);
    navigate(`/admin#${tabId}`, { replace: false });
  };
  const [profiles, setProfiles] = useState<any[]>([]);
  const [applications, setApplications] = useState<any[]>([]);
  const [queries, setQueries] = useState<any[]>([]);
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [records, setRecords] = useState<any[]>([]);
  const [attendance, setAttendance] = useState<any[]>([]);
  const [fees, setFees] = useState<any[]>([]);
  const [selectedStudent, setSelectedStudent] = useState<string | null>(null);
  const [detailStudent, setDetailStudent] = useState<any>(null);
  const [checkedStudents, setCheckedStudents] = useState<Set<string>>(new Set());
  const [deletedProfiles, setDeletedProfiles] = useState<any[]>([]);
  const [updateRequests, setUpdateRequests] = useState<any[]>([]);
  const [supportRequests, setSupportRequests] = useState<any[]>([]);
  const [agentApps, setAgentApps] = useState<any[]>([]);
  const [deletedAgentApps, setDeletedAgentApps] = useState<any[]>([]);
  const [agentStudents, setAgentStudents] = useState<any[]>([]);
  const [agentMessages, setAgentMessages] = useState<any[]>([]);
  const [studentApplications, setStudentApplications] = useState<any[]>([]);
  const [authInfo, setAuthInfo] = useState<Record<string, { last_sign_in_at: string | null; banned: boolean }>>({});
  const [authInfoLoading, setAuthInfoLoading] = useState(false);
  const [dataLoading, setDataLoading] = useState(true);

  // Form states
  const [annTitle, setAnnTitle] = useState('');
  const [annContent, setAnnContent] = useState('');
  const [annPriority, setAnnPriority] = useState('normal');

  useEffect(() => {
    if (!loading && (!user || !isAdmin)) navigate('/auth');
  }, [user, isAdmin, loading]);

  const fetchAll = async () => {
    setDataLoading(true);
    const [p, a, q, ann, r, att, f, dp, ur, sr, aa, as_, sa, am] = await Promise.all([
      supabase.from('profiles').select('*').order('created_at', { ascending: false }),
      supabase.from('applications').select('*').order('created_at', { ascending: false }),
      supabase.from('student_queries').select('*').order('created_at', { ascending: false }),
      supabase.from('announcements').select('*').order('created_at', { ascending: false }),
      supabase.from('academic_records').select('*').order('created_at', { ascending: false }),
      supabase.from('attendance').select('*').order('date', { ascending: false }).limit(200),
      supabase.from('fee_payments').select('*').order('created_at', { ascending: false }),
      supabase.from('deleted_profiles').select('*').order('deleted_at', { ascending: false }),
      supabase.from('profile_update_requests').select('*').order('created_at', { ascending: false }),
      supabase.from('support_requests').select('*').order('created_at', { ascending: false }),
      supabase.from('agent_applications').select('*').is('deleted_at', null).order('agent_code', { ascending: true, nullsFirst: false }) as any,
      supabase.from('agent_students').select('*').order('created_at', { ascending: false }) as any,
      supabase.from('student_applications').select('*').order('created_at', { ascending: false }) as any,
      supabase.from('agent_messages').select('*').order('created_at', { ascending: true }) as any,
    ]);
    setProfiles(p.data || []);
    setApplications(a.data || []);
    setQueries(q.data || []);
    setAnnouncements(ann.data || []);
    setRecords(r.data || []);
    setAttendance(att.data || []);
    setFees(f.data || []);
    setDeletedProfiles(dp.data || []);
    setUpdateRequests(ur.data || []);
    setSupportRequests(sr.data || []);
    setAgentApps(aa.data || []);
    const { data: deletedAa } = await (supabase.from('agent_applications').select('*').not('deleted_at', 'is', null).order('deleted_at', { ascending: false }) as any);
    setDeletedAgentApps(deletedAa || []);
    setAgentStudents(as_.data || []);
    setStudentApplications(sa.data || []);
    setAgentMessages(am.data || []);
    setDataLoading(false);
    // Fetch auth info in background (don't block UI)
    if (p.data && p.data.length > 0) {
      fetchAuthInfo(p.data.map((pr: any) => pr.user_id));
    }
  };

  const fetchAuthInfo = async (userIds: string[]) => {
    if (userIds.length === 0) return;
    setAuthInfoLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('admin-user-management', {
        body: { action: 'get-users-auth-info', userIds },
      });
      if (!error && data?.users) setAuthInfo(data.users);
    } catch { /* ignore */ }
    setAuthInfoLoading(false);
  };

  const handleToggleBan = async (userId: string) => {
    const { data, error } = await supabase.functions.invoke('admin-user-management', {
      body: { action: 'toggle-ban', userId },
    });
    if (error) {
      toast({ title: 'Error', description: String(error), variant: 'destructive' });
    } else {
      const banned = data?.banned;
      toast({ title: banned ? 'Account disabled' : 'Account enabled' });
      setAuthInfo(prev => ({ ...prev, [userId]: { ...prev[userId], banned } }));
    }
  };

  const handleAdminResetPassword = async (userId: string, email: string) => {
    const { data, error } = await supabase.functions.invoke('admin-user-management', {
      body: { action: 'reset-password', userId },
    });
    if (error) {
      toast({ title: 'Error', description: String(error), variant: 'destructive' });
    } else {
      toast({ title: 'Password reset email sent!', description: `Sent to ${email}` });
    }
  };

  useEffect(() => { if (user && isAdmin) fetchAll(); }, [user, isAdmin]);

  const toggleCheck = (userId: string) => {
    setCheckedStudents(prev => {
      const next = new Set(prev);
      if (next.has(userId)) next.delete(userId); else next.add(userId);
      return next;
    });
  };

  const toggleAllChecks = () => {
    if (checkedStudents.size === profiles.length) {
      setCheckedStudents(new Set());
    } else {
      setCheckedStudents(new Set(profiles.map(p => p.user_id)));
    }
  };

  const softDeleteSelected = async () => {
    if (checkedStudents.size === 0) return;
    const toDelete = profiles.filter(p => checkedStudents.has(p.user_id));
    // Insert into recycle bin
    const inserts = toDelete.map(p => ({
      original_user_id: p.user_id,
      email: p.email,
      first_name: p.first_name,
      last_name: p.last_name,
    }));
    await supabase.from('deleted_profiles').insert(inserts);
    // Delete from profiles
    for (const uid of checkedStudents) {
      await supabase.from('profiles').delete().eq('user_id', uid);
    }
    setCheckedStudents(new Set());
    toast({ title: `${toDelete.length} student(s) moved to recycle bin` });
    fetchAll();
  };

  const restoreProfile = async (dp: any) => {
    await supabase.from('profiles').insert({
      user_id: dp.original_user_id,
      email: dp.email,
      first_name: dp.first_name,
      last_name: dp.last_name,
    });
    await supabase.from('deleted_profiles').delete().eq('id', dp.id);
    toast({ title: 'Student restored' });
    fetchAll();
  };

  const permanentDelete = async (id: string) => {
    await supabase.from('deleted_profiles').delete().eq('id', id);
    toast({ title: 'Permanently deleted' });
    fetchAll();
  };

  const updateApplicationStatus = async (id: string, status: string, adminNotes?: string) => {
    const update: any = { status, reviewed_at: new Date().toISOString() };
    if (adminNotes !== undefined) update.admin_notes = adminNotes;
    await supabase.from('applications').update(update).eq('id', id);
    toast({ title: `Application ${status}` });
    fetchAll();
  };

  const respondToQuery = async (id: string, response: string, status: string) => {
    await supabase.from('student_queries').update({ admin_response: response, status }).eq('id', id);
    toast({ title: 'Response sent' });
    fetchAll();
  };

  const createAnnouncement = async () => {
    if (!annTitle.trim() || !annContent.trim()) return;
    await supabase.from('announcements').insert({ title: annTitle, content: annContent, published: true });
    setAnnTitle(''); setAnnContent(''); setAnnPriority('normal');
    toast({ title: 'Announcement published' });
    fetchAll();
  };

  const deleteAnnouncement = async (id: string) => {
    await supabase.from('announcements').delete().eq('id', id);
    toast({ title: 'Announcement deleted' });
    fetchAll();
  };

  // Add academic record
  const [newCourse, setNewCourse] = useState('');
  const [newCode, setNewCode] = useState('');
  const [newGrade, setNewGrade] = useState('');
  const [newCredits, setNewCredits] = useState('');
  const [newYear, setNewYear] = useState('');

  const addRecord = async () => {
    if (!selectedStudent || !newCourse.trim()) return;
    await supabase.from('academic_records').insert({ user_id: selectedStudent, course_name: newCourse, course_code: newCode, grade: newGrade, credits: Number(newCredits) || 0, academic_year: newYear });
    setNewCourse(''); setNewCode(''); setNewGrade(''); setNewCredits(''); setNewYear('');
    toast({ title: 'Record added' });
    fetchAll();
  };

  // Add fee
  const [feeDesc, setFeeDesc] = useState('');
  const [feeAmount, setFeeAmount] = useState('');
  const [feeDue, setFeeDue] = useState('');

  const addFee = async () => {
    if (!selectedStudent || !feeDesc.trim()) return;
    await supabase.from('fee_payments').insert({ user_id: selectedStudent, description: feeDesc, amount: Number(feeAmount) || 0, due_date: feeDue || null });
    setFeeDesc(''); setFeeAmount(''); setFeeDue('');
    toast({ title: 'Fee record added' });
    fetchAll();
  };

  // Add attendance
  const [attCourse, setAttCourse] = useState('');
  const [attDate, setAttDate] = useState('');
  const [attStatus, setAttStatus] = useState('present');

  const addAttendance = async () => {
    if (!selectedStudent || !attCourse.trim() || !attDate) return;
    await supabase.from('attendance').insert({ user_id: selectedStudent, course_name: attCourse, date: attDate, status: attStatus });
    setAttCourse(''); setAttDate(''); setAttStatus('present');
    toast({ title: 'Attendance recorded' });
    fetchAll();
  };

  if (loading || dataLoading) return <div className="flex items-center justify-center min-h-screen"><p className="text-muted-foreground">Loading admin dashboard...</p></div>;

  const tabs = [
    { id: 'overview', label: 'Overview', icon: BarChart },
    { id: 'students', label: 'Students', icon: Users },
    { id: 'user_log', label: 'User Log', icon: Users },
    { id: 'student_applications', label: `Applications (${studentApplications.length})`, icon: FileText },
    
    { id: 'academics', label: 'Academics', icon: BarChart },
    { id: 'attendance', label: 'Attendance', icon: Calendar },
    { id: 'fees', label: 'Fees', icon: CreditCard },
    { id: 'queries', label: 'Queries', icon: MessageCircle },
    { id: 'announcements', label: 'Announcements', icon: Bell },
    { id: 'update_requests', label: `Updates (${updateRequests.filter(r => r.status === 'pending').length})`, icon: Edit3 },
    { id: 'support_requests', label: `Support (${supportRequests.filter(r => r.status === 'open').length})`, icon: Headphones },
    { id: 'agents', label: `Agents (${agentApps.filter(a => a.status === 'pending').length})`, icon: Handshake },
    { id: 'appointments', label: 'Appointments', icon: Calendar },
    { id: 'alumni', label: 'Alumni', icon: GraduationCap },
    { id: 'recycle_bin', label: `Recycle Bin (${deletedProfiles.length + deletedAgentApps.length})`, icon: Archive },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const getStudentName = (userId: string) => {
    const p = profiles.find(pr => pr.user_id === userId);
    return p ? `${p.first_name} ${p.last_name}` : userId.slice(0, 8);
  };

  return (
    <div className="space-y-0 animate-fadeIn font-sans min-h-screen pb-12">
      <SEOHead title="Admin Dashboard" description="Administrative dashboard for managing students, applications, and operations at Oxford Skills Center of Technology." />
      
      <div className="bg-gradient-to-r from-slate-800 to-slate-900 py-8 px-6 text-white">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Shield size={28} className="text-amber-400" />
            <div>
              <h1 className="text-2xl font-bold">Admin Dashboard</h1>
              <p className="text-slate-300 text-sm">{profiles.length} students • {applications.length} applications</p>
            </div>
          </div>
          <Button size="sm" onClick={() => { signOut(); navigate('/'); }} className="bg-white/10 border border-white/30 text-white hover:bg-white/20">
            <LogOut size={14} className="mr-1" /> Sign Out
          </Button>
        </div>
      </div>

      <div className="border-b border-border bg-card">
        <div className="max-w-7xl mx-auto px-2 sm:px-4 flex flex-wrap gap-0.5 sm:gap-1">
          {tabs.map(t => (
            <button key={t.id} onClick={() => handleTabChange(t.id)}
              className={`flex items-center gap-1 px-2 sm:px-3 py-2 sm:py-3 text-[10px] sm:text-xs font-medium whitespace-nowrap border-b-2 transition-colors ${activeTab === t.id ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'}`}>
              <t.icon size={12} className="hidden sm:block" /> {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Overview Analytics */}
        {activeTab === 'overview' && (
          <AdminAnalytics profiles={profiles} applications={applications} fees={fees} attendance={attendance} queries={queries} records={records} />
        )}

        {/* Student Applications (New Full Form) */}
        {activeTab === 'student_applications' && (
          <AdminApplicationsTab applications={studentApplications} onRefresh={fetchAll} />
        )}

        {activeTab === 'settings' && (
          <div className="space-y-6">

            {/* Export Centre */}
            <div className="bg-card border border-border rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-border">
                <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                  <Download size={14} className="text-primary" /> Data Export Centre
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">Download any dataset as a CSV file. Files open in Excel, Google Sheets, or any spreadsheet app.</p>
              </div>
              <div className="p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {[
                  { label: 'All Students', count: profiles.length, color: 'bg-blue-50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-800', iconColor: 'text-blue-600', fn: () => exportToCsv(`osct-students-${fmtDate(new Date().toISOString())}.csv`, profiles.map(p => ({ 'Student ID': p.student_id || '', 'First Name': p.first_name || '', 'Last Name': p.last_name || '', 'Email': p.email || '', 'Phone': p.phone || '', 'Nationality': p.nationality || '', 'Date of Birth': p.date_of_birth || '', 'Address': p.address || '', 'City': p.city || '', 'Country': p.country || '', 'Course': p.course_enrolled || '', 'Intake': p.intake_semester || '', 'Mode': p.mode_of_study || '', 'Status': p.status || '', 'Enrolled Date': fmtDate(p.created_at) }))) },
                  { label: 'General Applications', count: applications.length, color: 'bg-indigo-50 dark:bg-indigo-950/20 border-indigo-200 dark:border-indigo-800', iconColor: 'text-indigo-600', fn: () => exportToCsv(`osct-applications-${fmtDate(new Date().toISOString())}.csv`, applications.map(a => ({ 'Ref': a.reference_number || '', 'First Name': a.first_name || '', 'Last Name': a.last_name || '', 'Email': a.email || '', 'Phone': a.phone || '', 'Nationality': a.nationality || '', 'Course': a.course_name || '', 'Intake': a.intake_semester || '', 'Mode': a.mode_of_study || '', 'Status': a.status || '', 'Date': fmtDate(a.created_at) }))) },
                  { label: 'Student Applications (New)', count: studentApplications.length, color: 'bg-violet-50 dark:bg-violet-950/20 border-violet-200 dark:border-violet-800', iconColor: 'text-violet-600', fn: () => exportToCsv(`osct-student-applications-${fmtDate(new Date().toISOString())}.csv`, studentApplications.map(a => ({ 'Ref': a.reference_number || '', 'First Name': a.first_name || '', 'Last Name': a.last_name || '', 'Email': a.email || '', 'Nationality': a.nationality || '', 'Course': a.course_name || '', 'Intake': a.intake_semester || '', 'Status': a.status || '', 'Visa Required': a.visa_required || '', 'Date': fmtDate(a.created_at) }))) },
                  { label: 'Fee Payments', count: fees.length, color: 'bg-emerald-50 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800', iconColor: 'text-emerald-600', fn: () => exportToCsv(`osct-fees-${fmtDate(new Date().toISOString())}.csv`, fees.map(f => ({ 'Student': getStudentName(f.user_id), 'Description': f.description || '', 'Amount (£)': Number(f.amount).toFixed(2), 'Status': f.status || '', 'Due Date': fmtDate(f.due_date), 'Method': f.payment_method || '', 'Date Recorded': fmtDate(f.created_at) }))) },
                  { label: 'Attendance Records', count: attendance.length, color: 'bg-amber-50 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800', iconColor: 'text-amber-600', fn: () => exportToCsv(`osct-attendance-${fmtDate(new Date().toISOString())}.csv`, attendance.map(a => ({ 'Student': getStudentName(a.user_id), 'Course': a.course || '', 'Date': fmtDate(a.date), 'Status': a.status || '', 'Recorded': fmtDateTime(a.created_at) }))) },
                  { label: 'Agent-Submitted Students', count: agentStudents.length, color: 'bg-orange-50 dark:bg-orange-950/20 border-orange-200 dark:border-orange-800', iconColor: 'text-orange-600', fn: () => exportToCsv(`osct-agent-students-${fmtDate(new Date().toISOString())}.csv`, agentStudents.map(s => ({ 'Ref': s.reference_number || '', 'Agent Code': s.agent_code || '', 'First Name': s.first_name || '', 'Last Name': s.last_name || '', 'Email': s.email || '', 'Course': s.course_name || '', 'Nationality': s.nationality || '', 'Status': s.status || '', 'Date': fmtDate(s.created_at) }))) },
                  { label: 'Registered Agents', count: agentApps.length, color: 'bg-rose-50 dark:bg-rose-950/20 border-rose-200 dark:border-rose-800', iconColor: 'text-rose-600', fn: () => exportToCsv(`osct-agents-${fmtDate(new Date().toISOString())}.csv`, agentApps.map(a => ({ 'Agent Code': a.agent_code || '', 'Company': a.company_name || '', 'Contact': a.contact_person || '', 'Email': a.email || '', 'Country': a.country || '', 'Status': a.status || '', 'Commission %': a.commission_rate ?? '', 'Date': fmtDate(a.created_at) }))) },
                  { label: 'Student Queries', count: queries.length, color: 'bg-cyan-50 dark:bg-cyan-950/20 border-cyan-200 dark:border-cyan-800', iconColor: 'text-cyan-600', fn: () => exportToCsv(`osct-queries-${fmtDate(new Date().toISOString())}.csv`, queries.map(q => ({ 'Student': getStudentName(q.user_id), 'Subject': q.subject || '', 'Category': q.category || '', 'Status': q.status || '', 'Date': fmtDate(q.created_at) }))) },
                  { label: 'Support Requests', count: supportRequests.length, color: 'bg-slate-50 dark:bg-slate-900/40 border-slate-200 dark:border-slate-700', iconColor: 'text-slate-600', fn: () => exportToCsv(`osct-support-requests-${fmtDate(new Date().toISOString())}.csv`, supportRequests.map(r => ({ 'Name': r.name || '', 'Email': r.email || '', 'Subject': r.subject || '', 'Status': r.status || '', 'Date': fmtDate(r.created_at) }))) },
                ].map(item => (
                  <button key={item.label} onClick={item.fn} className={`${item.color} border rounded-xl p-4 text-left hover:opacity-90 transition-opacity flex items-center justify-between gap-3`}>
                    <div>
                      <p className="text-xs font-bold text-foreground">{item.label}</p>
                      <p className="text-[11px] text-muted-foreground mt-0.5">{item.count} record{item.count !== 1 ? 's' : ''}</p>
                    </div>
                    <Download size={16} className={item.iconColor} />
                  </button>
                ))}
              </div>
            </div>

            {/* Newsletter Subscribers */}
            <AdminNewsletterPanel />

            {/* Social Media Links */}
            <AdminSocialMediaSettings />

            {/* Application Entry Points Overview */}
            <div className="bg-card border border-border rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>
                    Application Entry Points
                  </h3>
                  <p className="text-xs text-muted-foreground mt-0.5">All routes through which prospective students can apply — all feed into the <strong>Applications</strong> tab.</p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <div className="text-center">
                    <div className="text-lg font-bold text-primary">{studentApplications.length}</div>
                    <div className="text-[10px] text-muted-foreground uppercase font-semibold">Total</div>
                  </div>
                  <button
                    onClick={() => handleTabChange('student_applications')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
                  >
                    View All Submissions
                  </button>
                </div>
              </div>

              {/* Entry point rows */}
              <div className="divide-y divide-border">
                {/* 1. Welcome Banner Apply Now */}
                <div className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5 w-7 h-7 rounded-md bg-primary/10 flex items-center justify-center shrink-0">
                      <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18"/></svg>
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-foreground">Welcome Banner — Apply Now</p>
                      <p className="text-[11px] text-muted-foreground mt-0.5">The <strong>Apply Now</strong> button in the homepage hero banner opens a full application modal. Course name is free-text.</p>
                      <div className="flex flex-wrap gap-2 mt-2">
                        <span className="text-[10px] bg-muted px-2 py-0.5 rounded font-medium text-foreground">Location: Homepage hero</span>
                        <span className="text-[10px] bg-emerald-50 border border-emerald-200 text-emerald-700 px-2 py-0.5 rounded font-semibold">Intake: September 2026</span>
                        <span className="text-[10px] bg-blue-50 border border-blue-200 text-blue-700 px-2 py-0.5 rounded font-semibold">Course: Free Text</span>
                      </div>
                    </div>
                  </div>
                  <a href="/" target="_blank" rel="noopener noreferrer" className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md border border-border text-foreground hover:border-primary hover:text-primary transition-colors">
                    <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
                    View Homepage
                  </a>
                </div>

                {/* 2. Sidebar Start Application */}
                <div className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5 w-7 h-7 rounded-md bg-primary/10 flex items-center justify-center shrink-0">
                      <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-foreground">Sidebar — Start Application</p>
                      <p className="text-[11px] text-muted-foreground mt-0.5">The <strong>Start Application</strong> link in the left sidebar navigates to the standalone <code className="text-primary">/apply</code> page. Course name is free-text.</p>
                      <div className="flex flex-wrap gap-2 mt-2">
                        <span className="text-[10px] bg-muted px-2 py-0.5 rounded font-medium text-foreground">Location: Left sidebar (main menu)</span>
                        <span className="text-[10px] bg-emerald-50 border border-emerald-200 text-emerald-700 px-2 py-0.5 rounded font-semibold">Intake: September 2026</span>
                        <span className="text-[10px] bg-blue-50 border border-blue-200 text-blue-700 px-2 py-0.5 rounded font-semibold">Course: Free Text</span>
                      </div>
                    </div>
                  </div>
                  <a href="/apply" target="_blank" rel="noopener noreferrer" className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md border border-border text-foreground hover:border-primary hover:text-primary transition-colors">
                    <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
                    Open Form
                  </a>
                </div>

                {/* 3. Programme Pages Apply Now */}
                <div className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5 w-7 h-7 rounded-md bg-primary/10 flex items-center justify-center shrink-0">
                      <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-foreground">Programme Pages — Apply Now</p>
                      <p className="text-[11px] text-muted-foreground mt-0.5">Each programme detail page has an <strong>Apply Now</strong> button that pre-fills the course name and opens the application form at <code className="text-primary">/apply?course=...</code>.</p>
                      <div className="flex flex-wrap gap-2 mt-2">
                        <span className="text-[10px] bg-muted px-2 py-0.5 rounded font-medium text-foreground">Location: Programme detail pages</span>
                        <span className="text-[10px] bg-emerald-50 border border-emerald-200 text-emerald-700 px-2 py-0.5 rounded font-semibold">Intake: September 2026</span>
                        <span className="text-[10px] bg-violet-50 border border-violet-200 text-violet-700 px-2 py-0.5 rounded font-semibold">Course: Pre-filled</span>
                      </div>
                    </div>
                  </div>
                  <a href="/programs/bachelor-degree" target="_blank" rel="noopener noreferrer" className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md border border-border text-foreground hover:border-primary hover:text-primary transition-colors">
                    <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
                    View Programmes
                  </a>
                </div>
              </div>

              {/* Shared form info footer */}
              <div className="px-5 py-3 bg-muted/40 border-t border-border flex flex-wrap items-center gap-4 text-[11px] text-muted-foreground">
                <span><strong className="text-foreground">All 3 routes</strong> submit to the same <code className="text-primary">student_applications</code> table</span>
                <span className="hidden sm:inline text-border">|</span>
                <span>7-section form: Personal · Guardian · Contact · Programme · Education · Documents · Declaration</span>
              </div>
            </div>

            <OfficersManagement onBack={() => handleTabChange('overview')} />
          </div>
        )}

        {['academics', 'attendance', 'fees'].includes(activeTab) && (
          <div className="mb-4">
            <label className="text-xs font-medium text-foreground block mb-1">Select Student</label>
            <select value={selectedStudent || ''} onChange={e => setSelectedStudent(e.target.value || null)} className="border border-input rounded-md px-3 py-2 text-sm bg-background text-foreground w-full max-w-sm">
              <option value="">-- Choose a student --</option>
              {profiles.map(p => <option key={p.user_id} value={p.user_id}>{p.first_name} {p.last_name} ({p.email})</option>)}
            </select>
          </div>
        )}

        {/* Students */}
        {activeTab === 'students' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h2 className="text-lg font-bold text-foreground">All Students ({profiles.length})</h2>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={() => exportToCsv(`osct-students-${fmtDate(new Date().toISOString())}.csv`, profiles.map(p => ({ 'Student ID': p.student_id || '', 'First Name': p.first_name || '', 'Last Name': p.last_name || '', 'Email': p.email || '', 'Phone': p.phone || '', 'Nationality': p.nationality || '', 'Date of Birth': p.date_of_birth || '', 'Address': p.address || '', 'City': p.city || '', 'Country': p.country || '', 'Course': p.course_enrolled || '', 'Intake': p.intake_semester || '', 'Mode': p.mode_of_study || '', 'Status': p.status || '', 'Enrolled Date': fmtDate(p.created_at) })))}>
                  <Download size={13} className="mr-1.5" /> Export CSV
                </Button>
                {checkedStudents.size > 0 && (
                  <Button size="sm" variant="destructive" onClick={softDeleteSelected}>
                    <Trash2 size={14} className="mr-1" /> Delete {checkedStudents.size} Selected
                  </Button>
                )}
              </div>
            </div>
            <div className="bg-card border border-border rounded-xl overflow-hidden overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-muted/50">
                  <tr>
                    <th className="p-3 w-8">
                      <Checkbox checked={checkedStudents.size === profiles.length && profiles.length > 0} onCheckedChange={toggleAllChecks} />
                    </th>
                    <th className="text-left p-3 font-semibold text-foreground">Sr.No.</th>
                    <th className="text-left p-3 font-semibold text-foreground">Name</th>
                    <th className="text-left p-3 font-semibold text-foreground">Email</th>
                    <th className="text-left p-3 font-semibold text-foreground">Contact</th>
                    <th className="text-left p-3 font-semibold text-foreground">Last Sign-In</th>
                    <th className="text-left p-3 font-semibold text-foreground">Status</th>
                    <th className="text-left p-3 font-semibold text-foreground">Signup Date</th>
                    <th className="text-left p-3 font-semibold text-foreground">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {profiles.map((p, index) => {
                    const info = authInfo[p.user_id];
                    const isBanned = info?.banned || false;
                    const lastSignIn = info?.last_sign_in_at ? formatOxfordDateTime(info.last_sign_in_at) : '—';
                    return (
                      <tr key={p.id} className={`border-t border-border hover:bg-muted/30 ${checkedStudents.has(p.user_id) ? 'bg-destructive/5' : ''} ${isBanned ? 'opacity-60' : ''}`}>
                        <td className="p-3" onClick={e => e.stopPropagation()}>
                          <Checkbox checked={checkedStudents.has(p.user_id)} onCheckedChange={() => toggleCheck(p.user_id)} />
                        </td>
                        <td className="p-3 font-medium text-foreground cursor-pointer" onClick={() => setDetailStudent(p)}>{index + 1}</td>
                        <td className="p-3 font-medium text-primary underline cursor-pointer" onClick={() => setDetailStudent(p)}>{p.first_name} {p.last_name}</td>
                        <td className="p-3 text-muted-foreground cursor-pointer" onClick={() => setDetailStudent(p)}>{p.email}</td>
                        <td className="p-3 text-muted-foreground">{p.phone || '—'}</td>
                        <td className="p-3 text-muted-foreground text-[10px]">{lastSignIn}</td>
                        <td className="p-3">
                          {isBanned ? (
                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-destructive/10 text-destructive"><Ban size={10} /> Disabled</span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400"><ShieldCheck size={10} /> Active</span>
                          )}
                        </td>
                        <td className="p-3 text-muted-foreground">{formatOxfordDate(p.created_at)}</td>
                        <td className="p-3" onClick={e => e.stopPropagation()}>
                          <div className="flex gap-1">
                            <button title="Reset Password" onClick={() => handleAdminResetPassword(p.user_id, p.email)} className="p-1.5 rounded-md hover:bg-muted text-muted-foreground hover:text-primary transition-colors">
                              <KeyRound size={13} />
                            </button>
                            <button title={isBanned ? 'Enable Account' : 'Disable Account'} onClick={() => handleToggleBan(p.user_id)} className={`p-1.5 rounded-md hover:bg-muted transition-colors ${isBanned ? 'text-emerald-600 hover:text-emerald-700' : 'text-destructive hover:text-destructive'}`}>
                              {isBanned ? <ShieldCheck size={13} /> : <Ban size={13} />}
                            </button>
                            <button title="View Portal" onClick={() => { window.open(`/admin/view-student/${p.user_id}`, '_blank'); }} className="p-1.5 rounded-md hover:bg-muted text-muted-foreground hover:text-primary transition-colors">
                              <Eye size={13} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <StudentDetailModal student={detailStudent} open={!!detailStudent} onClose={() => setDetailStudent(null)} onRefresh={fetchAll} />

        {/* Applications */}

        {/* Academics */}
        {activeTab === 'academics' && (
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-foreground">Academic Records</h2>
            {selectedStudent && (
              <div className="bg-card border border-border rounded-xl p-4 space-y-3">
                <h3 className="text-sm font-semibold flex items-center gap-2"><Plus size={14} /> Add Record for {getStudentName(selectedStudent)}</h3>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  <Input placeholder="Course Name" value={newCourse} onChange={e => setNewCourse(e.target.value)} className="text-sm" />
                  <Input placeholder="Code" value={newCode} onChange={e => setNewCode(e.target.value)} className="text-sm" />
                  <Input placeholder="Grade" value={newGrade} onChange={e => setNewGrade(e.target.value)} className="text-sm" />
                  <Input placeholder="Credits" value={newCredits} onChange={e => setNewCredits(e.target.value)} className="text-sm" />
                  <Input placeholder="Year" value={newYear} onChange={e => setNewYear(e.target.value)} className="text-sm" />
                </div>
                <Button size="sm" onClick={addRecord}><Save size={14} className="mr-1" /> Add</Button>
              </div>
            )}
            <div className="bg-card border border-border rounded-xl overflow-hidden">
              <table className="w-full text-xs">
                <thead className="bg-muted/50">
                  <tr>
                    <th className="text-left p-3 font-semibold">Student</th>
                    <th className="text-left p-3 font-semibold">Course</th>
                    <th className="text-left p-3 font-semibold">Grade</th>
                    <th className="text-left p-3 font-semibold">Credits</th>
                    <th className="text-left p-3 font-semibold">Year</th>
                  </tr>
                </thead>
                <tbody>
                  {records.filter(r => !selectedStudent || r.user_id === selectedStudent).map(r => (
                    <tr key={r.id} className="border-t border-border">
                      <td className="p-3 text-foreground">{getStudentName(r.user_id)}</td>
                      <td className="p-3">{r.course_name}</td>
                      <td className="p-3 font-semibold">{r.grade || '—'}</td>
                      <td className="p-3">{r.credits}</td>
                      <td className="p-3">{r.academic_year}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Attendance */}
        {activeTab === 'attendance' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-foreground">Attendance</h2>
              <Button size="sm" variant="outline" onClick={() => exportToCsv(`osct-attendance-${fmtDate(new Date().toISOString())}.csv`, attendance.map(a => ({ 'Student': getStudentName(a.user_id), 'Course': a.course || '', 'Date': fmtDate(a.date), 'Status': a.status || '', 'Recorded': fmtDateTime(a.created_at) })))}>
                <Download size={13} className="mr-1.5" /> Export CSV
              </Button>
            </div>
            {selectedStudent && (
              <div className="bg-card border border-border rounded-xl p-4 space-y-3">
                <h3 className="text-sm font-semibold flex items-center gap-2"><Plus size={14} /> Record Attendance</h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <Input placeholder="Course" value={attCourse} onChange={e => setAttCourse(e.target.value)} className="text-sm" />
                  <Input type="date" value={attDate} onChange={e => setAttDate(e.target.value)} className="text-sm" />
                  <select value={attStatus} onChange={e => setAttStatus(e.target.value)} className="border border-input rounded-md px-3 py-2 text-sm bg-background">
                    <option value="present">Present</option>
                    <option value="absent">Absent</option>
                    <option value="late">Late</option>
                    <option value="excused">Excused</option>
                  </select>
                  <Button size="sm" onClick={addAttendance}><Save size={14} className="mr-1" /> Save</Button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Fees */}
        {activeTab === 'fees' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-foreground">Fee Payments</h2>
              <Button size="sm" variant="outline" onClick={() => exportToCsv(`osct-fees-${fmtDate(new Date().toISOString())}.csv`, fees.map(f => ({ 'Student': getStudentName(f.user_id), 'Description': f.description || '', 'Amount (£)': Number(f.amount).toFixed(2), 'Status': f.status || '', 'Due Date': fmtDate(f.due_date), 'Method': f.payment_method || '', 'Date Recorded': fmtDate(f.created_at) })))}>
                <Download size={13} className="mr-1.5" /> Export CSV
              </Button>
            </div>
            {selectedStudent && (
              <div className="bg-card border border-border rounded-xl p-4 space-y-3">
                <h3 className="text-sm font-semibold flex items-center gap-2"><Plus size={14} /> Add Fee</h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <Input placeholder="Description" value={feeDesc} onChange={e => setFeeDesc(e.target.value)} className="text-sm" />
                  <Input placeholder="Amount" type="number" value={feeAmount} onChange={e => setFeeAmount(e.target.value)} className="text-sm" />
                  <Input type="date" placeholder="Due Date" value={feeDue} onChange={e => setFeeDue(e.target.value)} className="text-sm" />
                  <Button size="sm" onClick={addFee}><Save size={14} className="mr-1" /> Add</Button>
                </div>
              </div>
            )}
            {fees.filter(f => !selectedStudent || f.user_id === selectedStudent).map(f => (
              <div key={f.id} className="bg-card border border-border rounded-xl p-4 flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-foreground">{f.description}</p>
                  <p className="text-[10px] text-muted-foreground">{getStudentName(f.user_id)} • £{Number(f.amount).toFixed(2)} • {f.status}</p>
                </div>
                <div className="flex gap-1">
                  {f.status !== 'paid' && <Button size="sm" variant="outline" onClick={async () => { await supabase.from('fee_payments').update({ status: 'paid' }).eq('id', f.id); fetchAll(); }}>Mark Paid</Button>}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Queries */}
        {activeTab === 'queries' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-foreground">Student Queries ({queries.filter(q => q.status === 'open').length} open)</h2>
              <Button size="sm" variant="outline" onClick={() => exportToCsv(`osct-queries-${fmtDate(new Date().toISOString())}.csv`, queries.map(q => ({ 'Student': getStudentName(q.user_id), 'Subject': q.subject || '', 'Category': q.category || '', 'Status': q.status || '', 'Date': fmtDate(q.created_at) })))}>
                <Download size={13} className="mr-1.5" /> Export CSV
              </Button>
            </div>
            {queries.map(q => (
              <QueryCard key={q.id} query={q} getStudentName={getStudentName} onRespond={respondToQuery} />
            ))}
          </div>
        )}

        {/* Announcements */}
        {activeTab === 'announcements' && (
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-foreground">Announcements</h2>
            <div className="bg-card border border-border rounded-xl p-4 space-y-3">
              <h3 className="text-sm font-semibold flex items-center gap-2"><Plus size={14} /> Create Announcement</h3>
              <Input placeholder="Title" value={annTitle} onChange={e => setAnnTitle(e.target.value)} className="text-sm" />
              <textarea placeholder="Content" value={annContent} onChange={e => setAnnContent(e.target.value)} rows={3} className="w-full border border-input rounded-md px-3 py-2 text-sm bg-background text-foreground resize-none" />
              <div className="flex items-center gap-2">
                <select value={annPriority} onChange={e => setAnnPriority(e.target.value)} className="border border-input rounded-md px-3 py-2 text-sm bg-background">
                  <option value="low">Low</option>
                  <option value="normal">Normal</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
                <Button size="sm" onClick={createAnnouncement}><Bell size={14} className="mr-1" /> Publish</Button>
              </div>
            </div>
            {announcements.map(a => (
              <div key={a.id} className="bg-card border border-border rounded-xl p-4 flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-foreground">{a.title}</p>
                  <p className="text-xs text-muted-foreground">{a.content?.slice(0, 80)}...</p>
                  <p className="text-[10px] text-muted-foreground mt-1">{a.priority} • {formatOxfordDate(a.created_at)}</p>
                </div>
                <Button size="sm" variant="destructive" onClick={() => deleteAnnouncement(a.id)}><Trash2 size={14} /></Button>
              </div>
            ))}
          </div>
        )}

        {/* Update Requests */}
        {activeTab === 'update_requests' && (
          <div className="space-y-3">
            <h2 className="text-lg font-bold text-foreground flex items-center gap-2"><Edit3 size={18} /> Profile Update Requests ({updateRequests.filter(r => r.status === 'pending').length} pending)</h2>
            {updateRequests.length === 0 && <p className="text-sm text-muted-foreground">No update requests.</p>}
            {updateRequests.map(req => {
              const changes = req.requested_changes as Record<string, { old: string; new: string }>;
              return (
                <div key={req.id} className="bg-card border border-border rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div>
                      <p className="text-sm font-semibold text-foreground">{getStudentName(req.user_id)}</p>
                    </div>
                    <div className="flex items-center gap-1">
                      {req.status === 'pending' && <span className="flex items-center gap-1 text-xs text-amber-500 font-medium"><Clock size={12} /> Pending</span>}
                      {req.status === 'approved' && <span className="flex items-center gap-1 text-xs text-emerald-500 font-medium"><CheckCircle size={12} /> Approved</span>}
                      {req.status === 'rejected' && <span className="flex items-center gap-1 text-xs text-destructive font-medium"><XCircle size={12} /> Rejected</span>}
                    </div>
                  </div>
                  <p className="text-xs font-bold text-foreground">Profile Update Request</p>
                  <div className="space-y-1">
                    <p className="text-xs">
                      <span className="font-medium text-blue-600 dark:text-blue-400">Submitted by User:</span>{' '}
                      <span className="text-muted-foreground">{formatOxfordDateTime(req.created_at)}</span>
                    </p>
                    {req.reviewed_at && (
                      <p className="text-xs">
                        <span className="font-medium text-foreground">{req.status === 'approved' ? 'Approved by Admin:' : req.status === 'rejected' ? 'Rejected by Admin:' : 'Reviewed by Admin:'}</span>{' '}
                        <span className="text-muted-foreground">{formatOxfordDateTime(req.reviewed_at)}</span>
                      </p>
                    )}
                  </div>
                  {/* Show changes */}
                  <div className="bg-muted/50 rounded-lg p-3 space-y-2">
                    <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Requested Changes</p>
                    {Object.entries(changes || {}).map(([field, vals]) => (
                      <div key={field} className="flex flex-col sm:flex-row sm:items-center gap-1 text-xs">
                        <span className="font-medium text-foreground capitalize min-w-[120px]">{field.replace(/_/g, ' ')}:</span>
                        <span className="text-destructive line-through">{vals.old || '(empty)'}</span>
                        <span className="text-muted-foreground">→</span>
                        <span className="text-emerald-600 dark:text-emerald-400 font-medium">{vals.new || '(empty)'}</span>
                      </div>
                    ))}
                  </div>
                  {req.status !== 'rejected' && (
                    <UpdateRequestActions requestId={req.id} userId={req.user_id} status={req.status} changes={changes} onRefresh={fetchAll} />
                  )}
                  {req.admin_notes && <p className="text-[10px] text-primary">Admin Note: {req.admin_notes}</p>}
                </div>
              );
            })}
          </div>
        )}

        {/* Support Requests */}
        {activeTab === 'support_requests' && (
          <div className="space-y-3">
            <h2 className="text-lg font-bold text-foreground flex items-center gap-2"><Headphones size={18} /> Support Requests ({supportRequests.filter(r => r.status === 'open').length} open)</h2>
            {supportRequests.length === 0 && <p className="text-sm text-muted-foreground">No support requests yet.</p>}
            <div className="bg-card border border-border rounded-xl overflow-hidden overflow-x-auto">
              {supportRequests.length > 0 && (
                <table className="w-full text-xs">
                  <thead className="bg-muted/50">
                    <tr>
                      <th className="text-left p-3 font-semibold text-foreground">Ticket #</th>
                      <th className="text-left p-3 font-semibold text-foreground">Name</th>
                      <th className="text-left p-3 font-semibold text-foreground">Email</th>
                      <th className="text-left p-3 font-semibold text-foreground">Category</th>
                      <th className="text-left p-3 font-semibold text-foreground">Message</th>
                      <th className="text-left p-3 font-semibold text-foreground">Status</th>
                      <th className="text-left p-3 font-semibold text-foreground">Date</th>
                      <th className="text-left p-3 font-semibold text-foreground">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {supportRequests.map(sr => (
                      <tr key={sr.id} className="border-t border-border hover:bg-muted/30">
                        <td className="p-3">
                          <span className="font-mono text-[10px] font-bold text-primary bg-primary/10 px-1.5 py-0.5 rounded">{sr.ticket_number || '—'}</span>
                        </td>
                        <td className="p-3 font-medium text-foreground">{sr.name}</td>
                        <td className="p-3 text-muted-foreground">{sr.email}</td>
                        <td className="p-3"><span className="inline-block px-2 py-0.5 rounded-full bg-muted text-foreground text-[10px] font-semibold capitalize">{sr.category}</span></td>
                        <td className="p-3 text-muted-foreground max-w-[300px] truncate">{sr.message}</td>
                        <td className="p-3">
                          {sr.status === 'open' && <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400"><Clock size={10} /> Open</span>}
                          {sr.status === 'in_progress' && <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400"><MessageCircle size={10} /> In Progress</span>}
                          {sr.status === 'resolved' && <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400"><CheckCircle size={10} /> Resolved</span>}
                        </td>
                        <td className="p-3 text-muted-foreground">{formatOxfordDateTime(sr.created_at)}</td>
                        <td className="p-3">
                          <div className="flex gap-1 flex-wrap">
                            {sr.status === 'open' && (
                              <Button size="sm" variant="outline" className="text-[10px]" onClick={async () => {
                                await supabase.from('support_requests').update({ status: 'in_progress' }).eq('id', sr.id);
                                toast({ title: 'Marked as in progress' }); fetchAll();
                              }}>In Progress</Button>
                            )}
                            {sr.status !== 'resolved' && (
                              <Button size="sm" className="text-[10px] bg-emerald-600 hover:bg-emerald-700 text-white" onClick={async () => {
                                await supabase.from('support_requests').update({ status: 'resolved' }).eq('id', sr.id);
                                toast({ title: 'Marked as resolved' }); fetchAll();
                              }}><CheckCircle size={10} className="mr-1" /> Resolve</Button>
                            )}
                            <Button size="sm" variant="destructive" className="text-[10px]" onClick={async () => {
                              await supabase.from('support_requests').delete().eq('id', sr.id);
                              toast({ title: 'Request deleted' }); fetchAll();
                            }}><Trash2 size={10} /></Button>
                          </div>
                          {/* Admin Notes Input */}
                          <div className="mt-2">
                            <input
                              type="text"
                              placeholder="Add response / notes…"
                              defaultValue={sr.admin_notes || ''}
                              onKeyDown={async (e) => {
                                if (e.key === 'Enter') {
                                  const val = (e.target as HTMLInputElement).value.trim();
                                  await supabase.from('support_requests').update({ admin_notes: val }).eq('id', sr.id);
                                  toast({ title: 'Admin notes saved' }); fetchAll();
                                }
                              }}
                              className="w-full mt-1 px-2 py-1 text-[10px] bg-muted border border-border rounded text-foreground placeholder:text-muted-foreground"
                            />
                            <p className="text-[9px] text-muted-foreground mt-0.5">Press Enter to save</p>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}

        {/* Alumni */}
        {activeTab === 'alumni' && <AdminAlumniTab />}
        {activeTab === 'user_log' && <AdminUserLogTab />}
        {activeTab === 'appointments' && <AdminAppointmentsTab />}

        {/* Recycle Bin */}
        {activeTab === 'recycle_bin' && (
          <div className="space-y-6">
            <div className="space-y-3">
              <h2 className="text-lg font-bold text-foreground flex items-center gap-2"><Archive size={18} /> Deleted Students ({deletedProfiles.length})</h2>
              {deletedProfiles.length === 0 && <p className="text-sm text-muted-foreground">No deleted student records.</p>}
              <div className="bg-card border border-border rounded-xl overflow-hidden overflow-x-auto">
                {deletedProfiles.length > 0 && (
                  <table className="w-full text-xs">
                    <thead className="bg-muted/50">
                      <tr>
                        <th className="text-left p-3 font-semibold text-foreground">Name</th>
                        <th className="text-left p-3 font-semibold text-foreground">Email</th>
                        <th className="text-left p-3 font-semibold text-foreground">Passport</th>
                        <th className="text-left p-3 font-semibold text-foreground">Deleted At</th>
                        <th className="text-left p-3 font-semibold text-foreground">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {deletedProfiles.map(dp => (
                        <tr key={dp.id} className="border-t border-border">
                          <td className="p-3 font-medium text-foreground">{dp.first_name} {dp.last_name}</td>
                          <td className="p-3 text-muted-foreground">{dp.email}</td>
                          <td className="p-3 text-muted-foreground">{dp.passport_number || '—'}</td>
                          <td className="p-3 text-muted-foreground">{formatOxfordDate(dp.deleted_at)}</td>
                          <td className="p-3 flex gap-1">
                            <Button size="sm" variant="outline" onClick={() => restoreProfile(dp)}><RotateCcw size={12} className="mr-1" /> Restore</Button>
                            <Button size="sm" variant="destructive" onClick={() => permanentDelete(dp.id)}><Trash2 size={12} /></Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>

            <div className="space-y-3">
              <h2 className="text-lg font-bold text-foreground flex items-center gap-2"><Handshake size={18} /> Deleted Agents ({deletedAgentApps.length})</h2>
              {deletedAgentApps.length === 0 && <p className="text-sm text-muted-foreground">No deleted agents.</p>}
              <div className="bg-card border border-border rounded-xl overflow-hidden overflow-x-auto">
                {deletedAgentApps.length > 0 && (
                  <table className="w-full text-xs">
                    <thead className="bg-muted/50">
                      <tr>
                        <th className="text-left p-3 font-semibold text-foreground">Company</th>
                        <th className="text-left p-3 font-semibold text-foreground">Contact</th>
                        <th className="text-left p-3 font-semibold text-foreground">Email / Phone</th>
                        <th className="text-left p-3 font-semibold text-foreground">Agent Code</th>
                        <th className="text-left p-3 font-semibold text-foreground">Status</th>
                        <th className="text-left p-3 font-semibold text-foreground">Deleted At</th>
                        <th className="text-left p-3 font-semibold text-foreground">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {deletedAgentApps.map(da => (
                        <tr key={da.id} className="border-t border-border">
                          <td className="p-3 font-medium text-foreground">{da.company_name || '—'}</td>
                          <td className="p-3 text-muted-foreground">{da.contact_person || '—'}</td>
                          <td className="p-3 text-muted-foreground">{da.email}<br /><span className="text-[10px]">{da.phone || ''}</span></td>
                          <td className="p-3 text-muted-foreground">{da.agent_code || '—'}</td>
                          <td className="p-3 text-muted-foreground capitalize">{da.status || '—'}</td>
                          <td className="p-3 text-muted-foreground">{formatOxfordDate(da.deleted_at)}</td>
                          <td className="p-3 flex gap-1">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={async () => {
                                const { error } = await (supabase.from('agent_applications').update({ deleted_at: null }).eq('id', da.id) as any);
                                if (error) toast({ title: 'Restore failed', description: error.message, variant: 'destructive' });
                                else { toast({ title: 'Agent restored', description: `${da.company_name || da.email} is back in Registered Agents.` }); fetchAll(); }
                              }}
                            >
                              <RotateCcw size={12} className="mr-1" /> Restore
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={async () => {
                                if (!confirm(`Permanently delete ${da.company_name || da.email}? This cannot be undone.`)) return;
                                const { error } = await (supabase.from('agent_applications').delete().eq('id', da.id) as any);
                                if (error) toast({ title: 'Permanent delete failed', description: error.message, variant: 'destructive' });
                                else { toast({ title: 'Agent permanently deleted' }); fetchAll(); }
                              }}
                            >
                              <Trash2 size={12} />
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Agents Tab */}
        {activeTab === 'agents' && (
          <div className="space-y-6">
            {/* Create New Agent */}
            <CreateAgentForm onCreated={fetchAll} />

            <div className="bg-card border border-border rounded-xl p-4 sm:p-6">
              <h2 className="text-lg font-bold mb-4 flex items-center gap-2"><Handshake size={18} /> Registered Agents</h2>
              {agentApps.length === 0 ? (
                <p className="text-muted-foreground text-center py-8">No agent applications yet.</p>
              ) : (
                <AgentAppsAccordion
                  agentApps={agentApps}
                  onAction={async (id: string, status: string, code: string, notes: string, app: any) => {
                    const updateData: any = { status, admin_notes: notes };
                    if (status === 'approved' && code) {
                      updateData.agent_code = code;
                      await supabase.from('user_roles').insert({ user_id: app.user_id, role: 'agent' } as any);
                    }
                    await supabase.from('agent_applications').update(updateData).eq('id', id) as any;
                    toast({ title: `Agent application ${status}` });
                    fetchAll();
                  }}
                  onDelete={async (app: any) => {
                    const { error } = await (supabase.from('agent_applications').update({ deleted_at: new Date().toISOString() }).eq('id', app.id) as any);
                    if (error) toast({ title: 'Failed to delete', description: error.message, variant: 'destructive' });
                    else { toast({ title: 'Agent moved to Recycle Bin', description: `${app.company_name || app.email} can be restored from the Recycle Bin tab.` }); fetchAll(); }
                  }}
                />
              )}
            </div>
            <div className="bg-card border border-border rounded-xl p-4 sm:p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-bold flex items-center gap-2"><Users size={18} /> Agent-Submitted Students</h2>
                <Button size="sm" variant="outline" onClick={() => exportToCsv(`osct-agent-students-${fmtDate(new Date().toISOString())}.csv`, agentStudents.map(s => ({ 'Ref': s.reference_number || '', 'Agent Code': s.agent_code || '', 'First Name': s.first_name || '', 'Last Name': s.last_name || '', 'Email': s.email || '', 'Course': s.course_name || '', 'Nationality': s.nationality || '', 'Status': s.status || '', 'Date': fmtDate(s.created_at) })))}>
                  <Download size={13} className="mr-1.5" /> Export CSV
                </Button>
              </div>
              {agentStudents.length === 0 ? (
                <p className="text-muted-foreground text-center py-8">No students submitted by agents yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead><tr className="border-b text-left text-muted-foreground">
                      <th className="p-2">Ref #</th><th className="p-2">Agent Code</th><th className="p-2">Name</th><th className="p-2">Email</th><th className="p-2">Course</th><th className="p-2">Status</th><th className="p-2">Date</th><th className="p-2">Actions</th>
                    </tr></thead>
                    <tbody>
                      {agentStudents.map((s: any) => (
                        <tr key={s.id} className="border-b last:border-0">
                          <td className="p-2 font-mono text-xs">{s.reference_number}</td>
                          <td className="p-2 font-mono text-xs">{s.agent_code}</td>
                          <td className="p-2">{s.first_name} {s.last_name}</td>
                          <td className="p-2">{s.email}</td>
                          <td className="p-2 text-xs">{s.course_name}</td>
                          <td className="p-2"><span className={`text-xs px-2 py-0.5 rounded-full ${s.status === 'approved' ? 'bg-emerald-100 text-emerald-700' : s.status === 'rejected' ? 'bg-red-100 text-red-700' : 'bg-yellow-100 text-yellow-700'}`}>{s.status}</span></td>
                          <td className="p-2 text-xs text-muted-foreground">{formatOxfordDate(s.created_at)}</td>
                          <td className="p-2 flex gap-1">
                            <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs" onClick={async () => {
                              await supabase.from('agent_students').update({ status: 'approved' } as any).eq('id', s.id);
                              toast({ title: 'Student approved' }); fetchAll();
                            }}>Approve</Button>
                            <Button size="sm" variant="destructive" className="text-xs" onClick={async () => {
                              await supabase.from('agent_students').update({ status: 'rejected' } as any).eq('id', s.id);
                              toast({ title: 'Student rejected' }); fetchAll();
                            }}>Reject</Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Agent Messages Inbox */}
            <AdminAgentMessagesPanel agentMessages={agentMessages} agentApps={agentApps} onRefresh={fetchAll} toast={toast} />
          </div>
        )}
      </div>
    </div>
  );
};

// Sub-components
const AppCard = ({ app, getStudentName, onUpdate }: { app: any; getStudentName: (id: string) => string; onUpdate: (id: string, status: string, notes?: string) => void }) => {
  const [notes, setNotes] = useState(app.admin_notes || '');
  return (
    <div className="bg-card border border-border rounded-xl p-4 space-y-2">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold text-foreground">{app.program_name}</p>
          <p className="text-[10px] text-muted-foreground">{getStudentName(app.user_id)} • {app.program_type} • {formatOxfordDate(app.submitted_at)}</p>
        </div>
        <span className="text-xs font-medium capitalize px-2 py-1 rounded-full bg-muted text-foreground">{app.status.replace('_', ' ')}</span>
      </div>
      {app.personal_statement && <p className="text-xs text-muted-foreground bg-muted/50 p-2 rounded">{app.personal_statement}</p>}
      <div className="flex items-center gap-2">
        <Input placeholder="Admin notes..." value={notes} onChange={e => setNotes(e.target.value)} className="text-xs flex-1" />
      </div>
      <div className="flex gap-1 flex-wrap">
        <Button size="sm" variant="outline" onClick={() => onUpdate(app.id, 'under_review', notes)}>Review</Button>
        <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700 text-white" onClick={() => onUpdate(app.id, 'approved', notes)}>Approve</Button>
        <Button size="sm" variant="destructive" onClick={() => onUpdate(app.id, 'rejected', notes)}>Reject</Button>
        <Button size="sm" variant="outline" onClick={() => onUpdate(app.id, 'waitlisted', notes)}>Waitlist</Button>
      </div>
    </div>
  );
};

const QueryCard = ({ query, getStudentName, onRespond }: { query: any; getStudentName: (id: string) => string; onRespond: (id: string, response: string, status: string) => void }) => {
  const [response, setResponse] = useState(query.admin_response || '');
  return (
    <div className="bg-card border border-border rounded-xl p-4 space-y-2">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold text-foreground">{query.subject}</p>
          <p className="text-[10px] text-muted-foreground">{getStudentName(query.user_id)} • {query.status} • {formatOxfordDateTime(query.created_at)}</p>
        </div>
      </div>
      <p className="text-xs text-muted-foreground">{query.message}</p>
      <textarea value={response} onChange={e => setResponse(e.target.value)} placeholder="Type response..." rows={2} className="w-full border border-input rounded-md px-3 py-2 text-xs bg-background text-foreground resize-none" />
      <div className="flex gap-1">
        <Button size="sm" variant="outline" onClick={() => onRespond(query.id, response, 'in_progress')}>In Progress</Button>
        <Button size="sm" onClick={() => onRespond(query.id, response, 'resolved')}>Resolve</Button>
        <Button size="sm" variant="destructive" onClick={() => onRespond(query.id, response, 'closed')}>Close</Button>
      </div>
    </div>
  );
};

const UpdateRequestActions = ({ requestId, userId, status, changes, onRefresh }: { requestId: string; userId: string; status: string; changes: Record<string, { old: string; new: string }>; onRefresh: () => void }) => {
  const [notes, setNotes] = useState('');
  const { toast } = useToast();

  const handleApprove = async () => {
    const { data, error } = await supabase.functions.invoke('admin-user-management', {
      body: { action: 'approve-profile-update', requestId, notes },
    });
    if (error || data?.error) {
      toast({ title: 'Could not apply changes to profile', description: data?.error || error?.message || 'Please try again.', variant: 'destructive' });
    } else {
      toast({ title: 'Update approved and applied' });
    }
    onRefresh();
  };

  const handleReject = async () => {
    await supabase.from('profile_update_requests').update({ status: 'rejected', admin_notes: notes, reviewed_at: new Date().toISOString() }).eq('id', requestId);
    toast({ title: 'Update request rejected' });
    onRefresh();
  };

  return (
    <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2">
      <Input placeholder="Admin notes (optional)..." value={notes} onChange={e => setNotes(e.target.value)} className="text-xs flex-1" />
      <div className="flex gap-1">
        <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700 text-white" onClick={handleApprove}>
          <CheckCircle size={12} className="mr-1" /> Apply to Profile
        </Button>
        {status === 'pending' && (
          <Button size="sm" variant="destructive" onClick={handleReject}>
            <XCircle size={12} className="mr-1" /> Reject
          </Button>
        )}
      </div>
    </div>
  );
};

const AgentAppCard = ({ app, expanded, onToggle, onDelete, onAction }: { app: any; expanded: boolean; onToggle: () => void; onDelete: () => void; onAction: (id: string, status: string, code: string, notes: string, app: any) => void }) => {
  const { toast } = useToast();
  const [notes, setNotes] = useState(app.admin_notes || '');
  const [code, setCode] = useState(app.agent_code || `OSCT-${app.company_name?.replace(/\s+/g, '').slice(0, 4).toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`);
  const [resending, setResending] = useState(false);
  const [selectedPhase, setSelectedPhase] = useState<number | undefined>(undefined);
  const [savingPortal, setSavingPortal] = useState(false);
  const [markingPhase, setMarkingPhase] = useState(false);
  const [showKyc, setShowKyc] = useState(false);
  const [showAgreement, setShowAgreement] = useState(false);
  const [showCertificate, setShowCertificate] = useState(false);
  const [showActivation, setShowActivation] = useState(false);
  const [showLedger, setShowLedger] = useState(false);
  // Master Action Panel state
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmKycReset, setConfirmKycReset] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState({
    company_name: app.company_name || '',
    contact_person: app.contact_person || '',
    email: app.email || '',
    phone: app.phone || '',
    country: app.country || '',
  });
  const [savingEdit, setSavingEdit] = useState(false);
  const [requestingKyc, setRequestingKyc] = useState(false);
  const [statusOverride, setStatusOverride] = useState(false);

  const handleStatusOverride = async (newStatus: 'approved' | 'rejected') => {
    setStatusOverride(true);
    const updateData: any = { status: newStatus, admin_notes: notes };
    if (newStatus === 'approved' && code) {
      updateData.agent_code = code;
      // ensure agent role exists (ignore duplicate errors)
      await (supabase.from('user_roles').insert({ user_id: app.user_id, role: 'agent' } as any));
    }
    if (newStatus === 'rejected') {
      // halt onboarding stepper
      updateData.onboarding_status = 'halted';
      updateData.portal_status = 'blocked';
    }
    const { error } = await (supabase.from('agent_applications').update(updateData).eq('id', app.id) as any);
    setStatusOverride(false);
    if (error) toast({ title: 'Failed to update status', description: error.message, variant: 'destructive' });
    else { toast({ title: `Agent ${newStatus}` }); window.location.reload(); }
  };

  const handleSaveEdit = async () => {
    setSavingEdit(true);
    const { error } = await (supabase.from('agent_applications').update(editForm).eq('id', app.id) as any);
    setSavingEdit(false);
    if (error) toast({ title: 'Failed to save', description: error.message, variant: 'destructive' });
    else { toast({ title: 'Details updated' }); setEditOpen(false); window.location.reload(); }
  };

  const handleRequestKycReupload = async () => {
    setRequestingKyc(true);
    const { error } = await (supabase.from('agent_applications').update({
      kyc_documents: {},
      kyc_submitted_at: null,
      admin_notes: notes ? `${notes}\n[KYC re-upload requested ${new Date().toISOString()}]` : `[KYC re-upload requested ${new Date().toISOString()}]`,
    }).eq('id', app.id) as any);
    setRequestingKyc(false);
    setConfirmKycReset(false);
    if (error) toast({ title: 'Failed', description: error.message, variant: 'destructive' });
    else { toast({ title: 'KYC re-upload requested', description: 'Phase 2 reset for this agent.' }); window.location.reload(); }
  };

  const handleResendOnboarding = async () => {
    setResending(true);
    const { data, error } = await (supabase.rpc('resend_agent_onboarding_email', { application_id: app.id }) as any);
    setResending(false);
    if (error || (typeof data === 'string' && data.startsWith('error'))) {
      toast({ title: 'Failed to resend email', description: error?.message || data, variant: 'destructive' });
    } else {
      toast({ title: 'Onboarding email queued', description: `Sent to ${app.email}` });
    }
  };

  const setPortalStatus = async (newStatus: 'active' | 'blocked' | 'removed') => {
    setSavingPortal(true);
    const { error } = await (supabase.from('agent_applications').update({ portal_status: newStatus }).eq('id', app.id) as any);
    setSavingPortal(false);
    if (error) toast({ title: 'Failed to update', description: error.message, variant: 'destructive' });
    else { toast({ title: `Portal ${newStatus}` }); window.location.reload(); }
  };

  // Admin manual phase mark — updates the column that derives that phase as 'done'
  const markPhaseComplete = async (phaseId: number) => {
    const updates: Record<string, any> = {};
    const now = new Date().toISOString();
    if (phaseId === 2) updates.kyc_submitted_at = now;
    if (phaseId === 3) updates.agreement_signed_at = now;
    if (phaseId === 4) updates.certificate_url = app.certificate_url || `pending://manual-${app.id}`;
    if (phaseId === 5 || phaseId === 6) updates.onboarding_status = 'active';
    if (Object.keys(updates).length === 0) {
      toast({ title: 'Phase 1 is auto-completed on application submission' });
      return;
    }
    setMarkingPhase(true);
    const { error } = await (supabase.from('agent_applications').update(updates).eq('id', app.id) as any);
    setMarkingPhase(false);
    if (error) toast({ title: 'Failed', description: error.message, variant: 'destructive' });
    else { toast({ title: `Phase ${phaseId} marked complete` }); window.location.reload(); }
  };

  const phaseState = deriveAgentPhases(app);

  const isRejected = app.status === 'rejected';
  const statusBadgeCls = app.status === 'approved'
    ? 'bg-emerald-100 text-emerald-700 border-emerald-200'
    : isRejected
      ? 'bg-red-100 text-red-700 border-red-200'
      : 'bg-yellow-100 text-yellow-700 border-yellow-200';

  return (
    <div className={`bg-card border rounded-xl overflow-hidden transition-shadow ${expanded ? 'border-primary/40 shadow-md' : 'border-border hover:shadow-sm'}`}>
      {/* Collapsed summary row — always visible, click to expand (read-only status indicator) */}
      <button
        type="button"
        onClick={onToggle}
        className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left hover:bg-muted/40 transition-colors"
      >
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-sm text-foreground truncate flex items-center gap-2">
            {app.company_name || '—'}
            {phaseState.completed.length === 6 && app.onboarding_status === 'active' && (
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-gradient-to-r from-amber-400 to-amber-500 text-amber-950 text-[9px] font-bold uppercase tracking-wide">
                <ShieldCheck size={9} /> Verified
              </span>
            )}
          </p>
          <p className="text-[11px] text-muted-foreground truncate mt-0.5">
            {app.contact_person || '—'} • {app.email}{app.phone ? ` • ${app.phone}` : ''}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {app.agent_code && (
            <span className="hidden sm:inline-flex font-mono text-[10px] font-bold px-2 py-1 rounded-md bg-muted text-foreground border border-border">
              {app.agent_code}
            </span>
          )}
          {/* Primary status badge */}
          <span className={`text-[10px] font-bold uppercase tracking-wide px-2 py-1 rounded-full border ${statusBadgeCls}`}>
            {app.status}
          </span>
          {/* Secondary portal status badge (approved agents only) */}
          {app.status === 'approved' && (
            <span className={`text-[10px] font-bold uppercase tracking-wide px-2 py-1 rounded-full border ${
              app.portal_status === 'blocked'
                ? 'bg-red-100 text-red-700 border-red-200'
                : app.portal_status === 'removed'
                  ? 'bg-slate-100 text-slate-600 border-slate-200'
                  : 'bg-emerald-50 text-emerald-700 border-emerald-200'
            }`}>
              {app.portal_status === 'blocked'
                ? 'Portal Blocked'
                : app.portal_status === 'removed'
                  ? 'Portal Removed'
                  : 'Portal Active'}
            </span>
          )}
          {expanded ? <ChevronUp size={16} className="text-muted-foreground" /> : <ChevronDown size={16} className="text-muted-foreground" />}
        </div>
      </button>

      {/* Expanded details */}
      {expanded && (
        <div className="border-t border-border p-4 space-y-3 bg-muted/20 animate-in fade-in slide-in-from-top-1 duration-200">
          {app.message && <p className="text-xs text-muted-foreground bg-muted/50 p-2 rounded">{app.message}</p>}

          {/* ============ MASTER ACTION PANEL ============ */}
          <div className="bg-gradient-to-br from-slate-900 to-slate-800 dark:from-slate-950 dark:to-slate-900 text-slate-100 rounded-lg p-3 space-y-3 border border-slate-700">
            <div className="flex items-center justify-between">
              <p className="text-[10px] font-bold uppercase tracking-widest text-amber-400 flex items-center gap-1.5">
                <Settings size={11} /> Agent Management Actions
              </p>
              <span className="text-[10px] text-slate-400">
                Status: <span className="font-semibold text-slate-100 capitalize">{app.status}</span>
                {app.portal_status ? <> · Portal: <span className="font-semibold text-slate-100 capitalize">{app.portal_status}</span></> : null}
              </span>
            </div>

            {/* Group 1: Status overrides */}
            <div>
              <p className="text-[9px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">Status Override</p>
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  className="bg-emerald-600 hover:bg-emerald-700 text-white h-8"
                  disabled={statusOverride || app.status === 'approved'}
                  onClick={() => handleStatusOverride('approved')}
                >
                  <CheckCircle size={12} className="mr-1" /> Mark Approved
                </Button>
                <Button
                  size="sm"
                  variant="destructive"
                  className="h-8"
                  disabled={statusOverride || app.status === 'rejected'}
                  onClick={() => {
                    if (confirm('Reject this agent and halt their onboarding stepper?')) handleStatusOverride('rejected');
                  }}
                >
                  <XCircle size={12} className="mr-1" /> Mark Rejected
                </Button>
              </div>
            </div>

            {/* Group 2: Access controls */}
            <div>
              <p className="text-[9px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">Portal Access</p>
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  className="h-8 bg-transparent border-red-500/50 text-red-300 hover:bg-red-500/10 hover:text-red-200"
                  disabled={savingPortal || app.portal_status === 'blocked'}
                  onClick={() => { if (confirm('Block this agent from accessing their portal?')) setPortalStatus('blocked'); }}
                >
                  <Ban size={12} className="mr-1" /> Block
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-8 bg-transparent border-emerald-500/50 text-emerald-300 hover:bg-emerald-500/10 hover:text-emerald-200"
                  disabled={savingPortal || (app.portal_status !== 'blocked' && app.portal_status !== 'removed')}
                  onClick={() => setPortalStatus('active')}
                >
                  <Unlock size={12} className="mr-1" /> Unblock
                </Button>
              </div>
            </div>

            {/* Group 3: Utilities */}
            <div>
              <p className="text-[9px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">Utilities</p>
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  className="h-8 bg-transparent border-slate-500/50 text-slate-200 hover:bg-slate-700"
                  onClick={() => setEditOpen(true)}
                >
                  <Pencil size={12} className="mr-1" /> Edit Details
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-8 bg-transparent border-amber-500/50 text-amber-300 hover:bg-amber-500/10 hover:text-amber-200"
                  onClick={() => setConfirmKycReset(true)}
                >
                  <UploadCloud size={12} className="mr-1" /> Request KYC Re-upload
                </Button>
              </div>
            </div>

            {/* Group 4: Danger zone */}
            <div className="pt-2 border-t border-slate-700">
              <p className="text-[9px] font-semibold uppercase tracking-wider text-red-400 mb-1.5 flex items-center gap-1">
                <AlertTriangle size={10} /> Danger Zone
              </p>
              <Button
                size="sm"
                variant="destructive"
                className="h-8 bg-red-600 hover:bg-red-700"
                onClick={() => setConfirmDelete(true)}
              >
                <Trash2 size={12} className="mr-1" /> Delete Agent
              </Button>
            </div>
          </div>

          {/* Delete confirmation modal */}
          <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle className="flex items-center gap-2 text-red-600">
                  <AlertTriangle size={18} /> Permanently delete this agent?
                </AlertDialogTitle>
                <AlertDialogDescription>
                  This will completely remove <span className="font-semibold text-foreground">{app.company_name || app.email}</span> and all associated records from the database. This action <span className="font-semibold text-red-600">cannot be undone</span>.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  className="bg-red-600 hover:bg-red-700 text-white"
                  onClick={() => { setConfirmDelete(false); onDelete(); }}
                >
                  Yes, delete permanently
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>

          {/* KYC re-upload confirmation */}
          <AlertDialog open={confirmKycReset} onOpenChange={setConfirmKycReset}>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle className="flex items-center gap-2 text-amber-600">
                  <UploadCloud size={18} /> Request KYC Re-upload?
                </AlertDialogTitle>
                <AlertDialogDescription>
                  This resets Phase 2 for this agent. Their previously uploaded KYC documents will be cleared and they will be prompted to upload fresh copies.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  className="bg-amber-600 hover:bg-amber-700 text-white"
                  disabled={requestingKyc}
                  onClick={handleRequestKycReupload}
                >
                  {requestingKyc ? 'Resetting…' : 'Reset Phase 2'}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>

          {/* Edit details dialog */}
          <Dialog open={editOpen} onOpenChange={setEditOpen}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Edit Agent Details</DialogTitle>
                <DialogDescription>Correct typos in the agent's contact information. Phase data is unaffected.</DialogDescription>
              </DialogHeader>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 py-2">
                <div className="sm:col-span-2">
                  <Label className="text-xs">Company name</Label>
                  <Input value={editForm.company_name} onChange={e => setEditForm(f => ({ ...f, company_name: e.target.value }))} />
                </div>
                <div>
                  <Label className="text-xs">Contact person</Label>
                  <Input value={editForm.contact_person} onChange={e => setEditForm(f => ({ ...f, contact_person: e.target.value }))} />
                </div>
                <div>
                  <Label className="text-xs">Phone</Label>
                  <Input value={editForm.phone} onChange={e => setEditForm(f => ({ ...f, phone: e.target.value }))} />
                </div>
                <div>
                  <Label className="text-xs">Email</Label>
                  <Input type="email" value={editForm.email} onChange={e => setEditForm(f => ({ ...f, email: e.target.value }))} />
                </div>
                <div>
                  <Label className="text-xs">Country</Label>
                  <Input value={editForm.country} onChange={e => setEditForm(f => ({ ...f, country: e.target.value }))} />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setEditOpen(false)}>Cancel</Button>
                <Button disabled={savingEdit} onClick={handleSaveEdit}>
                  <Save size={12} className="mr-1" /> {savingEdit ? 'Saving…' : 'Save changes'}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>


          {app.status === 'approved' && (
            <>
              <AgentPhaseStepper app={app} mode="admin" onPhaseClick={setSelectedPhase} selectedPhase={selectedPhase} />
              {selectedPhase && (
                <div className="bg-card border border-border rounded-lg p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <p className="text-xs text-muted-foreground">
                    Admin override for <span className="font-semibold text-foreground">Phase {selectedPhase}: {AGENT_PHASES[selectedPhase - 1]?.title}</span>
                  </p>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" onClick={() => setSelectedPhase(undefined)}>Close</Button>
                    {!phaseState.completed.includes(selectedPhase) && (
                      <Button size="sm" disabled={markingPhase} onClick={() => markPhaseComplete(selectedPhase)}>
                        <CheckCircle size={12} className="mr-1" /> Mark Complete
                      </Button>
                    )}
                  </div>
                </div>
              )}

              {/* Master portal controls */}
              <div className="bg-card border border-border rounded-lg p-3 space-y-2">
                <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Master Portal Control</p>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant={app.portal_status !== 'blocked' && app.portal_status !== 'removed' ? 'default' : 'outline'} disabled={savingPortal} onClick={() => setPortalStatus('active')}>
                    <ShieldCheck size={12} className="mr-1" /> Active
                  </Button>
                  <Button size="sm" variant={app.portal_status === 'blocked' ? 'destructive' : 'outline'} disabled={savingPortal} onClick={() => setPortalStatus('blocked')}>
                    <Ban size={12} className="mr-1" /> Block
                  </Button>
                  <Button size="sm" variant="outline" disabled={savingPortal} onClick={() => { if (confirm('Permanently archive this agent? They will lose portal access.')) setPortalStatus('removed'); }}>
                    <Archive size={12} className="mr-1" /> Remove
                  </Button>
                  <span className="text-[11px] text-muted-foreground self-center ml-auto">
                    Current: <span className="font-semibold text-foreground capitalize">{app.portal_status || 'active'}</span>
                  </span>
                </div>
              </div>

              {/* KYC document review (Phase 2) */}
              {(() => {
                const docCount = Object.keys((app.kyc_documents as any) || {}).length;
                return (
                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() => setShowKyc(s => !s)}
                      className="w-full flex items-center justify-between gap-2 bg-card border border-border rounded-lg px-3 py-2 hover:bg-muted/40 transition-colors"
                    >
                      <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                        <FileText size={12} /> KYC Documents
                        <span className="text-[10px] text-muted-foreground font-normal">
                          ({docCount} uploaded{app.kyc_submitted_at ? ' · submitted' : ''})
                        </span>
                      </span>
                      <span className="text-[10px] font-bold uppercase text-muted-foreground">{showKyc ? 'Hide' : 'View'}</span>
                    </button>
                    {showKyc && (
                      <AgentKycPanel app={app} mode="admin" onChange={() => window.location.reload()} />
                    )}
                  </div>
                );
              })()}

              {/* Letter of Agreement review (Phase 3) */}
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => setShowAgreement(s => !s)}
                  className="w-full flex items-center justify-between gap-2 bg-card border border-border rounded-lg px-3 py-2 hover:bg-muted/40 transition-colors"
                >
                  <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                    <FileText size={12} /> Letter of Agreement
                    <span className="text-[10px] text-muted-foreground font-normal">
                      ({app.agreement_signed_at ? 'signed' : app.agreement_sent_at ? 'sent · awaiting signature' : 'not yet generated'})
                    </span>
                  </span>
                  <span className="text-[10px] font-bold uppercase text-muted-foreground">{showAgreement ? 'Hide' : (app.agreement_sent_at ? 'View' : 'Generate')}</span>
                </button>
                {showAgreement && (
                  <AgentAgreementPanel app={app} mode="admin" onChange={() => window.location.reload()} />
                )}
              </div>

              {/* Certification & ID review (Phase 4) */}
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => setShowCertificate(s => !s)}
                  className="w-full flex items-center justify-between gap-2 bg-card border border-border rounded-lg px-3 py-2 hover:bg-muted/40 transition-colors"
                >
                  <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                    <FileText size={12} /> Certification &amp; ID
                    <span className="text-[10px] text-muted-foreground font-normal">
                      ({app.certificate_url && !String(app.certificate_url).startsWith('pending://') ? `issued · ${app.agent_code || ''}` : 'pending activation'})
                    </span>
                  </span>
                  <span className="text-[10px] font-bold uppercase text-muted-foreground">{showCertificate ? 'Hide' : (app.certificate_url ? 'View' : 'Activate')}</span>
                </button>
                {showCertificate && (
                  <AgentCertificatePanel app={app} mode="admin" onChange={() => window.location.reload()} />
                )}
              </div>

              {/* Portal Activation (Phase 5) */}
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => setShowActivation(s => !s)}
                  className="w-full flex items-center justify-between gap-2 bg-card border border-border rounded-lg px-3 py-2 hover:bg-muted/40 transition-colors"
                >
                  <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                    <FileText size={12} /> Portal Activation &amp; Credentials
                    <span className="text-[10px] text-muted-foreground font-normal">
                      ({app.onboarding_status === 'active' ? 'portal active' : 'pending activation'})
                    </span>
                  </span>
                  <span className="text-[10px] font-bold uppercase text-muted-foreground">{showActivation ? 'Hide' : (app.onboarding_status === 'active' ? 'View' : 'Activate')}</span>
                </button>
                {showActivation && (
                  <AgentActivationPanel app={app} mode="admin" onChange={() => window.location.reload()} />
                )}
              </div>

              {/* Commission Ledger (Phase 6) */}
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => setShowLedger(s => !s)}
                  className="w-full flex items-center justify-between gap-2 bg-card border border-border rounded-lg px-3 py-2 hover:bg-muted/40 transition-colors"
                >
                  <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                    <FileText size={12} /> Commission &amp; Portfolio Ledger
                    <span className="text-[10px] text-muted-foreground font-normal">(triple-lock payouts)</span>
                  </span>
                  <span className="text-[10px] font-bold uppercase text-muted-foreground">{showLedger ? 'Hide' : 'Open'}</span>
                </button>
                {showLedger && (
                  <AgentLedgerPanel app={app} mode="admin" filterByAgentUserId={app.user_id} />
                )}
              </div>
            </>
          )}

          {app.status === 'pending' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <Input placeholder="Agent code..." value={code} onChange={e => setCode(e.target.value)} className="text-xs font-mono" />
                <Input placeholder="Admin notes..." value={notes} onChange={e => setNotes(e.target.value)} className="text-xs" />
              </div>
              <div className="flex gap-1">
                <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700 text-white" onClick={() => onAction(app.id, 'approved', code, notes, app)}>
                  <CheckCircle size={12} className="mr-1" /> Approve
                </Button>
                <Button size="sm" variant="destructive" onClick={() => onAction(app.id, 'rejected', '', notes, app)}>
                  <XCircle size={12} className="mr-1" /> Reject
                </Button>
              </div>
            </>
          )}

          {isRejected && (
            <div className="bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-800 rounded-lg p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wide text-red-600 dark:text-red-400">Application Rejected</p>
                {app.admin_notes && <p className="text-xs text-red-800 dark:text-red-300 mt-0.5">{app.admin_notes}</p>}
              </div>
              <Button
                size="sm"
                variant="destructive"
                onClick={() => { if (confirm('Are you sure you want to permanently delete this rejected agent?')) onDelete(); }}
                className="shrink-0"
              >
                <Trash2 size={12} className="mr-1.5" /> Delete permanently
              </Button>
            </div>
          )}

          {app.status === 'approved' && app.agent_code && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800 rounded-lg px-3 py-2">
              <div className="flex items-center gap-3">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wide text-emerald-600 dark:text-emerald-400">Agent Code</p>
                  <p className="text-sm font-mono font-bold text-emerald-800 dark:text-emerald-300">{app.agent_code}</p>
                </div>
                {app.commission_rate != null && (
                  <div className="border-l border-emerald-300 pl-3">
                    <p className="text-[10px] font-bold uppercase tracking-wide text-emerald-600 dark:text-emerald-400">Commission</p>
                    <p className="text-sm font-bold text-emerald-800 dark:text-emerald-300">{app.commission_rate}%</p>
                  </div>
                )}
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={handleResendOnboarding}
                disabled={resending}
                className="text-xs border-emerald-300 text-emerald-700 hover:bg-emerald-100 shrink-0"
              >
                <Mail size={11} className="mr-1.5" />
                {resending ? 'Sending…' : 'Resend Onboarding Email'}
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

const AgentAppsAccordion = ({ agentApps, onAction, onDelete }: { agentApps: any[]; onAction: (id: string, status: string, code: string, notes: string, app: any) => void; onDelete: (app: any) => void }) => {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  return (
    <div className="space-y-2">
      {agentApps.map((app: any) => (
        <AgentAppCard
          key={app.id}
          app={app}
          expanded={expandedId === app.id}
          onToggle={() => setExpandedId(prev => (prev === app.id ? null : app.id))}
          onDelete={() => onDelete(app)}
          onAction={onAction}
        />
      ))}
    </div>
  );
};

const CreateAgentForm = ({ onCreated }: { onCreated: () => void }) => {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createdInvite, setCreatedInvite] = useState<{ agentCode: string; email: string } | null>(null);
  const [form, setForm] = useState({
    companyName: '', contactPerson: '', email: '', phone: '', country: '',
  });

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast({ title: `${label} copied to clipboard!` });
  };

  const handleCreate = async () => {
    if (!form.companyName || !form.contactPerson || !form.email) {
      toast({ title: 'Fill all required fields', variant: 'destructive' });
      return;
    }
    setCreating(true);
    try {
      // 1) Insert approved agent_applications row — agent_code is auto-generated by the DB sequence default
      const { data: inserted, error: insertErr } = await (supabase
        .from('agent_applications') as any)
        .insert({
          company_name: form.companyName,
          contact_person: form.contactPerson,
          email: form.email,
          phone: form.phone || '',
          country: form.country || '',
          status: 'approved',
        })
        .select('agent_code')
        .single();
      if (insertErr) throw insertErr;
      const newAgentCode = inserted?.agent_code || '';

      // 2) Send Magic Link — creates the auth user if needed and emails a one-tap login link
      const { error: otpErr } = await supabase.auth.signInWithOtp({
        email: form.email,
        options: {
          shouldCreateUser: true,
          emailRedirectTo: `${window.location.origin}/#/agents/login`,
          data: {
            first_name: form.contactPerson,
            last_name: form.companyName,
            agent_code: newAgentCode,
            role_request: 'agent',
          },
        },
      });
      if (otpErr) throw otpErr;

      setCreatedInvite({ agentCode: newAgentCode, email: form.email });
      onCreated();
    } catch (e: any) {
      toast({ title: 'Error creating agent', description: e?.message || String(e), variant: 'destructive' });
    } finally {
      setCreating(false);
    }
  };

  const handleDone = () => {
    setCreatedInvite(null);
    setForm({ companyName: '', contactPerson: '', email: '', phone: '', country: '' });
    setOpen(false);
  };

  if (createdInvite) {
    return (
      <div className="bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded-xl p-4 sm:p-6 space-y-4">
        <div className="text-center space-y-2">
          <CheckCircle size={32} className="mx-auto text-emerald-600" />
          <h2 className="text-lg font-bold text-foreground">Agent Invite Sent!</h2>
          <p className="text-sm text-muted-foreground">
            A Magic Link has been emailed to <span className="font-semibold text-foreground">{createdInvite.email}</span>.
            They'll click it to activate their account — no password to share.
          </p>
        </div>
        <div className="bg-card border border-border rounded-lg p-3 flex items-center justify-between">
          <div>
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">Agent ID</p>
            <p className="font-mono font-bold text-lg text-foreground">{createdInvite.agentCode || '—'}</p>
          </div>
          {createdInvite.agentCode && (
            <Button variant="outline" size="sm" onClick={() => copyToClipboard(createdInvite.agentCode, 'Agent ID')}>
              <Copy size={14} className="mr-1" /> Copy
            </Button>
          )}
        </div>
        <Button onClick={handleDone} className="w-full">Done</Button>
      </div>
    );
  }

  if (!open) {
    return (
      <Button onClick={() => setOpen(true)} className="flex items-center gap-2">
        <Plus size={16} /> Create New Agent
      </Button>
    );
  }

  return (
    <div className="bg-card border border-border rounded-xl p-4 sm:p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold flex items-center gap-2"><Plus size={18} /> Invite New Agent Partner</h2>
        <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>Cancel</Button>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="space-y-1">
          <label className="text-xs font-medium text-muted-foreground">Company Name *</label>
          <Input value={form.companyName} onChange={e => setForm(p => ({ ...p, companyName: e.target.value }))} placeholder="Agency name" />
        </div>
        <div className="space-y-1">
          <label className="text-xs font-medium text-muted-foreground">Contact Person *</label>
          <Input value={form.contactPerson} onChange={e => setForm(p => ({ ...p, contactPerson: e.target.value }))} placeholder="Full name" />
        </div>
        <div className="space-y-1">
          <label className="text-xs font-medium text-muted-foreground">Email *</label>
          <Input type="email" value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))} placeholder="agent@example.com" />
        </div>
        <div className="space-y-1">
          <label className="text-xs font-medium text-muted-foreground">Phone</label>
          <Input value={form.phone} onChange={e => setForm(p => ({ ...p, phone: e.target.value }))} />
        </div>
        <div className="space-y-1 sm:col-span-2">
          <label className="text-xs font-medium text-muted-foreground">Country</label>
          <Input value={form.country} onChange={e => setForm(p => ({ ...p, country: e.target.value }))} />
        </div>
      </div>
      <div className="bg-muted/50 border border-border rounded-lg p-3 flex items-center gap-2">
        <Info size={14} className="text-muted-foreground shrink-0" />
        <p className="text-xs text-muted-foreground">
          Agent ID will be auto-generated securely upon creation (sequential, starting at <span className="font-mono font-semibold text-foreground">OSCT-AGNT-1320</span>).
        </p>
      </div>

      <Button onClick={handleCreate} disabled={creating} className="w-full">
        {creating ? 'Sending invite...' : 'Send Magic Link Invite'}
      </Button>
    </div>
  );
};

// Admin-side panel to read and reply to agent messages
const AdminAgentMessagesPanel = ({ agentMessages, agentApps, onRefresh, toast }: { agentMessages: any[]; agentApps: any[]; onRefresh: () => void; toast: any }) => {
  const [selectedAgentId, setSelectedAgentId] = useState<string | null>(null);
  const [replyBody, setReplyBody] = useState('');
  const [replySubject, setReplySubject] = useState('');
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Group messages by agent_user_id
  const agentIds = Array.from(new Set(agentMessages.map(m => m.agent_user_id)));
  const unreadCountFor = (agentUserId: string) =>
    agentMessages.filter(m => m.agent_user_id === agentUserId && m.direction === 'agent_to_admin' && !m.read_by_admin).length;

  const selectedMessages = agentMessages.filter(m => m.agent_user_id === selectedAgentId);
  const selectedAgent = agentApps.find(a => a.user_id === selectedAgentId);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [selectedMessages.length]);

  useEffect(() => {
    if (selectedAgentId) {
      const unread = agentMessages.filter(m => m.agent_user_id === selectedAgentId && m.direction === 'agent_to_admin' && !m.read_by_admin);
      if (unread.length > 0) {
        supabase.from('agent_messages').update({ read_by_admin: true } as any).in('id', unread.map((m: any) => m.id)).then(() => onRefresh());
      }
    }
  }, [selectedAgentId]);

  const sendReply = async () => {
    if (!replySubject.trim() || !replyBody.trim() || !selectedAgentId) return;
    const agentCode = selectedAgent?.agent_code || selectedMessages[0]?.agent_code || '';
    setSending(true);
    const { error } = await (supabase.from('agent_messages').insert({
      agent_user_id: selectedAgentId,
      agent_code: agentCode,
      direction: 'admin_to_agent',
      subject: replySubject.trim(),
      body: replyBody.trim(),
      read_by_admin: true,
    } as any) as any);
    if (error) toast({ title: 'Failed to send reply', description: error.message, variant: 'destructive' });
    else {
      toast({ title: 'Reply sent to agent' });
      setReplySubject('');
      setReplyBody('');
      onRefresh();
    }
    setSending(false);
  };

  const totalUnread = agentMessages.filter(m => m.direction === 'agent_to_admin' && !m.read_by_admin).length;

  return (
    <div className="bg-card border border-border rounded-xl p-4 sm:p-6">
      <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
        <MessageCircle size={18} /> Agent Messages
        {totalUnread > 0 && <span className="text-xs font-bold bg-red-500 text-white px-2 py-0.5 rounded-full">{totalUnread} new</span>}
      </h2>

      {agentIds.length === 0 ? (
        <p className="text-muted-foreground text-center py-8">No agent messages yet.</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 h-[420px]">
          {/* Agent list */}
          <div className="border border-border rounded-lg overflow-y-auto">
            {agentIds.map(agentUserId => {
              const app = agentApps.find(a => a.user_id === agentUserId);
              const unread = unreadCountFor(agentUserId);
              const lastMsg = agentMessages.filter(m => m.agent_user_id === agentUserId).slice(-1)[0];
              return (
                <button
                  key={agentUserId}
                  onClick={() => setSelectedAgentId(agentUserId)}
                  className={`w-full text-left p-3 border-b border-border last:border-0 transition-colors ${selectedAgentId === agentUserId ? 'bg-primary/10' : 'hover:bg-muted/40'}`}
                >
                  <div className="flex items-start justify-between gap-1">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold truncate">{app?.contact_person || 'Agent'}</p>
                      <p className="text-[10px] text-muted-foreground truncate">{app?.company_name || agentUserId.slice(0, 8)}</p>
                      {lastMsg && <p className="text-[10px] text-muted-foreground truncate mt-0.5 italic">{lastMsg.subject}</p>}
                    </div>
                    {unread > 0 && <span className="shrink-0 w-4 h-4 rounded-full bg-red-500 text-white text-[9px] font-bold flex items-center justify-center">{unread}</span>}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Thread */}
          <div className="md:col-span-2 flex flex-col border border-border rounded-lg overflow-hidden">
            {!selectedAgentId ? (
              <div className="flex-1 flex items-center justify-center text-muted-foreground text-sm">Select an agent to view messages</div>
            ) : (
              <>
                <div className="bg-muted/40 px-3 py-2 border-b border-border flex items-center justify-between">
                  <p className="text-xs font-semibold">{selectedAgent?.contact_person || 'Agent'} — {selectedAgent?.company_name}</p>
                  <button onClick={onRefresh} className="p-1 rounded hover:bg-muted transition-colors text-muted-foreground"><RefreshCw size={12} /></button>
                </div>
                <div className="flex-1 overflow-y-auto p-3 space-y-2">
                  {selectedMessages.map(msg => {
                    const fromAgent = msg.direction === 'agent_to_admin';
                    return (
                      <div key={msg.id} className={`flex ${fromAgent ? 'justify-start' : 'justify-end'}`}>
                        <div className={`max-w-[85%] rounded-xl px-3 py-2 ${fromAgent ? 'bg-muted text-foreground rounded-tl-sm' : 'bg-primary text-primary-foreground rounded-tr-sm'}`}>
                          <p className={`text-[9px] font-bold mb-0.5 ${fromAgent ? 'text-muted-foreground' : 'text-primary-foreground/70'}`}>{fromAgent ? 'Agent' : 'Admin'} · {msg.subject}</p>
                          <p className="text-xs leading-relaxed">{msg.body}</p>
                          <p className={`text-[9px] mt-1 ${fromAgent ? 'text-muted-foreground' : 'text-primary-foreground/50'}`}>
                            {new Date(msg.created_at).toLocaleString('en-GB', { timeZone: 'Europe/London', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                  <div ref={messagesEndRef} />
                </div>
                <div className="border-t border-border p-2 space-y-1.5">
                  <input
                    className="w-full text-xs border border-border rounded px-2 py-1 bg-background focus:outline-none focus:ring-1 focus:ring-primary"
                    placeholder="Reply subject…"
                    value={replySubject}
                    onChange={e => setReplySubject(e.target.value)}
                  />
                  <div className="flex gap-1.5">
                    <Textarea
                      placeholder="Type your reply…"
                      value={replyBody}
                      onChange={e => setReplyBody(e.target.value)}
                      rows={2}
                      className="text-xs resize-none flex-1"
                    />
                    <Button size="sm" onClick={sendReply} disabled={sending} className="self-end shrink-0">
                      {sending ? '…' : <Send size={12} />}
                    </Button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboardPage;
